import type { Metadata } from 'next';
import Classroom from '@/components/Classroom';
import ProgressStrip from '@/components/ProgressStrip';
import { getAllAttacks } from '@/lib/attacks';
import { getCheatsheetCount } from '@/lib/cheatsheets';
import { getCourse } from '@/lib/course';
import { GLOSSARY } from '@/lib/glossary';
import { buildMetadata } from '@/lib/seo';
import '../learn.css';

export const metadata: Metadata = buildMetadata({
  title: 'Learn, stage by stage',
  description:
    'Seven stages in order: foundations, recon, web, Active Directory, privilege escalation, detection, then a practice box on your own. Free, no login.',
  path: '/guides/',
});

export default function LearnPage() {
  const stages = getCourse();
  return (
    <div className="ln">
      <noscript>
        <style>{`.ln-stage[data-shut],.ln-list[data-shut]{display:block!important}.ln-more,.ln-js{display:none!important}`}</style>
      </noscript>
      <ProgressStrip stages={stages} />
      <Classroom
        stages={stages}
        shelf={[
          { href: '/attacks/', name: 'Attacks, step by step', count: getAllAttacks().length },
          { href: '/cheatsheets/', name: 'Cheatsheets', count: getCheatsheetCount() },
          { href: '/glossary/', name: 'Glossary', count: GLOSSARY.length },
        ]}
      />
    </div>
  );
}
