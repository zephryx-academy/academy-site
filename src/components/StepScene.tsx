'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseInline, type Inline } from '@/lib/guideMarkdown';
import type {
  BadgeTone,
  FlowScene,
  FlowTone,
  PacketKind,
  PortsScene,
  Scene,
  SceneStep,
  Verdict,
} from '@/lib/scenes';
import CopyButton from './CopyButton';

/**
 * Step-through diagram for guides and the /attacks/ pages. Everything is
 * derived from the typed `Scene` data: no network, no storage, no HTML
 * injection (step text goes through the guide inline parser and renders as
 * React elements).
 *
 * Behaviour rules:
 * - Starts playing once, when half of it is on screen, and never for readers
 *   who prefer reduced motion (they get each step fully drawn). Any manual
 *   control stops autoplay for good.
 * - The step text is the content; the animation only illustrates it. The full
 *   script is also available as plain text below the controls.
 * - Anything a reader might copy (requests, queries, log lines) has a copy
 *   control, per the repo's standing rule.
 */

const PACKET_MS = 800;
const FLOW_MS = 750;
const SWEEP_PACKETS = 24;
const SWEEP_STAGGER = 70;
const SWEEP_MS = 700;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

const PACKET_COLOR: Record<PacketKind, string> = {
  SYN: '#ffb020',
  'SYN/ACK': '#29d391',
  RST: '#ff2d4b',
  'RST/ACK': '#ff2d4b',
};
const VERDICT_COLOR: Record<Verdict, string> = { open: '#29d391', closed: '#ff2d4b', filtered: '#ffb020' };
const FLOW_COLOR: Record<FlowTone, string> = { req: '#ffb020', res: '#29d391', err: '#ff2d4b' };
const BADGE_COLOR: Record<BadgeTone, string> = { ok: '#29d391', bad: '#ff2d4b', warn: '#ffb020' };

// ------------------------------------------------------------ timing

function stepDuration(scene: Scene, step: SceneStep): number {
  if (scene.layout === 'flow') {
    const ms = (step as FlowScene['steps'][number]).messages ?? [];
    return ms.length ? Math.max(...ms.map((m) => (m.delay ?? 0) + FLOW_MS)) : 900;
  }
  const s = step as PortsScene['steps'][number];
  if (s.sweep) return (SWEEP_PACKETS - 1) * SWEEP_STAGGER + SWEEP_MS;
  const ps = s.packets ?? [];
  return ps.length ? Math.max(...ps.map((p) => (p.delay ?? 0) + PACKET_MS)) : 900;
}

/** Time to leave a step on screen after it finishes drawing, scaled to how much there is to read. */
function holdMs(step: SceneStep): number {
  const chars = step.what.length + step.changed.length + step.soc.length;
  return Math.min(7000, 1700 + chars * 6);
}

// -------------------------------------------------------------- text

function Text({ src }: { src: string }) {
  const items: Inline[] = useMemo(() => parseInline(src, 'scene'), [src]);
  return (
    <>
      {items.map((x, i) =>
        x.t === 'strong' ? (
          <strong key={i} className="font-semibold text-ink">{x.v}</strong>
        ) : x.t === 'code' ? (
          <code key={i} className="font-mono text-[0.9em] text-ink">{x.v}</code>
        ) : (
          <span key={i}>{x.v}</span>
        ),
      )}
    </>
  );
}

function Code({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-line bg-void/70">
      <div className="flex items-center justify-between gap-2 border-b border-line px-2.5 py-1">
        <span className="font-mono text-[15px] text-ink-dim">{label}</span>
        <CopyButton text={value} />
      </div>
      <pre
        className="max-h-40 overflow-auto p-2.5 font-mono text-[15px] leading-relaxed text-ink [font-variant-ligatures:none]"
        tabIndex={0}
      >
        <code>{value}</code>
      </pre>
    </div>
  );
}

// ------------------------------------------------------- ports stage

const SRC = { x: 30, y: 130, w: 150, h: 100 };
const ORIGIN = { x: SRC.x + SRC.w + 2, y: SRC.y + SRC.h / 2 };
const TARGET = { x: 460, y: 40, w: 160, h: 280 };
const PORT_X = TARGET.x + 6;

function PortsStage({
  scene,
  step,
  elapsed,
  reduced,
}: {
  scene: PortsScene;
  step: number;
  elapsed: number;
  reduced: boolean;
}) {
  const s = scene.steps[step];
  const dur = stepDuration(scene, s);
  const rowY = useMemo(
    () => scene.rows.map((_, i) => TARGET.y + (TARGET.h / (scene.rows.length + 1)) * (i + 1)),
    [scene.rows],
  );

  const packets = reduced
    ? []
    : s.sweep
      ? Array.from({ length: SWEEP_PACKETS }, (_, k) => ({
          key: `sw${k}`,
          kind: 'SYN' as PacketKind,
          t: clamp01((elapsed - k * SWEEP_STAGGER) / SWEEP_MS),
          from: ORIGIN,
          to: { x: PORT_X, y: TARGET.y + 24 + k * ((TARGET.h - 48) / (SWEEP_PACKETS - 1)) },
          drop: 1,
          fadeAfter: elapsed - k * SWEEP_STAGGER - SWEEP_MS,
        }))
      : (s.packets ?? []).map((p, k) => {
          const y = rowY[p.row];
          const out = p.dir === 'out';
          return {
            key: `p${k}`,
            kind: p.kind,
            t: clamp01((elapsed - (p.delay ?? 0)) / PACKET_MS),
            from: out ? ORIGIN : { x: PORT_X, y },
            to: out ? { x: PORT_X, y } : ORIGIN,
            drop: p.dropAt ?? 1,
            fadeAfter: elapsed - (p.delay ?? 0) - PACKET_MS,
          };
        });
  void dur;

  return (
    <svg viewBox="0 0 640 360" className="block h-auto w-full" aria-hidden focusable="false">
      <defs>
        <marker id={`ah-${scene.id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0L10 5L0 10z" className="fill-ink-faint" />
        </marker>
      </defs>

      <g transform={`translate(${SRC.x},${SRC.y})`}>
        <rect width={SRC.w} height={SRC.h} rx="4" className="fill-elevated stroke-line-hot" />
        <rect width={SRC.w} height="4" className="fill-red-core" />
        <text x="14" y="28" className="fill-ink-faint font-mono text-[10px]" letterSpacing="1.2">ATTACKER</text>
        <text x="14" y="52" className="fill-ink font-mono text-[12px]">{scene.source.label}</text>
        <text x="14" y="72" className="fill-ink-dim font-mono text-[12px]">{scene.source.sub}</text>
      </g>

      <rect x={TARGET.x} y={TARGET.y} width={TARGET.w} height={TARGET.h} rx="4" className="fill-elevated stroke-line" />
      <text x={TARGET.x + 16} y={TARGET.y + 22} className="fill-ink-faint font-mono text-[10px]" letterSpacing="1.2">{scene.target.label}</text>

      {rowY.map((y, i) => (
        <line key={`l${i}`} x1={ORIGIN.x} y1={ORIGIN.y} x2={PORT_X - 2} y2={y} strokeDasharray="3 5" className="stroke-line" markerEnd={`url(#ah-${scene.id})`} />
      ))}

      {scene.rows.map((r, i) =>
        r.guarded ? (
          <g key={`fw${i}`}>
            <rect x={PORT_X - 54} y={rowY[i] - 31} width="8" height="62" rx="2" className="fill-red-deep" />
            <text x={PORT_X - 100} y={rowY[i] + 52} className="fill-ink-faint font-mono text-[10px]" letterSpacing="1.2">FIREWALL DROP</text>
          </g>
        ) : null,
      )}

      {scene.rows.map((r, i) => {
        const v = s.verdicts?.[i];
        return (
          <g key={`r${i}`} opacity={s.sweep ? 0.15 : 1}>
            <rect x={PORT_X + 8} y={rowY[i] - 26} width="132" height="52" rx="3" className="fill-surface stroke-line" />
            <text x={PORT_X + 22} y={rowY[i] - 4} className="fill-ink font-mono text-[13px] font-semibold">{r.port}</text>
            <text x={PORT_X + 22} y={rowY[i] + 14} className="fill-ink-faint font-mono text-[10px]" letterSpacing="1">{r.service}</text>
            {v ? (
              <g>
                <rect x={PORT_X + 78} y={rowY[i] - 12} width="56" height="22" rx="3" fill="none" stroke={VERDICT_COLOR[v]} strokeWidth="1.5" />
                <text x={PORT_X + 106} y={rowY[i] + 3} textAnchor="middle" className="fill-ink font-mono text-[10px] font-bold">{v}</text>
              </g>
            ) : null}
          </g>
        );
      })}

      {s.sweep
        ? Array.from({ length: SWEEP_PACKETS }, (_, k) => (
            <rect key={`tk${k}`} x={TARGET.x + TARGET.w - 26} y={TARGET.y + 22 + k * ((TARGET.h - 48) / (SWEEP_PACKETS - 1)) - 2.5} width="20" height="5" rx="1" className="fill-red-deep" />
          ))
        : null}

      {packets.map((p) => {
        if (p.t <= 0) return null;
        const k = ease(p.t) * p.drop;
        const dropped = p.drop < 1 && p.t >= 1;
        if (p.t >= 1 && p.drop === 1 && p.fadeAfter > 350) return null;
        const x = p.from.x + (p.to.x - p.from.x) * k;
        const y = p.from.y + (p.to.y - p.from.y) * k;
        const w = p.kind.length * 7 + 14;
        return (
          <g key={p.key} transform={`translate(${x},${y})`} opacity={dropped ? 0.4 : 1}>
            <rect x={-w / 2} y="-9" width={w} height="18" rx="9" fill={PACKET_COLOR[p.kind]} />
            <text x="0" y="3.5" textAnchor="middle" fill="#06070a" className="font-mono text-[10px] font-bold">{p.kind}</text>
            {dropped ? <text x="0" y="-14" textAnchor="middle" fontSize="14" fill="#ff2d4b">✕</text> : null}
          </g>
        );
      })}
    </svg>
  );
}

// -------------------------------------------------------- flow stage

const ACTOR_W = 180;
const ACTOR_H = 58;
const ACTOR_Y = 14;
const MSG_Y0 = 140;
const MSG_DY = 44;
const LIFE_END = 338;

function FlowStage({
  scene,
  step,
  elapsed,
  reduced,
}: {
  scene: FlowScene;
  step: number;
  elapsed: number;
  reduced: boolean;
}) {
  const s = scene.steps[step];
  const n = scene.actors.length;
  const cx = n === 2 ? [150, 490] : [100, 320, 540];
  const idx = useMemo(() => new Map(scene.actors.map((a, i) => [a.id, i])), [scene.actors]);
  const msgs = s.messages ?? [];
  const msgEnd = msgs.length ? Math.max(...msgs.map((m) => (m.delay ?? 0) + FLOW_MS)) : 0;
  const badgesOn = reduced || elapsed >= msgEnd * 0.85;

  return (
    <svg viewBox="0 0 640 360" className="block h-auto w-full" aria-hidden focusable="false">
      {scene.actors.map((a, i) => (
        <g key={a.id}>
          <line x1={cx[i]} y1={ACTOR_Y + ACTOR_H} x2={cx[i]} y2={LIFE_END} strokeDasharray="3 5" className="stroke-line" />
          <rect x={cx[i] - ACTOR_W / 2} y={ACTOR_Y} width={ACTOR_W} height={ACTOR_H} rx="4" className={a.role === 'attacker' ? 'fill-elevated stroke-line-hot' : 'fill-elevated stroke-line'} />
          {a.role === 'attacker' ? <rect x={cx[i] - ACTOR_W / 2} y={ACTOR_Y} width={ACTOR_W} height="4" className="fill-red-core" /> : null}
          {a.role === 'victim' ? <rect x={cx[i] - ACTOR_W / 2} y={ACTOR_Y} width={ACTOR_W} height="4" fill="#ffb020" /> : null}
          <text x={cx[i]} y={ACTOR_Y + 26} textAnchor="middle" className="fill-ink font-mono text-[13px] font-semibold">{a.name}</text>
          <text x={cx[i]} y={ACTOR_Y + 44} textAnchor="middle" className="fill-ink-faint font-mono text-[10px]">{a.sub}</text>
        </g>
      ))}

      {msgs.map((m, k) => {
        const f = idx.get(m.from) ?? 0;
        const t = idx.get(m.to) ?? 0;
        const x1 = cx[f];
        const x2 = cx[t];
        const y = MSG_Y0 + k * MSG_DY;
        const p = reduced ? 1 : clamp01((elapsed - (m.delay ?? 0)) / FLOW_MS);
        if (p <= 0) return null;
        const xe = x1 + (x2 - x1) * ease(p);
        const dir = x2 > x1 ? 1 : -1;
        const color = FLOW_COLOR[m.tone];
        return (
          <g key={k}>
            <line x1={x1} y1={y} x2={xe} y2={y} stroke={color} strokeWidth="2" />
            <path d={`M${xe} ${y} L${xe - dir * 9} ${y - 5} L${xe - dir * 9} ${y + 5} Z`} fill={color} />
            <text x={(x1 + x2) / 2} y={y - 9} textAnchor="middle" opacity={p > 0.3 ? 1 : 0} className="fill-ink font-mono text-[11px]">{m.label}</text>
          </g>
        );
      })}

      {badgesOn
        ? (s.badges ?? []).map((b, k) => {
            const i = idx.get(b.actor) ?? 0;
            const w = Math.min(ACTOR_W, b.text.length * 6.4 + 20);
            return (
              <g key={`b${k}`}>
                <rect x={cx[i] - w / 2} y={ACTOR_Y + ACTOR_H + 14} width={w} height="22" rx="3" className="fill-surface" stroke={BADGE_COLOR[b.tone]} strokeWidth="1.5" />
                <text x={cx[i]} y={ACTOR_Y + ACTOR_H + 29} textAnchor="middle" className="fill-ink font-mono text-[10px] font-bold">{b.text}</text>
              </g>
            );
          })
        : null}

      <g className="font-mono text-[10px]">
        {(['req', 'res', 'err'] as FlowTone[]).map((tone, i) => (
          <g key={tone} transform={`translate(${16 + i * 120},352)`}>
            <rect width="14" height="3" y="-3" fill={FLOW_COLOR[tone]} />
            <text x="20" y="0" className="fill-ink-faint">{tone === 'req' ? 'request' : tone === 'res' ? 'response' : 'error / leak'}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}

// ----------------------------------------------------------- component

/** `headingLevel` is 2 where the scene is a top-level page section (attacks), 3 inside a guide's h2. */
export default function StepScene({ scene, headingLevel = 3, wide = false }: { scene: Scene; headingLevel?: 2 | 3; /** Edge to edge, as its own section of a page. In a lesson's narrow column the text goes under the diagram. */ wide?: boolean }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const StepHeading = headingLevel === 2 ? 'h3' : 'h4';
  const last = scene.steps.length - 1;
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const interacted = useRef(false);
  const started = useRef(false);
  const root = useRef<HTMLElement>(null);

  const s = scene.steps[step];
  const dur = stepDuration(scene, s);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Autoplay once, when the scene is actually on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || reduced || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current && !interacted.current) {
          started.current = true;
          setPlaying(true);
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  // Drive the in-step clock.
  useEffect(() => {
    setElapsed(0);
    if (reduced) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const e = now - t0;
      setElapsed(Math.min(e, dur + 400));
      if (e < dur + 400) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [step, dur, reduced]);

  // Advance while playing.
  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      const t = setTimeout(() => setPlaying(false), dur);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((k) => k + 1), dur + holdMs(s));
    return () => clearTimeout(t);
  }, [playing, step, last, dur, s]);

  const manual = useCallback((fn: () => void) => {
    interacted.current = true;
    setPlaying(false);
    fn();
  }, []);
  const go = (k: number) => manual(() => setStep(Math.max(0, Math.min(last, k))));
  const replay = () => {
    interacted.current = false;
    setStep(0);
    setElapsed(0);
    setPlaying(!reduced);
  };
  const toggle = () => {
    if (playing) return manual(() => {});
    interacted.current = true;
    if (step >= last) setStep(0);
    setPlaying(true);
  };

  const sweep = scene.layout === 'ports' ? (s as PortsScene['steps'][number]).sweep : undefined;
  const sweepCount = sweep ? (reduced ? sweep.count : Math.round(clamp01(elapsed / (dur + 200)) * sweep.count)) : 0;
  const v = scene.verified;
  const blockCount = (st: SceneStep) => (st.data?.length ?? 0) + (st.logs?.length ?? 0);
  const hasBlocks = scene.steps.some((st) => blockCount(st) > 0);
  const blockRows = Math.ceil(Math.max(0, ...scene.steps.map(blockCount)) / 2);

  return (
    <section ref={root} aria-labelledby={`scene-${scene.id}`} className={wide ? 'st-scene border-b border-line' : 'mt-8 border border-line'}>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
        <Heading id={`scene-${scene.id}`} className="font-mono text-sm font-semibold text-ink">{scene.title}</Heading>
        <span className="ml-auto font-mono text-[15px] text-ink-dim" aria-hidden>
          step {step + 1} / {scene.steps.length}
        </span>
      </div>

      <div className={wide ? 'grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]' : undefined}>
        <div
          className={`border-b border-line bg-abyss outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-blood ${wide ? 'md:border-b-0 md:border-r' : ''}`}
          tabIndex={0}
          role="group"
          aria-label="Animated diagram. Left and right arrow keys change step, space plays or pauses. The same content is in the text panel."
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); go(step + 1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); go(step - 1); }
            else if (e.key === ' ') { e.preventDefault(); toggle(); }
          }}
        >
          {scene.layout === 'ports' ? (
            <PortsStage scene={scene} step={step} elapsed={elapsed} reduced={reduced} />
          ) : (
            <FlowStage scene={scene} step={step} elapsed={elapsed} reduced={reduced} />
          )}
        </div>

        <div
          className="flex min-h-[22rem] flex-col gap-4 p-5"
          aria-live={playing ? 'off' : 'polite'}
        >
          <StepHeading className="font-mono text-base font-semibold leading-snug text-ink">
            <span className="text-red-blood">{step + 1}.</span> {s.title}
          </StepHeading>
          <p className="text-[16px] leading-relaxed text-ink-dim"><Text src={s.what} /></p>
          <div className="border border-line p-4">
            <p className="font-mono text-[15px] text-ink-dim">What changed on the wire</p>
            <p className="mt-1.5 text-[16px] leading-relaxed text-ink-dim"><Text src={s.changed} /></p>
          </div>
          <div className="border border-line border-l-[3px] border-l-red-core p-4">
            <p className="font-mono text-[15px] text-red-blood">What the SOC sees</p>
            <p className="mt-1.5 text-[16px] leading-relaxed text-ink-dim"><Text src={s.soc} /></p>
          </div>
          {sweep ? (
            <p className="font-mono text-ink">
              <span className="text-4xl tracking-tight">{sweepCount}</span>
              <span className="ml-2 text-[15px] text-ink-dim">{sweep.label}</span>
            </p>
          ) : null}
        </div>
      </div>

      {hasBlocks ? (
        <div className="border-t border-line p-4" style={{ minHeight: `${blockRows * 8.5}rem` }}>
          {blockCount(s) > 0 ? (
            <>
              <p className="mb-3 font-mono text-[15px] text-ink-dim">Exact values from the lab run</p>
              <div className="grid gap-3 md:grid-cols-2">
                {s.data?.map((d, i) => <Code key={`d${i}`} label={d.label} value={d.value} />)}
                {s.logs?.map((l, i) => <Code key={`l${i}`} label={l.file} value={l.line} />)}
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
        <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className="border border-line min-h-11 cursor-pointer px-4 py-1.5 font-mono text-[15px] text-ink hover:border-ink-faint disabled:opacity-40">
          Previous
        </button>
        <button type="button" onClick={toggle} className="border border-red-core bg-red-core min-h-11 min-w-20 cursor-pointer px-4 py-1.5 font-mono text-[15px] text-white hover:opacity-90">
          {playing ? 'Pause' : step >= last ? 'Replay' : 'Play'}
        </button>
        <button type="button" onClick={() => go(step + 1)} disabled={step === last} className="border border-line min-h-11 cursor-pointer px-4 py-1.5 font-mono text-[15px] text-ink hover:border-ink-faint disabled:opacity-40">
          Next
        </button>
        <button type="button" onClick={replay} className="border border-line min-h-11 cursor-pointer px-4 py-1.5 font-mono text-[15px] text-ink hover:border-ink-faint">
          Restart
        </button>
        <div className="ml-auto flex items-center gap-1.5" role="group" aria-label="Jump to step">
          {scene.steps.map((st, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Step ${i + 1}: ${st.title}`}
              aria-current={i === step ? 'step' : undefined}
              className={`h-2 w-6 ${i === step ? 'bg-red-blood' : i < step ? 'bg-red-deep' : 'bg-line'}`}
            />
          ))}
        </div>
      </div>

      <details className="border-t border-line px-4 py-3">
        <summary className="cursor-pointer font-mono text-[15px] text-ink-dim hover:text-ink">Read the whole scene as text</summary>
        <ol className="mt-3 list-decimal space-y-3 pl-5 text-[16px] leading-relaxed text-ink-dim marker:text-red-blood">
          {scene.steps.map((st, i) => (
            <li key={i}>
              <strong className="font-semibold text-ink">{st.title}.</strong> <Text src={st.what} /> <Text src={st.changed} />{' '}
              <em className="not-italic text-ink">Defender: </em><Text src={st.soc} />
            </li>
          ))}
        </ol>
      </details>

      <div className="space-y-1.5 border-t border-line px-4 py-3 font-mono text-[15px] leading-relaxed text-ink-dim">
        <p>
          <span className="text-ink-dim">Checked in a lab capture, {v.date}:</span> {v.env}.
        </p>
        {v.notVerified?.length ? (
          <p>
            <span className="text-ink-dim">Not verified:</span> {v.notVerified.join('; ')}.
          </p>
        ) : null}
        <p>{scene.note}</p>
      </div>
    </section>
  );
}
