/** Cùng cách đếm với `compute_stats` của API: từ = chuỗi chữ/số (cho phép ' hoặc ’ giữa từ), phút đọc = ceil(từ / 200). */
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

export function computeStats(text: string): { words: number; minutes: number } {
  const words = text.match(WORD)?.length ?? 0;
  return { words, minutes: Math.ceil(words / 200) };
}

/** "1,240 words · 6 min read" */
export function formatStats({ words, minutes }: { words: number; minutes: number }): string {
  return `${words.toLocaleString('en-US')} ${words === 1 ? 'word' : 'words'} · ${minutes} min read`;
}
