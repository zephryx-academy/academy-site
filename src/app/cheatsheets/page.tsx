import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import CheatsheetsIndex from '@/components/CheatsheetsIndex';
import PageTop from '@/components/PageTop';
import { getAllCheatsheets } from '@/lib/cheatsheets';
import { getAllGuides } from '@/lib/guides';
import { MAILBOX } from '@/lib/site';
import { STAGES } from '@/lib/stages';

export const metadata: Metadata = buildMetadata({
  title: 'Cheatsheets',
  description:
    'Free quick-reference PDF cheatsheets — commands, syntax and one-liners for Active Directory, web app testing, network recon and more. No login, no paywall.',
  path: '/cheatsheets/',
});

/** In the order of the stages, so a beginner meets the first one first. */
const ORDER = STAGES.flatMap((s) => s.cheatsheetSlugs ?? []);
const place = (slug: string) => (ORDER.includes(slug) ? ORDER.indexOf(slug) : ORDER.length);

export default function CheatsheetsPage() {
  const cheatsheets = getAllCheatsheets().sort((a, b) => place(a.slug) - place(b.slug));
  const guideSlugs = Object.fromEntries(getAllGuides().map((g) => [g.cheatsheet, g.slug]));

  return (
    <div className="ln ln-page">
      <PageTop title="Cheatsheets">
        <p>Quick-reference PDFs: command syntax, one-liners and checklists. Free, no login, no tracker.</p>
      </PageTop>
      <div className="ln-main">
        <CheatsheetsIndex cheatsheets={cheatsheets} guideSlugs={guideSlugs} />
        <p className="ln-note">
          Missing a topic? Write to <a href={`mailto:${MAILBOX.address}`}>{MAILBOX.address}</a> and tell me what you want
          covered.
        </p>
      </div>
    </div>
  );
}
