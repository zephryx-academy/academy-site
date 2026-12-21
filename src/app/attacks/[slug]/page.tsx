import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Inlines } from '@/components/GuideBody';
import AttackPrimer from '@/components/AttackPrimer';
import StepScene from '@/components/StepScene';
import { getAllAttacks, getAttack } from '@/lib/attacks';
import { formatDate } from '@/lib/format';
import { parseInline } from '@/lib/guideMarkdown';
import { buildMetadata } from '@/lib/seo';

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

function Section({ title, tag, text }: { title: string; tag?: string; text: string }) {
  return (
    <section className="mt-10">
      <h2 className="font-mono text-lg font-semibold text-ink">
        {tag ? <span className="mr-2 text-[10.5px] tracking-[0.22em] text-red-blood">{tag}</span> : null}
        {title}
      </h2>
      <p className="mt-3 max-w-3xl text-[15px] leading-[1.8] text-ink-dim">
        <Inlines items={parseInline(text, 'attack')} />
      </p>
    </section>
  );
}

export default async function AttackPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = getAttack((await params).slug);
  if (!a) notFound();
  const v = a.scene.verified;

  return (
    <div className="mx-auto max-w-6xl px-5 pt-28 pb-20 sm:px-8">
      <nav aria-label="Breadcrumb" className="font-mono text-xs text-ink-faint">
        <Link href="/attacks/" className="hover:text-red-blood">attacks</Link>
        <span aria-hidden> / </span>
        <span className="text-ink-dim">{a.slug}</span>
      </nav>

      <header className="mt-6 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.15em]">
          <span className="border border-line px-2 py-0.5 text-ink-dim">{a.info.category.toUpperCase()}</span>
          <span className="border border-line px-2 py-0.5 text-ink-dim">{a.scene.steps.length} STEPS</span>
          <span className="border border-line px-2 py-0.5 text-ink-dim">LAB-VERIFIED {formatDate(v.date).toUpperCase()}</span>
        </div>
        <h1 className="mt-4 font-mono text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">{a.info.name}</h1>
        <p className="mt-4 text-base leading-relaxed text-ink-dim">{a.info.summary}</p>
      </header>

      {a.primer ? <AttackPrimer primer={a.primer} name={a.info.name} /> : null}

      <div id="walkthrough" className="mt-8 scroll-mt-24">
        <StepScene scene={a.scene} headingLevel={2} />
      </div>

      <Section tag="ATTACKER" title="What the attacker does" text={a.info.attackerDoes} />
      <Section tag="DEFENDER" title="What the SOC sees" text={a.info.defenderSees} />
      <Section tag="FIX" title="How to fix it" text={a.info.fix} />

      <section className="mt-12 max-w-3xl border border-line bg-surface p-5" aria-labelledby="verification">
        <h2 id="verification" className="font-mono text-[10.5px] tracking-[0.22em] text-ink-faint">HOW THIS WAS CHECKED</h2>
        <dl className="mt-3 space-y-2 text-[14px] leading-relaxed text-ink-dim">
          <div>
            <dt className="inline font-mono text-xs text-ink">Date: </dt>
            <dd className="inline">{formatDate(v.date)}</dd>
          </div>
          <div>
            <dt className="inline font-mono text-xs text-ink">Lab: </dt>
            <dd className="inline">{v.env}</dd>
          </div>
          <div>
            <dt className="inline font-mono text-xs text-ink">What was run: </dt>
            <dd className="inline">{v.method}</dd>
          </div>
          {v.notVerified?.length ? (
            <div>
              <dt className="inline font-mono text-xs text-ink">Not verified: </dt>
              <dd className="inline">{v.notVerified.join('; ')}</dd>
            </div>
          ) : null}
        </dl>
        <p className="mt-3 font-mono text-[11px] text-ink-faint">
          Found a mistake? Real captures differ by version and environment. Treat any line here as a lab result, then
          confirm it in yours.
        </p>
      </section>

      {a.guide ? (
        <p className="mt-8 font-mono text-sm">
          <Link href={`/guides/${a.guide.slug}/#${a.guide.heading}`} className="text-red-blood hover:underline">
            Long version, with every command: {a.guide.title} → {a.guide.headingText}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
