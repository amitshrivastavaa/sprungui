'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Anchor } from '../../internal/Anchor';
import { cx } from '../../internal/cx';
import { useSprings } from '../../internal/form.useSprings';
import { useValue } from '../../internal/form.useValue';
import './TabBar.css';

export interface TabBarItem {
  id: string;
  label: string;
  icon: ReactNode;
  /** Makes it a link. Without it the bar is a row of buttons. */
  href?: string;
  /** Something new there: a number, or true for a dot. */
  badge?: number | boolean;
}

export interface TabBarProps {
  /** Three to five places. */
  items: TabBarItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Names the navigation. */
  label?: string;
  className?: string;
}

const H = 68;

/** The top edge of the bar, with a dip for the ball at `x`. A quick ball makes a wider, shallower one. */
function edge(wide: number, x: number, rush: number) {
  const reach = 47 + rush * 20;
  const deep = 38 - rush * 9;
  const r = 24;
  return `M${r} 0H${x - reach}C${x - reach * 0.55} 0 ${x - reach * 0.62} ${deep} ${x} ${deep}C${x + reach * 0.62} ${deep} ${x + reach * 0.55} 0 ${x + reach} 0H${wide - r}Q${wide} 0 ${wide} ${r}V${H - r}Q${wide} ${H} ${wide - r} ${H}H${r}Q0 ${H} 0 ${H - r}V${r}Q0 0 ${r} 0Z`;
}

/** The bar at the bottom of a phone. A ball carries the icon you chose, and the bar gives way under it like cloth. */
export function TabBar({ items, value, defaultValue, onValueChange, label = 'Main', className }: TabBarProps) {
  const root = useRef<HTMLElement>(null);
  const [now, setNow] = useValue(value, defaultValue ?? items[0]?.id ?? '', onValueChange);
  const at = Math.max(0, items.findIndex((item) => item.id === now));
  const last = useRef(at);

  useSprings(
    root,
    [at],
    ([x = 0]) => {
      const el = root.current;
      if (!el) return;
      const wide = el.offsetWidth || 340;
      const cell = (wide - 24) / Math.max(1, items.length);
      const rush = Math.min(1, Math.abs(x - last.current) * 7);
      last.current = x;
      const px = 12 + cell * (x + 0.5);
      el.querySelector('path')?.setAttribute('d', edge(wide, px, rush));
      el.querySelector<HTMLElement>('.cr-tabbar__ball')!.style.transform = `translateX(${px.toFixed(2)}px)`;
      el.querySelectorAll<HTMLElement>('.cr-tabbar__icon').forEach((icon, i) => {
        // An icon climbs onto the ball as it comes near.
        const near = Math.max(0, 1 - Math.abs(i - x) * 1.6);
        icon.style.transform = `translateY(${(-29 * near).toFixed(2)}px)`;
        icon.style.setProperty('--cr-tabbar-near', near.toFixed(3));
      });
    },
    13,
  );

  const press = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const all = [...root.current!.querySelectorAll<HTMLElement>('.cr-tabbar__item')];
    all[(all.indexOf(document.activeElement as HTMLElement) + by + all.length) % all.length]?.focus();
  };

  return (
    <nav ref={root} className={cx('cr-tabbar', className)} aria-label={label}>
      <svg aria-hidden="true">
        <path />
      </svg>
      <i className="cr-tabbar__ball" hidden={!items.length} aria-hidden="true" />
      <ul>
        {items.map((item, i) => {
          const on = i === at;
          const Tag = item.href ? Anchor : 'button';
          return (
            <li key={item.id}>
              <Tag className="cr-tabbar__item" {...(item.href ? { href: item.href } : { type: 'button' as const })} aria-current={on ? 'page' : undefined} onClick={() => setNow(item.id)} onKeyDown={press}>
                <span className="cr-tabbar__icon">
                  {item.icon}
                  {item.badge && <em data-dot={item.badge === true || undefined}>{item.badge === true ? <span className="cr-visually-hidden">new</span> : item.badge}</em>}
                </span>
                <span className="cr-tabbar__label">{item.label}</span>
              </Tag>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
