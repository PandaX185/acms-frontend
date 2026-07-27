'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Trash2, Check, X } from 'lucide-react';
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
  subjectName: string;
  programType: string;
  language: string;
  groupNumber: number;
  deliveryType: string;
  semester: string | null;
  assignedInstructorId: string | null;
  instructorName: string | null;
}

interface Lecture {
  id: string;
  lectureNumber: number;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: string;
}

const STATUS_BADGES: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  rescheduled: 'bg-yellow-100 text-yellow-800',
};

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    lectureNumber: 1,
    scheduledDate: '',
    startTime: '09:00',
    endTime: '11:00',
  });

  const [bulkForm, setBulkForm] = useState({
    startDate: '',
    lectureCount: 14,
    intervalDays: 7,
    startTime: '09:00',
    endTime: '11:00',
  });

  // Fetch course details
  const { data: offeringData } = useQuery({
    queryKey: ['course-offering', id],
    queryFn: () => api.get<CourseOffering>(`/course-offerings/${id}`),
  });

  // Fetch lectures for this offering
  const { data: lecturesData, isLoading } = useQuery({
    queryKey: ['lectures', 'offering', id],
    queryFn: () => api.get<Lecture[]>(`/lectures?courseOfferingId=${id}`),
  });

  const offering: CourseOffering | undefined = (offeringData as any)?.data?.data ?? (offeringData as any)?.data;
  const lectures: Lecture[] = (lecturesData as any)?.data?.data ?? (lecturesData as any)?.data ?? [];

  // Sort lectures by date
  const sortedLectures = [...lectures].sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  // Create single lecture
  const createMutation = useMutation({
    mutationFn: (data: typeof createForm) =>
      api.post('/lectures', { courseOfferingId: id, instructorId: offering?.assignedInstructorId, ...data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectures', 'offering', id] });
      setCreateDialogOpen(false);
      setCreateForm({ lectureNumber: lectures.length + 1, scheduledDate: '', startTime: '09:00', endTime: '11:00' });
    },
  });

  // Bulk generate lectures
  const bulkMutation = useMutation({
    mutationFn: (data: typeof bulkForm) =>
      api.post('/lectures/bulk-generate', {
        courseOfferingId: id,
        instructorId: offering?.assignedInstructorId,
        ...data,
      }),
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['lectures', 'offering', id] });
      setBulkDialogOpen(false);
      const r = result?.data;
      alert(t('lectures.generatedAlert', { generated: r?.generated || 0, skipped: r?.skipped || 0 }));
    },
  });

  // Update lecture status
  const updateStatusMutation = useMutation({
    mutationFn: ({ id: lecId, status }: { id: string; status: string }) =>
      api.patch(`/lectures/${lecId}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lectures', 'offering', id] }),
  });

  // Delete lecture
  const deleteMutation = useMutation({
    mutationFn: (lecId: string) => api.delete(`/lectures/${lecId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lectures', 'offering', id] }),
  });

  const getLanguageLabel = (lang: string) => lang === 'ar' ? t('lectures.arabic') : t('lectures.english');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push('/en/admin/courses')}><ArrowLeft className="h-4 w-4" /> {t('common.back')}</Button>
        <h1 className="text-2xl font-bold">
          {offering?.subjectName || t('courses.courseDetail')}
        </h1>
      </div>

      {/* Course Info */}
      {offering && (
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div><span className="text-muted-foreground">{t('courses.program')}</span><p className="font-medium">{offering.programType}</p></div>
              <div><span className="text-muted-foreground">{t('courses.language')}</span><p className="font-medium">{getLanguageLabel(offering.language)}</p></div>
              <div><span className="text-muted-foreground">{t('courses.group')}</span><p className="font-medium">{offering.groupNumber}</p></div>
              <div><span className="text-muted-foreground">{t('courses.delivery')}</span><p className="font-medium">{offering.deliveryType}</p></div>
              <div><span className="text-muted-foreground">{t('courses.instructor')}</span><p className="font-medium">{offering.instructorName || t('common.notAssigned')}</p></div>
              {offering.semester && <div><span className="text-muted-foreground">{t('courses.semester')}</span><p className="font-medium">{offering.semester}</p></div>}
              <div><span className="text-muted-foreground">{t('courses.totalLectures')}</span><p className="font-medium">{lectures.length}</p></div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lectures Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t('lectures.titleCount', { count: lectures.length })}</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBulkDialogOpen(true)}>{t('lectures.bulkGenerate')}</Button>
          <Button onClick={() => {
            setCreateForm({ lectureNumber: lectures.length + 1, scheduledDate: '', startTime: '09:00', endTime: '11:00' });
            setCreateDialogOpen(true);
          }}>{t('lectures.addLecture')}</Button>
        </div>
      </div>

      {/* Lectures List */}
      <Card>
        <CardContent className="p-4">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
          ) : sortedLectures.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('lectures.noLecturesScheduled')}</p>
          ) : (
            <div className="space-y-2">
              {sortedLectures.map((lec) => (
                <div key={lec.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-mono text-muted-foreground w-8">#{lec.lectureNumber}</span>
                    <div>
                      <p className="text-sm font-medium">{lec.scheduledDate}</p>
                      <p className="text-xs text-muted-foreground">{lec.startTime?.slice(0, 5)} – {lec.endTime?.slice(0, 5)}</p>
                    </div>
                    <Badge variant="outline" className={STATUS_BADGES[lec.status]}>{t(`lectures.status.${lec.status}`)}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {lec.status === 'scheduled' && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => updateStatusMutation.mutate({ id: lec.id, status: 'completed' })}>
                          <Check className="h-4 w-4" /> {t('lectures.complete')}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => updateStatusMutation.mutate({ id: lec.id, status: 'cancelled' })}>
                          <X className="h-4 w-4" /> {t('lectures.cancel')}
                        </Button>
                      </>
                    )}
                    <Button variant="destructive" size="sm" onClick={() => { if (confirm(t('common.confirmDeleteLecture'))) deleteMutation.mutate(lec.id); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Lecture Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('lectures.addLectureTitle')}</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(createForm); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('lectures.lectureNumber')}</Label>
                <Input type="number" min={1} value={createForm.lectureNumber}
                  onChange={(e) => setCreateForm({ ...createForm, lectureNumber: parseInt(e.target.value) || 1 })} />
              </div>
              <div className="space-y-2">
                <Label>{t('lectures.date')}</Label>
                <Input type="date" value={createForm.scheduledDate}
                  onChange={(e) => setCreateForm({ ...createForm, scheduledDate: e.target.value })} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('lectures.startTime')}</Label>
                <Input type="time" value={createForm.startTime}
                  onChange={(e) => setCreateForm({ ...createForm, startTime: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('lectures.endTime')}</Label>
                <Input type="time" value={createForm.endTime}
                  onChange={(e) => setCreateForm({ ...createForm, endTime: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={createMutation.isPending}>{t('common.create')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Generate Dialog */}
      <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('lectures.bulkGenerateTitle')}</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); bulkMutation.mutate(bulkForm); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('lectures.startDate')}</Label>
                <Input type="date" value={bulkForm.startDate}
                  onChange={(e) => setBulkForm({ ...bulkForm, startDate: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>{t('lectures.numberOfLectures')}</Label>
                <Input type="number" min={1} max={40} value={bulkForm.lectureCount}
                  onChange={(e) => setBulkForm({ ...bulkForm, lectureCount: parseInt(e.target.value) || 1 })} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>{t('lectures.intervalDays')}</Label>
                <Input type="number" min={1} max={30} value={bulkForm.intervalDays}
                  onChange={(e) => setBulkForm({ ...bulkForm, intervalDays: parseInt(e.target.value) || 7 })} />
              </div>
              <div className="space-y-2">
                <Label>{t('lectures.startTime')}</Label>
                <Input type="time" value={bulkForm.startTime}
                  onChange={(e) => setBulkForm({ ...bulkForm, startTime: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('lectures.endTime')}</Label>
                <Input type="time" value={bulkForm.endTime}
                  onChange={(e) => setBulkForm({ ...bulkForm, endTime: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBulkDialogOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={bulkMutation.isPending}>{t('lectures.bulkGenerate')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
