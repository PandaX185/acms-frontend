'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CourseOffering {
  id: string;
  subjectId: string;
  subjectName: string;
  programType: string;
  language: string;
  groupNumber: number;
  deliveryType: string;
  semester: string | null;
  assignedInstructorId: string | null;
  instructorName: string | null;
}

interface Subject { id: string; name: string; }
interface User { id: string; firstName: string; lastName: string; role: string; }

export default function AdminCoursesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [assignDialog, setAssignDialog] = useState<CourseOffering | null>(null);

  const [form, setForm] = useState({
    subjectId: '',
    programType: 'MBA',
    language: 'en',
    groupNumber: 1,
    deliveryType: 'internal',
    semester: '',
  });

  const { data: offeringsData, isLoading } = useQuery({
    queryKey: ['course-offerings', search],
    queryFn: () => {
      const params = search ? `?search=${encodeURIComponent(search)}` : '';
      return api.get<CourseOffering[]>(`/course-offerings${params}`);
    },
  });

  const { data: subjectsData } = useQuery({ queryKey: ['subjects'], queryFn: () => api.get<Subject[]>('/subjects') });
  const { data: instructorsData } = useQuery({ queryKey: ['users', 'instructors'], queryFn: () => api.get<User[]>('/users?role=instructor&limit=100') });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => {
      const payload = { ...data, groupNumber: Number(data.groupNumber), semester: data.deliveryType === 'external' ? null : data.semester || null };
      return api.post('/course-offerings', payload);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['course-offerings'] }); setDialogOpen(false); resetForm(); },
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, instructorId }: { id: string; instructorId: string | null }) =>
      api.patch(`/course-offerings/${id}/instructor`, { instructorId }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['course-offerings'] }); setAssignDialog(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/course-offerings/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['course-offerings'] }),
  });

  const resetForm = () => setForm({ subjectId: '', programType: 'MBA', language: 'en', groupNumber: 1, deliveryType: 'internal', semester: '' });

  const offerings: CourseOffering[] = (offeringsData as any)?.data?.data ?? (offeringsData as any)?.data ?? [];
  const subjects: Subject[] = (subjectsData as any)?.data?.data ?? (subjectsData as any)?.data ?? [];
  const instructors: User[] = (instructorsData as any)?.data?.data ?? (instructorsData as any)?.data ?? [];

  const getLanguageLabel = (lang: string) => lang === 'ar' ? t('courseOfferings.arabic') : t('courseOfferings.english');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('courses.title')}</h1>
        <Button onClick={() => { resetForm(); setDialogOpen(true); }}>{t('courses.addCourse')}</Button>
      </div>

      <Input placeholder={t('courses.searchCourses')} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full max-w-sm" />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : offerings.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('courses.noCourseOfferings')}</p>
      ) : (
        <div className="space-y-3">
          {offerings.map((offering) => (
            <Card
              key={offering.id}
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => router.push(`/${locale}/admin/courses/${offering.id}`)}
            >
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
                  <div>
                    <p className="font-medium">{offering.subjectName}</p>
                    <p className="text-sm text-muted-foreground">
                      {offering.programType} · {getLanguageLabel(offering.language)} · {t('courses.group')} {offering.groupNumber} · {offering.deliveryType}
                      {offering.semester ? ` · ${offering.semester}` : ''}
                    </p>
                  </div>
                  {offering.instructorName && <Badge variant="secondary">{offering.instructorName}</Badge>}
                </div>
                <div className="flex flex-wrap gap-2 sm:shrink-0" onClick={(e) => e.stopPropagation()}>
                  <Button variant="outline" size="sm" onClick={() => setAssignDialog(offering)}>
                    {offering.assignedInstructorId ? t('courses.changeInstructor') : t('courses.assignInstructor')}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => { if (confirm(t('common.confirmDeleteCourse'))) deleteMutation.mutate(offering.id); }}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('courses.addCourseOffering')}</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form); }} className="space-y-4">
            <div className="space-y-2">
              <Label>{t('courses.subject')}</Label>
              <Select value={form.subjectId} onValueChange={(v) => { if (v) setForm({ ...form, subjectId: v }); }}>
                <SelectTrigger><SelectValue placeholder={t('courses.selectSubject')} /></SelectTrigger>
                <SelectContent>{subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t('courses.program')}</Label>
                <Select value={form.programType} onValueChange={(v) => { if (v) setForm({ ...form, programType: v }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="MBA">MBA</SelectItem><SelectItem value="DBA">DBA</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('courses.language')}</Label>
                <Select value={form.language} onValueChange={(v) => { if (v) setForm({ ...form, language: v }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="en">{t('courseOfferings.english')}</SelectItem><SelectItem value="ar">{t('courseOfferings.arabic')}</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t('courses.groupNumber')}</Label>
                <Input type="number" min={1} value={form.groupNumber} onChange={(e) => setForm({ ...form, groupNumber: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>{t('courses.delivery')}</Label>
                <Select value={form.deliveryType} onValueChange={(v) => { if (v) setForm({ ...form, deliveryType: v }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="internal">{t('courseOfferings.internal')}</SelectItem><SelectItem value="external">{t('courseOfferings.external')}</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            {form.deliveryType === 'internal' && (
              <div className="space-y-2">
                <Label>{t('courses.semester')} <span className="text-destructive">*</span></Label>
                <Select value={form.semester} onValueChange={(v) => { if (v) setForm({ ...form, semester: v }); }}>
                  <SelectTrigger><SelectValue placeholder={t('courses.selectSemester')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FALL">{t('courses.semesterFall')}</SelectItem>
                    <SelectItem value="SPRING">{t('courses.semesterSpring')}</SelectItem>
                    <SelectItem value="SUMMER">{t('courses.semesterSummer')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={createMutation.isPending}>{t('common.create')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Instructor Dialog */}
      <Dialog open={!!assignDialog} onOpenChange={(open) => { if (!open) setAssignDialog(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('courses.assignInstructor')}</DialogTitle></DialogHeader>
          {assignDialog && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{assignDialog.subjectName} — {assignDialog.programType} · {t('courses.group')} {assignDialog.groupNumber}</p>
              <Select
                value={assignDialog.assignedInstructorId || ''}
                onValueChange={(v) => assignMutation.mutate({ id: assignDialog.id, instructorId: v || null })}
              >
                <SelectTrigger><SelectValue placeholder={t('courses.selectInstructor')} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t('courses.unassign')}</SelectItem>
                  {instructors.map((inst) => <SelectItem key={inst.id} value={inst.id}>{inst.firstName} {inst.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setAssignDialog(null)}>{t('common.cancel')}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
