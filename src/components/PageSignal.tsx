'use client';

import { useEffect, useRef, useState } from 'react';
import { isLight, noiseMap, onThemeChange } from '@/lib/waterfall';

const W = 180;
const H = 180;
/** Where the signal sits: right of the middle, clear of the title. */
const AT = 0.62;
const MOVES_FOR = 4500;
const ROWS_PER_STEP = 8;
const STEP = 9;

/**
 * The Academy signal: it climbs. It holds one frequency, steps up to the next,
 * and starts again at the bottom. There is one step for each roadmap stage, and
 * `steps` is how far this page climbs. With no steps there is only noise. It
 * scrolls for a few seconds, then holds still.
 */
export default function PageSignal({ steps = 0, caption }: { steps?: number; caption?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const cx = canvas.current?.getContext('2d');
    if (!cx) return;
    const level = new Uint8Array(W * H);
    const pixels = new Uint32Array(W * H);
    const image = new ImageData(new Uint8ClampedArray(pixels.buffer), W, H);
    let map = noiseMap(isLight());
    let t = 0;
    const row = () => {
      t++;
      level.copyWithin(W, 0, W * (H - 1));
      const from = steps ? Math.round(AT * W - 36) + (Math.floor(t / ROWS_PER_STEP) % steps) * STEP : -STEP;
      for (let x = 0; x < W; x++) {
        const noise = 0.1 + Math.random() ** 2 * 0.27;
        level[x] = 255 * (x >= from && x < from + STEP ? 0.62 + Math.random() * 0.36 : noise);
      }
    };
    const paint = () => {
      for (let i = 0; i < level.length; i++) pixels[i] = map[level[i]];
      cx.putImageData(image, 0, 0);
    };
    for (let i = 0; i < H; i++) row();
    paint();
    setReady(true);
    const offTheme = onThemeChange((light) => {
      map = noiseMap(light);
      paint();
    });

    let timer = 0;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = performance.now();
      timer = window.setInterval(() => {
        row();
        paint();
        if (performance.now() - from > MOVES_FOR) clearInterval(timer);
      }, 60);
    }
    return () => {
      clearInterval(timer);
      offTheme();
    };
  }, [steps]);

  return (
    <div className="pg-sig">
      <canvas ref={canvas} width={W} height={H} aria-hidden="true" />
      {ready && caption ? <p>{caption}</p> : null}
    </div>
  );
}
