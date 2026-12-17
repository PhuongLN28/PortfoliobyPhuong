'use client';

import { useEffect } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

/** Đếm lượt xem. API giới hạn 1 lần / IP / ngày nên gọi lặp cũng không sai số liệu. */
export function ViewCounter({ slug }: { slug: string }) {
  useEffect(() => {
    fetch(`${API}/public/posts/${encodeURIComponent(slug)}/view`, {
      method: 'POST',
      keepalive: true,
    }).catch(() => {});
  }, [slug]);
  return null;
}
