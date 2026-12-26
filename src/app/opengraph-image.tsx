import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { SITE } from '@/lib/site';
import { STAGES } from '@/lib/stages';

/**
 * Static share card: the name, under one step up for each roadmap stage, the
 * way PageSignal draws it.
 * `output: 'export'` bakes it into a PNG at build time. The font is read from
 * the repo because next/og can't use next/font.
 */
export const alt = `${SITE.name} — hands-on offensive security training`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const dynamic = 'force-static';

const font = (weight: 400 | 700) =>
  readFile(path.join(process.cwd(), `src/assets/share-card/jetbrains-mono-latin-${weight}-normal.woff`));

const WIDE = 1056 / STAGES.length;

export default async function OgImage() {
  const [regular, bold] = await Promise.all([font(400), font(700)]);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 72px',
          backgroundColor: '#06070a',
          color: '#e8ebef',
          fontFamily: 'JetBrains Mono',
        }}
      >
        <div style={{ display: 'flex', fontSize: 28, fontWeight: 700 }}>{SITE.domain}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', height: 140, width: 1064 }}>
            {STAGES.map((s, i) => (
              <div key={s.n} style={{ display: 'flex', width: WIDE, height: 140, alignItems: 'flex-end' }}>
                <div
                  style={{ width: WIDE, height: 20, marginBottom: (120 * i) / (STAGES.length - 1), backgroundColor: '#ff2d4b' }}
                />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', marginTop: 34, fontSize: 190, fontWeight: 700, lineHeight: 0.95, letterSpacing: -14 }}>
            {SITE.short}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 25, lineHeight: 1.5, color: '#98a1af' }}>
          <span>Learn to hack. Then learn to catch it.</span>
          <span>Free, hands-on, no account needed</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'JetBrains Mono', data: regular, weight: 400, style: 'normal' },
        { name: 'JetBrains Mono', data: bold, weight: 700, style: 'normal' },
      ],
    },
  );
}
