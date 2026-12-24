import type { Route } from 'next';

const SUPPORTED_LOCALES = new Set(['en', 'zh', 'ko', 'ja', 'es', 'de', 'fr', 'pt']);
const STATIC_ROOT_PREFIXES = ['/img/', '/blog/visuals/', '/fonts/', '/_next/', '/api/'];

/** Build a localized link to a blog post from its Markdown filename stem. */
export function blogPostHref(locale: string, slug: string): Route {
  if (!slug || slug === '.' || slug === '..') {
    throw new Error('Invalid blog slug');
  }
  return `/${locale}/blog/${encodeURIComponent(slug)}` as Route;
}

/**
 * Prefixes root-relative internal Markdown links with the active non-English locale
 * while leaving external URLs, anchor fragments, static asset files, and already-localized
 * non-English paths untouched.
 */
export function localizeMarkdownHref(
  href: string | undefined,
  locale: string,
): string | undefined {
  if (!href || !locale || locale === 'en' || !href.startsWith('/') || href.startsWith('//')) {
    return href;
  }
  const match = /^([^?#]*)(.*)$/.exec(href);
  const pathname = match ? match[1] : href;
  const suffix = match ? match[2] : '';
  if (
    STATIC_ROOT_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    /\.[a-z0-9]{2,5}$/i.test(pathname)
  ) {
    return href;
  }
  const segMatch = /^\/([^/]+)(\/.*)?$/.exec(pathname);
  if (segMatch && SUPPORTED_LOCALES.has(segMatch[1])) {
    if (segMatch[1] === 'en') {
      const rest = segMatch[2] || '/';
      return `/${locale}${rest}${suffix}`;
    }
    return href;
  }
  return `/${locale}${pathname}${suffix}`;
}
