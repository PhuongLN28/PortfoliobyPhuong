import { expect, test } from '@playwright/test';
import { login } from './helpers';

test.describe('Studio: đăng nhập và bảo vệ route', () => {
  test('chưa đăng nhập thì mọi trang chuyển về /login', async ({ page }) => {
    for (const path of ['/', '/posts', '/posts/new']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test('API của Studio trả 401 khi chưa đăng nhập', async ({ request }) => {
    expect((await request.post('/api/posts', { data: { title: 'x' } })).status()).toBe(401);
    expect((await request.post('/api/uploads/presign', { data: {} })).status()).toBe(401);
    expect((await request.delete('/api/posts/00000000-0000-4000-8000-000000000000')).status()).toBe(
      401,
    );
  });

  test('trang login có noindex và chống nhúng iframe', async ({ request }) => {
    const res = await request.get('/login');
    expect(res.status()).toBe(200);
    expect(res.headers()['x-robots-tag']).toContain('noindex');
    expect(res.headers()['x-frame-options']).toBe('DENY');
    expect(await res.text()).toContain('name="robots"');
  });

  test('sai mật khẩu: báo lỗi chung chung, không lộ email có tồn tại hay không', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('stranger@example.com');
    await page.getByLabel('Password', { exact: true }).fill('not-the-right-password');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(alert).not.toContainText(/not allowed|no account|unknown|incorrect password/i);
    await expect(page).toHaveURL(/\/login/);
  });

  test('đăng nhập đúng vào danh sách bài, đăng xuất quay về /login', async ({ page }) => {
    await login(page);
    await expect(page.getByRole('link', { name: /New post/ }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/posts');
    await expect(page).toHaveURL(/\/login/);
  });
});
