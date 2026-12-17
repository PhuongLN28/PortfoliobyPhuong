import { cn } from './cn';

type SectionHeaderProps = {
  eyebrow: string;
  title: string;
  className?: string;
};

export function SectionHeader({ eyebrow, title, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-[14px]', className)}>
      <p className="font-mono text-eyebrow uppercase text-accent">{eyebrow}</p>
      <h2 className="font-display text-[36px] font-bold leading-[110%] tracking-[-0.02em] text-text lg:text-h1">
        {title}
      </h2>
    </div>
  );
}
