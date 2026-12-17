import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ADMIN_API_TOKEN, API_URL, STUDIO_URL, WEB_URL } from './env';
import { deletePostsWithPrefix, gotoEditor, login } from './helpers';

const PREFIX = 'E2E a11y ';
const headers = { Authorization: `Bearer ${ADMIN_API_TOKEN}` };
const VIEWPORTS = [
  { name: '375', width: 375, height: 812 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
];

/** Trang /blog stream: khi chưa xong có thêm <main aria-busy="true"> làm khung chờ, nên chỉ lấy bản đã tải xong. */
const loadedMain = (page: Page) => page.locator('main:not([aria-busy="true"])');

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    // Chủ site chọn giữ đúng màu Figma (accent #0D9488 ~3,6:1 trên nền sáng, DECISIONS.md D11),
    // nên luật contrast tắt có chủ đích; mọi luật còn lại vẫn phải sạch.
    .disableRules(['color-contrast'])
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(' '))
        .join(' | ')}`,
  );
  expect(summary, summary.join('\n')).toEqual([]);
}

/** Không được cuộn ngang (trừ vùng cuộn ngang có chủ đích bên trong, vd. bảng/code). */
async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'trang bị tràn ngang').toBeLessThanOrEqual(0);
}

test.describe('Accessibility và responsive', () => {
  let slug = '';
  let id = '';

  test.beforeAll(async ({ request }) => {
    await deletePostsWithPrefix(request, PREFIX);
    const res = await request.post(`${API_URL}/admin/posts`, {
      headers,
      data: {
        title: `${PREFIX}post`,
        subtitle: 'Subtitle',
        excerpt: 'An excerpt',
        tags: ['a11y'],
        content_md:
          '## First\n\nText with a [link](https://example.com).\n\n## Second\n\n```python\nprint("hi")\n```\n\n## Third\n\n- one\n- two\n',
      },
    });
    ({ id, slug } = (await res.json()) as { id: string; slug: string });
    await request.post(`${API_URL}/admin/posts/${id}/publish`, { headers, data: {} });
    // Đợi web làm mới để trang bài có thật.
    await expect
      .poll(async () => (await request.get(`${WEB_URL}/blog/${slug}`)).status(), {
        timeout: 60_000,
      })
      .toBe(200);
  });
  test.afterAll(async ({ request }) => deletePostsWithPrefix(request, PREFIX));

  for (const vp of VIEWPORTS) {
    test(`web ở ${vp.name}px: không tràn ngang`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const path of ['/', '/blog', `/blog/${slug}`, '/blog?category=cv', '/blog?q=zzzz']) {
        await page.goto(`${WEB_URL}${path}`);
        await expect(loadedMain(page)).toBeVisible();
        await expectNoHorizontalOverflow(page);
      }
    });
  }

  test('web: axe không có vi phạm WCAG A/AA (trang chủ, blog, bài viết)', async ({ page }) => {
    for (const path of ['/', '/blog', `/blog/${slug}`]) {
      await page.goto(`${WEB_URL}${path}`);
      await expect(loadedMain(page)).toBeVisible();
      await expectNoViolations(page);
    }
  });

  test('web: điều hướng bằng bàn phím, focus ring màu accent', async ({ page }) => {
    await page.goto(`${WEB_URL}/blog`);
    await expect(loadedMain(page)).toBeVisible();
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const cs = getComputedStyle(el);
      return {
        tag: el.tagName,
        outline: cs.outlineColor,
        width: cs.outlineWidth,
        style: cs.outlineStyle,
        text: el.textContent?.trim(),
      };
    });
    expect(first.style).not.toBe('none');
    expect(first.outline).toBe('rgb(13, 148, 136)'); // #0D9488 = accent
    // Đi qua nhiều phần tử: phần tử nào được focus cũng phải thấy được viền.
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const ok = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        if (!el || el === document.body) return true;
        const cs = getComputedStyle(el);
        return (
          cs.outlineStyle !== 'none' ||
          cs.boxShadow !== 'none' ||
          el.matches('input, textarea, select')
        );
      });
      expect(ok).toBe(true);
    }
  });

  test('web: ảnh có alt, link ngoài có rel an toàn', async ({ page }) => {
    await page.goto(`${WEB_URL}/blog/${slug}`);
    const missingAlt = await page.locator('img:not([alt])').count();
    expect(missingAlt).toBe(0);
    for (const a of await page.locator('article a[href^="http"]').all()) {
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
  });

  test('studio: axe không có vi phạm ở /login, /posts và Editor', async ({ page }) => {
    await page.goto(`${STUDIO_URL}/login`);
    await expectNoViolations(page);
    await login(page);
    await expectNoViolations(page);
    await gotoEditor(page, `/posts/${id}/edit`);
    await expectNoViolations(page);
  });

  for (const vp of VIEWPORTS) {
    test(`studio ở ${vp.name}px: không tràn ngang`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${STUDIO_URL}/login`);
      await expectNoHorizontalOverflow(page);
      await login(page);
      await expectNoHorizontalOverflow(page);
      await gotoEditor(page, `/posts/${id}/edit`);
      await expectNoHorizontalOverflow(page);
    });
  }
});
