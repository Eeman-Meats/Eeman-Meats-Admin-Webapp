import type { Metadata } from 'next';
import './globals.css';
import 'lenis/dist/lenis.css';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: 'Eeman Meats Admin',
  description: 'Eeman Meats operations dashboard',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
