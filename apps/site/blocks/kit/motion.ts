'use client';

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';

/** The curve of everything that travels: it gathers speed, then settles without overshooting, like a line taking up slack. */
export const pull = 'cubic-bezier(0.28, 0.08, 0.2, 1)';

const query = '(prefers-reduced-motion: reduce)';
const subscribe = (changed: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', changed);
  return () => media.removeEventListener('change', changed);
};

/** True when the person asked their system for less motion. Every script-driven animation here checks it. */
export const useReducedMotion = () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Slides every `[data-flip]` element inside `ref` from where it was to where it is now, whenever `key` changes. */
export function useFlip(ref: RefObject<HTMLElement | null>, key: unknown) {
  const reduced = useReducedMotion();
  const last = useRef(new Map<string, { left: number; top: number }>());
  useIsomorphicLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    // Measured against the block, so scrolling the page between two changes moves nothing.
    const origin = root.getBoundingClientRect();
    const next = new Map<string, { left: number; top: number }>();
    root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el, i) => {
      el.getAnimations().forEach((a) => a.id === 'flip' && a.cancel());
      const box = el.getBoundingClientRect();
      const now = { left: box.left - origin.left, top: box.top - origin.top };
      const id = el.dataset.flip!;
      next.set(id, now);
      const was = last.current.get(id);
      // A row that is moved to another place in the page starts its entrance again, though it has long arrived.
      if (was) el.getAnimations().forEach((a) => a instanceof CSSAnimation && a.animationName === 'crb-rise' && a.cancel());
      if (!was || reduced || (Math.abs(was.left - now.left) < 1 && Math.abs(was.top - now.top) < 1)) return;
      // What travels furthest passes over the rest.
      const zIndex = Math.hypot(was.left - now.left, was.top - now.top) > box.height * 1.5 ? 3 : 2;
      const move = el.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)`, zIndex }, { transform: 'none', zIndex }], {
        duration: 620,
        delay: Math.min(i * 22, 180),
        easing: pull,
        fill: 'backwards',
      });
      move.id = 'flip';
    });
    last.current = next;
  }, [ref, key, reduced]);
}

/**
 * One highlight that travels to the element that matches `selector` inside `ref`, whenever `key` changes: the side that
 * faces the new choice sets off first and the other follows. It lies under its neighbours, so they must be see-through.
 */
export function useGlide(ref: RefObject<HTMLElement | null>, selector: string, key: unknown) {
  const mark = useRef<HTMLElement>(null);
  useIsomorphicLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    if (!mark.current?.isConnected) {
      // A list may only hold list items.
      mark.current = document.createElement(/^[OU]L$/.test(box.tagName) ? 'li' : 'span');
      mark.current.className = 'crb-glide';
      mark.current.setAttribute('aria-hidden', 'true');
      box.append(mark.current);
    }
    const el = mark.current;
    const place = (still: boolean) => {
      const to = box.querySelector<HTMLElement>(selector);
      if (!to) return void (el.dataset.off = '');
      const [outer, inner] = [box.getBoundingClientRect(), to.getBoundingClientRect()];
      const next = [inner.top - outer.top, outer.right - inner.right, outer.bottom - inner.bottom, inner.left - outer.left].map((v) => Math.round(v * 2) / 2);
      if (still || el.dataset.off !== undefined) el.dataset.still = '';
      else {
        el.dataset.down = String(next[0]! > parseFloat(el.style.top || '0'));
        el.dataset.right = String(next[3]! > parseFloat(el.style.left || '0'));
      }
      ['top', 'right', 'bottom', 'left'].forEach((side, i) => el.style.setProperty(side, `${next[i]}px`));
      void el.offsetWidth;
      delete el.dataset.off;
      delete el.dataset.still;
    };
    place(!el.style.top);
    let first = true;
    const watch = new ResizeObserver(() => (first ? (first = false) : place(true)));
    watch.observe(box);
    return () => watch.disconnect();
  }, [ref, selector, key]);
}

/** A number that counts to its new value instead of jumping. */
export function useCountTo(value: number, ms = 700) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    let frame = 0;
    let began: number | undefined;
    const tick = (now: number) => {
      began ??= now;
      const t = reduced ? 1 : Math.min(1, (now - began) / ms);
      from.current = start + (value - start) * (t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4);
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, ms, reduced]);
  return shown;
}
