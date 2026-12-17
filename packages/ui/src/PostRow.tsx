import type { ReactNode } from 'react';
import { categoryMeta, type CategoryKey } from './categories';
import { StatusPill, type PostStatus } from './StatusPill';
import { colors } from './tokens';

export const POST_ROW_GRID = 'grid-cols-[minmax(0,1fr)_120px_150px_140px_90px_40px]';

export type PostRowProps = {
  category: CategoryKey;
  title: string;
  slug: string;
  status: PostStatus;
  updatedLabel: string;
  views: string;
  /** Link của tiêu đề (mở Editor). */
  href: string;
  /** Menu "⋯". */
  actions?: ReactNode;
};

export function PostRow({
  category,
  title,
  slug,
  status,
  updatedLabel,
  views,
  href,
  actions,
}: PostRowProps) {
  const c = colors.cat[category];
  return (
    <div
      role="row"
      className={`grid ${POST_ROW_GRID} items-center gap-4 border-b border-border bg-surface px-5 py-[14px] last:border-b-0`}
    >
      <div role="cell" className="flex min-w-0 items-center gap-[14px]">
        <span
          aria-hidden="true"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg font-mono text-[10px] font-medium"
          style={{ backgroundColor: c.tint, color: c.ink }}
        >
          {categoryMeta[category].short}
        </span>
        <span className="flex min-w-0 flex-col gap-[3px]">
          <a
            href={href}
            className="font-sans text-[15px] font-semibold leading-[1.2] text-text hover:text-accent"
          >
            {title}
          </a>
          <span className="truncate font-mono text-mono-xs leading-none text-muted">
            /blog/{slug}
          </span>
        </span>
      </div>
      <div role="cell">
        <StatusPill status={status} />
      </div>
      <div role="cell" className="font-sans text-[14px] text-text">
        {categoryMeta[category].label}
      </div>
      <div role="cell" className="font-mono text-mono-xs leading-none text-muted">
        {updatedLabel}
      </div>
      <div role="cell" className="font-mono text-mono-xs leading-none text-text">
        {views}
      </div>
      <div role="cell" className="flex justify-end">
        {actions}
      </div>
    </div>
  );
}
