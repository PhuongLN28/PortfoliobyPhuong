import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';

const TAG = /^[a-z0-9_-]{1,40}$/;
const PATH = /^\/[a-zA-Z0-9\-_/.]{0,200}$/;

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** API gọi vào đây sau khi publish/unpublish/sửa/xoá bài để làm mới /blog và /blog/[slug]. */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const supplied = req.headers.get('x-revalidate-secret') ?? '';
  if (!secret || !safeEqual(supplied, secret)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { tags?: unknown; paths?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const tags = (Array.isArray(body.tags) ? body.tags : [])
    .filter((t): t is string => typeof t === 'string' && TAG.test(t))
    .slice(0, 10);
  // Chỉ cho phép làm mới các đường dẫn công khai của blog.
  const paths = (Array.isArray(body.paths) ? body.paths : [])
    .filter(
      (p): p is string =>
        typeof p === 'string' && PATH.test(p) && (p === '/' || p.startsWith('/blog')),
    )
    .slice(0, 20);

  tags.forEach((t) => revalidateTag(t));
  paths.forEach((p) => revalidatePath(p));
  return Response.json({ revalidated: true, tags, paths });
}
