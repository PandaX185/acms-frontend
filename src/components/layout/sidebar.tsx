'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useAuthStore } from '@/stores/auth.store';
import { Calendar, BookOpen, Users, RotateCcw } from 'lucide-react';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  availability: Calendar,
  courses: BookOpen,
  subjects: BookOpen,
  users: Users,
  reschedule: RotateCcw,
};

const adminLinks = [
  { key: 'availability', path: 'availability' },
  { key: 'courses', path: 'courses' },
  { key: 'subjects', path: 'subjects' },
  { key: 'users', path: 'users' },
  { key: 'reschedule', path: 'reschedule' },
] as const;

const instructorLinks = [
  { key: 'availability', path: 'availability' },
  { key: 'courses', path: 'courses' },
] as const;

export function Sidebar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const locale = pathname.split('/')[1] || 'en';

  const links = user?.role === 'admin' ? adminLinks : instructorLinks;
  const prefix = user?.role === 'admin' ? 'admin' : 'instructor';

  return (
    <aside className="flex h-screen w-64 flex-col border-e bg-card">
      <div className="border-b p-6">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="" className="h-8 w-8" />
          <h1 className="text-lg font-bold">ACMS</h1>
        </div>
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
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {(() => { const Ic = ICONS[key]; return Ic ? <Ic className="h-4 w-4" /> : null; })()}
              {t(key)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
