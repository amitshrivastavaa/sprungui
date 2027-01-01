'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { CheckIcon, SearchIcon } from '../../internal/icons';
import { useGlide } from '../../internal/useGlide';
import { useLayoutEffect } from '../../internal/useLayoutEffect';

interface Row {
  /** Its place among all options of the select. */
  index: number;
  label: string;
  group: string;
  disabled: boolean;
}

/** Lists longer than this can be searched. */
const LONG = 12;

/** What the select offers now, read from the page: any children that end up as options will do. */
const rowsOf = (select: HTMLSelectElement): Row[] =>
  Array.from(select.options, (o, index) => {
    const group = o.parentElement instanceof HTMLOptGroupElement ? o.parentElement : undefined;
    return { index, label: o.label, group: group?.label ?? '', disabled: o.disabled || !!group?.disabled };
  }).filter((row) => !select.options[row.index]!.hidden);

/** How well a label answers a search: starting with it (the shortest first), then a word in it (Calendar in WallCalendar), then letters anywhere. */
const rank = (label: string, query: string) => {
  const at = label.toLowerCase().indexOf(query);
  if (at <= 0) return at === 0 ? label.length / 1000 : 3;
  return /[^a-z0-9]$/i.test(label.slice(0, at)) || /[a-z0-9][A-Z]/.test(label.slice(at - 1, at + 1)) ? 1 : 2;
};

/** Whether the browser itself draws the menu of a select the way our styles ask. The media query is the one in Select.css. */
export const drawnByBrowser = () => CSS.supports('appearance', 'base-select') && matchMedia('(hover: hover) and (forced-colors: none)').matches;

/** Keeps the menu at its field, on the side with more room, and clear of the keyboard of a phone. */
function openAt(el: HTMLElement, field: HTMLElement) {
  const view = window.visualViewport;
  // In the top layer nothing around the field cuts it off, and it still belongs to the dialog it is in.
  el.showPopover();
  let frame = 0;
  let above: boolean | undefined;
  const place = () => {
    const at = field.getBoundingClientRect();
    const top = view?.offsetTop ?? 0;
    const height = view?.height ?? innerHeight;
    const under = top + height - at.bottom - 14;
    const over = at.top - top - 14;
    // It stays on the side it opened on.
    above ??= under < Math.min(el.scrollHeight, 260) && over > under;
    const width = Math.min(Math.max(at.width, 200), document.documentElement.clientWidth - 16);
    const left = Math.min(Math.max(at.left, 8), document.documentElement.clientWidth - 8 - width);
    Object.assign(el.style, {
      left: `${left}px`,
      width: `${width}px`,
      maxHeight: `${Math.max(Math.min(above ? over : under, 460), 120)}px`,
      top: above ? 'auto' : `${at.bottom + 6}px`,
      bottom: above ? `${document.documentElement.clientHeight - at.top + 6}px` : 'auto',
    });
    el.dataset.side = above ? 'top' : 'bottom';
  };
  const soon = (e: Event) => {
    if (el.contains(e.target as Node | null)) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(place);
  };
  place();
  const events = new AbortController();
  const { signal } = events;
  addEventListener('scroll', soon, { capture: true, passive: true, signal });
  addEventListener('resize', soon, { signal });
  view?.addEventListener('resize', soon, { signal });
  view?.addEventListener('scroll', soon, { signal });
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
  };
}

export interface SelectMenuProps {
  select: HTMLSelectElement;
  label: string;
  searchLabel: string;
  emptyMessage: string;
  onPick: (index: number) => void;
  onClose: () => void;
}

/** The menu of a Select where the browser would show one of its own. */
export function SelectMenu({ select, label, searchLabel, emptyMessage, onPick, onClose }: SelectMenuProps) {
  const id = useId();
  const menu = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLSpanElement>(null);
  const glide = useGlide<HTMLSpanElement>('[data-active]', list, 0.6);
  const [all] = useState(() => rowsOf(select));
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<number>();
  const typed = useRef({ text: '', at: 0 });
  const long = all.length > LONG;

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const sought = query.trim().toLowerCase();
  const found = words.length
    ? all
        .filter((r) => words.every((w) => `${r.label} ${r.group}`.toLowerCase().includes(w)))
        .sort((a, b) => rank(a.label, sought) - rank(b.label, sought) || a.index - b.index)
    : all;
  const groups = found.reduce<{ name: string; rows: Row[] }[]>((sofar, row) => {
    // In a search the best answers come first, and a group still shows only once.
    const same = words.length ? sofar.find((g) => g.name === row.group) : sofar.at(-1);
    if (same?.name === row.group) same.rows.push(row);
    else sofar.push({ name: row.group, rows: [row] });
    return sofar;
  }, []);
  const rows = groups.flatMap((g) => g.rows);
  const first = rows.find((r) => !r.disabled)?.index;
  // What you moved to, else what is chosen, else the first.
  const active = [chosen, words.length ? undefined : select.selectedIndex, first].find((i) => i !== undefined && rows.some((r) => r.index === i));
  const optionId = (index: number) => `${id}-${index}`;

  useLayoutEffect(() => openAt(menu.current!, select), [select]);

  const show = (index: number | undefined, middle = false) => {
    const box = list.current;
    const row = index === undefined ? null : document.getElementById(optionId(index));
    if (!box || !row) return;
    const a = box.getBoundingClientRect();
    const b = row.getBoundingClientRect();
    if (middle) {
      box.scrollTop += b.top + b.height / 2 - a.top - a.height / 2;
      // No row is left cut in two under the name of its group.
      const line = a.top + (box.querySelector('.cr-select__heading')?.getBoundingClientRect().height ?? 0);
      const cut = [...box.querySelectorAll('.cr-select__option')].map((o) => o.getBoundingClientRect()).find((o) => o.top < line && o.bottom > line);
      if (cut && box.scrollTop > 0) box.scrollTop -= line - cut.top;
    } else if (b.top < a.top + 34) box.scrollTop -= a.top + 34 - b.top;
    else if (b.bottom > a.bottom - 6) box.scrollTop += b.bottom - a.bottom + 6;
  };

  // It opens where the choice is. The list takes the focus and not the search, so a phone keeps its keyboard down.
  useLayoutEffect(() => {
    show(active, true);
    list.current?.focus({ preventScroll: true });
    // Only as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const events = new AbortController();
    const { signal } = events;
    const outside = (e: Event) => {
      // A press on the field or its label closes it by itself.
      if (![select.parentElement!, ...select.labels].some((el) => el.contains(e.target as Node))) onClose();
    };
    // Before a dialog around it hears of it, or both would close.
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onClose();
    };
    addEventListener('pointerdown', outside, { capture: true, signal });
    addEventListener('keydown', escape, { capture: true, signal });
    return () => events.abort();
  }, [select, onClose]);

  const go = (index: number | undefined) => {
    setChosen(index);
    show(index);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const usable = rows.filter((r) => !r.disabled);
    const at = usable.findIndex((r) => r.index === active);
    const searching = e.target instanceof HTMLInputElement;
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
    if (step) go(usable[Math.min(Math.max(at + step, 0), usable.length - 1)]?.index);
    else if (e.key === 'Home' && !searching) go(usable[0]?.index);
    else if (e.key === 'End' && !searching) go(usable.at(-1)?.index);
    else if (e.key === 'Enter' || (e.key === ' ' && !searching)) {
      if (active !== undefined && !select.options[active]!.disabled) onPick(active);
    } else if (e.key === 'Tab') {
      // The search is a tap or a letter away. Tab leaves, as it does from a native menu.
      onClose();
      return;
    } else if (!searching && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (long) {
        menu.current!.querySelector('input')!.focus();
        return;
      }
      const now = e.timeStamp;
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + e.key.toLowerCase(), at: now };
      // The same letter again goes on to the next that starts with it.
      const text = /^(.)\1+$/.test(typed.current.text) ? e.key.toLowerCase() : typed.current.text;
      const from = text.length > 1 ? at : at + 1;
      const hit = [...usable.slice(from), ...usable.slice(0, from)].find((r) => r.label.toLowerCase().startsWith(text));
      if (hit) go(hit.index);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const option = (row: Row) => (
    // Options are reached from the keyboard through the list or the search (aria-activedescendant).
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
    <span
      key={row.index}
      id={optionId(row.index)}
      role="option"
      aria-selected={row.index === select.selectedIndex}
      aria-disabled={row.disabled || undefined}
      className="cr-select__option"
      data-active={row.index === active || undefined}
      onPointerMove={(e) => e.pointerType === 'mouse' && !row.disabled && setChosen(row.index)}
      onClick={() => !row.disabled && onPick(row.index)}
    >
      <span>{row.label}</span>
      {row.index === select.selectedIndex && <CheckIcon />}
    </span>
  );

  return (
    // The keys of what is inside pass through here. In a label, a press in here must not reach the select.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <span
      ref={(el) => {
        // React 18 does not know the attribute.
        el?.setAttribute('popover', 'manual');
        menu.current = el;
      }}
      className="cr-select__menu cr-popover"
      onKeyDown={onKeyDown}
      onClick={(e) => {
        e.stopPropagation();
        if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
      }}
    >
      {long && (
        <span className="cr-select__search">
          <SearchIcon />
          <input
            role="combobox"
            aria-expanded="true"
            aria-controls={id}
            aria-autocomplete="list"
            aria-activedescendant={active === undefined ? undefined : optionId(active)}
            aria-label={searchLabel}
            placeholder={searchLabel}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            // It is not a field of the form around it.
            onChange={(e) => {
              e.stopPropagation();
              setQuery(e.currentTarget.value);
              setChosen(undefined);
              if (list.current) list.current.scrollTop = 0;
            }}
          />
        </span>
      )}
      <span ref={glide} id={id} role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={active === undefined ? undefined : optionId(active)} className="cr-select__list">
        {groups.map(({ name, rows: some }, i) =>
          name ? (
            <span key={`${i}${name}`} role="group" aria-label={name} className="cr-select__group">
              <span className="cr-select__heading" aria-hidden="true">
                {name}
              </span>
              {some.map(option)}
            </span>
          ) : (
            some.map(option)
          ),
        )}
      </span>
      {rows.length === 0 && (
        <span role="status" className="cr-select__empty">
          {emptyMessage}
        </span>
      )}
    </span>
  );
}
