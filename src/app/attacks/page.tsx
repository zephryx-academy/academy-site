import type { Metadata } from 'next';
import Link from 'next/link';
import Art from '@/components/Art';
import PageTop from '@/components/PageTop';
import { getAllAttacks } from '@/lib/attacks';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Attacks, step by step',
  description:
    'Animated, step-by-step explanations of common attacks, each backed by a real lab capture and paired with what a defender sees and the fix. Free, no login.',
  path: '/attacks/',
});

export default function AttacksPage() {
  return (
    <div className="ln ln-page">
      <PageTop title="Attacks, step by step">
        <p>
          Short animated walk-throughs: what the attacker sends, what the application and the network do with it, what a
          defender sees in the logs at every step, and the fix.
        </p>
      </PageTop>
      <div className="ln-main">
        <ul className="ln-grid ln-grid--two">
          {getAllAttacks().map((a) => (
            <li key={a.slug}>
              <Link href={`/attacks/${a.slug}/`} className="ln-card">
                <Art name={a.slug} />
                <span className="ln-card-text">
                  <strong>{a.info.name}</strong>
                  <span>{a.info.summary}</span>
                  <span className="ln-card-foot">
                    <span>
                      {a.info.category}, {a.scene.steps.length} steps
                    </span>
                    <b>Open</b>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="ln-note">
          An attack is listed only after it was run in a lab and the requests, responses and log lines were copied from
          that run. Every page says what was checked and what was not. For the long version, see the{' '}
          <Link href="/guides/">lessons</Link>.
        </p>
      </div>
    </div>
  );
}
