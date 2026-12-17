import { describe, expect, it } from 'vitest';
import {
  buildCreateBody,
  buildPatchBody,
  initialSlugAuto,
  type DirtyKey,
  type Fields,
} from '@/lib/editor/payload';
import { normalizeLink } from '@/lib/editor/link';
import { filterSlashItems, SLASH_ITEMS } from '@/lib/editor/slash';
import { slugify } from '@/lib/slug';
import { computeStats, formatStats } from '@/lib/stats';
import { timeAgo } from '@/lib/format';
import { validateImage, MAX_IMAGE_BYTES } from '@/lib/upload';

const fields = (over: Partial<Fields> = {}): Fields => ({
  title: 'Hello World',
  subtitle: '',
  slug: 'hello-world',
  category: 'llm',
  tags: [],
  excerpt: '',
  seoDescription: '',
  coverUrl: null,
  isPublic: true,
  ...over,
});
const keys = (...k: DirtyKey[]) => new Set<DirtyKey>(k);

describe('slugify (cùng quy tắc với API)', () => {
  it('bỏ dấu tiếng Việt và đ/Đ', () => {
    expect(slugify('Đường đi nước bước: Tiếng Việt!')).toBe('duong-di-nuoc-buoc-tieng-viet');
  });
  it('gộp ký tự lạ, cắt gạch đầu/cuối, giới hạn 80 ký tự', () => {
    expect(slugify('  --Hello,   World!!  ')).toBe('hello-world');
    expect(slugify('a'.repeat(200))).toHaveLength(80);
  });
  it('rỗng thì trả "post"', () => {
    expect(slugify('')).toBe('post');
    expect(slugify('!!!')).toBe('post');
  });
});

describe('computeStats (cùng cách đếm với API)', () => {
  it('đếm từ và làm tròn lên phút đọc theo 200 từ/phút', () => {
    expect(computeStats('')).toEqual({ words: 0, minutes: 0 });
    expect(computeStats('one two three')).toEqual({ words: 3, minutes: 1 });
    expect(computeStats('word '.repeat(201))).toEqual({ words: 201, minutes: 2 });
  });
  it("tính don't là một từ, bỏ qua ký hiệu markdown", () => {
    expect(computeStats("## Don't stop **now**").words).toBe(3);
  });
  it('định dạng giống Figma', () => {
    expect(formatStats({ words: 1240, minutes: 7 })).toBe('1,240 words · 7 min read');
    expect(formatStats({ words: 1, minutes: 1 })).toBe('1 word · 1 min read');
  });
});

describe('payload autosave', () => {
  it('PATCH chỉ gửi trường đã đổi', () => {
    const f = fields({ excerpt: 'New excerpt' });
    expect(buildPatchBody(keys('excerpt'), f, 'body', false)).toEqual({ excerpt: 'New excerpt' });
    expect(buildPatchBody(keys('content'), f, '# md', false)).toEqual({ content_md: '# md' });
  });
  it('tiêu đề trống được lưu là "Untitled"; chuỗi trống của subtitle/SEO thành null', () => {
    const f = fields({ title: '   ', subtitle: ' ', seoDescription: '' });
    expect(buildPatchBody(keys('title', 'subtitle', 'seoDescription'), f, '', false)).toEqual({
      title: 'Untitled',
      subtitle: null,
      seo_description: null,
    });
  });
  it('slug tự động đi theo tiêu đề, slug sửa tay thì giữ nguyên', () => {
    const f = fields({ title: 'Brand New Title', slug: 'old-slug' });
    expect(buildPatchBody(keys('title'), f, '', true)).toEqual({
      title: 'Brand New Title',
      slug: 'brand-new-title',
    });
    expect(buildPatchBody(keys('title'), f, '', false)).toEqual({ title: 'Brand New Title' });
    expect(buildPatchBody(keys('slug'), f, '', false)).toEqual({ slug: 'old-slug' });
  });
  it('tạo bài: bỏ slug khi còn tự động để API tự sinh', () => {
    expect(buildCreateBody(fields({ title: '' }), 'x', true)).toMatchObject({
      title: 'Untitled',
      content_md: 'x',
    });
    expect(buildCreateBody(fields(), '', true)).not.toHaveProperty('slug');
    expect(buildCreateBody(fields({ slug: 'custom' }), '', false)).toHaveProperty('slug', 'custom');
  });
  it('initialSlugAuto: chỉ draft chưa từng publish và slug đúng dạng tự sinh', () => {
    const base = {
      status: 'draft',
      published_at: null,
      title: 'Hello World',
      slug: 'hello-world',
    } as const;
    expect(initialSlugAuto(base)).toBe(true);
    expect(initialSlugAuto({ ...base, slug: 'hello-world-2' })).toBe(true);
    expect(initialSlugAuto({ ...base, slug: 'my-custom-url' })).toBe(false);
    expect(initialSlugAuto({ ...base, status: 'published' })).toBe(false);
    expect(initialSlugAuto({ ...base, published_at: '2026-01-01T00:00:00Z' })).toBe(false);
  });
});

describe('normalizeLink', () => {
  it('chấp nhận http(s), mailto, đường dẫn tương đối, anchor', () => {
    expect(normalizeLink('https://a.com')).toBe('https://a.com');
    expect(normalizeLink('mailto:me@a.com')).toBe('mailto:me@a.com');
    expect(normalizeLink('/blog/x')).toBe('/blog/x');
    expect(normalizeLink('#top')).toBe('#top');
  });
  it('thêm https:// khi thiếu scheme', () => {
    expect(normalizeLink(' example.com/docs ')).toBe('https://example.com/docs');
  });
  it('từ chối scheme nguy hiểm', () => {
    expect(normalizeLink('javascript:alert(1)')).toBeNull();
    expect(normalizeLink('JaVaScRiPt:alert(1)')).toBeNull();
    expect(normalizeLink('data:text/html,<script>')).toBeNull();
    expect(normalizeLink('vbscript:x')).toBeNull();
    expect(normalizeLink('   ')).toBeNull();
  });
});

describe('slash menu', () => {
  it('có đúng 6 lệnh theo Figma, đúng thứ tự', () => {
    expect(SLASH_ITEMS.map((i) => i.title)).toEqual([
      'Text',
      'Heading',
      'Code block',
      'Image',
      'Quote',
      'Divider',
    ]);
  });
  it('lọc theo tiêu đề và từ khoá', () => {
    expect(filterSlashItems('quo').map((i) => i.id)).toEqual(['quote']);
    expect(filterSlashItems('hr').map((i) => i.id)).toEqual(['divider']);
    expect(filterSlashItems('').length).toBe(6);
    expect(filterSlashItems('zzzz')).toEqual([]);
  });
});

describe('upload validation', () => {
  it('chỉ nhận ảnh raster, không nhận SVG, tối đa 10 MB', () => {
    expect(validateImage({ type: 'image/png', size: 1000 })).toBeNull();
    expect(validateImage({ type: 'image/svg+xml', size: 1000 })).toMatch(/PNG, JPEG/);
    expect(validateImage({ type: 'application/pdf', size: 1000 })).not.toBeNull();
    expect(validateImage({ type: 'image/webp', size: MAX_IMAGE_BYTES + 1 })).toMatch(/10 MB/);
  });
});

describe('timeAgo', () => {
  it('"Saved · x min ago"', () => {
    expect(timeAgo(0, 5_000)).toBe('just now');
    expect(timeAgo(0, 30_000)).toBe('30 sec ago');
    expect(timeAgo(0, 120_000)).toBe('2 min ago');
    expect(timeAgo(0, 3 * 3_600_000)).toBe('3 hr ago');
  });
});
