import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GuideBody from '@/components/GuideBody';
import GuideChapters from '@/components/GuideChapters';
import JsonLd from '@/components/JsonLd';
import LessonShell from '@/components/LessonShell';
import OldAnchors from '@/components/OldAnchors';
import { getCourseStage, guideHref } from '@/lib/course';
import { formatDate } from '@/lib/format';
import { getAllGuides, getGuide } from '@/lib/guides';
import { SITE } from '@/lib/site';
import { buildMetadata } from '@/lib/seo';
import '../../learn.css';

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
    path: guideHref(guide),
    type: 'article',
    publishedTime: guide.date,
  });
}

/** A guide's own page: what it is, the scope, what you need, and its chapters. */
export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const stage = getCourseStage(guide);
  const href = guideHref(guide);

  // Every heading the one-page version had, and the chapter it is in now.
  const last = guide.chapters[guide.chapters.length - 1];
  const old = Object.fromEntries([
    ...guide.chapters.flatMap((c) => [
      [c.anchor, `${href}${c.slug}/`],
      ...c.parts.filter((p) => p.id).map((p) => [p.id, `${href}${c.slug}/#${p.id}`]),
    ]),
    ['what-to-do-next', `${href}${last.slug}/#what-to-do-next`],
  ]);

  return (
    <LessonShell stage={stage} here={href}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          headline: guide.title,
          description: guide.summary,
          datePublished: guide.date,
          inLanguage: 'en',
          isAccessibleForFree: true,
          educationalLevel: guide.level,
          url: `${SITE.url}${href}`,
          author: { '@type': 'Person', name: SITE.parentName, url: SITE.parentUrl },
          publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
        }}
      />
      <OldAnchors to={old} />
      <p className="ln-meta">Before you start</p>
      <h1>{guide.title}</h1>
      <p className="ln-lede">{guide.summary}</p>
      <p className="ln-meta">
        {guide.chapters.length} chapters, about {guide.minutes} min to read, {formatDate(guide.date)}
      </p>
      <GuideBody blocks={guide.intro} />
      <div className="ln-open">
        <GuideChapters stages={[stage]} slug={guide.slug} />
      </div>
      {guide.notCovered.length ? (
        <section className="ln-part" id="what-this-guide-does-not-cover">
          <h2>What this guide does not cover</h2>
          <GuideBody blocks={guide.notCovered} />
        </section>
      ) : null}
    </LessonShell>
  );
}
