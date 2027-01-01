import type { ForwardedRef } from 'react';

/** Hands an element on to the ref a parent gave, whichever kind it is. */
export function setRef<T>(ref: ForwardedRef<T> | undefined, el: T | null) {
  if (typeof ref === 'function') ref(el);
  else if (ref) ref.current = el;
}
