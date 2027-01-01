'use client';

import { useState, type HTMLAttributes } from 'react';
import { cx } from '../../internal/cx';
import { OverlayContext } from '../../internal/overlay';
import './OverlayFrame.css';

export type OverlayFrameProps = HTMLAttributes<HTMLDivElement>;

/**
 * Keeps every dialog, sheet, menu and tooltip opened inside it within its own box, instead of over the whole page.
 * For previews, documentation, device frames and side panels. The page around it stays usable.
 */
export function OverlayFrame({ className, children, ...props }: OverlayFrameProps) {
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  return (
    <div ref={setFrame} className={cx('cr-overlay-frame', className)} {...props}>
      <OverlayContext.Provider value={frame}>{children}</OverlayContext.Provider>
    </div>
  );
}
