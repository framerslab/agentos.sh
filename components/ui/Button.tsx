import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Enterprise-grade Button Component
 * 
 * Variants:
 * - primary: Gradient background, high contrast
 * - secondary: Glass morphism with border
 * - ghost: Transparent with hover underline
 * 
 * All variants respect light/dark mode and include proper focus states
 */

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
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

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-[15px] font-semibold',
  md: 'px-4 py-2.5 text-[15px] font-semibold',
  lg: 'px-5 py-3 text-[16px] font-semibold'
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          'inline-flex items-center justify-center gap-2',
          'rounded-[6px]',
          'font-sans',
          'focus-visible:outline-none',
          'focus-visible:ring-2',
          'focus-visible:ring-[var(--color-accent-primary)]',
          'focus-visible:ring-offset-2',
          'disabled:opacity-50',
          'disabled:cursor-not-allowed',
          'disabled:pointer-events-none',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

