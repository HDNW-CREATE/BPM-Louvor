import * as React from 'react';
import { cn } from '@/lib/utils';

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

/** Pílula de filtro (chip). O ativo fica preenchido em caramelo. */
export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  ({ active, className, type, ...props }, ref) => (
    <button
      ref={ref}
      type={type ?? 'button'}
      aria-pressed={active}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
        active
          ? 'border-accent bg-accent text-accent-foreground shadow-glow-sm'
          : 'border-line bg-surface-2/70 text-ink-muted hover:bg-surface-2 hover:text-ink',
        className,
      )}
      {...props}
    />
  ),
);
Chip.displayName = 'Chip';
