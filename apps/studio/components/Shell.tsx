import type { ReactNode } from 'react';
import { getCounts, listPosts } from '@/lib/api';
import { formatDay } from '@/lib/format';
import { cn } from '@phuong/ui';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000';

type Props = {
  topBar: ReactNode;
  children: ReactNode;
  /** Mục lọc đang được tô (all | draft | published | scheduled). */
  activeStatus?: 'all' | 'draft' | 'published' | 'scheduled';
  /** Bài đang soạn: được tô trong Recent drafts và ghi "Editing now". */
  editingId?: string;
};

/** Khung chung: top bar + sidebar (New post, bộ lọc kèm số đếm, Recent drafts, View live blog). */
export async function Shell({ topBar, children, activeStatus = 'all', editingId }: Props) {
  const [counts, drafts] = await Promise.all([
    getCounts(),
    listPosts({ status: 'draft', sort: 'updated_desc', pageSize: 3 }),
  ]);
  const filters = [
    { key: 'all', label: 'All posts', count: counts.all, href: '/posts' },
    { key: 'draft', label: 'Drafts', count: counts.drafts, href: '/posts?status=draft' },
    {
      key: 'published',
      label: 'Published',
      count: counts.published,
      href: '/posts?status=published',
    },
    {
      key: 'scheduled',
      label: 'Scheduled',
      count: counts.scheduled,
      href: '/posts?status=scheduled',
    },
  ] as const;

  return (
    <div className="flex min-h-screen flex-col">
      {topBar}
      <div className="flex flex-1 items-stretch">
        <aside className="hidden w-[260px] shrink-0 flex-col gap-7 border-r border-border bg-surface px-5 py-6 lg:flex">
          <a
            href="/posts/new"
            className="inline-flex items-center justify-center rounded-btn bg-accent px-[18px] py-[10px] font-sans text-[14px] font-semibold leading-[17px] text-white hover:bg-accent-hover"
          >
            ＋&nbsp; New post
          </a>

          <nav aria-label="Post filters" className="flex flex-col gap-1">
            {filters.map((f) => (
              <a
                key={f.key}
                href={f.href}
                aria-current={activeStatus === f.key ? 'page' : undefined}
                className={cn(
                  'flex items-center justify-between rounded-lg px-3 py-[10px] font-sans text-[14px] leading-[17px]',
                  activeStatus === f.key
                    ? 'bg-surface2 font-semibold text-accent'
                    : 'font-medium text-text hover:bg-surface2',
                )}
              >
                {f.label}
                <span className="font-mono text-[12px] font-normal leading-4 text-muted">
                  {f.count}
                </span>
              </a>
            ))}
          </nav>

          <div className="flex flex-col gap-[14px]">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
              Recent drafts
            </p>
            {drafts.items.length === 0 && (
              <p className="font-sans text-[13px] text-muted">No drafts yet.</p>
            )}
            {drafts.items.map((d) => {
              const editing = d.id === editingId;
              return (
                <a
                  key={d.id}
                  href={`/posts/${d.id}/edit`}
                  className={cn(
                    'flex flex-col gap-1 border-l-2 pb-[2px] pl-[10px]',
                    editing ? 'border-accent' : 'border-border hover:border-muted',
                  )}
                >
                  <span
                    className={cn(
                      'line-clamp-2 font-sans text-[14px] leading-[140%] text-text',
                      editing && 'font-semibold',
                    )}
                  >
                    {d.title}
                  </span>
                  <span
                    className={cn('font-mono text-[11px]', editing ? 'text-accent' : 'text-muted')}
                  >
                    {editing ? 'Editing now' : formatDay(d.updated_at)}
                  </span>
                </a>
              );
            })}
          </div>

          <a
            href={`${WEB_URL}/blog`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto font-sans text-[14px] font-medium text-muted hover:text-text"
          >
            View live blog&nbsp; ↗
          </a>
        </aside>
        {children}
      </div>
    </div>
  );
}
