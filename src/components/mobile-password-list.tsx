'use client';

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  Eye,
  EyeOff,
  MoreVertical,
  Pencil,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { strengthTextClasses } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { EntryAvatar } from '@/components/brand';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

export type MobileEntry = {
  id: string;
  title: string;
  username: string;
  website: string;
  category: string;
  strength: number;
  createdAt: string;
  updatedAt: string;
};
type Props = {
  entries: MobileEntry[];
  revealed: Record<string, string>;
  onReveal: (entry: MobileEntry) => void;
  onCopyPassword: (entry: MobileEntry) => void;
  onCopyUsername: (username: string) => void;
  onEdit: (entry: MobileEntry) => void;
  onDelete: (entry: MobileEntry) => void;
};
const labels = ['Mật khẩu yếu', 'Mật khẩu trung bình', 'Mật khẩu khá tốt', 'Mật khẩu mạnh'];
const sheetAction =
  'flex min-h-13 w-full items-center gap-3.5 rounded-lg px-2.5 py-3 text-left text-base text-[#40574d] hover:bg-accent [&_svg]:size-5';

function maskedUsername(username: string) {
  if (!username) return 'Tài khoản cá nhân';
  const at = username.indexOf('@');
  if (at >= 0) return `${username.slice(0, Math.min(2, at))}•••${username.slice(at)}`;
  if (username.length <= 4) return '••••';
  return `${username.slice(0, 2)}••••${username.slice(-2)}`;
}

export default function MobilePasswordList(props: Props) {
  const { entries, revealed, onReveal, onCopyPassword, onCopyUsername, onEdit, onDelete } = props;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = entries.find((entry) => entry.id === selectedId);
  const selectedIndex = entries.findIndex((entry) => entry.id === selectedId);

  useEffect(() => {
    // Matches Tailwind's `md` breakpoint, where the desktop table takes over.
    const media = window.matchMedia('(min-width: 48rem)');
    const closeOnDesktop = () => {
      if (media.matches) setSelectedId(null);
    };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  function close() {
    setSelectedId(null);
  }
  function action(callback: (entry: MobileEntry) => void) {
    if (!selected) return;
    const entry = selected;
    close();
    callback(entry);
  }

  return (
    <>
      <div className="px-4 pb-5 md:hidden">
        <p className="mt-0.5 mb-3.5 text-sm text-muted-foreground">{entries.length} tài khoản</p>
        <ul className="flex flex-col gap-3.5">
          {entries.map((entry, index) => (
            <li
              key={entry.id}
              className="min-w-0 rounded-2xl border border-[#e0e6e2] bg-[#f6f8f7] p-4"
            >
              <div className="mb-4 flex items-center gap-3">
                <EntryAvatar title={entry.title} index={index} className="size-11 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-base leading-snug font-semibold wrap-anywhere">
                    {entry.title}
                  </h3>
                  <p className="mt-1 text-sm wrap-anywhere text-ink-secondary">
                    {maskedUsername(entry.username)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="-mr-2 size-11 text-icon"
                  aria-label={`Thao tác với ${entry.title}`}
                  aria-haspopup="dialog"
                  aria-expanded={selectedId === entry.id}
                  onClick={() => setSelectedId(entry.id)}
                >
                  <MoreVertical className="size-5.5" />
                </Button>
              </div>
              <div className="flex min-w-0 items-center gap-0.5 rounded-xl bg-white py-1 pr-1.5 pl-3.5">
                <code className="min-w-0 flex-1 truncate text-base tracking-wider text-[#2c4036]">
                  {revealed[entry.id] || '••••••••••••'}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  className="size-11 text-icon [&_svg:not([class*='size-'])]:size-5"
                  aria-label={`${revealed[entry.id] ? 'Ẩn' : 'Hiện'} mật khẩu ${entry.title}`}
                  onClick={() => onReveal(entry)}
                >
                  {revealed[entry.id] ? <EyeOff /> : <Eye />}
                </Button>
                <span className="h-5 w-px bg-[#e1e6e3]" />
                <Button
                  type="button"
                  variant="ghost"
                  className="size-11 text-icon [&_svg:not([class*='size-'])]:size-5"
                  aria-label={`Sao chép mật khẩu ${entry.title}`}
                  onClick={() => onCopyPassword(entry)}
                >
                  <Copy />
                </Button>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'flex items-center gap-1.5 text-sm leading-normal font-medium',
                    strengthTextClasses[entry.strength],
                  )}
                >
                  <ShieldCheck className="size-4" />
                  {labels[entry.strength]}
                </span>
                <span className="text-right text-xs text-muted-foreground">{entry.category}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && close()}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="mx-auto max-h-[calc(100dvh-28px)] max-w-140 gap-0 overflow-auto rounded-t-[22px] border-0 px-5 pt-2.5 pb-[max(20px,env(safe-area-inset-bottom))]"
        >
          {selected && (
            <>
              <div
                className="mx-auto mb-5.5 h-1 w-10 rounded-full bg-[#d7dfda]"
                aria-hidden="true"
              />
              <SheetHeader className="flex-row items-center gap-3 border-b p-0 pb-5">
                <EntryAvatar title={selected.title} index={selectedIndex} />
                <div className="min-w-0 flex-1">
                  <SheetTitle className="text-xl font-semibold wrap-anywhere">
                    {selected.title}
                  </SheetTitle>
                  <SheetDescription className="mt-1 text-sm wrap-anywhere">
                    {maskedUsername(selected.username)}
                  </SheetDescription>
                </div>
              </SheetHeader>
              <div className="flex flex-col py-2.5">
                <button
                  type="button"
                  className={sheetAction}
                  onClick={() => action(onCopyPassword)}
                >
                  <Copy />
                  Sao chép mật khẩu
                </button>
                {selected.username && (
                  <button
                    type="button"
                    className={sheetAction}
                    onClick={() => action((entry) => onCopyUsername(entry.username))}
                  >
                    <Copy />
                    Sao chép tên đăng nhập
                  </button>
                )}
                {selected.website && (
                  <a
                    href={selected.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={sheetAction}
                    onClick={close}
                  >
                    <ArrowUpRight />
                    Mở website
                  </a>
                )}
                <button type="button" className={sheetAction} onClick={() => action(onEdit)}>
                  <Pencil />
                  Chỉnh sửa tài khoản
                </button>
                <button
                  type="button"
                  className={cn(
                    sheetAction,
                    'mt-1.5 rounded-none border-t pt-4.5 text-destructive hover:bg-[#fff2ef]',
                  )}
                  onClick={() => action(onDelete)}
                >
                  <Trash2 />
                  Xóa tài khoản
                </button>
              </div>
              <Button variant="secondary" className="h-12 w-full text-base" onClick={close}>
                Đóng
              </Button>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
