import type { CategoryKey } from '@phuong/ui';
import { slugify } from '@/lib/slug';
import type { AdminPost, PostPatch } from '@/lib/types';

/** Các trường người dùng sửa trong editor (nội dung bài nằm trong Tiptap, không nằm ở đây). */
export type Fields = {
  title: string;
  subtitle: string;
  slug: string;
  category: CategoryKey;
  tags: string[];
  excerpt: string;
  seoDescription: string;
  coverUrl: string | null;
  isPublic: boolean;
};
export type DirtyKey = keyof Fields | 'content';

/** API bắt buộc có tiêu đề; bài chưa đặt tên được lưu là "Untitled". */
const titleOf = (f: Fields) => f.title.trim() || 'Untitled';

/** Body tạo bài (lần lưu đầu tiên). Slug để trống thì API tự sinh từ tiêu đề. */
export function buildCreateBody(f: Fields, content: string, slugAuto: boolean) {
  return {
    title: titleOf(f),
    subtitle: f.subtitle.trim() || null,
    ...(slugAuto ? {} : { slug: f.slug }),
    category: f.category,
    tags: f.tags,
    excerpt: f.excerpt,
    seo_description: f.seoDescription.trim() || null,
    cover_url: f.coverUrl,
    content_md: content,
    is_public: f.isPublic,
  };
}

/** Body PATCH: chỉ các trường đã đổi từ lần lưu trước. Slug tự đi theo tiêu đề khi người dùng chưa đặt tay. */
export function buildPatchBody(
  keys: ReadonlySet<DirtyKey>,
  f: Fields,
  content: string,
  slugAuto: boolean,
): PostPatch {
  const body: PostPatch = {};
  if (keys.has('title')) body.title = titleOf(f);
  if (keys.has('subtitle')) body.subtitle = f.subtitle.trim() || null;
  if (keys.has('slug') || (keys.has('title') && slugAuto)) {
    body.slug = slugAuto ? slugify(titleOf(f)) : f.slug;
  }
  if (keys.has('category')) body.category = f.category;
  if (keys.has('tags')) body.tags = f.tags;
  if (keys.has('excerpt')) body.excerpt = f.excerpt;
  if (keys.has('seoDescription')) body.seo_description = f.seoDescription.trim() || null;
  if (keys.has('coverUrl')) body.cover_url = f.coverUrl;
  if (keys.has('isPublic')) body.is_public = f.isPublic;
  if (keys.has('content')) body.content_md = content;
  return body;
}

/**
 * Slug còn "tự động" (theo tiêu đề) khi bài là draft chưa từng publish và slug đúng dạng sinh tự động
 * (kể cả hậu tố -2, -3 do trùng). Đã publish hoặc slug sửa tay thì giữ nguyên để không làm hỏng link.
 */
export function initialSlugAuto(
  post: Pick<AdminPost, 'status' | 'published_at' | 'slug' | 'title'>,
): boolean {
  if (post.status !== 'draft' || post.published_at) return false;
  const base = slugify(post.title.trim() || 'Untitled');
  return post.slug === base || new RegExp(`^${base}-\\d+$`).test(post.slug);
}
