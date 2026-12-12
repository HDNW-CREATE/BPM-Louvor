import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[background-color,color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-accent text-accent-foreground shadow-glow-sm hover:bg-accent-bright hover:shadow-glow active:bg-accent-deep',
        secondary: 'bg-surface-2 text-ink hover:bg-line/80 border border-line',
        outline: 'border border-line bg-transparent text-ink hover:bg-surface',
        ghost: 'bg-transparent text-ink hover:bg-surface',
        destructive: 'bg-danger text-bg hover:brightness-110',
        link: 'h-auto rounded-none bg-transparent p-0 text-accent underline-offset-4 hover:underline hover:text-accent-bright',
      },
      size: {
        default: 'h-12 px-6 text-[15px]',
        sm: 'h-11 px-4 text-sm',
        lg: 'h-14 px-8 text-base',
        icon: 'h-11 w-11',
        'icon-lg': 'h-14 w-14',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...(asChild ? {} : { type: type ?? 'button' })}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
