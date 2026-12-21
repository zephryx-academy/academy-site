import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parseGuide, countWords, type Block } from './guideMarkdown';
import { getAllCheatsheets } from './cheatsheets';

export type Guide = {
  slug: string;
  title: string;
  /** Short <title>/OG title (aim for <= 42 chars); the page heading keeps `title`. */
  seoTitle?: string;
  date: string;
  /** Matches the roadmap stage numbering, e.g. '01'. */
  stage: string;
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

  return fs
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
        level: level as Guide['level'],
        summary,
        cheatsheet,
        minutes: Math.max(1, Math.round(countWords(blocks) / 200)),
        blocks,
      };
    })
    .sort((a, b) => (a.stage === b.stage ? (a.date < b.date ? 1 : -1) : a.stage < b.stage ? -1 : 1));
}

export function getAllGuides(): Guide[] {
  return readAll();
}

export function getGuide(slug: string): Guide | undefined {
  return readAll().find((g) => g.slug === slug);
}
