import { Check, X } from 'lucide-react';
import { passwordRequirements } from '@/lib/password-policy';
import { cn } from '@/lib/utils';

type Props = { id: string; value: string; className?: string };

export default function PasswordRequirements({ id, value, className }: Props) {
  return (
    <ul id={id} className={cn('grid gap-x-4 gap-y-2 text-left', className)}>
      {passwordRequirements(value).map((rule) => (
        <li
          key={rule.id}
          className={cn(
            'flex items-center gap-2 text-sm leading-normal',
            rule.met ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          {rule.met ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <X className="size-4 text-icon" aria-hidden="true" />
          )}
          <span className="sr-only">{rule.met ? 'Đã đạt: ' : 'Chưa đạt: '}</span>
          {rule.label}
        </li>
      ))}
    </ul>
  );
}
