'use client';

import { createElement, forwardRef, type ButtonHTMLAttributes, type ElementType, type PointerEvent, type ReactNode } from 'react';
import { Anchor } from '../../internal/Anchor';
import { cx } from '../../internal/cx';
import { touched } from '../../internal/touch';
import './Button.css';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual weight. Use one `primary` per group of actions. */
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  /**
   * What became of the press. The disc of a `primary` button opens to fill it while the work goes on, then turns into a
   * tick or a cross. A button that is working ignores the pointer; ignore repeated presses in your handler too.
   */
  status?: 'idle' | 'working' | 'done' | 'failed' | undefined;
  /** Makes it a link that looks like a button, for going somewhere rather than doing something. `LinkProvider` sends it through your router. */
  href?: string | undefined;
  /** Words to show in place of the label in each status. The button is as wide as the widest, so it never jumps. */
  labels?: { working?: ReactNode; done?: ReactNode; failed?: ReactNode } | undefined;
}

const statuses = ['working', 'done', 'failed'] as const;

/** A button for one action. Use one `primary` for each group, `status` to show how the press went, and `href` when it goes somewhere. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', type = 'button', status = 'idle', labels, href, className, children, onPointerEnter, onPointerLeave, onPointerDown, ...props },
  ref,
) {
  const label = labels && status !== 'idle' && labels[status] != null ? status : 'idle';
  // It gives way where you press it, and its colour comes in and leaves where the pointer does.
  const at = (then?: (e: PointerEvent<HTMLButtonElement>) => void) => (e: PointerEvent<HTMLButtonElement>) => {
    touched(e.currentTarget, e);
    then?.(e);
  };
  return createElement<Record<string, unknown>>(
    (href === undefined ? 'button' : Anchor) as ElementType,
    {
      ref,
      ...(href === undefined ? { type } : { href }),
      className: cx('cr-button', className),
      'data-variant': variant,
      'data-size': size,
      'data-status': status === 'idle' ? undefined : status,
      'aria-busy': status === 'working' || undefined,
      onPointerEnter: at(onPointerEnter),
      onPointerLeave: at(onPointerLeave),
      onPointerDown: at(onPointerDown),
      ...props,
    },
    <>
      {variant === 'primary' && (
        <>
          <span className="cr-button__fill" aria-hidden="true" />
          <svg className="cr-button__mark" viewBox="0 0 16 16" aria-hidden="true">
            <g className="cr-button__arrow">
              <path className="cr-button__shaft" d="M12.5 8H-5" />
              <path d="M8.5 4l4 4-4 4" />
            </g>
            <circle className="cr-button__ring" cx="8" cy="8" r="5.5" pathLength="1" />
            <path className="cr-button__tick" pathLength="1" d="M3.5 8.5l3 3 6-6.5" />
            <path className="cr-button__cross" pathLength="1" d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
          </svg>
        </>
      )}
      {labels ? (
        <span className="cr-button__labels">
          <span data-shown={label === 'idle' || undefined}>{children}</span>
          {statuses.map((s) => labels[s] != null && <span key={s} data-shown={label === s || undefined}>{labels[s]}</span>)}
        </span>
      ) : (
        children
      )}
    </>,
  );
});
