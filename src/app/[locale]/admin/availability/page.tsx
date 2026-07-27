'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AvailabilityCalendar } from '@/components/availability-calendar';

export default function AdminAvailabilityPage() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const userId = searchParams.get('userId') || undefined;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('nav.availability')}</h1>
      <AvailabilityCalendar userId={userId} />
    </div>
  );
}
