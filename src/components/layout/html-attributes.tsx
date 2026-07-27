'use client';

import { usePathname } from 'next/navigation';

export function HtmlAttributes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Extract locale from URL: /en/... or /ar/...
  const locale = pathname.split('/')[1] || 'en';
  const isArabic = locale === 'ar';

  return (
    <html lang={locale} dir={isArabic ? 'rtl' : 'ltr'}>
      <body>{children}</body>
    </html>
  );
}
