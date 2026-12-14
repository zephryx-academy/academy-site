import type { MetadataRoute } from 'next';
import { COURSES } from '@/lib/courses';
import { getAllGuides } from '@/lib/guides';
import { NAV, SITE } from '@/lib/site';

export const dynamic = 'force-static';

/**
 * lastModified is only set where a real date exists (a guide's publish date).
 * Stamping every URL with the build time tells crawlers everything changed on
 * every deploy, which trains them to ignore the field.
 *
 * /courses/<slug>/learn/ is deliberately absent: it is noindex.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = NAV.map((item) => ({
    url: `${SITE.url}${item.href}`,
    changeFrequency: 'weekly',
    priority: item.href === '/' ? 1 : 0.7,
  }));

  const guides: MetadataRoute.Sitemap = getAllGuides().map((g) => ({
    url: `${SITE.url}/guides/${g.slug}/`,
    lastModified: new Date(g.date),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const courses: MetadataRoute.Sitemap = COURSES.map((c) => ({
    url: `${SITE.url}/courses/${c.slug}/`,
    changeFrequency: 'monthly',
    priority: 0.4,
  }));

  return [...pages, ...guides, ...courses];
}
