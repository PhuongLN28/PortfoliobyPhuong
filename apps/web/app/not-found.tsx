import Link from 'next/link';
import { Container } from '@phuong/ui';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';

export default function NotFound() {
  return (
    <>
      <SiteNav />
      <main>
        <Container className="flex flex-col items-start gap-6 py-24 lg:py-40">
          <p className="font-mono text-eyebrow uppercase text-accent">404 — Not found</p>
          <h1 className="font-display text-[44px] font-bold leading-[105%] tracking-[-0.03em] text-text lg:text-display-lg">
            This page doesn’t exist.
          </h1>
          <p className="max-w-[560px] font-sans text-body-lg text-muted">
            The link may be broken, or the post may have been unpublished.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/"
              className="inline-flex rounded-chip bg-accent px-7 py-4 font-sans text-[16px] font-semibold text-white hover:bg-accent-hover"
            >
              Back to home
            </Link>
            <Link
              href="/blog"
              className="inline-flex rounded-chip border border-border bg-surface px-7 py-4 font-sans text-[16px] font-semibold text-text"
            >
              Read the blog
            </Link>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
