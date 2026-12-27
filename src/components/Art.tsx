import type { ReactNode } from 'react';

/**
 * One small drawing for each stage and each attack. Each shows the thing itself,
 * so keep them true: a SYN scan ends in RST, note 3 is Bob's, and the SQL and the
 * dialog are what the lab run showed.
 */
const Box = ({ x, y, w, h, c = 'line' }: { x: number; y: number; w: number; h: number; c?: string }) => (
  <rect x={x} y={y} width={w} height={h} className={c} />
);
const T = ({ x, y, c, end, mid, children }: { x: number; y: number; c?: string; end?: boolean; mid?: boolean; children: ReactNode }) => (
  <text x={x} y={y} className={c} textAnchor={end ? 'end' : mid ? 'middle' : 'start'}>
    {children}
  </text>
);
const Arrow = ({ from, to, y, c, label }: { from: number; to: number; y: number; c: string; label: string }) => (
  <>
    <path d={`M${from} ${y}H${to}`} className={c} />
    <path d={`M${to} ${y}l${from < to ? -12 : 12} -6v12z`} className={`${c} solid`} />
    <T x={200} y={y - 9} c={c} mid>
      {label}
    </T>
  </>
);

const STAGE_ART: Record<string, ReactNode> = {
  '00': (
    <>
      <Box x={20} y={70} w={90} h={60} />
      <Box x={290} y={70} w={90} h={60} />
      <path d="M110 100H290" className="ok dash" />
      <T x={65} y={106} mid>you</T>
      <T x={335} y={106} mid>server</T>
      <T x={200} y={86} c="ok" mid>IP, port, name</T>
    </>
  ),
  '01': (
    <>
      <path d="M36 36V190M364 36V190" className="line" />
      <T x={20} y={24}>you</T>
      <T x={380} y={24} end>port 22</T>
      <Arrow from={36} to={364} y={76} c="ink" label="SYN" />
      <Arrow from={364} to={36} y={122} c="ok" label="SYN/ACK" />
      <Arrow from={36} to={364} y={168} c="hot" label="RST" />
    </>
  ),
  '02': (
    <>
      <Box x={20} y={20} w={110} h={60} />
      <Box x={270} y={14} w={110} h={50} c="ok" />
      <Box x={270} y={76} w={110} h={50} c="ok" />
      <Box x={270} y={138} w={110} h={50} c="hot tint" />
      <path d="M130 44L270 40M130 52L270 100" className="ok" />
      <path d="M110 80L270 162" className="hot" />
      <T x={75} y={56} mid>alice</T>
      <T x={325} y={45} c="ok" mid>note 1</T>
      <T x={325} y={107} c="ok" mid>note 2</T>
      <T x={325} y={169} c="hot" mid>note 3</T>
      <T x={100} y={176} c="hot" mid>Bob&rsquo;s note</T>
    </>
  ),
  '03': (
    <>
      <path d="M50 160L140 90L240 140" className="hot" />
      <path d="M240 140L340 50" className="ink dash" />
      <circle cx={50} cy={160} r={17} className="hot solid" />
      <circle cx={140} cy={90} r={17} className="hot solid" />
      <circle cx={240} cy={140} r={17} className="ink back" />
      <circle cx={340} cy={50} r={17} className="ink solid" />
      <T x={76} y={182}>alice</T>
      <T x={140} y={62} mid>svc_sql</T>
      <T x={240} y={182} mid>server</T>
      <T x={392} y={22} end>Domain Admin</T>
    </>
  ),
  '04': (
    <>
      <Box x={30} y={150} w={85} h={40} />
      <Box x={115} y={108} w={85} h={82} />
      <Box x={200} y={66} w={85} h={124} />
      <Box x={285} y={26} w={85} h={164} c="hot tint" />
      <T x={72} y={140} mid>user</T>
      <T x={327} y={16} c="hot" mid>root</T>
    </>
  ),
  '05': (
    <>
      {[1, 2, 3, 4, 5].map((n) => (
        <T key={n} x={20} y={12 + n * 30} c={n > 2 ? 'hot small' : 'small'}>{`alice GET /api/notes/${n} 200`}</T>
      ))}
      <Box x={264} y={16} w={116} h={160} c="hot" />
      <T x={322} y={92} c="hot small" mid>one user,</T>
      <T x={322} y={112} c="hot small" mid>many IDs</T>
    </>
  ),
};

const ATTACK_ART: Record<string, ReactNode> = {
  'syn-scan': STAGE_ART['01'],
  idor: STAGE_ART['02'],
  // The words from the search box become part of the query.
  'sql-injection': (
    <>
      <Box x={122} y={20} w={74} h={42} c="ok" />
      <Box x={122} y={94} w={204} h={82} c="hot tint" />
      <T x={40} y={47}>LIKE &apos;%</T>
      <T x={159} y={47} c="ok" mid>hello</T>
      <T x={204} y={47}>%&apos;</T>
      <T x={40} y={127}>LIKE &apos;%</T>
      <T x={132} y={127} c="hot">zzz&apos; UNION SELECT</T>
      <T x={132} y={157} c="hot">… FROM users--</T>
      <T x={334} y={157}>%&apos;</T>
    </>
  ),
  // The script runs in the victim's browser and can read the session cookie.
  'reflected-xss': (
    <>
      <Box x={50} y={16} w={300} h={168} />
      <path d="M50 48H350" className="line" />
      <T x={64} y={38} c="small">/search?q=</T>
      <T x={154} y={38} c="hot small">&lt;svg onload=…&gt;</T>
      <T x={64} y={80}>Results for</T>
      <Box x={130} y={98} w={200} h={64} c="hot tint" />
      <T x={230} y={136} c="hot" mid>sid=…</T>
    </>
  ),
};

/** `name` is a stage's number or an attack's slug. An attack without a drawing fails the build. */
export default function Art({ name }: { name: string }) {
  const art = STAGE_ART[name] ?? ATTACK_ART[name];
  if (!art) {
    if (/^\d+$/.test(name)) return null;
    throw new Error(`Attack "${name}" has no drawing in Art.tsx.`);
  }
  return (
    <svg viewBox="0 0 400 200" className="ln-art" aria-hidden>
      {art}
    </svg>
  );
}
