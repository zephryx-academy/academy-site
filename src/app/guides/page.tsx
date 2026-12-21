import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';
import { getAllGuides } from '@/lib/guides';
import { formatDate } from '@/lib/format';
import { SITE } from '@/lib/site';

export const metadata: Metadata = buildMetadata({
  title: 'Guides',
  description:
    'Written, lab-first guides that pair every offensive technique with the traffic and log trail it leaves. Free, no login.',
  path: '/guides/',
});

export default function GuidesPage() {
  const guides = getAllGuides();
  return (
    <div className="mx-auto max-w-6xl px-5 pt-32 pb-24 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.3em] text-red-blood">FREE RESOURCES</p>
      <h1 className="mt-3 font-mono text-4xl font-bold tracking-tight text-ink sm:text-5xl">Guides</h1>
      <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-ink-dim">
        Long-form, lab-first walkthroughs. Each one teaches the technique, then shows what it looks
        like to a defender: the packets, the log lines, and a detection you can write. More are
        being written, in roadmap order. The cheatsheets are the quick reference; these are the
        explanation.
      </p>

      <ul className="mt-12 grid gap-5 md:grid-cols-2">
        {guides.map((g) => (
          <li key={g.slug} className="flex">
            <Link
              href={`/guides/${g.slug}/`}
              className="panel clip-corner group flex w-full flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:border-red-deep/70"
            >
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.15em]">
                <span className="border border-line px-2 py-0.5 text-ink-dim">STAGE {g.stage}</span>
                <span className="border border-line px-2 py-0.5 text-ink-dim">{g.level.toUpperCase()}</span>
                <span className="ml-auto text-ink-faint">~{g.minutes} min read</span>
              </div>
              <h2 className="mt-4 font-mono text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-red-blood">
                {g.title}
              </h2>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-dim">{g.summary}</p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 font-mono text-[11px] text-ink-faint">
                <span>{formatDate(g.date)}</span>
                <span className="text-red-blood">read →</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
