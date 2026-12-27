/**
 * Pure types/constants — no Node built-ins, safe to import from client
 * components. Keeping these out of cheatsheets.ts is what prevents node:fs /
 * node:path from being pulled into a client bundle (same split as format.ts).
 */

export const CHEATSHEET_CATEGORIES = [
  'Active Directory',
  'Detection',
  'Cloud',
  'Web',
  'Network',
  'Post-Exploitation',
  'Forensics',
  'Malware',
  'Tools',
  'General',
] as const;

export type CheatsheetCategory = (typeof CHEATSHEET_CATEGORIES)[number];

export type Cheatsheet = {
  slug: string;
  title: string;
  date: string;
  category: CheatsheetCategory;
  tags: string[];
  /** One short sentence for the card. */
  line: string;
  /** The longer text. The search reads it, the card does not show it. */
  excerpt: string;
  featured: boolean;
  /** Filename under public/cheatsheets/, e.g. 'active-directory-quick-ref.pdf'. */
  file: string;
  /** Counted in the PDF at build time, never trusted from frontmatter. */
  pages: number;
  /** The top of the PDF's first page, made by scripts/cheatsheet-covers.py. */
  cover: string;
};
