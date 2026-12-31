/**
 * Pure parser for the small Markdown subset guides are written in. No Node
 * built-ins, no HTML output: it produces a typed block tree that components
 * render as React elements, so there is no raw-HTML injection path at all.
 *
 * Anything outside the subset throws. The build is the validator.
 *
 * Supported: ## / ### headings, paragraphs, - and 1. lists, fenced code,
 * tables (cells may escape a pipe as \|), one level of `:::kind Title`
 * callouts, `::scene <id>` on its own line to embed a step-through scene
 * from src/lib/scenes.ts (unknown id throws), `::do` on its own line where a
 * chapter goes from reading to hands-on (see chapters.ts), and a `:::question` block
 * (prompt, then optional `--cmd`, optional `--choices` to make it multiple-choice,
 * and required `--hint` / `--answer` sections, then `:::`). A `--choices` section is
 * 2–4 lines of `- [ ] wrong` / `- [x] correct`, exactly one correct. Inline: `code`,
 * **bold**, [text](href) where href is a site path or https URL.
 *
 * A heading may end in `{#some-id}`. That id is its anchor, so an old link keeps
 * working after the words in the heading change.
 */

import { SCENES } from './scenes';

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  | { t: 'strong'; v: string }
  | { t: 'link'; href: string; v: string };

export const CALLOUT_KINDS = ['detection', 'warning', 'lab'] as const;
export type CalloutKind = (typeof CALLOUT_KINDS)[number];

export type Block =
  | { type: 'heading'; level: 2 | 3; text: string; id: string }
  | { type: 'p'; inline: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
  | { type: 'code'; lang: string; code: string }
  | { type: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { type: 'callout'; kind: CalloutKind; title: string; blocks: Block[] }
  | { type: 'scene'; id: string }
  | { type: 'do' }
  | {
      type: 'question';
      prompt: Inline[];
      cmd?: string;
      hint: Inline[];
      answer: Inline[];
      /** When present, the question is multiple-choice: 2–4 options, exactly one correct. */
      choices?: { text: Inline[]; correct: boolean }[];
    };

const LINK_OK = /^(\/[A-Za-z0-9\-_./#]*|https:\/\/[^\s)]+)$/;
const INLINE_RE = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))/g;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseInline(src: string, where: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of src.matchAll(INLINE_RE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ t: 'text', v: src.slice(last, idx) });
    const tok = m[0];
    if (tok.startsWith('`')) {
      out.push({ t: 'code', v: tok.slice(1, -1) });
    } else if (tok.startsWith('**')) {
      out.push({ t: 'strong', v: tok.slice(2, -2) });
    } else {
      const lm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok);
      if (!lm || !LINK_OK.test(lm[2])) {
        throw new Error(`${where}: link target "${lm?.[2] ?? tok}" must be a site path or https URL.`);
      }
      out.push({ t: 'link', href: lm[2], v: lm[1] });
    }
    last = idx + tok.length;
  }
  if (last < src.length) out.push({ t: 'text', v: src.slice(last) });
  return out;
}

function splitRow(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '\\' && body[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (body[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += body[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

export function parseGuide(body: string, where: string): Block[] {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const ids = new Set<string>();
  let i = 0;

  const parseBlocks = (inCallout: boolean): Block[] => {
    const blocks: Block[] = [];
    while (i < lines.length) {
      const line = lines[i];

      if (line.trim() === '') {
        i++;
        continue;
      }

      // scene embed: single line, no closing marker
      if (line.startsWith('::scene')) {
        const sm = /^::scene\s+([a-z0-9-]+)$/.exec(line.trim());
        if (!sm) throw new Error(`${where}:${i + 1}: expected "::scene <id>", got "${line.trim()}".`);
        if (inCallout) throw new Error(`${where}:${i + 1}: scenes cannot go inside callouts.`);
        if (!Object.prototype.hasOwnProperty.call(SCENES, sm[1])) {
          throw new Error(`${where}:${i + 1}: unknown scene "${sm[1]}". Known: ${Object.keys(SCENES).join(', ')}.`);
        }
        blocks.push({ type: 'scene', id: sm[1] });
        i++;
        continue;
      }
      if (line.trim() === '::do') {
        if (inCallout) throw new Error(`${where}:${i + 1}: "::do" cannot go inside a callout.`);
        blocks.push({ type: 'do' });
        i++;
        continue;
      }

      // callout open / close
      if (line.startsWith(':::')) {
        if (line.trim() === ':::') {
          if (!inCallout) throw new Error(`${where}:${i + 1}: stray ":::".`);
          i++;
          return blocks;
        }
        if (inCallout) throw new Error(`${where}:${i + 1}: callouts cannot be nested.`);

        // question block: prompt, then --cmd / --hint / --answer sections, then :::
        if (/^:::question\b/.test(line.trim())) {
          const at = i + 1;
          i++;
          const bins: Record<string, string[]> = { prompt: [], cmd: [], hint: [], answer: [], choices: [] };
          let cur = 'prompt';
          while (i < lines.length && lines[i].trim() !== ':::') {
            const mk = /^--(cmd|hint|answer|choices)\s*$/.exec(lines[i].trim());
            if (mk) {
              cur = mk[1];
            } else {
              bins[cur].push(lines[i]);
            }
            i++;
          }
          if (i >= lines.length) throw new Error(`${where}:${at}: unclosed ":::question".`);
          i++;
          const joinText = (xs: string[]) => xs.map((s) => s.trim()).filter(Boolean).join(' ');
          const prompt = joinText(bins.prompt);
          const hint = joinText(bins.hint);
          const answer = joinText(bins.answer);
          const cmd = bins.cmd.join('\n').replace(/^\n+|\n+$/g, '');
          // Optional multiple-choice: lines like "- [ ] wrong" / "- [x] correct".
          let choices: { text: Inline[]; correct: boolean }[] | undefined;
          const choiceLines = bins.choices.map((s) => s.trim()).filter(Boolean);
          if (choiceLines.length) {
            choices = choiceLines.map((t) => {
              const cm = /^-\s+\[([ xX])\]\s+(.+)$/.exec(t);
              if (!cm) throw new Error(`${where}:${at}: a choice must be "- [ ] text" or "- [x] text", got "${t}".`);
              return { text: parseInline(cm[2].trim(), where), correct: cm[1].toLowerCase() === 'x' };
            });
            if (choices.length < 2 || choices.length > 4) {
              throw new Error(`${where}:${at}: a multiple-choice question needs 2 to 4 options, found ${choices.length}.`);
            }
            const correctN = choices.filter((c) => c.correct).length;
            if (correctN !== 1) {
              throw new Error(`${where}:${at}: a multiple-choice question needs exactly one correct option, found ${correctN}.`);
            }
          }
          if (!prompt) throw new Error(`${where}:${at}: a question needs prompt text before the first marker.`);
          if (!hint) throw new Error(`${where}:${at}: a question needs a "--hint" section.`);
          if (!answer) throw new Error(`${where}:${at}: a question needs an "--answer" section.`);
          blocks.push({
            type: 'question',
            prompt: parseInline(prompt, where),
            cmd: cmd || undefined,
            hint: parseInline(hint, where),
            answer: parseInline(answer, where),
            choices,
          });
          continue;
        }

        const m = /^:::(\w+)(?:\s+(.+))?$/.exec(line.trim());
        if (!m || !(CALLOUT_KINDS as readonly string[]).includes(m[1])) {
          throw new Error(`${where}:${i + 1}: unknown callout "${line.trim()}".`);
        }
        i++;
        const inner = parseBlocks(true);
        blocks.push({ type: 'callout', kind: m[1] as CalloutKind, title: m[2] ?? '', blocks: inner });
        continue;
      }

      // fenced code
      if (line.startsWith('```')) {
        const lang = line.slice(3).trim();
        const start = i + 1;
        i++;
        const code: string[] = [];
        while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
        if (i >= lines.length) throw new Error(`${where}:${start}: unclosed code fence.`);
        i++;
        blocks.push({ type: 'code', lang, code: code.join('\n') });
        continue;
      }

      // headings
      const h = /^(#{1,6})\s+(.+)$/.exec(line);
      if (h) {
        if (h[1].length !== 2 && h[1].length !== 3) {
          throw new Error(`${where}:${i + 1}: use only ## and ### headings (the page title is the h1).`);
        }
        if (inCallout) throw new Error(`${where}:${i + 1}: no headings inside callouts.`);
        const named = /^(.+?)\s+\{#([a-z0-9-]+)\}$/.exec(h[2].trim());
        const text = named ? named[1] : h[2].trim();
        const id = named ? named[2] : slugify(text);
        if (!id || ids.has(id)) throw new Error(`${where}:${i + 1}: duplicate or empty heading id "${id}".`);
        ids.add(id);
        blocks.push({ type: 'heading', level: h[1].length as 2 | 3, text, id });
        i++;
        continue;
      }

      // table
      if (line.trimStart().startsWith('|')) {
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trimStart().startsWith('|')) rows.push(splitRow(lines[i++]));
        if (rows.length < 2 || !rows[1].every((c) => /^:?-{3,}:?$/.test(c))) {
          throw new Error(`${where}: table needs a header row and a --- separator row.`);
        }
        const width = rows[0].length;
        if (rows.some((r) => r.length !== width)) {
          throw new Error(`${where}: table rows must all have ${width} cells.`);
        }
        blocks.push({
          type: 'table',
          head: rows[0].map((c) => parseInline(c, where)),
          rows: rows.slice(2).map((r) => r.map((c) => parseInline(c, where))),
        });
        continue;
      }

      // lists
      const ul = /^- (.+)$/.exec(line);
      const ol = /^\d+\. (.+)$/.exec(line);
      if (ul || ol) {
        const ordered = Boolean(ol);
        const re = ordered ? /^\d+\. (.+)$/ : /^- (.+)$/;
        const items: Inline[][] = [];
        while (i < lines.length) {
          const m = re.exec(lines[i]);
          if (!m) break;
          items.push(parseInline(m[1], where));
          i++;
        }
        blocks.push({ type: 'list', ordered, items });
        continue;
      }

      // paragraph: consume until blank line or a construct that starts a new block
      const para: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !lines[i].startsWith(':::') &&
        !/^::[a-z]/.test(lines[i]) &&
        !lines[i].startsWith('```') &&
        !/^#{1,6}\s/.test(lines[i]) &&
        !lines[i].trimStart().startsWith('|') &&
        !/^(- |\d+\. )/.test(lines[i])
      ) {
        para.push(lines[i++].trim());
      }
      blocks.push({ type: 'p', inline: parseInline(para.join(' '), where) });
    }
    if (inCallout) throw new Error(`${where}: unclosed ":::" callout.`);
    return blocks;
  };

  return parseBlocks(false);
}

/** Plain-text word count for reading-time, ignoring code blocks. */
export function countWords(blocks: Block[]): number {
  const inl = (xs: Inline[]) => xs.reduce((n, x) => n + x.v.split(/\s+/).filter(Boolean).length, 0);
  let n = 0;
  for (const b of blocks) {
    if (b.type === 'p') n += inl(b.inline);
    else if (b.type === 'heading') n += b.text.split(/\s+/).length;
    else if (b.type === 'list') n += b.items.reduce((s, it) => s + inl(it), 0);
    else if (b.type === 'table') n += [...b.head, ...b.rows.flat()].reduce((s, c) => s + inl(c), 0);
    else if (b.type === 'callout') n += countWords(b.blocks);
    else if (b.type === 'question')
      n += inl(b.prompt) + inl(b.hint) + inl(b.answer) + (b.choices ? b.choices.reduce((s, c) => s + inl(c.text), 0) : 0);
  }
  return n;
}
