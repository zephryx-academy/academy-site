import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parseGuide, countWords, type Block } from './guideMarkdown';
import { getAllCheatsheets } from './cheatsheets';
import { STAGES } from './stages';

export type Guide = {
  slug: string;
  title: string;
  /** Short <title>/OG title (aim for <= 42 chars); the page heading keeps `title`. */
  seoTitle?: string;
  date: string;
  /** Matches the roadmap stage numbering, e.g. '01'. */
  stage: string;
  /** Reading position within the stage, starting at 1. Unique per stage. */
  order: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  /** Slug of the companion cheatsheet. */
  cheatsheet: string;
  minutes: number;
  blocks: Block[];
};

const GUIDES_DIR = path.join(process.cwd(), 'content', 'guides');
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;

function readAll(): Guide[] {
  if (!fs.existsSync(GUIDES_DIR)) return [];
  const sheetSlugs = new Set(getAllCheatsheets().map((c) => c.slug));

  const guides = fs
    .readdirSync(GUIDES_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const slug = file.replace(/\.md$/, '');
      if (!slugPattern.test(slug)) throw new Error(`Invalid guide slug "${slug}" — use lowercase-kebab-case.`);
      const where = `content/guides/${file}`;
      const { data, content } = matter(fs.readFileSync(path.join(GUIDES_DIR, file), 'utf8'));

      const title = String(data.title ?? '').trim();
      const summary = String(data.summary ?? '').trim();
      if (!title || !summary) throw new Error(`${where}: "title" and "summary" are required.`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date))) throw new Error(`${where}: "date" must be YYYY-MM-DD.`);
      if (!/^\d{2}$/.test(String(data.stage))) throw new Error(`${where}: "stage" must be a two-digit string like '01'.`);
      if (!STAGES.some((s) => s.n === String(data.stage))) throw new Error(`${where}: stage "${data.stage}" is not a roadmap stage (see src/lib/stages.ts).`);
      const order: unknown = data.order;
      if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) throw new Error(`${where}: "order" must be a whole number from 1, its reading position within the stage.`);
      const level = String(data.level);
      if (!(LEVELS as readonly string[]).includes(level)) throw new Error(`${where}: "level" must be one of ${LEVELS.join(', ')}.`);
      const cheatsheet = String(data.cheatsheet ?? '');
      if (!sheetSlugs.has(cheatsheet)) throw new Error(`${where}: cheatsheet "${cheatsheet}" does not exist.`);

      const blocks = parseGuide(content, where);
      if (!blocks.some((b) => b.type === 'heading')) throw new Error(`${where}: guide has no ## headings.`);

      return {
        slug,
        title,
        seoTitle: data.seoTitle ? String(data.seoTitle).trim() : undefined,
        date: String(data.date),
        stage: String(data.stage),
        order,
        level: level as Guide['level'],
        summary,
        cheatsheet,
        minutes: Math.max(1, Math.round(countWords(blocks) / 200)),
        blocks,
      };
    })
    .sort((a, b) => (a.stage === b.stage ? a.order - b.order : a.stage < b.stage ? -1 : 1));

  // Sorted, so two guides claiming the same slot are always neighbours.
  guides.forEach((g, i) => {
    const prev = guides[i - 1];
    if (prev && prev.stage === g.stage && prev.order === g.order) {
      throw new Error(`content/guides: "${prev.slug}" and "${g.slug}" both have order ${g.order} in stage ${g.stage}.`);
    }
  });
  return guides;
}

export function getAllGuides(): Guide[] {
  return readAll();
}

export function getGuide(slug: string): Guide | undefined {
  return readAll().find((g) => g.slug === slug);
}
