'use client';

import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function PasswordInput({
  visible,
  onToggle,
  toggleLabel = 'Hiện hoặc ẩn mật khẩu',
  className,
  ...props
}: React.ComponentProps<'input'> & {
  visible: boolean;
  onToggle: () => void;
  toggleLabel?: string;
}) {
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        className={cn('h-11 pr-11', className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute top-1/2 right-1.5 -translate-y-1/2 text-icon hover:text-primary"
        aria-label={toggleLabel}
        onClick={onToggle}
      >
        {visible ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}
