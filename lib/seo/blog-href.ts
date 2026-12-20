import type { Route } from 'next';

/** Build a localized link to a blog post from its Markdown filename stem. */
export function blogPostHref(locale: string, slug: string): Route {
  if (!slug || slug === '.' || slug === '..') {
    throw new Error('Invalid blog slug');
  }
  return `/${locale}/blog/${encodeURIComponent(slug)}` as Route;
}
