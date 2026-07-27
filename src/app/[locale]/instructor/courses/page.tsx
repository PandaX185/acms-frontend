'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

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

export default function InstructorCoursesPage() {
  const t = useTranslations();

  const { data: offeringsData, isLoading } = useQuery({
    queryKey: ['course-offerings', 'mine'],
    queryFn: () => api.get<CourseOffering[]>('/course-offerings/my'),
  });

  const offerings: CourseOffering[] = (offeringsData as any)?.data?.data ?? (offeringsData as any)?.data ?? [];

  const getLanguageLabel = (lang: string) => lang === 'ar' ? t('courseOfferings.arabic') : t('courseOfferings.english');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('nav.courses')}</h1>
        <p className="text-sm text-muted-foreground">{t('courses.assignedCourses')}</p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : offerings.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('courses.noCoursesAssigned')}</p>
      ) : (
        <div className="space-y-3">
          {offerings.map((offering) => (
            <Card key={offering.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{offering.subjectName}</p>
                    <p className="text-sm text-muted-foreground">
                      {offering.programType} · {getLanguageLabel(offering.language)} · {t('courses.group')} {offering.groupNumber} · {offering.deliveryType}
                      {offering.semester ? ` · ${offering.semester}` : ''}
                    </p>
                  </div>
                  <Badge variant="secondary">{offering.deliveryType}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
