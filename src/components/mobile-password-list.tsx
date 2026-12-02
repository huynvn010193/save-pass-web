'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  Eye,
  EyeOff,
  MoreVertical,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';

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
  const sheet = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = sheet.current;
    if (!selected) {
      dialog?.close();
      return;
    }
    dialog?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      dialog?.close();
    };
  }, [selected]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 761px)');
    const closeOnDesktop = () => {
      if (media.matches) setSelectedId(null);
    };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  function close() {
    sheet.current?.close();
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
      <div className="mobile-password-list">
        <p className="mobile-list-count">{entries.length} tài khoản</p>
        <ul className="mobile-account-cards">
          {entries.map((entry, index) => (
            <li key={entry.id} className="mobile-account-card">
              <div className="mobile-card-heading">
                <span className={`account-avatar avatar-${index % 5}`}>
                  {entry.title.charAt(0).toUpperCase()}
                </span>
                <div className="mobile-account-info">
                  <h3>{entry.title}</h3>
                  <p>{maskedUsername(entry.username)}</p>
                </div>
                <button
                  type="button"
                  className="icon-button mobile-more"
                  aria-label={`Thao tác với ${entry.title}`}
                  aria-haspopup="dialog"
                  aria-controls="mobile-account-actions"
                  aria-expanded={selectedId === entry.id}
                  onClick={() => setSelectedId(entry.id)}
                >
                  <MoreVertical size={22} />
                </button>
              </div>
              <div className="mobile-card-password">
                <code>{revealed[entry.id] || '••••••••••••'}</code>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${revealed[entry.id] ? 'Ẩn' : 'Hiện'} mật khẩu ${entry.title}`}
                  onClick={() => onReveal(entry)}
                >
                  {revealed[entry.id] ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
                <span className="mobile-password-divider" />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Sao chép mật khẩu ${entry.title}`}
                  onClick={() => onCopyPassword(entry)}
                >
                  <Copy size={19} />
                </button>
              </div>
              <div className="mobile-card-footer">
                <span className={`mobile-password-strength strength-${entry.strength}`}>
                  <ShieldCheck size={16} />
                  {labels[entry.strength]}
                </span>
                <span className="mobile-category">{entry.category}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <dialog
        ref={sheet}
        id="mobile-account-actions"
        className="account-bottom-sheet"
        aria-labelledby="mobile-sheet-title"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClose={() => setSelectedId(null)}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            close();
        }}
      >
        {selected && (
          <div className="bottom-sheet-content">
            <div className="bottom-sheet-handle" aria-hidden="true" />
            <div className="bottom-sheet-heading">
              <span className="account-avatar">{selected.title.charAt(0).toUpperCase()}</span>
              <div>
                <h2 id="mobile-sheet-title">{selected.title}</h2>
                <p>{maskedUsername(selected.username)}</p>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="Đóng thao tác tài khoản"
                onClick={close}
              >
                <X size={21} />
              </button>
            </div>
            <div className="bottom-sheet-actions">
              <button type="button" onClick={() => action(onCopyPassword)}>
                <Copy size={20} />
                Sao chép mật khẩu
              </button>
              {selected.username && (
                <button
                  type="button"
                  onClick={() => action((entry) => onCopyUsername(entry.username))}
                >
                  <Copy size={20} />
                  Sao chép tên đăng nhập
                </button>
              )}
              {selected.website && (
                <a
                  href={selected.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={close}
                >
                  <ArrowUpRight size={20} />
                  Mở website
                </a>
              )}
              <button type="button" onClick={() => action(onEdit)}>
                <Pencil size={20} />
                Chỉnh sửa tài khoản
              </button>
              <button
                type="button"
                className="sheet-delete-action"
                onClick={() => action(onDelete)}
              >
                <Trash2 size={20} />
                Xóa tài khoản
              </button>
            </div>
            <button type="button" className="secondary bottom-sheet-cancel" onClick={close}>
              Đóng
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
