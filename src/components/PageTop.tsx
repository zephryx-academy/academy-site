import type { ReactNode } from 'react';
import ProgressStrip from '@/components/ProgressStrip';
import { getCourse } from '@/lib/course';

/** The top of a page that is not a lesson: the progress strip, then the page's name and what it is for. */
export default function PageTop({ title, above, side, children }: { title: string; above?: ReactNode; side?: ReactNode; children: ReactNode }) {
  return (
    <>
      <ProgressStrip stages={getCourse()} />
      <section className={side ? 'ln-top ln-top--side' : 'ln-top'}>
        <div>
          {above ? <p className="ln-meta">{above}</p> : null}
          <h1>{title}</h1>
          {children}
        </div>
        {side}
      </section>
    </>
  );
}
