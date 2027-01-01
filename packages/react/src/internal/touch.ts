'use client';

import type { PointerEvent } from 'react';

/**
 * Tells the styles of `el` where it was touched, so that it can answer from that spot: `--cr-tx` and `--cr-ty` in pixels
 * from its corner, and `--cr-lx` and `--cr-ly` from -1 to 1 from its middle. Without a pointer the styles fall back to
 * the middle, or to the start.
 */
export function touched(el: HTMLElement, e: Pick<PointerEvent, 'clientX' | 'clientY'>) {
  const box = el.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const x = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1);
  const y = Math.min(Math.max((e.clientY - box.top) / box.height, 0), 1);
  // The element may be drawn larger or smaller than it is laid out.
  el.style.setProperty('--cr-tx', `${(x * el.offsetWidth).toFixed(1)}px`);
  el.style.setProperty('--cr-ty', `${(y * el.offsetHeight).toFixed(1)}px`);
  el.style.setProperty('--cr-lx', (x * 2 - 1).toFixed(2));
  el.style.setProperty('--cr-ly', (y * 2 - 1).toFixed(2));
}

const touch = (e: PointerEvent<HTMLElement>) => touched(e.currentTarget, e);

/** For an element with the class `cr-floods`: its colour comes and goes where the pointer does. */
export const floods = { onPointerEnter: touch, onPointerLeave: touch, onPointerDown: touch };
