/** Chuẩn hoá URL người dùng nhập: thêm https:// nếu thiếu; chỉ nhận http(s), mailto, đường dẫn tương đối và #anchor. */
export function normalizeLink(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return null; // javascript:, data:, vbscript:, …
  return `https://${v}`;
}
