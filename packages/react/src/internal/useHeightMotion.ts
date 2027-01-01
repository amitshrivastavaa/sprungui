'use client';

import { useRef, type RefObject } from 'react';
import { duration, pull } from './motion';
import { useLayoutEffect } from './useLayoutEffect';

/** Folds an element from the height it had to the one it has, whenever `state` changes. */
export function useHeightMotion(ref: RefObject<HTMLElement | null>, state: unknown) {
  const was = useRef<unknown>(state);
  const height = useRef(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ms = was.current !== state && typeof el.animate === 'function' ? duration(el) : 0;
    was.current = state;
    const now = el.offsetHeight;
    // Its limits come from the state it is leaving behind, so they give way until it is there.
    if (ms) el.animate([{ height: `${height.current}px`, maxHeight: 'none' }, { height: `${now}px`, maxHeight: 'none' }], { duration: ms * 1.6, easing: pull });
    height.current = now;
  });
}
