import type { CategoryKey, PostStatus } from '@phuong/ui';

export type AdminPost = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  category: CategoryKey;
  tags: string[];
  excerpt: string;
  seo_description: string | null;
  cover_url: string | null;
  content_md: string;
  status: PostStatus;
  is_public: boolean;
  featured: boolean;
  published_at: string | null;
  scheduled_at: string | null;
  reading_minutes: number;
  word_count: number;
  views: number;
  is_seed: boolean;
  created_at: string;
  updated_at: string;
};

export type AdminPostPage = { items: AdminPost[]; total: number; page: number; page_size: number };
export type Counts = { all: number; published: number; drafts: number; scheduled: number };

/** Các trường Studio được phép PATCH. */
export type PostPatch = Partial<
  Pick<
    AdminPost,
    | 'title'
    | 'subtitle'
    | 'slug'
    | 'category'
    | 'tags'
    | 'excerpt'
    | 'seo_description'
    | 'cover_url'
    | 'content_md'
    | 'is_public'
    | 'featured'
  >
>;

export type Presign = {
  upload_url: string;
  public_url: string;
  key: string;
  headers: Record<string, string>;
};
