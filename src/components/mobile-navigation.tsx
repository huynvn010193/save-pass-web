'use client';

import { KeyRound, Sparkles, StickyNote } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  active: 'passwords' | 'notes' | 'generator';
  onPasswords: () => void;
  onNotes: () => void;
  onGenerator: () => void;
};

export default function MobileNavigation({ active, onPasswords, onNotes, onGenerator }: Props) {
  const items = [
    { id: 'passwords', label: 'Mật khẩu', icon: KeyRound, onClick: onPasswords },
    { id: 'notes', label: 'Ghi chú', icon: StickyNote, onClick: onNotes },
    { id: 'generator', label: 'Tạo mật khẩu', icon: Sparkles, onClick: onGenerator },
  ];

  return (
    <nav aria-label="Điều hướng chính" className="app-mobile-navigation lg:hidden">
      <div className="mx-auto grid h-18 max-w-140 grid-cols-3 items-center gap-2 px-4">
        {items.map(({ id, label, icon: Icon, onClick }) => (
          <button
            key={id}
            type="button"
            aria-current={active === id ? 'page' : undefined}
            onClick={onClick}
            className={cn(
              'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium text-muted-foreground transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-accent',
              active === id && 'bg-accent text-primary',
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
