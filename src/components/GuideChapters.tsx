'use client';

import Link from 'next/link';
import { ChapterRows } from '@/components/ChapterRows';
import { whereNext, type CourseStage } from '@/lib/courseTypes';
import { useProgress } from '@/lib/progress';

/** A guide's own page: one button to the next chapter, then all of them. */
export default function GuideChapters({ stages, slug }: { stages: [CourseStage]; slug: string }) {
  const { done } = useProgress(stages);
  const [stage] = stages;
  const guide = stage.guides.find((g) => g.slug === slug)!;
  const next = whereNext([{ ...stage, guides: [guide] }], done);
  const to = next?.chapter ?? guide.chapters[0];

  return (
    <>
      <p>
        <Link href={to.href} className="ln-btn">
          {next ? `${to === guide.chapters[0] ? 'Start' : 'Continue'}: ${to.title}` : 'Read it again'}
        </Link>
      </p>
      <h2>Chapters</h2>
      <ChapterRows stage={stage} done={done} only={slug} />
    </>
  );
}
