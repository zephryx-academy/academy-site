'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import CopyButton from '@/components/CopyButton';
import recorded from '@/lib/homeLab.json';

type Answer = { status: string; body: unknown; log: string };
type Notes = Record<string, Answer>;

const LAST_NOTE = 6;
const MAX_LOG = 40;

/**
 * Replays answers recorded from the real lab app (scripts/record-home-lab.py).
 * Nothing is sent anywhere. An id outside the recording gets the recorded
 * "not found" with its own number in the log line, which is what the lab does
 * for every id that has no note.
 */
function answerFor(id: number, fixed: boolean): Answer {
  const notes = (fixed ? recorded.after : recorded.before) as Notes;
  const hit = notes[String(id)];
  if (hit) return hit;
  const miss = notes['999'];
  return { ...miss, log: miss.log.replace('/999 ', `/${id} `) };
}

// Logs in first, so it works when pasted next to a running lab. -0 is how the recording was made.
const asCurl = (id: number) =>
  `curl -s -c alice.jar -d 'username=alice&password=alice123' http://127.0.0.1:8000/login\ncurl -s -0 -b alice.jar http://127.0.0.1:8000/api/notes/${id}\n`;

const code = (a: Answer) => a.status.split(' ')[1];

type Entry = { key: number; line: string; other: boolean };

export default function HomeLab({ guideHref, guideMinutes }: { guideHref: string; guideMinutes: number }) {
  const [ready, setReady] = useState(false);
  const [value, setValue] = useState('1');
  const [answer, setAnswer] = useState<Answer>(recorded.list);
  const [sent, setSent] = useState<number | null>(null);
  // Whether the fix was in when the answer on screen came back, not whether it is in now.
  const [sentFixed, setSentFixed] = useState(false);
  const [fixed, setFixed] = useState(false);
  const [log, setLog] = useState<Entry[]>([{ key: 0, line: recorded.list.log, other: false }]);
  const [goals, setGoals] = useState({ own: false, bob: false, end: false, fix: false });
  const logRef = useRef<HTMLOListElement>(null);

  useEffect(() => setReady(true), []);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log]);

  const id = value === '' ? null : Number(value);

  const send = () => {
    if (id === null) return;
    const a = answerFor(id, fixed);
    const c = code(a);
    setAnswer(a);
    setSent(id);
    setSentFixed(fixed);
    setLog((l) => [...l, { key: l[l.length - 1].key + 1, line: a.log, other: id > 2 && id <= LAST_NOTE }].slice(-MAX_LOG));
    setGoals((g) => ({
      own: g.own || (c === '200' && id <= 2),
      bob: g.bob || (c === '200' && id === 3),
      end: g.end || (c === '404' && id > LAST_NOTE),
      fix: g.fix || (c === '403' && id === 3),
    }));
  };

  const step = (by: number) => setValue(String(Math.min(999, Math.max(0, (id ?? 0) + by))));

  const list = [
    { done: goals.own, text: 'Read a note that is yours' },
    { done: goals.bob, text: 'Read note 3, which is Bob’s' },
    { done: goals.end, text: 'Find where the notes end' },
    { done: goals.fix, text: 'Fix the bug, then try note 3 again' },
  ];
  const current = list.findIndex((g) => !g.done);
  const status = code(answer);
  const leaked = status === '200' && sent !== null && sent > 2;
  const bodyLines = JSON.stringify(answer.body, null, 2).split('\n');
  const readable = bodyLines.map((text) => ({ text, hot: leaked && /"(owner|body)"/.test(text) }));

  let title = 'Alice’s own notes are 1 and 2.';
  let text = 'That is the whole list the app gives her. The app never shows her a link to note 3. Try asking for it anyway.';
  if (sent !== null) {
    if (status === '403') {
      title = 'Now the server says no.';
      text = `Note ${sent} is not Alice’s, and the server checks that now. Look at the log too: a run of 403s from one user is easy to alert on.`;
    } else if (status === '404') {
      title = sent > LAST_NOTE ? 'Note 6 was the last one.' : 'There is no such note.';
      text =
        sent > LAST_NOTE
          ? 'A 404 tells an attacker where to stop counting. Every note before it can be read with Alice’s login.'
          : 'The numbers start at 1. Try counting up instead.';
      if (sentFixed) text = 'Nothing there, so this answer is the same with or without the fix.';
    } else if (leaked) {
      title = `Note ${sent} is not Alice’s.`;
      text =
        'The server checked that Alice was logged in. It never checked whose note this is. The bug is called IDOR, and the log shows a normal 200.';
    } else {
      title = 'That one is hers.';
      text = sentFixed
        ? 'The fix did not break anything: Alice can still read her own notes.'
        : 'Nothing wrong here. Owner 1 is Alice. Now change the number.';
    }
  }

  return (
    <section aria-labelledby="lab-title" className="ac-lab" data-ready={ready || undefined}>
      <div className="ac-top">
        <div className="ac-head">
          <h2 id="lab-title">Try your first attack</h2>
          <p>You are logged in as Alice. Change the number, press Send, and read a note that belongs to Bob.</p>
        </div>
        <div className="ac-goals">
          <h3>Objectives</h3>
          <ol>
            {list.map((g, i) => (
              <li key={g.text} data-state={g.done ? 'done' : i === current ? 'now' : undefined}>
                <span aria-hidden>{g.done ? '✓' : i + 1}</span>
                <span>
                  {g.text}
                  {g.done ? <span className="sr-only"> (done)</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="ac-wire">
        <div>
          <div className="ac-bar">
            <h3>Request</h3>
            <span className="ac-js ac-copy">
              <CopyButton text={asCurl(id ?? 1)} label="this request as curl commands" />
            </span>
            <button type="button" className="ac-send ac-js" onClick={send} disabled={id === null}>
              Send
            </button>
          </div>
          <div className="ac-code">
            <div className="hot ac-req">
              GET /api/notes/
              <span className="ac-num">
                <button type="button" className="ac-js" onClick={() => step(-1)} aria-label="One note down" disabled={id === 0}>
                  −
                </button>
                <input
                  aria-label="Note number"
                  inputMode="numeric"
                  autoComplete="off"
                  value={value}
                  readOnly={!ready}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                    setValue(digits === '' ? '' : String(Number(digits)));
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                />
                <button type="button" className="ac-js" onClick={() => step(1)} aria-label="One note up" disabled={id === 999}>
                  +
                </button>
              </span>{' '}
              HTTP/1.0
            </div>
            {recorded.headers.map((h) => (
              <div key={h}>{h}</div>
            ))}
          </div>
        </div>
        <div>
          <div className="ac-bar">
            <h3>Response</h3>
            <span className="ac-from">{sent === null ? 'to GET /api/notes' : `to note ${sent}`}</span>
            <span className="ac-status" data-code={status}>
              {answer.status.replace(/^\S+ /, '')}
            </span>
          </div>
          <div className="ac-code" tabIndex={0} role="group" aria-label="Response body">
            {readable.map((l, i) => (
              <div key={i} className={l.hot ? 'hot' : undefined}>
                {l.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="ac-after">
        <div className="ac-say">
          <div role="status">
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
          <div className="ac-act">
            {goals.bob ? (
              <button
                type="button"
                className="ac-ghost ac-js"
                aria-pressed={fixed}
                onClick={() => setFixed((f) => !f)}
              >
                {fixed ? 'Fix is on. Take it out' : 'Put the fix in'}
              </button>
            ) : null}
            <Link href={guideHref} className="ac-link">
              Do it for real, {guideMinutes} min guide
            </Link>
          </div>
          {fixed ? (
            <pre className="ac-fix" tabIndex={0} aria-label="The fix, two lines of Python">
              <code>{"if r[1] != me[0]:\n    return self.j(403, {'error': 'forbidden'})"}</code>
            </pre>
          ) : null}
        </div>
        <div className="ac-log">
          <h3>Meanwhile, in access.log</h3>
          <ol ref={logRef} tabIndex={0} aria-label="Lines the lab wrote to its access log">
            {log.map((e) => (
              <li key={e.key} data-other={e.other || undefined}>
                {e.line}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className="ac-note">
        These are recorded answers from the academy&rsquo;s own practice app. Nothing you type leaves this page.{' '}
        <a href="/labs/vulnlab.py">Read or download the app</a> to run it yourself.
      </p>
    </section>
  );
}
