import 'server-only';
import type { AdminPost, AdminPostPage, Counts, PostPatch, Presign } from './types';

/**
 * Client gọi FastAPI /admin. CHỈ chạy trên server: ADMIN_API_TOKEN không bao giờ vào bundle trình duyệt
 * (import 'server-only' làm build lỗi nếu file này bị import từ client component).
 */
const API_URL = process.env.API_URL ?? 'http://localhost:8000';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function adminFetch<T>(
  path: string,
  init: { method?: string; json?: unknown } = {},
): Promise<T> {
  const token = process.env.ADMIN_API_TOKEN;
  if (!token) throw new ApiError(500, 'ADMIN_API_TOKEN is not configured');
  const res = await fetch(`${API_URL}/admin${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.json !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
    cache: 'no-store',
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail ?? body);
    } catch {}
    throw new ApiError(res.status, detail);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export type ListParams = {
  status?: string;
  category?: string;
  q?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
};

export function listPosts(p: ListParams = {}): Promise<AdminPostPage> {
  const sp = new URLSearchParams();
  if (p.status) sp.set('status', p.status);
  if (p.category) sp.set('category', p.category);
  if (p.q) sp.set('q', p.q);
  if (p.sort) sp.set('sort', p.sort);
  sp.set('page', String(p.page ?? 1));
  sp.set('page_size', String(p.pageSize ?? 7));
  return adminFetch(`/posts?${sp}`);
}

export const getCounts = () => adminFetch<Counts>('/posts/counts');
export const getPost = (id: string) => adminFetch<AdminPost>(`/posts/${id}`);
export const createPost = (body: PostPatch & { title: string }) =>
  adminFetch<AdminPost>('/posts', { method: 'POST', json: body });
export const updatePost = (id: string, patch: PostPatch) =>
  adminFetch<AdminPost>(`/posts/${id}`, { method: 'PATCH', json: patch });
export const deletePost = (id: string) => adminFetch<void>(`/posts/${id}`, { method: 'DELETE' });
export const publishPost = (id: string, scheduledAt?: string | null) =>
  adminFetch<AdminPost>(`/posts/${id}/publish`, {
    method: 'POST',
    json: { scheduled_at: scheduledAt ?? null },
  });
export const unpublishPost = (id: string) =>
  adminFetch<AdminPost>(`/posts/${id}/unpublish`, { method: 'POST' });
export const duplicatePost = (id: string) =>
  adminFetch<AdminPost>(`/posts/${id}/duplicate`, { method: 'POST' });
export const presignUpload = (body: { filename: string; content_type: string; size?: number }) =>
  adminFetch<Presign>('/uploads/presign', { method: 'POST', json: body });
