import type { ReactNode } from 'react';
import Link from 'next/link';
import LessonNav from '@/components/LessonNav';
import ProgressStrip from '@/components/ProgressStrip';
import type { CourseStage } from '@/lib/courseTypes';

/** The frame around a guide's own page and every chapter: chapters left, lesson middle, what to keep open right. */
export default function LessonShell({
  stage,
  here,
  parts = [],
  children,
}: {
  stage: CourseStage;
  here: string;
  parts?: { id: string; title: string | null }[];
  children: ReactNode;
}) {
  const stages: [CourseStage] = [stage];
  const named = parts.filter((p) => p.title);
  return (
    <div className="ln">
      <noscript>
        <style>{`.ln-list[data-shut]{display:block!important}.ln-more{display:none!important}`}</style>
      </noscript>
      <ProgressStrip stages={stages} />
      <div className="ln-shell ln-shell--lesson">
        <LessonNav stages={stages} here={here} />
        <article className="ln-lesson">{children}</article>
        <aside className="ln-rail">
          <div>
            {named.length > 1 ? (
              <nav aria-label="In this chapter">
                <h2>In this chapter</h2>
                <ol>
                  {named.map((p, i) => (
                    <li key={p.id}>
                      <a href={`#${p.id}`}>
                        <i>{i + 1}</i>
                        {p.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}
            <h2>Keep open</h2>
            <ul>
              {stage.cheatsheets.map((c) => (
                <li key={c.href}>
                  <a href={c.href} target="_blank" rel="noopener noreferrer">
                    {c.title}, PDF
                  </a>
                </li>
              ))}
              {stage.attacks.map((a) => (
                <li key={a.href}>
                  <Link href={a.href}>{a.title}, step by step</Link>
                </li>
              ))}
              <li>
                <Link href="/glossary/">Glossary</Link>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
