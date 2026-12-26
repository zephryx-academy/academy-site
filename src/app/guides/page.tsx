import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';
import { Hero, Row } from '@/components/Page';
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
    <div className="pg">
      <Hero title="Guides">
        <p className="pg-lede">
          Long, hands-on lessons. Each one teaches the technique, then shows what it looks like to a defender: the
          packets, the log lines, and a detection you can write.
        </p>
        <p className="mt-5">
          In the order of the{' '}
          <Link href="/roadmap/" className="pg-in">
            roadmap
          </Link>
          . The cheatsheets are the quick reference; these are the explanation.
        </p>
      </Hero>

      {stages.map((stage) => (
        <Row key={stage.n} id={`stage-${stage.n}`} title={stage.title} sub={`Stage ${stage.n}`}>
          {stage.guides.length ? (
            <ol className="st-items">
              {stage.guides.map((g) => (
                <li key={g.slug}>
                  <div>
                    <h3>
                      <Link href={`/guides/${g.slug}/`}>{g.title}</Link>
                    </h3>
                    <p>{g.summary}</p>
                    <p className="st-meta">
                      {g.level}, about {g.minutes} min, {formatDate(g.date)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mb-6">No written guide for this stage. What is below covers it.</p>
          )}

          {stage.sheets.length || stage.attacks.length ? (
            <dl className="st-more">
              {stage.attacks.length ? (
                <>
                  <dt>Step by step</dt>
                  <dd>
                    {stage.attacks.map((a) => (
                      <Link key={a.slug} href={`/attacks/${a.slug}/`} className="pg-in">
                        {a.info.name}
                      </Link>
                    ))}
                  </dd>
                </>
              ) : null}
              {stage.sheets.length ? (
                <>
                  <dt>Cheatsheet PDF</dt>
                  <dd>
                    {stage.sheets.map((c) => (
                      <a key={c.slug} href={`/cheatsheets/${c.file}`} target="_blank" rel="noopener noreferrer" className="pg-in">
                        {c.title}
                      </a>
                    ))}
                  </dd>
                </>
              ) : null}
            </dl>
          ) : null}
        </Row>
      ))}
    </div>
  );
}
