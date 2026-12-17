import type { ReactNode } from 'react';
import { SignOutButton } from './SignOutButton';

export function StudioLogo() {
  return (
    <a href="/posts" className="flex items-center gap-4">
      <span className="font-mono text-[17px] font-medium text-text">
        phuong<span className="text-accent">.ai</span>
      </span>
      <span className="rounded-md bg-text px-2 py-[3px] font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.08em] text-white">
        Studio
      </span>
    </a>
  );
}

export function Avatar() {
  return <SignOutButton />;
}

export function TopBarFrame({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <header className="flex h-[67px] items-center justify-between border-b border-border bg-surface px-6">
      <div className="flex min-w-0 items-center gap-4">{left}</div>
      <div className="flex items-center gap-3">{right}</div>
    </header>
  );
}

export function PostsTopBar({ q }: { q?: string }) {
  return (
    <TopBarFrame
      left={
        <>
          <StudioLogo />
          <p className="hidden font-sans text-[14px] text-muted sm:block">
            Posts &nbsp;/&nbsp; All posts
          </p>
        </>
      }
      right={
        <>
          <form action="/posts" role="search" className="hidden w-[280px] sm:block">
            <label className="flex items-center gap-2 rounded-input border border-border bg-bg px-[14px] py-[9px] focus-within:border-accent">
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                stroke="#5B6472"
                strokeWidth="1.6"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" />
              </svg>
              <span className="sr-only">Search posts</span>
              <input
                name="q"
                defaultValue={q}
                placeholder="Search posts…"
                maxLength={100}
                className="w-full min-w-0 bg-transparent font-sans text-[14px] text-text outline-none placeholder:text-muted"
              />
            </label>
          </form>
          <Avatar />
        </>
      }
    />
  );
}
