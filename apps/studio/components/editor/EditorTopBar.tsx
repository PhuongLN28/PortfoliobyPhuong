'use client';

import { useEffect, useState } from 'react';
import { timeAgo } from '@/lib/format';
import { Avatar, StudioLogo, TopBarFrame } from '../TopBar';
import { useEditorCtx, type SaveState } from './EditorProvider';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000';

const STATUS_LABEL = { draft: 'Drafts', published: 'Published', scheduled: 'Scheduled' } as const;

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

function SaveIndicator() {
  const { saveState, savedAt, saveError, retrySave } = useEditorCtx();
  const now = useNow(15_000);
  const dot: Record<SaveState, string> = {
    idle: 'bg-border',
    dirty: 'bg-[#B46509]',
    saving: 'bg-[#B46509]',
    saved: 'bg-accent',
    error: 'bg-danger',
  };
  let text: string;
  switch (saveState) {
    case 'idle':
      text = 'Not saved yet';
      break;
    case 'dirty':
      text = 'Unsaved changes';
      break;
    case 'saving':
      text = 'Saving…';
      break;
    case 'error':
      text = 'Save failed';
      break;
    default:
      text = `Saved · ${savedAt ? timeAgo(savedAt, now) : 'just now'}`;
  }
  return (
    <p
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 font-sans text-[13px] leading-4 text-muted"
    >
      <span aria-hidden="true" className={`size-[7px] rounded-full ${dot[saveState]}`} />
      <span className="whitespace-nowrap">{text}</span>
      {saveState === 'error' && (
        <button
          type="button"
          onClick={retrySave}
          title={saveError ?? undefined}
          className="font-semibold text-danger underline underline-offset-2"
        >
          Retry
        </button>
      )}
    </p>
  );
}

export function EditorTopBar() {
  const { fields, meta, publishMode, busy, publish, ensureSaved, notify } = useEditorCtx();
  const title = fields.title.trim() || 'Untitled';
  const crumb = meta.id ? STATUS_LABEL[meta.status] : 'New post';

  // Mở tab trống ngay trong lúc bấm (để không bị chặn popup), lưu xong mới chuyển tới trang preview.
  async function openPreview() {
    const tab = window.open('', '_blank');
    const id = await ensureSaved();
    if (!id) {
      tab?.close();
      notify('error', 'Could not save the post, so the preview is unavailable.');
      return;
    }
    if (tab) tab.location.href = `/posts/${id}/preview`;
  }

  const primaryClass =
    'inline-flex items-center rounded-btn bg-accent px-[18px] py-[10px] font-sans text-[14px] font-semibold leading-[17px] text-white hover:bg-accent-hover disabled:opacity-60';

  return (
    <TopBarFrame
      left={
        <>
          <StudioLogo />
          <nav
            aria-label="Breadcrumb"
            className="hidden min-w-0 items-center gap-2 font-sans text-[14px] text-muted md:flex"
          >
            <a href="/posts" className="hover:text-text">
              Posts
            </a>
            <span aria-hidden="true">/</span>
            <span>{crumb}</span>
            {meta.id && (
              <>
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="max-w-[240px] truncate">
                  {title}
                </span>
              </>
            )}
          </nav>
        </>
      }
      right={
        <>
          <div className="hidden sm:block">
            <SaveIndicator />
          </div>
          <button
            type="button"
            onClick={() => void openPreview()}
            className="rounded-btn border border-border bg-surface px-[18px] py-[10px] font-sans text-[14px] font-semibold leading-[17px] text-text hover:bg-surface2"
          >
            Preview
          </button>
          {meta.status === 'published' ? (
            <a
              href={`${WEB_URL}/blog/${fields.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={primaryClass}
            >
              View live ↗
            </a>
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void publish()}
              className={primaryClass}
            >
              {busy === 'publish'
                ? 'Working…'
                : publishMode === 'schedule'
                  ? meta.status === 'scheduled'
                    ? 'Reschedule'
                    : 'Schedule'
                  : 'Publish'}
            </button>
          )}
          <Avatar />
        </>
      }
    />
  );
}
