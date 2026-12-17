/**
 * Step-through scenes that guides embed with `::scene <id>`.
 *
 * Pure data, no Node built-ins, so both the guide parser (which validates ids
 * at build time) and the client component can import it. A scene is a fixed
 * diagram (one source, one target with a few ports) plus an ordered list of
 * steps; each step says which packets fly, which port verdicts are on screen,
 * and what a defender sees at that point.
 *
 * Rule from CLAUDE.md applies here as it does to prose: a claim about what a
 * technique leaves in logs must be checked against a real capture before it is
 * written. Every `soc` line below is traceable to the guide it sits in.
 *
 * Text fields accept the guide inline subset (`code`, **bold**), parsed by the
 * renderer, never injected as HTML.
 */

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

export type SceneStep = {
  title: string;
  /** Plain-language explanation of what is happening. */
  what: string;
  /** What changed on the wire. */
  changed: string;
  /** What the SOC / sensor sees at this point. */
  soc: string;
  packets?: ScenePacket[];
  /** Port verdicts visible after this step, keyed by row index. */
  verdicts?: Partial<Record<number, Verdict>>;
  /** Zoom-out step: many probes, a counter, ports dimmed. At most the last step. */
  sweep?: { count: number; label: string };
};

export type Scene = {
  id: string;
  title: string;
  source: { label: string; sub: string };
  target: { label: string };
  rows: { port: string; service: string; /** A firewall drop rule sits in front of this row. */ guarded?: boolean }[];
  steps: SceneStep[];
  /** Footnote shown under the scene: where the claims come from. */
  note: string;
};

export const SCENES: Record<string, Scene> = {
  'syn-scan': {
    id: 'syn-scan',
    title: 'One SYN scan, three ports, two sides of the wire',
    source: { label: 'Kali · lab', sub: 'nmap -sS' },
    target: { label: 'TARGET 10.10.10.5' },
    rows: [
      { port: '22', service: 'ssh' },
      { port: '23', service: 'telnet' },
      { port: '8080', service: 'http-alt', guarded: true },
    ],
    note:
      'Packet sequences checked in a lab capture (Nmap 7.94, nmap -sS against a loopback target, tcpdump). Real Nmap picks ports in random order; the scene takes them one at a time for clarity. Zeek conn states and the 100-port figure come from this guide’s own lab notes, so confirm them against your own capture: Zeek version and sensor placement change what you get.',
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
};

/** Throws on anything that would render wrong. Run at module load, so the build is the validator. */
function validate(scene: Scene): void {
  const w = `scene "${scene.id}"`;
  if (scene.steps.length < 2) throw new Error(`${w}: needs at least 2 steps.`);
  if (scene.rows.length < 1 || scene.rows.length > 4) throw new Error(`${w}: 1 to 4 rows.`);
  scene.steps.forEach((s, i) => {
    const sw = `${w} step ${i + 1}`;
    if (!s.title || !s.what || !s.changed || !s.soc) throw new Error(`${sw}: title, what, changed and soc are all required.`);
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

for (const [key, scene] of Object.entries(SCENES)) {
  if (key !== scene.id) throw new Error(`scene key "${key}" does not match its id "${scene.id}".`);
  validate(scene);
}
