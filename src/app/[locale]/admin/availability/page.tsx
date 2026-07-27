'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { AvailabilityCalendar } from '@/components/availability-calendar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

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

export default function AdminAvailabilityPage() {
  const t = useTranslations();
  const [selectedLecture, setSelectedLecture] = useState<Lecture | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('nav.availability')}</h1>
        <p className="text-sm text-muted-foreground">
          Select an instructor to view their availability and scheduled lectures
        </p>
      </div>

      <AvailabilityCalendar
        showInstructorSelector
        onLectureClick={(lec) => setSelectedLecture(lec)}
      />

      {/* Lecture Detail Dialog */}
      <Dialog open={!!selectedLecture} onOpenChange={(open) => { if (!open) setSelectedLecture(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lecture #{selectedLecture?.lectureNumber}</DialogTitle>
          </DialogHeader>
          {selectedLecture && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={
                  selectedLecture.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                  selectedLecture.status === 'completed' ? 'bg-green-100 text-green-800' :
                  selectedLecture.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }>
                  {selectedLecture.status}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Subject</span>
                  <p className="font-medium">{selectedLecture.subjectName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Instructor</span>
                  <p className="font-medium">{selectedLecture.instructorName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Date</span>
                  <p className="font-medium">{selectedLecture.scheduledDate}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Time</span>
                  <p className="font-medium">{selectedLecture.startTime?.slice(0,5)} – {selectedLecture.endTime?.slice(0,5)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Program</span>
                  <p className="font-medium">{selectedLecture.programType}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Language</span>
                  <p className="font-medium">{selectedLecture.language === 'ar' ? 'Arabic' : 'English'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Group</span>
                  <p className="font-medium">{selectedLecture.groupNumber}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedLecture(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
