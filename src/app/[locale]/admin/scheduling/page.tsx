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

interface ProposedLecture {
  date: string;
  startTime: string;
  endTime: string;
  dayOfWeek: string;
  isAvailable: boolean;
  conflictReason?: string;
}

interface ScheduleProposal {
  offering: { id: string; subjectName: string; programType: string; language: string; groupNumber: number };
  instructorId: string;
  semesterStart: string;
  semesterEnd: string;
  totalProposed: number;
  availableCount: number;
  conflictCount: number;
  proposals: ProposedLecture[];
}

export default function SchedulingPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();

  const [offeringId, setOfferingId] = useState('');
  const [semesterStart, setSemesterStart] = useState('');
  const [semesterEnd, setSemesterEnd] = useState('');
  const [preferredTime, setPreferredTime] = useState('09:00');
  const [hoursPerLecture, setHoursPerLecture] = useState(2);
  const [maxLectures, setMaxLectures] = useState(14);

  const [result, setResult] = useState<ScheduleProposal | null>(null);
  const [selectedSlots, setSelectedSlots] = useState<Set<number>>(new Set());

  const { data: offeringsData } = useQuery({
    queryKey: ['courseOfferings', 'all'],
    queryFn: () => api.get<{ data: CourseOffering[] }>('/course-offerings?limit=100'),
  });

  const proposeMutation = useMutation({
    mutationFn: (data: any) => api.post('/scheduling/propose', data),
    onSuccess: (res: any) => {
      const proposal: ScheduleProposal = res?.data?.data || res?.data || res;
      setResult(proposal);
      setSelectedSlots(new Set());
    },
  });

  const bulkCreateMutation = useMutation({
    mutationFn: (lectures: any[]) => {
      // Create lectures sequentially via Promise.all
      return Promise.all(lectures.map((l) => api.post('/lectures', l)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectures'] });
      alert(`Successfully created ${selectedSlots.size} lectures!`);
      setSelectedSlots(new Set());
    },
  });

  const offerings = offeringsData?.data?.data || [];
  const selectedOffering = offerings.find((o) => o.id === offeringId);

  const handlePropose = () => {
    if (!offeringId || !semesterStart || !semesterEnd) return;
    proposeMutation.mutate({
      courseOfferingId: offeringId,
      instructorId: selectedOffering?.assignedInstructorId,
      semesterStart,
      semesterEnd,
      preferredStartTime: preferredTime,
      hoursPerLecture,
      maxLectures,
    });
  };

  const toggleSlot = (index: number) => {
    setSelectedSlots((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const selectAllAvailable = () => {
    if (!result) return;
    const indices = result.proposals
      .map((p, i) => (p.isAvailable ? i : -1))
      .filter((i) => i >= 0);
    setSelectedSlots(new Set(indices));
  };

  const handleCreateLectures = () => {
    if (!result || selectedSlots.size === 0) return;
    const lectures = Array.from(selectedSlots).map((i) => {
      const p = result.proposals[i];
      return {
        courseOfferingId: result.offering.id,
        instructorId: result.instructorId,
        lectureNumber: i + 1,
        scheduledDate: p.date,
        startTime: p.startTime,
        endTime: p.endTime,
      };
    });
    bulkCreateMutation.mutate(lectures);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('scheduling.title')}</h1>

      {/* Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>{t('scheduling.configure')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('courseOfferings.title')}</Label>
              <Select value={offeringId} onValueChange={(v) => { if (v) setOfferingId(v); }}>
                <SelectTrigger><SelectValue placeholder="Select offering" /></SelectTrigger>
                <SelectContent>
                  {offerings.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.subjectName} - {o.programType} #{o.groupNumber} ({o.instructorName || 'No instructor'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('courseOfferings.instructor')}</Label>
              <Input value={selectedOffering?.instructorName || 'None assigned'} disabled />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>{t('scheduling.semesterStart')}</Label>
              <Input type="date" value={semesterStart} onChange={(e) => setSemesterStart(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t('scheduling.semesterEnd')}</Label>
              <Input type="date" value={semesterEnd} onChange={(e) => setSemesterEnd(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t('scheduling.startTime')}</Label>
              <Input type="time" value={preferredTime} onChange={(e) => setPreferredTime(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Hours per lecture</Label>
              <Select value={String(hoursPerLecture)} onValueChange={(v) => { if (v) setHoursPerLecture(parseInt(v)); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4].map((h) => <SelectItem key={h} value={String(h)}>{h}h</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 max-w-sm">
            <div className="space-y-2">
              <Label>{t('scheduling.maxLectures')}</Label>
              <Input type="number" min={1} max={40} value={maxLectures}
                onChange={(e) => setMaxLectures(parseInt(e.target.value) || 14)} />
            </div>
          </div>

          <Button onClick={handlePropose} disabled={!offeringId || !semesterStart || !semesterEnd || proposeMutation.isPending}>
            {proposeMutation.isPending ? t('common.loading') : t('scheduling.propose')}
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t('scheduling.results')}</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" onClick={selectAllAvailable}>Select All Available</Button>
              <Button onClick={handleCreateLectures} disabled={selectedSlots.size === 0 || bulkCreateMutation.isPending}>
                {bulkCreateMutation.isPending ? t('common.loading') : `Create ${selectedSlots.size} Lectures`}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center p-3 rounded-lg bg-muted">
                <p className="text-2xl font-bold">{result.totalProposed}</p>
                <p className="text-sm text-muted-foreground">Total Proposed</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-950">
                <p className="text-2xl font-bold text-green-600">{result.availableCount}</p>
                <p className="text-sm text-muted-foreground">Available</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-red-50 dark:bg-red-950">
                <p className="text-2xl font-bold text-red-600">{result.conflictCount}</p>
                <p className="text-sm text-muted-foreground">Conflicts</p>
              </div>
            </div>

            <div className="space-y-2">
              {result.proposals.map((p, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between rounded-lg border p-3 cursor-pointer transition-colors ${
                    selectedSlots.has(i)
                      ? 'border-primary bg-primary/5'
                      : p.isAvailable
                      ? 'hover:bg-muted/50'
                      : 'opacity-60'
                  }`}
                  onClick={() => p.isAvailable && toggleSlot(i)}
                >
                  <div className="flex items-center gap-4">
                    <input
                      type="checkbox"
                      checked={selectedSlots.has(i)}
                      disabled={!p.isAvailable}
                      onChange={() => toggleSlot(i)}
                      className="h-4 w-4"
                    />
                    <div>
                      <p className="font-medium">
                        {p.date} ({p.dayOfWeek})
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {p.startTime} – {p.endTime}
                      </p>
                    </div>
                  </div>
                  <div>
                    {p.isAvailable ? (
                      <Badge variant="default">{t('scheduling.available')}</Badge>
                    ) : (
                      <Badge variant="destructive">{p.conflictReason}</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
