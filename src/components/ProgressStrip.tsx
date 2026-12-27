'use client';

import { useEffect, useRef } from 'react';
import { chaptersOf, finished, type CourseStage } from '@/lib/courseTypes';
import { useProgress } from '@/lib/progress';
import { hash, isLight, noiseMap, onThemeChange } from '@/lib/waterfall';

const CELL = 5;
const ROWS = 2;

/**
 * The line under the header: grey noise, and one red signal that grows with
 * every finished chapter of the `stages` given. It does not move.
 */
export default function ProgressStrip({ stages }: { stages: CourseStage[] }) {
  const { done } = useProgress(stages);
  const canvas = useRef<HTMLCanvasElement>(null);
  const all = stages.flatMap(chaptersOf);
  const n = finished(all, done);
  const part = all.length ? n / all.length : 0;

  useEffect(() => {
    const el = canvas.current;
    const cx = el?.getContext('2d');
    if (!el || !cx) return;
    const paint = () => {
      const w = Math.max(1, Math.ceil(el.clientWidth / CELL));
      el.width = w;
      el.height = ROWS;
      const map = noiseMap(isLight());
      const pixels = new Uint32Array(w * ROWS);
      for (let i = 0; i < pixels.length; i++) {
        const signal = i % w < Math.round(part * w);
        pixels[i] = map[Math.round(255 * (signal ? 0.68 + hash(i) * 0.24 : 0.08 + hash(i) ** 2 * 0.28))];
      }
      cx.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), w, ROWS), 0, 0);
    };
    paint();
    const size = new ResizeObserver(paint);
    size.observe(el);
    const offTheme = onThemeChange(paint);
    return () => {
      size.disconnect();
      offTheme();
    };
  }, [part]);

  return <canvas ref={canvas} className="ln-strip" role="img" aria-label={`${n} of ${all.length} chapters finished`} />;
}
