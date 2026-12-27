import { getAllAttacks } from './attacks';
import { getAllCheatsheets } from './cheatsheets';
import type { CourseStage } from './courseTypes';
import { getAllGuides, type Guide } from './guides';
import { STAGES } from './stages';

export const guideHref = (g: Pick<Guide, 'slug'>) => `/guides/${g.slug}/`;

/** Every stage with its guides and chapters in reading order. Home, /guides/ and every lesson read this. */
export function getCourse(): CourseStage[] {
  const sheets = new Map(getAllCheatsheets().map((c) => [c.slug, c]));
  const guides = getAllGuides();
  const attacks = getAllAttacks();

  return STAGES.map((s) => {
    const own = guides.filter((g) => g.stage === s.n);
    if (own.some((g) => g.level !== own[0].level)) throw new Error(`Stage ${s.n}: its guides must share one level.`);
    let n = 0;
    return {
      n: s.n,
      title: s.title,
      line: s.line,
      can: s.can,
      practice: s.practice,
      level: own[0]?.level ?? null,
      minutes: own.reduce((sum, g) => sum + g.minutes, 0),
      guides: own.map((g) => ({
        slug: g.slug,
        title: g.seoTitle ?? g.title,
        href: guideHref(g),
        chapters: g.chapters.map((c) => ({
          id: `c:${g.slug}/${c.slug}`,
          n: ++n,
          title: c.title,
          href: `${guideHref(g)}${c.slug}/`,
        })),
      })),
      // An attack belongs to the stage of the guide it links to.
      attacks: attacks
        .filter((a) => own.some((g) => g.slug === a.guide?.slug))
        .map((a) => ({ title: a.info.name, href: `/attacks/${a.slug}/` })),
      cheatsheets: (s.cheatsheetSlugs ?? []).map((slug) => {
        const c = sheets.get(slug);
        if (!c) throw new Error(`Stage ${s.n} references unknown cheatsheet slug "${slug}"`);
        return { title: c.title, href: `/cheatsheets/${c.file}` };
      }),
    };
  });
}

/** The stage a guide sits in. */
export function getCourseStage(guide: Guide): CourseStage {
  return getCourse().find((s) => s.n === guide.stage)!;
}
