'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '../../atoms/Button';
import { inert } from '../../internal/inert';
import { cx } from '../../internal/cx';
import { useSprings } from '../../internal/form.useSprings';
import { useValue } from '../../internal/form.useValue';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import './Tour.css';

export interface TourStop {
  /** Matches the `data-tour` of what this is about. */
  target: string;
  title: string;
  text: string;
}

export interface TourProps {
  stops: TourStop[];
  /** Names the tour. */
  label: string;
  /** The stop that is shown, counted from 0. Null, or a number with no stop, shows none. */
  at?: number | null;
  defaultAt?: number | null;
  onAtChange?: (at: number) => void;
  /** Called when it is over: after the last stop, by Skip or with Escape. */
  onEnd?: () => void;
  /** The words on the buttons. */
  words?: { next?: string; done?: string; skip?: string };
  /** The part of the app it leads through. Mark what it stops at with `data-tour`. */
  children: ReactNode;
  className?: string;
}

const EDGE = 8;

/** A short walk through something new. One light glides from thing to thing and takes the shape of each. */
export function Tour({ stops, label, at, defaultAt = 0, onAtChange, onEnd, words, children, className }: TourProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useValue<number | null>(at, defaultAt, (to) => (to === null ? onEnd?.() : onAtChange?.(to)));
  const stop = now === null ? undefined : stops[now];
  const [spot, setSpot] = useState({ x: 0, y: 0, w: 0, h: 0, r: 0, cardX: 0, cardY: 0 });
  const moved = useRef(false);
  const about = useRef('');

  // Where the thing is and how tall the card came out, read again when either changes.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !stop) return;
    const read = () => {
      const target = el.querySelector<HTMLElement>(`[data-tour="${CSS.escape(stop.target)}"]`);
      const card = el.querySelector<HTMLElement>('.cr-tour__card');
      if (!target || !card) return;
      const box = el.getBoundingClientRect();
      const zoom = box.width / el.offsetWidth || 1;
      const t = target.getBoundingClientRect();
      const x = (t.left - box.left) / zoom - EDGE;
      const y = (t.top - box.top) / zoom - EDGE;
      const w = t.width / zoom + EDGE * 2;
      const h = t.height / zoom + EDGE * 2;
      const below = y + h + 14;
      const above = y - card.offsetHeight - 14;
      const next = {
        x,
        y,
        w,
        h,
        r: Math.min(h / 2, w / 2, (parseFloat(getComputedStyle(target).borderTopLeftRadius) || 6) + EDGE),
        cardX: Math.max(10, Math.min(el.offsetWidth - card.offsetWidth - 10, x + w / 2 - card.offsetWidth / 2)),
        // It never lies on its own subject: with no room above either, it hangs out below.
        cardY: below + card.offsetHeight + 10 <= el.offsetHeight || above < 10 ? below : above,
      };
      // The dark takes the corners of what it lies on.
      const under = el.firstElementChild?.firstElementChild;
      if (under) el.style.borderRadius = getComputedStyle(under).borderRadius;
      setSpot((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    read();
    if (typeof ResizeObserver !== 'function') return;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [stop]);
  // The keyboard goes with the light, but only after someone has moved it.
  useLayoutEffect(() => {
    if (stop) about.current = stop.target;
    if (!moved.current) return;
    if (stop) return root.current?.querySelector<HTMLElement>('.cr-tour__card')?.focus({ preventScroll: true });
    moved.current = false;
    // The card is gone. What it spoke of last takes the keyboard, or the page does.
    const page = root.current?.firstElementChild as HTMLElement | null | undefined;
    const target = page?.querySelector<HTMLElement>(`[data-tour="${CSS.escape(about.current)}"]`);
    const controls = 'a[href], button, input, select, textarea, [tabindex]';
    const next = target?.matches(controls) ? target : target?.querySelector<HTMLElement>(controls);
    (next ?? page)?.focus({ preventScroll: true });
  }, [stop]);

  useSprings(
    root,
    [spot.x, spot.y, spot.w, spot.h, spot.r, spot.cardX, spot.cardY],
    ([x = 0, y = 0, w = 0, h = 0, r = 0, cx = 0, cy = 0]) => {
      const el = root.current;
      const wide = el?.offsetWidth ?? 0;
      const tall = el?.offsetHeight ?? 0;
      el?.querySelector('.cr-tour__dark path')?.setAttribute(
        'd',
        `M0 0H${wide}V${tall}H0ZM${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`,
      );
      const card = el?.querySelector<HTMLElement>('.cr-tour__card');
      if (card) card.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px)`;
    },
    9,
  );

  const go = (to: number | null) => {
    moved.current = true;
    setNow(to !== null && to >= stops.length ? null : to);
  };
  const press = (e: KeyboardEvent) => {
    if (now === null) return;
    if (e.key === 'Escape') go(null);
    else if (e.key === 'ArrowRight' && now < stops.length - 1) go(now + 1);
    else if (e.key === 'ArrowLeft' && now > 0) go(now - 1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div ref={root} className={cx('cr-tour', className)}>
      <div className="cr-tour__page" tabIndex={-1} {...inert(!!stop)}>{children}</div>
      {stop && now !== null && (
        <>
          <svg className="cr-tour__dark" aria-hidden="true">
            <path fillRule="evenodd" />
          </svg>
          {/* The arrows work from the card and its buttons. */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
          <div className="cr-tour__card" role="dialog" aria-label={label} aria-describedby={id} tabIndex={-1} onKeyDown={press}>
            <div key={now} id={id} className="cr-tour__words">
              <b>{stop.title}</b>
              <p>{stop.text}</p>
            </div>
            <div className="cr-tour__foot">
              <span className="cr-tour__dots" aria-hidden="true">
                {stops.map((s, i) => (
                  <i key={s.target} data-on={i === now || undefined} />
                ))}
              </span>
              <span className="cr-visually-hidden">{`${now + 1} of ${stops.length}`}</span>
              {now < stops.length - 1 && (
                <Button variant="ghost" size="sm" onClick={() => go(null)}>
                  {words?.skip ?? 'Skip'}
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => go(now + 1)}>
                {now < stops.length - 1 ? (words?.next ?? 'Next') : (words?.done ?? 'Got it')}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
