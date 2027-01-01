'use client';

import { useEffect, useRef } from 'react';
import { duration } from '../../internal/motion';

const modes = [1, 2, 3, 4, 5, 6];

/**
 * The line as a string. The pointer takes it along when it crosses, and lets it go when it has bent far enough. It then
 * swings as a string does: the sum of its first six overtones, the higher ones dying first.
 */
export function PluckedLine({ upright }: { upright: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current!;
    const line = svg.firstElementChild!;
    const box = svg.parentElement!;
    let length = 0;
    // Where it is held, from 0 to 1, how far it is bent there, and the seconds since it was let go.
    let held = false;
    let at = 0.5;
    let bend = 0;
    let since = 9;
    let last: number | undefined;

    const shape = (s: number) => {
      if (held) return bend * (s < at ? s / at : (1 - s) / (1 - at));
      let y = 0;
      for (const n of modes) y += ((2 * Math.sin(n * Math.PI * at)) / (n * n * Math.PI * Math.PI * at * (1 - at))) * Math.sin(n * Math.PI * s) * Math.cos(n * 40 * since) * Math.exp(-(1 + n * 0.8) * since);
      return y * bend;
    };
    const draw = () => {
      let d = '';
      const points = 48;
      for (let i = 0; i <= points; i++) {
        const along = ((i / points) * length).toFixed(1);
        const off = (shape(i / points) + 0.5).toFixed(2);
        d += `${i ? 'L' : 'M'}${upright ? `${off} ${along}` : `${along} ${off}`}`;
      }
      line.setAttribute('d', d);
    };
    const measure = () => {
      length = upright ? box.offsetHeight : box.offsetWidth;
      draw();
    };
    let frame = 0;
    let before = 0;
    const swing = (now: number) => {
      since += Math.min((now - before) / 1000, 0.05);
      before = now;
      draw();
      frame = !held && since < 4 && box.isConnected ? requestAnimationFrame(swing) : 0;
    };
    const letGo = () => {
      if (!held) return;
      held = false;
      since = 0;
      before = performance.now();
      if (!frame) frame = requestAnimationFrame(swing);
    };
    const move = (e: globalThis.PointerEvent) => {
      const r = box.getBoundingClientRect();
      const along = upright ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
      const off = upright ? e.clientX - r.left : e.clientY - r.top;
      const crossed = last !== undefined && Math.sign(last) !== Math.sign(off) && Math.abs(last) < 60;
      last = off || 0.1;
      if (!duration(box)) return;
      if (along <= 0.01 || along >= 0.99) return letGo();
      if (!held && !crossed) return;
      // It gives less the nearer to its ends you take it.
      const most = Math.min(14, length * 0.08) * (0.35 + 0.65 * Math.sin(Math.PI * along));
      if (Math.abs(off) > most) {
        if (!held) {
          at = along;
          bend = Math.sign(off) * most;
          held = true;
        }
        letGo();
        return;
      }
      held = true;
      at = along;
      bend = off;
      draw();
    };
    measure();
    const sized = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined;
    sized?.observe(box);
    // It hears the pointer without standing in its way.
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerup', letGo, { passive: true });
    document.documentElement.addEventListener('pointerleave', letGo);
    return () => {
      cancelAnimationFrame(frame);
      sized?.disconnect();
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', letGo);
      document.documentElement.removeEventListener('pointerleave', letGo);
    };
  }, [upright]);
  return (
    <svg ref={ref} className="cr-separator__string" aria-hidden="true">
      <path />
    </svg>
  );
}
