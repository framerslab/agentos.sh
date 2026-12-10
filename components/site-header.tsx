'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import type { Route } from 'next';
import { Menu, X, Github } from 'lucide-react';
import AgentOSWordmark from './branding/AgentOSWordmark';
import { ModeToggle } from './mode-toggle';
import { ThemeSelector } from './theme-selector';
import { LanguageSwitcher } from './language-switcher';
import { DocSearch } from './docs/DocSearch';
import { keepRendered, tabWrapTarget } from '@/lib/ui/focus-trap';

/**
 * Enhanced SiteHeader with modern design and marketplace link
 */
export function SiteHeader() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const localePrefix = `/${locale}`;
  const NAV_LINKS = useMemo(() => [
    { href: `${localePrefix}/features`, label: t('features') },
    { href: 'https://docs.agentos.sh/architecture/gmi', label: t('gmis') },
    { href: `${localePrefix}/about`, label: t('about') },
    { href: 'https://paracosm.agentos.sh', label: 'Paracosm' },
    { href: 'https://docs.agentos.sh/', label: 'Docs' },
    { href: `${localePrefix}/blog`, label: 'Blog' },
    { href: `${localePrefix}/faq`, label: t('faq') },
    { href: `${localePrefix}/contact`, label: 'Contact' },
  ], [t, localePrefix]);

  const localizeHref = useCallback((href: string) => {
    if (!href || href === '/') {
      return `/${locale}`;
    }
    if (href.startsWith('http') || href.startsWith('mailto:')) {
      return href;
    }
    if (href.startsWith('#')) {
      return `/${locale}${href}`;
    }
    const path = href.startsWith('/') ? href : `/${href}`;
    if (path === `/${locale}` || path.startsWith(`/${locale}/`)) {
      return path;
    }
    return `/${locale}${path}`;
  }, [locale]);

  const homeHref = useMemo(() => `/${locale}`, [locale]);

  // Debug i18n logs (development only)
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    try {
      const localized = NAV_LINKS.map(l => ({ src: l.href, dst: localizeHref(l.href) }));
      // eslint-disable-next-line no-console
      console.info('[i18n:nav]', { locale, homeHref, links: localized });
    } catch {
      // ignore console errors
    }
  }, [locale, homeHref, localizeHref, NAV_LINKS]);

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
      try {
        window.dispatchEvent(new CustomEvent('agentos:menu', { detail: { open: false } }));
      } catch {
        /* ignore */
      }
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    // The menu is for widths below Tailwind's xl, where the inline links take
    // over. Close it when the window grows past that, so it does not stay open
    // beside them with the page scroll still locked.
    const desktop = window.matchMedia('(min-width: 1280px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const container = menuRef.current;
    // Only rendered elements can take focus. From Tailwind's sm up the theme
    // and language row is display: none, and a dropdown's items exist only
    // while it is open, so the list is read again on every Tab.
    const getFocusable = (): HTMLElement[] =>
      container ? keepRendered(container.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')) : [];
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

  const closeMenu = () => setMenuOpen(false);

  const handleHashClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const hashMatch = href.match(/#(.+)$/);
    if (hashMatch) {
      const targetId = hashMatch[1];
      closeMenu();

      // Check if the target element exists on the current page
      const element = document.getElementById(targetId);
      if (element) {
        // Same page: smooth scroll
        e.preventDefault();
        window.history.pushState(null, '', href);
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        // Different page (e.g. on /about but hash is on /): let browser navigate
        // The default <a> behavior will load the target page with the hash
      }
    }
  };

  return (
    <header
      className="fixed top-0 z-50 w-full animate-fade-in"
      style={{ willChange: 'transform' }}
    >
      {/* Holographic glass panel with subtle iridescent edge */}
      <div
        className="absolute inset-0 backdrop-blur-xl border-b border-transparent shadow-[0_10px_35px_rgba(4,6,15,0.45)]"
        style={{
          backgroundColor: 'var(--color-background-primary)',
          backgroundImage:
            'linear-gradient(135deg,' +
            ' color-mix(in oklab, var(--color-background-primary) 90%, transparent),' +
            ' color-mix(in oklab, var(--color-accent-primary) 16%, transparent) 55%,' +
            ' color-mix(in oklab, var(--color-accent-secondary) 12%, transparent))',
        }}
      />
      {/* Iridescent bottom hairline */}
      <div
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1px] opacity-70"
        style={{
          background:
            'linear-gradient(90deg,' +
            ' color-mix(in oklab, var(--color-accent-primary) 55%, transparent),' +
            ' color-mix(in oklab, var(--color-accent-secondary) 35%, transparent) 50%,' +
            ' color-mix(in oklab, var(--color-accent-primary) 55%, transparent))',
          boxShadow: '0 0 24px color-mix(in oklab, var(--color-accent-primary) 25%, transparent)',
        }}
      />
      
      <div className="relative z-10 w-full">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-2 sm:px-5 lg:px-6 py-3">
        <Link href={homeHref as Route} aria-label="AgentOS home" className="group flex items-center gap-2 transition-all hover:scale-[1.02] leading-none" onClick={closeMenu}>
          <div className="relative overflow-visible">
            <div className="absolute inset-0 bg-violet-500/20 blur-xl rounded-full animate-pulse-glow" />
            <AgentOSWordmark className="h-10 relative z-10 transform scale-[1.18]" size="md" />
            <span className="sr-only">AgentOS</span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-5 lg:gap-7 text-sm font-medium xl:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const localizedHref = localizeHref(link.href);
            const isExternal = localizedHref.startsWith('http');
            const hasHash = localizedHref.includes('#');
            if (isExternal || hasHash) {
              return (
                  <a
                    key={link.href}
                    href={localizedHref}
                    onClick={hasHash && !isExternal ? (e) => handleHashClick(e, localizedHref) : undefined}
                    className="nav-link group relative inline-block whitespace-nowrap py-2 px-1 text-[var(--color-text-primary)] font-semibold transition-all duration-300 ease-out hover:text-[var(--color-accent-primary)]"
                  >
                    <span className="relative z-10 transition-all duration-300 ease-out">
                      {link.label}
                    </span>
                    <span className="absolute bottom-0 left-0 h-[2px] w-0 bg-gradient-to-r from-[var(--color-accent-primary)] to-[var(--color-accent-secondary)] transition-all duration-500 ease-out group-hover:w-full" />
                  </a>
                );
              }
              return (
                <Link
                  key={link.href}
                  href={localizedHref as Route}
                  className="nav-link group relative inline-block whitespace-nowrap py-2 px-1 text-[var(--color-text-primary)] font-semibold transition-all duration-300 ease-out hover:text-[var(--color-accent-primary)]"
                >
                  <span className="relative z-10 transition-all duration-300 ease-out">
                    {link.label}
                  </span>
                  <span className="absolute bottom-0 left-0 h-[2px] w-0 bg-gradient-to-r from-[var(--color-accent-primary)] to-[var(--color-accent-secondary)] transition-all duration-500 ease-out group-hover:w-full" />
                </Link>
              );
            })}
          </nav>

        {/* Right side actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Search icon — opens DocSearch modal */}
          <DocSearch
            triggerClassName="hidden sm:inline-flex items-center justify-center p-2 rounded-xl text-[var(--color-text-primary)] hover:text-[var(--color-accent-primary)] hover:bg-violet-500/10 transition-all duration-300"
            triggerLabel=""
          />

          {/* GitHub — desktop only */}
          <a
            href="https://github.com/framerslab/agentos"
            className="relative hidden lg:inline-flex items-center gap-2 px-3 py-2 rounded-full border border-border-subtle text-[var(--color-text-primary)] hover:text-accent-primary transition-all duration-300 hover:-translate-y-0.5 group"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open AgentOS on GitHub"
            title="Open AgentOS on GitHub"
          >
            <span className="pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{ background: 'linear-gradient(90deg, color-mix(in oklab, var(--color-accent-primary) 18%, transparent), color-mix(in oklab, var(--color-accent-secondary) 14%, transparent))' }}
            />
            <Github className="w-4 h-4" aria-hidden="true" />
            <span className="font-semibold">{t('github')}</span>
          </a>

          {/* Theme controls — hidden on mobile, shown in mobile menu instead */}
          <div className="hidden sm:flex items-center gap-1.5">
            <ThemeSelector />
            <ModeToggle />
            <LanguageSwitcher />
          </div>

          {/* Dark/light toggle — mobile only (compact) */}
          <div className="flex sm:hidden items-center">
            <ModeToggle />
          </div>

          {/* Mobile menu button — pinned far right */}
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex items-center justify-center p-2 rounded-xl glass-morphism hover:bg-violet-500/10 transition-all xl:hidden min-h-[44px] min-w-[44px]"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      </div>

      {/* Mobile menu. It fits the screen below the 4.25rem (68px) bar: on a
          short screen the link card scrolls, and the theme and language
          controls stay in view under it. A screen 20rem (320px) tall or less
          has no room for both, so there the card keeps its full height and
          the whole menu scrolls as one list, from a swipe anywhere on it. */}
      <div
        ref={menuRef}
        className={`xl:hidden flex-col max-h-[calc(100dvh-4.25rem)] [@media(max-height:20rem)]:overflow-y-auto [@media(max-height:20rem)]:overscroll-contain transition-all duration-200 ${menuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'}`}
        id="mobile-menu"
        style={{ display: menuOpen ? 'flex' : 'none' }}
      >
        <div className="mx-4 mt-2 min-h-0 overflow-y-auto overscroll-contain rounded-2xl glass-morphism shadow-modern [@media(max-height:20rem)]:shrink-0 [@media(max-height:20rem)]:overscroll-auto">
          <nav className="flex flex-col" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => {
              const localizedHref = localizeHref(link.href);
              const isExternal = localizedHref.startsWith('http');
              const hasHash = localizedHref.includes('#');
              if (isExternal || hasHash) {
                return (
                  <a
                    key={link.href}
                    href={localizedHref}
                    onClick={hasHash && !isExternal ? (e) => handleHashClick(e, localizedHref) : closeMenu}
                    className="px-6 py-4 text-base font-bold text-[var(--color-text-primary)] hover:text-[var(--color-accent-primary)] hover:bg-violet-500/10 transition-all duration-300 ease-out block border-b border-[var(--color-border-subtle)] last:border-0"
                  >
                    {link.label}
                  </a>
                );
              }
              return (
                <Link
                  key={link.href}
                  href={localizedHref as Route}
                  onClick={closeMenu}
                  className="px-6 py-4 text-base font-bold text-[var(--color-text-primary)] hover:text-accent-primary hover:bg-accent-primary/5 transition-all duration-300 ease-out block border-b border-border-subtle/20 last:border-0"
                >
                  {link.label}
                </Link>
              );
            })}
            <a
              href="https://github.com/framerslab/agentos"
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeMenu}
              className="px-6 py-4 text-base font-bold text-[var(--color-text-primary)] hover:text-[var(--color-accent-primary)] hover:bg-violet-500/10 transition-all duration-300 ease-out flex items-center gap-2 border-b border-[var(--color-border-subtle)] last:border-0"
            >
              <Github className="w-5 h-5" aria-hidden="true" />
              {t('github')}
            </a>
          </nav>
        </div>
        {/* Theme & language controls — mobile only.
            Rendered OUTSIDE the scrolling nav card, and kept from
            shrinking, so they stay on screen and the card does not
            clip the ThemeSelector and LanguageSwitcher dropdowns. */}
        <div className="mx-4 mb-4 mt-2 flex shrink-0 items-center justify-center gap-3 rounded-2xl glass-morphism shadow-modern px-6 py-3 sm:hidden">
          <ModeToggle />
          <ThemeSelector />
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}