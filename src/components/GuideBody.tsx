import Link from 'next/link';
import type React from 'react';
import type { Part } from '@/lib/chapters';
import type { Block, Inline } from '@/lib/guideMarkdown';
import { slugify } from '@/lib/guideMarkdown';
import { GLOSSARY } from '@/lib/glossary';
import { SCENES } from '@/lib/scenes';
import CopyButton from './CopyButton';
import StepScene from './StepScene';

const CALLOUT_STYLE = {
  warning: { label: 'Stay in scope', box: 'border-l-warn bg-abyss' },
  lab: { label: 'Lab', box: 'border-l-ink-faint bg-abyss' },
} as const;

/** What a code block is, in words a beginner knows. Any other fence language shows as it is. */
const CODE_LABEL: Record<string, string> = { bash: 'Command', text: 'Output', yaml: 'YAML', python: 'Python', '': 'Text' };

/**
 * Glossary auto-linking. The first time a glossary term's surface form appears
 * on a lesson page, it becomes a quiet link to its definition on /glossary/.
 * Only runs over text nodes, so code, headings and author-written links are
 * never touched; `glossSeen` keeps it to one link per term per page.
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

// One counter per rendered page gives each multiple-choice question a unique
// radio-group name, so two quizzes on a page never share a selection. Reset
// where glossSeen is, since the static export renders one page at a time.
let quizSeq = 0;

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
        className="ln-term"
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
            <code key={i} className="border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.87em] text-ink [font-variant-ligatures:none] [overflow-wrap:anywhere]">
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
            >
              {x.v}
            </a>
          ) : (
            <Link key={i} href={x.href}>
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
          case 'p':
            return (
              <p key={i} className="mt-4">
                <Inlines items={b.inline} />
              </p>
            );
          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul';
            return (
              <Tag
                key={i}
                className={`mt-4 space-y-2 pl-6 text-ink-dim ${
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
              <div key={i} className="ln-code" data-kind={b.lang === 'bash' ? 'command' : undefined}>
                <div>
                  <span>{CODE_LABEL[b.lang] ?? b.lang}</span>
                  <CopyButton text={b.code} />
                </div>
                <pre tabIndex={0}>
                  <code>{b.code}</code>
                </pre>
              </div>
            );
          case 'table':
            return (
              <div key={i} className="mt-5 overflow-x-auto border border-line" tabIndex={0} role="group" aria-label="Table">
                <table className="w-full min-w-[32rem] border-collapse text-left text-[16px] leading-relaxed">
                  <thead className="bg-abyss font-mono text-[15px] text-ink-dim">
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
            // Multiple-choice: radios + CSS `:has()` do the whole thing, so it
            // marks right/wrong and reveals the answer with no JavaScript, no
            // account and full keyboard support — same posture as the <details>
            // self-check below.
            if (b.choices) {
              const group = `ln-q${quizSeq++}`;
              return (
                <section key={i} className="ln-quiz">
                  <p className="ln-quiz-q">
                    <Inlines items={b.prompt} />
                  </p>
                  {b.cmd ? (
                    <pre className="mt-4 overflow-x-auto border border-line bg-abyss p-3 font-mono text-[15px] leading-relaxed text-ink [font-variant-ligatures:none]" tabIndex={0}>
                      <code>{b.cmd}</code>
                    </pre>
                  ) : null}
                  <div className="ln-opts" role="radiogroup" aria-label="Answer options">
                    {b.choices.map((c, j) => (
                      <label key={j} className="ln-opt" data-correct={c.correct ? '' : undefined}>
                        <input type="radio" name={group} />
                        <span className="ln-opt-text">
                          <Inlines items={c.text} />
                        </span>
                        <span className="ln-opt-tag" aria-hidden />
                      </label>
                    ))}
                  </div>
                  <details className="group mt-3">
                    <summary className="inline-flex w-fit cursor-pointer select-none list-none border border-ink-faint min-h-11 items-center px-4 py-2 font-mono text-[15px] text-ink marker:content-none hover:border-ink group-open:border-warn [&::-webkit-details-marker]:hidden">
                      <span className="group-open:hidden">Show hint</span>
                      <span className="hidden group-open:inline">Hide hint</span>
                    </summary>
                    <div className="mt-3 border border-line border-l-[3px] border-l-warn p-4 text-ink-dim">
                      <Inlines items={b.hint} />
                    </div>
                  </details>
                  <div className="ln-quiz-ans">
                    <Inlines items={b.answer} />
                  </div>
                </section>
              );
            }
            // Reveal is a native <details>, so hint and answer open and close
            // with no JavaScript, no account, and full keyboard support.
            return (
              <section key={i} className="mt-5 border border-line bg-abyss p-6">
                <p className="font-semibold">
                  <Inlines items={b.prompt} />
                </p>
                {b.cmd ? (
                  <pre className="mt-4 overflow-x-auto border border-line bg-abyss p-3 font-mono text-[15px] leading-relaxed text-ink [font-variant-ligatures:none]" tabIndex={0}>
                    <code>{b.cmd}</code>
                  </pre>
                ) : null}
                <details className="group mt-4">
                  <summary className="inline-flex w-fit cursor-pointer select-none list-none border border-ink-faint min-h-11 items-center px-4 py-2 font-mono text-[15px] text-ink marker:content-none hover:border-ink group-open:border-warn [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Show hint</span>
                    <span className="hidden group-open:inline">Hide hint</span>
                  </summary>
                  <div className="mt-3 border border-line border-l-[3px] border-l-warn p-4 text-ink-dim">
                    <Inlines items={b.hint} />
                  </div>
                </details>
                <details className="group mt-3">
                  <summary className="inline-flex w-fit cursor-pointer select-none list-none border border-ink-faint min-h-11 items-center px-4 py-2 font-mono text-[15px] text-ink marker:content-none hover:border-ink group-open:border-signal [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Show answer</span>
                    <span className="hidden group-open:inline">Hide answer</span>
                  </summary>
                  <div className="mt-3 border border-line border-l-[3px] border-l-signal p-4 text-ink-dim">
                    <Inlines items={b.answer} />
                  </div>
                </details>
              </section>
            );
          case 'callout': {
            // A log trail is a part of its own, see chapters.ts.
            if (b.kind === 'detection') throw new Error('A :::detection block belongs in a chapter, not in a guide intro.');
            const s = CALLOUT_STYLE[b.kind];
            return (
              <aside key={i} className={`mt-8 border border-l-[3px] border-line p-6 ${s.box}`}>
                <h2>{b.title || s.label}</h2>
                <div className="[&>*:first-child]:mt-3">
                  <Blocks blocks={b.blocks} />
                </div>
              </aside>
            );
          }
          case 'heading':
          case 'do':
            return null; // these cut a chapter into parts, see chapters.ts
        }
      })}
    </>
  );
}

/** A guide's text outside its chapters. */
export default function GuideBody({ blocks }: { blocks: Block[] }) {
  // One page renders at a time in the static export; reset the per-page state.
  glossSeen.clear();
  quizSeq = 0;
  return (
    <div className="ln-text">
      <Blocks blocks={blocks} />
    </div>
  );
}

/** One chapter: its parts, numbered when there is more than one. */
export function ChapterBody({ parts }: { parts: Part[] }) {
  glossSeen.clear();
  quizSeq = 0;
  const named = parts.filter((p) => p.title);
  return (
    <>
      {parts.map((p) => (
        <section key={p.id} className="ln-part" aria-labelledby={p.title ? p.id : undefined}>
          {p.title ? (
            <h2 id={p.id}>
              {named.length > 1 ? <span aria-hidden>{named.indexOf(p) + 1}</span> : null}
              {p.title}
            </h2>
          ) : null}
          {p.sub ? <p className="ln-meta">{p.sub}</p> : null}
          <div className="ln-text">
            <Blocks blocks={p.blocks} />
          </div>
        </section>
      ))}
    </>
  );
}
