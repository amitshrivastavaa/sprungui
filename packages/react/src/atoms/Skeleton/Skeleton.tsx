'use client';

import { useState, type CSSProperties, type HTMLAttributes } from 'react';
import { cx } from '../../internal/cx';
import { inert } from '../../internal/inert';
import './Skeleton.css';

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  shape?: 'line' | 'block' | 'circle';
  /**
   * With `children`: while true they are drawn as a placeholder of their own size, line by line, so nothing jumps when they
   * arrive. `line` is for text, `block` and `circle` for a picture or a whole part.
   */
  loading?: boolean;
}

/**
 * A placeholder while content loads, on its own or in the shape of its children. Hidden from screen readers: mark the
 * loading region with `aria-busy` and announce the result instead.
 */
export function Skeleton({ width, height, shape = 'line', loading, className, style, children, ...props }: SkeletonProps) {
  // What was there from the start is just there.
  const [waited, setWaited] = useState(!!loading);
  if (loading && !waited) setWaited(true);
  if (children !== undefined)
    return (
      <span className={cx('cr-skeleton-for', className)} data-shape={shape} data-loading={loading || undefined} data-arrived={(waited && !loading) || undefined} aria-hidden={loading || undefined} {...inert(!!loading)} style={{ width, height, ...style }} {...props}>
        <span>{children}</span>
      </span>
    );
  return <span aria-hidden className={cx('cr-skeleton', className)} data-shape={shape} style={{ width, height, ...style }} {...props} />;
}
