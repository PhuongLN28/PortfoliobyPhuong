import type { ReactNode } from 'react';
import { Container } from './Container';
import { SectionHeader } from './SectionHeader';
import { cn } from './cn';

type SectionProps = {
  id?: string;
  eyebrow: string;
  title: string;
  /** Nền khác (vd. Projects dùng bg-alt). */
  alt?: boolean;
  children: ReactNode;
};

/** Section chuẩn: viền trên, padding dọc 96px (64px dưới lg), header → nội dung 48px. */
export function Section({ id, eyebrow, title, alt = false, children }: SectionProps) {
  return (
    <section
      id={id}
      className={cn('scroll-mt-nav border-t border-border py-16 lg:py-24', alt && 'bg-bg-alt')}
    >
      <Container className="flex flex-col gap-12">
        <SectionHeader eyebrow={eyebrow} title={title} />
        {children}
      </Container>
    </section>
  );
}
