import type { SVGProps } from 'react';

const base: SVGProps<SVGSVGElement> = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const QuoteIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M3 11V8.2C3 6 4.2 4.6 6 4.2M9 11V8.2c0-2.2 1.2-3.6 3-4" />
    <path d="M3 11h3V8H3zM9 11h3V8H9z" fill="currentColor" stroke="none" />
  </svg>
);

export const LinkIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M6.7 9.3a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.8.8" />
    <path d="M9.3 6.7a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.8-.8" />
  </svg>
);

export const ImageIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <rect x="2" y="2.5" width="12" height="11" rx="2" />
    <circle cx="5.7" cy="6" r="1.1" />
    <path d="M2.5 12l3.4-3.4 2.4 2.4 2-2 3.2 3" />
  </svg>
);

export const ListIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M6 4h8M6 8h8M6 12h8" />
    <circle cx="2.6" cy="4" r=".6" fill="currentColor" />
    <circle cx="2.6" cy="8" r=".6" fill="currentColor" />
    <circle cx="2.6" cy="12" r=".6" fill="currentColor" />
  </svg>
);

export const MinusIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M3.5 8h9" />
  </svg>
);

export const CloseIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

export const ChevronIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} width={10} height={10} {...p}>
    <path d="M3 6l5 5 5-5" />
  </svg>
);
