import Link from 'next/link';
import HomeLab from '@/components/HomeLab';
import StageStrip from '@/components/StageStrip';
import { getAllAttacks } from '@/lib/attacks';
import { getCheatsheetCount } from '@/lib/cheatsheets';
import { GLOSSARY } from '@/lib/glossary';
import { getAllGuides } from '@/lib/guides';
import { STAGES } from '@/lib/stages';
import './academy.css';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export default function Home() {
  const guides = getAllGuides();
  const web = guides.find((g) => g.slug === 'manual-web-app-testing');
  if (!web) throw new Error('the home page lab needs the manual-web-app-testing guide');

  const stages = STAGES.map((s) => {
    const g = guides.filter((x) => x.stage === s.n).length;
    const c = s.cheatsheetSlugs?.length ?? 0;
    return { n: s.n, title: s.title, has: g ? plural(g, 'guide') : c ? plural(c, 'cheatsheet') : 'Practice' };
  });

  const shelves = [
    { href: '/guides/', name: 'Guides', count: guides.length, what: 'Run the attack in your own lab, then find it in the logs.' },
    { href: '/attacks/', name: 'Attacks', count: getAllAttacks().length, what: 'One attack at a time, step by step, both sides on screen.' },
    { href: '/cheatsheets/', name: 'Cheatsheets', count: getCheatsheetCount(), what: 'PDFs to keep open while you work.' },
    { href: '/glossary/', name: 'Glossary', count: GLOSSARY.length, what: 'What the words mean, in plain language.' },
  ];

  return (
    <div className="ac">
      <HomeLab guideHref={`/guides/${web.slug}/`} guideMinutes={web.minutes} />

      <section className="ac-sec" aria-labelledby="stages">
        <h2 id="stages">Pick your stage</h2>
        <StageStrip stages={stages} />
      </section>

      <section className="ac-sec ac-what" aria-labelledby="what">
        <div>
          <h2 id="what">Learn to break in. Then learn what catches you.</h2>
          <p>
            Zephryx Academy is free pentesting education, written by a SOC analyst whose passion is penetration testing. Every
            attack comes with the trail it leaves, because the person reading the logs is half of the story.
          </p>
          <p>No sign-up, no email, no paywall.</p>
        </div>
        <ul className="ac-shelves">
          {shelves.map((s) => (
            <li key={s.href}>
              <Link href={s.href}>
                <b>{s.count}</b>
                <span>
                  <strong>{s.name}</strong>
                  {s.what}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
