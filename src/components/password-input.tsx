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
        className={cn('h-11 pr-13', className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute inset-y-0 right-0.5 my-auto size-11 text-icon hover:text-primary lg:size-10"
        aria-label={toggleLabel}
        onClick={onToggle}
      >
        {visible ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}
