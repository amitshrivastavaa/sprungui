'use client';

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEventHandler, type ReactNode } from 'react';
import { Anchor } from '../../internal/Anchor';
import { cx } from '../../internal/cx';
import { useGlide } from '../../internal/useGlide';
import './Navbar.css';

export interface NavbarItem {
  label: ReactNode;
  href?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  /** The page the person is on. */
  current?: boolean;
  /** A count shown after the label, such as items waiting. */
  count?: number;
}

export interface NavbarProps {
  items: NavbarItem[];
  /** Logo and name, usually a link home. */
  brand?: ReactNode;
  /** The end of the bar: search, buttons, the account. Use one primary button at most. */
  actions?: ReactNode;
  /** What else belongs in the menu of a narrow bar, under the links, such as the theme. */
  menu?: ReactNode;
  /** `bar` is a floating bar. `flush` sits on the page with a line under it. */
  variant?: 'bar' | 'flush';
  /** Accessible name of the nav. Default "Main". */
  label?: string;
  /** Accessible name of the button that opens the links on a narrow bar. Default "Menu". */
  menuLabel?: string;
  className?: string;
}

/** The bar across the top of an app or site. When it gets narrow, the links move into a menu. */
export function Navbar({ items, brand, actions, menu, variant = 'bar', label = 'Main', menuLabel = 'Menu', className }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const links = useGlide<HTMLUListElement>("[aria-current='page']");
  // A soft patch follows the pointer from link to link, under the mark of the current page.
  const [over, setOver] = useState<number>();
  const patch = useGlide<HTMLDivElement>('[data-highlighted]', undefined, 0.6);
  const toggle = useRef<HTMLButtonElement>(null);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return;
    setOpen(false);
    toggle.current?.focus();
  }

  return (
    // The key handler closes the open menu from anywhere inside it; the controls themselves are the button and links.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <nav aria-label={label} className={cx('cr-navbar', className)} data-variant={variant} data-open={open || undefined} onKeyDown={onKeyDown}>
      <div className={cx('cr-navbar__inner', variant === 'bar' && 'cr-glass')}>
        {brand && <div className="cr-navbar__brand">{brand}</div>}
        <div ref={patch} id={menuId} className="cr-navbar__menu" onPointerLeave={() => setOver(undefined)}>
          <ul ref={links} className="cr-navbar__links cr-list">
            {items.map((item, i) => (
              <li key={i} style={{ '--cr-i': i } as CSSProperties}>
                <Anchor
                  className="cr-navbar__link"
                  href={item.href}
                  aria-current={item.current ? 'page' : undefined}
                  data-highlighted={(over === i && !item.current) || undefined}
                  onPointerEnter={(e) => setOver(e.pointerType === 'touch' ? undefined : i)}
                  onClick={(e) => {
                    item.onClick?.(e);
                    setOpen(false);
                  }}
                >
                  {item.label}
                  {/* The space keeps the count a separate word in the link's accessible name. */}
                  {item.count !== undefined && ' '}
                  {item.count !== undefined && <span className="cr-navbar__count">{item.count}</span>}
                </Anchor>
              </li>
            ))}
          </ul>
          {menu && (
            <div className="cr-navbar__more" style={{ '--cr-i': items.length } as CSSProperties}>
              {menu}
            </div>
          )}
        </div>
        {actions && <div className="cr-navbar__actions">{actions}</div>}
        <button
          ref={toggle}
          type="button"
          className="cr-navbar__toggle"
          aria-label={menuLabel}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen(!open)}
        >
          <span className="cr-navbar__lines" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
