import type { ElementType, ReactNode } from 'react';

/**
 * Canonical 1240px plumb-line horizontal container utility shared across
 * `SiteHeader`, all 19 rendered visual routes under `app/[locale]/`, and the global footer.
 */
export const PAGE_CONTAINER_CLASS = 'mx-auto w-full max-w-[1240px] px-5 sm:px-8';

/** Fixed-header top clearance matching `52px` (`<600px`) and `56px` (`>=600px`) header heights. */
export const PAGE_TOP_CLEARANCE_CLASS = 'pt-[52px] min-[600px]:pt-14';

/** Standard vertical padding rhythm for top-of-page hero bands. */
export const PAGE_HERO_PADDING_CLASS = 'pt-8 pb-10 sm:pt-10 sm:pb-12';

/** Canonical left-aligned primary `<h1>` display scale (`32px` -> `40px` -> `44px`). */
export const PAGE_H1_CLASS =
  'm-0 text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]';

/** Canonical `18px` hero lead paragraph scale and measure tone. */
export const PAGE_LEAD_CLASS =
  'm-0 mt-3.5 text-[18px] leading-[1.58] text-[var(--color-text-secondary)]';

/** Props for the `<PageContainer>` plumb-line wrapper primitive. */
export interface PageContainerProps {
  /** Polymorphic HTML element tag (defaults to `'div'`). */
  as?: ElementType;
  /** Additional Tailwind classes merged after `PAGE_CONTAINER_CLASS`. */
  className?: string;
  /** Inner content aligned to the 1240px plumb line. */
  children: ReactNode;
}

/**
 * Polymorphic 1240px horizontal container enforcing `0px` left/right bounding-box delta
 * with `SiteHeader` and the global footer.
 */
export function PageContainer({
  as: Component = 'div',
  className = '',
  children,
}: PageContainerProps) {
  const merged = className ? `${PAGE_CONTAINER_CLASS} ${className}` : PAGE_CONTAINER_CLASS;
  return <Component className={merged}>{children}</Component>;
}

/** Props for the `<PageHeroHeader>` top-of-route hero section primitive. */
export interface PageHeroHeaderProps {
  /** Primary left-aligned `<h1>` heading content. */
  title: ReactNode;
  /** Optional `18px` introductory lead paragraph below the `<h1>`. */
  lead?: ReactNode;
  /** Optional CTA row rendered beneath the lead paragraph. */
  actions?: ReactNode;
  /** Optional proof/meta line rendered beneath the CTA row. */
  meta?: ReactNode;
  /** Optional right-hand interactive visual or scoreboard column for 2-column split heroes. */
  rightColumn?: ReactNode;
  /** Custom desktop split track ratios when `rightColumn` is supplied. */
  splitGridClassName?: string;
  /** Enables the subtle technical blueprint grid backdrop (`ao-hero-blueprint`). */
  blueprint?: boolean;
  /** Renders a `1px` bottom border separating the hero from body sections (defaults to `true`). */
  bordered?: boolean;
  /** Additional classes appended to the outer `<section>`. */
  className?: string;
  /** Maximum character measure for single-column `<h1>` titles. */
  titleMaxWidthClassName?: string;
  /** Maximum character measure for single-column lead paragraphs. */
  leadMaxWidthClassName?: string;
}

/**
 * Cohesive single-column or two-column split hero header aligned to `PAGE_CONTAINER_CLASS`.
 */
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
