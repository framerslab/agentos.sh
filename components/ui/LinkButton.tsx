import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

/**
 * LinkButton - Button-styled Link component
 * Uses same visual treatment as Button but navigates instead of submitting
 */

type LinkButtonVariant = 'primary' | 'secondary' | 'ghost';
type LinkButtonSize = 'sm' | 'md' | 'lg';

interface LinkButtonProps extends React.ComponentProps<typeof Link> {
  variant?: LinkButtonVariant;
  size?: LinkButtonSize;
  children: React.ReactNode;
}

const variantStyles: Record<LinkButtonVariant, string> = {
  primary: `
    bg-[var(--ao-cta-bg)]
    text-[var(--ao-cta-ink)]
    border border-[var(--ao-cta-border)]
    [box-shadow:var(--ao-cta-shadow)]
    hover:bg-[var(--ao-cta-bg-hover)]
    transition-colors duration-[120ms]
  `,

  secondary: `
    bg-[var(--color-background-secondary)]
    border border-[var(--ao-edge)]
    text-[var(--color-text-primary)]
    hover:border-[var(--color-accent-primary)]
    hover:bg-[var(--color-background-tertiary)]
    transition-colors duration-[120ms]
  `,

  ghost: `
    text-[var(--color-text-link)]
    hover:underline underline-offset-4
    transition-colors duration-[120ms]
  `
};

const sizeStyles: Record<LinkButtonSize, string> = {
  sm: 'px-3 py-1.5 text-[15px] font-semibold',
  md: 'px-4 py-2.5 text-[15px] font-semibold',
  lg: 'px-5 py-3 text-[16px] font-semibold'
};

export const LinkButton = React.forwardRef<HTMLAnchorElement, LinkButtonProps>(
  ({ variant = 'primary', size = 'md', className, children, ...props }, ref) => {
    return (
      <Link
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2',
          'rounded-[6px]',
          'font-sans',
          'focus-visible:outline-none',
          'focus-visible:ring-2',
          'focus-visible:ring-[var(--color-accent-primary)]',
          'focus-visible:ring-offset-2',
          'no-underline',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {children}
      </Link>
    );
  }
);

LinkButton.displayName = 'LinkButton';

