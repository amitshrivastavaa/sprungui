'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import { forwardRef, useCallback, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { IconButton } from '../../atoms/IconButton';
import { cx } from '../../internal/cx';
import { OverlayDim, OverlayRoot } from '../../internal/OverlayRoot';
import { stayOpen, stayPut, useOverlayFrame } from '../../internal/overlay';
import { CrossIcon } from '../../internal/icons';
import { setRef } from '../../internal/setRef';
import { usePullAway } from '../../internal/usePullAway';
import '../Dialog/Dialog.css';
import './Sheet.css';

/** A panel that slides in from an edge, for detail you open and close beside your work. Pull it back by its head to close it. Radix Dialog. */
export const Sheet = OverlayRoot;
/** Opens the sheet. Use `asChild` with a `Button`. */
export const SheetTrigger = RadixDialog.Trigger;
/** Closes the sheet. Use `asChild` with a `Button`. */
export const SheetClose = RadixDialog.Close;

export interface SheetContentProps extends Omit<ComponentPropsWithoutRef<typeof RadixDialog.Content>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  /** Buttons pinned to the bottom. */
  actions?: ReactNode;
  side?: 'right' | 'left' | 'bottom';
  /** Accessible name of the close button. Default "Close". */
  closeLabel?: string;
}

/** What is in the sheet, and the `side` it comes from. Its `title` is required. */
export const SheetContent = forwardRef<HTMLDivElement, SheetContentProps>(function SheetContent(
  { title, description, actions, side = 'right', closeLabel = 'Close', className, children, ...props },
  ref,
) {
  const frame = useOverlayFrame();
  const pullAway = usePullAway(side, (panel) => panel.querySelector<HTMLElement>('[data-close]')?.click());
  const panel = useCallback(
    (el: HTMLDivElement | null) => {
      pullAway(el);
      setRef(ref, el);
    },
    [pullAway, ref],
  );
  return (
    <RadixDialog.Portal container={frame}>
      <OverlayDim className="cr-dialog-overlay" />
      <RadixDialog.Content
        ref={panel}
        onOpenAutoFocus={stayPut(frame)}
        onCloseAutoFocus={stayPut(frame)}
        onInteractOutside={stayOpen(frame)}
        className={cx('cr-sheet cr-glass', className)}
        data-side={side}
        {...(description ? {} : { 'aria-describedby': undefined })}
        {...props}
      >
        <div className="cr-sheet__head" data-pull="">
          <RadixDialog.Title className="cr-sheet__title">{title}</RadixDialog.Title>
          <RadixDialog.Close asChild>
            <IconButton data-close="" label={closeLabel} icon={<CrossIcon />} size="sm" tooltip={false} />
          </RadixDialog.Close>
        </div>
        {description && <RadixDialog.Description className="cr-sheet__description">{description}</RadixDialog.Description>}
        <div className="cr-sheet__body">{children}</div>
        {actions && <div className="cr-sheet__actions">{actions}</div>}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
});
