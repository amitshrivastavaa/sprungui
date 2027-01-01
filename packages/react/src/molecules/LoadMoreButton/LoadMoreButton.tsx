'use client';

import { forwardRef, type CSSProperties } from 'react';
import { Button, type ButtonProps } from '../../atoms/Button';
import { Spinner } from '../../atoms/Spinner';
import { cx } from '../../internal/cx';
import './LoadMoreButton.css';

export interface LoadMoreButtonProps extends ButtonProps {
  loading?: boolean;
  /** Shown while loading. Default "Loading". */
  loadingLabel?: string;
  /** How many are in the list by now. With `total` the button fills up as the list does. */
  shown?: number;
  total?: number;
  /** Says how far the list is. Default "24 of 120". */
  formatCount?: (shown: number, total: number) => string;
}

/**
 * A full-width button under a list. While loading it stays focused and says so, so keyboard users
 * keep their place; move focus to the first new item yourself if that suits the list better.
 */
export const LoadMoreButton = forwardRef<HTMLButtonElement, LoadMoreButtonProps>(function LoadMoreButton(
  { loading, loadingLabel = 'Loading', shown, total, formatCount = (a, b) => `${a} of ${b}`, children = 'Load more', className, onClick, ...props },
  ref,
) {
  const counted = shown !== undefined && !!total;
  return (
    <Button
      ref={ref}
      className={cx('cr-load-more', className)}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={(e) => !loading && onClick?.(e)}
      {...props}
    >
      {counted && <span className="cr-load-more__part" style={{ '--cr-part': Math.min(shown / total, 1) } as CSSProperties} aria-hidden="true" />}
      {loading ? (
        <>
          <Spinner size="sm" />
          {loadingLabel}
        </>
      ) : (
        children
      )}
      {counted && <span className="cr-load-more__count">{formatCount(shown, total)}</span>}
    </Button>
  );
});
