import { expect, test } from '@playwright/test';
import { ADMIN_API_TOKEN, API_URL } from './env';
import { deletePostsWithPrefix, gotoEditor, login } from './helpers';

const PREFIX = 'E2E upload ';
const adminHeaders = { Authorization: `Bearer ${ADMIN_API_TOKEN}` };
// PNG 1x1 hợp lệ.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64',
);
const PUBLIC_IMAGE = /^https?:\/\/[^/]+\/.*posts\/\d{4}\/\d{2}\/[0-9a-f]{32}\.png$/;

test.describe('Studio: upload ảnh bằng presigned URL', () => {
  test.beforeEach(async ({ page, request }) => {
    await deletePostsWithPrefix(request, PREFIX);
    await login(page);
    // Cần API cấu hình S3_* (máy dev: scripts/fake_s3.py; CI: đã bật sẵn). Chưa cấu hình thì bỏ qua.
    const probe = await page.request.post('/api/uploads/presign', {
      data: { filename: 'a.png', content_type: 'image/png', size: 10 },
      headers: { Origin: new URL(page.url()).origin },
    });
    test.skip(
      probe.status() === 503,
      'API chưa cấu hình S3_*; chạy scripts/fake_s3.py và đặt S3_* để kiểm tra upload.',
    );
  });
  test.afterEach(async ({ request }) => deletePostsWithPrefix(request, PREFIX));

  test('slash menu → Image: upload rồi chèn ảnh với alt lấy từ tên file', async ({
    page,
    request,
  }) => {
    await gotoEditor(page, '/posts/new');
    await page
      .getByRole('textbox', { name: 'Title', exact: true })
      .fill(`${PREFIX}slash ${Date.now()}`);
    const editor = page.getByRole('textbox', { name: 'Post content' });
    await editor.click();
    await editor.pressSequentially('/image');
    const chooser = page.waitForEvent('filechooser');
    await page.keyboard.press('Enter');
    await (await chooser).setFiles({ name: 'diagram-v2.png', mimeType: 'image/png', buffer: PNG });

    const img = page.locator('.studio-editor img');
    await expect(img).toHaveAttribute('src', PUBLIC_IMAGE);
    await expect(img).toHaveAttribute('alt', 'diagram v2');

    await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}\/edit/, { timeout: 20_000 });
    await expect(page.getByText(/^Saved ·/)).toBeVisible();
    const id = page.url().match(/\/posts\/([0-9a-f-]{36})\/edit/)![1]!;
    const post = (await (
      await request.get(`${API_URL}/admin/posts/${id}`, { headers: adminHeaders })
    ).json()) as {
      content_md: string;
    };
    expect(post.content_md).toMatch(/!\[diagram v2\]\(https?:\/\/[^)]+\.png\)/);
    // Ảnh thật sự đã nằm trên kho lưu trữ.
    const src = (await img.getAttribute('src'))!;
    const stored = await request.get(src);
    expect(stored.status()).toBe(200);
    expect(stored.headers()['content-type']).toBe('image/png');
  });

  test('dán ảnh từ clipboard tự upload và chèn vào bài', async ({ page }) => {
    await gotoEditor(page, '/posts/new');
    await page
      .getByRole('textbox', { name: 'Title', exact: true })
      .fill(`${PREFIX}paste ${Date.now()}`);
    const editor = page.getByRole('textbox', { name: 'Post content' });
    await editor.click();
    await page.evaluate((b64) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const dt = new DataTransfer();
      dt.items.add(new File([bytes], 'pasted-shot.png', { type: 'image/png' }));
      document
        .querySelector('.ProseMirror')!
        .dispatchEvent(
          new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
        );
    }, PNG.toString('base64'));
    await expect(page.locator('.studio-editor img')).toHaveAttribute('src', PUBLIC_IMAGE);
    await expect(page.locator('.studio-editor img')).toHaveAttribute('alt', 'pasted shot');
  });

  test('ảnh bìa: bấm để upload, gỡ được; file không phải ảnh bị từ chối', async ({ page }) => {
    await gotoEditor(page, '/posts/new');
    await page
      .getByRole('textbox', { name: 'Title', exact: true })
      .fill(`${PREFIX}cover ${Date.now()}`);

    const dropzone = page.getByRole('button', { name: /Add cover image/ });
    const chooser = page.waitForEvent('filechooser');
    await dropzone.click();
    await (
      await chooser
    ).setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') });
    await expect(page.getByRole('alert').filter({ hasText: /Only PNG, JPEG/ })).toBeVisible();

    const chooser2 = page.waitForEvent('filechooser');
    await dropzone.click();
    await (await chooser2).setFiles({ name: 'cover.png', mimeType: 'image/png', buffer: PNG });
    await expect(
      page.getByRole('button', { name: /Replace cover image/ }).locator('img'),
    ).toHaveAttribute('src', PUBLIC_IMAGE);

    await page.getByRole('button', { name: 'Remove cover image' }).click();
    await expect(page.getByRole('button', { name: /Add cover image/ })).toBeVisible();
  });
});
