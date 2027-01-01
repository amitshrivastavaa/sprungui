'use client';

import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { touched } from '../../internal/touch';
import './Checkbox.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  description?: ReactNode;
  /** Draws a line through the label once it is ticked, for a list of things to do. */
  strike?: boolean;
}

/** A native checkbox with its label. The whole row is the click target. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, strike, className, ...props },
  ref,
) {
  return (
    // The colour floods in from the side you pressed, on the words too.
    <label className={cx('cr-check', className)} data-strike={strike || undefined} onPointerDown={(e) => touched(e.currentTarget.querySelector('input')!, e)}>
      <input ref={ref} type="checkbox" className="cr-check__input" {...props} />
      <span className="cr-check__text">
        {strike ? <span className="cr-check__strike">{label}</span> : label}
        {description && <span className="cr-check__description">{description}</span>}
      </span>
    </label>
  );
});
