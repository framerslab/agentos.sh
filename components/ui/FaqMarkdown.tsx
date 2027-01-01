import type { ReactNode } from 'react';

export interface FaqMarkdownProps {
  text: string;
  citationUrls?: Readonly<Record<string, string>>;
  className?: string;
}

const SAFE_HREF_RE = /^(?:https?:\/\/|mailto:|\/(?!\/)|#)/i;

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

/**
 * Strips inline Markdown syntax (`[label](url)`, `` `code` ``, `**bold**`) down to
 * clean plain text suitable for Schema.org `FAQPage` JSON-LD `acceptedAnswer.text`.
 */
export function stripFaqMarkdownForJsonLd(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, url: string) => {
      const cleanLabel = label.replace(/[`*]/g, '').trim();
      const cleanUrl = url.trim();
      if (
        cleanLabel.includes(cleanUrl) ||
        cleanUrl.startsWith('/') ||
        cleanUrl.startsWith('#') ||
        cleanUrl.startsWith('mailto:')
      ) {
        return cleanLabel;
      }
      return `${cleanLabel} (${cleanUrl})`;
    })
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderLinkNode(
  key: string,
  href: string,
  children: ReactNode,
  isCitation = false,
): ReactNode {
  if (!SAFE_HREF_RE.test(href)) {
    return <span key={key}>{children}</span>;
  }
  const external = isExternalHref(href);
  return (
    <a
      key={key}
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={
        isCitation
          ? 'citation-link font-medium text-[var(--color-text-link)] underline decoration-current/45 underline-offset-[3px] hover:decoration-current'
          : 'font-medium text-[var(--color-text-link)] underline decoration-current/45 underline-offset-[3px] transition-colors hover:decoration-current'
      }
    >
      {children}
    </a>
  );
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Renders inline formatting inside a link label (such as `[`createPremiseGuard()`](...)`
 * or `[**Paracosm**](...)`).
 */
function renderLabelTokens(label: string, keyPrefix: string): ReactNode {
  const tokenRe = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  const parts = label.split(tokenRe);
  if (parts.length === 1) return label;
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-1.5 py-0.5 font-mono text-[0.92em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

/**
 * Parses a single FAQ paragraph into safe React nodes supporting:
 * - `[label](url)` Markdown links (internal & external)
 * - `` `inline code` `` spans
 * - `**bold**` spans
 * - Optional `(Author, Year)` academic citation tokens
 * - Bare `https://...` URLs and `team@frame.dev` email addresses
 */
export function renderFaqInline(
  paragraph: string,
  citationUrls?: Readonly<Record<string, string>>,
  keyPrefix = 'faq',
): ReactNode[] {
  const citationAlternation =
    citationUrls && Object.keys(citationUrls).length > 0
      ? `|${Object.keys(citationUrls).map(escapeRegExp).join('|')}`
      : '';

  const masterRe = new RegExp(
    `(\\[[^\\]]+\\]\\([^)]+\\)|\`[^\`]+\`|\\*\\*[^*]+\\*\\*${citationAlternation}|https?:\\/\\/[^\\s),;]+?(?=[).,;:!?]?(?:\\s|$))|\\b[a-zA-Z0-9._%+-]+@frame\\.dev\\b)`,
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
      out.push(renderLinkNode(key, citationUrls[raw]!, raw, true));
    } else if (raw.startsWith('[') && raw.includes('](') && raw.endsWith(')')) {
      const splitAt = raw.indexOf('](');
      const label = raw.slice(1, splitAt);
      const href = raw.slice(splitAt + 2, -1).trim();
      out.push(renderLinkNode(key, href, renderLabelTokens(label, key)));
    } else if (raw.startsWith('`') && raw.endsWith('`') && raw.length >= 2) {
      out.push(
        <code
          key={key}
          className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-1.5 py-0.5 font-mono text-[0.92em] text-[var(--color-text-primary)]"
        >
          {raw.slice(1, -1)}
        </code>,
      );
    } else if (raw.startsWith('**') && raw.endsWith('**') && raw.length >= 4) {
      out.push(
        <strong key={key} className="font-semibold text-[var(--color-text-primary)]">
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (/^https?:\/\//i.test(raw)) {
      out.push(renderLinkNode(key, raw, raw));
    } else if (raw.endsWith('@frame.dev')) {
      out.push(renderLinkNode(key, `mailto:${raw}`, raw));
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
  citationUrls,
  className = 'm-0 text-[16px] leading-[1.65] text-[var(--color-text-secondary)]',
}: FaqMarkdownProps) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length <= 1) {
    return <p className={className}>{renderFaqInline(text, citationUrls, 'p0')}</p>;
  }

  return (
    <>
      {paragraphs.map((para, idx) => (
        <p key={idx} className={className}>
          {renderFaqInline(para, citationUrls, `p${idx}`)}
        </p>
      ))}
    </>
  );
}
