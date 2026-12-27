import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Inlines } from '@/components/GuideBody';
import IdorLab from '@/components/IdorLab';
import AttackPrimer from '@/components/AttackPrimer';
import PageTop from '@/components/PageTop';
import StepScene from '@/components/StepScene';
import { getAllAttacks, getAttack } from '@/lib/attacks';
import { formatDate } from '@/lib/format';
import { parseInline } from '@/lib/guideMarkdown';
import { buildMetadata } from '@/lib/seo';
import '../../lab.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllAttacks().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = getAttack((await params).slug);
  if (!a) return {};
  return buildMetadata({
    title: `${a.info.name}, step by step`,
    description: a.info.summary,
    path: `/attacks/${a.slug}/`,
  });
}

export default async function AttackPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = getAttack((await params).slug);
  if (!a) notFound();
  const v = a.scene.verified;

  return (
    <div className="ln ln-page">
      <PageTop
        title={a.info.name}
        above={
          <>
            <Link href="/attacks/">All attacks</Link>, {a.info.category}
          </>
        }
      >
        <p>{a.info.summary}</p>
        <p className="ln-meta">
          {a.scene.steps.length} steps, checked in a lab {formatDate(v.date)}
        </p>
      </PageTop>

      <div className="ln-main">
        {a.primer ? <AttackPrimer primer={a.primer} name={a.info.name} /> : null}

        <div id="walkthrough">
          <StepScene scene={a.scene} headingLevel={2} wide />
        </div>

        {a.slug === 'idor' && a.guide ? <IdorLab lessonHref={a.guide.href} /> : null}

        <div className="ln-grid ln-three">
          {[
            ['What the attacker does', a.info.attackerDoes],
            ['What the SOC sees', a.info.defenderSees],
            ['How to fix it', a.info.fix],
          ].map(([title, text]) => (
            <section key={title} className="ln-text">
              <h2>{title}</h2>
              <p>
                <Inlines items={parseInline(text, 'attack')} />
              </p>
            </section>
          ))}
        </div>

        <section className="ln-row">
          <header>
            <h2>How this was checked</h2>
            <p>
              Real captures differ by version and environment. Treat any line here as a lab result, then confirm it in
              yours.
            </p>
          </header>
          <dl className="ln-facts">
            {[
              ['Date', formatDate(v.date)],
              ['Lab', v.env],
              ['What was run', v.method],
              ...(v.notVerified?.length ? [['Not verified', v.notVerified.join('; ')]] : []),
            ].map(([k, value]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {a.guide ? (
          <section className="ln-own">
            <h2>The long version, with every command</h2>
            <p>
              Chapter “{a.guide.chapter}” of {a.guide.title}
            </p>
            <Link href={a.guide.href} className="ln-btn">
              Open the lesson
            </Link>
          </section>
        ) : null}
      </div>
    </div>
  );
}
