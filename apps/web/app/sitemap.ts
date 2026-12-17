import type { MetadataRoute } from 'next';
import { getAllPosts } from '@/lib/api';
import { SITE_URL } from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/blog`, changeFrequency: 'weekly', priority: 0.8 },
  ];
  try {
    const posts = await getAllPosts();
    for (const p of posts) {
      entries.push({
        url: `${SITE_URL}/blog/${p.slug}`,
        lastModified: p.published_at ?? undefined,
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  } catch {
    // API không sẵn sàng: vẫn trả các trang tĩnh.
  }
  return entries;
}
