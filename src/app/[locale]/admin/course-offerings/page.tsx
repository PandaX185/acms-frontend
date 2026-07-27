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

interface Subject { id: string; name: string; }
interface User { id: string; firstName: string; lastName: string; }
interface CourseOffering {
  id: string;
  subjectId: string;
  subjectName: string;
  programType: 'MBA' | 'DBA';
  language: 'ar' | 'en';
  groupNumber: number;
  deliveryType: 'internal' | 'external';
  semester: string | null;
  assignedInstructorId: string | null;
  instructorName: string | null;
  createdAt: string;
}

const PROGRAM_TYPES = ['MBA', 'DBA'] as const;
const LANGUAGES = ['ar', 'en'] as const;
const DELIVERY_TYPES = ['internal', 'external'] as const;
const SEMESTERS = ['FALL', 'SPRING'] as const;

function offeringDisplayName(o: CourseOffering): string {
  const lang = o.language === 'ar' ? 'عربي' : 'إنجليزي';
  const delivery = o.deliveryType === 'internal' ? 'داخلي' : 'خارجي';
  const sem = o.semester ? `/${o.semester}` : '';
  return `${o.subjectName} - ${o.programType} - ${lang} - ${o.groupNumber} - ${delivery}${sem}`;
}

export default function CourseOfferingsPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOffering, setEditingOffering] = useState<CourseOffering | null>(null);
  const [assignDialog, setAssignDialog] = useState<CourseOffering | null>(null);

  const [form, setForm] = useState({
    subjectId: '',
    programType: 'MBA' as 'MBA' | 'DBA',
    language: 'ar' as 'ar' | 'en',
    groupNumber: 1,
    deliveryType: 'internal' as 'internal' | 'external',
    semester: 'FALL' as string,
    assignedInstructorId: '',
  });

  const { data: subjectsData } = useQuery({
    queryKey: ['subjects', 'all'],
    queryFn: () => api.get<{ data: Subject[] }>('/subjects?archived=false'),
  });

  const { data: instructorsData } = useQuery({
    queryKey: ['users', 'instructors'],
    queryFn: () => api.get<{ data: User[] }>('/users?role=instructor&limit=100'),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['courseOfferings', page, search, programFilter],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (programFilter !== 'all') params.set('programType', programFilter);
      return api.get<{ data: CourseOffering[]; meta: { total: number } }>(
        `/course-offerings?${params}`,
      );
    },
  });

  const createMutation = useMutation({
    mutationFn: (d: typeof form) => {
      const payload = { ...d };
      if (payload.deliveryType === 'external') delete (payload as any).semester;
      if (payload.deliveryType === 'internal' && !payload.semester) payload.semester = 'FALL';
      if (!payload.assignedInstructorId) delete (payload as any).assignedInstructorId;
      return api.post('/course-offerings', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courseOfferings'] });
      setDialogOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, d }: { id: string; d: Partial<typeof form> }) =>
      api.patch(`/course-offerings/${id}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courseOfferings'] });
      setDialogOpen(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/course-offerings/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['courseOfferings'] }),
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, instructorId }: { id: string; instructorId: string | null }) =>
      api.patch(`/course-offerings/${id}/instructor`, { instructorId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courseOfferings'] });
      setAssignDialog(null);
    },
  });

  const resetForm = () => {
    setForm({
      subjectId: '', programType: 'MBA', language: 'ar', groupNumber: 1,
      deliveryType: 'internal', semester: 'FALL', assignedInstructorId: '',
    });
    setEditingOffering(null);
  };

  const openCreate = () => { resetForm(); setDialogOpen(true); };

  const openEdit = (o: CourseOffering) => {
    setEditingOffering(o);
    setForm({
      subjectId: o.subjectId,
      programType: o.programType,
      language: o.language,
      groupNumber: o.groupNumber,
      deliveryType: o.deliveryType,
      semester: o.semester || 'FALL',
      assignedInstructorId: o.assignedInstructorId || '',
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingOffering) {
      updateMutation.mutate({ id: editingOffering.id, d: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const offerings = data?.data?.data || [];
  const total = data?.data?.meta?.total || 0;
  const subjects = subjectsData?.data?.data || [];
  const instructors = instructorsData?.data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('courseOfferings.title')}</h1>
        <Button onClick={openCreate}>{t('common.create')}</Button>
      </div>

      <div className="flex gap-4">
        <Input placeholder={t('common.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="max-w-sm" />
        <Select value={programFilter} onValueChange={(v) => { if (v) { setProgramFilter(v); setPage(1); } }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Programs" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Programs</SelectItem>
            {PROGRAM_TYPES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{total} course offerings</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>{t('common.loading')}</p>
          ) : offerings.length === 0 ? (
            <p className="text-muted-foreground">{t('common.noData')}</p>
          ) : (
            <div className="space-y-2">
              {offerings.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-1">
                    <p className="font-medium">{offeringDisplayName(o)}</p>
                    <p className="text-sm text-muted-foreground">
                      {o.instructorName || 'No instructor assigned'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={o.programType === 'MBA' ? 'default' : 'secondary'}>{o.programType}</Badge>
                    <Badge variant="outline">{o.language === 'ar' ? 'عربي' : 'EN'}</Badge>
                    <Badge variant="outline">{o.deliveryType}</Badge>
                    {o.semester && <Badge variant="outline">{o.semester}</Badge>}
                    <Button variant="outline" size="sm" onClick={() => setAssignDialog(o)}>
                      {t('courseOfferings.instructor')}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openEdit(o)}>
                      {t('common.edit')}
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => {
                      if (confirm(t('common.confirmDelete'))) deleteMutation.mutate(o.id);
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

      {total > 20 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('common.back')}</Button>
          <span className="flex items-center px-4 text-sm text-muted-foreground">Page {page}</span>
          <Button variant="outline" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>{t('common.next')}</Button>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingOffering ? t('common.edit') : t('common.create')} Course Offering</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>{t('courseOfferings.subject')}</Label>
              <Select value={form.subjectId} onValueChange={(v) => { if (v) setForm({ ...form, subjectId: v }); }}>
                <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('courseOfferings.programType')}</Label>
                <Select value={form.programType} onValueChange={(v) => { if (v) setForm({ ...form, programType: v as any }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PROGRAM_TYPES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('courseOfferings.language')}</Label>
                <Select value={form.language} onValueChange={(v) => { if (v) setForm({ ...form, language: v as any }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ar">{t('courseOfferings.arabic')}</SelectItem>
                    <SelectItem value="en">{t('courseOfferings.english')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('courseOfferings.groupNumber')}</Label>
                <Select value={String(form.groupNumber)} onValueChange={(v) => { if (v) setForm({ ...form, groupNumber: parseInt(v) }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1,2,3,4,5,6,7,8,9].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('courseOfferings.deliveryType')}</Label>
                <Select value={form.deliveryType} onValueChange={(v) => { if (v) setForm({ ...form, deliveryType: v as any }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">{t('courseOfferings.internal')}</SelectItem>
                    <SelectItem value="external">{t('courseOfferings.external')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {form.deliveryType === 'internal' && (
              <div className="space-y-2">
                <Label>{t('courseOfferings.semester')}</Label>
                <Select value={form.semester} onValueChange={(v) => { if (v) setForm({ ...form, semester: v }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SEMESTERS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>{t('courseOfferings.instructor')}</Label>
              <Select value={form.assignedInstructorId} onValueChange={(v) => setForm({ ...form, assignedInstructorId: v || '' })}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {instructors.map((i) => <SelectItem key={i.id} value={i.id}>{i.firstName} {i.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingOffering ? t('common.save') : t('common.create')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Instructor Dialog */}
      <Dialog open={!!assignDialog} onOpenChange={(open) => { if (!open) setAssignDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('courseOfferings.instructor')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {assignDialog ? offeringDisplayName(assignDialog) : ''}
            </p>
            <Select
              value={assignDialog?.assignedInstructorId || ''}
              onValueChange={(v) => {
                if (assignDialog) {
                  const instructorId = v === 'none' ? null : v;
                  assignMutation.mutate({ id: assignDialog.id, instructorId });
                }
              }}
            >
              <SelectTrigger><SelectValue placeholder="Select instructor" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {instructors.map((i) => <SelectItem key={i.id} value={i.id}>{i.firstName} {i.lastName}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
