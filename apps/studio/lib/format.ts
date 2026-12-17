const SHORT = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' });
const FULL = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "Dec 14, 2026" (cột Updated) */
export const formatDate = (iso: string) => FULL.format(new Date(iso));
/** "Dec 17" (Recent drafts) */
export const formatDay = (iso: string) => SHORT.format(new Date(iso));
/** "1,284" hoặc "—" khi chưa có lượt xem */
export const formatViews = (n: number, published: boolean) =>
  published && n > 0 ? n.toLocaleString('en-US') : '—';
/** "Saved · 2 min ago" */
export function timeAgo(from: number, now: number): string {
  const s = Math.max(0, Math.round((now - from) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s} sec ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} hr ago` : `${Math.round(h / 24)} d ago`;
}
