'use client';

import * as RadixContextMenu from '@radix-ui/react-context-menu';
import { forwardRef, useCallback, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useOverlayFrame } from '../../internal/overlay';
import { useGlide } from '../../internal/useGlide';
import '../Menu/Menu.css';

/**
 * Radix ContextMenu: opens on right-click, long-press, or Shift+F10 and the Menu key on a focused
 * trigger. Never put an action only here; it must also be reachable another way.
 */
export function ContextMenu(props: ComponentPropsWithoutRef<typeof RadixContextMenu.Root>) {
  return <RadixContextMenu.Root {...(useOverlayFrame() && { modal: false })} {...props} />;
}
/** Wraps the element that gets the menu. Use `asChild` with a focusable element. */
export const ContextMenuTrigger = RadixContextMenu.Trigger;

/** On a phone there may be room on neither side of the finger. Then it stays on the screen, over it. */
const onScreen = (el: HTMLElement | null) => {
  let left = 12;
  const look = () => {
    if (!el?.isConnected || !left--) return;
    const { width } = el.getBoundingClientRect();
    const at = el.parentElement!.getBoundingClientRect().left;
    const by = Math.max(8, Math.min(at, innerWidth - width - 8)) - at;
    // Until it has its place, it waits far above the page.
    if (el.getBoundingClientRect().bottom < 0) return void requestAnimationFrame(look);
    if (Math.abs(by) > 1 && width < innerWidth) el.style.translate = `${by}px`;
  };
  requestAnimationFrame(look);
};

/** The menu itself, which opens where the pointer is. Holds `ContextMenuItem`s. */
export const ContextMenuContent = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof RadixContextMenu.Content>>(
  function ContextMenuContent({ className, ...props }, ref) {
    const glide = useGlide('[data-highlighted]', ref, 0.6);
    const place = useCallback(
      (el: HTMLDivElement | null) => {
        onScreen(el);
        return glide(el);
      },
      [glide],
    );
    return (
      <RadixContextMenu.Portal container={useOverlayFrame()}>
        <RadixContextMenu.Content ref={place} className={cx('cr-menu cr-popover', className)} {...props} />
      </RadixContextMenu.Portal>
    );
  },
);

export interface ContextMenuItemProps extends ComponentPropsWithoutRef<typeof RadixContextMenu.Item> {
  tone?: 'default' | 'danger';
  /** An icon before the words. Give it to every item of a menu, or to none. */
  icon?: ReactNode;
  shortcut?: ReactNode;
  description?: ReactNode;
}

/** One action. Act on it in `onSelect`; the menu closes by itself. */
export const ContextMenuItem = forwardRef<HTMLDivElement, ContextMenuItemProps>(function ContextMenuItem(
  { tone = 'default', icon, shortcut, description, className, children, ...props },
  ref,
) {
  return (
    <RadixContextMenu.Item ref={ref} className={cx('cr-menu__item', className)} data-tone={tone} {...props}>
      {icon && (
        <span className="cr-menu__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="cr-menu__text">
        {children}
        {description && <span className="cr-menu__description">{description}</span>}
      </span>
      {shortcut && <span className="cr-menu__shortcut">{shortcut}</span>}
    </RadixContextMenu.Item>
  );
});

/** A line between two groups of actions. */
export const ContextMenuSeparator = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof RadixContextMenu.Separator>>(
  function ContextMenuSeparator({ className, ...props }, ref) {
    return <RadixContextMenu.Separator ref={ref} className={cx('cr-menu__separator', className)} {...props} />;
  },
);

/** A heading above a group of actions. */
export const ContextMenuLabel = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof RadixContextMenu.Label>>(
  function ContextMenuLabel({ className, ...props }, ref) {
    return <RadixContextMenu.Label ref={ref} className={cx('cr-menu__label', className)} {...props} />;
  },
);
