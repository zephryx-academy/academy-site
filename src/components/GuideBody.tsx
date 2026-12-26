import Link from 'next/link';
import type React from 'react';
import type { Block, Inline } from '@/lib/guideMarkdown';
import { slugify } from '@/lib/guideMarkdown';
import { GLOSSARY } from '@/lib/glossary';
import { SCENES } from '@/lib/scenes';
import CopyButton from './CopyButton';
import StepScene from './StepScene';

const CALLOUT_STYLE = {
  detection: { label: 'DEFENDER VIEW', box: 'border-signal/40 bg-signal/5', tag: 'text-signal' },
  warning: { label: 'SCOPE / SAFETY', box: 'border-warn/40 bg-warn/5', tag: 'text-warn' },
  lab: { label: 'LAB', box: 'border-line bg-surface', tag: 'text-ink-dim' },
} as const;


/**
 * Glossary auto-linking. The first time a glossary term's surface form appears
 * in a guide's prose, it becomes a quiet link to its definition on /glossary/.
 * Only runs over text nodes, so code, headings and author-written links are
 * never touched; `glossSeen` keeps it to one link per term per guide.
 *
 * "C2 (Command and Control)" is reachable as "C2" or the spelled-out form; the
 * parenthetical itself is never matched. Surfaces are matched longest-first so
 * "Kerberos" never chops into "Kerberoasting".
 */
const escRe = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function glossarySurfaces(term: string): string[] {
  const m = term.match(/^(.*?)\s*\(([^)]+)\)$/);
  const forms = m ? [m[1].trim(), m[2].trim()] : [term.trim()];
  return forms.filter((f) => f.length >= 2 && !/^(the|and|of)$/i.test(f));
}
type GlossHit = { slug: string; def: string };
const GLOSS_LOOKUP = new Map<string, GlossHit>();
for (const g of GLOSSARY)
  for (const f of glossarySurfaces(g.term))
    if (!GLOSS_LOOKUP.has(f.toLowerCase()))
      GLOSS_LOOKUP.set(f.toLowerCase(), { slug: slugify(g.term), def: g.definition });
const GLOSS_RE = new RegExp(
  '\\b(' + [...GLOSS_LOOKUP.keys()].sort((a, b) => b.length - a.length).map(escRe).join('|') + ')\\b',
  'gi',
);
const glossSeen = new Set<string>();

function linkGlossary(text: string, keyBase: string): React.ReactNode {
  GLOSS_RE.lastIndex = 0;
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = GLOSS_RE.exec(text))) {
    const hit = GLOSS_LOOKUP.get(m[0].toLowerCase());
    if (!hit || glossSeen.has(hit.slug)) continue;
    glossSeen.add(hit.slug);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <Link
        key={`${keyBase}-${m.index}`}
        href={`/glossary/#${hit.slug}`}
        title={hit.def}
        className="cursor-help border-b border-dotted border-ink-faint/70 text-ink underline-offset-4 transition-colors hover:border-red-blood hover:text-red-blood"
      >
        {m[0]}
      </Link>,
    );
    last = m.index + m[0].length;
  }
  if (out.length === 0) return text;
  if (last < text.length) out.push(text.slice(last));
  return out;
}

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
        return <span key={i}>{linkGlossary(x.v, String(i))}</span>;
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
          case 'question':
            // Reveal is a native <details>, so hint and answer open and close
            // with no JavaScript, no account, and full keyboard support.
            return (
              <section key={i} className="mt-7 border border-line border-l-[3px] border-l-red-core bg-abyss p-6">
                <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-ink-faint">
                  <span className="inline-block h-[7px] w-[7px] bg-red-core" aria-hidden />
                  CHECK YOURSELF
                </p>
                <p className="mt-3 text-[17px] font-semibold leading-relaxed text-ink">
                  <Inlines items={b.prompt} />
                </p>
                {b.cmd ? (
                  <pre className="mt-4 overflow-x-auto border border-line bg-void/80 p-3 font-mono text-[13px] leading-relaxed text-ink [font-variant-ligatures:none]" tabIndex={0}>
                    <code>{b.cmd}</code>
                  </pre>
                ) : null}
                <details className="group mt-4">
                  <summary className="inline-flex w-fit cursor-pointer select-none list-none border border-ink-faint px-4 py-2 font-mono text-[13px] text-ink marker:content-none hover:border-ink group-open:border-warn group-open:text-warn [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Show hint</span>
                    <span className="hidden group-open:inline">Hide hint</span>
                  </summary>
                  <div className="mt-3 border border-line border-l-[3px] border-l-warn p-4 text-[15px] leading-[1.7] text-ink-dim">
                    <Inlines items={b.hint} />
                  </div>
                </details>
                <details className="group mt-3">
                  <summary className="inline-flex w-fit cursor-pointer select-none list-none border border-ink-faint px-4 py-2 font-mono text-[13px] text-ink marker:content-none hover:border-ink group-open:border-signal group-open:text-signal [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Show answer</span>
                    <span className="hidden group-open:inline">Hide answer</span>
                  </summary>
                  <div className="mt-3 border border-line border-l-[3px] border-l-signal p-4 text-[15px] leading-[1.7] text-ink-dim">
                    <Inlines items={b.answer} />
                  </div>
                </details>
              </section>
            );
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
  // One guide renders at a time in the static export; reset the per-guide state.
  glossSeen.clear();
  return (
    <div>
      <Blocks blocks={blocks} />
    </div>
  );
}
