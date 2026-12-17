'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import type { CategoryKey, PostStatus } from '@phuong/ui';
import {
  buildCreateBody,
  buildPatchBody,
  initialSlugAuto,
  type DirtyKey,
  type Fields,
} from '@/lib/editor/payload';
import { computeStats } from '@/lib/stats';
import type { AdminPost } from '@/lib/types';

export const AUTOSAVE_DELAY_MS = 1500;
const RETRY_DELAY_MS = 8000;
/** fetch keepalive bị trình duyệt giới hạn ~64 KB; vượt thì bỏ qua và dựa vào cảnh báo beforeunload. */
const KEEPALIVE_LIMIT = 60_000;

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';
export type Meta = {
  id: string | null;
  status: PostStatus;
  publishedAt: string | null;
  scheduledAt: string | null;
};
export type Notice = { seq: number; kind: 'error' | 'info'; text: string };
export type Busy = null | 'publish' | 'unpublish' | 'delete';

type EditorContextValue = {
  fields: Fields;
  setField: <K extends keyof Fields>(key: K, value: Fields[K]) => void;
  meta: Meta;
  saveState: SaveState;
  savedAt: number | null;
  saveError: string | null;
  busy: Busy;
  notice: Notice | null;
  dismissNotice: () => void;
  notify: (kind: Notice['kind'], text: string) => void;
  initialContent: string;
  /** Editor gọi khi mount để Provider lấy Markdown hiện tại lúc lưu. */
  contentGetter: MutableRefObject<(() => string) | null>;
  /** Editor gọi mỗi lần nội dung đổi: đánh dấu cần lưu và cập nhật số từ (debounce). */
  touchContent: () => void;
  publishMode: 'now' | 'schedule';
  setPublishMode: (m: 'now' | 'schedule') => void;
  scheduleAt: string;
  setScheduleAt: (v: string) => void;
  saveNow: () => Promise<boolean>;
  retrySave: () => void;
  publish: () => Promise<void>;
  unpublish: () => Promise<void>;
  remove: () => Promise<void>;
  /** Lưu rồi trả id bài (tạo bài nếu chưa có). Dùng cho Preview. */
  ensureSaved: () => Promise<string | null>;
};

const Ctx = createContext<EditorContextValue | null>(null);
const StatsCtx = createContext<{ words: number; minutes: number }>({ words: 0, minutes: 0 });

export const useEditorCtx = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useEditorCtx must be used inside <EditorProvider>');
  return v;
};
export const useEditorStats = () => useContext(StatsCtx);

const EMPTY_FIELDS: Fields = {
  title: '',
  subtitle: '',
  slug: '',
  category: 'llm',
  tags: [],
  excerpt: '',
  seoDescription: '',
  coverUrl: null,
  isPublic: true,
};

function fromPost(p: AdminPost): Fields {
  return {
    title: p.title,
    subtitle: p.subtitle ?? '',
    slug: p.slug,
    category: p.category as CategoryKey,
    tags: p.tags,
    excerpt: p.excerpt,
    seoDescription: p.seo_description ?? '',
    coverUrl: p.cover_url,
    isPublic: p.is_public,
  };
}

const metaOf = (p: AdminPost): Meta => ({
  id: p.id,
  status: p.status,
  publishedAt: p.published_at,
  scheduledAt: p.scheduled_at,
});

async function request<T>(
  path: string,
  method: string,
  json?: unknown,
  keepalive = false,
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: json !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: json !== undefined ? JSON.stringify(json) : undefined,
    keepalive,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

export function EditorProvider({
  post,
  children,
}: {
  post: AdminPost | null;
  children: ReactNode;
}) {
  const initial = useRef(post ? fromPost(post) : EMPTY_FIELDS);
  const [fields, setFields] = useState<Fields>(initial.current);
  const fieldsRef = useRef<Fields>(initial.current);
  const [meta, setMeta] = useState<Meta>(
    post ? metaOf(post) : { id: null, status: 'draft', publishedAt: null, scheduledAt: null },
  );
  const idRef = useRef<string | null>(post?.id ?? null);
  const [saveState, setSaveState] = useState<SaveState>(post ? 'saved' : 'idle');
  const [savedAt, setSavedAt] = useState<number | null>(
    post ? new Date(post.updated_at).getTime() : null,
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [stats, setStats] = useState(() => computeStats(post?.content_md ?? ''));
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>('now');
  const [scheduleAt, setScheduleAt] = useState('');

  const initialContent = useRef(post?.content_md ?? '').current;
  const contentGetter = useRef<(() => string) | null>(null);
  const dirtyRef = useRef<Set<DirtyKey>>(new Set());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef<Promise<boolean> | null>(null);
  const leavingRef = useRef(false);
  const noticeSeq = useRef(0);
  const slugAutoRef = useRef(post ? initialSlugAuto(post) : true);

  const getContent = () => contentGetter.current?.() ?? initialContent;

  const notify = useCallback((kind: Notice['kind'], text: string) => {
    noticeSeq.current += 1;
    setNotice({ seq: noticeSeq.current, kind, text });
  }, []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    if (!notice || notice.kind === 'error') return;
    const t = setTimeout(() => setNotice((n) => (n?.seq === notice.seq ? null : n)), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const runSave = useCallback((): Promise<boolean> => {
    if (savingRef.current) return savingRef.current;
    if (dirtyRef.current.size === 0) return Promise.resolve(true);
    const keys = new Set(dirtyRef.current);
    dirtyRef.current = new Set();
    if (timerRef.current) clearTimeout(timerRef.current);
    if (retryRef.current) clearTimeout(retryRef.current);
    setSaveState('saving');

    const p = (async () => {
      try {
        const f = fieldsRef.current;
        const content = contentGetter.current?.() ?? initialContent;
        let saved: AdminPost;
        if (!idRef.current) {
          saved = await request<AdminPost>(
            '/posts',
            'POST',
            buildCreateBody(f, content, slugAutoRef.current),
          );
          idRef.current = saved.id;
          // Đổi URL sang trang sửa mà không điều hướng: tải lại trang vẫn thấy bài vừa tạo.
          window.history.replaceState(window.history.state, '', `/posts/${saved.id}/edit`);
        } else {
          saved = await request<AdminPost>(
            `/posts/${idRef.current}`,
            'PATCH',
            buildPatchBody(keys, f, content, slugAutoRef.current),
          );
        }
        setMeta(metaOf(saved));
        // Server có thể đổi slug (trùng → -2). Chỉ cập nhật nếu người dùng chưa sửa slug trong lúc lưu.
        if (!dirtyRef.current.has('slug') && saved.slug !== fieldsRef.current.slug) {
          fieldsRef.current = { ...fieldsRef.current, slug: saved.slug };
          setFields(fieldsRef.current);
        }
        setSavedAt(Date.now());
        setSaveError(null);
        if (dirtyRef.current.size > 0) {
          setSaveState('dirty');
          timerRef.current = setTimeout(() => void runSave(), AUTOSAVE_DELAY_MS);
        } else {
          setSaveState('saved');
        }
        return true;
      } catch (e) {
        for (const k of keys) dirtyRef.current.add(k);
        setSaveState('error');
        setSaveError(errMsg(e));
        retryRef.current = setTimeout(() => void runSave(), RETRY_DELAY_MS);
        return false;
      } finally {
        savingRef.current = null;
      }
    })();
    savingRef.current = p;
    return p;
  }, [initialContent]);

  const markDirty = useCallback(
    (key: DirtyKey) => {
      dirtyRef.current.add(key);
      setSaveState((s) => (s === 'saving' || s === 'dirty' ? s : 'dirty'));
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void runSave(), AUTOSAVE_DELAY_MS);
    },
    [runSave],
  );

  const setField = useCallback<EditorContextValue['setField']>(
    (key, value) => {
      if (key === 'slug') slugAutoRef.current = !(value as string).trim();
      fieldsRef.current = { ...fieldsRef.current, [key]: value };
      setFields(fieldsRef.current);
      markDirty(key);
    },
    [markDirty],
  );

  const statsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchContent = useCallback(() => {
    markDirty('content');
    if (statsTimer.current) clearTimeout(statsTimer.current);
    statsTimer.current = setTimeout(
      () => setStats(computeStats(contentGetter.current?.() ?? '')),
      300,
    );
  }, [markDirty]);

  /** Lưu ngay tất cả thay đổi đang chờ (và đợi lần lưu đang chạy). */
  const saveNow = useCallback(async () => {
    for (let i = 0; i < 5; i++) {
      if (savingRef.current) await savingRef.current;
      if (dirtyRef.current.size === 0) return true;
      if (!(await runSave())) return false;
    }
    return dirtyRef.current.size === 0;
  }, [runSave]);

  const ensureSaved = useCallback(async () => {
    if (!idRef.current) dirtyRef.current.add('title');
    const ok = await saveNow();
    return ok ? idRef.current : null;
  }, [saveNow]);

  const applyServer = useCallback((p: AdminPost) => {
    setMeta(metaOf(p));
    setSavedAt(Date.now());
  }, []);

  const publish = useCallback(async () => {
    const f = fieldsRef.current;
    if (!f.title.trim()) {
      notify('error', 'Add a title before publishing.');
      return;
    }
    let when: string | null = null;
    if (publishMode === 'schedule') {
      const d = new Date(scheduleAt);
      if (!scheduleAt || Number.isNaN(d.getTime()))
        return notify('error', 'Pick a date and time to schedule.');
      if (d.getTime() <= Date.now() + 60_000) return notify('error', 'Pick a time in the future.');
      when = d.toISOString();
    }
    setBusy('publish');
    try {
      const id = await ensureSaved();
      if (!id) return notify('error', 'Could not save the post, so it was not published.');
      const p = await request<AdminPost>(`/posts/${id}/publish`, 'POST', { scheduled_at: when });
      applyServer(p);
      notify(
        'info',
        p.status === 'scheduled'
          ? `Scheduled for ${new Date(p.scheduled_at ?? '').toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.`
          : 'Published. It is live on the blog.',
      );
    } catch (e) {
      notify('error', errMsg(e));
    } finally {
      setBusy(null);
    }
  }, [applyServer, ensureSaved, notify, publishMode, scheduleAt]);

  const unpublish = useCallback(async () => {
    if (!idRef.current) return;
    setBusy('unpublish');
    try {
      await saveNow();
      const p = await request<AdminPost>(`/posts/${idRef.current}/unpublish`, 'POST');
      applyServer(p);
      notify('info', 'Back to draft. It is no longer on the blog.');
    } catch (e) {
      notify('error', errMsg(e));
    } finally {
      setBusy(null);
    }
  }, [applyServer, notify, saveNow]);

  const remove = useCallback(async () => {
    setBusy('delete');
    try {
      if (idRef.current) await request<void>(`/posts/${idRef.current}`, 'DELETE');
      leavingRef.current = true;
      dirtyRef.current = new Set();
      window.location.assign('/posts');
    } catch (e) {
      setBusy(null);
      notify('error', errMsg(e));
    }
  }, [notify]);

  const retrySave = useCallback(() => void runSave(), [runSave]);

  // Lưu khi rời trang + cảnh báo khi còn thay đổi chưa lưu.
  useEffect(() => {
    const flush = () => {
      if (leavingRef.current || dirtyRef.current.size === 0 || savingRef.current) return;
      if (!idRef.current) {
        void runSave();
        return;
      }
      const keys = new Set(dirtyRef.current);
      const body = buildPatchBody(
        keys,
        fieldsRef.current,
        contentGetter.current?.() ?? initialContent,
        slugAutoRef.current,
      );
      if (JSON.stringify(body).length > KEEPALIVE_LIMIT) return;
      void request(`/posts/${idRef.current}`, 'PATCH', body, true).then(
        () => {
          for (const k of keys) dirtyRef.current.delete(k);
        },
        () => {},
      );
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (leavingRef.current) return;
      if (dirtyRef.current.size > 0 || savingRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (retryRef.current) clearTimeout(retryRef.current);
      if (statsTimer.current) clearTimeout(statsTimer.current);
    };
  }, [initialContent, runSave]);

  const value = useMemo<EditorContextValue>(
    () => ({
      fields,
      setField,
      meta,
      saveState,
      savedAt,
      saveError,
      busy,
      notice,
      dismissNotice,
      notify,
      initialContent,
      contentGetter,
      touchContent,
      publishMode,
      setPublishMode,
      scheduleAt,
      setScheduleAt,
      saveNow,
      retrySave,
      publish,
      unpublish,
      remove,
      ensureSaved,
    }),
    [
      fields,
      setField,
      meta,
      saveState,
      savedAt,
      saveError,
      busy,
      notice,
      dismissNotice,
      notify,
      initialContent,
      touchContent,
      publishMode,
      scheduleAt,
      saveNow,
      retrySave,
      publish,
      unpublish,
      remove,
      ensureSaved,
    ],
  );

  return (
    <Ctx.Provider value={value}>
      <StatsCtx.Provider value={stats}>{children}</StatsCtx.Provider>
    </Ctx.Provider>
  );
}
