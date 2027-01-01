'use client';

import { useRef, type KeyboardEvent } from 'react';
import { cx } from '../../internal/cx';
import { useValue } from '../../internal/form.useValue';
import { duration } from '../../internal/motion';
import './AmountPad.css';

export interface AmountPadProps {
  /** What the amount is for, such as "Send to Ada". */
  label: string;
  /** The amount as it is typed, with a dot before the cents: "48.5". */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The sign before the amount. */
  currency?: string;
  /** The largest amount that can be typed. */
  max?: number;
  /** One line under the amount, such as what is in the account. */
  hint?: string;
  className?: string;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

/** An amount typed on large keys. Every digit drops into place and the whole number makes room for it. */
export function AmountPad({ label, value, defaultValue = '', onValueChange, currency = '€', max = 99999, hint, className }: AmountPadProps) {
  const root = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useValue(value, defaultValue, onValueChange);

  const type = (key: string) => {
    let next = key === 'back' ? typed.slice(0, -1) : key === '.' ? (typed.includes('.') ? typed : `${typed || '0'}.`) : typed === '0' ? key : typed + key;
    if (/\.\d{3}/.test(next)) next = typed;
    if (Number(next) > max) next = typed;
    if (next !== typed) return setTyped(next);
    const el = root.current?.querySelector<HTMLElement>('.cr-amountpad__amount');
    const ms = el && typeof el.animate === 'function' ? duration(el) : 0;
    if (ms) el!.animate({ translate: ['0', '8px', '-6px', '3px', '0'] }, { duration: ms, easing: 'ease-out' });
  };
  const press = (e: KeyboardEvent) => {
    const key = e.key === 'Backspace' ? 'back' : e.key === ',' ? '.' : e.key;
    if (!KEYS.includes(key) || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    type(key);
    const button = root.current?.querySelector<HTMLElement>(`[data-key="${key}"]`);
    const ms = button && typeof button.animate === 'function' ? duration(button) : 0;
    if (ms) button!.animate({ transform: ['none', 'scale(0.88)', 'none'] }, { duration: ms * 0.7, easing: 'ease-out' });
  };

  const [whole = '', cents] = typed.split('.');
  // Thousands are set apart, and every sign has its own key, so only the new one moves in.
  const signs: { key: string; sign: string; ghost?: boolean }[] = [];
  const digits = whole || '0';
  [...digits].forEach((d, i) => {
    const left = digits.length - i;
    if (i && left % 3 === 0) signs.push({ key: `gap${left}`, sign: ',' });
    signs.push({ key: `w${i}`, sign: d, ghost: !typed });
  });
  if (cents !== undefined) {
    signs.push({ key: 'dot', sign: '.' });
    [...cents.padEnd(2, '0')].forEach((d, i) => signs.push({ key: `c${i}${i < cents.length}`, sign: d, ghost: i >= cents.length }));
  }
  const size = Math.min(1, 6.4 / (signs.length + 1));

  return (
    // The keys of a keyboard work from any key on the pad.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div ref={root} className={cx('cr-amountpad', className)} role="group" aria-label={label} onKeyDown={press}>
      <span className="cr-amountpad__label">{label}</span>
      <div className="cr-amountpad__amount" aria-hidden="true">
        <div style={{ transform: `scale(${size.toFixed(3)})` }}>
          <b>{currency}</b>
          {signs.map((s) => (
            <span key={s.key} data-ghost={s.ghost || undefined}>
              <i key={s.sign}>{s.sign}</i>
            </span>
          ))}
        </div>
      </div>
      <output className="cr-visually-hidden">{`${currency}${typed || 0}`}</output>
      <span className="cr-amountpad__hint">{hint}</span>
      <div className="cr-amountpad__keys">
        {KEYS.map((key) => (
          <button key={key} type="button" data-key={key} aria-label={key === 'back' ? 'Delete' : key === '.' ? 'Point' : undefined} onClick={() => type(key)}>
            {key === 'back' ? (
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7zM12 9.5l5 5M17 9.5l-5 5" />
              </svg>
            ) : (
              key
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
