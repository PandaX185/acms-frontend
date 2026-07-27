'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';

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

interface CalendarProps {
  /** If provided, filter lectures by this instructor. If not, show all (admin view). */
  instructorId?: string;
  /** Show instructor selector dropdown (admin only) */
  showInstructorSelector?: boolean;
  /** Called when a lecture card is clicked */
  onLectureClick?: (lecture: Lecture) => void;
  /** Called when an empty day cell is clicked */
  onDayClick?: (date: string) => void;
  /** Whether the calendar is read-only (instructor view) */
  readOnly?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-800 border-blue-200',
  completed: 'bg-green-100 text-green-800 border-green-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
  rescheduled: 'bg-yellow-100 text-yellow-800 border-yellow-200',
};

const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_NAMES_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AvailabilityCalendar({
  instructorId,
  showInstructorSelector = false,
  onLectureClick,
  onDayClick,
  readOnly = false,
}: CalendarProps) {
  const t = useTranslations();
  const isArabic = t('nav.availability') === 'التوفر';

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedInstructor, setSelectedInstructor] = useState<string>(instructorId || 'all');
  const [jumpMonth, setJumpMonth] = useState('');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const monthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;

  // Fetch lectures for the current month
  const { data: lecturesData, isLoading } = useQuery({
    queryKey: ['lectures', 'calendar', monthStr, selectedInstructor],
    queryFn: () => {
      const params = new URLSearchParams({ month: monthStr });
      if (selectedInstructor !== 'all') params.set('instructorId', selectedInstructor);
      return api.get<Lecture[]>(`/lectures?${params.toString()}`);
    },
  });

  // Fetch instructors for selector
  const { data: instructorsData } = useQuery({
    queryKey: ['users', 'instructors'],
    queryFn: () => api.get<{ id: string; firstName: string; lastName: string }[]>('/users?role=instructor&limit=100'),
    enabled: showInstructorSelector,
  });

  const lectures: Lecture[] = useMemo(() => {
    const raw = (lecturesData as any)?.data?.data ?? (lecturesData as any)?.data ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [lecturesData]);

  const instructors: { id: string; firstName: string; lastName: string }[] = useMemo(() => {
    const raw = (instructorsData as any)?.data?.data ?? (instructorsData as any)?.data ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [instructorsData]);

  // Group lectures by date
  const lecturesByDate = useMemo(() => {
    const map: Record<string, Lecture[]> = {};
    for (const lec of lectures) {
      const date = lec.scheduledDate.split('T')[0];
      if (!map[date]) map[date] = [];
      map[date].push(lec);
    }
    return map;
  }, [lectures]);

  // Build calendar grid
  const calendarDays = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const days: { date: string; dayNum: number; isToday: boolean }[] = [];

    // Pad start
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
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
    setSelectedDay(null);
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
    setSelectedDay(null);
  };

  const handleJump = () => {
    if (!jumpMonth) return;
    const [y, m] = jumpMonth.split('-').map(Number);
    if (y && m) {
      setCurrentYear(y);
      setCurrentMonth(m - 1);
      setSelectedDay(null);
    }
  };

  const monthName = isArabic ? MONTH_NAMES_AR[currentMonth] : MONTH_NAMES_EN[currentMonth];
  const selectedDayLectures = selectedDay ? lecturesByDate[selectedDay] || [] : [];

  return (
    <div className="space-y-4">
      {/* Header: Month nav + search + instructor selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={prevMonth}>←</Button>
          <h2 className="text-lg font-semibold min-w-[180px] text-center">
            {monthName} {currentYear}
          </h2>
          <Button variant="outline" size="sm" onClick={nextMonth}>→</Button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Input
              type="month"
              value={jumpMonth}
              onChange={(e) => setJumpMonth(e.target.value)}
              className="w-40 h-8 text-sm"
            />
            <Button variant="outline" size="sm" onClick={handleJump} className="h-8">
              Go
            </Button>
          </div>

          {showInstructorSelector && (
            <Select value={selectedInstructor} onValueChange={(v) => { if (v) setSelectedInstructor(v); }}>
              <SelectTrigger className="w-56 h-8">
                <SelectValue placeholder="All Instructors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Instructors</SelectItem>
                {instructors.map((inst) => (
                  <SelectItem key={inst.id} value={inst.id}>
                    {inst.firstName} {inst.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-4 text-sm text-muted-foreground">
        <span>Total lectures: {lectures.length}</span>
        {selectedDay && <span>On {selectedDay}: {selectedDayLectures.length} lectures</span>}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 border rounded-lg overflow-hidden">
        {/* Day headers */}
        {DAY_NAMES.map((day) => (
          <div key={day} className="border-b border-r bg-muted px-2 py-2 text-center text-xs font-medium last:border-r-0">
            {day}
          </div>
        ))}

        {/* Day cells */}
        {calendarDays.map((cell, i) => {
          const dayLectures = cell.date ? lecturesByDate[cell.date] || [] : [];
          const isSelected = selectedDay === cell.date;

          return (
            <div
              key={i}
              className={`min-h-[100px] border-b border-r p-1.5 last:border-r-0 transition-colors ${
                !cell.date ? 'bg-gray-50' :
                isSelected ? 'bg-primary/5 ring-2 ring-primary' :
                cell.isToday ? 'bg-blue-50' :
                'hover:bg-muted/50 cursor-pointer'
              }`}
              onClick={() => {
                if (cell.date) {
                  setSelectedDay(isSelected ? null : cell.date);
                  if (!isSelected) onDayClick?.(cell.date);
                }
              }}
            >
              {cell.date && (
                <>
                  <div className={`text-xs font-medium mb-1 ${cell.isToday ? 'text-blue-600 font-bold' : 'text-muted-foreground'}`}>
                    {cell.dayNum}
                  </div>
                  <div className="space-y-0.5">
                    {dayLectures.slice(0, 3).map((lec) => (
                      <div
                        key={lec.id}
                        className={`rounded px-1 py-0.5 text-[10px] border cursor-pointer truncate ${
                          STATUS_COLORS[lec.status] || 'bg-gray-100 text-gray-800'
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onLectureClick?.(lec);
                        }}
                        title={`${lec.subjectName} — ${lec.startTime?.slice(0,5)}–${lec.endTime?.slice(0,5)}`}
                      >
                        {lec.startTime?.slice(0, 5)} {lec.subjectName?.slice(0, 12)}
                      </div>
                    ))}
                    {dayLectures.length > 3 && (
                      <div className="text-[9px] text-muted-foreground text-center">
                        +{dayLectures.length - 3} more
                      </div>
                    )}
                  </div>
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
            <CardTitle className="text-sm">
              Lectures on {selectedDay} ({selectedDayLectures.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {selectedDayLectures.map((lec) => (
              <div
                key={lec.id}
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 cursor-pointer transition-colors"
                onClick={() => onLectureClick?.(lec)}
              >
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className={STATUS_COLORS[lec.status]}>
                    {lec.status}
                  </Badge>
                  <div>
                    <p className="text-sm font-medium">
                      Lecture #{lec.lectureNumber} — {lec.subjectName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {lec.startTime?.slice(0, 5)}–{lec.endTime?.slice(0, 5)} · {lec.programType} · {lec.language} · Group {lec.groupNumber}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {lec.instructorName}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm">→</Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {isLoading && <p className="text-sm text-muted-foreground">Loading lectures...</p>}
    </div>
  );
}
