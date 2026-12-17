import type { ElementType, ReactNode } from 'react';
import { cn } from './cn';

type ContainerProps = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
};

/** max-width 1440, padding ngang 120px (desktop) / 24px (dưới lg). */
export function Container({ as: Tag = 'div', className, children }: ContainerProps) {
  return (
    <Tag className={cn('mx-auto w-full max-w-page px-6 lg:px-[120px]', className)}>{children}</Tag>
  );
}
