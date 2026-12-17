type ProjectCardProps = {
  category: string;
  no: string;
  title: string;
  description: string;
  stack: readonly string[];
};

export function ProjectCard({ category, no, title, description, stack }: ProjectCardProps) {
  return (
    <article className="flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-7 shadow-card">
      <div className="flex items-center justify-between">
        <p className="font-mono text-eyebrow-sm uppercase text-accent">{category}</p>
        <p className="font-mono text-mono-xs leading-normal text-muted">{no}</p>
      </div>
      <h3 className="font-display text-h3-lg text-text">{title}</h3>
      <p className="font-sans text-body-sm text-muted">{description}</p>
      <div className="mt-auto flex flex-col gap-4">
        <hr className="border-0 border-t border-border" />
        <p className="font-mono text-mono-xs text-text">{stack.join(' · ')}</p>
      </div>
    </article>
  );
}
