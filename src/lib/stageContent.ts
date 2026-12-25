import { getAllAttacks } from './attacks';
import { getAllCheatsheets } from './cheatsheets';
import { getAllGuides } from './guides';
import { STAGES } from './stages';

/** Every stage with what the academy has for it. The home page and /roadmap/ both read this. */
export function getStageContent() {
  const cheatsheetBySlug = new Map(getAllCheatsheets().map((c) => [c.slug, c]));
  const guides = getAllGuides();
  const attacks = getAllAttacks();

  return STAGES.map((s) => {
    const own = guides.filter((g) => g.stage === s.n);
    return {
      n: s.n,
      title: s.title,
      line: s.line,
      summary: s.summary,
      learn: s.learn,
      practice: s.practice,
      guides: own.map((g) => ({ title: g.title, slug: g.slug, minutes: g.minutes })),
      // An attack belongs to the stage of the guide it links to.
      attacks: attacks
        .filter((a) => own.some((g) => g.slug === a.guide?.slug))
        .map((a) => ({ title: a.info.name, slug: a.slug })),
      cheatsheets: (s.cheatsheetSlugs ?? []).map((slug) => {
        const c = cheatsheetBySlug.get(slug);
        if (!c) throw new Error(`Stage ${s.n} references unknown cheatsheet slug "${slug}"`);
        return { title: c.title, file: c.file };
      }),
    };
  });
}
