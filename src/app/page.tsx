import Link from 'next/link';
import type { ReactNode } from 'react';
import HomeStart from '@/components/HomeStart';
import ProgressStrip from '@/components/ProgressStrip';
import StageArt from '@/components/StageArt';
import StageCards from '@/components/StageCards';
import { getAllAttacks } from '@/lib/attacks';
import { getCheatsheetCount } from '@/lib/cheatsheets';
import { getCourse } from '@/lib/course';
import { GLOSSARY } from '@/lib/glossary';
import { SITE } from '@/lib/site';
import './learn.css';

const LEVELS = [
  { level: 'Beginner', line: 'Start here, even if you have never opened a terminal.' },
  { level: 'Intermediate', line: 'Come here once the beginner stages feel easy.' },
  { level: 'Advanced', line: 'Come here once the intermediate stages feel easy.' },
] as const;

function Group({ id, title, line, children }: { id: string; title: string; line: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p>{line}</p>
      {children}
    </section>
  );
}

export default function Home() {
  const stages = getCourse();
  const art = Object.fromEntries(stages.map((s) => [s.n, <StageArt key={s.n} n={s.n} />]));

  const shelf = [
    { href: '/attacks/', name: 'Attacks, step by step', what: `${getAllAttacks().length} attacks, one move at a time` },
    { href: '/cheatsheets/', name: 'Cheatsheets', what: `${getCheatsheetCount()} PDFs for when you forget` },
    { href: '/glossary/', name: 'Glossary', what: `${GLOSSARY.length} words in plain language` },
  ];

  return (
    <div className="ln ln-home">
      <ProgressStrip stages={stages} />
      <section className="ln-hero">
        <div>
          <h1>Learn cybersecurity, one stage at a time</h1>
          <p>Free lessons in seven stages. You attack a lab you own, then find what you left in the logs.</p>
        </div>
        <HomeStart stages={stages} />
      </section>

      <div className="ln-groups">
        {LEVELS.map(({ level, line }) => {
          const show = stages.filter((s) => s.level === level).map((s) => s.n);
          return show.length ? (
            <Group key={level} id={level.toLowerCase()} title={level} line={line}>
              <StageCards stages={stages} show={show} art={art} />
            </Group>
          ) : null;
        })}

        <Group id="own" title="On your own" line="The last stage has no lesson. You do the whole job yourself.">
          {stages
            .filter((s) => !s.level)
            .map((s) => (
              <Link key={s.n} href={`/guides/#stage-${s.n}`} className="ln-tile">
                <h3>
                  <i>{s.n}</i> {s.title}
                </h3>
                <p>{s.line}</p>
              </Link>
            ))}
        </Group>

        <Group id="beside" title="Keep beside you" line="Short things to open while you work.">
          <ul className="ln-grid">
            {shelf.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="ln-tile">
                  <h3>{s.name}</h3>
                  <p>{s.what}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Group>

        <section className="ln-teacher">
          <img src="/teacher.webp" width={224} height={224} alt="Illustrated portrait of Zephryx" loading="lazy" />
          <div>
            <h2>Your teacher is {SITE.parentName}</h2>
            <p>
              I work as a SOC analyst, and penetration testing is my passion. So you learn the attack and the trail it
              leaves.
            </p>
          </div>
          <Link href="/about/">More about me</Link>
        </section>
      </div>
    </div>
  );
}
