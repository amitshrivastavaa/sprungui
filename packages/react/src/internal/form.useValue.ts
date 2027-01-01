'use client';

import { useState } from 'react';

/** A value the parent may hold: `value` wins when it is given, otherwise the component keeps its own. */
export function useValue<T>(value: T | undefined, initial: T, onChange?: (value: T) => void) {
  const [own, setOwn] = useState(initial);
  const set = (next: T) => {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  };
  return [value === undefined ? own : value, set] as const;
}
