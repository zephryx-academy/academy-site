import type { ReactNode } from 'react';
import PageSignal from '@/components/PageSignal';
import { STAGES } from '@/lib/stages';

/** A page's opening: its name beside the climbing signal. A lesson climbs only to its own stage. */
export function Hero({ title, stage, article, children }: { title: string; stage?: string; article?: boolean; children?: ReactNode }) {
  const at = stage ? STAGES.findIndex((s) => s.n === stage) + 1 : STAGES.length;
  return (
    <section className={article ? 'pg-hero st-hero' : 'pg-hero'}>
      <PageSignal
        steps={at}
        caption={stage ? `Climbs to stage ${stage} of the roadmap` : `One step up for each of the ${STAGES.length} stages`}
      />
      <h1>{title}</h1>
      {children}
    </section>
  );
}

/** A section: its name on the left, its content on the right. */
export function Row({ id, title, sub, children }: { id?: string; title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="pg-row">
      <header>
        <h2>{title}</h2>
        {typeof sub === 'string' ? <p>{sub}</p> : sub}
      </header>
      <div>{children}</div>
    </section>
  );
}
