const MONTH_YEAR = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const LONG_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "Dec 2026" (Blog Card) */
export function formatMonthYear(iso: string | null): string {
  return iso ? MONTH_YEAR.format(new Date(iso)) : '';
}

/** "December 14, 2026" (trang đọc bài) */
export function formatLongDate(iso: string | null): string {
  return iso ? LONG_DATE.format(new Date(iso)) : '';
}
