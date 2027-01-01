'use client';

import * as RadixPopover from '@radix-ui/react-popover';
import { useId, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import { cx } from '../../internal/cx';
import { useValue } from '../../internal/form.useValue';
import { CrossIcon } from '../../internal/icons';
import { duration, pull } from '../../internal/motion';
import { stayOpen, stayPut, useOverlayFrame } from '../../internal/overlay';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import './Popover.css';

export interface PopoverProps {
  /** The button that opens it. One element that takes a ref and an `onClick`, such as `Button`. */
  trigger: ReactElement;
  /** What is in it. A function gets a `close` to call when the job is done. */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Its heading, which also names it for screen readers. Without one, give an `aria-label`. */
  title?: ReactNode;
  'aria-label'?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Lines up with this element instead of the button, such as the field the button is in. */
  anchor?: RefObject<HTMLElement | null>;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  /** In pixels. Default 300. `auto` is as wide as what is in it. */
  width?: number | 'auto';
  /** Shows a cross next to the title. Default true when there is a title. */
  closable?: boolean;
  closeLabel?: string;
  /** Where the focus goes when it opens. Default is the first thing in it that can take it. */
  onOpenAutoFocus?: (e: Event) => void;
  className?: string;
}

const inBody = ['input:not([type="hidden"])', 'button', 'select', 'textarea', 'a[href]', '[tabindex="0"]'].map((el) => `.cr-popover-panel__body ${el}:not(:disabled)`).join();

/**
 * A small panel that opens out of the button it belongs to, for a job too small for a dialog: share, filter, rename.
 * Escape or a press outside closes it, and the focus goes back to the button.
 */
export function Popover({
  trigger,
  children,
  title,
  open: asked,
  defaultOpen = false,
  onOpenChange,
  anchor,
  side = 'bottom',
  align = 'center',
  width = 300,
  closable = title !== undefined,
  closeLabel = 'Close',
  onOpenAutoFocus,
  className,
  'aria-label': label,
}: PopoverProps) {
  const frame = useOverlayFrame();
  const titleId = useId();
  const [open, setOpen] = useValue(asked, defaultOpen, onOpenChange);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLElement>(null);
  const [inner, setInner] = useState<HTMLDivElement | null>(null);

  // What is in it may change while it is open. It grows and shrinks to the new height by itself.
  useLayoutEffect(() => {
    const view = inner?.parentElement;
    if (!inner || !view || typeof ResizeObserver === 'undefined') return;
    let height = inner.offsetHeight;
    let last = 0;
    let motion: Animation | undefined;
    const watch = new ResizeObserver(() => {
      const next = inner.offsetHeight;
      if (Math.abs(next - height) < 1) return;
      const from = motion?.playState === 'running' ? view.offsetHeight : height;
      const now = performance.now();
      motion?.cancel();
      // Something in it that opens smoothly changes the height with every frame, and needs no help.
      const smooth = now - last < 60;
      const ms = smooth ? 0 : duration(view);
      const limit = view.offsetHeight;
      if (ms) motion = view.animate({ height: [`${from}px`, `${limit}px`] }, { duration: ms * 1.3, easing: pull });
      height = next;
      last = now;
    });
    watch.observe(inner);
    return () => {
      watch.disconnect();
      motion?.cancel();
    };
  }, [inner]);

  // Radix gives the focus back once the panel has faded, and until then Tab would walk through what is on its way out.
  useLayoutEffect(() => {
    const panel = box.current;
    if (!panel) return;
    // Only an open one says which panel is its own.
    if (open) button.current = document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(panel.id)}"]`);
    else if (panel.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
    panel.inert = !open;
  }, [open, inner]);

  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      {anchor && <RadixPopover.Anchor virtualRef={anchor as RefObject<HTMLElement>} />}
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal container={frame}>
        <RadixPopover.Content
          ref={box}
          className={cx('cr-popover-panel', className)}
          style={width === 'auto' ? { width: 'max-content' } : { width }}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={12}
          aria-label={title === undefined ? label : undefined}
          aria-labelledby={title === undefined ? undefined : titleId}
          onInteractOutside={stayOpen(frame)}
          onOpenAutoFocus={(e) => {
            stayPut(frame)(e);
            if (e.defaultPrevented) return;
            onOpenAutoFocus?.(e);
            if (e.defaultPrevented) return;
            // To what it is for, and not to the cross that closes it.
            const first = box.current?.querySelector<HTMLElement>(inBody);
            if (!first) return;
            e.preventDefault();
            first.focus();
          }}
        >
          <span className="cr-popover-panel__plate cr-popover" aria-hidden="true" />
          <div className="cr-popover-panel__view">
            <div ref={setInner} className="cr-popover-panel__inner">
              {(title !== undefined || closable) && (
                <div className="cr-popover-panel__head">
                  <strong id={titleId} className="cr-popover-panel__title">
                    {title}
                  </strong>
                  {closable && (
                    <RadixPopover.Close className="cr-popover-panel__close" aria-label={closeLabel}>
                      <CrossIcon />
                    </RadixPopover.Close>
                  )}
                </div>
              )}
              <div className="cr-popover-panel__body">{typeof children === 'function' ? children(() => setOpen(false)) : children}</div>
            </div>
          </div>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
