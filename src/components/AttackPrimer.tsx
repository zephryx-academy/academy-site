import { parseInline } from '@/lib/guideMarkdown';
import { formatDate } from '@/lib/format';
import type { Primer, PrimerExample } from '@/lib/primers';
import CopyButton from './CopyButton';
import { Inlines } from './GuideBody';

/**
 * "Before you start" section for beginners. Server-rendered, no state. Every example shows the query,
 * then exactly what the database returned (rows or the error text).
 */

function Example({ e }: { e: PrimerExample }) {
  return (
    <div className="mt-3 border border-line bg-void">
      <div className="flex items-start justify-between gap-3 border-b border-line px-3 py-2">
        <code className="min-w-0 break-words font-mono text-[15px] leading-relaxed text-ink">{e.query}</code>
        <CopyButton text={e.query} />
      </div>
      {e.param ? (
        <p className="border-b border-line px-3 py-2 font-mono text-[15px] text-ink-dim">
          <span className="text-ink-dim">value passed separately: </span>
          <span className="break-words border-b-2 border-signal text-ink">{e.param}</span>
        </p>
      ) : null}
      <div className="px-3 py-2.5">
        <p className="mb-1.5 font-mono text-[15px] text-ink-dim">The database returns</p>
        {e.error ? (
          <p className="inline-block border border-red-blood px-2.5 py-1.5 font-mono text-[15px] text-red-blood">
            Error: {e.error}
          </p>
        ) : e.rows && e.rows.length > 0 ? (
          <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Rows returned">
            <table className="border-collapse font-mono text-[15px]">
              <thead>
                <tr>
                  {e.columns!.map((c) => (
                    <th key={c} scope="col" className="border border-line px-3 py-1 text-left font-normal text-ink-dim">{c}</th>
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
          <p className="font-mono text-[15px] text-ink-dim">0 rows. No error, just nothing that matches.</p>
        )}
        {e.note ? (
          <p className="mt-2 text-[16px] text-ink-dim">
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
    <section className="pg-row" aria-labelledby="primer-h">
      <header>
        <h2 id="primer-h">New to this? Start here</h2>
        <p>
          {primer.terms.length} ideas you need before “{name}”. Already know SQL?{' '}
          <a href="#walkthrough" className="pg-in">
            Skip to the walkthrough
          </a>
        </p>
      </header>
      <div className="st-text">
        <p>{primer.intro}</p>
        <ol className="mt-10 space-y-12">
          {primer.terms.map((t, i) => (
            <li key={t.term}>
              <h3>
                <span className="mr-2 text-red-blood" aria-hidden>
                  {i + 1}
                </span>
                {t.term}
              </h3>
              <p className="mt-2">
                <Inlines items={parseInline(t.meaning, 'primer')} />
              </p>
              {t.examples.map((e, k) => (
                <Example key={k} e={e} />
              ))}
            </li>
          ))}
        </ol>
        <p className="mt-10 border-t border-line pt-5 text-[15px]">
          Checked {formatDate(v.date)}. {v.env} {v.method}
        </p>
      </div>
    </section>
  );
}
