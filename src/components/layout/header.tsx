'use client';

import { useTranslations } from 'next-intl';
import { useAuthStore } from '@/stores/auth.store';
import { useRouter, usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function Header() {
  const t = useTranslations();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split('/')[1] || 'en';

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
    <header className="flex h-16 items-center justify-between border-b px-6">
      <div>
        <h2 className="text-lg font-semibold">
          {user?.firstName} {user?.lastName}
        </h2>
        <Badge variant="secondary">{user?.role === 'admin' ? t('roles.admin') : t('roles.instructor')}</Badge>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={toggleLocale}>
          {locale === 'en' ? 'عربي' : 'EN'}
        </Button>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          {t('auth.logout')}
        </Button>
      </div>
    </header>
  );
}
