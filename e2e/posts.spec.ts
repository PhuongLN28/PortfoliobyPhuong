import { expect, test, type APIRequestContext } from '@playwright/test';
import { ADMIN_API_TOKEN, API_URL } from './env';
import { deletePostsWithPrefix, login } from './helpers';

const PREFIX = 'E2E list ';
const headers = { Authorization: `Bearer ${ADMIN_API_TOKEN}` };

type Counts = { all: number; published: number; drafts: number; scheduled: number };
const getCounts = async (request: APIRequestContext) =>
  (await (await request.get(`${API_URL}/admin/posts/counts`, { headers })).json()) as Counts;

async function createPost(
  request: APIRequestContext,
  title: string,
  extra: Record<string, unknown> = {},
) {
  const res = await request.post(`${API_URL}/admin/posts`, {
    headers,
    data: { title, content_md: 'Body.', ...extra },
  });
  expect(res.status()).toBe(201);
  return (await res.json()) as { id: string; slug: string };
}

test.describe('Studio: danh sách bài', () => {
  test.beforeEach(async ({ request }) => deletePostsWithPrefix(request, PREFIX));
  test.afterEach(async ({ request }) => deletePostsWithPrefix(request, PREFIX));

  test('số đếm ở tabs và sidebar khớp database, lọc / tìm / sort / phân trang chạy', async ({
    page,
    request,
  }) => {
    // 8 bài (đủ 2 trang với page size 7): 1 published, 7 draft; 2 bài thuộc category cv.
    const ids: string[] = [];
    for (let i = 1; i <= 8; i++) {
      const p = await createPost(request, `${PREFIX}${i}`, { category: i <= 2 ? 'cv' : 'llm' });
      ids.push(p.id);
    }
    await request.post(`${API_URL}/admin/posts/${ids[0]}/publish`, { headers, data: {} });

    const counts = await getCounts(request);
    await login(page);

    // Số đếm khớp database, cả ở tabs lẫn sidebar.
    const tabs = page.getByRole('navigation', { name: 'Status' });
    const sidebar = page.getByRole('navigation', { name: 'Post filters' });
    for (const [label, n] of [
      ['All', counts.all],
      ['Published', counts.published],
      ['Drafts', counts.drafts],
      ['Scheduled', counts.scheduled],
    ] as const) {
      await expect(
        tabs.getByRole('link', { name: new RegExp(`^${label}\\s*${n}$`) }),
      ).toBeVisible();
    }
    await expect(
      sidebar.getByRole('link', { name: new RegExp(`^All posts\\s*${counts.all}$`) }),
    ).toBeVisible();
    await expect(
      sidebar.getByRole('link', { name: new RegExp(`^Drafts\\s*${counts.drafts}$`) }),
    ).toBeVisible();

    // Tìm kiếm + phân trang: 8 kết quả → trang 1 có 7 dòng, trang 2 có 1 dòng.
    await page.goto('/posts?q=E2E+list&sort=title_asc');
    await expect(page.getByRole('row', { name: /E2E list/ })).toHaveCount(7);
    await expect(page.getByText('Showing 1–7 of 8 posts')).toBeVisible();
    await page.getByRole('link', { name: /Next/ }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByRole('row', { name: /E2E list 8/ })).toBeVisible();
    await expect(page.getByText('Showing 8–8 of 8 posts')).toBeVisible();

    // Lọc theo status: chỉ 1 bài published trong nhóm này.
    await page.goto('/posts?q=E2E+list&status=published');
    await expect(page.getByRole('row', { name: /E2E list/ })).toHaveCount(1);
    await expect(page.getByRole('row', { name: /E2E list 1/ })).toContainText('Published');
    await page.goto('/posts?q=E2E+list&status=draft');
    await expect(page.getByRole('row', { name: /E2E list/ })).toHaveCount(7);

    // Lọc theo category (select đổi URL) và sort theo tiêu đề.
    await page.goto('/posts?q=E2E+list');
    await page.getByLabel('Category').selectOption('cv');
    await expect(page).toHaveURL(/category=cv/);
    await expect(page.getByRole('row', { name: /E2E list/ })).toHaveCount(2);
    await page.getByLabel('Sort').selectOption('title_asc');
    await expect(page).toHaveURL(/sort=title_asc/);
    const titles = await page.getByRole('row', { name: /E2E list/ }).allInnerTexts();
    expect(titles[0]).toContain('E2E list 1');
    expect(titles[1]).toContain('E2E list 2');

    // Không có kết quả: trạng thái rỗng.
    await page.goto('/posts?q=zzzz-no-such-post');
    await expect(page.getByText('No posts match your filters')).toBeVisible();
  });

  test('menu ⋯: Duplicate, Unpublish, Delete (có xác nhận)', async ({ page, request }) => {
    const { id } = await createPost(request, `${PREFIX}menu`);
    await request.post(`${API_URL}/admin/posts/${id}/publish`, { headers, data: {} });
    await login(page);
    await page.goto('/posts?q=E2E+list+menu');
    // Bản gốc và bản "(copy)" có tên gần giống nhau, nên chọn dòng theo đúng nút Actions của nó.
    const rowOf = (title: string) =>
      page.getByRole('row').filter({
        has: page.getByRole('button', { name: `Actions for ${title}`, exact: true }),
      });
    const row = rowOf(`${PREFIX}menu`);
    await expect(row).toContainText('Published');

    // View live chỉ có khi đã publish.
    await row.getByRole('button', { name: /Actions for/ }).click();
    await expect(page.getByRole('menuitem', { name: /View live/ })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute(
      'href',
      `/posts/${id}/edit`,
    );

    // Duplicate → xuất hiện bản "(copy)" ở trạng thái draft.
    await page.getByRole('menuitem', { name: 'Duplicate' }).click();
    const copy = rowOf(`${PREFIX}menu (copy)`);
    await expect(copy).toBeVisible();
    await expect(copy).toContainText('Draft');

    // Unpublish bản gốc → Draft.
    await row.getByRole('button', { name: /Actions for/ }).click();
    await page.getByRole('menuitem', { name: 'Unpublish' }).click();
    await expect(row).toContainText('Draft');

    // Delete: Cancel thì giữ nguyên, Delete thì mất.
    await copy.getByRole('button', { name: /Actions for/ }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('permanently deleted');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(copy).toBeVisible();
    await copy.getByRole('button', { name: /Actions for/ }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(copy).toHaveCount(0);
  });
});
