import type { CSSProperties } from 'react';
import { cx } from '../../internal/cx';
import { VisuallyHidden } from '../../internal/VisuallyHidden';
import './RollingNumber.css';

export interface RollingNumberProps {
  value: number;
  /** How to write the number, as in `Intl.NumberFormat`: `{ style: 'currency', currency: 'USD' }`. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** Written after the number, such as " tokens". */
  suffix?: string;
  className?: string;
}

/** A number whose digits roll to their new value, each on its own wheel. Read out as one ordinary number. */
export function RollingNumber({ value, format, locale = 'en', suffix = '', className }: RollingNumberProps) {
  const text = new Intl.NumberFormat(locale, format).format(value) + suffix;
  const marks = [...text];
  return (
    <span className={cx('cr-roll', className)}>
      <VisuallyHidden>{text}</VisuallyHidden>
      <span className="cr-roll__marks" aria-hidden="true">
        {marks.map((mark, i) => {
          // Counted from the end, so the ones stay the ones when the number gains a digit.
          const place = marks.length - i;
          return /\d/.test(mark) ? (
            <span key={place} className="cr-roll__window">
              <span className="cr-roll__wheel" style={{ '--cr-roll-to': mark, '--cr-roll-place': Math.min(place, 8) } as CSSProperties}>
                {'0123456789'.split('').map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`${place}${mark}`} className="cr-roll__mark">
              {mark}
            </span>
          );
        })}
      </span>
    </span>
  );
}
