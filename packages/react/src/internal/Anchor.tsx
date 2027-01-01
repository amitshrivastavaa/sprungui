'use client';

import { createContext, forwardRef, useContext, type ComponentPropsWithoutRef, type ElementType, type ReactNode } from 'react';

const Links = createContext<ElementType | null>(null);

export interface LinkProviderProps {
  /**
   * Your router's link. It gets everything an `<a>` gets, `href` included. Next.js's `Link` fits as it is, named in a
   * client file. Define a wrapper outside of any component, so that it stays the same one.
   */
  component: ElementType;
  children: ReactNode;
}

/** Makes every link in the components below it go through your router, so the page doesn't load again. Put it once around the app. */
export function LinkProvider({ component, children }: LinkProviderProps) {
  return <Links.Provider value={component}>{children}</Links.Provider>;
}

/** An address with a scheme or a host of its own, or a place on this page, is the browser's to open. */
const outside = /^([a-z][a-z\d+.-]*:|\/\/|#)/i;

/** The link inside the components: the app's own where `LinkProvider` names one, for pages of the app. */
export const Anchor = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'>>(function Anchor(props, ref) {
  const Link = useContext(Links);
  const { href, target, download } = props;
  const inApp = Link && href && !outside.test(href) && download === undefined && (!target || target === '_self');
  const Tag = inApp ? Link : 'a';
  // The app's link is made outside, and stays the same one.
  // eslint-disable-next-line react-hooks/static-components
  return <Tag {...props} ref={ref} />;
});
