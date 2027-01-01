'use client';

import { forwardRef, type InputHTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import '../Checkbox/Checkbox.css';
import './Switch.css';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'> {
  label: ReactNode;
  description?: ReactNode;
}

/** Lets the knob be dragged. The press that follows switches it, unless it was let go on the side it came from. */
function drag(e: PointerEvent<HTMLInputElement>) {
  const input = e.currentTarget;
  if (e.button || input.disabled) return;
  const events = new AbortController();
  const { signal } = events;
  const from = input.checked ? 1 : 0;
  // The switch may be drawn larger or smaller than it is laid out.
  const reach = (18 * input.getBoundingClientRect().width) / (input.offsetWidth || 1);
  let at: number = from;
  let moved = false;
  const move = (now: globalThis.PointerEvent) => {
    const by = now.clientX - e.clientX;
    if (!moved && Math.abs(by) < 4) return;
    moved = true;
    at = Math.min(Math.max(from + by / reach, 0), 1);
    input.dataset.drag = '';
    input.style.setProperty('--cr-drag', at.toFixed(3));
  };
  const end = () => {
    events.abort();
    delete input.dataset.drag;
  };
  input.setPointerCapture?.(e.pointerId);
  input.addEventListener('pointermove', move, { signal });
  input.addEventListener('pointercancel', end, { signal });
  input.addEventListener(
    'pointerup',
    () => {
      end();
      // Not a listener of this press: the click comes right after it.
      if (moved && Math.round(at) === from) {
        const stay = (click: MouseEvent) => click.preventDefault();
        input.addEventListener('click', stay, { once: true });
        setTimeout(() => input.removeEventListener('click', stay));
      }
    },
    { signal },
  );
}

/**
 * An on/off setting that applies immediately. A native checkbox with `role="switch"`, so it submits
 * with forms and Space toggles it. Use `Checkbox` when the choice only applies after a Save.
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { label, description, className, onPointerDown, ...props },
  ref,
) {
  return (
    <label className={cx('cr-check cr-switch', className)}>
      <span className="cr-check__text">
        {label}
        {description && <span className="cr-check__description">{description}</span>}
      </span>
      <input
        ref={ref}
        type="checkbox"
        role="switch"
        className="cr-switch__input"
        onPointerDown={(e) => {
          drag(e);
          onPointerDown?.(e);
        }}
        {...props}
      />
    </label>
  );
});
