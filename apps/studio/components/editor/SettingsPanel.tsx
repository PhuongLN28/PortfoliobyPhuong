'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { StatusPill, Toggle, categoryKeys, categoryMeta, isCategoryKey } from '@phuong/ui';
import { formatDate } from '@/lib/format';
import { slugify } from '@/lib/slug';
import { ChevronIcon } from './icons';
import { useEditorCtx } from './EditorProvider';
import { TagsField } from './TagsField';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000';

const labelClass = 'font-sans text-[13px] font-medium leading-[16px] text-muted';
const boxClass =
  'w-full rounded-input border border-border bg-bg px-3 py-[11px] font-sans text-[14px] text-text outline-none focus:border-accent focus:shadow-[0_0_0_3px_rgba(13,148,136,0.12)]';

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
    </div>
  );
}

/** Giá trị cho <input type="datetime-local"> (giờ địa phương). */
const toLocalInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function SlugField() {
  const { fields, setField } = useEditorCtx();
  const [value, setValue] = useState(fields.slug);
  const id = useId();
  // Server có thể sinh/đổi slug (theo tiêu đề, hoặc thêm -2 khi trùng): cập nhật ô hiển thị.
  useEffect(() => setValue(fields.slug), [fields.slug]);

  function commit() {
    const next = value.trim() ? slugify(value) : '';
    setValue(next || fields.slug);
    if (next && next !== fields.slug) setField('slug', next);
  }

  return (
    <Field label="URL slug" htmlFor={id}>
      <div className="flex items-center rounded-input border border-border bg-bg px-3 focus-within:border-accent focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.12)]">
        <span aria-hidden="true" className="font-mono text-[12px] leading-[18px] text-muted">
          /blog/
        </span>
        <input
          id={id}
          value={value}
          maxLength={120}
          spellCheck={false}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit())}
          placeholder="generated-from-title"
          className="min-w-0 flex-1 bg-transparent py-[11px] font-mono text-[12px] leading-[18px] text-text outline-none placeholder:text-muted"
        />
      </div>
    </Field>
  );
}

export function SettingsPanel() {
  const {
    fields,
    setField,
    meta,
    publishMode,
    setPublishMode,
    scheduleAt,
    setScheduleAt,
    unpublish,
    remove,
    busy,
  } = useEditorCtx();
  const dialog = useRef<HTMLDialogElement>(null);
  const catId = useId();
  const excerptId = useId();
  const seoId = useId();
  const publishId = useId();
  const whenId = useId();
  const live = meta.status === 'published';
  const scheduled = meta.status === 'scheduled';

  // Bài đã lên lịch: mở sẵn ở chế độ "Schedule" với giờ hiện có.
  useEffect(() => {
    if (scheduled && meta.scheduledAt) {
      setPublishMode('schedule');
      setScheduleAt(toLocalInput(new Date(meta.scheduledAt)));
    }
  }, [scheduled, meta.scheduledAt, setPublishMode, setScheduleAt]);

  return (
    <aside
      aria-label="Post settings"
      className="flex w-full shrink-0 flex-col gap-[22px] border-t border-border bg-surface p-6 xl:min-h-full xl:w-[340px] xl:border-l xl:border-t-0"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[20px] font-bold leading-[26px] text-text">
          Post settings
        </h2>
        <StatusPill status={meta.status} dot={false} />
      </div>

      <SlugField />

      <Field label="Category" htmlFor={catId}>
        <div className="relative">
          <select
            id={catId}
            value={fields.category}
            onChange={(e) => isCategoryKey(e.target.value) && setField('category', e.target.value)}
            className={`${boxClass} appearance-none pr-9`}
          >
            {categoryKeys.map((k) => (
              <option key={k} value={k}>
                {categoryMeta[k].label}
              </option>
            ))}
          </select>
          <ChevronIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
        </div>
      </Field>

      <TagsField tags={fields.tags} onChange={(t) => setField('tags', t)} />

      <Field label="Excerpt" htmlFor={excerptId}>
        <textarea
          id={excerptId}
          value={fields.excerpt}
          maxLength={600}
          rows={4}
          onChange={(e) => setField('excerpt', e.target.value)}
          placeholder="Shown on the blog list and cards."
          className={`${boxClass} min-h-[96px] resize-y leading-[150%]`}
        />
      </Field>

      <Field label="SEO description" htmlFor={seoId}>
        <textarea
          id={seoId}
          value={fields.seoDescription}
          maxLength={300}
          rows={3}
          onChange={(e) => setField('seoDescription', e.target.value)}
          placeholder="Shown in search results. Aim for under 160 characters."
          className={`${boxClass} min-h-[76px] resize-y leading-[150%]`}
        />
      </Field>

      <Toggle
        checked={fields.isPublic}
        onChange={(v) => setField('isPublic', v)}
        label="Public"
        hint="Anyone can read after publishing"
      />

      {live ? (
        <div className="flex flex-col gap-2">
          <span className={labelClass}>Publish</span>
          <p className="font-sans text-[14px] leading-[150%] text-text">
            Live since {meta.publishedAt ? formatDate(meta.publishedAt) : 'now'}.{' '}
            <a
              href={`${WEB_URL}/blog/${fields.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-accent underline underline-offset-2"
            >
              View live ↗
            </a>
          </p>
          <p className="font-sans text-[12px] leading-[150%] text-muted">
            Edits are saved to the live post automatically.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor={publishId} className={labelClass}>
            Publish
          </label>
          <div className="relative">
            <select
              id={publishId}
              value={publishMode}
              onChange={(e) => setPublishMode(e.target.value === 'schedule' ? 'schedule' : 'now')}
              className={`${boxClass} appearance-none pr-9`}
            >
              <option value="now">Now</option>
              <option value="schedule">Schedule…</option>
            </select>
            <ChevronIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          </div>
          {publishMode === 'schedule' && (
            <div className="flex flex-col gap-2">
              <label htmlFor={whenId} className="sr-only">
                Publish date and time
              </label>
              <input
                id={whenId}
                type="datetime-local"
                value={scheduleAt}
                min={toLocalInput(new Date())}
                onChange={(e) => setScheduleAt(e.target.value)}
                className={boxClass}
              />
              <p className="font-sans text-[12px] leading-[150%] text-muted">
                {scheduled && meta.scheduledAt
                  ? `Scheduled for ${new Date(meta.scheduledAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}. It goes live automatically.`
                  : 'The post goes live automatically at this time (your local time).'}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="mt-auto flex flex-col items-start gap-3 pt-6">
        {(live || scheduled) && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void unpublish()}
            className="rounded-btn border border-border bg-surface px-[14px] py-2 font-sans text-[13px] font-semibold text-text hover:bg-surface2 disabled:opacity-60"
          >
            {busy === 'unpublish'
              ? 'Working…'
              : live
                ? 'Unpublish (back to draft)'
                : 'Cancel schedule (back to draft)'}
          </button>
        )}
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          className="font-sans text-[14px] font-medium text-danger hover:underline"
        >
          {live || scheduled ? 'Delete post' : 'Delete draft'}
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        className="w-[min(420px,calc(100vw-32px))] rounded-card border border-border p-6 shadow-[0_24px_48px_rgba(15,23,42,0.25)] backdrop:bg-text/40"
      >
        <h2 id="delete-title" className="font-display text-[20px] font-bold text-text">
          Delete this {live || scheduled ? 'post' : 'draft'}?
        </h2>
        <p className="mt-2 font-sans text-[14px] leading-[150%] text-muted">
          “{fields.title.trim() || 'Untitled'}” will be permanently deleted
          {live ? ' and removed from the live blog' : ''}. This can’t be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="rounded-btn border border-border bg-surface px-[18px] py-[10px] font-sans text-[14px] font-semibold text-text"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void remove()}
            className="rounded-btn bg-danger px-[18px] py-[10px] font-sans text-[14px] font-semibold text-white disabled:opacity-60"
          >
            {busy === 'delete' ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </dialog>
    </aside>
  );
}
