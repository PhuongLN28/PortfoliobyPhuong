'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-page flex-col items-start justify-center gap-6 px-6 lg:px-[120px]">
      <p className="font-mono text-eyebrow uppercase text-accent">Something went wrong</p>
      <h1 className="font-display text-[40px] font-bold leading-[110%] tracking-[-0.02em] text-text">
        We couldn’t load this page.
      </h1>
      <p className="max-w-[520px] font-sans text-body-lg text-muted">
        Please try again. If it keeps happening, come back in a few minutes.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-chip bg-accent px-7 py-4 font-sans text-[16px] font-semibold text-white hover:bg-accent-hover"
      >
        Try again
      </button>
    </main>
  );
}
