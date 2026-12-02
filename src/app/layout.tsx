import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'SavePass · Két mật khẩu của bạn', description: 'Quản lý tài khoản và mật khẩu cá nhân với Next.js và MongoDB.' };
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="vi"><body>{children}</body></html>; }
