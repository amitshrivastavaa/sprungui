'use client';

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { RollingNumber } from '../../atoms/RollingNumber';
import { cx } from '../../internal/cx';
import { MinusIcon, PlusIcon } from '../../internal/icons';
import { useValue } from '../../internal/form.useValue';
import { duration } from '../../internal/motion';
import './Stepper.css';

export interface StepperProps {
  /** What is counted, such as "Doughnuts". */
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  /** One piece, drawn about 48 px wide. As many as are counted line up above the number. */
  children?: ReactNode;
  className?: string;
}

const SHOWN = 12;

/** A number to step up and down. What you count lines up above it, one piece for every press. */
export function Stepper({ label, value, defaultValue = 1, onValueChange, min = 0, max = 99, children, className }: StepperProps) {
  const root = useRef<HTMLDivElement>(null);
  const [count, setCount] = useValue(value, defaultValue, onValueChange);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ count, setCount });
  useEffect(() => {
    latest.current = { count, setCount };
  });

  const step = (by: number) => {
    const now = latest.current;
    const next = Math.max(min, Math.min(max, now.count + by));
    const pill = root.current?.querySelector<HTMLElement>('.cr-stepper__pill');
    const ms = pill && typeof pill.animate === 'function' ? duration(pill) : 0;
    const side = Math.sign(by);
    if (next === now.count) {
      // At the end it gives a little and comes back.
      if (ms) pill!.animate({ transform: ['none', `translateX(${side * 7}px)`, `translateX(${side * -4}px)`, 'none'] }, { duration: ms, easing: 'ease-out' });
      return false;
    }
    if (ms) pill!.animate({ transform: ['none', `rotate(${side * 2.4}deg)`, 'none'] }, { duration: ms * 1.1, easing: 'ease-out' });
    now.setCount(next);
    return true;
  };
  const stop = () => clearTimeout(timer.current);
  // Held down it goes on, and goes faster.
  const hold = (by: number, wait: number) => {
    stop();
    timer.current = setTimeout(() => step(by) && hold(by, Math.max(45, wait * 0.84)), wait);
  };
  useEffect(() => stop, []);

  const press = (e: KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10, Home: -Infinity, End: Infinity }[e.key];
    if (!by) return;
    e.preventDefault();
    step(by);
  };
  const button = (by: number, name: string, end: boolean) => (
    // The spinbutton in the middle takes the keyboard; these are for a pointer.
    <button
      type="button"
      tabIndex={-1}
      aria-label={name}
      aria-disabled={end || undefined}
      onPointerDown={(e) => {
        if (e.button) return;
        step(by);
        hold(by, 420);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={(e) => !e.detail && step(by)}
    >
      {by < 0 ? <MinusIcon /> : <PlusIcon />}
    </button>
  );

  const pieces = Math.min(count, SHOWN);
  return (
    <div ref={root} className={cx('cr-stepper', className)}>
      {children && (
        <div className="cr-stepper__row" aria-hidden="true">
          {/* Those not taken yet wait behind the last one. Further along the row they would widen the page. */}
          {Array.from({ length: SHOWN }, (_, i) => (
            <span key={i} data-on={i < pieces || undefined} style={{ transform: `translateX(${(Math.min(i, Math.max(0, pieces - 1)) - (Math.max(1, pieces) - 1) / 2) * Math.min(46, 264 / Math.max(1, pieces - 1))}px)` }}>
              <i>{children}</i>
            </span>
          ))}
          {count > SHOWN && <em>+{count - SHOWN}</em>}
        </div>
      )}
      <div className="cr-stepper__pill">
        {button(-1, `One less, ${label}`, count <= min)}
        <div className="cr-stepper__count" role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={count} aria-valuemin={min} aria-valuemax={max} onKeyDown={press}>
          <RollingNumber value={count} />
        </div>
        {button(1, `One more, ${label}`, count >= max)}
      </div>
    </div>
  );
}
