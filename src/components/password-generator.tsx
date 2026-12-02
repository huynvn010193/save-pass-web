'use client';

import { useState, type FormEvent } from 'react';
import { Copy, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { isValidCreatedPassword } from '@/lib/password-policy';
import { cn } from '@/lib/utils';
import PasswordInput from '@/components/password-input';
import PasswordRequirements from '@/components/password-requirements';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

type Props = {
  generated: string;
  onRegenerate: () => void;
  onCopy: (password: string) => void;
  onUse: (password: string) => void;
};

const modeItemClass =
  'h-10 flex-1 rounded-[7px] px-5 text-sm font-semibold text-brand-muted hover:bg-white/60 data-[state=on]:bg-white data-[state=on]:text-primary data-[state=on]:shadow-sm md:flex-none';

export default function PasswordGenerator({ generated, onRegenerate, onCopy, onUse }: Props) {
  const [mode, setMode] = useState<'random' | 'manual'>('random');
  const [manual, setManual] = useState('');
  const [visible, setVisible] = useState(false);
  const value = mode === 'manual' ? manual : generated;
  const valid = isValidCreatedPassword(value);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (valid) onUse(value);
  }

  return (
    <section className="rounded-xl border bg-card px-4 py-8 text-center md:px-6 md:py-12">
      <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-accent text-[#4f8467]">
        <Sparkles className="size-7" />
      </div>
      <h2 className="text-2xl font-bold tracking-tight">Tạo một mật khẩu thật mạnh</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Tạo ngẫu nhiên hoặc tự nhập mật khẩu theo ý bạn.
      </p>
      <ToggleGroup
        type="single"
        value={mode}
        onValueChange={(next) => next && setMode(next as 'random' | 'manual')}
        aria-label="Cách tạo mật khẩu"
        spacing={1}
        className="mx-auto mt-6 w-full rounded-[10px] border border-[#e2eae5] bg-[#f0f4f2] p-1 md:w-fit"
      >
        <ToggleGroupItem value="random" className={modeItemClass}>
          Ngẫu nhiên
        </ToggleGroupItem>
        <ToggleGroupItem value="manual" className={modeItemClass}>
          Tự nhập
        </ToggleGroupItem>
      </ToggleGroup>
      <form onSubmit={submit} className="mx-auto max-w-130">
        {mode === 'manual' ? (
          <>
            <Label htmlFor="manual-password" className="mt-6 mb-2 text-left">
              Mật khẩu bạn muốn tạo
            </Label>
            <PasswordInput
              id="manual-password"
              visible={visible}
              onToggle={() => setVisible(!visible)}
              toggleLabel={visible ? 'Ẩn mật khẩu tự nhập' : 'Hiện mật khẩu tự nhập'}
              value={manual}
              onChange={(event) => setManual(event.target.value)}
              maxLength={1024}
              autoComplete="new-password"
              spellCheck={false}
              autoCapitalize="none"
              placeholder="Nhập mật khẩu của bạn"
              aria-describedby="manual-password-rules manual-password-status"
              aria-invalid={manual.length > 0 && !valid}
              className="h-13 bg-[#f8fbf9] font-mono text-base text-[#365f48] placeholder:font-sans md:text-lg"
            />
            <PasswordRequirements
              id="manual-password-rules"
              value={manual}
              className="my-4.5 md:grid-cols-2"
            />
            <p
              id="manual-password-status"
              className={cn(
                'mt-4 mb-6 text-sm leading-relaxed',
                valid ? 'text-primary' : 'text-muted-foreground',
              )}
              role="status"
            >
              {valid
                ? 'Mật khẩu đã đáp ứng đủ điều kiện.'
                : 'Đáp ứng đủ các điều kiện để dùng mật khẩu này.'}
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto mt-7 mb-4 flex items-center justify-between gap-2.5 rounded-[10px] border border-[#dfebe3] bg-[#f8fbf9] p-4">
              <code className="min-w-0 text-base break-all text-[#3f6f55] md:text-xl">
                {generated}
              </code>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="text-icon hover:text-primary [&_svg:not([class*='size-'])]:size-5"
                aria-label="Tạo lại"
                onClick={onRegenerate}
              >
                <RefreshCw />
              </Button>
            </div>
            <p className="mt-4 mb-6 text-sm leading-relaxed text-muted-foreground">
              20 ký tự ngẫu nhiên, kết hợp chữ, số và ký hiệu.
            </p>
          </>
        )}
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            className="h-11 px-4"
            disabled={!valid}
            onClick={() => {
              if (valid) onCopy(value);
            }}
          >
            <Copy /> Sao chép
          </Button>
          <Button type="submit" className="h-11 px-4" disabled={!valid}>
            <Plus /> Dùng mật khẩu này
          </Button>
        </div>
      </form>
    </section>
  );
}
