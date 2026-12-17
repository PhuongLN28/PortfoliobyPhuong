'use client';

import { useEffect, useState } from 'react';
import { Button } from './Button';
import { cn } from './cn';

export type NavLink = { label: string; href: string };

type NavProps = {
  logo: { name: string; suffix: string };
  links: readonly NavLink[];
  cta: { label: string; href: string };
  /** Link của logo (mặc định về đầu trang hiện tại). */
  logoHref?: string;
  /** Link đang ở trang tương ứng (vd. "/blog"): tô màu accent + đậm hơn, như "Blogs" trong thiết kế. */
  activeHref?: string;
};

/** Nav sticky. Link anchor (#id) được tô màu theo section đang xem; "Blogs" đi tới trang riêng. */
export function Nav({ logo, links, cta, logoHref = '#', activeHref }: NavProps) {
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const ids = links.filter((l) => l.href.startsWith('#')).map((l) => l.href.slice(1));
    const targets = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (targets.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    targets.forEach((t) => observer.observe(t));
    // Về đầu trang (Hero) thì không section nào được tô.
    const onScroll = () => {
      if (window.scrollY < 200) setActive(null);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [links]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-[72px] w-full max-w-page items-center justify-between px-6 md:h-[97px] lg:px-[120px]">
        <a
          href={logoHref}
          className="font-mono text-[20px] font-medium text-text"
          aria-label="phuong.ai — back to top"
        >
          {logo.name}
          <span className="text-accent">{logo.suffix}</span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex lg:gap-10">
          {links.map((l) => {
            const isPage = activeHref !== undefined && l.href === activeHref;
            const isActive = isPage || (l.href.startsWith('#') && active === l.href.slice(1));
            return (
              <a
                key={l.href}
                href={l.href}
                aria-current={isPage ? 'page' : isActive ? 'true' : undefined}
                className={cn(
                  'font-sans text-body-sm transition-colors hover:text-text',
                  isPage ? 'font-semibold' : 'font-medium',
                  isActive ? 'text-accent' : 'text-muted',
                )}
              >
                {l.label}
              </a>
            );
          })}
        </nav>

        <Button
          href={cta.href}
          variant="outline"
          size="sm"
          className="hidden md:inline-flex"
          download
        >
          {cta.label}
        </Button>

        <button
          type="button"
          className="-mr-2 inline-flex size-10 items-center justify-center rounded-btn text-text md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 22 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {open ? <path d="M4 4l14 14M18 4L4 18" /> : <path d="M3 6h16M3 11h16M3 16h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="border-t border-border bg-bg px-6 py-4 md:hidden"
        >
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block py-3 font-sans text-body font-medium text-text"
                >
                  {l.label}
                </a>
              </li>
            ))}
            <li className="pt-3">
              <Button href={cta.href} variant="outline" size="sm" download>
                {cta.label}
              </Button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
