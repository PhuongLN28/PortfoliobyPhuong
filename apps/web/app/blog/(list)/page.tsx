import {
  BlogCard,
  Chip,
  Container,
  FeaturedPost,
  Pagination,
  categoryKeys,
  categoryMeta,
  isCategoryKey,
} from '@phuong/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BlogSearch } from '@/components/BlogFilters';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { getFeatured, getPosts, type PostPage, type PostSummary } from '@/lib/api';
import { formatMonthYear } from '@/lib/format';

const PAGE_SIZE = 6;

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Things I learned building AI products: what worked, what broke, and the code that fixed it.',
  alternates: { canonical: '/blog', types: { 'application/rss+xml': '/rss.xml' } },
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function hrefWith(params: { category?: string; q?: string; page?: number }): string {
  const sp = new URLSearchParams();
  if (params.category) sp.set('category', params.category);
  if (params.q) sp.set('q', params.q);
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  const qs = sp.toString();
  return qs ? `/blog?${qs}` : '/blog';
}

export default async function BlogPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const rawCategory = first(sp.category);
  const category = isCategoryKey(rawCategory) ? rawCategory : undefined;
  const q = (first(sp.q) ?? '').trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(first(sp.page) ?? '1', 10) || 1);
  const filtered = Boolean(category || q);

  let featured: PostSummary | null = null;
  let list: PostPage | null = null;
  let failed = false;
  try {
    // Bài nổi bật chỉ hiện ở trang 1 khi không lọc; khi đó bỏ nó khỏi "Latest posts" để khỏi trùng.
    const showFeatured = !filtered && page === 1;
    [featured, list] = await Promise.all([
      showFeatured ? getFeatured() : Promise.resolve(null),
      getPosts({ category, q, page, pageSize: PAGE_SIZE, excludeFeatured: !filtered }),
    ]);
  } catch {
    failed = true;
  }

  const totalPages = list ? Math.max(1, Math.ceil(list.total / PAGE_SIZE)) : 1;

  return (
    <>
      <SiteNav currentPath="/blog" />
      <main>
        <Container className="flex flex-col gap-6 pb-8 pt-14 lg:pb-12 lg:pt-24">
          <div className="flex flex-col gap-[14px]">
            <p className="font-mono text-eyebrow uppercase text-accent">Blog</p>
            <h1 className="max-w-[904px] font-display text-[36px] font-bold leading-[110%] tracking-[-0.02em] text-text lg:text-h1">
              Notes on LLM, Computer Vision &amp; Edge AI
            </h1>
          </div>
          <p className="font-sans text-[17px] leading-[165%] text-muted lg:text-[19px]">
            Things I learned building AI products: what worked, what broke, and the code that fixed
            it.
          </p>
          <div className="flex flex-col gap-4 pt-4 lg:flex-row lg:items-center lg:justify-between">
            <nav aria-label="Categories" className="flex flex-wrap gap-[10px]">
              <a href={hrefWith({ q })} aria-current={!category ? 'true' : undefined}>
                <Chip active={!category}>All</Chip>
              </a>
              {categoryKeys.map((key) => (
                <a
                  key={key}
                  href={hrefWith({ category: key, q })}
                  aria-current={category === key ? 'true' : undefined}
                >
                  <Chip active={category === key}>{categoryMeta[key].label}</Chip>
                </a>
              ))}
            </nav>
            <Suspense fallback={<div className="h-[50px] w-full lg:w-[340px]" />}>
              <BlogSearch key={q} initial={q} />
            </Suspense>
          </div>
        </Container>

        {failed && (
          <Container className="pb-16">
            <div
              role="alert"
              className="rounded-card border border-border bg-surface p-8 text-center"
            >
              <p className="font-display text-h3-sm text-text">Couldn’t load articles</p>
              <p className="mt-2 font-sans text-body-sm text-muted">
                The blog is temporarily unavailable. Please try again in a moment.
              </p>
              <a
                href={hrefWith({ category, q, page })}
                className="mt-4 inline-block font-sans text-body-sm font-semibold text-accent hover:underline"
              >
                Try again
              </a>
            </div>
          </Container>
        )}

        {featured && (
          <Container className="pb-12 pt-4">
            <FeaturedPost
              href={`/blog/${featured.slug}`}
              category={featured.category}
              tags={featured.tags}
              readMinutes={featured.reading_minutes}
              title={featured.title}
              excerpt={featured.excerpt}
              dateLabel={formatMonthYear(featured.published_at)}
              coverUrl={featured.cover_url}
              authorName="Ly Nhat Phuong"
              authorInitials="LP"
            />
          </Container>
        )}

        {list && (
          <Container className="flex flex-col gap-7 pb-16 pt-6 lg:pb-16 lg:pt-12">
            <h2 className="font-display text-[28px] font-bold leading-tight tracking-[-0.01em] text-text">
              {filtered
                ? `${list.total} ${list.total === 1 ? 'result' : 'results'}`
                : 'Latest posts'}
            </h2>
            {list.items.length === 0 ? (
              <div className="rounded-card border border-border bg-surface p-10 text-center">
                <p className="font-display text-h3-sm text-text">No articles found</p>
                <p className="mt-2 font-sans text-body-sm text-muted">
                  {filtered
                    ? 'Try a different category or search term.'
                    : 'Nothing has been published yet. Check back soon.'}
                </p>
                {filtered && (
                  <Link
                    href="/blog"
                    className="mt-4 inline-block font-sans text-body-sm font-semibold text-accent hover:underline"
                  >
                    Clear filters
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {list.items.map((post) => (
                  <BlogCard
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    category={post.category}
                    readMinutes={post.reading_minutes}
                    title={post.title}
                    excerpt={post.excerpt}
                    dateLabel={formatMonthYear(post.published_at)}
                    coverUrl={post.cover_url}
                  />
                ))}
              </div>
            )}
            <div className="pt-4">
              <Pagination
                current={page}
                total={totalPages}
                hrefFor={(p) => hrefWith({ category, q, page: p })}
              />
            </div>
          </Container>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
