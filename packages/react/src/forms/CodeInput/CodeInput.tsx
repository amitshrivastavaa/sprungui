'use client';

import { useId, useRef, useState } from 'react';
import { cx } from '../../internal/cx';
import { useValue } from '../../internal/form.useValue';
import './CodeInput.css';

export interface CodeInputProps {
  label: string;
  /** How many characters the code has. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Fires when the last place is filled. */
  onComplete?: (value: string) => void;
  /** What became of the code. `done` closes the boxes into one tick, `failed` shakes them. */
  status?: 'idle' | 'checking' | 'done' | 'failed';
  /** Allow letters too. They become capitals. */
  letters?: boolean;
  /** Said to screen readers in each status. */
  messages?: { checking?: string; done?: string; failed?: string };
  name?: string;
  className?: string;
}

/** A one-time code. It is a single field, so pasting and the phone's own suggestion work, and a right code closes up into a tick. */
export function CodeInput({ label, length = 6, value, defaultValue = '', onValueChange, onComplete, status = 'idle', letters = false, messages, name, className }: CodeInputProps) {
  const [code, setCode] = useValue(value, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const at = Math.min(code.length, length - 1);
  const says = { idle: '', checking: messages?.checking ?? 'Checking the code', done: messages?.done ?? 'The code is right', failed: messages?.failed ?? 'That code is wrong. Try again.' }[status];

  const type = (text: string) => {
    const next = text.toUpperCase().replace(letters ? /[^A-Z\d]/g : /\D/g, '').slice(0, length);
    if (next === code) return;
    setCode(next);
    if (next.length === length) onComplete?.(next);
  };

  return (
    <div className={cx('cr-codeinput', className)} data-status={status} style={{ ['--cr-codeinput-n' as string]: length }}>
      <div className="cr-codeinput__boxes" aria-hidden="true">
        {Array.from({ length }, (_, i) => (
          <span key={i} className="cr-codeinput__box" data-on={(focused && i === at && status !== 'done' && status !== 'checking') || undefined} style={{ ['--cr-i' as string]: i, ['--cr-off' as string]: i - (length - 1) / 2 }}>
            {code[i] ? <b key={code[i]}>{code[i]}</b> : focused && i === at && <i />}
          </span>
        ))}
        <span className="cr-codeinput__seal">
          <svg viewBox="0 0 24 24">
            <path pathLength="1" d="M5.5 12.5l4.3 4.3 8.7-9.3" />
          </svg>
        </span>
      </div>
      <input
        ref={input}
        className="cr-codeinput__input"
        aria-label={label}
        aria-invalid={status === 'failed' || undefined}
        autoComplete="one-time-code"
        inputMode={letters ? 'text' : 'numeric'}
        name={name}
        value={code}
        aria-describedby={status === 'failed' ? id : undefined}
        // Not disabled: that would drop the focus, and a wrong code could not be typed over.
        readOnly={status === 'done' || status === 'checking'}
        onChange={(e) => type(e.currentTarget.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // The caret is always after the last character, so what is typed lands in the marked box.
        onSelect={(e) => e.currentTarget.setSelectionRange(code.length, code.length)}
      />
      <span id={id} className="cr-visually-hidden" role="status">
        {says}
      </span>
    </div>
  );
}
