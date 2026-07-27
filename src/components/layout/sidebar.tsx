'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useAuthStore } from '@/stores/auth.store';

const adminLinks = [
  { key: 'users', path: 'users' },
  { key: 'subjects', path: 'subjects' },
  { key: 'courses', path: 'courses' },
  { key: 'availability', path: 'availability' },
  { key: 'lectures', path: 'lectures' },
  { key: 'scheduling', path: 'scheduling' },
  { key: 'reschedule', path: 'reschedule' },
] as const;

const instructorLinks = [
  { key: 'courses', path: 'courses' },
  { key: 'availability', path: 'availability' },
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
        <h1 className="text-lg font-bold">ACMS</h1>
        <p className="text-sm text-muted-foreground capitalize">{user?.role}</p>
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
