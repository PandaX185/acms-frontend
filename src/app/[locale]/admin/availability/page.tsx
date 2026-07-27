'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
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

interface User {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface Availability {
  id: string;
  instructorId: string;
  instructorName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

const DAYS = [0, 1, 2, 3, 4, 5, 6];
const DAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_NAMES_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const HOURS = Array.from({ length: 14 }, (_, i) => `${String(i + 7).padStart(2, '0')}:00`);

export default function AvailabilityPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [selectedInstructor, setSelectedInstructor] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<Availability | null>(null);

  const [form, setForm] = useState({
    instructorId: '',
    dayOfWeek: 0,
    startTime: '09:00',
    endTime: '11:00',
  });

  // Fetch instructors
  const { data: instructorsData } = useQuery({
    queryKey: ['users', 'instructors'],
    queryFn: () => api.get<{ data: User[] }>(`/users?role=instructor&limit=100`),
  });

  // Fetch availability
  const { data: availabilityData, isLoading } = useQuery({
    queryKey: ['availability', selectedInstructor],
    queryFn: () => {
      const params = selectedInstructor !== 'all' ? `?instructorId=${selectedInstructor}` : '';
      return api.get<Availability[]>(`/availability${params}`);
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => api.post('/availability', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['availability'] });
      setDialogOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { dayOfWeek: number; startTime: string; endTime: string } }) =>
      api.patch(`/availability/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['availability'] });
      setDialogOpen(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/availability/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['availability'] }),
  });

  const resetForm = () => {
    setForm({ instructorId: '', dayOfWeek: 0, startTime: '09:00', endTime: '11:00' });
    setEditingSlot(null);
  };

  const openCreate = (day?: number) => {
    resetForm();
    if (day !== undefined) setForm((f) => ({ ...f, dayOfWeek: day }));
    setDialogOpen(true);
  };

  const openEdit = (slot: Availability) => {
    setEditingSlot(slot);
    setForm({
      instructorId: slot.instructorId,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSlot) {
      updateMutation.mutate({
        id: editingSlot.id,
        data: { dayOfWeek: form.dayOfWeek, startTime: form.startTime, endTime: form.endTime },
      });
    } else {
      createMutation.mutate(form);
    }
  };

  const instructors = instructorsData?.data?.data || [];
  const availability: Availability[] = availabilityData?.data || [];

  // Group availability by day
  const byDay = useMemo(() => {
    const map: Record<number, Availability[]> = {};
    for (const slot of availability) {
      if (!map[slot.dayOfWeek]) map[slot.dayOfWeek] = [];
      map[slot.dayOfWeek].push(slot);
    }
    return map;
  }, [availability]);

  const dayNames = t('courseOfferings.language') === 'اللغة' ? DAY_NAMES_AR : DAY_NAMES_EN;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('nav.availability')}</h1>
        <Button onClick={() => openCreate()}>{t('common.create')}</Button>
      </div>

      <div className="flex gap-4 items-center">
        <Select value={selectedInstructor} onValueChange={(v) => { if (v) setSelectedInstructor(v); }}>
          <SelectTrigger className="w-60">
            <SelectValue placeholder={t('nav.instructors')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('nav.instructors')} (All)</SelectItem>
            {instructors.map((inst) => (
              <SelectItem key={inst.id} value={inst.id}>
                {inst.firstName} {inst.lastName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p>{t('common.loading')}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {DAYS.map((day) => (
            <Card key={day}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">{dayNames[day]}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {(byDay[day] || []).map((slot) => (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between rounded bg-primary/10 p-2 text-xs"
                  >
                    <span className="font-mono">
                      {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 w-5 p-0 text-xs"
                        onClick={() => openEdit(slot)}
                      >
                        ✏️
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 w-5 p-0 text-xs"
                        onClick={() => deleteMutation.mutate(slot.id)}
                      >
                        🗑️
                      </Button>
                    </div>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => openCreate(day)}
                >
                  + {t('common.create')}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingSlot ? t('common.edit') : t('common.create')} {t('nav.availability')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!editingSlot && (
              <div className="space-y-2">
                <Label>{t('nav.instructors')}</Label>
                <Select
                  value={form.instructorId}
                  onValueChange={(v) => { if (v) setForm({ ...form, instructorId: v }); }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select instructor" />
                  </SelectTrigger>
                  <SelectContent>
                    {instructors.map((inst) => (
                      <SelectItem key={inst.id} value={inst.id}>
                        {inst.firstName} {inst.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>{t('nav.schedule')}</Label>
              <Select
                value={String(form.dayOfWeek)}
                onValueChange={(v) => { if (v) setForm({ ...form, dayOfWeek: parseInt(v) }); }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DAYS.map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      {dayNames[d]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Select
                  value={form.startTime}
                  onValueChange={(v) => { if (v) setForm({ ...form, startTime: v }); }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={h}>{h}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Select
                  value={form.endTime}
                  onValueChange={(v) => { if (v) setForm({ ...form, endTime: v }); }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={h}>{h}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingSlot ? t('common.save') : t('common.create')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
