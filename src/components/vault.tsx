'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Archive,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Copy,
  Database,
  Eye,
  EyeOff,
  Folder,
  Globe,
  KeyRound,
  LayoutGrid,
  LockKeyhole,
  Menu,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  Pencil,
  LoaderCircle,
  LogOut,
} from 'lucide-react';
import { categories, strength } from '@/lib/validation';
import PasswordGenerator from '@/components/password-generator';
import ChangeVaultPassword from '@/components/change-vault-password';
import MobilePasswordList, { type MobileEntry as Entry } from '@/components/mobile-password-list';

type Draft = {
  title: string;
  username: string;
  website: string;
  password: string;
  category: (typeof categories)[number];
  notes: string;
};
const blank: Draft = {
  title: '',
  username: '',
  website: '',
  password: '',
  category: 'Cá nhân',
  notes: '',
};
const strengthLabels = ['Yếu', 'Trung bình', 'Khá tốt', 'Mạnh'];
function generate() {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%&*?'];
  const pick = (s: string) => {
    const n = new Uint32Array(1);
    const limit = 4294967296 - (4294967296 % s.length);
    do {
      crypto.getRandomValues(n);
    } while (n[0] >= limit);
    return s[n[0] % s.length];
  };
  const chars = sets.map(pick);
  for (let i = 4; i < 20; i++) chars.push(pick(sets.join('')));
  for (let i = chars.length - 1; i > 0; i--) {
    const n = new Uint32Array(1);
    crypto.getRandomValues(n);
    const j = n[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
export default function Vault() {
  const [auth, setAuth] = useState<boolean | null>(null);
  const [master, setMaster] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [section, setSection] = useState('Tất cả mật khẩu');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [show, setShow] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [generated, setGenerated] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const revealTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const notice = (message: string) => setToast(message);
  async function api(path: string, options?: RequestInit) {
    const response = await fetch(`/api${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      cache: 'no-store',
    });
    const data = await response.json();
    if (response.status === 401 && path !== '/auth') {
      setAuth(false);
      setEntries([]);
      setRevealed({});
    }
    if (!response.ok) throw new Error(data.error || 'Có lỗi xảy ra.');
    return data;
  }
  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api('/passwords');
      setEntries(data.entries);
      setConnected(true);
    } catch (e) {
      setError((e as Error).message);
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    fetch('/api/auth', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setAuth(Boolean(d.authenticated)))
      .catch(() => {
        setAuth(false);
        setError('Không thể kết nối máy chủ.');
      });
  }, []);
  useEffect(() => {
    if (auth) void load();
  }, [auth]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (deleting) deleteDialog.current?.showModal();
    else deleteDialog.current?.close();
  }, [deleting]);
  useEffect(() => () => revealTimers.current.forEach(clearTimeout), []);
  async function unlock(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/auth', { method: 'POST', body: JSON.stringify({ password: master }) });
      setMaster('');
      setAuth(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function lock() {
    try {
      await api('/auth', { method: 'DELETE' });
      setAuth(false);
      setEntries([]);
      setRevealed({});
      setDraft(blank);
      setModal(false);
      setConnected(false);
      setGenerated('');
    } catch (e) {
      notice((e as Error).message);
    }
  }
  async function changeVaultPassword(input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) {
    await api('/auth/password', { method: 'PUT', body: JSON.stringify(input) });
    setAuth(false);
    setEntries([]);
    setRevealed({});
    setDraft(blank);
    setModal(false);
    setConnected(false);
    setGenerated('');
    setMaster('');
    setShow(false);
    setError('Đã đổi mật khẩu thành công. Vui lòng mở két bằng mật khẩu mới.');
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(editing ? `/passwords/${editing}` : '/passwords', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(draft),
      });
      setModal(false);
      setDraft(blank);
      setRevealed({});
      notice(editing ? 'Đã cập nhật tài khoản' : 'Đã lưu mật khẩu an toàn');
      await load();
    } catch (e) {
      notice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function newEntry() {
    setEditing(null);
    setDraft(blank);
    setShow(false);
    setModal(true);
  }
  async function secret(entry: Entry) {
    return api(`/passwords/${entry.id}/reveal`, { method: 'POST' });
  }
  async function edit(entry: Entry) {
    try {
      const data = await secret(entry);
      setDraft({
        title: entry.title,
        username: entry.username,
        website: entry.website,
        category: entry.category as Draft['category'],
        password: data.password,
        notes: data.notes,
      });
      setEditing(entry.id);
      setShow(false);
      setModal(true);
    } catch (e) {
      notice((e as Error).message);
    }
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      notice('Đã sao chép vào clipboard');
    } catch {
      notice('Trình duyệt không cho phép sao chép. Hãy sao chép thủ công.');
    }
  }
  async function copyPassword(entry: Entry) {
    try {
      const data = await secret(entry);
      await copy(data.password);
    } catch (e) {
      notice((e as Error).message);
    }
  }
  async function reveal(entry: Entry) {
    if (revealed[entry.id]) {
      setRevealed((v) => {
        const next = { ...v };
        delete next[entry.id];
        return next;
      });
      return;
    }
    try {
      const data = await secret(entry);
      setRevealed((v) => ({ ...v, [entry.id]: data.password }));
      revealTimers.current.push(
        setTimeout(
          () =>
            setRevealed((v) => {
              const next = { ...v };
              delete next[entry.id];
              return next;
            }),
          15000,
        ),
      );
    } catch (e) {
      notice((e as Error).message);
    }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/passwords/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      setRevealed({});
      await load();
      notice('Đã xóa tài khoản');
    } catch (e) {
      notice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const filtered = entries
    .filter(
      (e) =>
        (categories.includes(section as Draft['category']) ? e.category === section : true) &&
        `${e.title} ${e.username} ${e.website}`.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'name' ? a.title.localeCompare(b.title) : b.updatedAt.localeCompare(a.updatedAt),
    );
  const choose = (name: string) => {
    setSection(name);
    setMobileNav(false);
  };
  if (auth === null)
    return (
      <main className="opening">
        <LoaderCircle className="spin" /> Đang mở SavePass…
      </main>
    );
  if (!auth)
    return (
      <main className="unlock-page">
        <div className="unlock-decoration">
          <span className="eyebrow">KHÔNG GIAN RIÊNG CỦA BẠN</span>
          <h1>
            Một chiếc két.
            <br />
            An tâm mỗi ngày.
          </h1>
          <p>Tất cả tài khoản quan trọng, trong một nơi ngăn nắp và được bảo vệ.</p>
          <div className="giant-lock">
            <LockKeyhole size={100} strokeWidth={1} />
          </div>
          <span className="unlock-footer">
            <ShieldCheck size={18} /> Mã hóa AES-256-GCM · Next.js + MongoDB
          </span>
        </div>
        <section className="unlock-card">
          <div className="brand">
            <span className="brand-icon">
              <KeyRound size={23} />
            </span>
            save<span className="brand-light">pass</span>
            <span className="brand-period">.</span>
          </div>
          <div className="unlock-heading">
            <span className="mini-icon">
              <LockKeyhole size={26} />
            </span>
            <h2>Chào mừng trở lại</h2>
            <p>Mở khóa két mật khẩu của bạn để bắt đầu.</p>
          </div>
          <form onSubmit={unlock}>
            <label htmlFor="master">Mật khẩu mở két</label>
            <div className="input-with-action">
              <input
                id="master"
                type={show ? 'text' : 'password'}
                value={master}
                onChange={(e) => setMaster(e.target.value)}
                autoComplete="current-password"
                required
                autoFocus
                placeholder="Nhập mật khẩu mở két"
              />
              <button
                type="button"
                className="icon-button"
                aria-label="Hiện hoặc ẩn mật khẩu"
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary full" disabled={busy}>
              {busy ? <LoaderCircle size={18} className="spin" /> : <LockKeyhole size={18} />}{' '}
              {busy ? 'Đang mở khóa…' : 'Mở khóa két'}
            </button>
          </form>
          <p className="setup-hint">
            Lần đầu sử dụng? Mật khẩu ban đầu nằm trong phần chú thích của file{' '}
            <code>.env.local</code> trong dự án.
          </p>
        </section>
      </main>
    );
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'is-open' : ''}`}>
        <div className="brand">
          <span className="brand-icon">
            <KeyRound size={22} />
          </span>
          save<span className="brand-light">pass</span>
          <span className="brand-period">.</span>
        </div>
        <div className="workspace">
          <span className="workspace-avatar">P</span>
          <div>
            <strong>Két cá nhân</strong>
            <small>Không gian của bạn</small>
          </div>
          <LockKeyhole size={15} />
        </div>
        <p className="nav-label">KHÔNG GIAN LƯU TRỮ</p>
        <nav>
          {[{ name: 'Tất cả mật khẩu', icon: LayoutGrid, count: entries.length }].map((item) => (
            <button
              className={`nav-item ${section === item.name ? 'active' : ''}`}
              key={item.name}
              onClick={() => choose(item.name)}
            >
              <item.icon size={19} />
              {item.name}
              <span>{item.count}</span>
            </button>
          ))}
          <button
            className={`nav-item ${section === 'Tạo mật khẩu' ? 'active' : ''}`}
            onClick={() => {
              choose('Tạo mật khẩu');
              setGenerated(generate());
            }}
          >
            <Sparkles size={19} />
            Tạo mật khẩu
          </button>
        </nav>
        <p className="nav-label category-label">
          DANH MỤC <Folder size={14} />
        </p>
        <nav>
          {categories.map((category, i) => (
            <button
              className={`nav-item ${section === category ? 'active' : ''}`}
              key={category}
              onClick={() => choose(category)}
            >
              <span className={`category-dot dot-${i}`} />
              {category}
              <span>{entries.filter((e) => e.category === category).length}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <ChangeVaultPassword onChange={changeVaultPassword} />
          <div className="safe-box">
            <ShieldCheck size={23} />
            <strong>Riêng tư từ bên trong</strong>
            <p>Mật khẩu được mã hóa trước khi lưu vào MongoDB.</p>
            <span>
              AES-256-GCM <Check size={13} />
            </span>
          </div>
          <button className="profile" onClick={() => void lock()}>
            <span className="profile-avatar">B</span>
            <span>
              <strong>Bạn</strong>
              <small>Khóa két & đăng xuất</small>
            </span>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              aria-label="Mở menu"
              onClick={() => setMobileNav(!mobileNav)}
            >
              <Menu size={21} />
            </button>
            <span>Không gian cá nhân</span>
            <ChevronRight size={14} />
            <strong>Két mật khẩu</strong>
          </div>
          <div className="topbar-right">
            <span className={`connection ${connected ? 'online' : ''}`}>
              <span />
              {connected ? 'MongoDB đã kết nối' : 'Chưa kết nối MongoDB'}
            </span>
            <button className="icon-button" onClick={() => void lock()} aria-label="Khóa két">
              <LockKeyhole size={18} />
            </button>
            <span className="top-avatar">B</span>
          </div>
        </header>
        <main className="content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">GỌN GÀNG. RIÊNG TƯ. AN TOÀN.</span>
              <h1>
                Két mật khẩu của bạn<span>.</span>
              </h1>
              <p>Một nơi cho mọi tài khoản. Nhẹ đầu hơn mỗi ngày.</p>
            </div>
            <button className="primary" onClick={newEntry}>
              <Plus size={19} /> Thêm mật khẩu
            </button>
          </div>
          {error && (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button onClick={() => void load()}>Thử lại</button>
            </div>
          )}
          {section === 'Tạo mật khẩu' ? (
            <PasswordGenerator
              generated={generated}
              onRegenerate={() => setGenerated(generate())}
              onCopy={(password) => void copy(password)}
              onUse={(password) => {
                setEditing(null);
                setDraft({ ...blank, password });
                setShow(false);
                setModal(true);
              }}
            />
          ) : (
            <section className="vault-panel">
              <div className="panel-heading">
                <div>
                  <h2>
                    {section}
                    <span>{filtered.length}</span>
                  </h2>
                  <p>Quản lý và truy cập các tài khoản của bạn.</p>
                </div>
                <button
                  className="icon-button"
                  aria-label="Tải lại danh sách"
                  onClick={() => void load()}
                  disabled={loading}
                >
                  <RefreshCw size={18} className={loading ? 'spin' : ''} />
                </button>
              </div>
              <div className="toolbar">
                <div className="search">
                  <Search size={18} />
                  <input
                    aria-label="Tìm tài khoản"
                    placeholder="Tìm tên, tài khoản hoặc website…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && (
                    <button
                      className="icon-button"
                      aria-label="Xóa tìm kiếm"
                      onClick={() => setSearch('')}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
                <select aria-label="Sắp xếp" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="recent">Mới cập nhật</option>
                  <option value="name">Tên A – Z</option>
                </select>
              </div>
              <div className="table-scroll desktop-password-table">
                <table>
                  <thead>
                    <tr>
                      <th>TÀI KHOẢN</th>
                      <th>MẬT KHẨU</th>
                      <th>DANH MỤC</th>
                      <th>CẬP NHẬT</th>
                      <th>
                        <span className="sr-only">Thao tác</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((entry, i) => (
                      <tr key={entry.id}>
                        <td>
                          <div className="account-cell">
                            <span className={`account-avatar avatar-${i % 5}`}>
                              {entry.title.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <button className="entry-title" onClick={() => void edit(entry)}>
                                {entry.title}
                              </button>
                              <button
                                className="username"
                                title="Sao chép tài khoản"
                                onClick={() => void copy(entry.username)}
                              >
                                {entry.username}
                              </button>
                            </div>
                            {entry.website && (
                              <a
                                href={entry.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="website-link"
                                aria-label={`Mở ${entry.title}`}
                              >
                                <ArrowUpRight size={15} />
                              </a>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="password-cell">
                            <code>{revealed[entry.id] || '••••••••••••'}</code>
                            <button
                              className="icon-button"
                              aria-label={revealed[entry.id] ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                              onClick={() => void reveal(entry)}
                            >
                              {revealed[entry.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                            <button
                              className="icon-button"
                              aria-label="Sao chép mật khẩu"
                              onClick={() => void copyPassword(entry)}
                            >
                              <Copy size={15} />
                            </button>
                          </div>
                          <span className={`strength strength-${entry.strength}`}>
                            <i />
                            {strengthLabels[entry.strength]}
                          </span>
                        </td>
                        <td>
                          <span className="category-pill">{entry.category}</span>
                        </td>
                        <td className="date-cell">
                          {new Date(entry.updatedAt).toLocaleDateString('vi-VN')}
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              className="icon-button"
                              aria-label={`Sửa ${entry.title}`}
                              onClick={() => void edit(entry)}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              className="icon-button danger-icon"
                              aria-label={`Xóa ${entry.title}`}
                              onClick={() => setDeleting(entry)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <MobilePasswordList
                entries={filtered}
                revealed={revealed}
                onReveal={(entry) => void reveal(entry)}
                onCopyPassword={(entry) => void copyPassword(entry)}
                onCopyUsername={(username) => void copy(username)}
                onEdit={(entry) => void edit(entry)}
                onDelete={(entry) => setDeleting(entry)}
              />
              {loading && (
                <div className="loading-row">
                  <LoaderCircle size={19} className="spin" /> Đang tải tài khoản…
                </div>
              )}
              {!loading && !filtered.length && (
                <div className="empty-state">
                  <div className="empty-illustration">
                    <div className="empty-card back" />
                    <div className="empty-card">
                      <KeyRound size={27} />
                      <span />
                      <span />
                    </div>
                    <span className="empty-badge">
                      <Plus size={17} />
                    </span>
                  </div>
                  <h3>
                    {search
                      ? 'Chưa tìm thấy tài khoản'
                      : section === 'Tất cả mật khẩu'
                        ? 'Chiếc két đang chờ bạn'
                        : 'Chưa có tài khoản trong mục này'}
                  </h3>
                  <p>
                    {search
                      ? 'Thử tìm bằng tên tài khoản hoặc website khác.'
                      : 'Lưu tài khoản đầu tiên để mọi thứ luôn trong tầm tay.'}
                  </p>
                  {!search && (
                    <button className="secondary" onClick={newEntry}>
                      <Plus size={17} /> Thêm tài khoản đầu tiên
                    </button>
                  )}
                </div>
              )}
              <div className="panel-footer">
                <span>
                  {filtered.length} tài khoản{search && ' phù hợp'}
                </span>
                <span>
                  <LockKeyhole size={13} /> Chỉ hiển thị mật khẩu khi bạn yêu cầu
                </span>
              </div>
            </section>
          )}
          <div className="bottom-note">
            <div>
              <span className="note-icon">
                <ShieldCheck size={25} />
              </span>
              <div>
                <strong>Thêm một chút an tâm cho mỗi lần đăng nhập.</strong>
                <p>Dùng mật khẩu riêng cho từng tài khoản và thay đổi khi cần thiết.</p>
              </div>
            </div>
            <button
              onClick={() => {
                choose('Tạo mật khẩu');
                setGenerated(generate());
              }}
            >
              Tạo mật khẩu mạnh <Sparkles size={16} />
            </button>
          </div>
          <footer className="page-footer">
            <span>SavePass · Không gian an toàn của bạn</span>
            <span>
              <Database size={13} /> Next.js + MongoDB
            </span>
          </footer>
        </main>
      </div>
      <dialog
        ref={dialog}
        className="modal"
        onCancel={() => {
          setModal(false);
          setDraft(blank);
        }}
      >
        <form onSubmit={save}>
          <div className="modal-heading">
            <div>
              <span className="eyebrow">KÉT CÁ NHÂN</span>
              <h2>{editing ? 'Chỉnh sửa tài khoản' : 'Thêm mật khẩu mới'}</h2>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Đóng"
              onClick={() => {
                setModal(false);
                setDraft(blank);
              }}
            >
              <X size={21} />
            </button>
          </div>
          <label htmlFor="title">
            Tên tài khoản <span>*</span>
          </label>
          <input
            id="title"
            autoFocus
            required
            maxLength={100}
            placeholder="Ví dụ: Google, GitHub, Figma…"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <label htmlFor="username">Email / tên đăng nhập</label>
          <input
            id="username"
            maxLength={254}
            autoComplete="off"
            placeholder="ban@example.com"
            value={draft.username}
            onChange={(e) => setDraft({ ...draft, username: e.target.value })}
          />
          <div className="label-row">
            <label htmlFor="password">
              Mật khẩu <span>*</span>
            </label>
            <button
              className="text-button"
              type="button"
              onClick={() => setDraft({ ...draft, password: generate() })}
            >
              <Sparkles size={14} />
              Tạo ngẫu nhiên
            </button>
          </div>
          <div className="input-with-action">
            <input
              id="password"
              required
              maxLength={1024}
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              value={draft.password}
              onChange={(e) => setDraft({ ...draft, password: e.target.value })}
              placeholder="Nhập mật khẩu cần lưu"
            />
            <button
              className="icon-button"
              type="button"
              aria-label="Hiện hoặc ẩn mật khẩu"
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {draft.password && (
            <div className={`password-meter strength-${strength(draft.password)}`}>
              <div>
                <i style={{ width: `${(strength(draft.password) + 1) * 25}%` }} />
              </div>
              <span>{strengthLabels[strength(draft.password)]}</span>
            </div>
          )}
          <div className="form-grid">
            <div>
              <label htmlFor="website">Website</label>
              <input
                id="website"
                type="url"
                maxLength={2048}
                placeholder="https://example.com"
                value={draft.website}
                onChange={(e) => setDraft({ ...draft, website: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="category">Danh mục</label>
              <select
                id="category"
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as Draft['category'] })
                }
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <label htmlFor="notes">Ghi chú</label>
          <textarea
            id="notes"
            maxLength={5000}
            rows={3}
            placeholder="Thông tin bạn muốn ghi nhớ…"
            value={draft.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
          />
          <p className="encrypted-note">
            <ShieldCheck size={15} />
            Mật khẩu và ghi chú được mã hóa trước khi lưu.
          </p>
          <div className="modal-footer">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setModal(false);
                setDraft(blank);
              }}
            >
              Hủy
            </button>
            <button className="primary" disabled={busy}>
              {busy ? <LoaderCircle size={17} className="spin" /> : <CheckCheck size={17} />}
              {busy ? 'Đang lưu…' : 'Lưu mật khẩu'}
            </button>
          </div>
        </form>
      </dialog>
      <dialog ref={deleteDialog} className="modal delete-modal" onCancel={() => setDeleting(null)}>
        <div className="mini-icon delete-icon">
          <Trash2 size={25} />
        </div>
        <h2>Xóa tài khoản?</h2>
        <p>Bạn sẽ xóa “{deleting?.title}” khỏi két mật khẩu. Thao tác này không thể hoàn tác.</p>
        <div className="modal-footer">
          <button className="secondary" onClick={() => setDeleting(null)}>
            Giữ lại
          </button>
          <button className="primary destructive" disabled={busy} onClick={() => void remove()}>
            {busy ? 'Đang xóa…' : 'Xóa tài khoản'}
          </button>
        </div>
      </dialog>
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button className="icon-button" aria-label="Đóng thông báo" onClick={() => setToast('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
