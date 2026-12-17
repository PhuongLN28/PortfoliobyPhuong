import { beforeEach, describe, expect, it, vi } from 'vitest';

const revalidateTag = vi.fn();
const revalidatePath = vi.fn();
vi.mock('next/cache', () => ({ revalidateTag, revalidatePath }));

const { POST } = await import('@/app/api/revalidate/route');

const call = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request('http://localhost/api/revalidate', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

describe('/api/revalidate', () => {
  beforeEach(() => {
    revalidateTag.mockClear();
    revalidatePath.mockClear();
    process.env.REVALIDATE_SECRET = 'top-secret';
  });

  it('rejects a missing or wrong secret', async () => {
    expect((await call({ tags: ['posts'] })).status).toBe(401);
    expect((await call({ tags: ['posts'] }, { 'x-revalidate-secret': 'nope' })).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('rejects everything when the secret is not configured', async () => {
    delete process.env.REVALIDATE_SECRET;
    expect((await call({ tags: ['posts'] }, { 'x-revalidate-secret': '' })).status).toBe(401);
  });

  it('revalidates tags and blog paths with the right secret', async () => {
    const res = await call(
      { tags: ['posts'], paths: ['/blog', '/blog/my-post'] },
      { 'x-revalidate-secret': 'top-secret' },
    );
    expect(res.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith('posts');
    expect(revalidatePath).toHaveBeenCalledWith('/blog');
    expect(revalidatePath).toHaveBeenCalledWith('/blog/my-post');
  });

  it('ignores paths outside the public blog and malformed tags', async () => {
    await call(
      {
        tags: ['ok', 'BAD TAG!', 42],
        paths: ['/admin', 'https://evil.com', '/blog/../x y', '/blog/fine'],
      },
      { 'x-revalidate-secret': 'top-secret' },
    );
    expect(revalidateTag.mock.calls).toEqual([['ok']]);
    expect(revalidatePath.mock.calls).toEqual([['/blog/fine']]);
  });

  it('returns 400 for invalid JSON', async () => {
    expect((await call('{nope', { 'x-revalidate-secret': 'top-secret' })).status).toBe(400);
  });
});
