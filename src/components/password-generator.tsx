'use client';

import { useState, type FormEvent } from 'react';
import { Check, Copy, Eye, EyeOff, Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import { isValidCreatedPassword, passwordRequirements } from '@/lib/password-policy';

type Props = {
  generated: string;
  onRegenerate: () => void;
  onCopy: (password: string) => void;
  onUse: (password: string) => void;
};

export default function PasswordGenerator({ generated, onRegenerate, onCopy, onUse }: Props) {
  const [mode, setMode] = useState<'random' | 'manual'>('random');
  const [manual, setManual] = useState('');
  const [visible, setVisible] = useState(false);
  const value = mode === 'manual' ? manual : generated;
  const valid = isValidCreatedPassword(value);
  const requirements = passwordRequirements(value);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (valid) onUse(value);
  }

  return (
    <section className="generator-panel">
      <div className="mini-icon">
        <Sparkles size={28} />
      </div>
      <h2>Tạo một mật khẩu thật mạnh</h2>
      <p>Tạo ngẫu nhiên hoặc tự nhập mật khẩu theo ý bạn.</p>
      <div className="generator-modes" role="group" aria-label="Cách tạo mật khẩu">
        <button type="button" aria-pressed={mode === 'random'} onClick={() => setMode('random')}>
          Ngẫu nhiên
        </button>
        <button type="button" aria-pressed={mode === 'manual'} onClick={() => setMode('manual')}>
          Tự nhập
        </button>
      </div>
      <form onSubmit={submit} className="generator-form">
        {mode === 'manual' ? (
          <>
            <label htmlFor="manual-password">Mật khẩu bạn muốn tạo</label>
            <div className="generated manual-generated">
              <input
                id="manual-password"
                type={visible ? 'text' : 'password'}
                value={manual}
                onChange={(event) => setManual(event.target.value)}
                maxLength={1024}
                autoComplete="new-password"
                spellCheck={false}
                autoCapitalize="none"
                placeholder="Nhập mật khẩu của bạn"
                aria-describedby="manual-password-rules manual-password-status"
                aria-invalid={manual.length > 0 && !valid}
              />
              <button
                type="button"
                className="icon-button"
                aria-label={visible ? 'Ẩn mật khẩu tự nhập' : 'Hiện mật khẩu tự nhập'}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <ul id="manual-password-rules" className="password-requirements">
              {requirements.map((rule) => (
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
            <p
              id="manual-password-status"
              className={`generator-status ${valid ? 'valid' : ''}`}
              role="status"
            >
              {valid
                ? 'Mật khẩu đã đáp ứng đủ điều kiện.'
                : 'Đáp ứng đủ các điều kiện để dùng mật khẩu này.'}
            </p>
          </>
        ) : (
          <>
            <div className="generated">
              <code>{generated}</code>
              <button
                type="button"
                className="icon-button"
                aria-label="Tạo lại"
                onClick={onRegenerate}
              >
                <RefreshCw size={20} />
              </button>
            </div>
            <p className="generator-status">20 ký tự ngẫu nhiên, kết hợp chữ, số và ký hiệu.</p>
          </>
        )}
        <div className="generator-actions">
          <button
            type="button"
            className="secondary"
            disabled={!valid}
            onClick={() => {
              if (valid) onCopy(value);
            }}
          >
            <Copy size={17} /> Sao chép
          </button>
          <button type="submit" className="primary" disabled={!valid}>
            <Plus size={17} /> Dùng mật khẩu này
          </button>
        </div>
      </form>
    </section>
  );
}
