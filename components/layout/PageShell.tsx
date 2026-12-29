import type { ElementType, ReactNode } from 'react';

/**
 * Canonical 1240px plumb-line container and hero header primitives shared across
 * SiteHeader, all 19 rendered routes under `app/[locale]/`, and the global footer.
 */
export const PAGE_CONTAINER_CLASS = 'mx-auto w-full max-w-[1240px] px-5 sm:px-8';
export const PAGE_TOP_CLEARANCE_CLASS = 'pt-[52px] min-[600px]:pt-14';
export const PAGE_HERO_PADDING_CLASS = 'pt-8 pb-10 sm:pt-10 sm:pb-12';
export const PAGE_H1_CLASS =
  'm-0 text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]';
export const PAGE_LEAD_CLASS =
  'm-0 mt-3.5 text-[18px] leading-[1.58] text-[var(--color-text-secondary)]';

export interface PageContainerProps {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

export function PageContainer({
  as: Component = 'div',
  className = '',
  children,
}: PageContainerProps) {
  const merged = className ? `${PAGE_CONTAINER_CLASS} ${className}` : PAGE_CONTAINER_CLASS;
  return <Component className={merged}>{children}</Component>;
}

export interface PageHeroHeaderProps {
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  rightColumn?: ReactNode;
  splitGridClassName?: string;
  blueprint?: boolean;
  bordered?: boolean;
  className?: string;
  titleMaxWidthClassName?: string;
  leadMaxWidthClassName?: string;
}

export function PageHeroHeader({
  title,
  lead,
  actions,
  meta,
  rightColumn,
  splitGridClassName = 'grid-cols-1 gap-8 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:items-start',
  blueprint = false,
  bordered = true,
  className = '',
  titleMaxWidthClassName = 'max-w-[30ch]',
  leadMaxWidthClassName = 'max-w-[66ch]',
}: PageHeroHeaderProps) {
  const sectionClasses = [
    blueprint ? 'ao-hero-blueprint' : '',
    bordered ? 'border-b border-[var(--color-border-primary)]' : '',
    'bg-[var(--color-background-primary)]',
    PAGE_HERO_PADDING_CLASS,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const leftContent = (
    <div className="min-w-0">
      <h1
        className={`${PAGE_H1_CLASS} ${rightColumn ? '' : titleMaxWidthClassName}`.trim()}
      >
        {title}
      </h1>
      {lead && (
        <p
          className={`${PAGE_LEAD_CLASS} ${rightColumn ? '' : leadMaxWidthClassName}`.trim()}
        >
          {lead}
        </p>
      )}
      {actions && <div className="mt-5 flex flex-wrap items-center gap-3">{actions}</div>}
      {meta && <div className="mt-4">{meta}</div>}
    </div>
  );

  return (
    <section className={sectionClasses}>
      <div className={PAGE_CONTAINER_CLASS}>
        {rightColumn ? (
          <div className={`grid ${splitGridClassName}`}>
            {leftContent}
            <div className="min-w-0">{rightColumn}</div>
          </div>
        ) : (
          leftContent
        )}
      </div>
    </section>
  );
}
