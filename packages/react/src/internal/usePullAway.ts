'use client';

import { useCallback, useRef } from 'react';
import { duration, pull } from './motion';
import { useLayoutEffect } from './useLayoutEffect';

/** Which way each side leaves: along x or y, and in which direction. */
const ways = { right: ['x', 1], left: ['x', -1], bottom: ['y', 1] } as const;

function pullable(panel: HTMLElement, side: keyof typeof ways, close: () => void) {
  const [axis, out] = ways[side];
  const events = new AbortController();
  const down = (e: PointerEvent) => {
    const on = e.target as Element;
    if (e.button || !on.closest('[data-pull]') || on.closest('button, a, input')) return;
    const ms = duration(panel);
    const size = axis === 'x' ? panel.offsetWidth : panel.offsetHeight;
    const dim = panel.previousElementSibling as HTMLElement | null;
    const read = (now: PointerEvent) => (axis === 'x' ? now.clientX - e.clientX : now.clientY - e.clientY) * out;
    let at = 0;
    let speed = 0;
    let last = { by: 0, time: e.timeStamp };
    const drag = new AbortController();
    const { signal } = drag;
    const show = (by: number) => {
      panel.style.translate = axis === 'x' ? `${by * out}px 0` : `0 ${by * out}px`;
      if (dim) dim.style.opacity = `${1 - Math.min(Math.max(by / size, 0), 1) * 0.8}`;
    };
    const move = (now: PointerEvent) => {
      if (now.pointerId !== e.pointerId) return;
      const by = read(now);
      const time = Math.max(now.timeStamp - last.time, 1);
      speed += ((by - last.by) / time - speed) * Math.min(time / 40, 1);
      last = { by, time: now.timeStamp };
      // The other way it only gives a little.
      at = by > 0 ? by : -14 * (1 - Math.exp(by / 80));
      show(at);
    };
    const end = (up: PointerEvent) => {
      if (up.pointerId !== e.pointerId) return;
      drag.abort();
      delete panel.dataset.pulled;
      // Held still before it was let go: not a flick.
      if (up.timeStamp - last.time > 80) speed = 0;
      if (up.type === 'pointerup' && at > 24 && (at > size * 0.4 || speed > 0.45)) return close();
      const from = panel.style.translate;
      panel.style.translate = '';
      if (dim) dim.style.opacity = '';
      if (ms && at) panel.animate({ translate: [from, '0 0'] }, { duration: ms * 1.1, easing: pull });
    };
    panel.setPointerCapture?.(e.pointerId);
    panel.dataset.pulled = '';
    addEventListener('pointermove', move, { signal });
    addEventListener('pointerup', end, { signal });
    addEventListener('pointercancel', end, { signal });
  };
  panel.addEventListener('pointerdown', down, { signal: events.signal });
  return () => events.abort();
}

/**
 * Lets a panel be pulled back to the edge it came from, by whatever in it has `data-pull`. Past two fifths of its size, or
 * with a flick, `close` is called; before that it returns.
 */
export function usePullAway(side: keyof typeof ways, close: (panel: HTMLElement) => void) {
  const stop = useRef<(() => void) | undefined>(undefined);
  const latest = useRef(close);
  useLayoutEffect(() => {
    latest.current = close;
  });
  return useCallback(
    (panel: HTMLElement | null) => {
      stop.current?.();
      stop.current = panel ? pullable(panel, side, () => latest.current(panel)) : undefined;
    },
    [side],
  );
}
