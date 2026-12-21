import type { Metadata } from 'next';
import { SITE } from './site';

/** Search engines cut snippets around 155–160 chars; end on a word, not mid-word. */
export function clampDescription(text: string, max = 155): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:—-]+$/, '')}…`;
}

/**
 * Next.js merges `openGraph`/`twitter` shallowly: a page that sets (or omits)
 * them inherits the root layout's homepage title, description and URL, so a
 * shared link to any page previewed as the homepage. This builds a complete
 * pair per page, including the image the root's file-convention would
 * otherwise supply only when openGraph is left untouched.
 */
export function buildMetadata({
  title,
  description,
  path,
  type = 'website',
  publishedTime,
}: {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  publishedTime?: string;
}): Metadata {
  description = clampDescription(description);
  const url = `${SITE.url}${path}`;
  const fullTitle = `${title} — ${SITE.name}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type,
      locale: SITE.locale,
      url,
      siteName: SITE.name,
      title: fullTitle,
      description,
      ...(publishedTime ? { publishedTime } : {}),
      images: [{ url: `${SITE.url}/opengraph-image`, width: 1200, height: 630, alt: fullTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@zephryxsec',
      creator: '@zephryxsec',
      title: fullTitle,
      description,
    },
  };
}
