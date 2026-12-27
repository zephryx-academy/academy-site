import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import { Hero, Row } from '@/components/Page';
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
    a: "People who already have the fundamentals and want to get properly good at internal network and Active Directory work. Not a first-ever-intro-to-Linux course — that ground is well covered elsewhere.",
  },
  {
    q: 'Do I need my own lab?',
    a: "Yes — the lessons are written around a lab you build yourself, and the build is part of the material. Hosted labs are being considered, not promised.",
  },
];

export default function About() {
  return (
    <div className="pg">
      <Hero title="Who is teaching this">
        <p className="pg-lede">
          {SITE.name} is run by the same person behind{' '}
          <a href={SITE.parentUrl} className="pg-in">
            zephryx.in
          </a>
          . I work as a SOC analyst, and penetration testing is my passion: it&apos;s what I like to do outside the job.
        </p>
      </Hero>

      <Row title="Why it exists">
        <p>
          Most security training teaches tools. You finish knowing which flag to pass, and then the target does not look
          like the lab and you are stuck. The material here is built the other way round: from the reasoning that lets
          you work out the next step on a network nobody wrote a walkthrough for.
        </p>
        <p>I practise it in labs and write up exactly how it went, dead ends included.</p>
      </Row>

      <Row title="The other half is detection">
        <p>
          The same technique is looked at again from the defender&apos;s chair: what it left in the logs, and what would
          have caught you. An attacker who can answer that is worth considerably more than one who cannot, and it is the
          part almost nobody teaches.
        </p>
      </Row>

      <Row title="Common questions">
        <dl className="space-y-8">
          {FAQ.map((item) => (
            <div key={item.q}>
              <dt className="font-mono text-[20px] font-bold tracking-tight">{item.q}</dt>
              <dd className="mt-2 max-w-[64ch] text-ink-dim">{item.a}</dd>
            </div>
          ))}
        </dl>
      </Row>

      <Row title="Follow the academy" sub="New guides, lab write-ups and short breakdowns go out on these.">
        <table className="pg-table">
          <tbody>
            {SOCIALS.map((s) => (
              <tr key={s.id}>
                <th scope="row">{s.label}</th>
                <td>
                  <a href={s.href} target="_blank" rel="noopener noreferrer external" className="pg-in">
                    {s.handle}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Row>

      <section className="pg-end">
        <h2>Something missing, or something wrong?</h2>
        <p>
          Write to{' '}
          <a href={`mailto:${MAILBOX.address}`} className="pg-in">
            {MAILBOX.address}
          </a>
          . Questions about the lessons and group training go there too.
        </p>
      </section>
    </div>
  );
}
