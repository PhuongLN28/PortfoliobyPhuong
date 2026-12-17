/** Cùng quy tắc với `slugify` của API (services.py): bỏ dấu tiếng Việt, chỉ giữ a-z0-9 và dấu gạch ngang, tối đa 80 ký tự. */
export function slugify(text: string): string {
  const s = text
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return s.slice(0, 80).replace(/-+$/g, '') || 'post';
}
