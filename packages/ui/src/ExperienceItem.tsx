type ExperienceItemProps = {
  period: string;
  company: string;
  role: string;
  body: string;
  stack: readonly string[];
};

export function ExperienceItem({ period, company, role, body, stack }: ExperienceItemProps) {
  return (
    <article className="grid gap-3 border-t border-border py-9 md:grid-cols-[240px_1fr] md:gap-12">
      <p className="font-mono text-mono-md text-accent">{period}</p>
      <div className="flex flex-col gap-3">
        <h3 className="font-display text-[24px] font-bold leading-[125%] tracking-[-0.01em] text-text lg:text-h3-xl">
          {company}
        </h3>
        <p className="font-sans text-body font-medium leading-[1.2] text-violet">{role}</p>
        <p className="font-sans text-body text-muted">{body}</p>
        <p className="font-mono text-mono-sm text-text">{stack.join(' · ')}</p>
      </div>
    </article>
  );
}
