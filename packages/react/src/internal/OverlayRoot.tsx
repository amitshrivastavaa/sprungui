'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import type { ComponentPropsWithoutRef } from 'react';
import { useOverlayFrame } from './overlay';

/** Radix Dialog, which leaves the page around it usable when it opens inside an OverlayFrame. */
export function OverlayRoot(props: ComponentPropsWithoutRef<typeof RadixDialog.Root>) {
  const frame = useOverlayFrame();
  return <RadixDialog.Root {...(frame && { modal: false })} {...props} />;
}

/** The dimmed layer. Radix draws it only for dialogs that block the page, so a frame gets a plain one. */
export function OverlayDim({ className }: { className: string }) {
  return useOverlayFrame() ? <div className={className} /> : <RadixDialog.Overlay className={className} />;
}
