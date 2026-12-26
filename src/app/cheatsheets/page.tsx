import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import CheatsheetsIndex from '@/components/CheatsheetsIndex';
import { Hero } from '@/components/Page';
import { getAllCheatsheets } from '@/lib/cheatsheets';
import { getAllGuides } from '@/lib/guides';

export const metadata: Metadata = buildMetadata({
  title: 'Cheatsheets',
  description:
    'Free quick-reference PDF cheatsheets — commands, syntax and one-liners for Active Directory, web app testing, network recon and more. No login, no paywall.',
  path: '/cheatsheets/',
});

export default function CheatsheetsPage() {
  const cheatsheets = getAllCheatsheets();
  const guideSlugs = Object.fromEntries(getAllGuides().map((g) => [g.cheatsheet, g.slug]));

  return (
    <div className="pg">
      <Hero title="Cheatsheets">
        <p className="pg-lede">
          Quick-reference PDFs: command syntax, one-liners and checklists. Free, no login, no tracker.
        </p>
      </Hero>
      <CheatsheetsIndex cheatsheets={cheatsheets} guideSlugs={guideSlugs} />
    </div>
  );
}
