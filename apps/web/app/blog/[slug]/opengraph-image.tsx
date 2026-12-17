import { categoryMeta, colors } from '@phuong/ui';
import { ImageResponse } from 'next/og';
import { getPost } from '@/lib/api';

export const alt = 'Blog post';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** OG image tự sinh: màu theo category + tiêu đề bài. */
export default async function PostOg({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug).catch(() => null);
  const cat = colors.cat[post?.category ?? 'llm'];
  const short = categoryMeta[post?.category ?? 'llm'].short;
  const title = post?.title ?? 'phuong.ai';
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: cat.tint,
        color: cat.ink,
        padding: 72,
      }}
    >
      <div style={{ display: 'flex', fontSize: 34 }}>
        phuong.ai <span style={{ opacity: 0.6, marginLeft: 16 }}>/ blog</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div style={{ fontSize: 120, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>
          {short}
        </div>
        <div
          style={{
            fontSize: title.length > 70 ? 44 : 56,
            fontWeight: 700,
            color: colors.text,
            lineHeight: 1.15,
          }}
        >
          {title}
        </div>
      </div>
    </div>,
    size,
  );
}
