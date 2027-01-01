'use client';

import { useCallback, useRef, type ForwardedRef } from 'react';
import { duration } from './motion';
import { setRef } from './setRef';
import { useLayoutEffect } from './useLayoutEffect';

/** Where the four sides of `el` are in `box`, before any transform. */
function sidesOf(el: HTMLElement, box: HTMLElement) {
  let left = 0;
  let top = 0;
  for (let at: HTMLElement | null = el; at && at !== box; at = at.offsetParent as HTMLElement | null) {
    left += at.offsetLeft;
    top += at.offsetTop;
  }
  return [left, top, left + el.offsetWidth, top + el.offsetHeight];
}

/** How far the mark reaches for an item under the mouse, in pixels. */
const LEAN = 5;
const centre = (sides: number[]) => (sides[0]! + sides[2]!) / 2;

/** `goal` closes in on `to`, and a spring that can't overshoot pulls `at` after it, so nothing ever starts with a jolt. */
interface Side {
  at: number;
  speed: number;
  goal: number;
  to: number;
  rate: number;
}

function glide(box: HTMLElement, selector: string, pace: number, grab: boolean) {
  // A list may only hold list items.
  const mark = document.createElement(/^[OU]L$/.test(box.tagName) ? 'li' : 'span');
  mark.className = 'cr-glide';
  mark.setAttribute('aria-hidden', 'true');
  mark.dataset.off = '';
  let shown: HTMLElement | undefined;
  let sides: Side[] = [];
  let frame = 0;
  let last = 0;
  /** The item under the mouse, which the mark leans towards. */
  let over: HTMLElement | undefined;
  let dragging = false;

  const draw = () => {
    const [left, top, right, bottom] = sides.map((side) => side.at) as [number, number, number, number];
    mark.style.transform = `translate(${left}px, ${top}px)`;
    mark.style.width = `${right - left}px`;
    mark.style.height = `${bottom - top}px`;
  };
  const step = (now: number) => {
    const dt = Math.min(Math.max(now - last, 1), 40) / 1000;
    last = now;
    const steps = Math.ceil(dt / 0.004);
    const h = dt / steps;
    let moving = false;
    for (const side of sides) {
      for (let i = 0; i < steps; i++) {
        side.goal += (side.to - side.goal) * (1 - Math.exp(-side.rate * h));
        side.speed += (side.rate * side.rate * (side.goal - side.at) - 2 * side.rate * side.speed) * h;
        side.at += side.speed * h;
      }
      if (Math.abs(side.to - side.at) > 0.05 || Math.abs(side.speed) > 1) moving = true;
      else Object.assign(side, { at: side.to, goal: side.to, speed: 0 });
    }
    draw();
    frame = moving ? requestAnimationFrame(step) : 0;
  };

  const run = () => {
    // Already on its way, it bends towards the new goal at the speed it has.
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  const place = (still = false) => {
    if (dragging) return;
    const on = box.querySelectorAll<HTMLElement>(selector);
    // With several on, each item keeps its own background.
    if (on.length > 1) delete box.dataset.glide;
    else box.dataset.glide = '';
    // In a closed list nothing has a place yet.
    const next = on.length === 1 && on[0]!.offsetWidth ? on[0] : undefined;
    if (!next) {
      // Gone with its item, or let go.
      if (shown && !(shown.isConnected && shown.offsetWidth)) mark.dataset.still = '';
      shown = undefined;
      mark.dataset.off = '';
      return;
    }
    if (mark.parentNode !== box) box.append(mark);
    const to = sidesOf(next, box);
    if (over && over !== next && !still) {
      const ahead = sidesOf(over, box)[0]! > to[0]!;
      to[ahead ? 2 : 0]! += ahead ? LEAN : -LEAN;
    }
    const ms = duration(box) * pace;
    // It travels only from an item that is still there. Otherwise it appears in place.
    if (still || !shown?.isConnected || !ms) {
      mark.dataset.still = '';
      cancelAnimationFrame(frame);
      frame = 0;
      sides = to.map((at) => ({ at, speed: 0, goal: at, to: at, rate: 0 }));
      draw();
      void mark.offsetWidth;
      delete mark.dataset.still;
    } else if (to.some((at, i) => at !== sides[i]!.to)) {
      const by = [to[0]! - sides[0]!.to, to[1]! - sides[1]!.to];
      // Stretched both ways it would be a block, so across a grid it keeps its size.
      const diagonal = Math.abs(by[0]!) > 1 && Math.abs(by[1]!) > 1;
      sides.forEach((side, i) => {
        const leads = !diagonal && by[i % 2]! > 0 === i > 1;
        side.to = to[i]!;
        // It settles in 1.1 times `ms` in front and 1.6 times behind, like --cr-lead and --cr-trail.
        side.rate = 9000 / (ms * (leads ? 1.1 : 1.6));
      });
      // Tells what it belongs to which way it went.
      if (grab && next !== shown) box.parentElement?.style.setProperty('--cr-way', by[0]! < 0 ? '-1' : '1');
      run();
    }
    if (next.dataset.tone) mark.dataset.tone = next.dataset.tone;
    else delete mark.dataset.tone;
    shown = next;
    delete mark.dataset.off;
  };

  const changed = new MutationObserver((records) => {
    if (records.some((r) => r.target !== mark && r.target !== box)) place();
  });
  changed.observe(box, { subtree: true, childList: true, attributeFilter: ['data-state', 'data-highlighted', 'data-active', 'data-selected', 'aria-current', 'aria-selected'] });
  const resized = typeof ResizeObserver === 'function' ? new ResizeObserver(() => place(true)) : undefined;
  resized?.observe(box);
  const events = new AbortController();
  const { signal } = events;
  // Native radios change without touching an attribute.
  box.addEventListener('change', () => place(), { signal });
  // Radix focuses what you press by script, which browsers can take for the keyboard and outline.
  box.addEventListener('pointerdown', () => (box.dataset.pointer = ''), { signal });
  box.addEventListener('keydown', () => delete box.dataset.pointer, { signal });
  if (grab) {
    const items = () => [...box.querySelectorAll<HTMLElement>('button:not(:disabled)')];
    const lean = (e: PointerEvent) => {
      const item = e.type === 'pointerleave' || e.pointerType !== 'mouse' ? undefined : (e.target as Element).closest<HTMLElement>('button:not(:disabled)');
      if ((item ?? undefined) === over) return;
      over = item ?? undefined;
      place();
    };
    box.addEventListener('pointerover', lean, { signal });
    box.addEventListener('pointerleave', lean, { signal });
    // The mark can be pulled to another item, and picks the one it is let go on.
    box.addEventListener(
      'pointerdown',
      (e) => {
        const held = shown;
        const ms = duration(box) * pace;
        if (e.button || !ms || !held?.contains(e.target as Node)) return;
        const from = sidesOf(held, box);
        const width = from[2]! - from[0]!;
        const scale = box.getBoundingClientRect().width / (box.offsetWidth || 1);
        const all = items().map((el) => ({ el, sides: sidesOf(el, box) }));
        const least = Math.min(...all.map((item) => item.sides[0]!));
        const most = Math.max(...all.map((item) => item.sides[2]!));
        let nearest = held;
        const drag = new AbortController();
        const on = { signal: drag.signal };
        const move = (now: PointerEvent) => {
          const by = (now.clientX - e.clientX) / scale;
          if (now.pointerId !== e.pointerId || (!dragging && Math.abs(by) < 5)) return;
          dragging = true;
          box.dataset.dragging = '';
          const middle = Math.min(Math.max(from[0]! + by, least), most - width) + width / 2;
          const near = all.reduce((a, b) => (Math.abs(centre(b.sides) - middle) < Math.abs(centre(a.sides) - middle) ? b : a));
          nearest = near.el;
          // It takes the width of the item it is over.
          const half = (near.sides[2]! - near.sides[0]!) / 2;
          const at = Math.min(Math.max(middle, least + half), most - half);
          [at - half, near.sides[1]!, at + half, near.sides[3]!].forEach((to, i) => Object.assign(sides[i]!, { to, rate: 9000 / (ms * 0.45) }));
          run();
        };
        const end = (up: PointerEvent) => {
          if (up.pointerId !== e.pointerId) return;
          drag.abort();
          if (!dragging) return;
          dragging = false;
          over = undefined;
          delete box.dataset.dragging;
          // The press ends as a click on whatever is below it, which is not a choice.
          const quiet = (click: Event) => click.stopPropagation();
          box.addEventListener('click', quiet, { capture: true, once: true });
          setTimeout(() => box.removeEventListener('click', quiet, true));
          if (up.type === 'pointerup' && nearest !== held) {
            // Tabs answer to the press, toggles to the click.
            if (nearest.getAttribute('role') === 'tab') nearest.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
            else setTimeout(() => nearest.click());
          }
          setTimeout(place);
        };
        addEventListener('pointermove', move, on);
        addEventListener('pointerup', end, on);
        addEventListener('pointercancel', end, on);
      },
      { signal },
    );
  }
  place(true);
  // A font that arrives late moves the items without resizing the box.
  void document.fonts?.ready.then(() => signal.aborted || place(true));
  return {
    place,
    stop() {
      events.abort();
      cancelAnimationFrame(frame);
      changed.disconnect();
      resized?.disconnect();
      mark.remove();
      delete box.dataset.glide;
    },
  };
}

/**
 * One highlight that travels to whichever item matches `selector`: the side that faces the new item sets off first and
 * the other follows, so it stretches like a line taking up slack. Give the returned ref to the positioned element that
 * holds the items. It draws `.cr-glide` behind them, and sets `data-glide` so that they drop their own background.
 * A `pace` below 1 is quicker, for a highlight that has to keep up with the pointer. With `grab`, for a row of buttons, it
 * leans towards the one under the mouse and can be dragged to another.
 */
export function useGlide<T extends HTMLElement>(selector: string, forwarded?: ForwardedRef<T>, pace = 1, grab = false) {
  const running = useRef<ReturnType<typeof glide> | null>(null);
  // A checked prop changes without an attribute to watch, too.
  useLayoutEffect(() => running.current?.place());
  return useCallback(
    (el: T | null) => {
      running.current?.stop();
      running.current = el && glide(el, selector, pace, grab);
      setRef(forwarded, el);
    },
    [selector, forwarded, pace, grab],
  );
}
