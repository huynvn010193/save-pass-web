'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Copy,
  FileText,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { noteSchema, type NoteDraft, type NoteRecord } from '@/lib/notes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Props = { api: (path: string, options?: RequestInit) => Promise<unknown> };
const emptyDraft: NoteDraft = { title: '', account: '', content: '' };

export default function NotesPanel({ api }: Props) {
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');
  const [editor, setEditor] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<NoteDraft>(emptyDraft);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<NoteRecord | null>(null);
  const selected = notes.find((note) => note.id === viewing);
  // The parent API helper changes identity on render; keep reload stable without refetch loops.
  const apiRef = useRef(api);
  apiRef.current = api;
  const mounted = useRef(false);
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = (await apiRef.current('/notes')) as { notes: NoteRecord[] };
      if (mounted.current) setNotes(data.notes);
    } catch (error) {
      if (mounted.current) setError((error as Error).message);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  function openNew() {
    setEditing(null);
    setDraft(emptyDraft);
    setFormError('');
    setEditor(true);
  }
  function edit(note: NoteRecord) {
    setViewing(null);
    setEditing(note.id);
    setDraft({ title: note.title, account: note.account ?? '', content: note.content });
    setFormError('');
    setEditor(true);
  }
  function closeEditor() {
    if (busy) return;
    setEditor(false);
    setDraft(emptyDraft);
    setFormError('');
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const parsed = noteSchema.safeParse(draft);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    setFormError('');
    try {
      await apiRef.current(editing ? `/notes/${editing}` : '/notes', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(parsed.data),
      });
      if (!mounted.current) return;
      setEditor(false);
      setDraft(emptyDraft);
      toast.success(editing ? 'Đã cập nhật ghi chú' : 'Đã lưu ghi chú');
      await load();
    } catch (error) {
      if (mounted.current) setFormError((error as Error).message);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  async function remove() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await apiRef.current(`/notes/${deleting.id}`, { method: 'DELETE' });
      if (!mounted.current) return;
      setNotes((current) => current.filter((note) => note.id !== deleting.id));
      setViewing(null);
      setDeleting(null);
      toast.success('Đã xóa ghi chú');
    } catch (error) {
      if (mounted.current) toast.error((error as Error).message);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  async function copy(note: NoteRecord) {
    try {
      await navigator.clipboard.writeText(note.content);
      toast.success('Đã sao chép ghi chú');
    } catch {
      toast.error('Không thể sao chép. Bạn có thể chọn nội dung và sao chép thủ công.');
    }
  }
  const filtered = notes
    .filter((note) =>
      `${note.title}\n${note.account ?? ''}\n${note.content}`
        .toLocaleLowerCase('vi')
        .includes(query.toLocaleLowerCase('vi')),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.title.localeCompare(b.title, 'vi')
        : b.updatedAt.localeCompare(a.updatedAt),
    );

  return (
    <>
      <section className="overflow-hidden rounded-2xl border bg-card">
        <h1 className="sr-only">Ghi chú cá nhân</h1>
        <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center xl:justify-between xl:gap-4 lg:px-6 lg:py-5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1 md:max-w-98">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Tìm ghi chú"
                type="search"
                enterKeyHint="search"
                placeholder="Tìm ghi chú…"
                className="h-11 pl-10 lg:h-10"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label="Tải lại ghi chú"
              disabled={loading}
              onClick={() => void load()}
            >
              <RefreshCw className={loading ? 'animate-spin' : ''} />
            </Button>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger
                aria-label="Sắp xếp ghi chú"
                className="h-11! min-w-0 flex-1 rounded-xl lg:h-10! md:w-40 md:flex-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Mới cập nhật</SelectItem>
                <SelectItem value="name">Tên A–Z</SelectItem>
              </SelectContent>
            </Select>
            <Button className="h-11 px-4 text-sm lg:h-10" onClick={openNew}>
              <Plus className="size-5" /> Thêm ghi chú
            </Button>
          </div>
        </div>
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 bg-destructive/5 p-4 text-sm text-destructive"
          >
            <p>{error}</p>
            <Button variant="outline" onClick={() => void load()}>
              Thử lại
            </Button>
          </div>
        )}
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" />
            Đang tải ghi chú…
          </div>
        ) : (
          <>
            <p className="px-4 pt-5 text-sm text-muted-foreground md:px-6">
              {filtered.length} ghi chú
            </p>
            {filtered.length ? (
              <ul className="grid gap-4 p-4 md:grid-cols-2 md:p-6 xl:grid-cols-3">
                {filtered.map((note) => (
                  <li
                    key={note.id}
                    className="flex min-w-0 flex-col rounded-xl border bg-card p-5 transition-colors hover:border-input"
                  >
                    <button
                      className="flex-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => setViewing(note.id)}
                      aria-label={`Xem ghi chú ${note.title}`}
                    >
                      <FileText className="mb-4 size-6 text-brand-muted" />
                      <h2 className="mb-3 line-clamp-2 text-base font-semibold wrap-anywhere">
                        {note.title}
                      </h2>
                      {note.account && (
                        <p className="mb-2 truncate text-sm text-brand-muted">
                          Tài khoản: {note.account}
                        </p>
                      )}
                      <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed wrap-anywhere text-muted-foreground">
                        {note.content}
                      </p>
                    </button>
                    <div className="mt-5 flex items-center justify-between gap-2 border-t pt-3">
                      <time className="text-xs text-muted-foreground" dateTime={note.updatedAt}>
                        {new Date(note.updatedAt).toLocaleDateString('vi-VN')}
                      </time>
                      <div className="flex">
                        <Button
                          variant="ghost"
                          size="icon-lg"
                          aria-label={`Sao chép ghi chú ${note.title}`}
                          onClick={() => void copy(note)}
                        >
                          <Copy />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-lg"
                          aria-label={`Sửa ghi chú ${note.title}`}
                          onClick={() => edit(note)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-lg"
                          className="text-destructive"
                          aria-label={`Xóa ghi chú ${note.title}`}
                          onClick={() => setDeleting(note)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-6 py-14 text-center">
                <FileText className="mx-auto mb-4 size-10 text-brand-muted" />
                <h2 className="mb-2 text-base font-semibold">
                  {query ? 'Không tìm thấy ghi chú' : 'Lưu điều bạn muốn ghi nhớ'}
                </h2>
                <p className="mb-5 text-sm text-muted-foreground">
                  {query
                    ? 'Thử tìm với từ khóa khác.'
                    : 'Thêm ghi chú đầu tiên với tiêu đề và nội dung của bạn.'}
                </p>
                {!query && !error && (
                  <Button variant="outline" onClick={openNew}>
                    <Plus />
                    Thêm ghi chú đầu tiên
                  </Button>
                )}
              </div>
            )}
          </>
        )}
        <p className="flex items-center gap-2 border-t px-4 py-4 text-xs text-brand-muted md:px-6">
          <ShieldCheck className="size-4" />
          Tiêu đề, tài khoản và nội dung được mã hóa trước khi lưu.
        </p>
      </section>
      <Dialog
        open={editor}
        onOpenChange={(open) => {
          if (!open) closeEditor();
        }}
      >
        <DialogContent
          className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            if (!window.matchMedia('(min-width: 64rem)').matches) event.preventDefault();
          }}
        >
          <DialogTitle className="pr-12 text-xl font-bold">
            {editing ? 'Chỉnh sửa ghi chú' : 'Thêm ghi chú mới'}
          </DialogTitle>
          <form onSubmit={save} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="note-title">Tiêu đề</Label>
              <Input
                id="note-title"
                required
                maxLength={120}
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder="Ví dụ: Thông tin cá nhân"
                disabled={busy}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="note-account">
                Tài khoản{' '}
                <span className="font-normal text-muted-foreground">(không bắt buộc)</span>
              </Label>
              <Input
                id="note-account"
                maxLength={254}
                value={draft.account}
                onChange={(event) => setDraft({ ...draft, account: event.target.value })}
                placeholder="Tên đăng nhập, email hoặc số tài khoản"
                autoComplete="off"
                disabled={busy}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="note-content">Nội dung</Label>
              <Textarea
                id="note-content"
                required
                maxLength={10000}
                value={draft.content}
                onChange={(event) => setDraft({ ...draft, content: event.target.value })}
                rows={12}
                className="min-h-60 resize-y text-base leading-relaxed"
                placeholder="Nhập thông tin cần lưu, có thể xuống dòng…"
                disabled={busy}
              />
              <p className="text-right text-xs text-muted-foreground">
                {draft.content.length.toLocaleString('vi-VN')} / 10.000 ký tự
              </p>
            </div>
            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" disabled={busy} onClick={closeEditor}>
                Hủy
              </Button>
              <Button type="submit" disabled={busy || !draft.title.trim() || !draft.content.trim()}>
                {busy ? <LoaderCircle className="animate-spin" /> : <ShieldCheck />}
                {busy ? 'Đang lưu…' : 'Lưu ghi chú'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      >
        <DialogContent
          className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
          aria-describedby={undefined}
        >
          {selected && (
            <>
              <DialogTitle className="pr-5 text-xl leading-snug font-bold wrap-anywhere">
                {selected.title}
              </DialogTitle>
              <DialogDescription>
                Cập nhật {new Date(selected.updatedAt).toLocaleString('vi-VN')}
              </DialogDescription>
              {selected.account && (
                <p className="rounded-lg bg-muted p-3 text-sm wrap-anywhere">
                  <span className="font-semibold">Tài khoản: </span>
                  {selected.account}
                </p>
              )}
              <div className="min-h-40 whitespace-pre-wrap text-base leading-relaxed wrap-anywhere select-text">
                {selected.content}
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => void copy(selected)}>
                  <Copy />
                  Sao chép
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setViewing(null);
                    setDeleting(selected);
                  }}
                >
                  <Trash2 />
                  Xóa
                </Button>
                <Button onClick={() => edit(selected)}>
                  <Pencil />
                  Chỉnh sửa
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Xóa ghi chú?</AlertDialogTitle>
          <AlertDialogDescription>
            Bạn sẽ xóa “{deleting?.title}”. Thao tác này không thể hoàn tác.
          </AlertDialogDescription>
          <div className="flex justify-end gap-2">
            <AlertDialogCancel disabled={busy}>Giữ lại</AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={() => void remove()}>
              {busy ? 'Đang xóa…' : 'Xóa ghi chú'}
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
