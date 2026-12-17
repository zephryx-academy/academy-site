import { parseInline } from '@/lib/guideMarkdown';
import { formatDate } from '@/lib/format';
import type { Primer, PrimerExample } from '@/lib/primers';
import CopyButton from './CopyButton';
import { Inlines } from './GuideBody';

/**
 * "Before you start" block for beginners. Server-rendered, no state: a plain
 * <details> so it works without JavaScript. Every example shows the query,
 * then exactly what the database returned (rows or the error text).
 */

function Example({ e }: { e: PrimerExample }) {
  return (
    <div className="mt-3 border border-line bg-void">
      <div className="flex items-start justify-between gap-3 border-b border-line px-3 py-2">
        <code className="min-w-0 break-words font-mono text-[12.5px] leading-relaxed text-ink">{e.query}</code>
        <CopyButton text={e.query} />
      </div>
      {e.param ? (
        <p className="border-b border-line px-3 py-2 font-mono text-[12px] text-ink-dim">
          <span className="text-ink-faint">value passed separately: </span>
          <span className="break-words border-b-2 border-signal text-ink">{e.param}</span>
        </p>
      ) : null}
      <div className="px-3 py-2.5">
        <p className="mb-1.5 font-mono text-[10px] tracking-[0.18em] text-ink-faint">THE DATABASE RETURNS</p>
        {e.error ? (
          <p className="inline-block border border-red-blood px-2.5 py-1.5 font-mono text-[12.5px] text-red-blood">
            Error: {e.error}
          </p>
        ) : e.rows && e.rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="border-collapse font-mono text-[12.5px]">
              <thead>
                <tr>
                  {e.columns!.map((c) => (
                    <th key={c} scope="col" className="border border-line px-3 py-1 text-left font-normal text-ink-faint">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {e.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td key={j} className="border border-line px-3 py-1 text-ink">{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="font-mono text-[12.5px] text-ink-dim">0 rows. No error, just nothing that matches.</p>
        )}
        {e.note ? (
          <p className="mt-2 text-[13px] text-ink-dim">
            <Inlines items={parseInline(e.note, 'primer')} />
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default function AttackPrimer({ primer, name }: { primer: Primer; name: string }) {
  const v = primer.verified;
  return (
    <section className="mt-8 border border-line bg-surface" aria-labelledby="primer-h">
      <p className="border-b border-line px-5 py-2 font-mono text-[11px] text-ink-faint">
        Already know SQL? <a href="#walkthrough" className="text-red-blood hover:underline">Skip to the walkthrough ↓</a>
      </p>
      <details open>
        <summary className="cursor-pointer list-none px-5 py-4">
          <span className="font-mono text-[10.5px] tracking-[0.22em] text-red-blood">NEW TO THIS? START HERE</span>
          <span id="primer-h" className="mt-1 block font-mono text-lg font-semibold text-ink">
            {primer.terms.length} ideas you need before “{name}”
          </span>
          <span className="mt-1 block text-[14px] text-ink-dim">
            Read once, top to bottom. You can fold this away when you are done.
          </span>
        </summary>
        <div className="border-t border-line px-5 pb-6 pt-4">
          <p className="max-w-3xl text-[15px] leading-[1.8] text-ink-dim">{primer.intro}</p>
          <ol className="mt-6 space-y-8">
            {primer.terms.map((t, i) => (
              <li key={t.term} className="max-w-3xl">
                <h3 className="font-mono text-[15px] font-semibold text-ink">
                  <span className="mr-2 inline-grid h-6 w-6 place-items-center bg-red-blood text-[12px] text-white" aria-hidden>
                    {i + 1}
                  </span>
                  {t.term}
                </h3>
                <p className="mt-2 text-[15px] leading-[1.8] text-ink-dim">
                  <Inlines items={parseInline(t.meaning, 'primer')} />
                </p>
                {t.examples.map((e, k) => (
                  <Example key={k} e={e} />
                ))}
              </li>
            ))}
          </ol>
          <p className="mt-8 max-w-3xl font-mono text-[11px] leading-relaxed text-ink-faint">
            Checked {formatDate(v.date)}. {v.env} {v.method}
          </p>
        </div>
      </details>
    </section>
  );
}
