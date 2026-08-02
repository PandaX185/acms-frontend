'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronLeft, ChevronRight, ArrowRight, CalendarDays } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

interface Lecture {
  id: string;
  courseOfferingId: string;
  instructorId: string;
  lectureNumber: number;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: string;
  subjectName: string;
  programType: string;
  language: string;
  groupNumber: number;
  instructorName: string;
}

interface AvailabilityCalendarProps {
  /** Override userId to show another user's lectures (admin viewing from users page). Falls back to current user. */
  userId?: string;
  /** Called when a lecture card is clicked */
  onLectureClick?: (lecture: Lecture) => void;
}

const STATUS_COLORS: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-800 border-blue-200',
  completed: 'bg-green-100 text-green-800 border-green-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
  rescheduled: 'bg-yellow-100 text-yellow-800 border-yellow-200',
};

const DOT_COLORS: Record<string, string> = {
  scheduled: 'bg-blue-500',
  completed: 'bg-green-500',
  cancelled: 'bg-red-500',
  rescheduled: 'bg-yellow-500',
};

const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_NAMES_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
const DAY_NAMES_EN = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const DAY_NAMES_AR = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

export function AvailabilityCalendar({ userId, onLectureClick }: AvailabilityCalendarProps) {
  const t = useTranslations();
  const locale = useLocale();
  const isArabic = locale === 'ar';
  const currentUser = useAuthStore((s) => s.user);
  const isAdmin = currentUser?.role === 'admin';
  const queryClient = useQueryClient();

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [detailLecture, setDetailLecture] = useState<Lecture | null>(null);
  const [showReschedule, setShowReschedule] = useState(false);

  // Reschedule form state
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStart, setRescheduleStart] = useState('');
  const [rescheduleEnd, setRescheduleEnd] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');

  // Parse UTC timestamp to local date string (YYYY-MM-DD)
  // PostgreSQL DATE columns serialize as midnight UTC, but the actual date
  // is in the server's timezone (UTC+3). We need to parse in local timezone.
  const toLocalDate = (utcStr: string) => {
    const d = new Date(utcStr);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const todayStr = toLocalDate(today.toISOString());
  const calendarRef = useRef<HTMLDivElement>(null);

  // Auto-select today on mount so the day-detail panel shows immediately
  useEffect(() => {
    setSelectedDay(todayStr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const monthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
  const targetUserId = userId || currentUser?.id;

  // Fetch lectures for the current month
  const { data: lecturesData, isLoading } = useQuery({
    queryKey: ['lectures', 'calendar', monthStr, targetUserId],
    queryFn: () => {
      const params = new URLSearchParams({ month: monthStr });
      if (targetUserId) params.set('instructorId', targetUserId);
      return api.get<Lecture[]>(`/lectures?${params.toString()}`);
    },
    enabled: !!targetUserId,
  });

  const lectures: Lecture[] = useMemo(() => {
    const raw = (lecturesData as any)?.data?.data ?? (lecturesData as any)?.data ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [lecturesData]);

  // Group lectures by date
  const lecturesByDate = useMemo(() => {
    const map: Record<string, Lecture[]> = {};
    for (const lec of lectures) {
      const date = toLocalDate(lec.scheduledDate);
      if (!map[date]) map[date] = [];
      map[date].push(lec);
    }
    return map;
  }, [lectures]);

  // Build calendar grid (week starts Saturday)
  const calendarDays = useMemo(() => {
    const firstDayRaw = new Date(currentYear, currentMonth, 1).getDay(); // 0=Sun..6=Sat
    const firstDay = (firstDayRaw + 1) % 7; // Shift: Sat=0, Sun=1, ... Fri=6
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const days: { date: string; dayNum: number; isToday: boolean }[] = [];

    for (let i = 0; i < firstDay; i++) {
      days.push({ date: '', dayNum: 0, isToday: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isToday =
        d === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
      days.push({ date: dateStr, dayNum: d, isToday });
    }
    return days;
  }, [currentMonth, currentYear]);

  const prevMonth = () => {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(currentYear - 1); }
    else { setCurrentMonth(currentMonth - 1); }
    setSelectedDay(null);
  };

  const nextMonth = () => {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(currentYear + 1); }
    else { setCurrentMonth(currentMonth + 1); }
    setSelectedDay(null);
  };

  const goToToday = () => {
    setCurrentMonth(today.getMonth());
    setCurrentYear(today.getFullYear());
    setSelectedDay(todayStr);
    calendarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isViewingToday =
    currentMonth === today.getMonth() &&
    currentYear === today.getFullYear() &&
    selectedDay === todayStr;

  const monthName = isArabic ? MONTH_NAMES_AR[currentMonth] : MONTH_NAMES_EN[currentMonth];
  const dayNames = isArabic ? DAY_NAMES_AR : DAY_NAMES_EN;
  const selectedDayLectures = selectedDay ? lecturesByDate[selectedDay] || [] : [];

  // Admin: directly reschedule the lecture (single PATCH)
  const adminRescheduleMutation = useMutation({
    mutationFn: ({ id, date, start, end }: { id: string; date: string; start: string; end: string }) =>
      api.patch(`/lectures/${id}`, { scheduledDate: date, startTime: start, endTime: end, status: 'rescheduled' }),
    onSuccess: (res, vars) => {
      // Update cache directly — find the calendar query and patch the lecture in it
      const queryKey = ['lectures', 'calendar', monthStr, targetUserId];
      const cached = queryClient.getQueryData<any>(queryKey);
      if (cached) {
        const items = (cached as any)?.data?.data ?? (cached as any)?.data ?? [];
        if (Array.isArray(items)) {
          const updated = items.map((l: any) =>
            l.id === vars.id
              ? { ...l, scheduledDate: vars.date, startTime: vars.start + ':00', endTime: vars.end + ':00', status: 'rescheduled' }
              : l,
          );
          queryClient.setQueryData(queryKey, { data: { data: updated } });
        }
      }
      // Also invalidate to be safe
      queryClient.invalidateQueries({ queryKey: ['lectures', 'calendar'] });
      closeReschedule();
    },
    onError: (err) => {
      console.error('RESCHEDULE ERROR:', err);
    },
  });

  // Complete lecture mutation
  const completeMutation = useMutation({
    mutationFn: ({ id: lecId }: { id: string }) =>
      api.patch(`/lectures/${lecId}`, { status: 'completed' }),
    onSuccess: (res, vars) => {
      // Update cache directly
      const queryKey = ['lectures', 'calendar', monthStr, targetUserId];
      const cached = queryClient.getQueryData<any>(queryKey);
      if (cached) {
        const items = (cached as any)?.data?.data ?? (cached as any)?.data ?? [];
        if (Array.isArray(items)) {
          const updated = items.map((l: any) =>
            l.id === vars.id ? { ...l, status: 'completed' } : l,
          );
          queryClient.setQueryData(queryKey, { data: { data: updated } });
        }
      }
      setDetailLecture(null);
    },
  });

  // Instructor: submit a reschedule request
  const instructorRescheduleMutation = useMutation({
    mutationFn: ({ lectureId, date, start, end, reason }: { lectureId: string; date: string; start: string; end: string; reason: string }) =>
      api.post('/reschedule-requests', { lectureId, reason, proposedDate: date, proposedStart: start, proposedEnd: end }),
    onSuccess: () => {
      closeReschedule();
      alert(t('calendar.rescheduleSubmitted'));
    },
  });

  const openReschedule = (lec: Lecture) => {
    setShowReschedule(true);
    setRescheduleDate(toLocalDate(lec.scheduledDate));
    setRescheduleStart(lec.startTime?.slice(0, 5) || '09:00');
    setRescheduleEnd(lec.endTime?.slice(0, 5) || '11:00');
    setRescheduleReason('');
  };

  const closeReschedule = () => {
    setShowReschedule(false);
    setRescheduleDate('');
    setRescheduleStart('');
    setRescheduleEnd('');
    setRescheduleReason('');
  };

  const handleReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailLecture) return;

    console.log('HANDLE RESCHEDULE:', { rescheduleDate, rescheduleStart, rescheduleEnd, isAdmin, lectureId: detailLecture.id });

    if (isAdmin) {
      adminRescheduleMutation.mutate({
        id: detailLecture.id,
        date: rescheduleDate,
        start: rescheduleStart,
        end: rescheduleEnd,
      });
    } else {
      instructorRescheduleMutation.mutate({
        lectureId: detailLecture.id,
        date: rescheduleDate,
        start: rescheduleStart,
        end: rescheduleEnd,
        reason: rescheduleReason,
      });
    }
  };

  const getLanguageLabel = (lang: string) => lang === 'ar' ? t('lectures.arabic') : t('lectures.english');

  return (
    <div ref={calendarRef} className="space-y-4">
      {/* Header: Month nav — icons swap in RTL */}
      <div className="flex items-center justify-center gap-4">
        <Button variant="outline" size="sm" onClick={prevMonth}>
          {isArabic ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
        <h2 className="text-lg font-semibold min-w-[180px] text-center">
          {monthName} {currentYear}
        </h2>
        <Button variant="outline" size="sm" onClick={nextMonth}>
          {isArabic ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </Button>
      </div>

      {/* Stats */}
      <div className="text-sm text-muted-foreground text-center">
        {t('lectures.monthCount', { count: lectures.length })}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 border rounded-lg overflow-hidden">
        {dayNames.map((day) => (
          <div key={day} className="border-b border-e bg-muted px-1 py-2 text-center text-xs font-medium last:border-e-0 md:px-2">
            {day}
          </div>
        ))}

        {calendarDays.map((cell, i) => {
          const dayLectures = cell.date ? lecturesByDate[cell.date] || [] : [];
          const isSelected = selectedDay === cell.date;

          return (
            <div
              key={i}
              className={`min-h-[48px] border-b border-e p-1 transition-colors last:border-e-0 md:min-h-[100px] md:p-1.5 ${
                !cell.date ? 'bg-gray-50' :
                isSelected ? 'bg-primary/5 ring-2 ring-primary' :
                cell.isToday ? 'bg-blue-50' :
                'hover:bg-muted/50 cursor-pointer'
              }`}
              onClick={() => { if (cell.date) setSelectedDay(isSelected ? null : cell.date); }}
            >
              {cell.date && (
                <>
                  <div className={`mb-1 text-xs font-medium ${cell.isToday ? 'text-blue-600 font-bold' : 'text-muted-foreground'}`}>
                    {cell.dayNum}
                  </div>
                  {/* Desktop: lecture chips */}
                  <div className="hidden space-y-0.5 md:block">
                    {dayLectures.slice(0, 3).map((lec) => (
                      <div
                        key={lec.id}
                        className={`rounded border px-1 py-0.5 text-[10px] cursor-pointer truncate ${
                          STATUS_COLORS[lec.status] || 'bg-gray-100 text-gray-800'
                        }`}
                        onClick={(e) => { e.stopPropagation(); setDetailLecture(lec); }}
                        title={`${lec.subjectName} — ${lec.startTime?.slice(0,5)}–${lec.endTime?.slice(0,5)}`}
                      >
                        {lec.startTime?.slice(0, 5)} {lec.subjectName?.slice(0, 12)}
                      </div>
                    ))}
                    {dayLectures.length > 3 && (
                      <div className="text-[9px] text-muted-foreground text-center">{t('common.more', { count: dayLectures.length - 3 })}</div>
                    )}
                  </div>
                  {/* Mobile: dot indicators */}
                  {dayLectures.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-0.5 md:hidden">
                      {dayLectures.slice(0, 6).map((lec) => (
                        <span key={lec.id} className={`h-1.5 w-1.5 rounded-full ${DOT_COLORS[lec.status] || 'bg-gray-400'}`} />
                      ))}
                      {dayLectures.length > 6 && (
                        <span className="text-[9px] leading-none text-muted-foreground">+{dayLectures.length - 6}</span>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Day Detail Panel */}
      {selectedDay && selectedDayLectures.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{t('lectures.lecturesOn', { date: selectedDay, count: selectedDayLectures.length })}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {selectedDayLectures.map((lec) => (
              <div
                key={lec.id}
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 cursor-pointer transition-colors"
                onClick={() => setDetailLecture(lec)}
              >
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className={STATUS_COLORS[lec.status]}>{t(`lectures.status.${lec.status}`)}</Badge>
                  <div>
                    <p className="text-sm font-medium">{t('lectures.lectureNumber')} {lec.lectureNumber} — {lec.subjectName}</p>
                    <p className="text-xs text-muted-foreground">
                      {lec.startTime?.slice(0, 5)}–{lec.endTime?.slice(0, 5)} · {lec.programType} · {getLanguageLabel(lec.language)} · {t('courses.group')} {lec.groupNumber}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm"><ArrowRight className="h-4 w-4" /></Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Lecture Detail Dialog */}
      <Dialog open={!!detailLecture && !showReschedule} onOpenChange={(open) => { if (!open) { setDetailLecture(null); setShowReschedule(false); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('lectures.detailTitle', { number: detailLecture?.lectureNumber ?? 0 })}</DialogTitle>
          </DialogHeader>
          {detailLecture && (
            <div className="space-y-3">
              <Badge variant="outline" className={
                detailLecture.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                detailLecture.status === 'completed' ? 'bg-green-100 text-green-800' :
                detailLecture.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                'bg-yellow-100 text-yellow-800'
              }>{t(`lectures.status.${detailLecture.status}`)}</Badge>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">{t('lectures.subject')}</span><p className="font-medium">{detailLecture.subjectName}</p></div>
                <div><span className="text-muted-foreground">{t('lectures.instructor')}</span><p className="font-medium">{detailLecture.instructorName}</p></div>
                <div><span className="text-muted-foreground">{t('calendar.date')}</span><p className="font-medium">{toLocalDate(detailLecture.scheduledDate)}</p></div>
                <div><span className="text-muted-foreground">{t('calendar.time')}</span><p className="font-medium">{detailLecture.startTime?.slice(0,5)} – {detailLecture.endTime?.slice(0,5)}</p></div>
                <div><span className="text-muted-foreground">{t('lectures.program')}</span><p className="font-medium">{detailLecture.programType}</p></div>
                <div><span className="text-muted-foreground">{t('lectures.language')}</span><p className="font-medium">{getLanguageLabel(detailLecture.language)}</p></div>
                <div><span className="text-muted-foreground">{t('lectures.group')}</span><p className="font-medium">{detailLecture.groupNumber}</p></div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            {(detailLecture?.status === 'scheduled' || detailLecture?.status === 'rescheduled') && (
              <>
                {detailLecture?.instructorId === currentUser?.id && (
                  <Button variant="default" onClick={() => completeMutation.mutate({ id: detailLecture!.id })} disabled={completeMutation.isPending}>
                    {t('lectures.complete')}
                  </Button>
                )}
                <Button variant="outline" onClick={() => openReschedule(detailLecture)}>
                  {isAdmin ? t('calendar.reschedule') : t('calendar.requestReschedule')}
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => setDetailLecture(null)}>{t('common.close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog open={showReschedule} onOpenChange={(open) => { if (!open) closeReschedule(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isAdmin ? t('calendar.rescheduleLecture') : t('calendar.requestReschedule')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReschedule} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t('lectures.lectureNumber')} {detailLecture?.lectureNumber} — {detailLecture?.subjectName}
            </p>
            <div className="space-y-2">
              <Label>{t('calendar.newDate')}</Label>
              <Input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t('calendar.newStartTime')}</Label>
                <Input type="time" value={rescheduleStart} onChange={(e) => setRescheduleStart(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>{t('calendar.newEndTime')}</Label>
                <Input type="time" value={rescheduleEnd} onChange={(e) => setRescheduleEnd(e.target.value)} required />
              </div>
            </div>
            {!isAdmin && (
              <div className="space-y-2">
                <Label>{t('calendar.reason')}</Label>
                <Textarea value={rescheduleReason} onChange={(e) => setRescheduleReason(e.target.value)} placeholder={t('calendar.reasonPlaceholder')} required />
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={closeReschedule}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={adminRescheduleMutation.isPending || instructorRescheduleMutation.isPending}>
                {isAdmin ? t('calendar.reschedule') : t('calendar.submitRequest')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {isLoading && <p className="text-sm text-muted-foreground text-center">{t('lectures.loading')}</p>}

      {/* Mobile FAB: go to today */}
      {!isViewingToday && (
        <Button
          onClick={goToToday}
          size="icon"
          aria-label={t('calendar.goToToday')}
          className="fixed bottom-4 end-4 z-40 h-12 w-12 rounded-full shadow-lg md:hidden"
        >
          <CalendarDays className="h-5 w-5" />
        </Button>
      )}
    </div>
  );
}
