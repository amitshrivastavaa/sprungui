'use client';

import { forwardRef, useCallback, useRef, type InputHTMLAttributes } from 'react';
import { glidingCaret } from '../../internal/caret';
import { cx } from '../../internal/cx';
import { setRef } from '../../internal/setRef';
import { touched } from '../../internal/touch';
import './Input.css';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md';
}

/** A text field. Pair it with `Field` for a label, hint and error, or give it an `aria-label`. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', type = 'text', className, onPointerDown, ...props },
  forwarded,
) {
  const stop = useRef<() => void>(undefined);
  const ref = useCallback(
    (el: HTMLInputElement | null) => {
      stop.current?.();
      stop.current = el ? glidingCaret(el) : undefined;
      setRef(forwarded, el);
    },
    [forwarded],
  );
  return (
    <input
      ref={ref}
      type={type}
      className={cx('cr-input', className)}
      data-size={size}
      onPointerDown={(e) => {
        touched(e.currentTarget, e);
        onPointerDown?.(e);
      }}
      {...props}
    />
  );
});
