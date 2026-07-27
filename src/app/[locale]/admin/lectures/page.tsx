'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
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
  assignedInstructorId: string | null;
  instructorName: string | null;
}

interface Lecture {
  id: string;
  courseOfferingId: string;
  instructorId: string;
  instructorName: string;
  subjectName: string;
  programType: string;
  language: string;
  groupNumber: number;
  lectureNumber: number;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: string;
}

const STATUSES = ['scheduled', 'completed', 'cancelled', 'rescheduled'] as const;

export default function LecturesPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();

  const [offeringFilter, setOfferingFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    courseOfferingId: '',
    instructorId: '',
    lectureNumber: 1,
    scheduledDate: '',
    startTime: '09:00',
    endTime: '11:00',
  });

  const [bulkForm, setBulkForm] = useState({
    courseOfferingId: '',
    instructorId: '',
    startDate: '',
    lectureCount: 14,
    intervalDays: 7,
    startTime: '09:00',
    endTime: '11:00',
  });

  // Fetch data
  const { data: offeringsData } = useQuery({
    queryKey: ['courseOfferings', 'all'],
    queryFn: () => api.get<{ data: CourseOffering[] }>('/course-offerings?limit=100'),
  });

  const { data: lecturesData, isLoading } = useQuery({
    queryKey: ['lectures', offeringFilter, statusFilter, startDate, endDate],
    queryFn: () => {
      const params = new URLSearchParams();
      if (offeringFilter !== 'all') params.set('courseOfferingId', offeringFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      return api.get<Lecture[]>(`/lectures?${params}`);
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof createForm) => api.post('/lectures', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectures'] });
      setCreateDialogOpen(false);
    },
  });

  const bulkMutation = useMutation({
    mutationFn: (data: typeof bulkForm) => api.post('/lectures/bulk-generate', data),
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['lectures'] });
      setBulkDialogOpen(false);
      const r = result?.data;
      alert(`Generated ${r?.generated || 0} lectures, skipped ${r?.skipped || 0} due to conflicts`);
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/lectures/${id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lectures'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/lectures/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lectures'] }),
  });

  // Auto-set instructor when selecting offering
  const handleCreateOfferingChange = (offeringId: string) => {
    const offering = offerings.find((o) => o.id === offeringId);
    setCreateForm((f) => ({
      ...f,
      courseOfferingId: offeringId,
      instructorId: offering?.assignedInstructorId || '',
    }));
  };

  const handleBulkOfferingChange = (offeringId: string) => {
    const offering = offerings.find((o) => o.id === offeringId);
    setBulkForm((f) => ({
      ...f,
      courseOfferingId: offeringId,
      instructorId: offering?.assignedInstructorId || '',
    }));
  };

  const offerings = offeringsData?.data?.data || [];
  const lectures: Lecture[] = lecturesData?.data || [];

  const statusBadge = (status: string) => {
    const variants: Record<string, string> = {
      scheduled: 'default',
      completed: 'secondary',
      cancelled: 'destructive',
      rescheduled: 'outline',
    };
    return <Badge variant={variants[status] as any || 'outline'}>{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('schedule.title')}</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBulkDialogOpen(true)}>
            Bulk Generate
          </Button>
          <Button onClick={() => setCreateDialogOpen(true)}>{t('common.create')}</Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center flex-wrap">
        <Select value={offeringFilter} onValueChange={(v) => { if (v) setOfferingFilter(v); }}>
          <SelectTrigger className="w-60"><SelectValue placeholder="All Offerings" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Offerings</SelectItem>
            {offerings.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.subjectName} - {o.programType} #{o.groupNumber}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={(v) => { if (v) setStatusFilter(v); }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>

        <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-40" />
        <span className="text-muted-foreground">to</span>
        <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-40" />
      </div>

      {/* Lectures List */}
      <Card>
        <CardHeader>
          <CardTitle>{lectures.length} lectures</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>{t('common.loading')}</p>
          ) : lectures.length === 0 ? (
            <p className="text-muted-foreground">{t('common.noData')}</p>
          ) : (
            <div className="space-y-2">
              {lectures.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-1">
                    <p className="font-medium">
                      #{l.lectureNumber} — {l.subjectName} ({l.programType})
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {l.scheduledDate} | {l.startTime?.slice(0, 5)}–{l.endTime?.slice(0, 5)} | {l.instructorName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {statusBadge(l.status)}
                    {l.status === 'scheduled' && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => updateStatusMutation.mutate({ id: l.id, status: 'completed' })}>
                          ✓ Complete
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => updateStatusMutation.mutate({ id: l.id, status: 'cancelled' })}>
                          ✕ Cancel
                        </Button>
                      </>
                    )}
                    <Button variant="destructive" size="sm" onClick={() => {
                      if (confirm(t('common.confirmDelete'))) deleteMutation.mutate(l.id);
                    }}>
                      {t('common.delete')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Lecture</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(createForm); }} className="space-y-4">
            <div className="space-y-2">
              <Label>{t('courseOfferings.title')}</Label>
              <Select value={createForm.courseOfferingId} onValueChange={(v) => { if (v) handleCreateOfferingChange(v); }}>
                <SelectTrigger><SelectValue placeholder="Select offering" /></SelectTrigger>
                <SelectContent>
                  {offerings.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.subjectName} - {o.programType} #{o.groupNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('courseOfferings.instructor')}</Label>
              <Input value={createForm.instructorId} disabled placeholder="Auto-filled from offering" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Lecture #</Label>
                <Input type="number" min={1} value={createForm.lectureNumber}
                  onChange={(e) => setCreateForm({ ...createForm, lectureNumber: parseInt(e.target.value) || 1 })} />
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" value={createForm.scheduledDate}
                  onChange={(e) => setCreateForm({ ...createForm, scheduledDate: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input type="time" value={createForm.startTime}
                  onChange={(e) => setCreateForm({ ...createForm, startTime: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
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
          <DialogHeader>
            <DialogTitle>Bulk Generate Lectures</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); bulkMutation.mutate(bulkForm); }} className="space-y-4">
            <div className="space-y-2">
              <Label>{t('courseOfferings.title')}</Label>
              <Select value={bulkForm.courseOfferingId} onValueChange={(v) => { if (v) handleBulkOfferingChange(v); }}>
                <SelectTrigger><SelectValue placeholder="Select offering" /></SelectTrigger>
                <SelectContent>
                  {offerings.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.subjectName} - {o.programType} #{o.groupNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('courseOfferings.instructor')}</Label>
              <Input value={bulkForm.instructorId} disabled placeholder="Auto-filled from offering" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" value={bulkForm.startDate}
                  onChange={(e) => setBulkForm({ ...bulkForm, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Number of Lectures</Label>
                <Input type="number" min={1} max={40} value={bulkForm.lectureCount}
                  onChange={(e) => setBulkForm({ ...bulkForm, lectureCount: parseInt(e.target.value) || 1 })} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Interval (days)</Label>
                <Input type="number" min={1} max={30} value={bulkForm.intervalDays}
                  onChange={(e) => setBulkForm({ ...bulkForm, intervalDays: parseInt(e.target.value) || 7 })} />
              </div>
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input type="time" value={bulkForm.startTime}
                  onChange={(e) => setBulkForm({ ...bulkForm, startTime: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input type="time" value={bulkForm.endTime}
                  onChange={(e) => setBulkForm({ ...bulkForm, endTime: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBulkDialogOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={bulkMutation.isPending}>Generate</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
