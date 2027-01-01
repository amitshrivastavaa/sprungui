'use client';

import { useRef, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import './Description.css';

export interface DescriptionProps {
  items: { term: ReactNode; details: ReactNode }[];
  /** `columns` puts terms beside details; `stacked` puts them above. Default columns. */
  layout?: 'columns' | 'stacked';
  className?: string;
}

/** Text that changes is run over once with a marker, so that a new value isn't missed. */
function Details({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef<string>(undefined);
  useLayoutEffect(() => {
    const el = ref.current;
    const now = el?.textContent ?? '';
    // Two names for one animation, so that it starts over for the next change.
    if (el && was.current !== undefined && was.current !== now) el.dataset.changed = el.dataset.changed === 'once' ? 'again' : 'once';
    was.current = now;
  });
  return (
    <span ref={ref} className="cr-description__value">
      {children}
    </span>
  );
}

/** Terms and their values, such as a run's goal, model and budget, as a real description list. */
export function Description({ items, layout = 'columns', className }: DescriptionProps) {
  return (
    <dl className={cx('cr-description', className)} data-layout={layout}>
      {items.map((item, i) => (
        <div key={i} className="cr-description__row">
          <dt className="cr-description__term">{item.term}</dt>
          <dd className="cr-description__details">
            <Details>{item.details}</Details>
          </dd>
        </div>
      ))}
    </dl>
  );
}
