'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import { forwardRef, useCallback, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { OverlayDim, OverlayRoot } from '../../internal/OverlayRoot';
import { stayOpen, stayPut, useOverlayFrame } from '../../internal/overlay';
import { setRef } from '../../internal/setRef';
import './Dialog.css';

/** Radix Dialog: traps focus, closes on Escape, returns focus to the trigger. */
export const Dialog = OverlayRoot;
/** Opens the dialog. Use `asChild` with a `Button`. */
export const DialogTrigger = RadixDialog.Trigger;
/** Closes the dialog. Use `asChild` with a `Button`. */
export const DialogClose = RadixDialog.Close;

export interface DialogContentProps extends Omit<ComponentPropsWithoutRef<typeof RadixDialog.Content>, 'title'> {
  title: ReactNode;
  /** One or two sentences: what happens, and what does not. */
  description?: ReactNode;
  /** Buttons, right-aligned. Put the safe choice first and the action that answers the title last. */
  actions?: ReactNode;
}

/** What is in the dialog. Its `title` is required, and is what a screen reader says when it opens. */
export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  { title, description, actions, className, children, ...props },
  ref,
) {
  const frame = useOverlayFrame();
  // It opens out of the control that asked for it, which still has the focus at this point.
  const place = useCallback(
    (el: HTMLDivElement | null) => {
      const from = document.activeElement;
      if (el && from && from !== document.body && !el.contains(from)) {
        const { left, top, width, height } = from.getBoundingClientRect();
        const box = frame?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth, height: innerHeight };
        el.style.setProperty('--cr-from-x', `${Math.round(left + width / 2 - box.left - box.width / 2)}px`);
        el.style.setProperty('--cr-from-y', `${Math.round(top + height / 2 - box.top - box.height / 2)}px`);
      }
      setRef(ref, el);
    },
    [ref, frame],
  );
  return (
    <RadixDialog.Portal container={frame}>
      <OverlayDim className="cr-dialog-overlay" />
      <RadixDialog.Content
        ref={place}
        onOpenAutoFocus={stayPut(frame)}
        onCloseAutoFocus={stayPut(frame)}
        onInteractOutside={stayOpen(frame)}
        className={cx('cr-dialog cr-glass', className)}
        {...(description ? {} : { 'aria-describedby': undefined })}
        {...props}
      >
        <RadixDialog.Title className="cr-dialog__title">{title}</RadixDialog.Title>
        {description && <RadixDialog.Description className="cr-dialog__description">{description}</RadixDialog.Description>}
        {children}
        {actions && <div className="cr-dialog__actions">{actions}</div>}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
});
