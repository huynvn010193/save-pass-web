import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'SavePass · Két mật khẩu của bạn',
  description: 'Quản lý tài khoản và mật khẩu cá nhân với Next.js và MongoDB.',
};
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={cn('font-sans', inter.variable)}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
