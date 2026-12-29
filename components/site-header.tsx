'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Route } from 'next';
import { ChevronDown, Github, Menu, X } from 'lucide-react';
import AgentOSWordmark from './branding/AgentOSWordmark';
import { ModeToggle } from './mode-toggle';
import { ThemeSelector } from './theme-selector';
import { LanguageSwitcher } from './language-switcher';
import { DocSearch } from './docs/DocSearch';
import { PAGE_CONTAINER_CLASS } from './layout/PageShell';
import { keepRendered, tabWrapTarget } from '@/lib/ui/focus-trap';

interface NavItem {
  id:
    | 'features'
    | 'gmis'
    | 'guardrails'
    | 'evals'
    | 'paracosm'
    | 'docs'
    | 'blog'
    | 'faq'
    | 'contact'
    | 'about';
  href: string;
  label: string;
  matchPath?: string;
  external?: boolean;
}

function normalizeRoutePath(pathname: string | null, locale: string): string {
  if (!pathname) return '/';
  let clean = pathname.replace(/\/+$/, '') || '/';
  const localePrefix = `/${locale}`;
  if (clean === localePrefix) return '/';
  if (clean.startsWith(`${localePrefix}/`)) {
    clean = clean.slice(localePrefix.length) || '/';
  }
  return clean;
}

/**
 * Single-row SiteHeader (`DECISIONS.md` Section 4.1).
 * Solid ground (`#060812` / `#FAF8F5`) with 1px bottom hairline,
 * 15px navigation type, shared 1240px container edges, and progressive disclosure across
 * >=1120px, 860-1119px, 600-859px, and <600px.
 */
export function SiteHeader() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const homeHref = locale === 'en' ? '/' : `/${locale}/`;
  const activeRoute = useMemo(() => normalizeRoutePath(pathname, locale), [pathname, locale]);

  const allItems = useMemo<Record<NavItem['id'], NavItem>>(
    () => ({
      features: {
        id: 'features',
        href: `${prefix}/features/`,
        label: t('features'),
        matchPath: '/features',
      },
      gmis: {
        id: 'gmis',
        href: `${prefix}/gmi/`,
        label: t('gmis'),
        matchPath: '/gmi',
      },
      guardrails: {
        id: 'guardrails',
        href: `${prefix}/anti-gaslighting/`,
        label: t('guardrails'),
        matchPath: '/anti-gaslighting',
      },
      evals: {
        id: 'evals',
        href: `${prefix}/evals/`,
        label: t('evals'),
        matchPath: '/evals',
      },
      paracosm: {
        id: 'paracosm',
        href: 'https://paracosm.agentos.sh',
        label: 'Paracosm',
        external: true,
      },
      docs: {
        id: 'docs',
        href: 'https://docs.agentos.sh/',
        label: 'Docs',
        external: true,
      },
      blog: {
        id: 'blog',
        href: `${prefix}/blog/`,
        label: 'Blog',
        matchPath: '/blog',
      },
      faq: {
        id: 'faq',
        href: `${prefix}/faq/`,
        label: t('faq'),
        matchPath: '/faq',
      },
      contact: {
        id: 'contact',
        href: `${prefix}/contact/`,
        label: t('contact'),
        matchPath: '/contact',
      },
      about: {
        id: 'about',
        href: `${prefix}/about/`,
        label: t('about'),
        matchPath: '/about',
      },
    }),
    [prefix, t],
  );

  const fullNavOrder: NavItem[] = useMemo(
    () => [
      allItems.features,
      allItems.gmis,
      allItems.guardrails,
      allItems.evals,
      allItems.paracosm,
      allItems.docs,
      allItems.blog,
      allItems.faq,
      allItems.contact,
    ],
    [allItems],
  );

  const midNavOrder: NavItem[] = useMemo(
    () => [
      allItems.features,
      allItems.gmis,
      allItems.guardrails,
      allItems.evals,
      allItems.paracosm,
      allItems.docs,
    ],
    [allItems],
  );

  const midMoreOrder: NavItem[] = useMemo(
    () => [allItems.blog, allItems.faq, allItems.contact, allItems.about],
    [allItems],
  );

  const compactNavOrder: NavItem[] = useMemo(
    () => [allItems.features, allItems.guardrails, allItems.evals, allItems.docs],
    [allItems],
  );

  const compactMoreOrder: NavItem[] = useMemo(
    () => [
      allItems.gmis,
      allItems.paracosm,
      allItems.blog,
      allItems.faq,
      allItems.contact,
      allItems.about,
    ],
    [allItems],
  );

  const mobileMenuOrder: NavItem[] = useMemo(
    () => [...fullNavOrder, allItems.about],
    [fullNavOrder, allItems.about],
  );

  const isItemActive = useCallback(
    (item: NavItem): boolean => {
      if (!item.matchPath) return false;
      if (item.matchPath === '/blog') {
        return activeRoute === '/blog' || activeRoute.startsWith('/blog/');
      }
      return activeRoute === item.matchPath;
    },
    [activeRoute],
  );

  const closeAll = useCallback(() => {
    setMenuOpen(false);
    setMoreOpen(false);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.body.classList.add('overflow-hidden');
    } else {
      document.body.classList.remove('overflow-hidden');
    }
    try {
      window.dispatchEvent(new CustomEvent('agentos:menu', { detail: { open: menuOpen } }));
    } catch {
      /* ignore */
    }
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const tabletUp = window.matchMedia('(min-width: 600px)');
    const onViewportChange = () => {
      if (tabletUp.matches) setMenuOpen(false);
    };
    tabletUp.addEventListener('change', onViewportChange);
    return () => tabletUp.removeEventListener('change', onViewportChange);
  }, [menuOpen]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const container = menuRef.current;
    const getFocusable = (): HTMLElement[] =>
      container
        ? keepRendered(container.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
        : [];
    getFocusable()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const target = tabWrapTarget(getFocusable(), document.activeElement, event.shiftKey);
      if (target) {
        event.preventDefault();
        target.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const renderInlineLink = (item: NavItem) => {
    const active = isItemActive(item);
    const linkClass = `relative inline-flex h-14 items-center whitespace-nowrap px-2 text-[15px] font-medium transition-colors duration-[120ms] ${
      active
        ? 'text-[var(--color-text-primary)] font-semibold'
        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
    }`;
    const indicator = active ? (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] bg-[var(--color-accent-primary)]"
      />
    ) : null;

    if (item.external || locale === 'en') {
      return (
        <a
          key={item.id}
          href={item.href}
          aria-current={!item.external && active ? 'page' : undefined}
          onClick={closeAll}
          className={linkClass}
        >
          <span>{item.label}</span>
          {!item.external ? indicator : null}
        </a>
      );
    }

    return (
      <Link
        key={item.id}
        href={item.href as Route}
        aria-current={active ? 'page' : undefined}
        onClick={closeAll}
        className={linkClass}
      >
        <span>{item.label}</span>
        {indicator}
      </Link>
    );
  };

  const renderDropdownItem = (item: NavItem) => {
    const active = isItemActive(item);
    const cls = `flex w-full items-center justify-between rounded-[4px] px-3 py-2 text-[15px] transition-colors duration-[120ms] ${
      active
        ? 'bg-[var(--color-background-tertiary)] font-semibold text-[var(--color-text-primary)]'
        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-background-tertiary)] hover:text-[var(--color-text-primary)]'
    }`;

    if (item.external || locale === 'en') {
      return (
        <a
          key={item.id}
          href={item.href}
          aria-current={!item.external && active ? 'page' : undefined}
          onClick={closeAll}
          className={cls}
        >
          <span>{item.label}</span>
        </a>
      );
    }

    return (
      <Link
        key={item.id}
        href={item.href as Route}
        aria-current={active ? 'page' : undefined}
        onClick={closeAll}
        className={cls}
      >
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <header className="fixed top-0 z-50 w-full border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)]">
      <div className={`${PAGE_CONTAINER_CLASS} flex h-[52px] min-[600px]:h-14 items-center justify-between gap-2`}>
        {/* Wordmark */}
        {locale === 'en' ? (
          <a
            href={homeHref}
            aria-label="AgentOS home"
            onClick={closeAll}
            className="inline-flex shrink-0 items-center leading-none transition-opacity duration-[120ms] hover:opacity-90"
          >
            <AgentOSWordmark className="h-7 sm:h-8 w-auto" size="md" />
            <span className="sr-only">AgentOS</span>
          </a>
        ) : (
          <Link
            href={homeHref as Route}
            aria-label="AgentOS home"
            onClick={closeAll}
            className="inline-flex shrink-0 items-center leading-none transition-opacity duration-[120ms] hover:opacity-90"
          >
            <AgentOSWordmark className="h-7 sm:h-8 w-auto" size="md" />
            <span className="sr-only">AgentOS</span>
          </Link>
        )}

        {/* Tier 1 (>=1120px): All 9 primary links in one row */}
        <nav
          className="hidden min-[1120px]:flex flex-nowrap items-center gap-0.5"
          aria-label="Main navigation"
        >
          {fullNavOrder.map(renderInlineLink)}
        </nav>

        {/* Tier 2 (860px–1119px): 6 primary links + More */}
        <nav
          className="hidden min-[860px]:max-[1119px]:flex flex-nowrap items-center gap-0.5"
          aria-label="Main navigation"
        >
          {midNavOrder.map(renderInlineLink)}
        </nav>

        {/* Tier 3 (600px–859px): 4 primary links + More */}
        <nav
          className="hidden min-[600px]:max-[859px]:flex flex-nowrap items-center gap-0.5"
          aria-label="Main navigation"
        >
          {compactNavOrder.map(renderInlineLink)}
        </nav>

        {/* Right tools & overflow menus (single row at every width) */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Overflow More dropdown for 600px–1119px */}
          <div ref={moreRef} className="relative hidden min-[600px]:max-[1119px]:block">
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className="inline-flex h-8 items-center gap-1 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-2.5 text-[15px] font-medium text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
            >
              <span>{t('more')}</span>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>

            {moreOpen && (
              <div
                role="menu"
                aria-label="More pages"
                className="absolute right-0 top-full z-50 mt-2 w-52 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-1.5 shadow-lg"
              >
                <div className="hidden min-[860px]:block">
                  {midMoreOrder.map(renderDropdownItem)}
                </div>
                <div className="block min-[860px]:hidden">
                  {compactMoreOrder.map(renderDropdownItem)}
                </div>
                <a
                  href="https://github.com/framerslab/agentos"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeAll}
                  className="mt-1 flex w-full items-center gap-2 rounded-[4px] border-t border-[var(--color-border-primary)] px-3 pt-2.5 pb-2 text-[15px] text-[var(--color-text-secondary)] transition-colors duration-[120ms] hover:bg-[var(--color-background-tertiary)] hover:text-[var(--color-text-primary)]"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>{t('github')}</span>
                </a>
              </div>
            )}
          </div>

          {/* Search (>=600px) */}
          <DocSearch
            triggerClassName="hidden min-[600px]:inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-transparent text-[var(--color-text-secondary)] hover:border-[var(--ao-edge)] hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
            triggerLabel=""
          />

          {/* GitHub (>=1120px) */}
          <a
            href="https://github.com/framerslab/agentos"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open AgentOS on GitHub"
            title="Open AgentOS on GitHub"
            className="hidden min-[1120px]:inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-2.5 text-[15px] font-medium text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
          >
            <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden min-[1260px]:inline">{t('github')}</span>
          </a>

          {/* Desktop/Tablet Theme & Language controls (>=600px) */}
          <div className="hidden min-[600px]:flex items-center gap-1.5">
            <ThemeSelector />
            <ModeToggle />
            <LanguageSwitcher />
          </div>

          {/* Phone (<600px): Docs, Light/Dark switch, and Menu button (`DECISIONS.md` 4.1) */}
          <div className="flex min-[600px]:hidden items-center gap-1.5">
            <a
              href="https://docs.agentos.sh/"
              className="inline-flex h-8 items-center px-2 text-[15px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Docs
            </a>
            <ModeToggle />
            <button
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-2.5 text-[15px] font-medium text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
            >
              {menuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
              <span>{t('menu')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Phone (<600px) full navigation panel */}
      <div
        ref={menuRef}
        id="mobile-menu"
        className="min-[600px]:hidden flex-col border-t border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] max-h-[calc(100dvh-52px)] overflow-y-auto overscroll-contain"
        style={{ display: menuOpen ? 'flex' : 'none' }}
      >
        <nav className="flex flex-col divide-y divide-[var(--color-border-primary)] px-5" aria-label="Mobile navigation">
          {mobileMenuOrder.map((item) => {
            const active = isItemActive(item);
            const cls = `flex min-h-[44px] items-center justify-between py-2.5 text-[16px] ${
              active
                ? 'font-semibold text-[var(--color-accent-primary)]'
                : 'font-medium text-[var(--color-text-primary)]'
            }`;
            if (item.external || locale === 'en') {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={!item.external && active ? 'page' : undefined}
                  onClick={closeAll}
                  className={cls}
                >
                  <span>{item.label}</span>
                </a>
              );
            }
            return (
              <Link
                key={item.id}
                href={item.href as Route}
                aria-current={active ? 'page' : undefined}
                onClick={closeAll}
                className={cls}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}
          <a
            href="https://github.com/framerslab/agentos"
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeAll}
            className="flex min-h-[44px] items-center gap-2 py-2.5 text-[16px] font-medium text-[var(--color-text-primary)]"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
            <span>{t('github')}</span>
          </a>
        </nav>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-5 py-3">
          <div className="flex items-center gap-2">
            <DocSearch
              triggerClassName="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-3 text-[15px] font-medium text-[var(--color-text-primary)]"
              triggerLabel="Search"
            />
            <ThemeSelector />
          </div>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
