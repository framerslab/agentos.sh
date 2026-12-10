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
    relative overflow-hidden
    bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)]
    text-white
    border border-white/15
    shadow-[0_4px_18px_rgba(109,40,217,0.32),inset_0_1px_0_rgba(255,255,255,0.22)]
    hover:shadow-[0_8px_26px_rgba(109,40,217,0.46),inset_0_1px_0_rgba(255,255,255,0.3)]
    hover:brightness-110
    active:scale-[0.98]
    transition-all duration-200
  `,

  secondary: `
    relative
    bg-white/80 dark:bg-white/[0.04]
    backdrop-blur-md
    border border-slate-300/80 dark:border-white/[0.14]
    text-[var(--color-text-primary)]
    shadow-sm
    hover:bg-white dark:hover:bg-white/[0.08]
    hover:border-[var(--color-accent-primary)]/60
    active:scale-[0.98]
    transition-all duration-200
  `,

  ghost: `
    relative
    text-[var(--color-text-link)]
    hover:text-[var(--color-accent-secondary)]
    hover:underline underline-offset-4
    transition-all duration-200
  `
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm font-medium',
  md: 'px-5 py-2.5 text-base font-semibold',
  lg: 'px-6 py-3 text-lg font-semibold'
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          // Base styles
          'inline-flex items-center justify-center gap-2',
          'rounded-lg',
          'font-[family-name:var(--font-grotesk)]',
          'transition-all',
          'focus-visible:outline-none',
          'focus-visible:ring-2',
          'focus-visible:ring-[var(--color-accent-primary)]',
          'focus-visible:ring-offset-2',
          'disabled:opacity-50',
          'disabled:cursor-not-allowed',
          'disabled:pointer-events-none',
          
          // Variant styles
          variantStyles[variant],
          
          // Size styles
          sizeStyles[size],
          
          // Custom classes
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

