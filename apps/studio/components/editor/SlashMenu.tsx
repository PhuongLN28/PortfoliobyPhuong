'use client';

import type { SuggestionProps } from '@tiptap/suggestion';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@phuong/ui';
import type { SlashBridge, SlashItem } from '@/lib/editor/slash';
import { ImageIcon, MinusIcon, QuoteIcon } from './icons';

const ICONS: Record<SlashItem['id'], ReactNode> = {
  text: <span className="font-mono text-[12px] font-medium">¶</span>,
  heading: <span className="font-mono text-[12px] font-medium">H</span>,
  code: <span className="font-mono text-[11px] font-medium">{'</>'}</span>,
  image: <ImageIcon width={14} height={14} />,
  quote: <QuoteIcon width={14} height={14} />,
  divider: <MinusIcon width={14} height={14} />,
};

type State = {
  items: SlashItem[];
  index: number;
  command: (item: SlashItem) => void;
  getRect: (() => DOMRect | null) | null;
  rect: DOMRect | null;
};

const ROW = 46;

/** Slash menu "/" (Text, Heading, Code block, Image, Quote, Divider), bám theo vị trí con trỏ. */
export function SlashMenu({ bridge }: { bridge: SlashBridge }) {
  const [state, setRaw] = useState<State | null>(null);
  // Ref luôn là giá trị mới nhất để onKeyDown (gọi từ ProseMirror) quyết định đồng bộ có nuốt phím hay không.
  const ref = useRef<State | null>(null);
  const set = useCallback((next: State | null) => {
    ref.current = next;
    setRaw(next);
  }, []);

  useEffect(() => {
    const open = (p: SuggestionProps<SlashItem, SlashItem>) => {
      const prev = ref.current;
      const getRect = p.clientRect ?? null;
      set({
        items: p.items,
        // Danh sách đổi (do gõ lọc) thì về mục đầu; chỉ cập nhật vị trí thì giữ mục đang chọn.
        index: prev && sameIds(prev.items, p.items) ? prev.index : 0,
        command: (item) => p.command(item),
        getRect,
        rect: getRect?.() ?? null,
      });
    };
    bridge.onStart = open;
    bridge.onUpdate = open;
    bridge.onExit = () => set(null);
    bridge.onKeyDown = ({ event }) => {
      const s = ref.current;
      if (!s || s.items.length === 0) return false;
      switch (event.key) {
        case 'ArrowDown':
          set({ ...s, index: (s.index + 1) % s.items.length });
          return true;
        case 'ArrowUp':
          set({ ...s, index: (s.index - 1 + s.items.length) % s.items.length });
          return true;
        case 'Enter':
        case 'Tab': {
          const item = s.items[s.index];
          if (item) s.command(item);
          return true;
        }
        case 'Escape':
          set(null);
          return true;
        default:
          return false;
      }
    };
    return () => {
      bridge.onStart = () => {};
      bridge.onUpdate = () => {};
      bridge.onExit = () => {};
      bridge.onKeyDown = () => false;
    };
  }, [bridge, set]);

  // Cuộn hoặc đổi cỡ cửa sổ thì tính lại vị trí.
  const getRect = state?.getRect;
  useEffect(() => {
    if (!getRect) return;
    const update = () => {
      if (ref.current) set({ ...ref.current, rect: getRect() });
    };
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [getRect, set]);

  if (!state || state.items.length === 0 || !state.rect) return null;

  const height = state.items.length * ROW + 16;
  const below = state.rect.bottom + 8;
  const top =
    below + height > window.innerHeight ? Math.max(8, state.rect.top - 8 - height) : below;
  const left = Math.max(8, Math.min(state.rect.left, window.innerWidth - 296));

  return (
    <div
      role="listbox"
      aria-label="Insert block"
      style={{ position: 'fixed', top, left, width: 280 }}
      className="z-30 flex flex-col gap-[2px] rounded-xl border border-border bg-surface p-2 shadow-[0_12px_32px_rgba(15,23,42,0.14)]"
    >
      {state.items.map((item, i) => {
        const active = i === state.index;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={active}
            // mousedown + preventDefault: không làm editor mất focus trước khi chạy lệnh.
            onMouseDown={(e) => {
              e.preventDefault();
              state.command(item);
            }}
            onMouseEnter={() => ref.current && set({ ...ref.current, index: i })}
            className={cn(
              'flex h-11 items-center gap-3 rounded-lg px-[10px] text-left',
              active && 'bg-surface2',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'inline-flex size-7 shrink-0 items-center justify-center rounded-md',
                active ? 'bg-accent text-white' : 'bg-surface2 text-text',
              )}
            >
              {ICONS[item.id]}
            </span>
            <span className={cn('font-sans text-[14px] text-text', active && 'font-semibold')}>
              {item.title}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const sameIds = (a: SlashItem[], b: SlashItem[]) =>
  a.length === b.length && a.every((x, i) => x.id === b[i]?.id);
