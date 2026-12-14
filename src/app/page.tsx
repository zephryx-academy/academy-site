import Link from 'next/link';
import { SITE } from '@/lib/site';
import { getCheatsheetCount } from '@/lib/cheatsheets';
import { getAllGuides } from '@/lib/guides';
import { COURSES } from '@/lib/courses';
import CourseCard from '@/components/CourseCard';

const PRINCIPLES = [
  {
    cmd: '01',
    title: 'Attacks you will actually see',
    body: "Everything taught here comes out of real engagements — the AD path that keeps working, the misconfiguration that keeps showing up. Not a tour of tools you'll never run again.",
  },
  {
    cmd: '02',
    title: 'The reasoning, not the checklist',
    body: "A command you can't explain is a command you can't adapt. Every technique is taught from why it works, so it survives a target that doesn't match the lab.",
  },
  {
    cmd: '03',
    title: 'Both sides of the loop',
    body: 'Every attack path has a detection counterpart. You learn what you would leave behind, and what would have caught you doing it.',
  },
  {
    cmd: '04',
    title: 'Dead ends included',
    body: "Polished walkthroughs hide the part where it doesn't work. The labs keep the failed attempts in, because recognising a dead end early is most of the skill.",
  },
];

export default function Home() {
  const cheatsheetCount = getCheatsheetCount();
  const guides = getAllGuides();

  return (
    <>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative mx-auto flex min-h-[92vh] max-w-6xl flex-col justify-center px-5 pt-24 pb-16 sm:px-8">
        <div className="reveal">
          <p className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.3em] text-ink-faint">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal" />
            FREE OFFENSIVE SECURITY EDUCATION
          </p>

          <h1 className="mt-7 max-w-4xl font-mono text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-6xl">
            Learn to break in
            <span className="text-red-blood">.</span>
            <br />
            Then learn what catches you
            <span className="text-red-blood">.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-lg leading-relaxed text-ink-dim">
            {SITE.name} is free offensive security and pentesting education, built by a working
            penetration tester. Lab-first guides that teach each technique and then show the
            traffic and log trail it leaves, backed by cheatsheets, a glossary and a roadmap for
            the order to learn it in.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/cheatsheets/"
              className="clip-tab inline-flex items-center gap-2 border border-red-deep bg-red-core px-7 py-3.5 font-mono text-sm font-medium text-void transition-all duration-300 hover:shadow-[0_0_30px_-4px_rgba(255,45,75,0.8)]"
            >
              Browse free cheatsheets
            </Link>
            <Link
              href="/roadmap/"
              className="inline-flex items-center gap-2 border border-line px-7 py-3.5 font-mono text-sm text-ink-dim transition-colors duration-300 hover:border-red-deep/60 hover:text-red-blood"
            >
              see the roadmap
              <span aria-hidden>→</span>
            </Link>
          </div>

          <p className="mt-8 text-[13px] text-ink-faint">
            No signup, no paywall, no email required. Paid material may exist someday — that&apos;s a
            decision for later, and it won&apos;t change what&apos;s already free here.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------- guides */}
      {guides.length > 0 ? (
        <section className="mx-auto max-w-6xl px-5 pb-6 sm:px-8">
          <div className="panel clip-corner p-7">
            <p className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.3em] text-signal">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal" />
              START HERE — WRITTEN GUIDE
            </p>
            <h2 className="mt-3 font-mono text-xl font-semibold text-ink sm:text-2xl">{guides[0].title}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-dim">{guides[0].summary}</p>
            <Link
              href={`/guides/${guides[0].slug}/`}
              className="clip-tab mt-6 inline-flex items-center gap-2 border border-red-deep bg-red-core px-6 py-3 font-mono text-sm font-medium text-void transition-all duration-300 hover:shadow-[0_0_30px_-4px_rgba(255,45,75,0.8)]"
            >
              read the guide · ~{guides[0].minutes} min
              <span aria-hidden>→</span>
            </Link>
          </div>
        </section>
      ) : null}

      {/* -------------------------------------------------------- cheatsheets */}
      <section className="mx-auto max-w-6xl px-5 pb-4 sm:px-8">
        <div className="panel clip-corner flex flex-col items-start justify-between gap-6 p-7 sm:flex-row sm:items-center">
          <div>
            <p className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.3em] text-signal">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal" />
              AVAILABLE NOW — FREE
            </p>
            <h2 className="mt-3 font-mono text-xl font-semibold text-ink sm:text-2xl">
              {cheatsheetCount} quick-reference cheatsheets, free right now
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-dim">
              The learning paths below are still being written, but the reference PDFs already
              exist — Active Directory enumeration, web app testing, network recon and more. No
              login, no paywall, no catch.
            </p>
          </div>
          <Link
            href="/cheatsheets/"
            className="clip-tab inline-flex shrink-0 items-center gap-2 border border-red-deep bg-red-core px-6 py-3 font-mono text-sm font-medium text-void transition-all duration-300 hover:shadow-[0_0_30px_-4px_rgba(255,45,75,0.8)]"
          >
            browse cheatsheets
            <span aria-hidden>→</span>
          </Link>
        </div>
      </section>

      {/* ------------------------------------------------------------- courses */}
      <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading kicker="COURSES — DESIGN PREVIEW" title="Structured paths, in the works" />
          <Link
            href="/courses/"
            className="inline-flex items-center gap-2 border border-line px-5 py-2.5 font-mono text-sm text-ink-dim transition-colors duration-300 hover:border-red-deep/60 hover:text-red-blood"
          >
            all courses
            <span aria-hidden>→</span>
          </Link>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-dim">
          Sample entries showing how courses will look. The lessons are not written yet.
        </p>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {COURSES.slice(0, 3).map((c) => (
            <li key={c.slug} className="flex">
              <div className="flex w-full flex-col [&>a]:flex-1">
                <CourseCard course={c} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------------------------------------------------- principles */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <SectionHeading kicker="APPROACH" title="How this is taught" />

        <div className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <div key={p.cmd} className="bg-surface p-7 transition-colors duration-300 hover:bg-elevated">
              <span className="font-mono text-[11px] tracking-[0.3em] text-red-blood/70">{p.cmd}</span>
              <h3 className="mt-3 font-mono text-lg font-semibold text-ink">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-dim">{p.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function SectionHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div>
      <p className="font-mono text-[11px] tracking-[0.3em] text-red-blood/70">{kicker}</p>
      <h2 className="mt-3 font-mono text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h2>
    </div>
  );
}
