import Link from 'next/link';
import type { Block, Inline } from '@/lib/guideMarkdown';
import { SCENES } from '@/lib/scenes';
import CopyButton from './CopyButton';
import StepScene from './StepScene';

const CALLOUT_STYLE = {
  detection: { label: 'DEFENDER VIEW', box: 'border-signal/40 bg-signal/5', tag: 'text-signal' },
  warning: { label: 'SCOPE / SAFETY', box: 'border-warn/40 bg-warn/5', tag: 'text-warn' },
  lab: { label: 'LAB', box: 'border-line bg-surface', tag: 'text-ink-dim' },
} as const;

export function Inlines({ items }: { items: Inline[] }) {
  return (
    <>
      {items.map((x, i) => {
        if (x.t === 'code') {
          return (
            <code key={i} className="border border-line bg-void/70 px-1.5 py-0.5 font-mono text-[0.85em] text-ink [font-variant-ligatures:none] [overflow-wrap:anywhere]">
              {x.v}
            </code>
          );
        }
        if (x.t === 'strong') {
          return <strong key={i} className="font-semibold text-ink">{x.v}</strong>;
        }
        if (x.t === 'link') {
          const external = x.href.startsWith('https://');
          const file = /\.[a-z0-9]{2,4}$/i.test(x.href); // static files (pdf, py): plain anchor, not client routing
          return external || file ? (
            <a
              key={i}
              href={x.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-red-blood underline-offset-2 hover:underline"
            >
              {x.v}
            </a>
          ) : (
            <Link key={i} href={x.href} className="text-red-blood underline-offset-2 hover:underline">
              {x.v}
            </Link>
          );
        }
        return <span key={i}>{x.v}</span>;
      })}
    </>
  );
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'heading':
            return b.level === 2 ? (
              <h2
                key={i}
                id={b.id}
                className="mt-14 scroll-mt-36 lg:scroll-mt-28 font-mono text-2xl font-bold tracking-tight text-ink first:mt-0"
              >
                {b.text}
              </h2>
            ) : (
              <h3 key={i} id={b.id} className="mt-9 scroll-mt-36 lg:scroll-mt-28 font-mono text-lg font-semibold text-ink">
                {b.text}
              </h3>
            );
          case 'p':
            return (
              <p key={i} className="mt-4 text-[15px] leading-[1.8] text-ink-dim">
                <Inlines items={b.inline} />
              </p>
            );
          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul';
            return (
              <Tag
                key={i}
                className={`mt-4 space-y-2 pl-5 text-[15px] leading-[1.75] text-ink-dim ${
                  b.ordered ? 'list-decimal' : 'list-disc'
                } marker:text-red-blood`}
              >
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Inlines items={it} />
                  </li>
                ))}
              </Tag>
            );
          }
          case 'code':
            return (
              <div key={i} className="mt-5 border border-line bg-void/80">
                <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
                  <span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint">
                    {(b.lang || 'text').toUpperCase()}
                  </span>
                  <CopyButton text={b.code} />
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-ink [font-variant-ligatures:none]" tabIndex={0}>
                  <code>{b.code}</code>
                </pre>
              </div>
            );
          case 'table':
            return (
              <div key={i} className="mt-5 overflow-x-auto border border-line">
                <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
                  <thead className="bg-elevated font-mono text-[11px] tracking-wider text-ink-faint">
                    <tr>
                      {b.head.map((c, j) => (
                        <th key={j} scope="col" className="px-4 py-2.5 font-medium">
                          <Inlines items={c} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-ink-dim">
                    {b.rows.map((r, j) => (
                      <tr key={j} className="border-t border-line">
                        {r.map((c, k) => (
                          <td key={k} className={`px-4 py-2.5 ${k === 0 ? 'font-mono text-ink' : ''}`}>
                            <Inlines items={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'scene':
            return <StepScene key={i} scene={SCENES[b.id]} />;
          case 'callout': {
            const s = CALLOUT_STYLE[b.kind];
            return (
              <aside key={i} className={`mt-7 border p-5 ${s.box}`}>
                <p className={`font-mono text-[10.5px] tracking-[0.24em] ${s.tag}`}>{s.label}</p>
                {b.title ? <p className="mt-1.5 font-mono text-sm font-semibold text-ink">{b.title}</p> : null}
                <div className="[&>*:first-child]:mt-3">
                  <Blocks blocks={b.blocks} />
                </div>
              </aside>
            );
          }
        }
      })}
    </>
  );
}

export default function GuideBody({ blocks }: { blocks: Block[] }) {
  return (
    <div>
      <Blocks blocks={blocks} />
    </div>
  );
}
