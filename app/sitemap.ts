import { MetadataRoute } from 'next';
import { getAllPosts, getAllJobs } from '@/lib/markdown';
import { defaultLocale } from '@/i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';

/**
 * The sitemap emits the canonical (bare-path, no locale prefix for the
 * default locale) URL per page, with `alternates.languages` pointing to
 * every locale variant plus `x-default`.
 *
 * Every entry carries an explicit, verifiable `lastModified` date recorded
 * beside the route rather than `new Date()` at build time, because the
 * daily 06:00 UTC stats-refresh deploy otherwise shifts every page's
 * `<lastmod>` daily without substantive content changes. Google ignores
 * `<priority>` and `<changefreq>`, so they are omitted.
 */
const STATIC_PAGES: ReadonlyArray<{ path: string; lastModified: string }> = [
  { path: '/', lastModified: '2026-12-29' },
  { path: '/features', lastModified: '2026-12-15' },
  { path: '/gmi', lastModified: '2026-12-31' },
  // Note: `/guards` is a `noindex,follow` cross-origin redirect stub to
  // standalone `https://guards.md/` (see `scripts/post-export.mjs`), which
  // publishes its own `sitemap.xml`; keep it out of `agentos.sh/sitemap.xml`.
  { path: '/anti-gaslighting', lastModified: '2026-12-24' },
  { path: '/evals', lastModified: '2026-12-31' },
  { path: '/about', lastModified: '2026-12-10' },
  { path: '/blog', lastModified: '2026-12-28' },
  { path: '/contact', lastModified: '2026-12-10' },
  { path: '/faq', lastModified: '2026-12-10' },
  { path: '/careers', lastModified: '2026-12-10' },
  { path: '/guides', lastModified: '2026-12-10' },
  { path: '/legal/terms', lastModified: '2026-10-11' },
  { path: '/legal/privacy', lastModified: '2026-12-10' },
  { path: '/legal/security', lastModified: '2026-10-12' },
  { path: '/legal/cookies', lastModified: '2026-12-10' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  const jobs = getAllJobs();

  const staticUrls: MetadataRoute.Sitemap = STATIC_PAGES.map((page) => ({
    url: canonical(defaultLocale, page.path),
    lastModified: new Date(`${page.lastModified}T00:00:00Z`),
    alternates: { languages: hreflangAlternates(page.path) },
  }));

  const blogUrls: MetadataRoute.Sitemap = posts.map((post) => ({
    url: canonical(defaultLocale, `/blog/${post.slug}`),
    lastModified: new Date(post.updated || post.lastModified || post.date),
    alternates: { languages: hreflangAlternates(`/blog/${post.slug}`) },
  }));

  const careerUrls: MetadataRoute.Sitemap = jobs.map((job) => ({
    url: canonical(defaultLocale, `/careers/${job.slug}`),
    lastModified: new Date(job.updated || job.date || '2026-12-10T00:00:00Z'),
    alternates: { languages: hreflangAlternates(`/careers/${job.slug}`) },
  }));

  return [...staticUrls, ...blogUrls, ...careerUrls];
}
