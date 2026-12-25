import type { Metadata } from 'next';
import Link from 'next/link';
import RoadmapMap from '@/components/RoadmapMap';
import { getAllAttacks } from '@/lib/attacks';
import { getAllCheatsheets } from '@/lib/cheatsheets';
import { getAllGuides } from '@/lib/guides';
import { buildMetadata } from '@/lib/seo';
import { STAGES } from '@/lib/stages';
import '../academy.css';

export const metadata: Metadata = buildMetadata({
  title: 'Roadmap',
  description:
    'The order to actually learn offensive security in — foundations, recon, web, Active Directory, post-exploitation, detection, then proving it. Free, self-paced, no login.',
  path: '/roadmap/',
});

export default function RoadmapPage() {
  const cheatsheetBySlug = new Map(getAllCheatsheets().map((c) => [c.slug, c]));
  const guides = getAllGuides();
  const attacks = getAllAttacks();

  const stages = STAGES.map((s) => {
    const own = guides.filter((g) => g.stage === s.n);
    return {
      n: s.n,
      title: s.title,
      summary: s.summary,
      learn: s.learn,
      practice: s.practice,
      guides: own.map((g) => ({ title: g.title, slug: g.slug, minutes: g.minutes })),
      // An attack belongs to the stage of the guide it links to.
      attacks: attacks
        .filter((a) => own.some((g) => g.slug === a.guide?.slug))
        .map((a) => ({ title: a.info.name, slug: a.slug })),
      cheatsheets: (s.cheatsheetSlugs ?? []).map((slug) => {
        const c = cheatsheetBySlug.get(slug);
        if (!c) throw new Error(`Roadmap references unknown cheatsheet slug "${slug}"`);
        return { title: c.title, file: c.file };
      }),
    };
  });

  return (
    <>
      <noscript>
        <style>{`.ac-panel[data-shut]{display:block!important}.ac-panel{grid-column:1/-1!important;grid-row:auto!important}.ac-map .ac-js{display:none}`}</style>
      </noscript>
      <RoadmapMap stages={stages} />
      <p className="ac-foot" style={{ '--g': 'clamp(20px, 3.5vw, 50px)' } as React.CSSProperties}>
        A word you don&rsquo;t know? The <Link href="/glossary/">glossary</Link> explains it in plain language.
      </p>
    </>
  );
}
