import { categoryMeta } from './categories';
import type { BlogCardProps } from './BlogCard';
import { colors } from './tokens';

type FeaturedPostProps = BlogCardProps & {
  tags?: readonly string[];
  authorName: string;
  authorInitials: string;
};

export function FeaturedPost({
  href,
  category,
  tags = [],
  readMinutes,
  title,
  excerpt,
  dateLabel,
  coverUrl,
  authorName,
  authorInitials,
}: FeaturedPostProps) {
  const c = colors.cat[category];
  return (
    <article className="grid overflow-hidden rounded-featured border border-border bg-surface shadow-card lg:grid-cols-2">
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={coverUrl} alt="" className="h-full min-h-[240px] w-full object-cover" />
      ) : (
        <div
          aria-hidden="true"
          className="flex min-h-[240px] flex-col items-center justify-center gap-5 px-6 py-12"
          style={{ backgroundColor: c.tint, color: c.ink }}
        >
          <span className="font-display text-[88px] font-bold leading-none tracking-[-0.06em] lg:text-[140px]">
            {categoryMeta[category].short}
          </span>
          {tags.length > 0 && (
            <span className="max-w-full truncate font-mono text-[14px] opacity-70">
              {JSON.stringify(tags).replace(/,/g, ', ')}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-col justify-center gap-[18px] p-6 lg:p-12">
        <div className="flex items-center gap-3">
          <span
            className="rounded-chip px-[10px] py-[5px] font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.08em] text-white"
            style={{ backgroundColor: c.ink }}
          >
            Featured
          </span>
          <span
            className="font-mono text-eyebrow-sm uppercase tracking-[0.06em]"
            style={{ color: c.ink }}
          >
            {categoryMeta[category].label} · {readMinutes} min read
          </span>
        </div>
        <h2 className="font-display text-[28px] font-bold leading-[118%] tracking-[-0.02em] text-text lg:text-[38px]">
          <a href={href} className="hover:text-accent">
            {title}
          </a>
        </h2>
        <p className="font-sans text-[17px] leading-[170%] text-muted">{excerpt}</p>
        <div className="flex items-center gap-3 pt-2">
          <span
            aria-hidden="true"
            className="inline-flex size-10 items-center justify-center rounded-full bg-text font-sans text-[14px] font-semibold text-white"
          >
            {authorInitials}
          </span>
          <span className="flex flex-col gap-[2px]">
            <span className="font-sans text-body-sm font-semibold leading-tight text-text">
              {authorName}
            </span>
            <span className="font-mono text-mono-xs leading-tight text-muted">{dateLabel}</span>
          </span>
        </div>
        <a
          href={href}
          className="pt-2 font-sans text-[16px] font-semibold text-accent hover:underline"
        >
          Read article <span aria-hidden="true">→</span>
        </a>
      </div>
    </article>
  );
}
