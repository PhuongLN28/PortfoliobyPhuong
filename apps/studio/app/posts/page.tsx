import { PostRow, POST_ROW_GRID, cn, isCategoryKey } from '@phuong/ui';
import { PostsTopBar } from '@/components/TopBar';
import { FilterSelects } from '@/components/FilterSelects';
import { RowMenu } from '@/components/RowMenu';
import { Shell } from '@/components/Shell';
import { getCounts, listPosts } from '@/lib/api';
import { formatDate, formatViews } from '@/lib/format';

export const metadata = { title: 'Posts' };
const PAGE_SIZE = 7;
const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000';
const STATUSES = ['draft', 'published', 'scheduled'] as const;
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function PostsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === one(sp.status));
  const category = isCategoryKey(one(sp.category)) ? one(sp.category) : undefined;
  const q = (one(sp.q) ?? '').trim().slice(0, 100);
  const sort = ['updated_desc', 'created_desc', 'title_asc', 'views_desc'].includes(
    one(sp.sort) ?? '',
  )
    ? one(sp.sort)!
    : 'updated_desc';
  const page = Math.max(1, Number.parseInt(one(sp.page) ?? '1', 10) || 1);

  const [counts, list] = await Promise.all([
    getCounts(),
    listPosts({ status, category, q, sort, page, pageSize: PAGE_SIZE }),
  ]);

  const href = (over: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    const base: Record<string, string | number | undefined> = {
      status,
      category,
      q,
      sort: sort === 'updated_desc' ? undefined : sort,
      page: undefined,
      ...over,
    };
    for (const [k, v] of Object.entries(base))
      if (v !== undefined && v !== '' && !(k === 'page' && v === 1)) params.set(k, String(v));
    const qs = params.toString();
    return qs ? `/posts?${qs}` : '/posts';
  };

  const tabs = [
    { key: undefined, label: 'All', count: counts.all },
    { key: 'published', label: 'Published', count: counts.published },
    { key: 'draft', label: 'Drafts', count: counts.drafts },
    { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
  ] as const;

  const from = list.total === 0 ? 0 : (list.page - 1) * list.page_size + 1;
  const to = Math.min(list.total, list.page * list.page_size);
  const lastPage = Math.max(1, Math.ceil(list.total / list.page_size));
  const btn =
    'inline-flex items-center rounded-btn border border-border bg-surface px-[18px] py-[11px] font-sans text-[14px] font-semibold text-text';

  return (
    <Shell topBar={<PostsTopBar q={q} />} activeStatus={status ?? 'all'}>
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-6 pb-10 pt-9 lg:px-10">
        <div>
          <h1 className="font-display text-[34px] font-bold leading-[1.27] tracking-[-0.02em] text-text">
            Posts
          </h1>
          <p className="mt-[6px] font-sans text-[14px] text-muted">
            {counts.all} posts · {counts.published} published · {counts.drafts} drafts
            {counts.scheduled > 0 && ` · ${counts.scheduled} scheduled`}
          </p>
        </div>

        <div className="flex flex-col gap-3 border-b border-border lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Status" className="flex gap-7 overflow-x-auto">
            {tabs.map((t) => {
              const active = status === t.key;
              return (
                <a
                  key={t.label}
                  href={href({ status: t.key, page: undefined })}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    '-mb-px flex items-center gap-2 border-b-2 pb-3 pt-[10px] font-sans text-[14px]',
                    active
                      ? 'border-accent font-semibold text-text'
                      : 'border-transparent font-medium text-muted hover:text-text',
                  )}
                >
                  {t.label}
                  <span
                    className={cn(
                      'rounded-chip px-[7px] py-px font-mono text-[11px]',
                      active ? 'bg-accent text-white' : 'bg-surface2 text-muted',
                    )}
                  >
                    {t.count}
                  </span>
                </a>
              );
            })}
          </nav>
          <div className="pb-2">
            <FilterSelects category={category ?? ''} sort={sort} />
          </div>
        </div>

        {/* Màn hẹp: bảng cuộn ngang trong khung riêng (có thể focus để cuộn bằng bàn phím), trang không tràn. */}
        <div
          role="region"
          aria-label="Posts table"
          tabIndex={0}
          className="overflow-x-auto rounded-table border border-border bg-surface"
        >
          <div role="table" aria-label="Posts" className="min-w-[820px]">
            <div
              role="row"
              className={`grid ${POST_ROW_GRID} gap-4 border-b border-border bg-surface2 px-5 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-muted`}
            >
              <span role="columnheader">Title</span>
              <span role="columnheader">Status</span>
              <span role="columnheader">Category</span>
              <span role="columnheader">Updated</span>
              <span role="columnheader">Views</span>
              <span role="columnheader" className="sr-only">
                Actions
              </span>
            </div>
            {list.items.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="font-display text-[20px] font-bold text-text">
                  {q || category || status ? 'No posts match your filters' : 'No posts yet'}
                </p>
                <p className="mt-2 font-sans text-[14px] text-muted">
                  {q || category || status
                    ? 'Try clearing a filter or searching for something else.'
                    : 'Write your first post to get started.'}
                </p>
                <a
                  href={q || category || status ? '/posts' : '/posts/new'}
                  className="mt-5 inline-flex rounded-btn bg-accent px-[18px] py-[10px] font-sans text-[14px] font-semibold text-white"
                >
                  {q || category || status ? 'Clear filters' : 'New post'}
                </a>
              </div>
            ) : (
              list.items.map((p) => (
                <PostRow
                  key={p.id}
                  category={p.category}
                  title={p.title}
                  slug={p.slug}
                  status={p.status}
                  updatedLabel={formatDate(p.updated_at)}
                  views={formatViews(p.views, p.status === 'published')}
                  href={`/posts/${p.id}/edit`}
                  actions={
                    <RowMenu
                      id={p.id}
                      title={p.title}
                      slug={p.slug}
                      status={p.status}
                      webUrl={WEB_URL}
                    />
                  }
                />
              ))
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-sans text-[13px] text-muted">
            Showing {from}–{to} of {list.total} posts
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <a href={href({ page: page - 1 })} className={btn}>
                ←&nbsp; Prev
              </a>
            ) : (
              <span aria-disabled="true" className={`${btn} opacity-50`}>
                ←&nbsp; Prev
              </span>
            )}
            {page < lastPage ? (
              <a href={href({ page: page + 1 })} className={btn}>
                Next&nbsp; →
              </a>
            ) : (
              <span aria-disabled="true" className={`${btn} opacity-50`}>
                Next&nbsp; →
              </span>
            )}
          </div>
        </div>
      </main>
    </Shell>
  );
}
