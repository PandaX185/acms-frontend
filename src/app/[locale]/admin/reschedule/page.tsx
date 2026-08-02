'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

interface RescheduleRequest {
  id: string; lectureId: string; requestedBy: string;
  reason: string; originalDate: string; originalStart: string; originalEnd: string;
  proposedDate: string | null; proposedStart: string | null; proposedEnd: string | null;
  status: string; adminNotes: string | null; resolvedAt: string | null;
  createdAt: string; lectureNumber: number; lectureDate: string;
  lectureStart: string; lectureEnd: string; subjectName: string;
  programType: string; groupNumber: number;
  requesterName: string; instructorName: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'default',
  approved: 'secondary',
  rejected: 'destructive',
};

// Parse UTC timestamp to local date string (YYYY-MM-DD)
// PostgreSQL DATE columns serialize as midnight UTC, but the actual date
// is in the server's timezone (UTC+3). We need to parse in local timezone.
const toLocalDate = (utcStr: string) => {
  const d = new Date(utcStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// PostgreSQL TIME columns come back as HH:MM:SS — strip the seconds for inputs
const toLocalTime = (v: string | null) => (v ? v.slice(0, 5) : '');

export default function ReschedulePage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [resolveDialog, setResolveDialog] = useState<RescheduleRequest | null>(null);
  const [resolveForm, setResolveForm] = useState({
    decision: 'approved' as 'approved' | 'rejected',
    adminNotes: '',
    newDate: '',
    newStart: '',
    newEnd: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['rescheduleRequests', statusFilter],
    queryFn: () => {
      const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      return api.get<RescheduleRequest[]>(`/reschedule-requests${params}`);
    },
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: typeof resolveForm }) =>
      api.patch(`/reschedule-requests/${id}/resolve`, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rescheduleRequests'] });
      queryClient.invalidateQueries({ queryKey: ['lectures', 'calendar'] });
      setResolveDialog(null);
    },
  });

  const requests: RescheduleRequest[] = (data as any)?.data?.data ?? (data as any)?.data ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('reschedule.title')}</h1>

      <Select value={statusFilter} onValueChange={(v) => { if (v) setStatusFilter(v); }}>
        <SelectTrigger className="w-40"><SelectValue placeholder={t('reschedule.allStatuses')} /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('reschedule.all')}</SelectItem>
          <SelectItem value="pending">{t('reschedule.pending')}</SelectItem>
          <SelectItem value="approved">{t('reschedule.approved')}</SelectItem>
          <SelectItem value="rejected">{t('reschedule.rejected')}</SelectItem>
        </SelectContent>
      </Select>

      <Card>
        <CardHeader>
          <CardTitle>{t('reschedule.requestCount', { count: requests.length })}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>{t('common.loading')}</p>
          ) : requests.length === 0 ? (
            <p className="text-muted-foreground">{t('common.noData')}</p>
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <div key={r.id} className="rounded-lg border p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">
                        #{r.lectureNumber} — {r.subjectName} ({r.programType} #{r.groupNumber})
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {t('reschedule.requestedBy')} {r.requesterName} | {t('reschedule.instructorLabel')} {r.instructorName}
                      </p>
                    </div>
                    <Badge variant={STATUS_COLORS[r.status] as any}>{t(`reschedule.${r.status}`)}</Badge>
                  </div>
                  <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="font-medium">{t('reschedule.original')}</p>
                      <p>{r.originalDate} | {r.originalStart?.slice(0, 5)}–{r.originalEnd?.slice(0, 5)}</p>
                    </div>
                    <div>
                      <p className="font-medium">{t('reschedule.proposed')}</p>
                      <p>{r.proposedDate || t('common.notAvailable')} | {r.proposedStart?.slice(0, 5) || '?'}–{r.proposedEnd?.slice(0, 5) || '?'}</p>
                    </div>
                  </div>
                  <p className="text-sm"><strong>{t('reschedule.reasonLabel')}</strong> {r.reason}</p>
                  {r.adminNotes && <p className="text-sm text-muted-foreground"><strong>{t('reschedule.adminNotesLabel')}</strong> {r.adminNotes}</p>}
                  {r.status === 'pending' && (
                    <Button variant="outline" size="sm" onClick={() => {
                      setResolveForm({
                        decision: 'approved',
                        adminNotes: '',
                        newDate: r.proposedDate ? toLocalDate(r.proposedDate) : '',
                        newStart: toLocalTime(r.proposedStart),
                        newEnd: toLocalTime(r.proposedEnd),
                      });
                      setResolveDialog(r);
                    }}>
                      {t('reschedule.resolve')}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resolve Dialog */}
      <Dialog open={!!resolveDialog} onOpenChange={(open) => { if (!open) setResolveDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('reschedule.resolve')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t('reschedule.decision')}</Label>
              <Select value={resolveForm.decision} onValueChange={(v) => { if (v) setResolveForm({ ...resolveForm, decision: v as any }); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="approved">{t('reschedule.approve')}</SelectItem>
                  <SelectItem value="rejected">{t('reschedule.reject')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {resolveForm.decision === 'approved' && (
              <>
                <div className="space-y-2">
                  <Label>{t('reschedule.newDate')}</Label>
                  <Input type="date" value={resolveForm.newDate}
                    onChange={(e) => setResolveForm({ ...resolveForm, newDate: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>{t('reschedule.startTime')}</Label>
                    <Input type="time" value={resolveForm.newStart}
                      onChange={(e) => setResolveForm({ ...resolveForm, newStart: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('reschedule.endTime')}</Label>
                    <Input type="time" value={resolveForm.newEnd}
                      onChange={(e) => setResolveForm({ ...resolveForm, newEnd: e.target.value })} />
                  </div>
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label>{t('reschedule.adminNotes')}</Label>
              <Textarea value={resolveForm.adminNotes}
                onChange={(e) => setResolveForm({ ...resolveForm, adminNotes: e.target.value })} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setResolveDialog(null)}>{t('common.cancel')}</Button>
              <Button onClick={() => resolveDialog && resolveMutation.mutate({ id: resolveDialog.id, dto: resolveForm })}
                disabled={resolveMutation.isPending}>
                {resolveForm.decision === 'approved' ? t('reschedule.approve') : t('reschedule.reject')}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
