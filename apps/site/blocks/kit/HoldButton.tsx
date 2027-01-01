'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './kit.css';

export interface HoldButtonProps {
  /** Runs once, after the button has been held for `holdMs`. */
  onHold: () => void;
  children: ReactNode;
  /** Shown while the button is held. */
  holdingLabel?: ReactNode;
  holdMs?: number;
  tone?: 'ink' | 'danger';
  disabled?: boolean;
}

/** A button that needs a deliberate press: hold it (or hold Space or Enter) until the disc has filled it. */
export function HoldButton({ onHold, children, holdingLabel = 'Keep holding', holdMs = 900, tone = 'ink', disabled }: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => {
    if (disabled) return;
    clearTimeout(timer.current);
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false);
      onHold();
    }, holdMs);
  };
  const cancel = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  const isKey = (key: string) => key === ' ' || key === 'Enter';
  return (
    <button
      type="button"
      className="crb-hold"
      data-tone={tone}
      data-holding={holding || undefined}
      disabled={disabled}
      style={{ '--crb-hold': `${holdMs}ms` } as CSSProperties}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isKey(e.key)) return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => isKey(e.key) && cancel()}
    >
      <span>{holding ? holdingLabel : children}</span>
      <span className="crb-hold__fill" aria-hidden="true">
        <i />
        <span>{holding ? holdingLabel : children}</span>
      </span>
    </button>
  );
}
