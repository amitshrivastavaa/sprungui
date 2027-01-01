'use client';

import { forwardRef, useCallback, useEffect, useRef, useState, useSyncExternalStore, type SelectHTMLAttributes } from 'react';
import { cx } from '../../internal/cx';
import { ChevronDownIcon } from '../../internal/icons';
import { duration, pull } from '../../internal/motion';
import { setRef } from '../../internal/setRef';
import { touched } from '../../internal/touch';
import { drawnByBrowser, SelectMenu } from './SelectMenu';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import '../Input/Input.css';
import './Select.css';

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  size?: 'sm' | 'md';
  /** Names the search field that a list of more than 12 options gets. Default "Search". */
  searchLabel?: string;
  /** Shown when nothing matches the search. Default "No matches". */
  emptyMessage?: string;
}

const never = () => () => {};
/** Older browsers have no top layer to draw a menu in, and keep their own. */
const canDraw = () => 'showPopover' in HTMLElement.prototype && !matchMedia('(forced-colors: active)').matches && !drawnByBrowser();

/** Rolls the old answer out of the field and the new one in: down the list upwards, up the list downwards. */
function roll(select: HTMLSelectElement, old: string, by: number) {
  const box = select.parentElement!;
  const ms = duration(select) * 1.1;
  box.querySelector('.cr-select__roll')?.remove();
  delete box.dataset.rolling;
  if (!ms || typeof box.animate !== 'function') return;
  const window_ = document.createElement('span');
  window_.className = 'cr-select__roll';
  window_.setAttribute('aria-hidden', 'true');
  const [from, to] = [old, select.selectedOptions[0]?.label ?? ''].map((text) => {
    const line = window_.appendChild(document.createElement('span'));
    line.textContent = text;
    return line;
  }) as [HTMLElement, HTMLElement];
  box.append(window_);
  box.dataset.rolling = '';
  const far = `${by * 100}%`;
  const timing = { duration: ms, easing: pull, fill: 'both' as const };
  from.animate({ transform: ['none', `translateY(${-by * 100}%)`], opacity: [1, 0] }, timing);
  const last = to.animate({ transform: [`translateY(${far})`, 'none'], opacity: [0, 1] }, timing);
  last.onfinish = () => {
    if (!window_.isConnected) return;
    window_.remove();
    delete box.dataset.rolling;
  };
}

/**
 * A native select underneath, for forms, labels and the keyboard, with the same menu everywhere: drawn by the browser where
 * it allows that, and by us on phones and in the others. A long list can be searched there.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { size = 'md', searchLabel = 'Search', emptyMessage = 'No matches', className, children, onChange, onPointerDown, ...props },
  forwarded,
) {
  const own = useRef<HTMLSelectElement | null>(null);
  const shown = useRef<{ index: number; label: string }>(undefined);
  /** Rolls to what is chosen now, if that is something else than what was shown. */
  const follow = () => {
    const select = own.current;
    if (!select) return;
    const old = shown.current;
    const now = { index: select.selectedIndex, label: select.selectedOptions[0]?.label ?? '' };
    shown.current = now;
    if (old && !select.multiple && old.label !== now.label) roll(select, old.label, now.index < old.index ? -1 : 1);
  };
  // A value can change without a press.
  useLayoutEffect(follow);
  const ref = useCallback(
    (el: HTMLSelectElement | null) => {
      own.current = el;
      setRef(forwarded, el);
    },
    [forwarded],
  );
  // A list box that is always open needs no menu.
  const ours = useSyncExternalStore(never, canDraw, () => false) && !props.multiple && !(props.disabled ?? false);
  const [menu, setMenu] = useState<{ select: HTMLSelectElement; label: string }>();
  const close = useCallback(() => {
    setMenu(undefined);
    own.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const select = own.current;
    const box = select?.parentElement;
    if (!ours || !select || !box) return;
    const events = new AbortController();
    const { signal } = events;
    const toggle = (e: Event) => {
      // Also off by a fieldset around it.
      if (select.matches(':disabled')) return;
      e.preventDefault();
      const by = select.getAttribute('aria-labelledby')?.split(/\s+/).map((id) => document.getElementById(id));
      const name = Array.from(by ?? select.labels, (label) => {
        if (!label) return '';
        // A label around the field holds the options, too.
        const copy = label.cloneNode(true) as HTMLElement;
        copy.querySelectorAll('.cr-select').forEach((el) => el.remove());
        return copy.textContent?.trim();
      }).join(' ');
      setMenu((was) => (was ? undefined : { select, label: select.getAttribute('aria-label') ?? name }));
    };
    // Its styles let a press through the select to the box around it, so the browser's own menu stays shut.
    const inMenu = (e: Event) => (e.target as Element).closest('.cr-select__menu');
    box.addEventListener('pointerdown', (e) => !inMenu(e) && touched(select, e), { signal });
    box.addEventListener('click', (e) => !inMenu(e) && toggle(e), { signal });
    // A press on its label would open the browser's menu on a phone.
    for (const label of select.labels) label.addEventListener('click', (e) => !box.contains(e.target as Node) && toggle(e), { signal });
    select.addEventListener(
      'keydown',
      (e) => {
        if (e.key === ' ' || e.key === 'Enter' || (e.altKey && /^Arrow(Up|Down)$/.test(e.key))) toggle(e);
      },
      { signal },
    );
    return () => events.abort();
  }, [ours]);
  const pick = (index: number) => {
    const select = own.current!;
    close();
    if (index === select.selectedIndex) return;
    select.selectedIndex = index;
    // What a choice in the browser's menu would send.
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };
  return (
    <span className={cx('cr-select', className)} data-size={size} data-ours={ours || undefined} data-open={menu ? '' : undefined}>
      <select
        ref={ref}
        className="cr-input"
        data-size={size}
        onPointerDown={(e) => {
          touched(e.currentTarget, e);
          onPointerDown?.(e);
        }}
        onChange={(e) => {
          follow();
          onChange?.(e);
        }}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon />
      {ours && menu && (
        <SelectMenu
          {...menu}
          searchLabel={searchLabel}
          emptyMessage={emptyMessage}
          onPick={pick}
          onClose={close}
        />
      )}
    </span>
  );
});
