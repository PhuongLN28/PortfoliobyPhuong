import { renderMarkdown } from '@phuong/markdown';
import { PostArticle, StatusPill } from '@phuong/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ApiError, getPost } from '@/lib/api';

export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LONG_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Xem trước bài ngay trong Studio (đã đăng nhập). Dùng đúng `renderMarkdown` + `PostArticle` của blog công khai
 * nên hình thức giống hệt trang đọc thật; bài draft cũng xem được ở đây.
 */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  let post;
  try {
    post = await getPost(id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const { html, headings } = await renderMarkdown(post.content_md);
  const dateIso = post.published_at ?? post.scheduled_at ?? post.updated_at;

  return (
    <>
      <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-border bg-text px-5 py-3 text-white">
        <p className="flex items-center gap-3 font-sans text-[13px]">
          <StatusPill status={post.status} dot={false} />
          <span>
            Preview only.{' '}
            {post.status === 'published'
              ? 'This is how the live post looks.'
              : 'Only you can see this page.'}
          </span>
        </p>
        <a
          href={`/posts/${post.id}/edit`}
          className="font-sans text-[13px] font-semibold underline underline-offset-2"
        >
          ← Back to editor
        </a>
      </div>
      <main className="mx-auto max-w-[1440px] px-5 pb-24 pt-10 sm:px-10 lg:pt-16">
        <PostArticle
          title={post.title.trim() || 'Untitled'}
          subtitle={post.subtitle}
          category={post.category}
          readMinutes={post.reading_minutes}
          dateLabel={LONG_DATE.format(new Date(dateIso))}
          dateTime={dateIso}
          coverUrl={post.cover_url}
          tags={post.tags}
          html={html}
          headings={headings}
          backHref="/posts"
        />
      </main>
    </>
  );
}
