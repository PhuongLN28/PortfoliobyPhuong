'use client';

import { useEffect, useRef } from 'react';
import { cn } from './cn';

/**
 * Thân bài: HTML đã được renderMarkdown làm sạch (HTML thô bị loại, link nguy hiểm bị bỏ).
 * Gắn hành vi cho nút "Copy" của code block bằng event delegation.
 */
export function PostBody({ html, className }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const onClick = async (e: MouseEvent) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.code-copy');
      const code = btn?.closest('.code-block')?.querySelector('pre');
      if (!btn || !code) return;
      try {
        await navigator.clipboard.writeText(code.textContent ?? '');
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Press Ctrl+C';
      }
      setTimeout(() => (btn.textContent = 'Copy'), 1500);
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, []);

  return (
    <div
      ref={ref}
      className={cn('prose-post', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
