import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import GuideBody from '@/components/GuideBody';
import GuideToc from '@/components/GuideToc';
import GuideRail from '@/components/GuideRail';
import { Hero } from '@/components/Page';
import ProgressToggle from '@/components/ProgressToggle';
import { getAllCheatsheets } from '@/lib/cheatsheets';
import { formatDate } from '@/lib/format';
import { getAllGuides, getGuide } from '@/lib/guides';
import { SITE } from '@/lib/site';
import { buildMetadata, clampDescription } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllGuides().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  return buildMetadata({
    title: guide.seoTitle ?? guide.title,
    description: guide.summary,
    path: `/guides/${guide.slug}/`,
    type: 'article',
    publishedTime: guide.date,
  });
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();

  const sheet = getAllCheatsheets().find((c) => c.slug === guide.cheatsheet);
  const toc = guide.blocks.flatMap((b) => (b.type === 'heading' && b.level === 2 ? [b] : []));

  // Prev/next in the roadmap reading order (getAllGuides sorts by stage, then order),
  // so a reader finishing one guide has a one-click path to the next.
  const all = getAllGuides();
  const idx = all.findIndex((g) => g.slug === guide.slug);
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx < all.length - 1 ? all[idx + 1] : null;
  const shortTitle = (g: (typeof all)[number]) => g.seoTitle ?? g.title;

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: guide.title,
    description: guide.summary,
    datePublished: guide.date,
    inLanguage: 'en',
    isAccessibleForFree: true,
    educationalLevel: guide.level,
    url: `${SITE.url}/guides/${guide.slug}/`,
    author: { '@type': 'Person', name: SITE.parentName, url: SITE.parentUrl },
    publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
  };

  return (
    <div className="pg">
      <script
        type="application/ld+json"
        // Escape "<" so content can never close the script element.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }}
      />

      <Hero title={guide.title} stage={guide.stage} article>
        <p className="pg-lede">{guide.summary}</p>
        <p className="st-meta">
          <Link href="/guides/" className="pg-in">
            All guides
          </Link>
          , stage {guide.stage}, {guide.level.toLowerCase()}, about {guide.minutes} min, {formatDate(guide.date)}
        </p>
      </Hero>

      <div className="st-body">
        <GuideToc toc={toc.map(({ id, text }) => ({ id, text }))} />
        <aside className="hidden lg:block">
          <GuideRail toc={toc.map(({ id, text }) => ({ id, text }))} />
        </aside>

        <article>
          <GuideBody blocks={guide.blocks} />

          <footer className="mt-16 border-t border-line pt-9">
            <ProgressToggle
              id={`g:${guide.slug}`}
              doneLabel="Guide marked as done"
              todoLabel="Mark this guide as done"
            />
            <p className="mt-3 text-[15px]">Saved in this browser only. Nothing is sent anywhere.</p>

            {prev || next ? (
              <nav aria-label="Guide navigation" className="st-next">
                {prev ? (
                  <Link href={`/guides/${prev.slug}/`}>
                    <span>Previous, stage {prev.stage}</span>
                    {shortTitle(prev)}
                  </Link>
                ) : null}
                {next ? (
                  <Link href={`/guides/${next.slug}/`}>
                    <span>Next, stage {next.stage}</span>
                    {shortTitle(next)}
                  </Link>
                ) : null}
              </nav>
            ) : null}

            <p className="mt-9 flex flex-wrap gap-x-7 gap-y-3">
              {sheet ? (
                <a href={`/cheatsheets/${sheet.file}`} target="_blank" rel="noopener noreferrer" className="pg-in">
                  Cheatsheet PDF: {sheet.title}
                </a>
              ) : null}
              <Link href="/roadmap/" className="pg-in">
                Back to the roadmap
              </Link>
            </p>
          </footer>
        </article>
      </div>
    </div>
  );
}
