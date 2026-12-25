import type { Metadata } from 'next';
import Link from 'next/link';
import RoadmapMap from '@/components/RoadmapMap';
import { buildMetadata } from '@/lib/seo';
import { getStageContent } from '@/lib/stageContent';
import '../academy.css';

export const metadata: Metadata = buildMetadata({
  title: 'Roadmap',
  description:
    'The order to actually learn offensive security in — foundations, recon, web, Active Directory, post-exploitation, detection, then proving it. Free, self-paced, no login.',
  path: '/roadmap/',
});

export default function RoadmapPage() {
  const stages = getStageContent();

  return (
    <>
      <noscript>
        <style>{`.ac-panel[data-shut]{display:block!important}.ac-panel{grid-column:1/-1!important;grid-row:auto!important}.ac-map .ac-js{display:none}`}</style>
      </noscript>
      <RoadmapMap stages={stages} />
      <p className="ac-foot" style={{ '--g': 'clamp(20px, 3.5vw, 50px)' } as React.CSSProperties}>
        A word you don&rsquo;t know? The <Link href="/glossary/">glossary</Link> explains it in plain language.
      </p>
    </>
  );
}
