import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import ScrollbarAutohide from '@/components/scrollbar-autohide';
import { cn } from '@/lib/utils';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  applicationName: 'SavePass',
  title: 'SavePass · Két mật khẩu của bạn',
  description: 'Quản lý tài khoản và mật khẩu cá nhân với Next.js và MongoDB.',
  appleWebApp: {
    capable: true,
    title: 'SavePass',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#f7f9fa',
  colorScheme: 'light',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={cn('font-sans', inter.variable)}>
      <body>
        {children}
        <ScrollbarAutohide />
        <Toaster />
      </body>
    </html>
  );
}
