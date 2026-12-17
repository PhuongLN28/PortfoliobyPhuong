import type { CategoryKey } from '@phuong/ui';

const API_URL = process.env.API_URL ?? 'http://localhost:8000';

export type PostSummary = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  category: CategoryKey;
  tags: string[];
  excerpt: string;
  cover_url: string | null;
  featured: boolean;
  published_at: string | null;
  reading_minutes: number;
};

export type PostDetail = PostSummary & {
  seo_description: string | null;
  content_md: string;
  word_count: number;
  updated_at: string;
};

export type PostPage = { items: PostSummary[]; total: number; page: number; page_size: number };

/** Làm mới theo yêu cầu qua tag "posts" (API gọi /api/revalidate khi publish). 1h là mốc dự phòng. */
async function request(path: string): Promise<Response> {
  return fetch(`${API_URL}${path}`, { next: { tags: ['posts'], revalidate: 3600 } });
}

export async function getPosts(opts: {
  category?: CategoryKey;
  q?: string;
  page?: number;
  pageSize?: number;
  excludeFeatured?: boolean;
}): Promise<PostPage> {
  const params = new URLSearchParams();
  if (opts.category) params.set('category', opts.category);
  if (opts.q) params.set('q', opts.q);
  params.set('page', String(opts.page ?? 1));
  params.set('page_size', String(opts.pageSize ?? 6));
  if (opts.excludeFeatured) params.set('exclude_featured', 'true');
  const res = await request(`/public/posts?${params}`);
  if (!res.ok) throw new Error(`API /public/posts → ${res.status}`);
  return res.json();
}

export async function getFeatured(): Promise<PostSummary | null> {
  const res = await request('/public/posts/featured');
  if (!res.ok) throw new Error(`API /public/posts/featured → ${res.status}`);
  return res.json();
}

/** null khi bài không tồn tại, là draft hoặc không công khai. */
export async function getPost(slug: string): Promise<PostDetail | null> {
  const res = await request(`/public/posts/${encodeURIComponent(slug)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API /public/posts/${slug} → ${res.status}`);
  return res.json();
}

/** Toàn bộ bài đã publish (cho sitemap, RSS, generateStaticParams). */
export async function getAllPosts(): Promise<PostSummary[]> {
  const all: PostSummary[] = [];
  for (let page = 1; page <= 50; page++) {
    const data = await getPosts({ page, pageSize: 100 });
    all.push(...data.items);
    if (all.length >= data.total || data.items.length === 0) break;
  }
  return all;
}
