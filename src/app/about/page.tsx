import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import PageTop from '@/components/PageTop';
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
    a: "Nothing, right now. The lessons, the attacks and the cheatsheets are free — no signup, no paywall, no email required. Whether anything paid gets added later is a separate decision for another time, and it won't take anything away from what's already free.",
  },
  {
    q: 'Who is this for?',
    a: 'Anyone who wants to learn offensive security by doing it. Stage 00 starts from scratch — you build a lab, then learn the terminal and basic networking — so you can begin with no background. If you already know that, skip ahead to recon, web or Active Directory.',
  },
  {
    q: 'Do I need my own lab?',
    a: 'Yes — the lessons are written around a lab you build yourself, and the build is part of the material. Hosted labs are being considered, not promised.',
  },
];

export default function About() {
  return (
    <div className="ln ln-page">
      <PageTop
        title="Who is teaching this"
        side={<img src="/teacher.webp" width={448} height={448} alt="Illustrated portrait of Zephryx" />}
      >
        <p>
          {SITE.name} is run by the same person behind <a href={SITE.parentUrl}>zephryx.in</a>. I work as a SOC analyst,
          and penetration testing is my passion: it&apos;s what I like to do outside the job.
        </p>
      </PageTop>

      <div className="ln-main ln-body">
        <div className="ln-read">
          <section>
            <h2>Why it exists</h2>
            <p>
              Most security training teaches tools. You finish knowing which flag to pass, and then the target does not
              look like the lab and you are stuck. The material here is built the other way round: from the reasoning
              that lets you work out the next step on a network nobody wrote a walkthrough for.
            </p>
            <p>I practise it in labs and write up exactly how it went, dead ends included.</p>
          </section>

          <section>
            <h2>The other half is detection</h2>
            <p>
              The same technique is looked at again from the defender&apos;s chair: what it left in the logs, and what
              would have caught you. An attacker who can answer that is worth considerably more than one who cannot, and
              it is the part almost nobody teaches.
            </p>
          </section>

          <section>
            <h2>Common questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </section>
        </div>

        <aside>
          <h2>Follow the academy</h2>
          <ul>
            {SOCIALS.map((s) => (
              <li key={s.id}>
                <a href={s.href} target="_blank" rel="noopener noreferrer external">
                  <b>{s.label}</b>
                  <small>{s.handle}</small>
                </a>
              </li>
            ))}
          </ul>
          <h2>Something missing or wrong?</h2>
          <ul>
            <li>
              <a href={`mailto:${MAILBOX.address}`}>
                <b>{MAILBOX.address}</b>
                <small>Questions about the lessons and group training go here too.</small>
              </a>
            </li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
