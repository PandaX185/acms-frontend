'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { AvailabilityCalendar } from '@/components/availability-calendar';

export default function AdminAvailabilityPage() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const router = useRouter();
  const userId = searchParams.get('userId') || undefined;
  const userName = searchParams.get('userName');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {userId && (
          <Button variant="ghost" size="sm" onClick={() => router.push('/en/admin/users')}><ArrowLeft className="h-4 w-4" /> {t('common.back')}</Button>
        )}
        <h1 className="text-2xl font-bold">
          {userName ? `${t('nav.availability')} — ${userName}` : t('nav.availability')}
        </h1>
      </div>
      <AvailabilityCalendar userId={userId} />
    </div>
  );
}
