'use client';

import { Children, useCallback, useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useValue } from '../../internal/form.useValue';
import { ChevronIcon, ChevronLeftIcon } from '../../internal/icons';
import { springTo, useThrow } from '../../internal/useThrow';
import './Carousel.css';

export interface CarouselProps {
  /** Each child is a slide. */
  children: ReactNode;
  /** Names it, such as "Photos of the flat". */
  label: string;
  /** Slides to see at once. 1.2 lets the next one peek in. Default 1. */
  show?: number;
  /** Pixels between slides. Default 12. */
  gap?: number;
  /** The slide in front, from 0. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Pictures drift a little slower than their slides, as if they lay behind a window. */
  parallax?: boolean;
  /** Hides the arrows. People can still pull, swipe, use the dots and the keyboard. */
  arrows?: boolean;
  /** Hides the dots. */
  dots?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  /** What screen readers hear for each slide. */
  slideLabel?: (index: number, count: number) => string;
  className?: string;
}

const DOTS = 7;

/**
 * Slides to swipe, pull and throw. The dot stretches from one place to the next as you pull, and slides on their way out
 * step back a little. It never moves by itself.
 */
export function Carousel({
  children,
  label,
  show = 1,
  gap = 12,
  index: asked,
  defaultIndex = 0,
  onIndexChange,
  parallax = false,
  arrows = true,
  dots = true,
  previousLabel = 'Previous',
  nextLabel = 'Next',
  slideLabel = (i, n) => `${i + 1} of ${n}`,
  className,
}: CarouselProps) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLUListElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useThrow(track);
  // The last place it can rest at: with three in sight, the third from the end.
  const last = Math.max(0, slides.length - Math.max(1, Math.floor(show)));
  /** An arrow brings as many new ones as fit. */
  const page = Math.max(1, Math.floor(show));
  const [index, setIndex] = useValue(asked, defaultIndex, onIndexChange);
  const at = Math.min(Math.max(index, 0), last);
  const now = useRef({ at, going: undefined as number | undefined, first: true, setIndex });
  useEffect(() => {
    now.current.setIndex = setIndex;
  });

  /** Reads the place from the scrolling, and tells the dots and the slides. */
  const draw = useCallback(() => {
    const el = track.current;
    const [a, b] = el?.children ?? [];
    if (!el || !a) return;
    const stride = b ? Math.abs(b.getBoundingClientRect().left - a.getBoundingClientRect().left) : el.clientWidth;
    if (!stride) return;
    let place = Math.min(Math.abs(el.scrollLeft) / stride, last);
    // With a part of a slide in sight, the last stop comes a little early, and counts as whole all the same.
    const reach = (el.scrollWidth - el.clientWidth) / stride;
    if (place > last - 1 && reach > last - 1 && reach < last) place = Math.min(last, last - 1 + (place - last + 1) / (reach - last + 1));
    // The front end runs ahead and the back end catches up, so it is longest halfway.
    const whole = Math.floor(place);
    const part = place - whole;
    root.current?.style.setProperty('--cr-dot-a', String(whole + Math.max(0, part * 2 - 1)));
    root.current?.style.setProperty('--cr-dot-b', String(whole + Math.min(1, part * 2)));
    [...el.children].forEach((slide, i) => {
      const away = i < place ? place - i : Math.max(0, i - place - show + 1);
      (slide as HTMLElement).style.setProperty('--cr-away', Math.min(away, 1).toFixed(3));
      (slide as HTMLElement).style.setProperty('--cr-from', Math.min(Math.max(i - place, -1), show).toFixed(3));
    });
    // Seven dots at most. The row moves along under them, and shrinks where it goes on.
    const over = Math.max(0, last + 1 - DOTS);
    const shift = Math.min(Math.max(place - (DOTS - 1) / 2, 0), over);
    root.current?.style.setProperty('--cr-dots-by', shift.toFixed(3));
    root.current?.querySelectorAll<HTMLElement>('.cr-carousel__dots button').forEach((dot, i) => {
      const left = shift > 0.01 ? (i - shift + 1) / 2 : 1;
      const right = over - shift > 0.01 ? (DOTS - i + shift) / 2 : 1;
      dot.style.setProperty('--cr-size', Math.min(1, Math.max(0, left, 0), Math.max(0, right)).toFixed(3));
    });
    const near = Math.abs(place - last) < 0.02 ? last : Math.round(place);
    const state = now.current;
    // A hand has it now.
    if (el.dataset.pulled !== undefined) state.going = undefined;
    if (state.going !== undefined) {
      // On its way to a dot it passes others, which are not news.
      if (near === state.going) state.going = undefined;
      return;
    }
    if (near !== state.at) {
      state.at = near;
      state.setIndex(near);
    }
  }, [last, show]);

  const scrollTo = useCallback((to: number, smooth: boolean) => {
    const el = track.current;
    const slide = el?.children[to] as HTMLElement | undefined;
    if (!el || !slide || !el.scrollTo) return;
    const pad = parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0;
    const left = slide.offsetLeft - pad;
    if (Math.abs(left - el.scrollLeft) < 1) return;
    now.current.going = to;
    const most = (el.scrollWidth - el.clientWidth) * (left < 0 ? -1 : 1);
    if (smooth) springTo(el, Math.abs(left) > Math.abs(most) ? most : left);
    else el.scrollTo({ left });
  }, []);

  useEffect(() => {
    const state = now.current;
    if (state.first || state.at !== at) scrollTo(at, !state.first);
    state.at = at;
    state.first = false;
  }, [at, scrollTo]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    draw();
    const free = () => {
      now.current.going = undefined;
    };
    // A finger that scrolls takes over from whatever was on its way.
    el.addEventListener('pointercancel', free);
    el.addEventListener('wheel', free, { passive: true });
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(draw) : undefined;
    watch?.observe(el);
    return () => {
      el.removeEventListener('pointercancel', free);
      el.removeEventListener('wheel', free);
      watch?.disconnect();
    };
  }, [draw]);

  const go = (to: number) => {
    const next = Math.min(Math.max(to, 0), last);
    if (next !== at) setIndex(next);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const on = getComputedStyle(e.currentTarget).direction === 'rtl' ? -1 : 1;
    const to = { ArrowRight: at + on, ArrowLeft: at - on, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };

  return (
    <div ref={root} role="group" aria-roledescription="carousel" aria-label={label} className={cx('cr-carousel', className)} data-parallax={parallax || undefined} style={{ '--cr-show': show, '--cr-gap': `${gap}px` } as CSSProperties}>
      <div className="cr-carousel__stage">
        {/* Focusable, so that the arrow keys turn the slides. */}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions */}
        <ul ref={track} tabIndex={0} aria-label={label} className="cr-carousel__track" onScroll={draw} onKeyDown={keys}>
          {slides.map((slide, i) => (
            <li key={i} aria-label={slideLabel(i, slides.length)} className="cr-carousel__slide">
              <div>{slide}</div>
            </li>
          ))}
        </ul>
        {arrows && last > 0 && (
          <>
            <button type="button" className="cr-carousel__arrow" data-side="start" aria-label={previousLabel} aria-disabled={at === 0 || undefined} onClick={() => go(at - page)}>
              <ChevronLeftIcon />
            </button>
            <button type="button" className="cr-carousel__arrow" data-side="end" aria-label={nextLabel} aria-disabled={at === last || undefined} onClick={() => go(at + page)}>
              <ChevronIcon />
            </button>
          </>
        )}
      </div>
      {dots && last > 0 && (
        <div className="cr-carousel__dots" data-many={last >= DOTS || undefined}>
          <div>
          {Array.from({ length: last + 1 }, (_, i) => (
            <button key={i} type="button" aria-label={slideLabel(i, slides.length)} aria-current={i === at || undefined} onClick={() => go(i)} />
          ))}
          <span aria-hidden="true" className="cr-carousel__dot" />
          </div>
        </div>
      )}
    </div>
  );
}
