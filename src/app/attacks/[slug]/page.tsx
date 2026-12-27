import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Inlines } from '@/components/GuideBody';
import IdorLab from '@/components/IdorLab';
import AttackPrimer from '@/components/AttackPrimer';
import { Hero, Row } from '@/components/Page';
import StepScene from '@/components/StepScene';
import { getAllAttacks, getAttack } from '@/lib/attacks';
import { getGuide } from '@/lib/guides';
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

function Prose({ text }: { text: string }) {
  return (
    <div className="st-text">
      <p>
        <Inlines items={parseInline(text, 'attack')} />
      </p>
    </div>
  );
}

export default async function AttackPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = getAttack((await params).slug);
  if (!a) notFound();
  const v = a.scene.verified;

  return (
    <div className="pg">
      <Hero title={a.info.name} stage={a.guide ? getGuide(a.guide.slug)?.stage : undefined} article>
        <p className="pg-lede">{a.info.summary}</p>
        <p className="st-meta">
          <Link href="/attacks/" className="pg-in">
            All attacks
          </Link>
          , {a.info.category}, {a.scene.steps.length} steps, checked in a lab {formatDate(v.date)}
        </p>
      </Hero>

      {a.primer ? <AttackPrimer primer={a.primer} name={a.info.name} /> : null}

      <div id="walkthrough" className="scroll-mt-16">
        <StepScene scene={a.scene} headingLevel={2} wide />
      </div>

      {a.slug === 'idor' && a.guide ? <IdorLab lessonHref={a.guide.href} /> : null}

      <Row title="What the attacker does">
        <Prose text={a.info.attackerDoes} />
      </Row>
      <Row title="What the SOC sees">
        <Prose text={a.info.defenderSees} />
      </Row>
      <Row title="How to fix it">
        <Prose text={a.info.fix} />
      </Row>

      <Row
        title="How this was checked"
        sub="Real captures differ by version and environment. Treat any line here as a lab result, then confirm it in yours."
      >
        <table className="pg-table">
          <tbody>
            {[
              ['Date', formatDate(v.date)],
              ['Lab', v.env],
              ['What was run', v.method],
              ...(v.notVerified?.length ? [['Not verified', v.notVerified.join('; ')]] : []),
            ].map(([k, value]) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Row>

      {a.guide ? (
        <section className="pg-end">
          <h2>The long version, with every command</h2>
          <p>
            {a.guide.title}: {a.guide.chapter}
          </p>
          <div className="pg-actions">
            <Link href={a.guide.href} className="pg-btn">
              Open the lesson
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
