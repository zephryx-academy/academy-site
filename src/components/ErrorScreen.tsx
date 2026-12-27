import Link from 'next/link';
import PageSignal from '@/components/PageSignal';
import ServerAnswer from '@/components/ServerAnswer';

type Action = { href: string; label: string };

/** The 404 page. The first action is the main one. */
export default function ErrorScreen({
  code,
  title,
  message,
  actions,
}: {
  code: number;
  title: string;
  message: string;
  actions: [Action, ...Action[]];
}) {
  const [main, ...rest] = actions;
  return (
    <>
      <section className="ln-top ln-error">
        <PageSignal caption="Only noise on this one" />
        <p className="ln-code404" aria-hidden="true">
          {code}
        </p>
        <h1>
          <span className="sr-only">Error {code}: </span>
          {title}
        </h1>
        <p>{message}</p>
        <div className="ln-actions">
          <Link href={main.href} className="ln-btn">
            {main.label}
          </Link>
          {rest.map((a) => (
            <Link key={a.href} href={a.href} className="ln-btn ln-btn--line">
              {a.label}
            </Link>
          ))}
        </div>
      </section>
      <ServerAnswer code={code} />
    </>
  );
}
