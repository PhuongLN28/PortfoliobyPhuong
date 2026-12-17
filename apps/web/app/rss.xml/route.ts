import { getAllPosts } from '@/lib/api';
import { SITE_URL } from '@/lib/site';

export const revalidate = 3600;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function GET() {
  let posts: Awaited<ReturnType<typeof getAllPosts>> = [];
  try {
    posts = (await getAllPosts()).slice(0, 20);
  } catch {
    return new Response('Feed temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '300' },
    });
  }
  const items = posts
    .map(
      (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE_URL}/blog/${p.slug}</link>
      <guid isPermaLink="true">${SITE_URL}/blog/${p.slug}</guid>
      ${p.published_at ? `<pubDate>${new Date(p.published_at).toUTCString()}</pubDate>` : ''}
      <description>${esc(p.excerpt)}</description>
      <category>${esc(p.category)}</category>
    </item>`,
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>phuong.ai — Notes on LLM, Computer Vision &amp; Edge AI</title>
    <link>${SITE_URL}/blog</link>
    <description>Things I learned building AI products: what worked, what broke, and the code that fixed it.</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
