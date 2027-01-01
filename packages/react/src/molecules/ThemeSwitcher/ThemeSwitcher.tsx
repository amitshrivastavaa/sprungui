'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { cx } from '../../internal/cx';
import { duration, pull } from '../../internal/motion';
import { useGlide } from '../../internal/useGlide';
import { MonitorIcon, MoonIcon, SunIcon } from '../../internal/icons';
import './ThemeSwitcher.css';

export type ThemeChoice = 'light' | 'dark' | 'system';

export interface ThemeSwitcherProps {
  value?: ThemeChoice;
  defaultValue?: ThemeChoice;
  onValueChange?: (value: ThemeChoice) => void;
  /**
   * Sets `data-theme` on `<html>` (removed for "system"), which is how @sprungui/tokens switch theme.
   * Turn off to apply the theme yourself. Default true. Saving the choice is up to the app.
   */
  apply?: boolean;
  /** Accessible name of the group. Default "Theme". */
  label?: string;
  className?: string;
}

const choices = [
  { value: 'light', label: 'Light', Icon: SunIcon },
  { value: 'dark', label: 'Dark', Icon: MoonIcon },
  { value: 'system', label: 'Match system', Icon: MonitorIcon },
] as const;

/** The new theme opens over the old one, as a circle that grows from the switch. */
function reveal(from: HTMLElement, set: () => void) {
  const root = document.documentElement;
  if (typeof document.startViewTransition !== 'function' || document.hidden) return set();
  const { left, top, width, height } = from.getBoundingClientRect();
  // A switch that is not on screen opens it from the top.
  const [x, y] = width ? [left + width / 2, top + height / 2] : [innerWidth / 2, 0];
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.crTheming = '';
  const change = document.startViewTransition(set);
  change.ready
    .then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: duration(root) * 2.2, easing: pull, pseudoElement: '::view-transition-new(root)' }))
    // Another change got in first. The theme is set either way.
    .catch(() => {});
  // The change waits for a frame. Someone who leaves before that still gets the theme they picked.
  window.addEventListener('pagehide', set);
  void change.finished.finally(() => {
    window.removeEventListener('pagehide', set);
    delete root.dataset.crTheming;
  });
}

/** Light, dark or match the system: native radios drawn as an icon segmented control. */
export function ThemeSwitcher({ value, defaultValue = 'system', onValueChange, apply = true, label = 'Theme', className }: ThemeSwitcherProps) {
  const name = useId();
  const box = useRef<HTMLDivElement>(null);
  const shown = useRef<ThemeChoice>(undefined);
  const ref = useGlide<HTMLDivElement>('label:has(:checked)', box);
  const [own, setOwn] = useState<ThemeChoice>(defaultValue);
  const current = value ?? own;

  useEffect(() => {
    if (!apply) return;
    const root = document.documentElement;
    const set = () => {
      if (current === 'system') delete root.dataset.theme;
      else root.dataset.theme = current;
    };
    const was = shown.current;
    const dark = (choice: ThemeChoice) => (choice === 'system' ? !!window.matchMedia?.('(prefers-color-scheme: dark)').matches : choice === 'dark');
    shown.current = current;
    if (was && dark(was) !== dark(current) && box.current && duration(box.current)) reveal(box.current, set);
    else set();
  }, [apply, current]);

  return (
    <div ref={ref} role="radiogroup" aria-label={label} className={cx('cr-theme-switcher cr-track', className)}>
      {choices.map(({ value: v, label: l, Icon }) => (
        <label key={v} className="cr-theme-switcher__option" title={l}>
          <input
            type="radio"
            name={name}
            value={v}
            className="cr-visually-hidden"
            aria-label={l}
            checked={current === v}
            onChange={() => {
              if (value === undefined) setOwn(v);
              onValueChange?.(v);
            }}
          />
          <Icon />
        </label>
      ))}
    </div>
  );
}
