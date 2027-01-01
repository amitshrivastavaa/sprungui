import { cx } from '../../internal/cx';
import type { CSSProperties } from 'react';
import './ProgressBar.css';

export interface ProgressBarProps {
  /** Accessible name, e.g. "Token budget". */
  label: string;
  /** Omit for an indeterminate bar. */
  value?: number;
  max?: number;
  tone?: 'default' | 'warning' | 'danger';
  className?: string;
}

/** Native `<progress>`: role, value and range come for free. */
export function ProgressBar({ label, value, max = 100, tone = 'default', className }: ProgressBarProps) {
  return (
    <progress
      className={cx('cr-progress', className)}
      aria-label={label}
      data-tone={tone}
      max={max}
      style={value === undefined ? undefined : ({ '--cr-progress-at': `${Math.min(Math.max(value / (max || 1), 0), 1) * 100}%` } as CSSProperties)}
      value={value === undefined ? undefined : Math.min(value, max)}
    />
  );
}
