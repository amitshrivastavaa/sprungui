'use client';

import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { stayOpen, useOverlayFrame } from '../../internal/overlay';
import { useGlide } from '../../internal/useGlide';
import './Menu.css';

/** Radix DropdownMenu: arrow keys move, typing jumps to an item, Escape closes and returns focus. */
export function Menu(props: ComponentPropsWithoutRef<typeof RadixMenu.Root>) {
  return <RadixMenu.Root {...(useOverlayFrame() && { modal: false })} {...props} />;
}
/** Wraps one button. Use `asChild` with `Button`. */
export const MenuTrigger = RadixMenu.Trigger;
/** Actions that belong together. Start it with a `MenuLabel`. */
export const MenuGroup = RadixMenu.Group;

/** The menu itself. Holds `MenuItem`s. */
export const MenuContent = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof RadixMenu.Content>>(
  function MenuContent({ className, sideOffset = 6, align = 'start', ...props }, ref) {
    const frame = useOverlayFrame();
    return (
      <RadixMenu.Portal container={frame}>
        <RadixMenu.Content
          ref={useGlide('[data-highlighted]', ref, 0.6)}
          className={cx('cr-menu cr-popover', className)}
          sideOffset={sideOffset}
          align={align}
          onInteractOutside={stayOpen(frame)}
          {...props}
        />
      </RadixMenu.Portal>
    );
  },
);

export interface MenuItemProps extends ComponentPropsWithoutRef<typeof RadixMenu.Item> {
  /** `danger` for destructive items such as Stop. Put them last, after a separator. */
  tone?: 'default' | 'danger';
  /** An icon before the words. Give it to every item of a menu, or to none. */
  icon?: ReactNode;
  /** A keyboard shortcut shown at the end, for example `<Kbd>P</Kbd>`. Display only. */
  shortcut?: ReactNode;
  description?: ReactNode;
}

/** One action. Act on it in `onSelect`; the menu closes by itself. */
export const MenuItem = forwardRef<HTMLDivElement, MenuItemProps>(function MenuItem(
  { tone = 'default', icon, shortcut, description, className, children, ...props },
  ref,
) {
  return (
    <RadixMenu.Item ref={ref} className={cx('cr-menu__item', className)} data-tone={tone} {...props}>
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
    </RadixMenu.Item>
  );
});

/** A line between two groups of actions. */
export const MenuSeparator = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof RadixMenu.Separator>>(
  function MenuSeparator({ className, ...props }, ref) {
    return <RadixMenu.Separator ref={ref} className={cx('cr-menu__separator', className)} {...props} />;
  },
);

/** A heading above a group of actions. */
export const MenuLabel = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof RadixMenu.Label>>(
  function MenuLabel({ className, ...props }, ref) {
    return <RadixMenu.Label ref={ref} className={cx('cr-menu__label', className)} {...props} />;
  },
);
