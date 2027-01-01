'use client';

import { createContext, useContext } from 'react';

/** The box that dialogs, menus and tooltips open inside of, when there is one. See OverlayFrame. */
export const OverlayContext = createContext<HTMLElement | null>(null);

/** Where to draw what floats: `undefined` means the end of the page, as usual. */
export const useOverlayFrame = () => useContext(OverlayContext) ?? undefined;

/** Inside a frame an overlay that opens by itself or closes by itself must not pull the focus out of the page around it. */
export const stayPut = (frame: HTMLElement | undefined) => (e: Event) => {
  if (frame && !frame.contains(document.activeElement)) e.preventDefault();
};

/** Inside a frame, what happens on the page around it doesn't close an overlay. */
export const stayOpen = (frame: HTMLElement | undefined) => (e: CustomEvent<{ originalEvent: Event }>) => {
  if (frame && !frame.contains(e.detail.originalEvent.target as Node | null)) e.preventDefault();
};
