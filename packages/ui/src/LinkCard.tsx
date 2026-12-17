type LinkCardProps = { label: string; handle: string; href: string };

export function LinkCard({ label, handle, href }: LinkCardProps) {
  // mailto: mở bằng ứng dụng mail, không cần tab mới.
  const external = !href.startsWith('mailto:') && !href.startsWith('#');
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="flex flex-col gap-[6px] rounded-link border border-border bg-surface px-6 py-5 shadow-card transition-colors hover:border-accent"
    >
      <span className="font-display text-h3-sm text-text">
        {label} <span aria-hidden="true">↗</span>
      </span>
      <span className="font-mono text-mono-sm text-accent">{handle}</span>
    </a>
  );
}
