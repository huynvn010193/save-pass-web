'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Eye, EyeOff, KeyRound, LoaderCircle, X } from 'lucide-react';
import { isValidCreatedPassword, passwordRequirements } from '@/lib/password-policy';

type Props = {
  onChange: (input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<void>;
};

export default function ChangeVaultPassword({ onChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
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

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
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
    <>
      <button type="button" className="nav-item" onClick={() => setOpen(true)}>
        <KeyRound size={19} />
        Đổi mật khẩu mở két
      </button>
      <dialog
        ref={dialog}
        className="modal change-password-modal"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <form onSubmit={submit}>
          <div className="modal-heading">
            <div>
              <span className="eyebrow">BẢO MẬT</span>
              <h2>Đổi mật khẩu mở két</h2>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Đóng đổi mật khẩu"
              disabled={busy}
              onClick={close}
            >
              <X size={21} />
            </button>
          </div>
          <p className="change-password-intro">
            Sau khi đổi, mọi phiên đăng nhập sẽ kết thúc. Hãy mở két lại bằng mật khẩu mới.
          </p>
          <label htmlFor="current-vault-password">Mật khẩu hiện tại</label>
          <input
            id="current-vault-password"
            type={visible ? 'text' : 'password'}
            required
            autoComplete="current-password"
            autoFocus
            maxLength={1024}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            disabled={busy}
          />
          <label htmlFor="new-vault-password">Mật khẩu mới</label>
          <input
            id="new-vault-password"
            type={visible ? 'text' : 'password'}
            required
            autoComplete="new-password"
            maxLength={1024}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            aria-describedby="vault-password-rules"
            disabled={busy}
          />
          <ul id="vault-password-rules" className="password-requirements">
            {passwordRequirements(newPassword).map((rule) => (
              <li key={rule.id} className={rule.met ? 'met' : ''}>
                {rule.met ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <X size={16} aria-hidden="true" />
                )}
                <span className="sr-only">{rule.met ? 'Đã đạt: ' : 'Chưa đạt: '}</span>
                {rule.label}
              </li>
            ))}
          </ul>
          <label htmlFor="confirm-vault-password">Nhập lại mật khẩu mới</label>
          <input
            id="confirm-vault-password"
            type={visible ? 'text' : 'password'}
            required
            autoComplete="new-password"
            maxLength={1024}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={busy}
            aria-invalid={Boolean(confirmPassword) && confirmPassword !== newPassword}
            aria-describedby="vault-password-feedback"
          />
          <div id="vault-password-feedback" aria-live="polite">
            {confirmPassword && confirmPassword !== newPassword && (
              <p className="form-error">Mật khẩu xác nhận chưa khớp.</p>
            )}
            {newPassword && newPassword === currentPassword && (
              <p className="form-error">Mật khẩu mới phải khác mật khẩu hiện tại.</p>
            )}
          </div>
          <button
            type="button"
            className="text-button password-visibility"
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={16} /> : <Eye size={16} />}
            {visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          </button>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-footer">
            <button type="button" className="secondary" onClick={close} disabled={busy}>
              Hủy
            </button>
            <button type="submit" className="primary" disabled={!valid || busy}>
              {busy ? <LoaderCircle size={17} className="spin" /> : <KeyRound size={17} />}
              {busy ? 'Đang cập nhật…' : 'Đổi mật khẩu'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
