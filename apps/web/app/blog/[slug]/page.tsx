import { Container, PostArticle } from '@phuong/ui';
import { renderMarkdown } from '@phuong/markdown';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ViewCounter } from '@/components/ViewCounter';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { getAllPosts, getPost } from '@/lib/api';
import { formatLongDate } from '@/lib/format';
import { SITE_URL } from '@/lib/site';

type Params = Promise<{ slug: string }>;

// ISR: dựng lúc cần và làm mới ngay khi API gọi /api/revalidate. 1h là mốc dự phòng.
export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getAllPosts()).map((p) => ({ slug: p.slug }));
  } catch {
    return []; // API chưa chạy lúc build: các trang sẽ được dựng khi có request đầu tiên.
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug).catch(() => null);
  if (!post) return { title: 'Not found', robots: { index: false } };
  const description = post.seo_description || post.excerpt;
  return {
    title: post.title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url: `${SITE_URL}/blog/${post.slug}`,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      authors: ['Ly Nhat Phuong'],
      tags: post.tags,
    },
    twitter: { card: 'summary_large_image', title: post.title, description },
  };
}

export default async function PostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = await getPost(slug); // lỗi API → error.tsx; bài không tồn tại/draft → 404
  if (!post) notFound();

  const { html, headings } = await renderMarkdown(post.content_md);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.seo_description || post.excerpt,
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: { '@type': 'Person', name: 'Ly Nhat Phuong', url: SITE_URL },
    mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
    keywords: post.tags.join(', '),
    wordCount: post.word_count,
    ...(post.cover_url ? { image: post.cover_url } : {}),
  };

  return (
    <>
      <SiteNav currentPath="/blog" />
      <main>
        <Container className="pb-20 pt-10 lg:pb-24 lg:pt-16">
          <PostArticle
            title={post.title}
            subtitle={post.subtitle}
            category={post.category}
            readMinutes={post.reading_minutes}
            dateLabel={formatLongDate(post.published_at)}
            dateTime={post.published_at ?? undefined}
            coverUrl={post.cover_url}
            tags={post.tags}
            html={html}
            headings={headings}
            backHref="/blog"
          />
        </Container>
        <ViewCounter slug={post.slug} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      </main>
      <SiteFooter />
    </>
  );
}
