'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth.store';
import { api } from '@/lib/api';
import { Calendar, BookOpen, Users, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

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

interface SidebarContentProps {
  /** Called when a nav link is clicked (mobile sheet closes itself). */
  onNavigate?: () => void;
}

export function SidebarContent({ onNavigate }: SidebarContentProps) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const locale = pathname.split('/')[1] || 'en';

  const isAdmin = user?.role === 'admin';
  const links = isAdmin ? adminLinks : instructorLinks;
  const prefix = isAdmin ? 'admin' : 'instructor';

  // Pending reschedule count badge (admin only)
  const { data: pendingData } = useQuery({
    queryKey: ['rescheduleRequests', 'pendingCount'],
    queryFn: () => api.get<unknown>('/reschedule-requests?status=pending'),
    enabled: isAdmin,
    refetchInterval: 60_000,
  });

  // Backend may return { data: [...] } or { data: { data: [...] } } — unwrap both.
  const unwrapList = (payload: unknown): unknown[] => {
    if (!payload || typeof payload !== 'object') return [];
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data;
    if (obj.data && typeof obj.data === 'object') {
      const inner = obj.data as Record<string, unknown>;
      if (Array.isArray(inner.data)) return inner.data;
    }
    return [];
  };
  const pendingCount = unwrapList(pendingData).length;

  return (
    <>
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
              onClick={onNavigate}
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {(() => { const Ic = ICONS[key]; return Ic ? <Ic className="h-4 w-4" /> : null; })()}
              {t(key)}
              {key === 'reschedule' && pendingCount > 0 && (
                <Badge variant={isActive ? 'secondary' : 'default'} className="ms-auto">{pendingCount}</Badge>
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
