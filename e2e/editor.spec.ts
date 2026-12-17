import { expect, test, type APIRequestContext } from '@playwright/test';
import { ADMIN_API_TOKEN, API_URL, WEB_URL } from './env';
import { deletePostsWithPrefix, gotoEditor, login } from './helpers';

const PREFIX = 'E2E editor ';
const adminHeaders = { Authorization: `Bearer ${ADMIN_API_TOKEN}` };

type AdminPost = {
  id: string;
  slug: string;
  status: string;
  content_md: string;
  excerpt: string;
  title: string;
};
async function getPost(request: APIRequestContext, id: string) {
  const res = await request.get(`${API_URL}/admin/posts/${id}`, { headers: adminHeaders });
  expect(res.ok()).toBeTruthy();
  return (await res.json()) as AdminPost;
}

test.describe('Studio: Editor và vòng đời bài viết', () => {
  test.beforeEach(async ({ request }) => deletePostsWithPrefix(request, PREFIX));
  test.afterEach(async ({ request }) => deletePostsWithPrefix(request, PREFIX));

  test('tạo bài → autosave → tải lại còn nguyên → publish → hiện ở /blog → unpublish → biến mất → xoá', async ({
    page,
    request,
  }) => {
    const title = `${PREFIX}${Date.now()}`;
    await login(page);
    await gotoEditor(page, '/posts/new');

    await page.getByRole('textbox', { name: 'Title', exact: true }).fill(title);
    await page.getByRole('textbox', { name: 'Subtitle' }).fill('Subtitle written by the e2e test');
    const editor = page.getByRole('textbox', { name: 'Post content' });
    await editor.click();
    // Phím tắt Markdown: "## " → H2, **bold**, ``` + ngôn ngữ → code block.
    await editor.pressSequentially('## Heading from a shortcut\n');
    await editor.pressSequentially('Plain text with **bold words** inside.\n');
    await editor.pressSequentially('```python ');
    await editor.pressSequentially('print("hello")');

    // Autosave (debounce 1.5s): lần lưu đầu tạo bài và URL đổi sang trang sửa.
    await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}\/edit/, { timeout: 20_000 });
    await expect(page.getByText(/^Saved ·/)).toBeVisible();
    const id = page.url().match(/\/posts\/([0-9a-f-]{36})\/edit/)![1]!;

    const saved = await getPost(request, id);
    expect(saved.title).toBe(title);
    expect(saved.status).toBe('draft');
    expect(saved.content_md).toContain('## Heading from a shortcut');
    expect(saved.content_md).toContain('**bold words**');
    expect(saved.content_md).toMatch(/```python\nprint\("hello"\)\n```/);

    // Tải lại trang: nội dung vẫn còn.
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(title);
    await expect(page.getByRole('textbox', { name: 'Subtitle' })).toHaveValue(
      'Subtitle written by the e2e test',
    );
    await expect(page.getByRole('heading', { name: 'Heading from a shortcut' })).toBeVisible();
    await expect(page.locator('.studio-editor strong')).toHaveText('bold words');
    await expect(page.locator('.studio-editor pre[data-language="python"]')).toContainText(
      'print("hello")',
    );

    // Draft: chưa có trên blog công khai.
    const slug = saved.slug;
    expect((await request.get(`${WEB_URL}/blog/${slug}`)).status()).toBe(404);

    // Publish.
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(page.getByText('Published. It is live on the blog.')).toBeVisible();
    await expect(page.getByRole('link', { name: /View live/ }).first()).toBeVisible();
    expect((await getPost(request, id)).status).toBe('published');

    // Bài hiện ở /blog trong vài giây (API gọi /api/revalidate của web), không cần deploy lại.
    const blogHas = async (text: string) =>
      (await (await request.get(`${WEB_URL}/blog`)).text()).includes(text);
    await expect.poll(() => blogHas(title), { timeout: 30_000, intervals: [1_000] }).toBe(true);
    await expect
      .poll(async () => (await request.get(`${WEB_URL}/blog/${slug}`)).status(), {
        timeout: 60_000,
      })
      .toBe(200);
    await page.goto(`${WEB_URL}/blog`);
    await expect(page.getByText(title).first()).toBeVisible();

    // Unpublish → biến mất khỏi blog.
    await gotoEditor(page, `/posts/${id}/edit`);
    await page.getByRole('button', { name: /Unpublish/ }).click();
    await expect(page.getByText('Back to draft. It is no longer on the blog.')).toBeVisible();
    await expect.poll(() => blogHas(title), { timeout: 30_000, intervals: [1_000] }).toBe(false);
    await expect
      .poll(async () => (await request.get(`${WEB_URL}/blog/${slug}`)).status(), {
        timeout: 60_000,
      })
      .toBe(404);

    // Xoá bài (có hộp thoại xác nhận).
    await gotoEditor(page, `/posts/${id}/edit`);
    await page.getByRole('button', { name: 'Delete draft' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page).toHaveURL(/\/posts$/);
    expect(
      (await request.get(`${API_URL}/admin/posts/${id}`, { headers: adminHeaders })).status(),
    ).toBe(404);
  });

  test('slash menu và thanh định dạng', async ({ page, request }) => {
    const title = `${PREFIX}slash ${Date.now()}`;
    await login(page);
    await gotoEditor(page, '/posts/new');
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill(title);
    const editor = page.getByRole('textbox', { name: 'Post content' });
    await editor.click();

    // "/" mở menu với 6 lệnh theo Figma.
    await editor.pressSequentially('/');
    const menu = page.getByRole('listbox', { name: 'Insert block' });
    await expect(menu.getByRole('option')).toHaveCount(6);
    for (const name of ['Text', 'Heading', 'Code block', 'Image', 'Quote', 'Divider']) {
      await expect(menu.getByRole('option', { name, exact: true })).toBeVisible();
    }
    // Gõ tiếp để lọc, Enter chạy lệnh.
    await editor.pressSequentially('quo');
    await expect(menu.getByRole('option')).toHaveCount(1);
    await expect(menu.getByRole('option', { name: 'Quote', exact: true })).toBeVisible();
    await page.keyboard.press('Enter');
    await editor.pressSequentially('A wise sentence.');
    await expect(page.locator('.studio-editor blockquote')).toContainText('A wise sentence.');

    // Thoát khỏi quote, thêm divider bằng slash menu, rồi chọn Heading bằng phím mũi tên.
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await editor.pressSequentially('/divi');
    await page.keyboard.press('Enter');
    await expect(page.locator('.studio-editor hr')).toHaveCount(1);
    await editor.pressSequentially('/');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await editor.pressSequentially('Section title');
    await expect(page.locator('.studio-editor h2')).toHaveText('Section title');

    // Thanh định dạng: bôi đen một từ rồi bấm B / U / Link.
    await page.keyboard.press('Enter');
    await editor.pressSequentially('make me strong and underlined');
    await page.keyboard.press('Shift+Home');
    await page.getByRole('button', { name: 'Bold' }).click();
    await page.getByRole('button', { name: 'Underline' }).click();
    await expect(
      page.locator('.studio-editor p strong u, .studio-editor p u strong').first(),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Link' }).click();
    await page.getByLabel('Link URL').fill('javascript:alert(1)');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'http(s) or mailto' })).toBeVisible();
    await page.getByLabel('Link URL').fill('example.com/docs');
    await page.getByRole('button', { name: 'Apply' }).click();

    await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}\/edit/, { timeout: 20_000 });
    await expect(page.getByText(/^Saved ·/)).toBeVisible({ timeout: 20_000 });
    const id = page.url().match(/\/posts\/([0-9a-f-]{36})\/edit/)![1]!;
    const { content_md } = await getPost(request, id);
    expect(content_md).toContain('> A wise sentence.');
    expect(content_md).toMatch(/^---$/m);
    expect(content_md).toContain('## Section title');
    // Bold + underline + link trên một dòng: serialise đúng, không mất ký hiệu mở.
    expect(content_md).toContain(
      '[**<u>make me strong and underlined</u>**](https://example.com/docs)',
    );
    expect(content_md).not.toContain('javascript:');
  });

  test('rời trang ngay sau khi sửa vẫn lưu được (flush khi rời trang)', async ({
    page,
    request,
  }) => {
    const created = await request.post(`${API_URL}/admin/posts`, {
      headers: adminHeaders,
      data: { title: `${PREFIX}leave ${Date.now()}`, content_md: 'Original paragraph.' },
    });
    const { id } = (await created.json()) as { id: string };

    await login(page);
    await gotoEditor(page, `/posts/${id}/edit`);
    await page.getByLabel('Excerpt').fill('Typed just before leaving');
    // Không đợi 1.5s: trình duyệt hỏi xác nhận (beforeunload) rồi gửi bản lưu keepalive khi rời trang.
    let warned = false;
    page.on('dialog', async (d) => {
      warned = d.type() === 'beforeunload';
      await d.accept();
    });
    await page.goto('/posts');
    await expect(page).toHaveURL(/\/posts$/);
    expect(warned).toBe(true);
    await expect
      .poll(async () => (await getPost(request, id)).excerpt)
      .toBe('Typed just before leaving');
  });

  test('lên lịch: bài chuyển sang Scheduled và tự publish khi đến giờ', async ({
    page,
    request,
  }) => {
    // Lên lịch 2 phút sau + job chạy mỗi phút, nên cần nhiều thời gian hơn mặc định.
    test.setTimeout(6 * 60_000);
    const title = `${PREFIX}schedule ${Date.now()}`;
    const created = await request.post(`${API_URL}/admin/posts`, {
      headers: adminHeaders,
      data: { title, content_md: 'Scheduled body.' },
    });
    const { id, slug } = (await created.json()) as { id: string; slug: string };

    await login(page);
    await gotoEditor(page, `/posts/${id}/edit`);
    await page.getByLabel('Publish', { exact: true }).selectOption('schedule');
    // Giờ địa phương, 2 phút nữa (API đủ 1 phút để lên lịch hợp lệ).
    const when = new Date(Date.now() + 2 * 60_000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const local = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T${pad(when.getHours())}:${pad(when.getMinutes())}`;
    await page.getByLabel('Publish date and time').fill(local);
    await page.getByRole('button', { name: 'Schedule', exact: true }).click();
    await expect(page.getByText(/^Scheduled for /).first()).toBeVisible();
    expect((await getPost(request, id)).status).toBe('scheduled');
    expect((await request.get(`${WEB_URL}/blog/${slug}`)).status()).toBe(404);

    // Job APScheduler chạy mỗi phút: tới giờ thì bài tự publish và hiện ở blog.
    await expect
      .poll(async () => (await getPost(request, id)).status, {
        timeout: 4 * 60_000,
        intervals: [5_000],
      })
      .toBe('published');
    await expect
      .poll(async () => (await request.get(`${WEB_URL}/blog/${slug}`)).status(), {
        timeout: 60_000,
      })
      .toBe(200);
  });
});
