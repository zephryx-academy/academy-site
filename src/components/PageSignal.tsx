'use client';

import { useEffect, useRef, useState } from 'react';
import { isLight, noiseMap, onThemeChange } from '@/lib/waterfall';

const W = 180;
const H = 180;
const MOVES_FOR = 4500;

/**
 * The band on the 404 page. It has only noise, because there is no signal at an
 * address with nothing on it. It scrolls for a few seconds, then holds still.
 */
export default function PageSignal({ caption }: { caption: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const cx = canvas.current?.getContext('2d');
    if (!cx) return;
    const level = new Uint8Array(W * H);
    const pixels = new Uint32Array(W * H);
    const image = new ImageData(new Uint8ClampedArray(pixels.buffer), W, H);
    let map = noiseMap(isLight());
    const row = () => {
      level.copyWithin(W, 0, W * (H - 1));
      for (let x = 0; x < W; x++) level[x] = 255 * (0.1 + Math.random() ** 2 * 0.27);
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
  }, []);

  return (
    <div className="ln-noise">
      <canvas ref={canvas} width={W} height={H} aria-hidden="true" />
      {ready ? <p>{caption}</p> : null}
    </div>
  );
}
