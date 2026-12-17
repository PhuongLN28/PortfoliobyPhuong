'use client';

import { useRef, useState } from 'react';
import { CloseIcon } from './icons';

const MAX_TAGS = 10;
const MAX_LEN = 40;

/** Tags: chip có nút xoá + "+ Add tag". Enter hoặc dấu phẩy để thêm, Backspace khi ô trống để xoá tag cuối. */
export function TagsField({
  tags,
  onChange,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const input = useRef<HTMLInputElement>(null);

  function commit(raw: string) {
    const t = raw.trim().replace(/,+$/, '').trim().slice(0, MAX_LEN);
    setDraft('');
    if (!t || tags.length >= MAX_TAGS || tags.some((x) => x.toLowerCase() === t.toLowerCase()))
      return;
    onChange([...tags, t]);
  }

  return (
    <div className="flex flex-col gap-2">
      <span id="tags-label" className="font-sans text-[13px] font-medium leading-[16px] text-muted">
        Tags
      </span>
      <ul aria-labelledby="tags-label" className="flex flex-wrap items-center gap-2">
        {tags.map((t) => (
          <li
            key={t}
            className="inline-flex items-center gap-[6px] rounded-chip border border-border bg-surface2 py-[7px] pl-[14px] pr-[10px] font-mono text-[13px] leading-[17px] text-text"
          >
            {t}
            <button
              type="button"
              aria-label={`Remove tag ${t}`}
              onClick={() => onChange(tags.filter((x) => x !== t))}
              className="inline-flex size-4 items-center justify-center rounded-full text-muted hover:bg-border hover:text-text"
            >
              <CloseIcon width={10} height={10} />
            </button>
          </li>
        ))}
        {adding ? (
          <li>
            <input
              ref={input}
              autoFocus
              aria-label="New tag"
              value={draft}
              maxLength={MAX_LEN}
              onChange={(e) => {
                const v = e.target.value;
                if (v.endsWith(',')) commit(v);
                else setDraft(v);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commit(draft);
                } else if (e.key === 'Escape') {
                  setDraft('');
                  setAdding(false);
                } else if (e.key === 'Backspace' && !draft && tags.length) {
                  onChange(tags.slice(0, -1));
                }
              }}
              onBlur={() => {
                commit(draft);
                setAdding(false);
              }}
              placeholder="tag name"
              className="w-[110px] rounded-chip border border-accent bg-bg px-[14px] py-[6px] font-mono text-[13px] outline-none"
            />
          </li>
        ) : (
          tags.length < MAX_TAGS && (
            <li>
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="rounded-chip border border-dashed border-muted px-[14px] py-[7px] font-mono text-[13px] leading-[17px] text-muted hover:border-accent hover:text-accent"
              >
                + Add tag
              </button>
            </li>
          )
        )}
      </ul>
    </div>
  );
}
