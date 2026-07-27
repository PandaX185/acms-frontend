import type { Metadata } from 'next';
import './globals.css';
import { HtmlAttributes } from '@/components/layout/html-attributes';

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
    <HtmlAttributes>
      {children}
    </HtmlAttributes>
  );
}
