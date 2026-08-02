'use client';

import { SidebarContent } from '@/components/layout/sidebar-content';
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet';

export function Sidebar() {
  return (
    <aside className="hidden h-screen w-64 flex-col border-e bg-card md:flex">
      <SidebarContent />
    </aside>
  );
}

export function MobileSidebar({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-3/4 p-0 sm:max-w-sm">
        {/* SheetTitle is required by base-ui dialog for a11y; visually hidden */}
        <SheetTitle className="sr-only">ACMS</SheetTitle>
        <SidebarContent onNavigate={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
