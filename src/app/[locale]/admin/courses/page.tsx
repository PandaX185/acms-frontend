'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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

interface Subject {
  id: string;
  name: string;
}

interface User {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
}

export default function AdminCoursesPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [assignDialog, setAssignDialog] = useState<CourseOffering | null>(null);
  const [editingOffering, setEditingOffering] = useState<CourseOffering | null>(null);

  const [form, setForm] = useState({
    subjectId: '',
    programType: 'MBA',
    language: 'en',
    groupNumber: 1,
    deliveryType: 'internal',
    semester: '',
  });

  // Fetch offerings
  const { data: offeringsData, isLoading } = useQuery({
    queryKey: ['course-offerings', search],
    queryFn: () => {
      const params = search ? `?search=${encodeURIComponent(search)}` : '';
      return api.get<CourseOffering[]>(`/course-offerings${params}`);
    },
  });

  // Fetch subjects
  const { data: subjectsData } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get<Subject[]>('/subjects'),
  });

  // Fetch instructors
  const { data: instructorsData } = useQuery({
    queryKey: ['users', 'instructors'],
    queryFn: () => api.get<User[]>('/users?role=instructor&limit=100'),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => {
      const payload = {
        ...data,
        groupNumber: Number(data.groupNumber),
        semester: data.deliveryType === 'external' ? null : data.semester || null,
      };
      return api.post('/course-offerings', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      setDialogOpen(false);
      resetForm();
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, instructorId }: { id: string; instructorId: string | null }) =>
      api.patch(`/course-offerings/${id}/instructor`, { instructorId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      setAssignDialog(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/course-offerings/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['course-offerings'] }),
  });

  const resetForm = () => {
    setForm({ subjectId: '', programType: 'MBA', language: 'en', groupNumber: 1, deliveryType: 'internal', semester: '' });
    setEditingOffering(null);
  };

  const offerings: CourseOffering[] = (offeringsData as any)?.data?.data ?? (offeringsData as any)?.data ?? [];
  const subjects: Subject[] = (subjectsData as any)?.data?.data ?? (subjectsData as any)?.data ?? [];
  const instructors: User[] = (instructorsData as any)?.data?.data ?? (instructorsData as any)?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('nav.courses')}</h1>
        <Button onClick={() => { resetForm(); setDialogOpen(true); }}>+ Add Course</Button>
      </div>

      <Input
        placeholder="Search courses..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : offerings.length === 0 ? (
        <p className="text-sm text-muted-foreground">No course offerings found</p>
      ) : (
        <div className="space-y-3">
          {offerings.map((offering) => (
            <Card key={offering.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="font-medium">{offering.subjectName}</p>
                    <p className="text-sm text-muted-foreground">
                      {offering.programType} · {offering.language === 'ar' ? 'Arabic' : 'English'} · Group {offering.groupNumber} · {offering.deliveryType}
                      {offering.semester ? ` · ${offering.semester}` : ''}
                    </p>
                  </div>
                  {offering.instructorName && (
                    <Badge variant="secondary">{offering.instructorName}</Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setAssignDialog(offering)}>
                    {offering.assignedInstructorId ? 'Change Instructor' : 'Assign Instructor'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(offering.id)}>
                    🗑️
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Course Offering</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form); }} className="space-y-4">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={form.subjectId} onValueChange={(v) => { if (v) setForm({ ...form, subjectId: v }); }}>
                <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Program</Label>
                <Select value={form.programType} onValueChange={(v) => { if (v) setForm({ ...form, programType: v }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MBA">MBA</SelectItem>
                    <SelectItem value="DBA">DBA</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Language</Label>
                <Select value={form.language} onValueChange={(v) => { if (v) setForm({ ...form, language: v }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="ar">Arabic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Group #</Label>
                <Input type="number" min={1} max={9} value={form.groupNumber} onChange={(e) => setForm({ ...form, groupNumber: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>Delivery</Label>
                <Select value={form.deliveryType} onValueChange={(v) => { if (v) setForm({ ...form, deliveryType: v }); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">Internal</SelectItem>
                    <SelectItem value="external">External</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {form.deliveryType === 'internal' && (
              <div className="space-y-2">
                <Label>Semester</Label>
                <Input value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} placeholder="e.g. Fall 2026" />
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>Create</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Instructor Dialog */}
      <Dialog open={!!assignDialog} onOpenChange={(open) => { if (!open) setAssignDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Instructor</DialogTitle>
          </DialogHeader>
          {assignDialog && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {assignDialog.subjectName} — {assignDialog.programType} · Group {assignDialog.groupNumber}
              </p>
              <Select
                value={assignDialog.assignedInstructorId || ''}
                onValueChange={(v) => assignMutation.mutate({ id: assignDialog.id, instructorId: v || null })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select instructor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Unassign</SelectItem>
                  {instructors.map((inst) => (
                    <SelectItem key={inst.id} value={inst.id}>
                      {inst.firstName} {inst.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialog(null)}>Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
