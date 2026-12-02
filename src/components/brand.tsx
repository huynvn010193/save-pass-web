import { KeyRound } from 'lucide-react';
import { avatarClasses } from '@/lib/ui';
import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex items-center text-[26px] font-bold tracking-[-1.3px] text-[#203d39]',
        className,
      )}
    >
      <span className="mr-2.5 grid size-9 -rotate-5 place-items-center rounded-[11px] bg-brand text-white">
        <KeyRound className="size-[22px]" />
      </span>
      save<span className="font-medium">pass</span>
      <span className="text-brand-accent">.</span>
    </div>
  );
}

export function EntryAvatar({
  title,
  index,
  className,
}: {
  title: string;
  index: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-[10px] text-lg font-semibold',
        avatarClasses[index % avatarClasses.length],
        className,
      )}
      aria-hidden="true"
    >
      {title.charAt(0).toUpperCase()}
    </span>
  );
}
