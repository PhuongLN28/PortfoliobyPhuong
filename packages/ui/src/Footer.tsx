import { Container } from './Container';

type FooterProps = { left: string; right: string };

export function Footer({ left, right }: FooterProps) {
  return (
    <footer className="border-t border-border">
      <Container className="flex flex-col items-start justify-between gap-2 py-8 sm:flex-row sm:items-center">
        <p className="font-sans text-[14px] leading-[1.2] text-muted">{left}</p>
        <p className="font-mono text-mono-sm leading-[1.3] text-muted">{right}</p>
      </Container>
    </footer>
  );
}
