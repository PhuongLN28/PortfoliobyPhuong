'use client';

import { cn } from './cn';

type ToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
};

/** Công tắc (role=switch). Chữ "Public / Anyone can read after publishing" ở Post settings. */
export function Toggle({ checked, onChange, label, hint, disabled }: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-[2px]">
        <span className="font-sans text-[14px] font-semibold leading-[17px] text-text">
          {label}
        </span>
        {hint && <span className="font-sans text-[12px] leading-[15px] text-muted">{hint}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'inline-flex h-6 w-11 shrink-0 items-center rounded-chip p-[3px] transition-colors disabled:opacity-50',
          checked ? 'justify-end bg-accent' : 'justify-start bg-border',
        )}
      >
        <span className="size-[18px] rounded-full bg-white shadow-sm" />
      </button>
    </div>
  );
}
