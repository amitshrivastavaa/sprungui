'use client';

import { useEffect, type RefObject } from 'react';
import { duration } from '../../internal/motion';

/**
 * Flies each thumb's value above it on a short line. It leans back while the thumb moves and swings upright when it
 * stops: a damped spring, run only while something moves.
 */
export function useKite(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let frame = 0;
    let last = 0;
    let rest = 0;
    let kites: { el: HTMLElement; x: number; lean: number; speed: number; pace: number }[] = [];

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032) || 0.016;
      last = now;
      let calm = true;
      for (const kite of kites) {
        const x = kite.el.getBoundingClientRect().left;
        // A finger moves unevenly from one frame to the next, so the lean follows its average.
        kite.pace += ((kite.x - x) / dt - kite.pace) * (1 - Math.exp(-14 * dt));
        const goal = Math.max(-28, Math.min(28, kite.pace * 0.04));
        kite.x = x;
        kite.speed += ((goal - kite.lean) * 170 - kite.speed * 21) * dt;
        kite.lean += kite.speed * dt;
        if (Math.abs(kite.lean) + Math.abs(kite.speed) > 0.15) calm = false;
        kite.el.style.setProperty('--cr-kite', `${kite.lean.toFixed(2)}deg`);
      }
      rest = calm ? rest + 1 : 0;
      frame = rest < 20 || root.dataset.held !== undefined ? requestAnimationFrame(step) : 0;
    };
    const fly = () => {
      if (frame || !duration(root)) return;
      root.dataset.live = '';
      rest = 0;
      last = performance.now();
      kites = [...root.querySelectorAll<HTMLElement>('.cr-slider__thumb')].map((el) => ({ el, x: el.getBoundingClientRect().left, lean: 0, speed: 0, pace: 0 }));
      frame = requestAnimationFrame(step);
    };
    const hold = () => {
      root.dataset.held = '';
      fly();
    };
    // From the first move on, the thumb is under the finger and must not lag behind it.
    const drag = (e: PointerEvent) => {
      if (root.dataset.held === undefined) return;
      root.dataset.dragging = '';
      if (!frame) return;
      // Pulled past an end, the track gives a little, and less the further you go.
      const box = root.getBoundingClientRect();
      const past = Math.min(e.clientX - box.left, 0) || Math.max(e.clientX - box.right, 0);
      const over = Math.sign(past) * 16 * (1 - Math.exp(-Math.abs(past) / 90));
      root.style.setProperty('--cr-over', `${over.toFixed(2)}px`);
      root.style.setProperty('--cr-stretch', (1 + Math.abs(over) / (box.width || 1)).toFixed(4));
      root.dataset.past = over < 0 ? 'start' : 'end';
    };
    const release = () => {
      delete root.dataset.held;
      delete root.dataset.dragging;
      root.style.removeProperty('--cr-over');
      root.style.removeProperty('--cr-stretch');
    };
    const events = new AbortController();
    const { signal } = events;
    root.addEventListener('pointerdown', hold, { signal });
    root.addEventListener('pointermove', drag, { signal });
    root.addEventListener('keydown', fly, { signal });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) root.addEventListener(name, release, { signal });
    return () => {
      events.abort();
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
