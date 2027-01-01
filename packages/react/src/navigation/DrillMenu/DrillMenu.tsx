'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Anchor } from '../../internal/Anchor';
import { cx } from '../../internal/cx';
import { ChevronIcon } from '../../internal/icons';
import { useSprings } from '../../internal/form.useSprings';
import { useValue } from '../../internal/form.useValue';
import { duration, pull } from '../../internal/motion';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import './DrillMenu.css';

export interface DrillItem {
  id: string;
  label: string;
  icon?: ReactNode;
  /** A word at the end of the row, such as what is chosen inside. */
  hint?: string;
  /** What lies inside. */
  items?: DrillItem[];
  href?: string;
  /** Marked with a tick. */
  checked?: boolean;
}

export interface DrillMenuProps {
  items: DrillItem[];
  /** The title of the first level. */
  label: string;
  /** The ids on the way to the level that is open. Empty is the first level. */
  path?: string[];
  defaultPath?: string[];
  onPathChange?: (path: string[]) => void;
  /** Called for an item with nothing inside. */
  onSelect?: (id: string) => void;
  className?: string;
}

/** Menus inside menus, in one place. The row you press rises to become the title, and the menu grows or shrinks to fit. */
export function DrillMenu({ items, label, path, defaultPath = [], onPathChange, onSelect, className }: DrillMenuProps) {
  const root = useRef<HTMLDivElement>(null);
  const [way, setWay] = useValue(path, defaultPath, onPathChange);
  const refocus = useRef(false);

  // Every level on the way is there, one beside the other. Only the last one is in view.
  const levels: { id: string; title: string; items: DrillItem[] }[] = [{ id: '', title: label, items }];
  for (const step of way) {
    const inside = levels.at(-1)!.items.find((i) => i.id === step);
    if (!inside?.items) break;
    levels.push({ id: step, title: inside.label, items: inside.items });
  }
  const depth = levels.length - 1;
  const here = levels[depth]!;
  const tall = 60 + here.items.length * 44 + 8;

  useSprings(
    root,
    [tall],
    ([h = 0]) => {
      if (root.current) root.current.style.height = `${h.toFixed(1)}px`;
    },
    16,
  );

  const was = useRef(levels);
  useLayoutEffect(() => {
    const el = root.current;
    const old = was.current;
    was.current = levels;
    const from = old.at(-1)!;
    if (!el || (from.id === here.id && old.length === levels.length)) return;
    const down = levels.length > old.length;
    const list = el.querySelector<HTMLElement>('ul')!;
    const title = el.querySelector<HTMLElement>('.cr-drill__title')!;
    const ms = typeof list.animate === 'function' ? duration(el) * 1.25 : 0;
    if (refocus.current) (down ? list.querySelector<HTMLElement>('.cr-drill__row') : list.querySelector<HTMLElement>(`[data-id="${from.id}"]`))?.focus({ preventScroll: true });
    refocus.current = false;
    if (!ms) return;
    const by = down ? 1 : -1;
    // The old level leaves as a picture of itself, since React has replaced it already.
    const ghost = document.createElement('ul');
    ghost.inert = true;
    ghost.className = 'cr-drill__ghost';
    ghost.setAttribute('aria-hidden', 'true');
    for (const item of from.items) {
      const row = document.createElement('li');
      row.textContent = item.label;
      if (item.id === (down ? here.id : '')) row.style.visibility = 'hidden';
      ghost.append(row);
    }
    el.append(ghost);
    const timing = { duration: ms, easing: pull };
    const leave = ghost.animate({ transform: ['none', `translateX(${-by * 60}px)`], opacity: [1, 0, 0, 0, 0] }, timing);
    leave.onfinish = leave.oncancel = () => ghost.remove();
    list.querySelectorAll<HTMLElement>('li').forEach((row, i) => {
      if (!down && row.firstElementChild?.getAttribute('data-id') === from.id) return;
      row.animate({ transform: [`translateX(${by * 70}px)`, 'none'], opacity: [0, 1] }, { ...timing, delay: ms * 0.18 + i * 18, fill: 'backwards' });
    });
    // The pressed row and the title are one thing in two places.
    const at = down ? from.items.findIndex((i) => i.id === here.id) : here.items.findIndex((i) => i.id === from.id);
    const drop = 60 + at * 44 + 22 - 30;
    if (at < 0) return;
    if (down) title.animate({ transform: [`translateY(${drop}px) scale(0.94)`, 'none'] }, timing);
    else {
      title.animate({ opacity: [0, 1] }, timing);
      list.children[at]?.animate({ transform: [`translateY(${-drop}px)`, 'none'] }, timing);
    }
  });

  // The pressed row is replaced, so the focus has to move on whoever pressed it.
  const go = (next: string[]) => {
    refocus.current = true;
    setWay(next);
  };
  const press = (e: KeyboardEvent) => {
    const rows = [...root.current!.querySelectorAll<HTMLElement>('ul:not(.cr-drill__ghost) .cr-drill__row')];
    const i = rows.indexOf(document.activeElement as HTMLElement);
    const item = here.items[i];
    const move = { ArrowDown: i + 1, ArrowUp: i < 0 ? rows.length - 1 : i - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (move !== undefined) rows[(move + rows.length) % rows.length]?.focus();
    else if ((e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') && item?.items) {
      go([...way, item.id]);
    } else if ((e.key === 'ArrowLeft' || e.key === 'Escape' || e.key === 'Backspace') && depth) {
      go(way.slice(0, depth - 1));
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    // The keys work from any of the rows, which are real buttons and links.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div ref={root} className={cx('cr-drill', className)} role="group" aria-label={here.title} onKeyDown={press}>
      <div className="cr-drill__head">
        <button type="button" className="cr-drill__back" data-on={depth > 0 || undefined} disabled={!depth} aria-label={depth ? `Back to ${levels[depth - 1]!.title}` : 'Back'} onClick={() => go(way.slice(0, depth - 1))}>
          <ChevronIcon />
        </button>
        <span key={here.id} className="cr-drill__title" data-in={depth > 0 || undefined}>
          {here.title}
        </span>
      </div>
      <ul key={levels.map((l) => l.id).join('/')}>
        {here.items.map((item) => {
          const inner = (
            <>
              {item.icon && <span className="cr-drill__icon">{item.icon}</span>}
              <span className="cr-drill__label">{item.label}</span>
              {item.hint && <span className="cr-drill__hint">{item.hint}</span>}
              {item.items && <ChevronIcon />}
              {item.checked && (
                <svg viewBox="0 0 16 16" width="1em" height="1em" role="img" aria-label="Chosen">
                  <path d="M3 8.5l3.2 3.2L13 4.8" />
                </svg>
              )}
            </>
          );
          return (
            <li key={item.id}>
              {item.href ? (
                <Anchor className="cr-drill__row" data-id={item.id} href={item.href} onClick={() => onSelect?.(item.id)}>
                  {inner}
                </Anchor>
              ) : (
                <button type="button" className="cr-drill__row" data-id={item.id} aria-haspopup={item.items ? 'true' : undefined} onClick={() => (item.items ? go([...way, item.id]) : onSelect?.(item.id))}>
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
