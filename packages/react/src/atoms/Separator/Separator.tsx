import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { PluckedLine } from './PluckedLine';
import './Separator.css';

export interface SeparatorProps extends HTMLAttributes<HTMLElement> {
  orientation?: 'horizontal' | 'vertical';
  /** Decorative separators are hidden from screen readers. Default true. A separator with words is always read. */
  decorative?: boolean;
  /** Words in the middle of the line, such as "or". */
  children?: ReactNode;
  /** Makes the line a string that swings when the pointer crosses it. It never takes a click. */
  pluck?: boolean;
}

/** A thin line between two groups. */
export function Separator({ orientation = 'horizontal', decorative = true, pluck, className, children, ...props }: SeparatorProps) {
  const upright = orientation === 'vertical';
  const line = pluck ? <PluckedLine upright={upright} /> : undefined;
  return (
    <div
      className={cx('cr-separator', className)}
      data-orientation={orientation}
      data-pluck={pluck || undefined}
      data-words={children != null || undefined}
      {...(children != null ? {} : decorative ? { 'aria-hidden': true } : { role: 'separator', 'aria-orientation': orientation })}
      {...props}
    >
      {children == null ? (
        line
      ) : (
        <>
          <span className="cr-separator__line" aria-hidden="true">{line}</span>
          <span>{children}</span>
          <span className="cr-separator__line" aria-hidden="true">{pluck && <PluckedLine upright={upright} />}</span>
        </>
      )}
    </div>
  );
}
