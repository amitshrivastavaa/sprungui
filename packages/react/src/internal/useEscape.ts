'use client';

import { useEffect, type RefObject } from 'react';

/**
 * Escape for something small inside `box`, before a dialog or popover around it hears of it. Those listen on the
 * document ahead of everything on the page, so stopping the event on the way up comes too late.
 */
export function useEscape(box: RefObject<HTMLElement | null>, active: boolean, leave: () => void) {
  useEffect(() => {
    if (!active) return;
    const press = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing || !box.current?.contains(e.target as Node)) return;
      e.preventDefault();
      e.stopPropagation();
      leave();
    };
    window.addEventListener('keydown', press, true);
    return () => window.removeEventListener('keydown', press, true);
  });
}
