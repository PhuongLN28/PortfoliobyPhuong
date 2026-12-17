import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cn } from './cn';

type Tone = 'surface' | 'bg';

const boxBase =
  'w-full rounded-input border bg-surface font-sans text-text placeholder:text-muted focus-within:border-accent focus-within:border-[1.5px] focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.12)]';
const toneClass: Record<Tone, string> = { surface: 'bg-surface', bg: 'bg-bg' };

function Label({
  htmlFor,
  children,
  right,
}: {
  htmlFor?: string;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <label
        htmlFor={htmlFor}
        className="font-sans text-[13px] font-medium leading-[16px] text-text"
      >
        {children}
      </label>
      {right}
    </div>
  );
}

type FieldProps = {
  label?: string;
  labelRight?: ReactNode;
  hint?: string;
  error?: string;
  tone?: Tone;
};

export function Input({
  label,
  labelRight,
  hint,
  error,
  tone = 'surface',
  rightSlot,
  className,
  id,
  ...rest
}: FieldProps & { rightSlot?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const inputId = id ?? rest.name;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <Label htmlFor={inputId} right={labelRight}>
          {label}
        </Label>
      )}
      <div
        className={cn(
          boxBase,
          toneClass[tone],
          'flex items-center gap-2 px-[14px]',
          error ? 'border-danger' : 'border-border',
        )}
      >
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          className="w-full min-w-0 bg-transparent py-[13px] text-[15px] outline-none"
          {...rest}
        />
        {rightSlot}
      </div>
      {error ? (
        <p role="alert" className="text-[12px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Textarea({
  label,
  hint,
  error,
  tone = 'bg',
  className,
  id,
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const areaId = id ?? rest.name;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && <Label htmlFor={areaId}>{label}</Label>}
      <div
        className={cn(boxBase, toneClass[tone], 'px-3', error ? 'border-danger' : 'border-border')}
      >
        <textarea
          id={areaId}
          aria-invalid={error ? true : undefined}
          className="block w-full resize-none bg-transparent py-[11px] text-[14px] leading-[150%] outline-none"
          {...rest}
        />
      </div>
      {error ? (
        <p role="alert" className="text-[12px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  tone = 'bg',
  className,
  id,
  children,
  ...rest
}: Pick<FieldProps, 'label' | 'tone'> & SelectHTMLAttributes<HTMLSelectElement>) {
  const selectId = id ?? rest.name;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && <Label htmlFor={selectId}>{label}</Label>}
      <div className={cn(boxBase, toneClass[tone], 'relative border-border')}>
        <select
          id={selectId}
          className="w-full appearance-none bg-transparent py-[11px] pl-3 pr-8 text-[14px] outline-none"
          {...rest}
        >
          {children}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-muted"
        >
          ▾
        </span>
      </div>
    </div>
  );
}
