import type { InputHTMLAttributes } from 'react';
import { cn } from './cn';

export function Checkbox({
  label,
  className,
  ...rest
}: { label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-[10px]', className)}>
      <span className="relative inline-flex size-[18px]">
        <input
          type="checkbox"
          className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
          {...rest}
        />
        <span className="inline-flex size-full items-center justify-center rounded-[5px] border border-border bg-surface text-[11px] font-semibold leading-none text-transparent peer-checked:border-accent peer-checked:bg-accent peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
          ✓
        </span>
      </span>
      <span className="font-sans text-[14px] text-text">{label}</span>
    </label>
  );
}
