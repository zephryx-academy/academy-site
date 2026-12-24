import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';
import { getAllAttacks } from '@/lib/attacks';
import { getAllCheatsheets } from '@/lib/cheatsheets';
import { getAllGuides } from '@/lib/guides';
import { formatDate } from '@/lib/format';
import { STAGES } from '@/lib/stages';

export const metadata: Metadata = buildMetadata({
  title: 'Guides',
  description:
    'Written, lab-first guides that pair every offensive technique with the traffic and log trail it leaves. Free, no login.',
  path: '/guides/',
});

export default function GuidesPage() {
  const guides = getAllGuides();
  const sheets = getAllCheatsheets();
  // An attack belongs to the stage of the guide it links to.
  const stageOfGuide = new Map(guides.map((g) => [g.slug, g.stage]));
  const attacks = getAllAttacks();

  const stages = STAGES.map((s) => ({
    n: s.n,
    title: s.title,
    guides: guides.filter((g) => g.stage === s.n),
    sheets: sheets.filter((c) => s.cheatsheetSlugs?.includes(c.slug)),
    attacks: attacks.filter((a) => a.guide && stageOfGuide.get(a.guide.slug) === s.n),
  })).filter((s) => s.guides.length || s.sheets.length || s.attacks.length);
  return (
    <div className="mx-auto max-w-6xl px-5 pt-32 pb-24 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.3em] text-red-blood">FREE RESOURCES</p>
      <h1 className="mt-3 font-mono text-4xl font-bold tracking-tight text-ink sm:text-5xl">Guides</h1>
      <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-ink-dim">
        Long-form, lab-first walkthroughs. Each one teaches the technique, then shows what it looks
        like to a defender: the packets, the log lines, and a detection you can write. They are
        grouped by{' '}
        <Link href="/roadmap/" className="text-red-blood underline-offset-2 hover:underline">roadmap</Link>{' '}
        stage and numbered in reading order. The cheatsheets are the quick reference; these are
        the explanation.
      </p>

      {stages.map((stage) => (
        <section key={stage.n} className="mt-16" aria-labelledby={`stage-${stage.n}`}>
          <p className="font-mono text-[10.5px] tracking-[0.24em] text-red-blood">STAGE {stage.n}</p>
          <h2 id={`stage-${stage.n}`} className="mt-2 scroll-mt-24 font-mono text-2xl font-semibold text-ink">
            {stage.title}
          </h2>

          {stage.guides.length ? (
            <ol className="mt-6 grid gap-5 md:grid-cols-2">
              {stage.guides.map((g) => (
                <li key={g.slug} className="flex">
                  <Link
                    href={`/guides/${g.slug}/`}
                    className="panel clip-corner group flex w-full flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:border-red-deep/70"
                  >
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.15em]">
                      <span className="border border-line px-2 py-0.5 text-ink-dim">GUIDE {g.order}</span>
                      <span className="border border-line px-2 py-0.5 text-ink-dim">{g.level.toUpperCase()}</span>
                      <span className="ml-auto text-ink-faint">~{g.minutes} min read</span>
                    </div>
                    <h3 className="mt-4 font-mono text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-red-blood">
                      {g.title}
                    </h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-dim">{g.summary}</p>
                    <div className="mt-5 flex items-center justify-between border-t border-line pt-4 font-mono text-[11px] text-ink-faint">
                      <span>{formatDate(g.date)}</span>
                      <span className="text-red-blood">read →</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-ink-dim">
              No written guide for this stage. The cheatsheets below cover it.
            </p>
          )}

          {stage.sheets.length || stage.attacks.length ? (
            <dl className="mt-6 space-y-3 border-l border-line pl-4 text-sm">
              {stage.attacks.length ? (
                <div>
                  <dt className="font-mono text-[10.5px] tracking-[0.22em] text-ink-faint">ATTACKS, STEP BY STEP</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1.5">
                    {stage.attacks.map((a) => (
                      <Link key={a.slug} href={`/attacks/${a.slug}/`} className="text-red-blood underline-offset-2 hover:underline">
                        {a.info.name}
                      </Link>
                    ))}
                  </dd>
                </div>
              ) : null}
              {stage.sheets.length ? (
                <div>
                  <dt className="font-mono text-[10.5px] tracking-[0.22em] text-ink-faint">CHEATSHEETS (PDF)</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1.5">
                    {stage.sheets.map((c) => (
                      <a
                        key={c.slug}
                        href={`/cheatsheets/${c.file}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-red-blood underline-offset-2 hover:underline"
                      >
                        {c.title} ↗
                      </a>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </section>
      ))}
    </div>
  );
}
