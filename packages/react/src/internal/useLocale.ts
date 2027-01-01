'use client';

import { useSyncExternalStore } from 'react';

const never = () => () => {};
let own: string | undefined;
const browser = () => (own ??= new Intl.DateTimeFormat().resolvedOptions().locale);

/**
 * The locale asked for, or else the person's. A server can't know theirs, so its text, and the first
 * one in the browser, is in English: two different texts would make React draw everything again.
 */
export function useLocale(asked?: string) {
  const theirs = useSyncExternalStore(never, browser, () => 'en');
  return asked ?? theirs;
}
