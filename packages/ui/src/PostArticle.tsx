import { Chip } from './Chip';
import { PostBody } from './PostBody';
import { categoryMeta, type CategoryKey } from './categories';
import { colors } from './tokens';

export type PostArticleProps = {
  title: string;
  subtitle?: string | null;
  category: CategoryKey;
  readMinutes: number;
  dateLabel: string;
  dateTime?: string;
  coverUrl?: string | null;
  tags?: readonly string[];
  /** HTML từ renderMarkdown. */
  html: string;
  headings: ReadonlyArray<{ id: string; text: string; depth: 2 | 3 }>;
  backHref: string;
  authorName?: string;
  authorInitials?: string;
};

/** Trang đọc bài: cột 720px, typography như vùng Document của Editor. Dùng chung cho web và Studio preview. */
export function PostArticle({
  title,
  subtitle,
  category,
  readMinutes,
  dateLabel,
  dateTime,
  coverUrl,
  tags = [],
  html,
  headings,
  backHref,
  authorName = 'Ly Nhat Phuong',
  authorInitials = 'LP',
}: PostArticleProps) {
  const cat = colors.cat[category];
  return (
    <article className="mx-auto max-w-[720px]">
      <a
        href={backHref}
        className="font-sans text-body-sm font-medium text-muted hover:text-accent"
      >
        ← All posts
      </a>

      <header className="mt-8 flex flex-col gap-5">
        <p
          className="font-mono text-eyebrow-sm uppercase tracking-[0.06em]"
          style={{ color: cat.ink }}
        >
          {categoryMeta[category].label} · {readMinutes} min read
        </p>
        <h1 className="font-display text-[34px] font-bold leading-[115%] tracking-[-0.02em] text-text lg:text-h2">
          {title}
        </h1>
        {subtitle && (
          <p className="font-sans text-[18px] leading-[150%] text-muted lg:text-[20px]">
            {subtitle}
          </p>
        )}
        <div className="flex items-center gap-3 pt-1">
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
            <time dateTime={dateTime} className="font-mono text-mono-xs leading-tight text-muted">
              {dateLabel}
            </time>
          </span>
        </div>
      </header>

      {coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl}
          alt=""
          className="mt-10 w-full rounded-card border border-border object-cover"
        />
      )}

      {headings.length >= 3 && (
        <nav
          aria-label="Table of contents"
          className="mt-10 rounded-card border border-border bg-surface p-6"
        >
          <p className="font-mono text-eyebrow-sm uppercase text-muted">On this page</p>
          <ol className="mt-3 flex flex-col gap-2">
            {headings.map((h) => (
              <li key={h.id} className={h.depth === 3 ? 'pl-4' : undefined}>
                <a href={`#${h.id}`} className="font-sans text-body-sm text-text hover:text-accent">
                  {h.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <PostBody html={html} className="mt-10" />

      {tags.length > 0 && (
        <ul className="mt-12 flex flex-wrap gap-[10px]" aria-label="Tags">
          {tags.map((t) => (
            <li key={t}>
              <Chip>{t}</Chip>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-12 border-t border-border pt-8">
        <a
          href={backHref}
          className="font-sans text-[16px] font-semibold text-accent hover:underline"
        >
          ← All posts
        </a>
      </div>
    </article>
  );
}
