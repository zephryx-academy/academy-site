/**
 * Step-through scenes that guides embed with `::scene <id>` and that the
 * /attacks/ pages are generated from.
 *
 * Pure data, no Node built-ins, so the guide parser (which validates ids at
 * build time), the client component and the attack pages can all import it.
 *
 * Two layouts:
 *   - 'ports': one source probing the ports of one target (scans).
 *   - 'flow':  messages between 2-3 actors laid out left to right (web attacks).
 *
 * THE RULE: every scene carries a `verified` record, and every claim in it
 * about what a technique leaves in a log or on the wire was taken from a real
 * run in the lab described there. Parts that were not captured go in
 * `notVerified` and are shown to the reader. A scene with no capture does not
 * belong in this file.
 *
 * Text fields accept the guide inline subset (`code`, **bold**), parsed by the
 * renderer, never injected as HTML.
 */

// ----------------------------------------------------------------- shared

export type Verified = {
  /** YYYY-MM-DD the capture was taken. */
  date: string;
  /** Tool and system versions the capture came from. */
  env: string;
  /** What was run, in one sentence. */
  method: string;
  /** Claims in the scene that were NOT reproduced in the capture. Shown to the reader. */
  notVerified?: string[];
};

export const ATTACK_CATEGORIES = ['Reconnaissance', 'Injection', 'Client-side', 'Access control'] as const;
export type AttackCategory = (typeof ATTACK_CATEGORIES)[number];

export type AttackInfo = {
  name: string;
  category: AttackCategory;
  summary: string;
  attackerDoes: string;
  defenderSees: string;
  fix: string;
  /** Where the long-form version lives: a guide slug and one of its heading ids. */
  guide?: { slug: string; heading: string };
};

export type DataItem = { label: string; value: string };
export type LogLine = { file: string; line: string };

type StepBase = {
  title: string;
  /** Plain-language explanation of what is happening. */
  what: string;
  /** What changed on the wire. */
  changed: string;
  /** What the SOC / sensor sees at this point. */
  soc: string;
  /** Exact values worth copying: requests, queries, responses. Shown monospace with copy. */
  data?: DataItem[];
  /** Real log lines from the capture. Shown monospace with copy. */
  logs?: LogLine[];
};

type SceneBase = {
  id: string;
  title: string;
  /** Footnote under the scene. */
  note: string;
  verified: Verified;
  attack?: AttackInfo;
};

// ------------------------------------------------------------------ ports

export const PACKET_KINDS = ['SYN', 'SYN/ACK', 'RST', 'RST/ACK'] as const;
export type PacketKind = (typeof PACKET_KINDS)[number];

export const VERDICTS = ['open', 'closed', 'filtered'] as const;
export type Verdict = (typeof VERDICTS)[number];

export type ScenePacket = {
  /** Index into `rows`. */
  row: number;
  /** out = source to target, in = target back to source. */
  dir: 'out' | 'in';
  kind: PacketKind;
  /** Extra delay inside the step, ms. */
  delay?: number;
  /** If set, the packet stops at this fraction of its path and is marked dropped. */
  dropAt?: number;
};

export type PortsStep = StepBase & {
  packets?: ScenePacket[];
  /** Port verdicts visible after this step, keyed by row index. */
  verdicts?: Partial<Record<number, Verdict>>;
  /** Zoom-out step: many probes, a counter, ports dimmed. Only the last step. */
  sweep?: { count: number; label: string };
};

export type PortsScene = SceneBase & {
  layout: 'ports';
  source: { label: string; sub: string };
  target: { label: string };
  rows: { port: string; service: string; /** A firewall drop rule sits in front of this row. */ guarded?: boolean }[];
  steps: PortsStep[];
};

// ------------------------------------------------------------------- flow

export const ACTOR_ROLES = ['attacker', 'victim', 'app', 'db'] as const;
export type ActorRole = (typeof ACTOR_ROLES)[number];
export type Actor = { id: string; role: ActorRole; name: string; sub: string };

export const FLOW_TONES = ['req', 'res', 'err'] as const;
export type FlowTone = (typeof FLOW_TONES)[number];
export type FlowMessage = {
  from: string;
  to: string;
  /** Short text on the moving pill. */
  label: string;
  /** req = request, res = normal response, err = error or leaked data. */
  tone: FlowTone;
  /** Delay inside the step, ms. */
  delay?: number;
};

export const BADGE_TONES = ['ok', 'bad', 'warn'] as const;
export type BadgeTone = (typeof BADGE_TONES)[number];
export type Badge = { actor: string; text: string; tone: BadgeTone };

export type FlowStep = StepBase & {
  messages?: FlowMessage[];
  /** Short status chips under actors, visible during this step. */
  badges?: Badge[];
};

export type FlowScene = SceneBase & {
  layout: 'flow';
  actors: Actor[];
  steps: FlowStep[];
};

export type Scene = PortsScene | FlowScene;
export type SceneStep = PortsStep | FlowStep;

// ------------------------------------------------------------------- data

const LAB_WEB =
  'VulnLab (public/labs/vulnlab.py) on loopback, Python 3.13, curl 8.5.0, Chromium via Playwright';

export const SCENES: Record<string, Scene> = {
  // ---------------------------------------------------------------- SYN scan
  'syn-scan': {
    id: 'syn-scan',
    layout: 'ports',
    title: 'One SYN scan, three ports, two sides of the wire',
    source: { label: 'Kali · lab', sub: 'nmap -sS' },
    target: { label: 'TARGET 10.10.10.5' },
    rows: [
      { port: '22', service: 'ssh' },
      { port: '23', service: 'telnet' },
      { port: '8080', service: 'http-alt', guarded: true },
    ],
    note:
      'Real Nmap picks ports in random order; the scene takes them one at a time for clarity. Zeek conn states were not re-captured, so confirm them against your own capture: Zeek version and sensor placement change what you get.',
    verified: {
      date: '2026-12-17',
      env: 'Nmap 7.94, tcpdump 4.99, Linux, loopback target',
      method:
        'nmap -sS against one open, one closed and one iptables-dropped port, captured with tcpdump; then a 100-port scan counted with the guide’s tcpdump one-liner.',
      notVerified: ['Zeek conn states (RSTO, REJ, S0): Zeek was not available in the lab'],
    },
    attack: {
      name: 'TCP SYN port scan',
      category: 'Reconnaissance',
      summary: 'Find which ports on a host are listening without ever completing a connection.',
      attackerDoes:
        'Sends a bare SYN to each port and reads the reply. SYN/ACK means open, RST means closed, silence means filtered. When a port is open, Nmap answers with a RST instead of the final ACK, so the handshake never completes and no data is exchanged.',
      defenderSees:
        'Counts, not single packets: one source address touching many distinct destination ports in a short window. In the lab, a 100-port scan produced 100 distinct destination ports from one source. A silently dropped port gets the SYN twice.',
      fix: 'A reachable port will always answer a SYN, so reduce what is reachable (default-deny firewall) and detect the per-source count of distinct ports. Write the rule for the slow scanner too, over long windows.',
      guide: { slug: 'recon-with-nmap', heading: 'step-2-port-scanning-what-is-listening' },
    },
    steps: [
      {
        title: 'Setup: one attacker, one target',
        what: 'Nmap will probe three TCP ports on the target. Each port is in a different state, so you will see all three outcomes.',
        changed: 'Nothing yet. No packets sent.',
        soc: 'Quiet. From the sensor’s side the scan has not started.',
      },
      {
        title: 'SYN to port 22',
        what: 'Nmap opens with a bare SYN. It is asking: is anything listening here?',
        changed: 'attacker → 22 : **SYN**',
        soc: 'One SYN to one port. Harmless on its own. Scans are about counts, not single packets.',
        packets: [{ row: 0, dir: 'out', kind: 'SYN' }],
      },
      {
        title: 'SYN/ACK comes back: port 22 is open',
        what: 'Something is listening, so the target agrees to the handshake. This reply is the whole reason Nmap says “open”.',
        changed: '22 → attacker : **SYN/ACK**. Port 22 verdict: **open**.',
        soc: 'The target answered, but the handshake is not finished yet.',
        packets: [{ row: 0, dir: 'in', kind: 'SYN/ACK' }],
        verdicts: { 0: 'open' },
      },
      {
        title: 'Attacker sends RST and never completes',
        what: 'A normal client would send ACK. Nmap sends RST instead, so the connection is torn down before any data moves.',
        changed: 'attacker → 22 : **RST**. A capture on the target shows SYN, SYN/ACK, RST. No data is ever exchanged.',
        soc: 'tcpdump shows those three packets. Zeek conn state for an open port under a SYN scan: **RSTO**.',
        packets: [{ row: 0, dir: 'out', kind: 'RST' }],
        verdicts: { 0: 'open' },
      },
      {
        title: 'Port 23: RST/ACK means closed',
        what: 'The host is reachable but nothing is listening on 23, so the target’s TCP stack rejects the SYN.',
        changed: 'attacker → 23 : **SYN**. 23 → attacker : **RST/ACK**. Port 23 verdict: **closed**.',
        soc: 'Two packets, no handshake. Zeek conn state: **REJ**.',
        packets: [
          { row: 1, dir: 'out', kind: 'SYN' },
          { row: 1, dir: 'in', kind: 'RST/ACK', delay: 1000 },
        ],
        verdicts: { 0: 'open', 1: 'closed' },
      },
      {
        title: 'Port 8080: silence means filtered',
        what: 'A firewall drops the SYN. No SYN/ACK, no RST, nothing comes back, and with no reply Nmap can only report the port as filtered.',
        changed: 'attacker → 8080 : **SYN**, dropped, no reply. In the lab capture Nmap sent the SYN a second time, got nothing again, then reported **filtered**.',
        soc: 'SYN seen, no reply, and the same SYN repeated. Zeek conn state: **S0**.',
        packets: [
          { row: 2, dir: 'out', kind: 'SYN', dropAt: 0.62 },
          { row: 2, dir: 'out', kind: 'SYN', dropAt: 0.62, delay: 1100 },
        ],
        verdicts: { 0: 'open', 1: 'closed', 2: 'filtered' },
      },
      {
        title: 'Zoom out: this is what gets detected',
        what: 'Repeat that across 100 ports and the target sees first-packets to 100 distinct ports from one address.',
        changed: 'attacker → many ports : **SYN, SYN, SYN, …**',
        soc: 'One source address touching many distinct destination ports in a short window. A legitimate client rarely touches more than a handful. That count, per source, per window, is the core of every port-scan detection.',
        verdicts: { 0: 'open', 1: 'closed', 2: 'filtered' },
        sweep: { count: 100, label: 'distinct dst ports · 1 source' },
      },
    ],
  },

  // ---------------------------------------------------------- SQL injection
  'sql-injection': {
    id: 'sql-injection',
    layout: 'flow',
    title: 'SQL injection on a search box: probe, map, extract, fix',
    actors: [
      { id: 'atk', role: 'attacker', name: 'Attacker', sub: 'curl · lab' },
      { id: 'app', role: 'app', name: 'Web app', sub: 'GET /search?q=' },
      { id: 'db', role: 'db', name: 'Database', sub: 'SQLite · notes, users' },
    ],
    note:
      'Every request, response and log line here was captured from a real run of the lab app. The admin password in the lab is random on every start, so it is not shown. A real WAF, proxy or different database changes the exact error text and log format.',
    verified: {
      date: '2026-12-17',
      env: LAB_WEB,
      method:
        'Ran the five requests in order against the lab, copied the access.log and app.log lines, re-ran the UNION request against a copy with only the parameterised-query fix applied, and tried a comment-as-whitespace and a mixed-case UNION against the guide’s keyword grep.',
    },
    attack: {
      name: 'SQL injection (UNION-based)',
      category: 'Injection',
      summary: 'User input is pasted into a SQL string, so the input can change what the query does.',
      attackerDoes:
        'Probes with a single quote to confirm the input reaches the query, counts the query’s columns with ORDER BY, then uses UNION SELECT to read a different table through the same page.',
      defenderSees:
        'A stepped sequence in the web log: a lone quote returning 500, ORDER BY stepping up until another 500, then UNION SELECT returning a larger 200. The application log adds a sql_error line for each failure.',
      fix: 'Parameterised queries, so the input is passed as data and never parsed as SQL. Also stop returning raw database errors to the client.',
      guide: { slug: 'manual-web-app-testing', heading: 'step-4-injection-when-input-becomes-code' },
    },
    steps: [
      {
        title: 'A normal search',
        what: 'The search page builds its SQL by pasting your text into a string. With an ordinary word that works fine, which is why the bug is easy to miss.',
        changed: 'attacker → app : the request. app → database : the query below. Two rows come back and the page lists them.',
        soc: 'An ordinary 200 in the access log. Nothing to see.',
        messages: [
          { from: 'atk', to: 'app', label: 'GET q=hello', tone: 'req' },
          { from: 'app', to: 'db', label: 'SELECT … LIKE', tone: 'req', delay: 900 },
          { from: 'db', to: 'app', label: '2 rows', tone: 'res', delay: 1800 },
          { from: 'app', to: 'atk', label: '200 OK', tone: 'res', delay: 2700 },
        ],
        data: [
          { label: 'Request', value: 'GET /search?q=hello' },
          { label: 'Query the app builds', value: "SELECT id, title FROM notes WHERE public=1 AND title LIKE '%hello%'" },
        ],
        logs: [
          {
            file: 'access.log',
            line: '127.0.0.1 - - [17/Dec/2026:05:13:01 +0000] "GET /search?q=hello HTTP/1.0" 200 93 "-" "curl/8.5.0"',
          },
        ],
      },
      {
        title: 'A single quote breaks the query',
        what: 'The quote ends the SQL string early and leaves the query malformed, so the database rejects it. Worse, the app sends the raw database error back to the client, which confirms the input is reaching SQL.',
        changed: 'attacker → app : a single quote as the search term. The database errors and the app answers **500** with the database’s own message.',
        soc: 'A 500 from /search and, in the application log, the database error itself. This is the first sign of someone probing for injection.',
        messages: [
          { from: 'atk', to: 'app', label: "GET q='", tone: 'req' },
          { from: 'app', to: 'db', label: 'broken SQL', tone: 'req', delay: 900 },
          { from: 'db', to: 'app', label: 'syntax error', tone: 'err', delay: 1800 },
          { from: 'app', to: 'atk', label: '500 + DB error', tone: 'err', delay: 2700 },
        ],
        badges: [
          { actor: 'db', text: 'rejects the query', tone: 'bad' },
          { actor: 'app', text: 'leaks DB error', tone: 'bad' },
        ],
        data: [
          { label: 'Request', value: "GET /search?q='" },
          { label: 'Response body', value: 'Database error: unrecognized token: "\'"' },
        ],
        logs: [
          {
            file: 'access.log',
            line: '127.0.0.1 - - [17/Dec/2026:05:13:01 +0000] "GET /search?q=%27 HTTP/1.0" 500 39 "-" "curl/8.5.0"',
          },
          { file: 'app.log', line: 'sql_error user=- error="unrecognized token: "\'""' },
        ],
      },
      {
        title: 'Count the columns with ORDER BY',
        what: 'A UNION only works if both queries return the same number of columns. ORDER BY n is fine until n is larger than the column count, so the first failure gives the answer.',
        changed: '`ORDER BY 2` returns **200**. `ORDER BY 3` returns **500** with a column-count error, so the query has two columns.',
        soc: 'The same source sends a stepped sequence: a 200, then a 500. The application log gets a second sql_error line.',
        messages: [
          { from: 'atk', to: 'app', label: 'ORDER BY 2', tone: 'req' },
          { from: 'app', to: 'atk', label: '200 OK', tone: 'res', delay: 900 },
          { from: 'atk', to: 'app', label: 'ORDER BY 3', tone: 'req', delay: 1800 },
          { from: 'app', to: 'atk', label: '500 + DB error', tone: 'err', delay: 2700 },
        ],
        badges: [{ actor: 'app', text: 'errors at n=3', tone: 'warn' }],
        data: [
          { label: 'Request (works)', value: "GET /search?q=zzz' ORDER BY 2--" },
          { label: 'Request (fails)', value: "GET /search?q=zzz' ORDER BY 3--" },
          { label: 'Response to the failing one', value: 'Database error: 1st ORDER BY term out of range - should be between 1 and 2' },
        ],
        logs: [
          {
            file: 'access.log',
            line:
              '127.0.0.1 - - [17/Dec/2026:05:13:01 +0000] "GET /search?q=zzz%27+ORDER+BY+2-- HTTP/1.0" 200 47 "-" "curl/8.5.0"\n' +
              '127.0.0.1 - - [17/Dec/2026:05:13:01 +0000] "GET /search?q=zzz%27+ORDER+BY+3-- HTTP/1.0" 500 74 "-" "curl/8.5.0"',
          },
          { file: 'app.log', line: 'sql_error user=- error="1st ORDER BY term out of range - should be between 1 and 2"' },
        ],
      },
      {
        title: 'UNION SELECT reads another table',
        what: 'The attacker appends a second query. The first half matches nothing, so only the injected rows appear: every username and password in the users table, through a page meant to search notes.',
        changed: 'The page lists all three accounts with their passwords. The `--` comments out the rest of the original query.',
        soc: 'The status is 200, so a status-code rule sees nothing. The response is bigger (170 bytes here against 93 for the normal search) and `UNION SELECT` is sitting in the URL.',
        messages: [
          { from: 'atk', to: 'app', label: 'UNION SELECT users', tone: 'req' },
          { from: 'app', to: 'db', label: 'injected query', tone: 'err', delay: 900 },
          { from: 'db', to: 'app', label: 'users table rows', tone: 'err', delay: 1800 },
          { from: 'app', to: 'atk', label: '200 + all users', tone: 'err', delay: 2700 },
        ],
        badges: [
          { actor: 'db', text: 'runs attacker SQL', tone: 'bad' },
          { actor: 'atk', text: 'got all passwords', tone: 'warn' },
        ],
        data: [
          { label: 'Request', value: "GET /search?q=zzz' UNION SELECT id, username||':'||password FROM users--" },
          {
            label: 'Query the app now runs',
            value:
              "SELECT id, title FROM notes WHERE public=1 AND title LIKE '%zzz' UNION SELECT id, username||':'||password FROM users--%'",
          },
          { label: 'Rows in the page', value: '1: alice:alice123\n2: bob:bob123\n3: admin:<random, per lab run>' },
        ],
        logs: [
          {
            file: 'access.log',
            line:
              '127.0.0.1 - - [17/Dec/2026:05:13:01 +0000] "GET /search?q=zzz%27+UNION+SELECT+id%2c+username%7c%7c%27%3a%27%7c%7cpassword+FROM+users-- HTTP/1.0" 200 170 "-" "curl/8.5.0"',
          },
        ],
      },
      {
        title: 'Read the log in order',
        what: 'No single line proves anything. The order does: a quote, a stepped ORDER BY, then a UNION.',
        changed: 'Nothing new on the wire. This step is the web log and application log, side by side.',
        soc: 'A 500, then another 500 after a stepped ORDER BY, then a larger 200 with UNION SELECT. A keyword match on `union select` catches the lazy attacker, but `UNION/**/SELECT` still returned every user in the lab and slipped past the guide’s case-insensitive grep. A case-sensitive match also misses mixed case like `UnIoN SeLeCt`, which a case-insensitive one still catches. The 500 plus sql_error pairing is the sturdier signal.',
        logs: [
          {
            file: 'access.log',
            line:
              '"GET /search?q=hello HTTP/1.0" 200 93\n' +
              '"GET /search?q=%27 HTTP/1.0" 500 39\n' +
              '"GET /search?q=zzz%27+ORDER+BY+2-- HTTP/1.0" 200 47\n' +
              '"GET /search?q=zzz%27+ORDER+BY+3-- HTTP/1.0" 500 74\n' +
              '"GET /search?q=zzz%27+UNION+SELECT+id%2c+username%7c%7c%27%3a%27%7c%7cpassword+FROM+users-- HTTP/1.0" 200 170',
          },
          {
            file: 'app.log',
            line:
              'sql_error user=- error="unrecognized token: "\'""\n' +
              'sql_error user=- error="1st ORDER BY term out of range - should be between 1 and 2"',
          },
        ],
      },
      {
        title: 'The fix: a parameterised query',
        what: 'The query text is fixed and the search term is passed separately, so the database treats it as data and never parses it as SQL. The same attack now just searches for a very strange title.',
        changed: 'attacker → app : the same UNION request. The database gets the query with a `?` and the term as a separate value. It returns **0 rows**, and the page list is empty.',
        soc: 'The attempt is still in the access log. Parameterising removes the vulnerability, not the evidence that someone tried it.',
        messages: [
          { from: 'atk', to: 'app', label: 'same UNION request', tone: 'req' },
          { from: 'app', to: 'db', label: 'query + parameter', tone: 'req', delay: 900 },
          { from: 'db', to: 'app', label: '0 rows', tone: 'res', delay: 1800 },
          { from: 'app', to: 'atk', label: '200, empty list', tone: 'res', delay: 2700 },
        ],
        badges: [{ actor: 'db', text: 'term is only data', tone: 'ok' }],
        data: [
          { label: 'Fixed query', value: 'SELECT id, title FROM notes WHERE public=1 AND title LIKE ?' },
          { label: 'Parameter', value: "'%' + term + '%'  (the term is the whole UNION string)" },
        ],
        logs: [
          {
            file: 'access.log',
            line:
              '127.0.0.1 - - [17/Dec/2026:05:14:20 +0000] "GET /search?q=zzz%27+UNION+SELECT+id%2c+username%7c%7c%27%3a%27%7c%7cpassword+FROM+users-- HTTP/1.0" 200 88 "-" "curl/8.5.0"',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------ reflected XSS
  'reflected-xss': {
    id: 'reflected-xss',
    layout: 'flow',
    title: 'Reflected XSS: one crafted link, one logged-in victim',
    actors: [
      { id: 'atk', role: 'attacker', name: 'Attacker', sub: 'crafts a link' },
      { id: 'vic', role: 'victim', name: 'Victim', sub: 'logged-in browser' },
      { id: 'app', role: 'app', name: 'Web app', sub: 'GET /search?q=' },
    ],
    note:
      'The script execution and the cookie read were reproduced in a real Chromium run against the lab. The payload only reads the cookie in a dialog; nothing is sent anywhere. The lab cookie has no HttpOnly flag on purpose, which is what makes it readable.',
    verified: {
      date: '2026-12-17',
      env: LAB_WEB,
      method:
        'Logged in as a lab user in headless Chromium, loaded the crafted URL and recorded the dialog and the page HTML; repeated against a copy with the output-encoding fix applied.',
    },
    attack: {
      name: 'Reflected cross-site scripting (XSS)',
      category: 'Client-side',
      summary: 'The app echoes part of the request into the page without encoding it, so a crafted link makes the victim’s browser run the attacker’s script.',
      attackerDoes:
        'Builds a URL that carries a script payload in a parameter the page reflects, and gets a logged-in victim to open it. The script runs with the app’s origin, so it can read anything the page can.',
      defenderSees:
        'The delivering request in the web log, with the payload URL-encoded. A browser logged uppercase hex (%3C) and %20 for spaces, while curl logged lowercase (%3c), so match case-insensitively. The execution itself is invisible server-side.',
      fix: 'Encode output for the context it lands in. A Content-Security-Policy is a good second layer, not a replacement. Setting HttpOnly on the session cookie limits what a script can steal, but is a separate fix.',
      guide: { slug: 'manual-web-app-testing', heading: 'reflected-xss' },
    },
    steps: [
      {
        title: 'The bug: the term is echoed back as HTML',
        what: 'The search page puts your term straight into the HTML. The result titles are encoded but the term is not, which is a partial fix, the most common kind.',
        changed: 'Nothing sent yet. The vulnerable line is the page template.',
        soc: 'Nothing yet. There is no request to see.',
        data: [{ label: 'Vulnerable template', value: "'<h1>Results for %s</h1><ul>%s</ul>' % (term, items)" }],
      },
      {
        title: 'The attacker crafts a link',
        what: 'Reflected XSS needs the victim to load a URL that carries the payload. How it gets there is up to the attacker: a message, a page, an email.',
        changed: 'attacker → victim : a link whose `q` parameter is an HTML tag with an `onload` handler.',
        soc: 'Nothing on the app side. The attack is inside a message the app never sees.',
        messages: [{ from: 'atk', to: 'vic', label: 'link with payload', tone: 'req' }],
        data: [{ label: 'The link', value: 'http://127.0.0.1:8000/search?q=<svg onload=alert(document.cookie)>' }],
      },
      {
        title: 'The victim’s browser requests it',
        what: 'The victim is logged in, so the request carries their session. The app echoes the term back unencoded in the response.',
        changed: 'victim → app : the request. app → victim : a 200 whose body contains the payload, exactly as sent.',
        soc: 'The delivering request is in the access log, as the victim’s user, with the payload URL-encoded. This is the only server-side trace.',
        messages: [
          { from: 'vic', to: 'app', label: 'GET /search?q=<svg…', tone: 'req' },
          { from: 'app', to: 'vic', label: '200 + payload', tone: 'err', delay: 1000 },
        ],
        badges: [{ actor: 'app', text: 'echoes the term', tone: 'bad' }],
        data: [{ label: 'Response body', value: '<h1>Results for <svg onload=alert(document.cookie)></h1><ul></ul>' }],
        logs: [
          {
            file: 'access.log',
            line:
              '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /search?q=%3Csvg%20onload%3Dalert(document.cookie)%3E HTTP/1.0" 200 65 "-" "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.8127.88 Safari/537.36"',
          },
        ],
      },
      {
        title: 'The browser runs it, inside the app’s origin',
        what: 'The browser parses the echoed text as an element and fires `onload`. The script runs as part of the app, so it can read what the page can read. In the lab that includes the session cookie, because it has no HttpOnly flag.',
        changed: 'In a real Chromium run the dialog showed the cookie: `sid=` followed by 32 hex characters.',
        soc: 'Nothing in the server logs for this step. The script executes in the browser. The server only ever recorded the request that delivered it.',
        badges: [{ actor: 'vic', text: 'script runs', tone: 'bad' }],
        data: [{ label: 'Dialog text (lab run)', value: 'sid=<32 hex characters>' }],
      },
      {
        title: 'The fix: encode output',
        what: 'The term is HTML-encoded before it goes into the page, so the browser shows it as text instead of parsing it as an element.',
        changed: 'The same link now returns the term as `&lt;svg …&gt;` and the browser displays it as text. No dialog appeared in Chromium.',
        soc: 'The attempt is still in the access log. Encoding removes the bug, not the evidence. The cookie was still readable by JavaScript in this run, since HttpOnly is a separate fix.',
        messages: [
          { from: 'vic', to: 'app', label: 'GET /search?q=<svg…', tone: 'req' },
          { from: 'app', to: 'vic', label: '200, term as text', tone: 'res', delay: 1000 },
        ],
        badges: [
          { actor: 'app', text: 'encodes the term', tone: 'ok' },
          { actor: 'vic', text: 'shows text only', tone: 'ok' },
        ],
        data: [
          { label: 'Fix', value: 'html.escape(term)' },
          { label: 'Response body', value: '<h1>Results for &lt;svg onload=alert(1)&gt;</h1><ul></ul>' },
        ],
      },
    ],
  },

  // -------------------------------------------------------------------- IDOR
  idor: {
    id: 'idor',
    layout: 'flow',
    title: 'IDOR: a valid login, someone else’s note',
    actors: [
      { id: 'atk', role: 'attacker', name: 'Alice', sub: 'ordinary logged-in user' },
      { id: 'app', role: 'app', name: 'Web app', sub: 'GET /api/notes/<id>' },
      { id: 'db', role: 'db', name: 'Database', sub: 'SQLite · notes' },
    ],
    note:
      'Every request, response and log line here was captured from a real run of the lab app. Note that the web log has no way to say whose note was read: that information only exists in the application.',
    verified: {
      date: '2026-12-17',
      env: LAB_WEB,
      method:
        'Logged in as a lab user, listed that user’s notes, fetched another user’s note, walked IDs 1 to 7 and copied the access.log lines; then repeated against a copy with the ownership check applied.',
    },
    attack: {
      name: 'IDOR (insecure direct object reference)',
      category: 'Access control',
      summary: 'The app checks you are logged in but never checks the object is yours, so changing an ID returns someone else’s data.',
      attackerDoes:
        'Logs in with an ordinary account, requests an object by ID, then changes the ID to one that belongs to another user and walks the range to see how far it goes.',
      defenderSees:
        'Almost nothing in the web log: each request is a valid user getting a 200. The signal is one user stepping through sequential IDs, including ones that are not theirs, which the web log alone cannot confirm because it does not record who owns the object.',
      fix: 'After every object lookup, check the object belongs to the caller. Log owner and requester in the application so a mismatch becomes a one-line detection. Retest every ID, not just your exact exploit.',
      guide: { slug: 'manual-web-app-testing', heading: 'step-3-access-control-the-bug-scanners-miss' },
    },
    steps: [
      {
        title: 'Alice lists her own notes',
        what: 'Alice is an ordinary user. The list endpoint filters by her user ID, so she sees only her two notes.',
        changed: 'alice → app : the list request. The app asks the database for notes owned by Alice and returns IDs 1 and 2.',
        soc: 'A normal request from a logged-in user. Nothing unusual.',
        messages: [
          { from: 'atk', to: 'app', label: 'GET /api/notes', tone: 'req' },
          { from: 'app', to: 'db', label: 'owner = alice', tone: 'req', delay: 900 },
          { from: 'db', to: 'app', label: '2 rows', tone: 'res', delay: 1800 },
          { from: 'app', to: 'atk', label: '200: ids 1, 2', tone: 'res', delay: 2700 },
        ],
        data: [{ label: 'Response', value: '[{"id": 1, "title": "Alice groceries"}, {"id": 2, "title": "Alice public hello"}]' }],
        logs: [
          {
            file: 'access.log',
            line: '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes HTTP/1.0" 200 81 "-" "curl/8.5.0"',
          },
        ],
      },
      {
        title: 'She asks for note 3 instead',
        what: 'Note 3 belongs to Bob. The by-ID endpoint checks that Alice is logged in, looks the note up, and returns it. It never compares the note’s owner with Alice.',
        changed: 'alice → app : GET /api/notes/3. The database returns Bob’s row and the app returns it with a **200**.',
        soc: 'This line looks exactly like Alice reading her own note: right user, status 200. Nothing in the web log says the note is not hers.',
        messages: [
          { from: 'atk', to: 'app', label: 'GET /api/notes/3', tone: 'req' },
          { from: 'app', to: 'db', label: 'id = 3', tone: 'req', delay: 900 },
          { from: 'db', to: 'app', label: "Bob's row", tone: 'err', delay: 1800 },
          { from: 'app', to: 'atk', label: "200: Bob's note", tone: 'err', delay: 2700 },
        ],
        badges: [{ actor: 'app', text: 'checks login only', tone: 'bad' }],
        data: [
          {
            label: 'Response',
            value: '{"id": 3, "owner": 2, "title": "Bob private plans", "body": "bob-secret-note: the wifi password is hunter2"}',
          },
        ],
        logs: [
          {
            file: 'access.log',
            line: '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes/3 HTTP/1.0" 200 108 "-" "curl/8.5.0"',
          },
        ],
      },
      {
        title: 'She walks the ID range',
        what: 'Now she tries every ID from 1 up. The first 404 also tells her where the data ends.',
        changed: 'IDs 1 to 6 return **200**, including other users’ and the admin’s notes. ID 7 returns **404**.',
        soc: 'Here the signal appears: one user stepping through sequential IDs within the same second, including IDs that are not hers. The web log cannot say whose they are, because the app does not log the owner.',
        messages: [
          { from: 'atk', to: 'app', label: 'GET /api/notes/1..7', tone: 'req' },
          { from: 'app', to: 'atk', label: '200 ×6, then 404', tone: 'err', delay: 1100 },
        ],
        badges: [{ actor: 'atk', text: 'read all 6 notes', tone: 'warn' }],
        logs: [
          {
            file: 'access.log',
            line:
              '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes/1 HTTP/1.0" 200 71\n' +
              '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes/2 HTTP/1.0" 200 77\n' +
              '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes/3 HTTP/1.0" 200 108\n' +
              '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes/4 HTTP/1.0" 200 73\n' +
              '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes/5 HTTP/1.0" 200 98\n' +
              '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes/6 HTTP/1.0" 200 71\n' +
              '127.0.0.1 - alice [17/Dec/2026:05:13:09 +0000] "GET /api/notes/7 HTTP/1.0" 404 22',
          },
        ],
      },
      {
        title: 'The fix: check ownership',
        what: 'After the lookup, compare the note’s owner with the logged-in user. Retesting means proving the bug is gone for every ID, not that one payload stopped working.',
        changed: 'Note 1 still returns **200**. Note 3 now returns **403**. Note 7 still returns **404**, so whether an ID exists still leaks.',
        soc: 'A run of 403s on /api/notes/<id> from one user is itself an alert: it is someone probing objects that are not theirs.',
        messages: [
          { from: 'atk', to: 'app', label: 'GET /api/notes/3', tone: 'req' },
          { from: 'app', to: 'db', label: 'id = 3', tone: 'req', delay: 900 },
          { from: 'db', to: 'app', label: "Bob's row", tone: 'res', delay: 1800 },
          { from: 'app', to: 'atk', label: '403 forbidden', tone: 'res', delay: 2700 },
        ],
        badges: [{ actor: 'app', text: 'owner ≠ caller', tone: 'ok' }],
        data: [
          {
            label: 'Fix, after the lookup',
            value: "if r[1] != me[0]:\n    return self.j(403, {'error': 'forbidden'})",
          },
        ],
        logs: [
          {
            file: 'access.log',
            line:
              '127.0.0.1 - alice [17/Dec/2026:05:13:21 +0000] "GET /api/notes/1 HTTP/1.0" 200 71\n' +
              '127.0.0.1 - alice [17/Dec/2026:05:13:21 +0000] "GET /api/notes/3 HTTP/1.0" 403 22\n' +
              '127.0.0.1 - alice [17/Dec/2026:05:13:21 +0000] "GET /api/notes/7 HTTP/1.0" 404 22',
          },
        ],
      },
    ],
  },
};

// ------------------------------------------------------------- validation

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_PILL = 22;
const MAX_BADGE = 18;

function validateCommon(scene: SceneBase, steps: StepBase[]): void {
  const w = `scene "${scene.id}"`;
  if (!ID_RE.test(scene.id)) throw new Error(`${w}: id must be lowercase-kebab-case.`);
  if (!scene.title || !scene.note) throw new Error(`${w}: title and note are required.`);
  const v = scene.verified;
  if (!v || !DATE_RE.test(v.date) || !v.env || !v.method) {
    throw new Error(`${w}: "verified" needs a YYYY-MM-DD date, an env and a method. A scene without a capture does not ship.`);
  }
  if (steps.length < 2) throw new Error(`${w}: needs at least 2 steps.`);
  if (scene.attack) {
    const a = scene.attack;
    if (!a.name || !a.summary || !a.attackerDoes || !a.defenderSees || !a.fix) throw new Error(`${w}: attack info is incomplete.`);
    if (!(ATTACK_CATEGORIES as readonly string[]).includes(a.category)) throw new Error(`${w}: unknown attack category "${a.category}".`);
  }
  steps.forEach((s, i) => {
    const sw = `${w} step ${i + 1}`;
    if (!s.title || !s.what || !s.changed || !s.soc) throw new Error(`${sw}: title, what, changed and soc are all required.`);
    for (const d of s.data ?? []) if (!d.label || !d.value) throw new Error(`${sw}: data items need a label and a value.`);
    for (const l of s.logs ?? []) if (!l.file || !l.line) throw new Error(`${sw}: log items need a file and a line.`);
  });
}

function validatePorts(scene: PortsScene): void {
  const w = `scene "${scene.id}"`;
  if (scene.rows.length < 1 || scene.rows.length > 4) throw new Error(`${w}: 1 to 4 rows.`);
  scene.steps.forEach((s, i) => {
    const sw = `${w} step ${i + 1}`;
    for (const p of s.packets ?? []) {
      if (!Number.isInteger(p.row) || p.row < 0 || p.row >= scene.rows.length) throw new Error(`${sw}: packet row ${p.row} out of range.`);
      if (!(PACKET_KINDS as readonly string[]).includes(p.kind)) throw new Error(`${sw}: unknown packet kind "${p.kind}".`);
      if (p.dropAt !== undefined && (p.dropAt <= 0 || p.dropAt >= 1)) throw new Error(`${sw}: dropAt must be between 0 and 1.`);
      if (p.dropAt !== undefined && !scene.rows[p.row].guarded) throw new Error(`${sw}: a packet is dropped on row ${p.row}, which has no firewall.`);
    }
    for (const [k, v] of Object.entries(s.verdicts ?? {})) {
      if (Number(k) >= scene.rows.length) throw new Error(`${sw}: verdict for row ${k} out of range.`);
      if (!(VERDICTS as readonly string[]).includes(v as string)) throw new Error(`${sw}: unknown verdict "${v}".`);
    }
    if (s.sweep && i !== scene.steps.length - 1) throw new Error(`${sw}: only the last step may be a sweep.`);
  });
}

function validateFlow(scene: FlowScene): void {
  const w = `scene "${scene.id}"`;
  if (scene.actors.length < 2 || scene.actors.length > 3) throw new Error(`${w}: 2 or 3 actors.`);
  const idx = new Map<string, number>();
  scene.actors.forEach((a, i) => {
    if (idx.has(a.id)) throw new Error(`${w}: duplicate actor id "${a.id}".`);
    if (!(ACTOR_ROLES as readonly string[]).includes(a.role)) throw new Error(`${w}: unknown actor role "${a.role}".`);
    idx.set(a.id, i);
  });
  scene.steps.forEach((s, i) => {
    const sw = `${w} step ${i + 1}`;
    for (const m of s.messages ?? []) {
      const f = idx.get(m.from);
      const t = idx.get(m.to);
      if (f === undefined || t === undefined) throw new Error(`${sw}: message between unknown actors "${m.from}" and "${m.to}".`);
      if (Math.abs(f - t) !== 1) throw new Error(`${sw}: messages go between neighbouring actors only ("${m.from}" to "${m.to}").`);
      if (!(FLOW_TONES as readonly string[]).includes(m.tone)) throw new Error(`${sw}: unknown message tone "${m.tone}".`);
      if (!m.label || m.label.length > MAX_PILL) throw new Error(`${sw}: message label "${m.label}" must be 1 to ${MAX_PILL} characters.`);
    }
    for (const b of s.badges ?? []) {
      if (!idx.has(b.actor)) throw new Error(`${sw}: badge on unknown actor "${b.actor}".`);
      if (!(BADGE_TONES as readonly string[]).includes(b.tone)) throw new Error(`${sw}: unknown badge tone "${b.tone}".`);
      if (!b.text || b.text.length > MAX_BADGE) throw new Error(`${sw}: badge "${b.text}" must be 1 to ${MAX_BADGE} characters.`);
    }
  });
}

for (const [key, scene] of Object.entries(SCENES)) {
  if (key !== scene.id) throw new Error(`scene key "${key}" does not match its id "${scene.id}".`);
  validateCommon(scene, scene.steps);
  if (scene.layout === 'ports') validatePorts(scene);
  else validateFlow(scene);
}
