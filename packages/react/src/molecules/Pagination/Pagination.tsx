'use client';

import { useRef, useState, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useGlide } from '../../internal/useGlide';
import { useListMotion } from '../../internal/useListMotion';
import { floods } from '../../internal/touch';
import { ChevronIcon, ChevronLeftIcon } from '../../internal/icons';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import './Pagination.css';

export interface PaginationProps {
  /** 1-based. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Pages shown either side of the current one. Default 1. */
  siblings?: number;
  /** `compact` shows only previous, next and `summary`. */
  variant?: 'numbered' | 'compact';
  /** For compact: "Runs 41–60 of 230". */
  summary?: ReactNode;
  /** Accessible name of the nav, such as "Runs pages". Default "Pagination". */
  label?: string;
  /** Accessible name of the dots, which open to a field for the number of a page. Default "Go to a page". */
  jumpLabel?: string;
  className?: string;
}

/** Page numbers with the current page outlined; gaps fold into an ellipsis. */
export function pageItems(page: number, count: number, siblings: number): (number | 'gap')[] {
  const keep = new Set([1, count]);
  // Near an end it reaches further in, so there are always as many places and "next" stays under the pointer.
  const from = Math.min(Math.max(page - siblings, 3), Math.max(3, count - 2 * siblings - 2));
  for (let p = from; p <= from + 2 * siblings; p++) if (p <= count) keep.add(p);
  if (page < 4 + siblings) for (let p = 1; p < from; p++) if (p <= count) keep.add(p);
  if (page > count - 3 - siblings) for (let p = from; p <= count; p++) keep.add(p);
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev === 2) out.push(prev + 1);
    else if (prev !== undefined && p - prev > 2) out.push('gap');
    out.push(p);
  });
  return out;
}

/** The pages left out. Press the dots, and they take the number of the one you want. */
function Jump({ label, count, onJump, onDone }: { label: string; count: number; onJump: (page: number) => void; onDone: () => void }) {
  const [text, setText] = useState<string>();
  const dots = useRef<HTMLButtonElement>(null);
  const close = () => {
    setText(undefined);
    requestAnimationFrame(() => dots.current?.focus());
  };
  if (text === undefined)
    return (
      <button ref={dots} type="button" className="cr-pagination__gap" aria-label={label} onClick={() => setText('')}>
        <i />
        <i />
        <i />
      </button>
    );
  return (
    <input
      // It opened because it was asked for.
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus
      className="cr-pagination__jump"
      inputMode="numeric"
      enterKeyHint="go"
      aria-label={`${label}, 1 to ${count}`}
      placeholder="#"
      value={text}
      onChange={(e) => setText(e.currentTarget.value.replace(/\D/g, '').slice(0, String(count).length))}
      onBlur={() => setText(undefined)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (!Number(text)) return close();
        onJump(Math.min(Number(text), count));
        setText(undefined);
        onDone();
      }}
    />
  );
}

/** Moves through the pages of a long list. You hold `page`, and change it in `onPageChange`. */
export function Pagination({ page, pageCount, onPageChange, siblings = 1, variant = 'numbered', summary, label = 'Pagination', jumpLabel = 'Go to a page', className }: PaginationProps) {
  const nav = useRef<HTMLElement>(null);
  const [jumps, setJumps] = useState(0);
  const ref = useGlide<HTMLElement>("[aria-current='page']", nav);
  const items = pageItems(page, pageCount, siblings);
  // The numbers run past like a strip, and the mark stays on the one you picked.
  useListMotion(nav, items.join(), { exit: false });
  // On the first or last page the button just pressed is off, and would drop the focus.
  useLayoutEffect(() => {
    const at = document.activeElement;
    if (!at?.matches(':disabled') || !nav.current?.contains(at)) return;
    const next = nav.current.querySelector<HTMLElement>("[aria-current='page']") ?? nav.current.querySelector<HTMLElement>('button:enabled');
    next?.focus();
  }, [page]);
  // The field it was typed into is gone, so the page it led to takes the focus.
  useLayoutEffect(() => {
    if (jumps) nav.current?.querySelector<HTMLElement>("[aria-current='page']")?.focus();
  }, [jumps]);
  const prev = (
    <button type="button" className="cr-pagination__step cr-floods" {...floods} aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
      <ChevronLeftIcon />
    </button>
  );
  const next = (
    <button type="button" className="cr-pagination__step cr-floods" {...floods} aria-label="Next page" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
      <ChevronIcon />
    </button>
  );
  return (
    <nav ref={ref} aria-label={label} className={cx('cr-pagination cr-list', className)} data-variant={variant}>
      {prev}
      {variant === 'compact' ? (
        <span className="cr-pagination__summary">{summary ?? `Page ${page} of ${pageCount}`}</span>
      ) : (
        items.map((p, i) =>
          p === 'gap' ? (
            <Jump key={i === 1 ? 'before' : 'after'} label={jumpLabel} count={pageCount}
              onJump={onPageChange}
              onDone={() => setJumps((n) => n + 1)}
            />
          ) : (
            <button
              key={p}
              type="button"
              className="cr-pagination__page cr-floods"
              {...floods}
              aria-label={`Page ${p}`}
              aria-current={p === page ? 'page' : undefined}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          ),
        )
      )}
      {next}
    </nav>
  );
}
