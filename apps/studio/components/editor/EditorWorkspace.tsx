'use client';

import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createExtensions, getMarkdown } from '@/lib/editor/extensions';
import { createSlashBridge } from '@/lib/editor/slash';
import { formatStats } from '@/lib/stats';
import { IMAGE_TYPES, uploadImage } from '@/lib/upload';
import { CoverDropzone } from './CoverDropzone';
import { useEditorCtx, useEditorStats } from './EditorProvider';
import { FormatToolbar } from './FormatToolbar';
import { SettingsPanel } from './SettingsPanel';
import { SlashMenu } from './SlashMenu';

const imageFiles = (list: FileList | null | undefined) =>
  Array.from(list ?? []).filter((f) => IMAGE_TYPES.includes(f.type));

/** Alt mặc định từ tên file: "my-diagram_v2.png" → "my diagram v2". */
const altFromName = (name: string) =>
  name
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();

/** Textarea tự cao theo nội dung (tiêu đề / phụ đề). */
function AutoTextarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
    ref?: React.Ref<HTMLTextAreaElement>;
  },
) {
  const local = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = local.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [props.value]);
  const { ref, ...rest } = props;
  return (
    <textarea
      {...rest}
      rows={1}
      ref={(el) => {
        local.current = el;
        if (typeof ref === 'function') ref(el);
        else if (ref) (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = el;
      }}
    />
  );
}

function NoticeToast() {
  const { notice, dismissNotice } = useEditorCtx();
  if (!notice) return null;
  const error = notice.kind === 'error';
  return (
    <div
      role={error ? 'alert' : 'status'}
      className={`fixed bottom-6 left-1/2 z-40 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-3 rounded-xl px-4 py-3 font-sans text-[14px] text-white shadow-[0_12px_32px_rgba(15,23,42,0.25)] ${error ? 'bg-danger' : 'bg-text'}`}
    >
      <span>{notice.text}</span>
      <button
        type="button"
        onClick={dismissNotice}
        className="font-semibold underline underline-offset-2"
      >
        Dismiss
      </button>
    </div>
  );
}

export function EditorWorkspace() {
  const { fields, setField, meta, initialContent, contentGetter, touchContent, notify } =
    useEditorCtx();
  const stats = useEditorStats();
  const slash = useRef(createSlashBridge()).current;
  const extensions = useMemo(() => createExtensions(slash), [slash]);
  const fileInput = useRef<HTMLInputElement>(null);
  const subtitleRef = useRef<HTMLTextAreaElement>(null);
  const insertRef = useRef<(files: File[]) => void>(() => {});
  const [uploading, setUploading] = useState(0);

  const editor = useEditor({
    extensions,
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'prose-post studio-editor min-h-[240px] outline-none',
        'aria-label': 'Post content',
        spellcheck: 'true',
      },
      handlePaste: (_view, event) => {
        const files = imageFiles(event.clipboardData?.files);
        if (!files.length) return false;
        event.preventDefault();
        insertRef.current(files);
        return true;
      },
      handleDrop: (_view, event) => {
        const files = imageFiles((event as DragEvent).dataTransfer?.files);
        if (!files.length) return false;
        event.preventDefault();
        insertRef.current(files);
        return true;
      },
    },
    onUpdate: () => touchContent(),
  });

  // Provider lấy Markdown hiện tại qua getter này mỗi lần lưu.
  useEffect(() => {
    if (!editor) return;
    contentGetter.current = () => getMarkdown(editor);
    return () => {
      contentGetter.current = null;
    };
  }, [editor, contentGetter]);

  // Upload ảnh (dán / kéo thả / nút Image / slash menu) rồi chèn vào vị trí con trỏ.
  useEffect(() => {
    insertRef.current = async (files) => {
      if (!editor) return;
      for (const file of files) {
        setUploading((n) => n + 1);
        try {
          const src = await uploadImage(file);
          editor
            .chain()
            .focus()
            .setImage({ src, alt: altFromName(file.name) })
            .run();
        } catch (e) {
          notify('error', e instanceof Error ? e.message : 'Upload failed.');
        } finally {
          setUploading((n) => n - 1);
        }
      }
    };
  }, [editor, notify]);

  useEffect(() => {
    slash.pickImage = () => fileInput.current?.click();
  }, [slash]);

  return (
    <div className="flex min-w-0 flex-1 flex-col xl:flex-row">
      <section
        aria-label="Document"
        className="flex min-w-0 flex-1 flex-col px-5 pb-8 pt-8 sm:px-10 sm:pt-10"
      >
        <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-[22px]">
          <CoverDropzone />

          <AutoTextarea
            aria-label="Title"
            value={fields.title}
            maxLength={200}
            autoFocus={!meta.id}
            placeholder="Untitled"
            onChange={(e) => setField('title', e.target.value.replace(/\n/g, ' '))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                subtitleRef.current?.focus();
              }
            }}
            className="w-full resize-none overflow-hidden bg-transparent font-display text-[34px] font-bold leading-[115%] tracking-[-0.02em] text-text outline-none placeholder:text-muted/40 sm:text-[44px]"
          />

          <AutoTextarea
            ref={subtitleRef}
            aria-label="Subtitle"
            value={fields.subtitle}
            maxLength={300}
            placeholder="Add a subtitle"
            onChange={(e) => setField('subtitle', e.target.value.replace(/\n/g, ' '))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                editor?.commands.focus('start');
              }
            }}
            className="w-full resize-none overflow-hidden bg-transparent font-sans text-[18px] leading-[150%] text-muted outline-none placeholder:text-muted/50 sm:text-[20px]"
          />

          <FormatToolbar editor={editor} onPickImage={() => fileInput.current?.click()} />

          <div className="relative min-h-[240px]">
            {editor ? (
              <EditorContent editor={editor} />
            ) : (
              <div aria-hidden="true" className="h-[240px]" />
            )}
          </div>

          <p
            aria-live="off"
            className="mt-auto whitespace-pre-wrap pt-6 font-mono text-[12px] leading-[16px] text-muted"
          >
            {`${formatStats(stats)}  ·  ${uploading > 0 ? 'Uploading image…' : 'Markdown shortcuts on'}`.replace(
              ' · ',
              '  ·  ',
            )}
          </p>
        </div>
      </section>

      <SettingsPanel />
      <SlashMenu bridge={slash} />
      <NoticeToast />
      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          insertRef.current(imageFiles(e.target.files));
          e.target.value = '';
        }}
      />
    </div>
  );
}
