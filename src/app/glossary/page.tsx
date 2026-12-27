import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import GlossaryIndex from '@/components/GlossaryIndex';
import PageTop from '@/components/PageTop';
import { GLOSSARY } from '@/lib/glossary';

export const metadata: Metadata = buildMetadata({
  title: 'Glossary',
  description:
    'Plain-language definitions for offensive security and Active Directory terms — Kerberoasting, ACLs, ADCS, Sigma, and more. Free reference, no login.',
  path: '/glossary/',
});

export default function GlossaryPage() {
  return (
    <div className="ln ln-page">
      <PageTop title="Glossary">
        <p>If a lesson or a cheatsheet uses a word you don&apos;t know, it&apos;s probably here, in plain language.</p>
      </PageTop>
      <div className="ln-main">
        <GlossaryIndex terms={GLOSSARY} />
      </div>
    </div>
  );
}
