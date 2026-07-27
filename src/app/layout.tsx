import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ACMS - Academy Course Management System',
  description: 'Operations management platform for MBA/DBA academies',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var locale = (window.location.pathname.split('/')[1] || 'en');
                document.documentElement.lang = locale;
                document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
              })();
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
