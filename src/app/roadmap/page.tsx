import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';
import { getAllCheatsheets } from '@/lib/cheatsheets';
import { getAllGuides } from '@/lib/guides';
import { SITE } from '@/lib/site';
import { STAGES } from '@/lib/stages';
import RoadmapPath from '@/components/RoadmapPath';

export const metadata: Metadata = buildMetadata({
  title: 'Roadmap',
  description:
    'The order to actually learn offensive security in — foundations, recon, web, Active Directory, post-exploitation, detection, then proving it. Free, self-paced, no login.',
  path: '/roadmap/',
});

export default function RoadmapPage() {
  const cheatsheets = getAllCheatsheets();
  const cheatsheetBySlug = new Map(cheatsheets.map((c) => [c.slug, c]));
  const guides = getAllGuides();

  const stages = STAGES.map((s) => ({
    n: s.n,
    title: s.title,
    summary: s.summary,
    learn: s.learn,
    practice: s.practice,
    guides: guides.filter((g) => g.stage === s.n).map((g) => ({ title: g.title, slug: g.slug })),
    cheatsheets: (s.cheatsheetSlugs ?? []).map((slug) => {
      const c = cheatsheetBySlug.get(slug);
      if (!c) throw new Error(`Roadmap references unknown cheatsheet slug "${slug}"`);
      return { title: c.title, file: c.file };
    }),
  }));

  return (
    <div className="mx-auto max-w-6xl px-5 pt-32 pb-16 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.3em] text-red-blood">GUIDE</p>
      <h1 className="mt-3 font-mono text-4xl font-bold tracking-tight text-ink sm:text-5xl">Roadmap</h1>
      <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-ink-dim">
        The order I&apos;d actually learn this in, not a syllabus. Each stage names what to learn
        and the free resources here that cover it today. Tick stages off as you go; that is
        saved in this browser only and never leaves it. Skip ahead if you already have a stage;
        come back to it if a later one stops making sense.
      </p>

      <div className="mt-7 flex w-fit flex-wrap gap-x-6 gap-y-2 border border-line bg-abyss px-4 py-3 font-mono text-[11px] text-ink-faint">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-sm bg-signal" />
          free guide or cheatsheet live for this stage
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-sm border border-ink-faint" />
          no free resource here yet
        </span>
      </div>

      <div className="mt-6">
        <RoadmapPath stages={stages} />
      </div>

      <section className="panel clip-corner mx-auto mt-8 max-w-xl p-7">
        <h2 className="font-mono text-lg font-semibold text-ink">Not sure what a term means?</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-dim">
          The glossary has plain-language definitions for anything above that reads as jargon —
          Kerberoasting, ACLs, Sigma, all of it.
        </p>
        <Link
          href="/glossary/"
          className="clip-tab mt-6 inline-flex items-center gap-2 border border-red-deep bg-red-core px-6 py-3 font-mono text-sm font-medium text-void transition-all duration-300 hover:shadow-[0_0_30px_-4px_rgba(255,45,75,0.8)]"
        >
          Open the glossary
        </Link>
      </section>
    </div>
  );
}
