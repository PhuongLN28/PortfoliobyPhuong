'use client';

import type { PostStatus } from '@phuong/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

type Props = { id: string; title: string; slug: string; status: PostStatus; webUrl: string };

const item =
  'block w-full px-4 py-[9px] text-left font-sans text-[14px] text-text hover:bg-surface2 disabled:opacity-50';

export function RowMenu({ id, title, slug, status, webUrl }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function run(path: string, method: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'POST' ? '{}' : undefined,
      });
      if (!res.ok)
        throw new Error(
          ((await res.json().catch(() => null)) as { error?: string } | null)?.error ??
            `Request failed (${res.status})`,
        );
      setOpen(false);
      dialogRef.current?.close();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label={`Actions for ${title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-8 items-center justify-center rounded-lg font-sans text-[18px] font-semibold leading-none text-muted hover:bg-surface2"
      >
        ⋯
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-9 z-20 w-[180px] overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-[0_12px_32px_rgba(15,23,42,0.14)]"
        >
          <a role="menuitem" href={`/posts/${id}/edit`} className={item}>
            Edit
          </a>
          {status === 'published' && (
            <a
              role="menuitem"
              href={`${webUrl}/blog/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={item}
            >
              View live ↗
            </a>
          )}
          <button
            role="menuitem"
            type="button"
            className={item}
            disabled={busy}
            onClick={() => run(`/api/posts/${id}/duplicate`, 'POST')}
          >
            Duplicate
          </button>
          {status !== 'draft' && (
            <button
              role="menuitem"
              type="button"
              className={item}
              disabled={busy}
              onClick={() => run(`/api/posts/${id}/unpublish`, 'POST')}
            >
              Unpublish
            </button>
          )}
          <button
            role="menuitem"
            type="button"
            className={`${item} text-danger`}
            onClick={() => {
              setOpen(false);
              dialogRef.current?.showModal();
            }}
          >
            Delete
          </button>
          {error && (
            <p role="alert" className="px-4 py-2 text-[12px] text-danger">
              {error}
            </p>
          )}
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="w-[min(420px,calc(100vw-32px))] rounded-card border border-border p-6 shadow-[0_24px_48px_rgba(15,23,42,0.25)] backdrop:bg-text/40"
      >
        <h2 className="font-display text-[20px] font-bold text-text">Delete this post?</h2>
        <p className="mt-2 font-sans text-[14px] leading-[150%] text-muted">
          “{title}” will be permanently deleted
          {status === 'published' ? ' and removed from the live blog' : ''}. This can’t be undone.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-[13px] text-danger">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-btn border border-border bg-surface px-[18px] py-[10px] font-sans text-[14px] font-semibold text-text"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(`/api/posts/${id}`, 'DELETE')}
            className="rounded-btn bg-danger px-[18px] py-[10px] font-sans text-[14px] font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
