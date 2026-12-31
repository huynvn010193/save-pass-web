'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Copy,
  Database,
  Eye,
  EyeOff,
  Folder,
  KeyRound,
  LayoutGrid,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { categories, strength } from '@/lib/validation';
import { categoryDotClasses, strengthLabels, strengthTextClasses } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { Brand, EntryAvatar } from '@/components/brand';
import PasswordInput from '@/components/password-input';
import PasswordGenerator from '@/components/password-generator';
import Pagination from '@/components/pagination';
import NotesPanel from '@/components/notes-panel';
import ChangeVaultPassword from '@/components/change-vault-password';
import MobilePasswordList, { type MobileEntry as Entry } from '@/components/mobile-password-list';
import MobileNavigation from '@/components/mobile-navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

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

const eyebrowClass = 'text-xs font-semibold tracking-[0.12em] text-brand-muted uppercase';
const navLabelClass = 'px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase';
const navItemClass = (active = false) =>
  cn(
    'my-1 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-normal whitespace-nowrap text-sidebar-foreground transition-colors hover:bg-muted',
    active &&
      'bg-sidebar-accent font-medium text-sidebar-accent-foreground hover:bg-sidebar-accent',
  );

const PAGE_SIZE = 10;

export default function Vault() {
  const [auth, setAuth] = useState<boolean | null>(null);
  const [master, setMaster] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [section, setSection] = useState('Tất cả mật khẩu');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLElement>(null);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [show, setShow] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [generated, setGenerated] = useState('');
  const revealTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const notice = (message: string) => toast.success(message);
  const fail = (message: string) => toast.error(message);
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
      setMobileNav(false);
    } catch (e) {
      fail((e as Error).message);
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
    setMobileNav(false);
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
      if (!editing) setPage(1);
      notice(editing ? 'Đã cập nhật tài khoản' : 'Đã lưu mật khẩu an toàn');
      await load();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function closeEntry() {
    setModal(false);
    setDraft(blank);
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
      fail((e as Error).message);
    }
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      notice('Đã sao chép vào clipboard');
    } catch {
      fail('Trình duyệt không cho phép sao chép. Hãy sao chép thủ công.');
    }
  }
  async function copyPassword(entry: Entry) {
    try {
      const data = await secret(entry);
      await copy(data.password);
    } catch (e) {
      fail((e as Error).message);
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
      fail((e as Error).message);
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
      fail((e as Error).message);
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
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // Clamped so deleting the last entry of a page falls back to the previous one.
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  function changePage(next: number) {
    setPage(next);
    listRef.current?.scrollIntoView({ block: 'start' });
  }
  const choose = (name: string) => {
    setSection(name);
    setPage(1);
    setMobileNav(false);
    window.scrollTo({ top: 0 });
  };
  const openGenerator = () => {
    choose('Tạo mật khẩu');
    setGenerated(generate());
  };

  if (auth === null)
    return (
      <main className="flex min-h-dvh items-center justify-center gap-3 text-brand-muted">
        <LoaderCircle className="animate-spin" /> Đang mở SavePass…
      </main>
    );

  if (!auth)
    return (
      <main className="login-screen grid min-h-dvh bg-card lg:grid-cols-2">
        <div className="relative hidden flex-col justify-center overflow-hidden bg-brand-mint px-[9%] py-[10vh] lg:flex">
          <span className={eyebrowClass}>Không gian riêng của bạn</span>
          <h1 className="my-6 text-4xl leading-tight font-semibold tracking-tight text-brand-strong lg:text-5xl xl:text-6xl">
            Một chiếc két.
            <br />
            An tâm mỗi ngày.
          </h1>
          <p className="max-w-85 text-base leading-loose text-brand-muted">
            Tất cả tài khoản quan trọng, trong một nơi ngăn nắp và được bảo vệ.
          </p>
          <div className="mt-14 grid size-45 -rotate-9 place-items-center self-center rounded-[40px] border border-[#d6e5d9] bg-brand-mint-strong text-[#88aa93]">
            <LockKeyhole className="size-25" strokeWidth={1} />
          </div>
          <span className="mt-15 flex items-center gap-2 text-sm text-brand-muted">
            <ShieldCheck className="size-4.5" /> Mã hóa AES-256-GCM · Next.js + MongoDB
          </span>
        </div>
        <section className="w-full max-w-105 place-self-center p-7 md:max-w-112 md:p-10">
          <Brand className="mb-9 lg:mb-15" />
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-[#65967c]">
            <LockKeyhole className="size-6.5" />
          </span>
          <h2 className="mt-5 text-2xl font-bold tracking-tight">Chào mừng trở lại</h2>
          <p className="mt-3 mb-7 text-sm leading-relaxed text-muted-foreground">
            Mở khóa két mật khẩu của bạn để bắt đầu.
          </p>
          <form onSubmit={unlock} className="grid gap-2">
            <Label htmlFor="master">Mật khẩu mở két</Label>
            <PasswordInput
              id="master"
              visible={show}
              onToggle={() => setShow(!show)}
              value={master}
              onChange={(e) => setMaster(e.target.value)}
              autoComplete="current-password"
              required
              autoFocus
              placeholder="Nhập mật khẩu mở két"
            />
            {error && (
              <p className="mt-2 text-sm leading-relaxed text-destructive" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" className="mt-3 h-11 w-full text-sm" disabled={busy}>
              {busy ? <LoaderCircle className="animate-spin" /> : <LockKeyhole />}
              {busy ? 'Đang mở khóa…' : 'Mở khóa két'}
            </Button>
          </form>
          <p className="mt-6 border-t pt-5 text-sm leading-relaxed text-muted-foreground">
            Lần đầu sử dụng? Mật khẩu ban đầu nằm trong phần chú thích của file{' '}
            <code className="text-brand-muted">.env.local</code> trong dự án.
          </p>
        </section>
      </main>
    );

  const sidebar = (
    <div className="flex h-full flex-col overflow-x-hidden overflow-y-auto px-4 pt-6">
      <Brand className="px-2.5" />
      <div className="mt-6 mb-6 flex items-center gap-3 rounded-xl border bg-background p-3">
        <span className="grid size-8.5 place-items-center rounded-[9px] bg-[#e6ede7] font-semibold text-[#566b55]">
          P
        </span>
        <div>
          <strong className="block text-sm font-semibold">Két cá nhân</strong>
          <small className="mt-1 block text-xs whitespace-nowrap text-muted-foreground">
            Không gian của bạn
          </small>
        </div>
        <LockKeyhole className="ml-auto size-4 text-icon" />
      </div>
      <p className={cn(navLabelClass, 'mb-3')}>Không gian lưu trữ</p>
      <nav>
        <button
          className={navItemClass(section === 'Tất cả mật khẩu')}
          onClick={() => choose('Tất cả mật khẩu')}
        >
          <LayoutGrid className="size-5" />
          Tất cả mật khẩu
          <CountPill active={section === 'Tất cả mật khẩu'}>{entries.length}</CountPill>
        </button>
        <button className={navItemClass(section === 'Ghi chú')} onClick={() => choose('Ghi chú')}>
          <StickyNote className="size-5" />
          Ghi chú
        </button>
        <button className={navItemClass(section === 'Tạo mật khẩu')} onClick={openGenerator}>
          <Sparkles className="size-5" />
          Tạo mật khẩu
        </button>
      </nav>
      <p className={cn(navLabelClass, 'mt-8 mb-3 flex items-center justify-between')}>
        Danh mục <Folder className="size-3.5" />
      </p>
      <nav>
        {categories.map((category, i) => (
          <button
            className={navItemClass(section === category)}
            key={category}
            onClick={() => choose(category)}
          >
            <span className={cn('mx-1.5 size-2 shrink-0 rounded-[3px]', categoryDotClasses[i])} />
            {category}
            <CountPill active={section === category}>
              {entries.filter((e) => e.category === category).length}
            </CountPill>
          </button>
        ))}
      </nav>
      <div className="mt-auto pt-9">
        <ChangeVaultPassword onChange={changeVaultPassword} triggerClassName={navItemClass()} />
        <div className="mt-4 mb-5 rounded-[10px] border border-[#e8efe8] bg-[#f5f8f5] p-4 text-[#4f7360] md:p-3.5 xl:p-4">
          <ShieldCheck className="size-6" />
          <strong className="mt-2 mb-1.5 block text-sm font-semibold text-[#365746]">
            Riêng tư từ bên trong
          </strong>
          <p className="text-xs leading-relaxed text-brand-muted">
            Mật khẩu được mã hóa trước khi lưu vào MongoDB.
          </p>
          <span className="mt-3 flex items-center gap-1.5 text-xs tracking-wide">
            AES-256-GCM <Check className="size-3.5" />
          </span>
        </div>
        <button
          className="flex w-full items-center gap-3 border-t px-1 py-5 text-left"
          onClick={() => void lock()}
        >
          <UserAvatar className="size-9.5" />
          <span>
            <strong className="block text-sm font-semibold">Bạn</strong>
            <small className="mt-1 block text-xs text-muted-foreground">Khóa két & đăng xuất</small>
          </span>
          <LogOut className="ml-auto size-4.5 text-icon" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="app-shell flex min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 bg-sidebar lg:block">
        {sidebar}
      </aside>
      <Sheet open={mobileNav} onOpenChange={setMobileNav}>
        <SheetContent
          side="left"
          className="w-70 p-0 lg:hidden"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <SheetTitle className="sr-only">Menu điều hướng</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>
      <div className="w-full min-w-0 lg:ml-60">
        <header className="app-header sticky top-0 z-40 flex items-center justify-between border-b bg-card px-4 lg:static lg:px-6 xl:px-8">
          <div className="flex items-center gap-2.5 text-sm text-muted-foreground lg:gap-4">
            <Button
              variant="ghost"
              size="icon-lg"
              className="text-ink-secondary lg:hidden"
              aria-label="Mở menu"
              onClick={() => setMobileNav(true)}
            >
              <Menu className="size-5.5" />
            </Button>
            <span className="hidden lg:inline">Không gian cá nhân</span>
            <ChevronRight className="hidden size-3.5 lg:block" />
            <strong className="font-medium text-ink-secondary">
              {section === 'Ghi chú'
                ? 'Ghi chú'
                : section === 'Tạo mật khẩu'
                  ? 'Tạo mật khẩu'
                  : section === 'Tất cả mật khẩu'
                    ? 'Két mật khẩu'
                    : section}
            </strong>
          </div>
          <div className="flex items-center gap-3 lg:gap-5">
            <span
              className={cn(
                'hidden items-center gap-2 text-xs lg:flex',
                connected ? 'text-brand-muted' : 'text-muted-foreground',
              )}
            >
              <span
                className={cn('size-1.5 rounded-full', connected ? 'bg-[#67a57c]' : 'bg-[#c1c5c3]')}
              />
              {connected ? 'MongoDB đã kết nối' : 'Chưa kết nối MongoDB'}
            </span>
            <Button
              variant="ghost"
              size="icon-lg"
              className="text-icon hover:text-primary"
              onClick={() => void lock()}
              aria-label="Khóa két"
            >
              <LockKeyhole className="size-4.5" />
            </Button>
            <UserAvatar className="size-8.5 bg-[#eee8dc]" />
          </div>
        </header>
        <main className="app-content mx-auto max-w-384 min-w-0 overflow-x-clip pt-5 lg:pt-6">
          {section !== 'Ghi chú' && error && (
            <div
              className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-[#f2dcd4] bg-[#fff0ed] px-4 py-3.5 text-sm text-[#9a4f45]"
              role="alert"
            >
              <span>{error}</span>
              <button className="whitespace-nowrap underline" onClick={() => void load()}>
                Thử lại
              </button>
            </div>
          )}
          {section === 'Ghi chú' ? (
            <NotesPanel api={api} />
          ) : section === 'Tạo mật khẩu' ? (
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
            <section
              ref={listRef}
              className="min-w-0 scroll-mt-24 overflow-hidden lg:rounded-2xl lg:border lg:bg-card"
            >
              <h2 className="sr-only">{section}</h2>
              <div className="mb-4 flex flex-col gap-3 rounded-2xl border bg-card p-4 xl:flex-row xl:items-center xl:justify-between xl:gap-4 lg:mb-0 lg:rounded-none lg:border-0 lg:px-6 lg:py-5">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <div className="relative min-w-0 flex-1 md:max-w-98">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-icon" />
                    <Input
                      aria-label="Tìm tài khoản"
                      type="search"
                      enterKeyHint="search"
                      placeholder="Tìm tài khoản…"
                      className="h-11 rounded-xl bg-background pr-9 pl-10 lg:h-10"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                    {search && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="absolute top-1/2 right-1.5 -translate-y-1/2 text-icon"
                        aria-label="Xóa tìm kiếm"
                        onClick={() => {
                          setSearch('');
                          setPage(1);
                        }}
                      >
                        <X />
                      </Button>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    className="text-icon hover:text-primary"
                    aria-label="Tải lại danh sách"
                    onClick={() => void load()}
                    disabled={loading}
                  >
                    <RefreshCw className={cn('size-4.5', loading && 'animate-spin')} />
                  </Button>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <Select
                    value={sort}
                    onValueChange={(value) => {
                      setSort(value);
                      setPage(1);
                    }}
                  >
                    <SelectTrigger
                      aria-label="Sắp xếp"
                      className="h-11! min-w-0 flex-1 rounded-xl bg-card text-sm lg:h-10! xl:w-40 xl:flex-none"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">Mới cập nhật</SelectItem>
                      <SelectItem value="name">Tên A – Z</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button className="h-11 rounded-xl px-4 text-sm lg:h-10" onClick={newEntry}>
                    <Plus className="size-5" /> Thêm mật khẩu
                  </Button>
                </div>
              </div>
              <div className="hidden lg:block">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className={headClass}>Tài khoản</TableHead>
                      <TableHead className={headClass}>Mật khẩu</TableHead>
                      <TableHead className={headClass}>Danh mục</TableHead>
                      <TableHead className={cn(headClass, 'hidden xl:table-cell')}>
                        Cập nhật
                      </TableHead>
                      <TableHead className={headClass}>
                        <span className="sr-only">Thao tác</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paged.map((entry, i) => (
                      <TableRow key={entry.id}>
                        <TableCell className={cellClass}>
                          <div className="flex min-w-36 items-center gap-3">
                            <EntryAvatar title={entry.title} index={pageStart + i} />
                            <div className="min-w-0">
                              <button
                                className="block max-w-50 text-left text-sm font-semibold whitespace-normal wrap-anywhere text-foreground hover:text-primary"
                                onClick={() => void edit(entry)}
                              >
                                {entry.title}
                              </button>
                              <button
                                className="block max-w-40 truncate pt-1 text-left text-sm text-ink-secondary hover:text-foreground"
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
                                className="mt-1 self-start text-icon hover:text-primary"
                                aria-label={`Mở ${entry.title}`}
                              >
                                <ArrowUpRight className="size-4" />
                              </a>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className={cellClass}>
                          <div className="flex w-full min-w-40 items-center gap-1 xl:min-w-52">
                            <code className="min-w-0 flex-1 truncate text-sm tracking-wider">
                              {revealed[entry.id] || '••••••••••••'}
                            </code>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-icon hover:text-primary"
                              aria-label={revealed[entry.id] ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                              onClick={() => void reveal(entry)}
                            >
                              {revealed[entry.id] ? <EyeOff /> : <Eye />}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-icon hover:text-primary"
                              aria-label="Sao chép mật khẩu"
                              onClick={() => void copyPassword(entry)}
                            >
                              <Copy />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className={cellClass}>
                          <Badge
                            variant="outline"
                            className="h-7 rounded-lg border-0 bg-muted px-2.5 font-normal text-ink-secondary"
                          >
                            {entry.category}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className={cn(
                            cellClass,
                            'hidden text-sm whitespace-nowrap text-muted-foreground xl:table-cell',
                          )}
                        >
                          {new Date(entry.updatedAt).toLocaleDateString('vi-VN')}
                        </TableCell>
                        <TableCell className={cellClass}>
                          <div className="flex gap-0.5">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-icon hover:text-primary"
                              aria-label={`Sửa ${entry.title}`}
                              onClick={() => void edit(entry)}
                            >
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-icon hover:bg-destructive/10 hover:text-destructive"
                              aria-label={`Xóa ${entry.title}`}
                              onClick={() => setDeleting(entry)}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <MobilePasswordList
                entries={paged}
                total={filtered.length}
                startIndex={pageStart}
                revealed={revealed}
                onReveal={(entry) => void reveal(entry)}
                onCopyPassword={(entry) => void copyPassword(entry)}
                onCopyUsername={(username) => void copy(username)}
                onEdit={(entry) => void edit(entry)}
                onDelete={(entry) => setDeleting(entry)}
              />
              <Pagination page={currentPage} pageCount={pageCount} onPageChange={changePage} />
              {loading && (
                <div className="flex justify-center gap-2 p-6 text-sm text-muted-foreground">
                  <LoaderCircle className="size-5 animate-spin" /> Đang tải tài khoản…
                </div>
              )}
              {!loading && !filtered.length && (
                <div className="px-4 pt-8 pb-9 text-center md:px-5 md:pb-11">
                  <div className="relative mx-auto mb-5 h-23 w-27.5" aria-hidden="true">
                    <div className="absolute top-2 left-2 h-16.5 w-19.5 -rotate-11 rounded-[10px] border border-[#dcebe1] bg-[#f9fbfa]" />
                    <div className="absolute top-3 left-4 grid h-16.5 w-19.5 rotate-6 place-items-center rounded-[10px] border border-[#dcebe1] bg-[#f3f8f5] text-[#5e9477]">
                      <KeyRound className="size-7" />
                    </div>
                    <span className="absolute right-1 bottom-2 grid size-7 place-items-center rounded-full border border-[#dde9df] bg-white text-[#5e9477]">
                      <Plus className="size-4" />
                    </span>
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">
                    {search
                      ? 'Chưa tìm thấy tài khoản'
                      : section === 'Tất cả mật khẩu'
                        ? 'Chiếc két đang chờ bạn'
                        : 'Chưa có tài khoản trong mục này'}
                  </h3>
                  <p className="mb-5 text-sm text-muted-foreground">
                    {search
                      ? 'Thử tìm bằng tên tài khoản hoặc website khác.'
                      : 'Lưu tài khoản đầu tiên để mọi thứ luôn trong tầm tay.'}
                  </p>
                  {!search && (
                    <Button variant="outline" className="h-10 px-4" onClick={newEntry}>
                      <Plus /> Thêm tài khoản đầu tiên
                    </Button>
                  )}
                </div>
              )}
              <div className="hidden items-center justify-between gap-3 border-t px-6 py-3.5 text-xs text-muted-foreground lg:flex">
                <span>
                  {filtered.length} tài khoản{search && ' phù hợp'}
                </span>
                <span className="flex max-w-[65%] items-center gap-1.5 text-right md:max-w-none">
                  <LockKeyhole className="size-3.5 shrink-0" /> Chỉ hiển thị mật khẩu khi bạn yêu
                  cầu
                </span>
              </div>
            </section>
          )}
          {section !== 'Ghi chú' && (
            <div className="mt-6 hidden items-center justify-between gap-4 rounded-2xl border bg-brand-mint p-5 lg:flex xl:p-6">
              <div className="flex min-w-0 items-center gap-3 lg:gap-4">
                <ShieldCheck className="size-6 shrink-0 text-[#5e8a66]" />
                <div className="min-w-0">
                  <strong className="text-sm font-semibold text-[#365746]">
                    Thêm một chút an tâm cho mỗi lần đăng nhập.
                  </strong>
                  <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                    Dùng mật khẩu riêng cho từng tài khoản và thay đổi khi cần thiết.
                  </p>
                </div>
              </div>
              <Button
                variant="link"
                className="hidden text-sm text-[#3f6e55] lg:inline-flex"
                onClick={openGenerator}
              >
                Tạo mật khẩu mạnh <Sparkles />
              </Button>
            </div>
          )}
          <footer className="mt-8 hidden justify-between gap-2 text-xs leading-relaxed text-muted-foreground lg:flex">
            <span>SavePass · Không gian an toàn của bạn</span>
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Database className="size-3.5" /> Next.js + MongoDB
            </span>
          </footer>
        </main>
      </div>

      <MobileNavigation
        active={
          section === 'Ghi chú' ? 'notes' : section === 'Tạo mật khẩu' ? 'generator' : 'passwords'
        }
        onPasswords={() => choose('Tất cả mật khẩu')}
        onNotes={() => choose('Ghi chú')}
        onGenerator={openGenerator}
      />

      <Dialog open={modal} onOpenChange={(open) => !open && closeEntry()}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className="gap-0 p-5 sm:max-w-137.5 md:p-7"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (window.matchMedia('(min-width: 64rem)').matches) {
              document.getElementById('title')?.focus();
            }
          }}
        >
          <form onSubmit={save}>
            <div className="mb-6 flex items-start justify-between">
              <div>
                <span className={eyebrowClass}>Két cá nhân</span>
                <DialogTitle className="mt-1.5 text-xl font-bold tracking-tight">
                  {editing ? 'Chỉnh sửa tài khoản' : 'Thêm mật khẩu mới'}
                </DialogTitle>
              </div>
              <DialogClose asChild>
                <Button variant="ghost" size="icon-lg" className="text-icon" aria-label="Đóng">
                  <X className="size-5" />
                </Button>
              </DialogClose>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="title">
                Tên tài khoản <span className="text-brand-muted">*</span>
              </Label>
              <Input
                id="title"
                required
                maxLength={100}
                className="h-11"
                placeholder="Ví dụ: Google, GitHub, Figma…"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </div>
            <div className="mt-4 grid gap-2">
              <Label htmlFor="username">Email / tên đăng nhập</Label>
              <Input
                id="username"
                maxLength={254}
                autoComplete="off"
                className="h-11"
                placeholder="ban@example.com"
                value={draft.username}
                onChange={(e) => setDraft({ ...draft, username: e.target.value })}
              />
            </div>
            <div className="mt-4 grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">
                  Mật khẩu <span className="text-brand-muted">*</span>
                </Label>
                <Button
                  type="button"
                  variant="link"
                  size="xs"
                  className="h-auto px-0 text-sm text-[#3f7560]"
                  onClick={() => setDraft({ ...draft, password: generate() })}
                >
                  <Sparkles className="size-3.5" />
                  Tạo ngẫu nhiên
                </Button>
              </div>
              <PasswordInput
                id="password"
                required
                maxLength={1024}
                visible={show}
                onToggle={() => setShow(!show)}
                autoComplete="new-password"
                value={draft.password}
                onChange={(e) => setDraft({ ...draft, password: e.target.value })}
                placeholder="Nhập mật khẩu cần lưu"
              />
              {draft.password && (
                <div
                  className={cn(
                    'flex items-center gap-2.5 text-xs font-medium',
                    strengthTextClasses[strength(draft.password)],
                  )}
                >
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#f0f2f0]">
                    <i
                      className="block h-full bg-current"
                      style={{ width: `${(strength(draft.password) + 1) * 25}%` }}
                    />
                  </div>
                  <span>{strengthLabels[strength(draft.password)]}</span>
                </div>
              )}
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-[1.2fr_1fr]">
              <div className="grid gap-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="url"
                  maxLength={2048}
                  className="h-11"
                  placeholder="https://example.com"
                  value={draft.website}
                  onChange={(e) => setDraft({ ...draft, website: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="category">Danh mục</Label>
                <Select
                  value={draft.category}
                  onValueChange={(value) =>
                    setDraft({ ...draft, category: value as Draft['category'] })
                  }
                >
                  <SelectTrigger id="category" className="h-11! w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-4 grid gap-2">
              <Label htmlFor="notes">Ghi chú</Label>
              <Textarea
                id="notes"
                maxLength={5000}
                rows={3}
                className="resize-y text-base md:text-sm"
                placeholder="Thông tin bạn muốn ghi nhớ…"
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </div>
            <p className="my-5 flex items-center gap-2 text-sm text-brand-muted">
              <ShieldCheck className="size-4" />
              Mật khẩu và ghi chú được mã hóa trước khi lưu.
            </p>
            <div className="flex justify-end gap-2.5 border-t pt-5">
              <Button type="button" variant="outline" className="h-11 px-4" onClick={closeEntry}>
                Hủy
              </Button>
              <Button type="submit" className="h-11 px-4" disabled={busy}>
                {busy ? <LoaderCircle className="animate-spin" /> : <CheckCheck />}
                {busy ? 'Đang lưu…' : 'Lưu mật khẩu'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent className="gap-0 rounded-2xl p-7 sm:max-w-107.5">
          <div className="grid size-14 place-items-center rounded-2xl bg-[#faeeeb] text-[#ba7166]">
            <Trash2 className="size-6" />
          </div>
          <AlertDialogTitle className="mt-5 text-xl font-bold tracking-tight">
            Xóa tài khoản?
          </AlertDialogTitle>
          <AlertDialogDescription className="mt-3 text-sm leading-relaxed">
            Bạn sẽ xóa “{deleting?.title}” khỏi két mật khẩu. Thao tác này không thể hoàn tác.
          </AlertDialogDescription>
          <div className="mt-5 flex justify-end gap-2.5 border-t pt-5">
            <AlertDialogCancel className="h-11 px-4">Giữ lại</AlertDialogCancel>
            <Button
              className="h-11 bg-destructive px-4 text-white hover:bg-destructive/90"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? 'Đang xóa…' : 'Xóa tài khoản'}
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const headClass =
  'h-auto px-4 py-3.5 text-xs font-medium text-muted-foreground first:pl-6 max-xl:px-3 max-xl:first:pl-6';
const cellClass = 'px-4 py-4 first:pl-6 last:pr-6 max-xl:px-3 max-xl:first:pl-6';

function CountPill({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'ml-auto text-xs',
        active && 'rounded-[5px] bg-[#d8eae0] px-1.5 py-0.5 text-sidebar-accent-foreground',
      )}
    >
      {children}
    </span>
  );
}

function UserAvatar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full border-3 border-white bg-[#f0e6d9] text-sm font-semibold text-[#7a6246]',
        className,
      )}
      aria-hidden="true"
    >
      B
    </span>
  );
}
