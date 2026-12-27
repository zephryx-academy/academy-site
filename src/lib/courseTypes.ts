/** The shape of the course and where a learner is in it. No Node built-ins, so client components can use it. */

export type CourseChapter = {
  /** Progress id, see progress.ts. */
  id: string;
  /** Its number in the stage, from 1. */
  n: number;
  title: string;
  href: string;
};

export type CourseGuide = { slug: string; title: string; href: string; chapters: CourseChapter[] };

export type CourseStage = {
  n: string;
  title: string;
  line: string;
  can: string[];
  practice?: string;
  /** null for a stage with no lessons. */
  level: 'Beginner' | 'Intermediate' | 'Advanced' | null;
  minutes: number;
  guides: CourseGuide[];
  attacks: { title: string; href: string }[];
  cheatsheets: { title: string; href: string }[];
};

export const chaptersOf = (s: CourseStage): CourseChapter[] => s.guides.flatMap((g) => g.chapters);

export const finished = (chapters: CourseChapter[], done: ReadonlySet<string>) =>
  chapters.filter((c) => done.has(c.id)).length;

export type Place = {
  stage: CourseStage;
  chapter: CourseChapter;
  /** A guide opens on its own page, which has the scope and what you need, so its first chapter starts there. */
  href: string;
  opensGuide: boolean;
};

/**
 * The next chapter to do: the first unfinished one after the chapter finished
 * last, or else the first unfinished one anywhere. `done` keeps the order the
 * marks were made in. null when every chapter is finished.
 */
export function whereNext(stages: CourseStage[], done: ReadonlySet<string>): Place | null {
  const all = stages.flatMap((stage) =>
    stage.guides.flatMap((g) =>
      g.chapters.map((chapter, i) => ({ stage, chapter, opensGuide: i === 0, href: i === 0 ? g.href : chapter.href })),
    ),
  );
  const last = [...done].reverse().find((id) => all.some((p) => p.chapter.id === id));
  const from = all.findIndex((p) => p.chapter.id === last) + 1;
  const open = (p: Place) => !done.has(p.chapter.id);
  return all.slice(from).find(open) ?? all.find(open) ?? null;
}
