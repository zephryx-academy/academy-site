import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';
import { MAILBOX, SITE, SOCIALS } from '@/lib/site';

export const metadata: Metadata = buildMetadata({
  title: 'About',
  description:
    "Who teaches at Zephryx Academy, what the training covers, and the rules it's built on — hands-on offensive security from a SOC analyst with a passion for pentesting.",
  path: '/about/',
});

const FAQ = [
  {
    q: 'What does this cost?',
    a: "Nothing, right now. The cheatsheets here are free — no signup, no paywall, no email required. Whether anything paid gets added later is a separate decision for another time, and it won't take anything away from what's already free.",
  },
  {
    q: 'Who is this for?',
    a: "Anyone who wants to learn offensive security by doing it. The roadmap starts with the terminal and basic networking, so you can begin with no background. If you already have that, skip ahead to recon, web or Active Directory.",
  },
  {
    q: 'Do I need my own lab?',
    a: "Yes — the roadmap is written around a lab you build yourself, and the build is part of the material. Hosted labs are being considered, not promised.",
  },
];

export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-32 pb-16 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.3em] text-red-blood">ABOUT</p>
      <h1 className="mt-3 font-mono text-4xl font-bold tracking-tight text-ink sm:text-5xl">
        Who is teaching this
      </h1>

      <div className="mt-10 space-y-6 text-[15px] leading-relaxed text-ink-dim">
        <p>
          {SITE.name} is run by the same person behind{' '}
          <a href={SITE.parentUrl} className="text-red-blood hover:underline">
            zephryx.in
          </a>
          . I work as a SOC analyst, and penetration testing is my passion: it&apos;s what I like to
          do outside the job. I practise it in labs and write up exactly how it went, dead ends
          included.
        </p>
        <p>
          The reason this exists is simple: most security training teaches tools. You finish
          knowing which flag to pass, and then the target does not look like the lab and you are
          stuck. The material here is built the other way round — from the reasoning that lets you
          work out the next step on a network nobody wrote a walkthrough for.
        </p>
        <p>
          The other half is detection. The attack guides also cover what a defender sees, and a
          separate guide teaches you to turn that into a Sigma rule. An operator who can say what
          would have caught them is worth considerably more than one who cannot, and it is the part almost
          nobody teaches.
        </p>
      </div>

      <section className="mt-16">
        <h2 className="font-mono text-2xl font-bold tracking-tight text-ink">Common questions</h2>
        <dl className="mt-8 space-y-px border border-line bg-line">
          {FAQ.map((item) => (
            <div key={item.q} className="bg-surface p-6">
              <dt className="font-mono text-[15px] font-semibold text-ink">{item.q}</dt>
              <dd className="mt-2.5 text-sm leading-relaxed text-ink-dim">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16">
        <h2 className="font-mono text-2xl font-bold tracking-tight text-ink">Follow the academy</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-dim">
          New guides, lab write-ups and short breakdowns go out on these. For the instructor&apos;s own
          profiles and research, see{' '}
          <a href={SITE.parentUrl} className="text-red-blood">
            zephryx.in
          </a>
          .
        </p>
        <ul className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-3">
          {SOCIALS.map((s) => (
            <li key={s.id} className="bg-surface">
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer external"
                className="group block p-5 transition-colors hover:bg-elevated"
              >
                <span className="block font-mono text-[15px] font-semibold text-ink">
                  {s.label}{' '}
                  <span className="text-ink-faint transition-colors group-hover:text-red-blood" aria-hidden>
                    ↗
                  </span>
                </span>
                <span className="mt-1 block font-mono text-[12px] text-ink-dim">{s.handle}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 panel clip-corner p-7">
        <h2 className="font-mono text-lg font-semibold text-ink">Reach me</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-dim">
          Questions about the curriculum, corporate or group training, or anything you think the
          learning paths are missing —{' '}
          <a href={`mailto:${MAILBOX.address}`} className="font-mono text-red-blood hover:underline">
            {MAILBOX.address}
          </a>
          .
        </p>
        <Link
          href="/cheatsheets/"
          className="clip-tab mt-6 inline-flex items-center gap-2 border border-red-deep bg-red-core px-6 py-3 font-mono text-sm font-medium text-void transition-all duration-300 hover:shadow-[0_0_30px_-4px_rgba(255,45,75,0.8)]"
        >
          Browse free cheatsheets
        </Link>
      </section>
    </div>
  );
}
