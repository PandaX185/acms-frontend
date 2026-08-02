'use client';

import { useTranslations } from 'next-intl';
import { useAuthStore } from '@/stores/auth.store';
import { useRouter, usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Menu, LogOut } from 'lucide-react';

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const t = useTranslations();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split('/')[1] || 'en';

  // Derive page title from the current route (e.g. /en/admin/availability → nav.availability)
  const segment = pathname.split('/')[3];
  const pageTitle = segment && ['availability', 'courses', 'subjects', 'users', 'reschedule'].includes(segment)
    ? t(`nav.${segment}`)
    : 'ACMS';

  const toggleLocale = () => {
    const newLocale = locale === 'en' ? 'ar' : 'en';
    const pathWithoutLocale = pathname.replace(`/${locale}`, '');
    router.push(`/${newLocale}${pathWithoutLocale}`);
  };

  const handleLogout = () => {
    logout();
    router.push(`/${locale}/login`);
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-2">
        {onMenuClick && (
          <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenuClick} aria-label={t('nav.menu')}>
            <Menu className="h-5 w-5" />
          </Button>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold leading-tight">{pageTitle}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {user?.firstName} {user?.lastName} · {user?.role === 'admin' ? t('roles.admin') : t('roles.instructor')}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="outline" size="sm" onClick={toggleLocale} className="px-2.5 md:px-3">
          {locale === 'en' ? 'عربي' : 'EN'}
        </Button>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="h-4 w-4 md:hidden" />
          <span className="hidden md:inline">{t('auth.logout')}</span>
        </Button>
      </div>
    </header>
  );
}
