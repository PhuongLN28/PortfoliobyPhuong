import { categoryMeta, type CategoryKey } from './categories';
import { colors } from './tokens';

export type BlogCardProps = {
  href: string;
  category: CategoryKey;
  readMinutes: number;
  title: string;
  excerpt: string;
  dateLabel: string;
  /** Có ảnh bìa thì dùng ảnh, không thì dùng bìa chữ theo category (như thiết kế). */
  coverUrl?: string | null;
};

export function BlogCard({
  href,
  category,
  readMinutes,
  title,
  excerpt,
  dateLabel,
  coverUrl,
}: BlogCardProps) {
  const c = colors.cat[category];
  return (
    <a
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card transition-shadow hover:shadow-[0_8px_24px_rgba(15,23,42,0.09)]"
    >
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={coverUrl} alt="" loading="lazy" className="h-[200px] w-full object-cover" />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-[200px] items-center justify-center font-display text-[64px] font-bold leading-none tracking-[-0.03em]"
          style={{ backgroundColor: c.tint, color: c.ink }}
        >
          {categoryMeta[category].short}
        </div>
      )}
      <div className="flex flex-1 flex-col gap-3 px-6 pb-7 pt-6">
        <p
          className="font-mono text-eyebrow-sm uppercase tracking-[0.06em]"
          style={{ color: c.ink }}
        >
          {categoryMeta[category].label} · {readMinutes} min read
        </p>
        <h3 className="font-display text-h3-md text-text group-hover:text-accent">{title}</h3>
        <p className="font-sans text-body-sm text-muted">{excerpt}</p>
        <p className="mt-auto pt-3 font-mono text-mono-xs leading-normal text-muted">{dateLabel}</p>
      </div>
    </a>
  );
}
