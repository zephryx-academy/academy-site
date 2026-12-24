import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import GuideBody from '@/components/GuideBody';
import GuideToc from '@/components/GuideToc';
import GuideRail from '@/components/GuideRail';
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
    <div className="mx-auto max-w-6xl px-5 pt-28 pb-20 sm:px-8">
      <script
        type="application/ld+json"
        // Escape "<" so content can never close the script element.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }}
      />

      <nav aria-label="Breadcrumb" className="font-mono text-xs text-ink-faint">
        <Link href="/guides/" className="hover:text-red-blood">guides</Link>
        <span aria-hidden> / </span>
        <span className="text-ink-dim">{guide.slug}</span>
      </nav>

      <header className="mt-6 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.15em]">
          <span className="border border-line px-2 py-0.5 text-ink-dim">STAGE {guide.stage}</span>
          <span className="border border-line px-2 py-0.5 text-ink-dim">{guide.level.toUpperCase()}</span>
          <span className="border border-line px-2 py-0.5 text-ink-dim">~{guide.minutes} MIN READ</span>
        </div>
        <h1 className="mt-4 font-mono text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
          {guide.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-dim">{guide.summary}</p>
        <p className="mt-3 font-mono text-[11px] text-ink-faint">Published {formatDate(guide.date)}</p>
      </header>

      <GuideToc toc={toc.map(({ id, text }) => ({ id, text }))} />

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,44rem)_14rem]">
        <article>
          <GuideBody blocks={guide.blocks} />

          <footer className="mt-16 border-t border-line pt-8">
            <ProgressToggle
              id={`g:${guide.slug}`}
              doneLabel="Guide marked as done"
              todoLabel="Mark this guide as done"
            />
            <p className="mt-3 font-mono text-[11px] text-ink-faint">
              Saved in this browser only. Nothing is sent anywhere.
            </p>

            {prev || next ? (
              <nav aria-label="Guide navigation" className="mt-8 grid gap-3 sm:grid-cols-2">
                {prev ? (
                  <Link
                    href={`/guides/${prev.slug}/`}
                    className="panel clip-corner group flex flex-col p-4 transition-colors hover:border-red-deep/60"
                  >
                    <span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint">
                      <span aria-hidden>←</span> PREVIOUS · STAGE {prev.stage}
                    </span>
                    <span className="mt-1.5 font-mono text-sm leading-snug text-ink group-hover:text-red-blood">
                      {shortTitle(prev)}
                    </span>
                  </Link>
                ) : (
                  <span className="hidden sm:block" aria-hidden />
                )}
                {next ? (
                  <Link
                    href={`/guides/${next.slug}/`}
                    className="panel clip-corner group flex flex-col p-4 transition-colors hover:border-red-deep/60 sm:items-end sm:text-right"
                  >
                    <span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint">
                      NEXT · STAGE {next.stage} <span aria-hidden>→</span>
                    </span>
                    <span className="mt-1.5 font-mono text-sm leading-snug text-ink group-hover:text-red-blood">
                      {shortTitle(next)}
                    </span>
                  </Link>
                ) : null}
              </nav>
            ) : null}

            <ul className="mt-8 space-y-2 font-mono text-sm">
              {sheet ? (
                <li>
                  <a href={`/cheatsheets/${sheet.file}`} target="_blank" rel="noopener noreferrer" className="text-red-blood hover:underline">
                    Keep the cheatsheet open: {sheet.title} ↗
                  </a>
                </li>
              ) : null}
              <li>
                <Link href="/roadmap/" className="text-red-blood hover:underline">
                  Back to the roadmap →
                </Link>
              </li>
            </ul>
          </footer>
        </article>

        <aside className="hidden lg:block">
          <GuideRail toc={toc.map(({ id, text }) => ({ id, text }))} />
        </aside>
      </div>
    </div>
  );
}
