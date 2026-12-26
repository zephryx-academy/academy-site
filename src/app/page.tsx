import Link from 'next/link';
import HomeLab from '@/components/HomeLab';
import StageArt from '@/components/StageArt';
import StageCards from '@/components/StageCards';
import StageStairs from '@/components/StageStairs';
import { getAllAttacks } from '@/lib/attacks';
import { getCheatsheetCount } from '@/lib/cheatsheets';
import { GLOSSARY } from '@/lib/glossary';
import { getAllGuides } from '@/lib/guides';
import { getStageContent } from '@/lib/stageContent';
import './academy.css';

const HOW = [
  'Understand why the attack works',
  'Do it yourself, in a lab you own',
  'Find what you left in the logs',
  'Close the hole and try again',
];

const count = (n: number, one: string) => (n ? [`${n} ${one}${n === 1 ? '' : 's'}`] : []);

export default function Home() {
  const guides = getAllGuides();
  const web = guides.find((g) => g.slug === 'manual-web-app-testing');
  if (!web) throw new Error('the home page lab needs the manual-web-app-testing guide');

  const content = getStageContent();
  const first = content.flatMap((s) => s.guides)[0];
  const stages = content.map((s) => ({
    n: s.n,
    title: s.title,
    line: s.line,
    has:
      [...count(s.guides.length, 'guide'), ...count(s.attacks.length, 'attack'), ...count(s.cheatsheets.length, 'PDF')].join(
        ', ',
      ) || 'Practice, no lesson yet',
    art: <StageArt n={s.n} />,
  }));

  const shelves = [
    { href: '/guides/', name: 'Guides', count: guides.length, what: 'Full lessons, start to finish' },
    { href: '/attacks/', name: 'Attacks', count: getAllAttacks().length, what: 'One step at a time' },
    { href: '/cheatsheets/', name: 'Cheatsheets', count: getCheatsheetCount(), what: 'PDFs for when you forget' },
    { href: '/glossary/', name: 'Glossary', count: GLOSSARY.length, what: 'Words in plain language' },
  ];

  return (
    <div className="ac">
      <section className="ac-hero" aria-labelledby="hero">
        <div>
          <h1 id="hero">Learn to hack. Then learn to catch it.</h1>
          <p>
            A free cybersecurity academy. Hands-on lessons in order, taught from the attacker&rsquo;s side and the
            defender&rsquo;s. No account needed.
          </p>
          <div className="ac-act">
            <Link href={`/guides/${first.slug}/`} className="ac-go">
              Start the first lesson
            </Link>
            <Link href="/roadmap/" className="ac-link">
              I know the basics
            </Link>
          </div>
        </div>
        <StageStairs stages={stages.map(({ n, title, has }) => ({ n, title, has }))} />
      </section>

      <section className="ac-how" aria-labelledby="how">
        <h2 id="how">How you learn here</h2>
        <ol>
          {HOW.map((step, i) => (
            <li key={step}>
              <b aria-hidden>{i + 1}</b>
              {step}
            </li>
          ))}
        </ol>
      </section>

      <section className="ac-sec" aria-labelledby="stages">
        <h2 id="stages">What you will learn</h2>
        <StageCards stages={stages} />
      </section>

      <HomeLab guideHref={`/guides/${web.slug}/`} guideMinutes={web.minutes} />

      <ul className="ac-shelves" aria-label="Everything in the academy">
        {shelves.map((s) => (
          <li key={s.href}>
            <Link href={s.href}>
              <b>{s.count}</b>
              <strong>{s.name}</strong>
              <span>{s.what}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
