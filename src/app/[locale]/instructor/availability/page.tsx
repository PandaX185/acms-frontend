'use client';

import { useTranslations } from 'next-intl';
import { AvailabilityCalendar } from '@/components/availability-calendar';

export default function InstructorAvailabilityPage() {
  const t = useTranslations();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('nav.availability')}</h1>
      <AvailabilityCalendar />
    </div>
  );
}
