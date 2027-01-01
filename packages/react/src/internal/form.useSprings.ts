'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { duration } from './motion';
import { useLayoutEffect } from './useLayoutEffect';

interface Spring {
  at: number;
  speed: number;
  goal: number;
}

/**
 * Follows `to` with one spring for each number, and hands their places to `draw` on every frame. They start gently and
 * never overshoot, and a new goal bends them at the speed they have. On the first run, under reduced motion and in tests
 * without a stylesheet they are there at once. A higher `rate` is quicker: 12 for a change, about 40 to follow a finger.
 */
export function useSprings(ref: RefObject<Element | null>, to: number[], draw: (at: number[]) => void, rate = 12) {
  const now = useRef({ springs: [] as Spring[], frame: 0, last: 0, to, draw, rate });

  useLayoutEffect(() => {
    const state = now.current;
    Object.assign(state, { to, draw, rate });
    const { springs } = state;
    const still = springs.length !== to.length || !ref.current || !duration(ref.current);
    if (still) {
      cancelAnimationFrame(state.frame);
      state.frame = 0;
      state.springs = to.map((at) => ({ at, speed: 0, goal: at }));
      draw(to);
      return;
    }
    if (state.frame) return;
    const step = (time: number) => {
      const dt = Math.min(Math.max(time - state.last, 1), 40) / 1000;
      state.last = time;
      const steps = Math.ceil(dt / 0.004);
      const h = dt / steps;
      let moving = false;
      state.springs.forEach((s, i) => {
        const end = state.to[i]!;
        const r = state.rate;
        for (let n = 0; n < steps; n++) {
          s.goal += (end - s.goal) * (1 - Math.exp(-3 * r * h));
          s.speed += (r * r * (s.goal - s.at) - 2 * r * s.speed) * h;
          s.at += s.speed * h;
        }
        if (Math.abs(end - s.at) > 0.001 || Math.abs(s.speed) > 0.01) moving = true;
        else Object.assign(s, { at: end, goal: end, speed: 0 });
      });
      state.draw(state.springs.map((s) => s.at));
      state.frame = moving ? requestAnimationFrame(step) : 0;
    };
    // A render that moved nothing still draws, because React may have replaced what was drawn on.
    draw(springs.map((s) => s.at));
    if (springs.every((s, i) => s.at === to[i])) return;
    state.last = performance.now();
    state.frame = requestAnimationFrame(step);
  });

  useEffect(() => {
    const state = now.current;
    return () => {
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    };
  }, []);
}
