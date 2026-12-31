'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, LoaderCircle, X } from 'lucide-react';
import { isValidCreatedPassword } from '@/lib/password-policy';
import PasswordRequirements from '@/components/password-requirements';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = {
  onChange: (input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<void>;
  triggerClassName?: string;
};

export default function ChangeVaultPassword({ onChange, triggerClassName }: Props) {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const valid =
    Boolean(currentPassword) &&
    isValidCreatedPassword(newPassword) &&
    newPassword === confirmPassword &&
    newPassword !== currentPassword;

  function close() {
    if (busy) return;
    setOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setVisible(false);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    try {
      await onChange({ currentPassword, newPassword, confirmPassword });
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogTrigger asChild>
        <button type="button" className={triggerClassName}>
          <KeyRound className="size-5" />
          Đổi mật khẩu mở két
        </button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="gap-0 rounded-2xl p-5 sm:max-w-137.5 md:p-7"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (window.matchMedia('(min-width: 64rem)').matches) {
            document.getElementById('current-vault-password')?.focus();
          }
        }}
      >
        <form onSubmit={submit}>
          <div className="mb-6 flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold tracking-[0.12em] text-brand-muted uppercase">
                Bảo mật
              </span>
              <DialogTitle className="mt-1.5 text-xl font-bold tracking-tight">
                Đổi mật khẩu mở két
              </DialogTitle>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              className="text-icon"
              aria-label="Đóng đổi mật khẩu"
              disabled={busy}
              onClick={close}
            >
              <X className="size-5" />
            </Button>
          </div>
          <DialogDescription className="text-sm leading-relaxed">
            Sau khi đổi, mọi phiên đăng nhập sẽ kết thúc. Hãy mở két lại bằng mật khẩu mới.
          </DialogDescription>
          <div className="mt-4 grid gap-2">
            <Label htmlFor="current-vault-password">Mật khẩu hiện tại</Label>
            <Input
              id="current-vault-password"
              type={visible ? 'text' : 'password'}
              required
              autoComplete="current-password"
              maxLength={1024}
              className="h-11"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              disabled={busy}
            />
          </div>
          <div className="mt-4 grid gap-2">
            <Label htmlFor="new-vault-password">Mật khẩu mới</Label>
            <Input
              id="new-vault-password"
              type={visible ? 'text' : 'password'}
              required
              autoComplete="new-password"
              maxLength={1024}
              className="h-11"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              aria-describedby="vault-password-rules"
              disabled={busy}
            />
          </div>
          <PasswordRequirements id="vault-password-rules" value={newPassword} className="my-3.5" />
          <div className="grid gap-2">
            <Label htmlFor="confirm-vault-password">Nhập lại mật khẩu mới</Label>
            <Input
              id="confirm-vault-password"
              type={visible ? 'text' : 'password'}
              required
              autoComplete="new-password"
              maxLength={1024}
              className="h-11"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={busy}
              aria-invalid={Boolean(confirmPassword) && confirmPassword !== newPassword}
              aria-describedby="vault-password-feedback"
            />
          </div>
          <div id="vault-password-feedback" aria-live="polite">
            {confirmPassword && confirmPassword !== newPassword && (
              <p className="mt-3 text-sm text-destructive">Mật khẩu xác nhận chưa khớp.</p>
            )}
            {newPassword && newPassword === currentPassword && (
              <p className="mt-3 text-sm text-destructive">
                Mật khẩu mới phải khác mật khẩu hiện tại.
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="link"
            className="mt-3 h-11 px-0 text-sm text-primary lg:h-10"
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
            {visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          </Button>
          {error && (
            <p className="mt-3 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2.5 border-t pt-5">
            <Button
              type="button"
              variant="outline"
              className="h-11 px-4"
              onClick={close}
              disabled={busy}
            >
              Hủy
            </Button>
            <Button type="submit" className="h-11 px-4" disabled={!valid || busy}>
              {busy ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
              {busy ? 'Đang cập nhật…' : 'Đổi mật khẩu'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
