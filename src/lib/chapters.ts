import { slugify, type Block, type Inline } from './guideMarkdown';

/**
 * Cuts one guide into chapters, one for each `##` heading, and each chapter into
 * the parts a lesson page shows:
 *
 * - `::do` splits "Understand it" from "Do it"
 * - a `:::detection` callout is "Find your trail"
 * - `:::question` blocks are "Check yourself"
 * - a `###` heading starts a part with its own name
 *
 * A chapter only gets the parts its text really has. Nothing is added to fill a gap.
 */
export type Part = { id: string; title: string | null; sub?: string; blocks: Block[] };

export type Chapter = {
  /** Last piece of the address, made from the title. */
  slug: string;
  title: string;
  /** The heading's id from when the whole guide was one page. Old links use it. */
  anchor: string;
  parts: Part[];
};

export type SplitGuide = {
  intro: Block[];
  chapters: Chapter[];
  notCovered: Block[];
  next: Block[];
};

/** These two close a guide. They are not chapters. */
const NOT_COVERED = 'What this guide does not cover';
const NEXT = 'What to do next';

function toParts(blocks: Block[], where: string): Part[] {
  const parts: Part[] = [{ id: '', title: null, blocks: [] }];
  // After these two only a heading may follow, or the text would sit under the wrong name.
  let closed = false;
  const open = (id: string, title: string, sub?: string): Part => {
    if (parts.some((p) => p.id === id)) throw new Error(`${where}: "${title}" is there twice.`);
    const part: Part = { id, title, sub, blocks: [] };
    parts.push(part);
    return part;
  };

  for (const b of blocks) {
    const last = parts[parts.length - 1];
    if (b.type === 'do') {
      if (parts.length > 1) throw new Error(`${where}: "::do" must come before any other part.`);
      if (last.blocks.length) Object.assign(last, { id: 'understand-it', title: 'Understand it' });
      open('do-it', 'Do it');
    } else if (b.type === 'heading') {
      open(b.id, b.text);
      closed = false;
    } else if (b.type === 'callout' && b.kind === 'detection') {
      open('find-your-trail', 'Find your trail', b.title).blocks.push(...b.blocks);
      closed = true;
    } else if (b.type === 'question') {
      (last.id === 'check-yourself' ? last : open('check-yourself', 'Check yourself')).blocks.push(b);
      closed = true;
    } else {
      if (closed) throw new Error(`${where}: text after a log trail or a question needs its own ### heading.`);
      last.blocks.push(b);
    }
  }
  return parts.filter((p) => p.blocks.length);
}

export function splitGuide(blocks: Block[], where: string): SplitGuide {
  const cuts = blocks.flatMap((b, i) => (b.type === 'heading' && b.level === 2 ? [{ at: i, title: b.text, anchor: b.id }] : []));
  if (!cuts.length) throw new Error(`${where}: guide has no ## headings.`);
  const out: SplitGuide = { intro: blocks.slice(0, cuts[0].at), chapters: [], notCovered: [], next: [] };

  cuts.forEach(({ at, title, anchor }, i) => {
    const body = blocks.slice(at + 1, cuts[i + 1]?.at);
    if (title === NOT_COVERED) out.notCovered = body;
    else if (title === NEXT) out.next = body;
    else {
      if (out.notCovered.length || out.next.length) throw new Error(`${where}: chapter "${title}" comes after the closing sections.`);
      const slug = slugify(title);
      if (out.chapters.some((c) => c.slug === slug)) throw new Error(`${where}: two chapters are called "${title}".`);
      out.chapters.push({ slug, title, anchor, parts: toParts(body, `${where}, "${title}"`) });
    }
  });
  if (!out.chapters.length) throw new Error(`${where}: guide has no chapters.`);
  return out;
}

const words = (items: Inline[]) => items.map((x) => x.v).join('');

/** The first paragraph as plain text, for the page description. */
export function firstText(chapter: Chapter): string {
  for (const p of chapter.parts) for (const b of p.blocks) if (b.type === 'p') return words(b.inline);
  return chapter.title;
}
