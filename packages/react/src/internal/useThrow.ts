'use client';

import { useEffect, type RefObject } from 'react';
import { duration } from './motion';

/** Strips on their way somewhere, and how to stop them. */
const running = new WeakMap<HTMLElement, { stop: () => void; left: number }>();

/** How far a strip gives when it is pulled `by` pixels past its end: less and less. */
const give = (by: number, width: number) => Math.sign(by) * (1 - 1 / ((Math.abs(by) * 0.5) / width + 1)) * width;

/** Puts the strip at `x`. What is beyond its ends goes to `--cr-over`, for the items to give way by. */
function put(el: HTMLElement, x: number) {
  const max = el.scrollWidth - el.clientWidth;
  const [low, high] = getComputedStyle(el).direction === 'rtl' ? [-max, 0] : [0, max];
  const held = Math.min(Math.max(x, low!), high!);
  el.scrollLeft = held;
  if (Math.abs(x - held) > 0.4) el.style.setProperty('--cr-over', `${give(held - x, el.clientWidth).toFixed(2)}px`);
  else el.style.removeProperty('--cr-over');
}

/**
 * Brings a strip to `left` on a spring, from the speed it has (in pixels a second), so that a throw runs on without a
 * hitch. The strip has `data-moving` until it is there, for its styles to let go of scroll snapping.
 */
export function springTo(el: HTMLElement, left: number, speed = 0, from = el.scrollLeft, done?: () => void) {
  running.get(el)?.stop();
  const ms = duration(el);
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    running.delete(el);
    el.style.removeProperty('--cr-over');
    delete el.dataset.moving;
    done?.();
  };
  if (!ms) {
    el.scrollLeft = left;
    done?.();
    return;
  }
  running.set(el, { stop, left });
  el.dataset.moving = '';
  // It settles in about twice the slow token.
  const pull = 3700 / ms;
  let x = from;
  let v = speed;
  // It eases in: the goal sets off with it.
  let goal = speed ? left : from;
  let last = performance.now();
  const step = (now: number) => {
    const dt = Math.min(Math.max(now - last, 1), 40) / 1000;
    last = now;
    for (let i = 0; i < 8; i++) {
      const h = dt / 8;
      goal += (left - goal) * (1 - Math.exp(-pull * 2.2 * h));
      v += (pull * pull * (goal - x) - 2 * pull * v) * h;
      x += v * h;
    }
    if (Math.abs(left - x) < 0.4 && Math.abs(v) < 12) {
      put(el, left);
      stop();
      return;
    }
    put(el, x);
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

/**
 * Lets a mouse pull a strip that scrolls sideways, and throw it: it runs on as fast as it was let go and settles on
 * the nearest item. Fingers do that by themselves already.
 */
export function useThrow(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let from: { x: number; left: number } | undefined;
    let trail: { x: number; t: number }[] = [];
    let moved = false;
    /** Where the strip would be if it had no ends. */
    let place = 0;
    /** Where it was going when a hand stopped it. A press that turns out to be no pull lets it go on. */
    let goal: number | undefined;
    const halt = () => running.get(el)?.stop();
    const down = (e: PointerEvent) => {
      goal = running.get(el)?.left;
      halt();
      moved = false;
      if (e.pointerType !== 'mouse' || e.button || el.scrollWidth <= el.clientWidth) return;
      // Text fields keep their own dragging.
      if ((e.target as Element).closest('input, textarea, select, [contenteditable]')) return;
      from = { x: e.clientX, left: el.scrollLeft };
      trail = [{ x: e.clientX, t: performance.now() }];
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      if (!moved && Math.abs(e.clientX - from.x) < 5) return;
      if (!moved) el.dataset.pulled = '';
      moved = true;
      place = from.left - (e.clientX - from.x);
      put(el, place);
      trail = [...trail.filter((p) => performance.now() - p.t < 90), { x: e.clientX, t: performance.now() }];
    };
    const up = (e: PointerEvent) => {
      const on = goal;
      goal = undefined;
      if (!moved && on !== undefined && e.type === 'pointerup') springTo(el, on);
      if (!from) return;
      const began = from.left;
      from = undefined;
      if (!moved) return;
      const first = trail[0]!;
      const last = trail[trail.length - 1]!;
      const still = performance.now() - last.t > 90 || last.t === first.t;
      const speed = still ? 0 : (first.x - last.x) / (last.t - first.t);
      const end = el.scrollLeft + speed * 320;
      // The item whose start is nearest to where the throw would end.
      const pad = parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0;
      const over = parseFloat(el.style.getPropertyValue('--cr-over')) || 0;
      const edge = el.getBoundingClientRect().left + pad - el.scrollLeft + over;
      const stops = Array.from(el.children, (c) => c.getBoundingClientRect().left - edge);
      // A clear flick always goes on, however wide the items are.
      const ahead = Math.abs(speed) > 0.3 ? stops.filter((s) => (s - began) * speed > 1) : [];
      const left = (ahead.length ? ahead : stops).reduce((a, b) => (Math.abs(b - end) < Math.abs(a - end) ? b : a), ahead[0] ?? stops[0] ?? end);
      springTo(el, left, speed * 1000, place, () => delete el.dataset.pulled);
    };
    // The end of a pull is not a click on whatever was under it.
    const click = (e: MouseEvent) => {
      if (!moved) return;
      moved = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const drag = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('wheel', halt, { passive: true });
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    el.addEventListener('dragstart', drag);
    return () => {
      halt();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('wheel', halt);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
      el.removeEventListener('dragstart', drag);
    };
  }, [ref]);
}
