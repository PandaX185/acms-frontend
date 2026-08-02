import type { Metadata, Viewport } from 'next';
import './globals.css';
import { HtmlAttributes } from '@/components/layout/html-attributes';
import { SerwistProvider } from '@serwist/turbopack/react';

export const metadata: Metadata = {
  applicationName: 'ACMS',
  title: 'ACMS - Academy Course Management System',
  description: 'Operations management platform for MBA/DBA academies',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ACMS',
  },
  formatDetection: {
    telephone: false,
  },
  icons: [
    { rel: 'icon', url: '/logo.svg', type: 'image/svg+xml' },
    { rel: 'apple-touch-icon', url: '/icons/apple-touch-icon.png' },
  ],
};

export const viewport: Viewport = {
  themeColor: '#2563eb',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <HtmlAttributes>
      <SerwistProvider swUrl="/serwist/sw.js">{children}</SerwistProvider>
    </HtmlAttributes>
  );
}
