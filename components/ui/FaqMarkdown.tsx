import { createElement, Fragment, type ReactNode } from 'react';
import { localizeMarkdownHref } from '@/lib/seo/blog-href';

export interface FaqMarkdownProps {
  text: string;
  locale?: string;
  citationUrls?: Readonly<Record<string, string>>;
  className?: string;
}

const SAFE_HREF_RE = /^(?:https?:\/\/|mailto:|\/(?![\/\\\s])|#)/i;

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitBareUrlTrailingPunct(rawUrl: string): { url: string; trailing: string } {
  let url = rawUrl;
  let trailing = '';
  while (url.length > 0) {
    const last = url[url.length - 1]!;
    if (/[.,;:!?]/.test(last)) {
      trailing = last + trailing;
      url = url.slice(0, -1);
      continue;
    }
    if (last === ')') {
      const opens = (url.match(/\(/g) ?? []).length;
      const closes = (url.match(/\)/g) ?? []).length;
      if (closes > opens) {
        trailing = last + trailing;
        url = url.slice(0, -1);
        continue;
      }
    }
    break;
  }
  return { url, trailing };
}

/**
 * Strips inline Markdown syntax (`[label](url)`, `` `code` ``, `**bold**`) down to
 * clean plain text suitable for Schema.org `FAQPage` JSON-LD `acceptedAnswer.text`.
 * Runs in a single left-to-right token pass so asterisks inside backticked code
 * are preserved literally and unsafe link schemes are omitted.
 */
export function stripFaqMarkdownForJsonLd(text: string): string {
  const tokenRe =
    /\[((?:`[^`]*`|[^\]`])+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|`([^`]+)`|\*\*((?:`[^`]+`|[^*`])+)\*\*|\*([^*\s`][^*`]*?[^*\s`]|[^*\s`])\*/g;

  const stripped = text.replace(
    tokenRe,
    (_m, linkLabel?: string, linkUrl?: string, codeSpan?: string, boldInner?: string, italicInner?: string) => {
      if (linkLabel !== undefined && linkUrl !== undefined) {
        const cleanLabel = stripFaqMarkdownForJsonLd(linkLabel).trim();
        const cleanUrl = linkUrl.trim();
        if (!SAFE_HREF_RE.test(cleanUrl)) {
          return cleanLabel;
        }
        if (
          cleanLabel.includes(cleanUrl) ||
          cleanUrl.startsWith('/') ||
          cleanUrl.startsWith('#') ||
          cleanUrl.startsWith('mailto:')
        ) {
          return cleanLabel;
        }
        return `${cleanLabel} (${cleanUrl})`;
      }
      if (codeSpan !== undefined) {
        return codeSpan;
      }
      if (boldInner !== undefined) {
        return stripFaqMarkdownForJsonLd(boldInner);
      }
      if (italicInner !== undefined) {
        return stripFaqMarkdownForJsonLd(italicInner);
      }
      return _m;
    },
  );

  return stripped.replace(/\s+/g, ' ').trim();
}

function renderLinkNode(
  key: string,
  href: string,
  locale: string | undefined,
  children: ReactNode,
  isCitation = false,
): ReactNode {
  if (!SAFE_HREF_RE.test(href)) {
    return createElement('span', { key }, children);
  }
  const external = isExternalHref(href);
  const resolvedHref = external
    ? href
    : (localizeMarkdownHref(href, locale ?? 'en') ?? href);

  return createElement(
    'a',
    {
      key,
      href: resolvedHref,
      ...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
      className: isCitation
        ? 'citation-link font-medium text-[var(--color-text-link)] underline decoration-current/45 underline-offset-[3px] hover:decoration-current'
        : 'font-medium text-[var(--color-text-link)] underline decoration-current/45 underline-offset-[3px] transition-colors hover:decoration-current',
    },
    children,
  );
}

/**
 * Renders inline formatting inside a link label (such as `[`createPremiseGuard()`](...)`
 * or `[**`gmi()`**](/gmi/)`).
 */
function renderLabelTokens(label: string, keyPrefix: string): ReactNode {
  const tokenRe = /(`[^`]+`|\*\*(?:`[^`]+`|[^*`])+\*\*)/g;
  const parts = label.split(tokenRe);
  if (parts.length === 1) return label;
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return createElement(
        'code',
        {
          key: `${keyPrefix}-c-${idx}`,
          className:
            'rounded border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-1.5 py-0.5 font-mono text-[0.92em]',
        },
        part.slice(1, -1),
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return createElement(
        'strong',
        { key: `${keyPrefix}-b-${idx}`, className: 'font-semibold' },
        renderLabelTokens(part.slice(2, -2), `${keyPrefix}-b-${idx}`),
      );
    }
    return createElement('span', { key: `${keyPrefix}-t-${idx}` }, part);
  });
}

/**
 * Parses a single FAQ paragraph into safe React nodes supporting:
 * - `[label](url)` Markdown links (internal & external, including balanced parens in URLs)
 * - `` `inline code` `` spans
 * - `**bold**` spans (including nested links or inline code)
 * - Optional `(Author, Year)` academic citation tokens
 * - Bare `https://...` URLs (stopping before CJK punctuation and trailing sentence punctuation)
 * - `team@frame.dev` email addresses
 */
export function renderFaqInline(
  paragraph: string,
  citationUrls?: Readonly<Record<string, string>>,
  keyPrefix = 'faq',
  locale?: string,
): ReactNode[] {
  const citationAlternation =
    citationUrls && Object.keys(citationUrls).length > 0
      ? `|${Object.keys(citationUrls).map(escapeRegExp).join('|')}`
      : '';

  const mdLinkPattern = '\\[((?:`[^`]*`|[^\\]`])+)\\]\\(((?:[^()\\s]|\\([^()\\s]*\\))+)\\)';
  const codePattern = '`([^`]+)`';
  const boldPattern = `\\*\\*((?:${codePattern}|[^*\`])+)\\*\\*`;
  const italicPattern = '(?<!\\*)\\*(?:[^*\\s`\\n][^*`\\n]*?[^*\\s`\\n]|[^*\\s`\\n])\\*(?!\\*)';
  const bareUrlPattern = 'https?:\\/\\/[^\\s"\'<>\\u3000-\\u303f\\uff00-\\uffef]+';
  const emailPattern = '\\b[a-zA-Z0-9._%+-]+@frame\\.dev\\b';

  const masterRe = new RegExp(
    `(${mdLinkPattern}|${codePattern}|${boldPattern}|${italicPattern}${citationAlternation}|${bareUrlPattern}|${emailPattern})`,
    'g',
  );

  const out: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = masterRe.exec(paragraph)) !== null) {
    if (match.index > lastIndex) {
      out.push(paragraph.slice(lastIndex, match.index));
    }
    const raw = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (citationUrls && Object.prototype.hasOwnProperty.call(citationUrls, raw)) {
      out.push(renderLinkNode(key, citationUrls[raw]!, locale, raw, true));
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const href = match[3].trim();
      out.push(renderLinkNode(key, href, locale, renderLabelTokens(label, key)));
    } else if (match[4] !== undefined) {
      out.push(
        createElement(
          'code',
          {
            key,
            className:
              'rounded border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-1.5 py-0.5 font-mono text-[0.92em] text-[var(--color-text-primary)]',
          },
          match[4],
        ),
      );
    } else if (match[5] !== undefined) {
      out.push(
        createElement(
          'strong',
          { key, className: 'font-semibold text-[var(--color-text-primary)]' },
          renderFaqInline(match[5], citationUrls, `${key}-b`, locale),
        ),
      );
    } else if (raw.startsWith('*') && !raw.startsWith('**') && raw.endsWith('*') && raw.length >= 3) {
      out.push(
        createElement(
          'em',
          { key, className: 'italic' },
          renderFaqInline(raw.slice(1, -1), citationUrls, `${key}-i`, locale),
        ),
      );
    } else if (/^https?:\/\//i.test(raw)) {
      const { url, trailing } = splitBareUrlTrailingPunct(raw);
      out.push(renderLinkNode(key, url, locale, url));
      if (trailing) {
        out.push(trailing);
      }
    } else if (raw.endsWith('@frame.dev')) {
      out.push(renderLinkNode(key, `mailto:${raw}`, locale, raw));
    } else {
      out.push(raw);
    }

    lastIndex = match.index + raw.length;
  }

  if (lastIndex < paragraph.length) {
    out.push(paragraph.slice(lastIndex));
  }

  return out;
}

export function FaqMarkdown({
  text,
  locale,
  citationUrls,
  className = 'm-0 text-[16px] leading-[1.65] text-[var(--color-text-secondary)]',
}: FaqMarkdownProps) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length <= 1) {
    return createElement('p', { className }, renderFaqInline(text, citationUrls, 'p0', locale));
  }

  return createElement(
    Fragment,
    null,
    paragraphs.map((para, idx) =>
      createElement('p', { key: idx, className }, renderFaqInline(para, citationUrls, `p${idx}`, locale)),
    ),
  );
}
