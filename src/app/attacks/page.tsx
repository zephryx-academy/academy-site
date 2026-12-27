import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';
import { Hero, Row } from '@/components/Page';
import { getAllAttacks } from '@/lib/attacks';
import { ATTACK_CATEGORIES } from '@/lib/scenes';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = buildMetadata({
  title: 'Attacks, step by step',
  description:
    'Animated, step-by-step explanations of common attacks, each backed by a real lab capture and paired with what a defender sees and the fix. Free, no login.',
  path: '/attacks/',
});

export default function AttacksPage() {
  const attacks = getAllAttacks();
  return (
    <div className="pg">
      <Hero title="Attacks, step by step">
        <p className="pg-lede">
          Short animated walk-throughs: what the attacker sends, what the application and the network do with it, what a
          defender sees in the logs at every step, and the fix.
        </p>
        <p className="mt-5">
          An attack is listed only after it was run in a lab and the requests, responses and log lines were copied from
          that run. Every page says what was checked and what was not. For the long version, see the{' '}
          <Link href="/guides/" className="pg-in">
            lessons
          </Link>
          .
        </p>
      </Hero>

      {ATTACK_CATEGORIES.map((cat) => {
        const list = attacks.filter((a) => a.info.category === cat);
        if (!list.length) return null;
        return (
          <Row key={cat} title={cat}>
            <ul className="st-items">
              {list.map((a) => (
                <li key={a.slug}>
                  <div>
                    <h3>
                      <Link href={`/attacks/${a.slug}/`}>{a.info.name}</Link>
                    </h3>
                    <p>{a.info.summary}</p>
                    <p className="st-meta">
                      {a.scene.steps.length} steps, checked in a lab {formatDate(a.scene.verified.date)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Row>
        );
      })}
    </div>
  );
}
