'use client';

import { useRef, useState } from 'react';
import { categoryMeta, colors, cn } from '@phuong/ui';
import { IMAGE_TYPES, uploadImage } from '@/lib/upload';
import { useEditorCtx } from './EditorProvider';

/** Vùng ảnh bìa: bấm hoặc kéo thả để upload. Chưa có ảnh thì hiện ô màu theo category (giống thẻ bài ở trang Blog). */
export function CoverDropzone() {
  const { fields, setField, notify } = useEditorCtx();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const cat = colors.cat[fields.category];
  const hasCover = !!fields.coverUrl;

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      setField('coverUrl', await uploadImage(file));
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void upload(e.dataTransfer.files[0]);
        }}
        // Tên truy cập phải chứa trọn chữ nhìn thấy, đúng thứ tự (WCAG 2.5.3).
        aria-label={
          hasCover
            ? 'Replace cover image · Click to replace or drag a file'
            : 'Add cover image · Click to upload or drag a file'
        }
        className={cn(
          'group relative flex w-full flex-col items-center justify-center gap-[6px] overflow-hidden rounded-card border-[1.5px] border-dashed px-6 text-center transition-colors',
          hasCover ? 'min-h-[137px] bg-surface2' : 'h-[137px]',
          dragging && 'border-solid',
        )}
        style={{ borderColor: cat.ink, backgroundColor: hasCover ? undefined : cat.tint }}
      >
        {hasCover ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fields.coverUrl ?? ''} alt="" className="max-h-[320px] w-full object-cover" />
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-chip bg-text/80 px-3 py-1 font-sans text-[13px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              {uploading ? 'Uploading…' : 'Click to replace or drag a file'}
            </span>
          </>
        ) : (
          <>
            {/* Chữ viết tắt danh mục chỉ để trang trí: vẽ bằng CSS (không phải text) để tên nút khớp chữ nhìn thấy. */}
            <span
              aria-hidden="true"
              data-short={categoryMeta[fields.category].short}
              className="font-display text-[44px] font-bold leading-[56px] before:content-[attr(data-short)]"
              style={{ color: cat.ink }}
            />
            <span className="font-sans text-[13px]" style={{ color: cat.ink }}>
              {uploading ? 'Uploading…' : 'Cover image · Click to upload or drag a file'}
            </span>
          </>
        )}
      </button>
      {hasCover && (
        <button
          type="button"
          onClick={() => setField('coverUrl', null)}
          className="self-start font-sans text-[13px] font-medium text-muted hover:text-danger"
        >
          Remove cover image
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
