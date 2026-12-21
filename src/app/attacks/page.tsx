import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';
import { getAllAttacks } from '@/lib/attacks';
import { ATTACK_CATEGORIES } from '@/lib/scenes';
import { formatDate } from '@/lib/format';
import { SITE } from '@/lib/site';

export const metadata: Metadata = buildMetadata({
  title: 'Attacks, step by step',
  description:
    'Animated, step-by-step explanations of common attacks, each backed by a real lab capture and paired with what a defender sees and the fix. Free, no login.',
  path: '/attacks/',
});

export default function AttacksPage() {
  const attacks = getAllAttacks();
  return (
    <div className="mx-auto max-w-6xl px-5 pt-32 pb-24 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.3em] text-red-blood">FREE RESOURCES</p>
      <h1 className="mt-3 font-mono text-4xl font-bold tracking-tight text-ink sm:text-5xl">Attacks, step by step</h1>
      <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-ink-dim">
        Each attack is a short animated walk-through: what the attacker sends, what the application and the network do with
        it, what a defender sees in the logs at every step, and the fix. Nothing here is a placeholder. An attack is listed
        only after it was run in a lab and the requests, responses and log lines were copied from that run, and every
        page says what was checked and what was not.
      </p>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-dim">
        The list is short on purpose and grows one verified attack at a time. For the long, hands-on version see the{' '}
        <Link href="/guides/" className="text-red-blood underline-offset-2 hover:underline">guides</Link>.
      </p>

      {ATTACK_CATEGORIES.map((cat) => {
        const list = attacks.filter((a) => a.info.category === cat);
        if (!list.length) return null;
        return (
          <section key={cat} className="mt-14" aria-labelledby={`cat-${cat}`}>
            <h2 id={`cat-${cat}`} className="font-mono text-xs tracking-[0.25em] text-ink-faint">
              {cat.toUpperCase()}
            </h2>
            <ul className="mt-5 grid gap-5 md:grid-cols-2">
              {list.map((a) => (
                <li key={a.slug} className="flex">
                  <Link
                    href={`/attacks/${a.slug}/`}
                    className="panel clip-corner group flex w-full flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:border-red-deep/70"
                  >
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.15em]">
                      <span className="border border-line px-2 py-0.5 text-ink-dim">{a.scene.steps.length} STEPS</span>
                      <span className="border border-line px-2 py-0.5 text-ink-dim">LAB-VERIFIED</span>
                    </div>
                    <h3 className="mt-4 font-mono text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-red-blood">
                      {a.info.name}
                    </h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-dim">{a.info.summary}</p>
                    <div className="mt-5 flex items-center justify-between border-t border-line pt-4 font-mono text-[11px] text-ink-faint">
                      <span>checked {formatDate(a.scene.verified.date)}</span>
                      <span className="text-red-blood">watch →</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
