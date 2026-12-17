import { cn } from './cn';

type PaginationProps = {
  current: number;
  total: number;
  hrefFor: (page: number) => string;
};

/** Trả về dãy trang kèm dấu "…" khi nhiều trang. */
export function pageWindow(current: number, total: number): Array<number | '…'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: Array<number | '…'> = [];
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev > 1) out.push('…');
    out.push(p);
  });
  return out;
}

const base =
  'inline-flex items-center rounded-btn border px-4 py-[10px] font-sans text-[14px] font-medium leading-[17px]';

export function Pagination({ current, total, hrefFor }: PaginationProps) {
  if (total <= 1) return null;
  const prev = current > 1 ? hrefFor(current - 1) : null;
  const next = current < total ? hrefFor(current + 1) : null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
      {prev ? (
        <a
          href={prev}
          rel="prev"
          className={cn(base, 'border-border bg-surface text-text hover:border-text/30')}
        >
          ←&nbsp; Prev
        </a>
      ) : (
        <span
          aria-disabled="true"
          className={cn(base, 'border-border bg-surface text-text opacity-50')}
        >
          ←&nbsp; Prev
        </span>
      )}
      {pageWindow(current, total).map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-muted">
            …
          </span>
        ) : p === current ? (
          <span key={p} aria-current="page" className={cn(base, 'border-text bg-text text-white')}>
            {p}
          </span>
        ) : (
          <a
            key={p}
            href={hrefFor(p)}
            className={cn(base, 'border-border bg-surface text-text hover:border-text/30')}
          >
            {p}
          </a>
        ),
      )}
      {next ? (
        <a
          href={next}
          rel="next"
          className={cn(base, 'border-border bg-surface text-text hover:border-text/30')}
        >
          Next&nbsp; →
        </a>
      ) : (
        <span
          aria-disabled="true"
          className={cn(base, 'border-border bg-surface text-text opacity-50')}
        >
          Next&nbsp; →
        </span>
      )}
    </nav>
  );
}
