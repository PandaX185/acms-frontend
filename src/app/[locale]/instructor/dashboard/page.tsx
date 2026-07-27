'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Availability { id: string; dayOfWeek: string; startTime: string; endTime: string; }
interface Lecture {
  id: string; lectureNumber: number; scheduledDate: string;
  startTime: string; endTime: string; status: string;
  subjectName: string; programType: string; groupNumber: number;
}
interface Offering {
  id: string; subjectName: string; programType: string;
  language: string; groupNumber: number; semester: string | null;
  scheduledLectures: number; completedLectures: number;
}

const DAY_LABELS: Record<string, string> = {
  sunday: 'الأحد', monday: 'الاثنين', tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء', thursday: 'الخميس', friday: 'الجمعة', saturday: 'السبت',
};

export default function InstructorDashboard() {
  const t = useTranslations();

  const { data: availability } = useQuery({
    queryKey: ['instructor', 'availability'],
    queryFn: () => api.get<Availability[]>('/instructor/availability'),
  });

  const { data: lectures } = useQuery({
    queryKey: ['instructor', 'lectures'],
    queryFn: () => api.get<Lecture[]>('/instructor/lectures'),
  });

  const { data: offerings } = useQuery({
    queryKey: ['instructor', 'offerings'],
    queryFn: () => api.get<Offering[]>('/instructor/offerings'),
  });

  const avail = availability?.data || [];
  const lecs = lectures?.data || [];
  const offs = offerings?.data || [];
  const upcoming = lecs.filter((l) => l.status === 'scheduled').slice(0, 5);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('instructor.dashboard')}</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader><CardTitle>{t('instructor.offerings')}</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{offs.length}</p></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Upcoming Lectures</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{lecs.filter((l) => l.status === 'scheduled').length}</p></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Completed</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{lecs.filter((l) => l.status === 'completed').length}</p></CardContent>
        </Card>
      </div>

      {/* My Offerings */}
      <Card>
        <CardHeader><CardTitle>{t('instructor.offerings')}</CardTitle></CardHeader>
        <CardContent>
          {offs.length === 0 ? (
            <p className="text-muted-foreground">{t('common.noData')}</p>
          ) : (
            <div className="space-y-2">
              {offs.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{o.subjectName} — {o.programType} #{o.groupNumber}</p>
                    <p className="text-sm text-muted-foreground">{o.language === 'ar' ? 'عربي' : 'EN'} | {o.semester || 'N/A'}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge>{o.scheduledLectures} scheduled</Badge>
                    <Badge variant="secondary">{o.completedLectures} completed</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming Lectures */}
      <Card>
        <CardHeader><CardTitle>Upcoming Lectures</CardTitle></CardHeader>
        <CardContent>
          {upcoming.length === 0 ? (
            <p className="text-muted-foreground">No upcoming lectures</p>
          ) : (
            <div className="space-y-2">
              {upcoming.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">#{l.lectureNumber} — {l.subjectName}</p>
                    <p className="text-sm text-muted-foreground">
                      {l.scheduledDate} | {l.startTime?.slice(0, 5)}–{l.endTime?.slice(0, 5)} | {l.programType} #{l.groupNumber}
                    </p>
                  </div>
                  <Badge>{l.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Availability */}
      <Card>
        <CardHeader><CardTitle>{t('availability.title')}</CardTitle></CardHeader>
        <CardContent>
          {avail.length === 0 ? (
            <p className="text-muted-foreground">No availability set</p>
          ) : (
            <div className="space-y-2">
              {avail.map((a) => (
                <div key={a.id} className="flex items-center gap-4 rounded-lg border p-3">
                  <Badge variant="outline">{DAY_LABELS[a.dayOfWeek] || a.dayOfWeek}</Badge>
                  <span className="text-sm">{a.startTime?.slice(0, 5)} – {a.endTime?.slice(0, 5)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
