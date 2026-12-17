import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { ADMIN_API_TOKEN, API_URL, E2E_EMAIL, E2E_PASSWORD } from './env';

export async function login(page: Page) {
  if (!E2E_EMAIL || !E2E_PASSWORD)
    throw new Error('Set E2E_EMAIL and E2E_PASSWORD (see apps/studio/.env.example).');
  await page.goto('/login');
  await page.getByLabel('Email').fill(E2E_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/posts/);
}

const adminHeaders = { Authorization: `Bearer ${ADMIN_API_TOKEN}` };

/** Xoá mọi bài có tiêu đề bắt đầu bằng `prefix` (dọn dữ liệu test, không đụng bài seed). */
export async function deletePostsWithPrefix(request: APIRequestContext, prefix: string) {
  const res = await request.get(`${API_URL}/admin/posts`, {
    headers: adminHeaders,
    params: { q: prefix, page_size: 100 },
  });
  if (!res.ok()) return;
  const body = (await res.json()) as { items: { id: string; title: string }[] };
  for (const p of body.items.filter((x) => x.title.startsWith(prefix))) {
    await request.delete(`${API_URL}/admin/posts/${p.id}`, { headers: adminHeaders });
  }
}

/** Mở trang Editor và đợi đến khi hydrate xong (ProseMirror chỉ mount ở client), tránh thao tác sớm hơn React. */
export async function gotoEditor(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole('textbox', { name: 'Post content' })).toBeVisible();
}
