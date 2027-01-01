'use client';

import { useId, useRef, useState, type MouseEventHandler, type ReactNode } from 'react';
import { IconButton } from '../../atoms/IconButton/IconButton';
import { Tooltip } from '../../atoms/Tooltip/Tooltip';
import { Anchor } from '../../internal/Anchor';
import { inert } from '../../internal/inert';
import { duration } from '../../internal/motion';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import { cx } from '../../internal/cx';
import { useGlide } from '../../internal/useGlide';
import { ChevronIcon, SidebarIcon } from '../../internal/icons';
import './Sidebar.css';

export interface SidebarItem {
  /** Also the tooltip and accessible name when the sidebar is collapsed. */
  label: string;
  href?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  /** The page the person is on. */
  current?: boolean;
  /** Shown beside the label. Collapsed, it becomes a dot. */
  count?: number;
  /** A word at the end of the row, such as "New" or "Pro". Collapsed, it joins the tooltip. */
  tag?: string;
  /** Decorative. Collapsed, a link with no icon shows the first letter of its label. */
  icon?: ReactNode;
  /**
   * The pages of this place. They stand under it while the person is on it or on one of them, and are out of the way
   * otherwise. Collapsed, they open beside the icon.
   */
  items?: SidebarItem[];
}

export interface SidebarGroup {
  /** A heading above the group. */
  title?: string;
  /** Beside the heading of a group that opens and closes. Decorative. */
  icon?: ReactNode;
  /** Shown beside the heading, such as how many links there are. */
  count?: number;
  /** The heading opens and closes the group. A group with the current page starts open. */
  collapsible?: boolean;
  defaultOpen?: boolean;
  items: SidebarItem[];
}

type Slot = ReactNode | ((state: { collapsed: boolean }) => ReactNode);

export interface SidebarProps {
  groups: SidebarGroup[];
  /** Above the links: a logo or a workspace switcher. A function receives `{ collapsed }`. */
  header?: Slot;
  /** Below the links: the account. A function receives `{ collapsed }`. */
  footer?: Slot;
  /** Shows a button that collapses the sidebar to icons. */
  collapsible?: boolean;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** `flush` has no background of its own, for use inside AppShell. `card` is a tile. */
  variant?: 'flush' | 'card';
  /** `lg` is a few large words, for an app with a handful of places. Its icons show when it is collapsed. */
  size?: 'md' | 'lg';
  /** Accessible name of the nav. Default "Sidebar". */
  label?: string;
  collapseLabel?: string;
  expandLabel?: string;
  className?: string;
}

/** The person is on it, or on one of its pages. */
const isIn = (item: SidebarItem) => !!item.current || !!item.items?.some((page) => page.current);

/** Links down the side of an app, in groups. Collapses to icons; each icon keeps its name as a tooltip and for screen readers. */
export function Sidebar({
  groups,
  header,
  footer,
  collapsible,
  collapsed: controlled,
  defaultCollapsed = false,
  onCollapsedChange,
  variant = 'flush',
  size = 'md',
  label = 'Sidebar',
  collapseLabel = 'Collapse sidebar',
  expandLabel = 'Expand sidebar',
  className,
}: SidebarProps) {
  const [own, setOwn] = useState(defaultCollapsed);
  const collapsed = controlled ?? own;
  const [opened, setOpen] = useState<Record<string, boolean>>({});
  const [used, setUsed] = useState(false);
  const id = useId();
  const body = useGlide<HTMLDivElement>('.cr-sidebar__link[aria-current]:not(.cr-sidebar__page)');
  const slot = (s: Slot) => (typeof s === 'function' ? s({ collapsed }) : s);

  // Pages open and close under a place, and the places after it slide to where they now stand.
  const places = useRef(new Map<HTMLElement, number>());
  const nav = useRef<HTMLElement>(null);
  const here = groups.flatMap((group) => group.items).findIndex(isIn);
  useLayoutEffect(() => {
    const now = new Map([...(nav.current?.querySelectorAll<HTMLElement>('.cr-sidebar__place') ?? [])].map((el) => [el, el.offsetTop]));
    const was = places.current;
    places.current = now;
    const ms = nav.current ? duration(nav.current) * 1.6 : 0;
    if (!ms || collapsed) return;
    now.forEach((top, el) => {
      const by = (was.get(el) ?? top) - top;
      if (by) el.animate?.([{ translate: `0 ${by}px` }, { translate: '0 0' }], { duration: ms, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    });
  }, [here, collapsed]);

  function toggle() {
    setOwn(!collapsed);
    setUsed(true);
    onCollapsedChange?.(!collapsed);
  }

  return (
    <nav ref={nav} aria-label={label} data-size={size} className={cx('cr-sidebar', variant === 'card' && 'cr-surface', className)} data-collapsed={collapsed || undefined} data-used={used || undefined}>
      {header !== undefined && <div className="cr-sidebar__header">{slot(header)}</div>}
      <div className="cr-sidebar__body">
        <div ref={body} className="cr-sidebar__groups cr-list">
        {groups.map((group, g) => {
          const shuts = !!group.collapsible && !!group.title && !collapsed;
          const open = !shuts || (opened[group.title!] ?? (group.defaultOpen || group.items.some(isIn)));
          return (
          <div key={g} className="cr-sidebar__group" data-state={open ? 'open' : 'closed'}>
            {group.title &&
              (shuts ? (
                <button type="button" id={`${id}-${g}`} className="cr-sidebar__title cr-sidebar__opener" aria-expanded={open} aria-controls={`${id}-${g}-list`} onClick={() => setOpen({ ...opened, [group.title!]: !open })}>
                  {group.icon && (
                    <span className="cr-sidebar__icon" aria-hidden="true">
                      {group.icon}
                    </span>
                  )}
                  {group.title}
                  {group.count !== undefined && <span className="cr-sidebar__total">{group.count}</span>}
                  <ChevronIcon />
                </button>
              ) : (
                <p id={`${id}-${g}`} className="cr-sidebar__title">
                  {group.title}
                  {group.count !== undefined && <span className="cr-sidebar__total">{group.count}</span>}
                </p>
              ))}
            <ul id={`${id}-${g}-list`} className="cr-sidebar__list" aria-labelledby={group.title ? `${id}-${g}` : undefined} {...inert(!open)}>
              {group.items.map((item, i) => {
                const link = (
                  <Anchor className="cr-sidebar__link" href={item.href} onClick={item.onClick} aria-current={item.items?.some((page) => page.current) ? 'true' : item.current ? 'page' : undefined}>
                    <span className="cr-sidebar__icon" data-letter={item.icon === undefined || undefined} aria-hidden="true">
                      {item.icon ?? item.label.charAt(0)}
                    </span>
                    <span className="cr-sidebar__label">{item.label}</span>
                    {/* The space keeps the count a separate word in the link's accessible name. */}
                    {item.count !== undefined && ' '}
                    {item.count !== undefined && <span className="cr-sidebar__count">{item.count}</span>}
                    {item.tag && ' '}
                    {item.tag && <span className="cr-sidebar__tag">{item.tag}</span>}
                  </Anchor>
                );
                return (
                  <li key={i} className="cr-sidebar__place">
                    {collapsed && !item.items ? (
                      <Tooltip side="right" content={[item.label, item.count, item.tag].filter((part) => part !== undefined).join(' · ')}>
                        {link}
                      </Tooltip>
                    ) : (
                      link
                    )}
                    {item.items && (collapsed || isIn(item)) && (
                      <div className="cr-sidebar__pages">
                        {collapsed && (
                          <span className="cr-sidebar__pages-title" aria-hidden="true">
                            {item.label}
                          </span>
                        )}
                        <ul aria-label={item.label} className="cr-sidebar__list">
                          {item.items.map((page, n) => (
                            <li key={n}>
                              <Anchor className="cr-sidebar__link cr-sidebar__page" href={page.href} onClick={page.onClick} aria-current={page.current ? 'page' : undefined}>
                                <span className="cr-sidebar__label">{page.label}</span>
                                {page.count !== undefined && ' '}
                                {page.count !== undefined && <span className="cr-sidebar__count">{page.count}</span>}
                                {page.tag && ' '}
                                {page.tag && <span className="cr-sidebar__tag">{page.tag}</span>}
                              </Anchor>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          );
        })}
        </div>
      </div>
      {(footer !== undefined || collapsible) && (
        <div className="cr-sidebar__footer">
          {footer !== undefined && <div className="cr-sidebar__footer-slot">{slot(footer)}</div>}
          {collapsible && (
            <IconButton
              size="sm"
              icon={<SidebarIcon />}
              label={collapsed ? expandLabel : collapseLabel}
              aria-expanded={!collapsed}
              tooltip={false}
              onClick={toggle}
            />
          )}
        </div>
      )}
    </nav>
  );
}
