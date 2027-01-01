'use client';

import { useEffect, useRef, type HTMLAttributes } from 'react';
import { cx } from '../../internal/cx';
import { followKeys } from './keys';
import './Kbd.css';

/** A key. It goes down when you press the real one, so give it the name of one key, such as Shift, ⌘ or K. */
export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? followKeys(ref.current) : undefined), []);
  return <kbd ref={ref} className={cx('cr-kbd', className)} {...props} />;
}
