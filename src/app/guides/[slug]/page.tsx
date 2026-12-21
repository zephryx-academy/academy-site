import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import GuideBody from '@/components/GuideBody';
import ProgressToggle from '@/components/ProgressToggle';
import { getAllCheatsheets } from '@/lib/cheatsheets';
import { formatDate } from '@/lib/format';
import { getAllGuides, getGuide } from '@/lib/guides';
import { SITE } from '@/lib/site';
import { clampDescription } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllGuides().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  return {
    title: guide.seoTitle ?? guide.title,
    description: clampDescription(guide.summary),
    alternates: { canonical: `${SITE.url}/guides/${guide.slug}/` },
    openGraph: { type: 'article', title: guide.seoTitle ?? guide.title, description: clampDescription(guide.summary), publishedTime: guide.date },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();

  const sheet = getAllCheatsheets().find((c) => c.slug === guide.cheatsheet);
  const toc = guide.blocks.flatMap((b) => (b.type === 'heading' && b.level === 2 ? [b] : []));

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
          <nav aria-label="On this page" className="sticky top-24">
            <p className="font-mono text-[10.5px] tracking-[0.22em] text-ink-faint">ON THIS PAGE</p>
            <ol className="mt-4 space-y-2.5 border-l border-line pl-4 text-[13px] leading-snug">
              {toc.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="text-ink-dim hover:text-red-blood">
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
      </div>
    </div>
  );
}
