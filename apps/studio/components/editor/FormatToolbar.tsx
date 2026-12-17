'use client';

import { useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/core';
import { useState, type ReactNode } from 'react';
import { cn } from '@phuong/ui';
import { normalizeLink } from '@/lib/editor/link';
import { ImageIcon, LinkIcon, ListIcon, QuoteIcon } from './icons';

type BtnProps = {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  mono?: boolean;
};

function Btn({ label, active, onClick, children, mono }: BtnProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      // mousedown + preventDefault: giữ vùng chọn trong editor khi bấm nút.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'inline-flex h-[29px] min-w-[30px] items-center justify-center rounded-lg px-[10px] text-[14px] leading-none transition-colors',
        mono ? 'font-mono font-medium' : 'font-sans',
        active ? 'bg-surface2 font-bold text-accent' : 'font-bold text-text hover:bg-surface2',
      )}
    >
      {children}
    </button>
  );
}

const Divider = () => <span aria-hidden="true" className="mx-[1px] h-5 w-px bg-border" />;

export function FormatToolbar({
  editor,
  onPickImage,
}: {
  editor: Editor | null;
  onPickImage: () => void;
}) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h1: !!e?.isActive('heading', { level: 1 }),
      h2: !!e?.isActive('heading', { level: 2 }),
      bold: !!e?.isActive('bold'),
      italic: !!e?.isActive('italic'),
      underline: !!e?.isActive('underline'),
      quote: !!e?.isActive('blockquote'),
      code: !!e?.isActive('codeBlock'),
      link: !!e?.isActive('link'),
      list: !!e?.isActive('bulletList'),
    }),
  });
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  if (!editor) return <div className="h-[44px]" aria-hidden="true" />;
  const run = () => editor.chain().focus();

  function openLink() {
    if (!editor) return;
    setHref((editor.getAttributes('link').href as string | undefined) ?? '');
    setLinkError(null);
    setLinkOpen((v) => !v);
  }

  function applyLink(e: React.FormEvent) {
    e.preventDefault();
    if (!editor) return;
    if (!href.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkOpen(false);
      return;
    }
    const url = normalizeLink(href);
    if (!url) {
      setLinkError('Use an http(s) or mailto link.');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    setLinkOpen(false);
  }

  return (
    <div className="sticky top-3 z-10 flex flex-col gap-2">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex w-fit max-w-full flex-wrap items-center gap-[2px] rounded-xl border border-border bg-surface p-[6px]"
      >
        <Btn
          label="H1 heading"
          active={s?.h1}
          onClick={() => run().toggleHeading({ level: 1 }).run()}
        >
          H1
        </Btn>
        <Btn
          label="H2 heading"
          active={s?.h2}
          onClick={() => run().toggleHeading({ level: 2 }).run()}
        >
          H2
        </Btn>
        <Divider />
        <Btn label="Bold" active={s?.bold} onClick={() => run().toggleBold().run()}>
          B
        </Btn>
        <Btn label="Italic" active={s?.italic} onClick={() => run().toggleItalic().run()}>
          <span className="italic">I</span>
        </Btn>
        <Btn label="Underline" active={s?.underline} onClick={() => run().toggleUnderline().run()}>
          <span className="font-medium underline underline-offset-2">U</span>
        </Btn>
        <Divider />
        <Btn label="Quote" active={s?.quote} onClick={() => run().toggleBlockquote().run()}>
          <QuoteIcon />
        </Btn>
        <Btn label="Code block" mono active={s?.code} onClick={() => run().toggleCodeBlock().run()}>
          {'</>'}
        </Btn>
        <Btn label="Link" active={s?.link || linkOpen} onClick={openLink}>
          <LinkIcon />
        </Btn>
        <Btn label="Image" onClick={onPickImage}>
          <ImageIcon />
        </Btn>
        <Btn label="Bulleted list" active={s?.list} onClick={() => run().toggleBulletList().run()}>
          <ListIcon />
        </Btn>
      </div>

      {linkOpen && (
        <form
          onSubmit={applyLink}
          className="flex w-fit max-w-full items-center gap-2 rounded-xl border border-border bg-surface p-2 shadow-[0_8px_24px_rgba(15,23,42,0.1)]"
        >
          <label className="sr-only" htmlFor="link-url">
            Link URL
          </label>
          <input
            id="link-url"
            autoFocus
            value={href}
            onChange={(e) => {
              setHref(e.target.value);
              setLinkError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setLinkOpen(false);
                editor.commands.focus();
              }
            }}
            placeholder="https://…"
            className="w-[260px] max-w-full rounded-lg border border-border bg-bg px-3 py-[7px] font-sans text-[14px] outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="rounded-lg bg-accent px-3 py-[7px] font-sans text-[13px] font-semibold text-white"
          >
            Apply
          </button>
          {s?.link && (
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().extendMarkRange('link').unsetLink().run();
                setLinkOpen(false);
              }}
              className="rounded-lg border border-border px-3 py-[7px] font-sans text-[13px] font-semibold text-text"
            >
              Remove
            </button>
          )}
          {linkError && (
            <span role="alert" className="font-sans text-[12px] text-danger">
              {linkError}
            </span>
          )}
        </form>
      )}
    </div>
  );
}
