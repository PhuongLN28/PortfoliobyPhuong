import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

type Variant = 'primary' | 'outline' | 'secondary';
type Size = 'sm' | 'md' | 'form';
type Shape = 'pill' | 'rounded';

type BaseProps = {
  variant?: Variant;
  size?: Size;
  shape?: Shape;
  children: ReactNode;
  className?: string;
};

type AnchorProps = BaseProps & { href: string } & Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    'className' | 'children'
  >;
type NativeProps = BaseProps & { href?: undefined } & Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'className' | 'children'
  >;

const variants: Record<Variant, string> = {
  primary: 'border border-accent bg-accent text-white hover:bg-accent-hover',
  outline: 'border border-accent bg-transparent text-accent hover:bg-accent/10',
  secondary: 'border border-border bg-surface text-text hover:border-text/30',
};

const sizes: Record<Size, string> = {
  sm: 'px-5 py-[11px] text-[14px] leading-[1.2]',
  md: 'px-7 py-4 text-[16px] leading-[1.2]',
  form: 'px-[18px] py-[14px] text-[14px] leading-[1.2]',
};

export function Button(props: AnchorProps | NativeProps) {
  const { variant = 'primary', size = 'md', shape = 'pill', className, children } = props;
  const classes = cn(
    'inline-flex items-center justify-center whitespace-nowrap font-sans font-semibold transition-colors',
    shape === 'pill' ? 'rounded-chip' : 'rounded-btn',
    variants[variant],
    sizes[size],
    className,
  );

  if ('href' in props && props.href !== undefined) {
    const { variant: _v, size: _s, shape: _sh, className: _c, children: _ch, ...rest } = props;
    return (
      <a className={classes} {...rest}>
        {children}
      </a>
    );
  }
  const {
    variant: _v,
    size: _s,
    shape: _sh,
    className: _c,
    children: _ch,
    href: _h,
    ...rest
  } = props as NativeProps;
  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
