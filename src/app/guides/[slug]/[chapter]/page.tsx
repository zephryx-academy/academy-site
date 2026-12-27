import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ChapterEnd from '@/components/ChapterEnd';
import GuideBody, { ChapterBody } from '@/components/GuideBody';
import JsonLd from '@/components/JsonLd';
import LessonShell from '@/components/LessonShell';
import { firstText } from '@/lib/chapters';
import { getCourseStage, guideHref } from '@/lib/course';
import { chaptersOf } from '@/lib/courseTypes';
import { getAllGuides, getGuide } from '@/lib/guides';
import { SITE } from '@/lib/site';
import { buildMetadata, clampDescription } from '@/lib/seo';
import '../../../learn.css';

type Params = { params: Promise<{ slug: string; chapter: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllGuides().flatMap((g) => g.chapters.map((c) => ({ slug: g.slug, chapter: c.slug })));
}

async function find({ params }: Params) {
  const { slug, chapter } = await params;
  const guide = getGuide(slug);
  const i = guide?.chapters.findIndex((c) => c.slug === chapter) ?? -1;
  return guide && i >= 0 ? { guide, i, chapter: guide.chapters[i], stage: getCourseStage(guide) } : null;
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const at = await find(props);
  if (!at) return {};
  return buildMetadata({
    title: `${at.chapter.title}: ${at.stage.title}`,
    description: firstText(at.chapter),
    path: `${guideHref(at.guide)}${at.chapter.slug}/`,
    type: 'article',
    publishedTime: at.guide.date,
  });
}

export default async function ChapterPage(props: Params) {
  const at = await find(props);
  if (!at) notFound();
  const { guide, i, chapter, stage } = at;

  const here = `${guideHref(guide)}${chapter.slug}/`;
  const own = stage.guides.find((g) => g.slug === guide.slug)!.chapters;
  const all = getAllGuides();
  const nextGuide = all[all.findIndex((g) => g.slug === guide.slug) + 1];
  const next = own[i + 1]
    ? { href: own[i + 1].href, label: `Go to chapter ${own[i + 1].n}` }
    : nextGuide
      ? { href: guideHref(nextGuide), label: nextGuide.stage === stage.n ? 'Go to the next guide' : `Go to stage ${nextGuide.stage}` }
      : { href: '/guides/#stage-06', label: 'Go to the last stage' };

  return (
    <LessonShell stage={stage} here={here} parts={chapter.parts}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          headline: chapter.title,
          description: clampDescription(firstText(chapter)),
          datePublished: guide.date,
          inLanguage: 'en',
          isAccessibleForFree: true,
          educationalLevel: guide.level,
          position: own[i].n,
          url: `${SITE.url}${here}`,
          isPartOf: { '@type': 'TechArticle', headline: guide.title, url: `${SITE.url}${guideHref(guide)}` },
          author: { '@type': 'Person', name: SITE.parentName, url: SITE.parentUrl },
          publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
        }}
      />
      <p className="ln-meta">
        Chapter {own[i].n} of {chaptersOf(stage).length}
      </p>
      <h1>{chapter.title}</h1>
      {i === 0 ? (
        <p className="ln-meta">
          First time here? Read <Link href={guideHref(guide)}>the scope and what you need</Link> first.
        </p>
      ) : null}
      <ChapterBody parts={chapter.parts} />
      {!own[i + 1] && guide.next.length ? (
        <section className="ln-part" id="what-to-do-next">
          <h2>What to do next</h2>
          <GuideBody blocks={guide.next} />
        </section>
      ) : null}
      <ChapterEnd
        id={own[i].id}
        stages={[stage]}
        back={i ? { href: own[i - 1].href, label: 'Back' } : { href: guideHref(guide), label: 'Before you start' }}
        next={next}
      />
    </LessonShell>
  );
}
