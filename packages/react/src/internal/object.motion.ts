'use client';

// What the objects share: springs that never overshoot, a frame loop that sleeps, and dragging with the speed of the throw.
import { useCallback, useEffect, useRef, useState, version, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { useLayoutEffect } from './useLayoutEffect';

export interface Spring {
  at: number;
  speed: number;
  to: number;
}

export const spring = (at = 0): Spring => ({ at, speed: 0, to: at });

/** Moves a critically damped spring on by `dt` seconds. The answer is exact, so a slow frame can't upset it. True while it moves. */
export function settle(s: Spring, rate: number, dt: number, near = 0.002): boolean {
  const x = s.at - s.to;
  const c = s.speed + rate * x;
  const e = Math.exp(-rate * dt);
  s.at = s.to + (x + c * dt) * e;
  s.speed = (s.speed - rate * c * dt) * e;
  if (Math.abs(s.at - s.to) > near || Math.abs(s.speed) > near * rate) return true;
  s.at = s.to;
  s.speed = 0;
  return false;
}

/** Puts a spring at rest where it was going. */
export const arrive = (s: Spring) => {
  s.at = s.to;
  s.speed = 0;
};

export const clamp = (v: number, min = 0, max = 1) => Math.min(Math.max(v, min), max);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far `v` is from `a` to `b`, from 0 to 1, with a gentle start and end. */
export const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Runs `frame` while it answers true and `ref` is on screen, and sleeps otherwise. Call what it returns to wake it.
 * Under reduced motion `frame` runs once per wake, with `still` set: it should then draw where everything ends up.
 */
export function useFrames(ref: RefObject<HTMLElement | null>, frame: (dt: number, still: boolean) => boolean): () => void {
  const latest = useRef(frame);
  useLayoutEffect(() => {
    latest.current = frame;
  });
  const wakeRef = useRef(() => {});
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let last = 0;
    let visible = true;
    let wanted = false;
    const tick = (now: number) => {
      const dt = last ? clamp((now - last) / 1000, 0.001, 0.04) : 1 / 60;
      last = now;
      wanted = latest.current(dt, false);
      raf = wanted && visible ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (reduce?.matches) {
        latest.current(0, true);
        return;
      }
      wanted = true;
      if (raf || !visible) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;
    const watch =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            const entry = entries.at(-1);
            visible = !!entry?.isIntersecting;
            if (visible && wanted) wake();
          })
        : undefined;
    watch?.observe(el);
    reduce?.addEventListener('change', wake);
    wake();
    return () => {
      cancelAnimationFrame(raf);
      watch?.disconnect();
      reduce?.removeEventListener('change', wake);
      wakeRef.current = () => {};
    };
  }, [ref]);
  return useCallback(() => wakeRef.current(), []);
}

export interface Drag {
  move: (dx: number, dy: number, event: PointerEvent) => void;
  /** With the speed it was let go at, in pixels a second, and whether it moved at all: if not, it was a tap. */
  end?: (vx: number, vy: number, moved: boolean) => void;
}

/** Follows the pointer from a pointerdown until it is let go. */
export function drag(e: ReactPointerEvent<HTMLElement>, on: Drag) {
  if (e.button !== 0) return;
  const el: HTMLElement = e.currentTarget;
  const { pointerId, clientX, clientY } = e;
  let trail = [{ x: clientX, y: clientY, t: e.timeStamp }];
  let moved = false;
  const stop = new AbortController();
  const options = { signal: stop.signal };
  el.addEventListener(
    'pointermove',
    (m: PointerEvent) => {
      if (m.pointerId !== pointerId) return;
      const dx = m.clientX - clientX;
      const dy = m.clientY - clientY;
      if (!moved) {
        if (Math.hypot(dx, dy) < 4) return;
        moved = true;
        // Only now, so that a plain click still reaches what is under it.
        el.setPointerCapture?.(pointerId);
      }
      trail = [...trail.filter((p) => m.timeStamp - p.t < 90), { x: m.clientX, y: m.clientY, t: m.timeStamp }];
      on.move(dx, dy, m);
    },
    options,
  );
  const end = (u: PointerEvent) => {
    if (u.pointerId !== pointerId) return;
    stop.abort();
    // Taken off the page in the middle of it: there is nothing left to let go.
    if (!el.isConnected) return;
    if (moved) {
      // The click that the browser sends after a drag was not meant.
      const swallow = (c: Event) => c.stopPropagation();
      window.addEventListener('click', swallow, { capture: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }));
    }
    const first = trail[0]!;
    const final = trail[trail.length - 1]!;
    const seconds = Math.max(u.timeStamp - first.t, 8) / 1000;
    on.end?.((final.x - first.x) / seconds, (final.y - first.y) / seconds, moved);
  };
  window.addEventListener('pointerup', end, options);
  window.addEventListener('pointercancel', end, options);
}

/** A value the app may hold (`value`), or that the component keeps itself, starting at `start`. */
export function useHeld<T>(value: T | undefined, start: T, onChange?: (value: T) => void): [T, (next: T) => void] {
  const [own, setOwn] = useState(start);
  const now = value === undefined ? own : value;
  return [
    now,
    (next: T) => {
      if (Object.is(next, now)) return;
      setOwn(next);
      onChange?.(next);
    },
  ];
}

/** Sizes a canvas to its box in real pixels, at most two to one, and calls `drawn` now, on resize, on a theme change and when `look`, such as the hue it is drawn in, is another. */
export function useCanvas(ref: RefObject<HTMLCanvasElement | null>, drawn: (width: number, height: number) => void, look?: string) {
  const latest = useRef(drawn);
  useLayoutEffect(() => {
    latest.current = drawn;
  });
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const { offsetWidth: w, offsetHeight: h } = canvas;
      if (!w || !h) return;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      canvas.getContext('2d')?.setTransform(ratio, 0, 0, ratio, 0, 0);
      latest.current(w, h);
    };
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : undefined;
    size?.observe(canvas);
    const theme = new MutationObserver(fit);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    const dark = window.matchMedia?.('(prefers-color-scheme: dark)');
    dark?.addEventListener('change', fit);
    fit();
    return () => {
      size?.disconnect();
      theme.disconnect();
      dark?.removeEventListener('change', fit);
    };
  }, [ref, look]);
}

/** What these CSS colours come to on `el`, for drawing on a canvas. */
export function colorsOf(el: HTMLElement, colors: string[]): string[] {
  const probe = document.createElement('i');
  el.append(probe);
  const out = colors.map((color) => {
    probe.style.color = color;
    return getComputedStyle(probe).color;
  });
  probe.remove();
  return out;
}

const old = parseInt(version) < 19;
/** The `inert` attribute. React 18 doesn't know it and only passes it on as text; React 19 wants true. */
export const inert = (on: boolean) => ({ inert: on ? ((old ? '' : true) as boolean) : undefined });
