'use client';

import { useRef, type RefObject } from 'react';
import { duration, pull } from './motion';
import { useLayoutEffect } from './useLayoutEffect';

interface Place {
  top: number;
  left: number;
  width: number;
  height: number;
}
const placeOf = (el: HTMLElement): Place => ({ top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight });

/**
 * Animates a list whose items change: kept items slide to their new place, new ones rise in, and removed
 * ones slide out while the rest close up. `order` is a string that changes whenever the items or their
 * order do. The first render never animates. `stagger` is the wait between one item and the next, in ms, and
 * `exit: false` leaves removed items out, for a table, whose rows can't be taken out of it. With `lift`, items on their way
 * up are picked up and carried over the others.
 */
export function useListMotion(ref: RefObject<HTMLElement | null>, order: string, { stagger = 0, exit = true, lift = false } = {}) {
  const places = useRef<Map<HTMLElement, Place> | null>(null);
  const moving = useRef<object>(undefined);

  useLayoutEffect(() => {
    const list = ref.current;
    const before = places.current;
    const items = ([...(list?.children ?? [])] as HTMLElement[]).filter((el) => !el.matches('[data-leaving], .cr-glide'));
    places.current = new Map(items.map((el) => [el, placeOf(el)]));
    if (!list || !before || typeof list.animate !== 'function') return;
    const ms = duration(list);
    if (!ms) return;
    const pace = { duration: ms * 1.6, easing: pull };

    let i = 0;
    for (const [el, now] of places.current) {
      const old = before.get(el);
      const timing = { ...pace, delay: Math.min(i++, 12) * stagger, fill: 'backwards' as const };
      if (!old) el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], timing);
      else if (lift && old.top > now.top && items.length < 40) {
        const by = `translateY(${old.top - now.top}px)`;
        el.animate(
          [
            { transform: by, position: 'relative', zIndex: 2, filter: 'drop-shadow(0 0 0 rgb(12 14 18 / 0))' },
            { filter: 'drop-shadow(0 10px 12px rgb(12 14 18 / 0.16))', offset: 0.3, easing: 'ease-in-out' },
            { transform: 'none', position: 'relative', zIndex: 2, filter: 'drop-shadow(0 0 0 rgb(12 14 18 / 0))' },
          ],
          timing,
        );
      } else if (old.top !== now.top || old.left !== now.left) el.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: 'none' }], timing);
    }
    // Tells the styles that the items are on their way.
    if ([...places.current].some(([el, now]) => before.has(el) && before.get(el)!.top !== now.top)) {
      const run = {};
      moving.current = run;
      list.dataset.moving = '';
      setTimeout(() => moving.current === run && delete list.dataset.moving, ms * 1.3 + Math.min(i, 12) * stagger);
    }
    if (!exit) return;
    // React has already removed these, so a copy plays the exit. It is out of the layout, the tab order and
    // the accessibility tree.
    for (const [el, old] of before) {
      if (places.current.has(el) || el.isConnected) continue;
      const copy = el.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      copy.removeAttribute('id');
      copy.dataset.leaving = '';
      copy.inert = true;
      copy.setAttribute('aria-hidden', 'true');
      Object.assign(copy.style, { position: 'absolute', top: `${old.top}px`, left: `${old.left}px`, width: `${old.width}px`, height: `${old.height}px`, boxSizing: 'border-box', margin: '0' });
      list.append(copy);
      const leaving = copy.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(32px)' }], { ...pace, duration: ms });
      leaving.onfinish = leaving.oncancel = () => copy.remove();
    }
  }, [ref, order, stagger, exit, lift]);
}
