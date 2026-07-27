'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useAuthStore } from '@/stores/auth.store';

const adminLinks = [
  { key: 'dashboard', path: 'dashboard' },
  { key: 'users', path: 'users' },
  { key: 'subjects', path: 'subjects' },
  { key: 'courseOfferings', path: 'course-offerings' },
  { key: 'availability', path: 'availability' },
  { key: 'schedule', path: 'scheduling' },
  { key: 'lectures', path: 'lectures' },
  { key: 'reschedule', path: 'reschedule' },
  { key: 'notifications', path: 'notifications' },
] as const;

const instructorLinks = [
  { key: 'dashboard', path: 'dashboard' },
  { key: 'myCourses', path: 'dashboard' },
  { key: 'mySchedule', path: 'dashboard' },
  { key: 'availability', path: 'dashboard' },
  { key: 'notifications', path: 'dashboard' },
] as const;

export function Sidebar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const locale = pathname.split('/')[1] || 'en';

  const links = user?.role === 'admin' ? adminLinks : instructorLinks;
  const prefix = user?.role === 'admin' ? 'admin' : 'instructor';

  return (
    <aside className="flex h-screen w-64 flex-col border-r bg-card">
      <div className="border-b p-6">
        <h1 className="text-lg font-bold">{t('dashboard').split(' ')[0]} ACMS</h1>
        <p className="text-sm text-muted-foreground">{user?.role === 'admin' ? 'Admin' : 'Instructor'}</p>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {links.map(({ key, path }) => {
          const href = `/${locale}/${prefix}/${path}`;
          const isActive = pathname === href;
          return (
            <Link
              key={key}
              href={href}
              className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {t(key)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
