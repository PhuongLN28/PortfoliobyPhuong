import type { ReactNode } from 'react';
import { cn } from './cn';

type ChipProps = {
  children: ReactNode;
  /** Biến thể đang chọn: nền accent, chữ trắng (chip "All" ở Blog list). */
  active?: boolean;
  className?: string;
};

export function Chip({ children, active = false, className }: ChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-chip border px-[14px] py-[7px] font-mono text-mono-sm',
        active ? 'border-accent bg-accent text-white' : 'border-border bg-surface2 text-text',
        className,
      )}
    >
      {children}
    </span>
  );
}
