import { Container } from '@phuong/ui';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';

function Skeleton({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-card bg-border/60 ${className}`} />
  );
}

export default function BlogLoading() {
  return (
    <>
      <SiteNav currentPath="/blog" />
      <main aria-busy="true">
        <Container className="flex flex-col gap-6 pb-12 pt-14 lg:pt-24">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-12 w-full max-w-[720px]" />
          <Skeleton className="h-6 w-full max-w-[560px]" />
        </Container>
        <Container className="grid gap-6 pb-16 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[420px]" />
          ))}
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
