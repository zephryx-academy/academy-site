import type { MetadataRoute } from 'next';
import { getAllAttacks } from '@/lib/attacks';
import { getAllGuides } from '@/lib/guides';
import { NAV, SITE } from '@/lib/site';

export const dynamic = 'force-static';

/**
 * lastModified is only set where a real date exists (a guide's publish date).
 * Stamping every URL with the build time tells crawlers everything changed on
 * every deploy, which trains them to ignore the field.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = NAV.map((item) => ({
    url: `${SITE.url}${item.href}`,
    changeFrequency: 'weekly',
    priority: item.href === '/' ? 1 : 0.7,
  }));

  const guides: MetadataRoute.Sitemap = getAllGuides().flatMap((g) =>
    ['', ...g.chapters.map((c) => `${c.slug}/`)].map((path) => ({
      url: `${SITE.url}/guides/${g.slug}/${path}`,
      lastModified: new Date(g.date),
      changeFrequency: 'monthly' as const,
      priority: path ? 0.7 : 0.8,
    })),
  );

  const attacks: MetadataRoute.Sitemap = getAllAttacks().map((a) => ({
    url: `${SITE.url}/attacks/${a.slug}/`,
    lastModified: new Date(a.scene.verified.date),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...pages, ...guides, ...attacks];
}
