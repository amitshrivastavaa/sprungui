'use client';

import { useEffect, useLayoutEffect as useReactLayoutEffect } from 'react';

/**
 * React's own, without the warning that React 18 writes into a server's log for each use of it. A
 * server runs no effects at all, so useEffect stands in for it there. It keeps React's name, so that
 * the lint rule for effects still checks what it depends on.
 */
export const useLayoutEffect = typeof document === 'undefined' ? useEffect : useReactLayoutEffect;
