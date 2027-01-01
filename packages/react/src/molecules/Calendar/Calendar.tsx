'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useLocale } from '../../internal/useLocale';
import { duration, pull } from '../../internal/motion';
import { useEscape } from '../../internal/useEscape';
import { useGlide } from '../../internal/useGlide';
import { ChevronIcon, ChevronLeftIcon } from '../../internal/icons';
import { addDays, addMonths, compare, day, monthGrid, sameDay, toDay } from './dates';
import { useNow } from '../../internal/useNow';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import './Calendar.css';

export interface DateRange {
  start: Date;
  end: Date;
}

interface Base {
  /** Which month shows first. Defaults to the selection, or today. */
  defaultMonth?: Date;
  /** 0 Sunday, 1 Monday. Default 1. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** BCP 47 locale for month and weekday names. Defaults to the browser's. */
  locale?: string;
  min?: Date;
  max?: Date;
  isDateDisabled?: (date: Date) => boolean;
  /** Override "today", for tests and screenshots. */
  today?: Date;
  /** Two stand side by side, for ranges that run into the next month. Default 1. */
  months?: 1 | 2;
  className?: string;
  'aria-label'?: string;
}

export type CalendarProps = Base &
  (
    | { mode?: 'single'; value?: Date | null; defaultValue?: Date | null; onValueChange?: (date: Date) => void }
    | { mode: 'range'; value?: DateRange | null; defaultValue?: DateRange | null; onValueChange?: (range: DateRange) => void; /** The days as they would be now, while the second one is being chosen. `null` when that is over. */ onDraftChange?: (range: DateRange | null) => void }
  );

const pace = (ms: number) => ({ duration: ms * 1.6, easing: pull });

/** From one month to the next, which is wider than a month where two stand side by side. */
const pitch = (table: HTMLTableElement) => {
  const [a, b] = table.closest('.cr-calendar')!.querySelectorAll<HTMLElement>('.cr-calendar__month');
  return b ? b.offsetLeft - a!.offsetLeft : table.offsetWidth * 1.04;
};

/** A month's table, with the disc that travels in it. */
function Grid({ children, ...rest }: { children: ReactNode; 'aria-label': string; onKeyDown: (e: KeyboardEvent) => void }) {
  const table = useGlide<HTMLTableElement>('[data-selected]');
  return (
    <table ref={table} role="grid" className="cr-calendar__grid" {...rest}>
      {children}
    </table>
  );
}

/** The band of a range was there before, and only moves. */
const settle = (table: HTMLElement) => {
  for (const day of table.querySelectorAll('[data-between]')) for (const fill of day.getAnimations()) fill.finish();
};

/** Pushes the month out to one side, as a copy: React replaces the real one at once. */
function leave(table: HTMLTableElement | null, way: 1 | -1) {
  const ms = table && typeof table.animate === 'function' ? duration(table) : 0;
  if (!table || !ms) return;
  for (const old of table.closest('.cr-calendar')!.querySelectorAll('span.cr-calendar__leaving')) old.remove();
  table.parentElement?.querySelector('.cr-calendar__leaving')?.remove();
  const copy = table.cloneNode(true) as HTMLTableElement;
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  copy.classList.add('cr-calendar__leaving');
  Object.assign(copy.style, { top: `${table.offsetTop}px`, left: `${table.offsetLeft}px`, width: `${table.offsetWidth}px` });
  copy.tHead?.style.setProperty('visibility', 'hidden');
  table.after(copy);
  settle(copy);
  const out = copy.animate({ translate: ['0px', `${-way * pitch(table)}px`] }, pace(ms));
  out.onfinish = out.oncancel = () => copy.remove();
  // Its name goes with it.
  const name = table.parentElement?.querySelector<HTMLElement>('.cr-calendar__title > span');
  if (!name) return;
  const gone = name.cloneNode(true) as HTMLElement;
  gone.setAttribute('aria-hidden', 'true');
  gone.classList.add('cr-calendar__title', 'cr-calendar__leaving');
  Object.assign(gone.style, { top: `${name.offsetTop}px`, left: `${name.offsetLeft}px` });
  table.closest('.cr-calendar')!.append(gone);
  const slide = gone.animate({ translate: ['0px', `${-way * pitch(table)}px`] }, pace(ms));
  slide.onfinish = slide.oncancel = () => gone.remove();
}

const tablesIn = (root: HTMLElement | null) => root?.querySelectorAll<HTMLTableElement>('.cr-calendar__grid:not(.cr-calendar__leaving)') ?? [];

/** Brings the new month in right behind it, with its disc and its name. */
function arrive(table: HTMLTableElement | null, way: 1 | -1) {
  const ms = table && typeof table.animate === 'function' ? duration(table) : 0;
  if (!table || !ms) return;
  const from = `${way * pitch(table)}px`;
  for (const part of table.querySelectorAll(':scope > tbody, :scope > .cr-glide')) part.animate({ translate: [from, '0px'] }, pace(ms));
  settle(table);
  const title = table.parentElement?.querySelector('.cr-calendar__title > span');
  title?.animate({ translate: [from, '0px'] }, pace(ms));
}

const between = (a: Date, b: Date): DateRange => (compare(b, a) < 0 ? { start: b, end: a } : { start: a, end: b });
/** Months from one date to another. */
const apart = (a: Date, b: Date) => (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();

/**
 * A month grid. Arrow keys move by day and week, Home and End to the week's ends, Page Up and Down
 * by month (with Shift, by year), Enter or Space picks. A range takes two picks, start and then end, or is drawn with the mouse.
 */
export function Calendar(props: CalendarProps) {
  const { weekStartsOn = 1, months = 1, locale: asked, min, max, isDateDisabled, className } = props;
  const locale = useLocale(asked);
  // Today is read after mount: a clock read while rendering differs between server and browser.
  const now = useNow(60_000, false);
  const today = props.today ? toDay(props.today) : now === undefined ? undefined : toDay(new Date(now));
  const range = props.mode === 'range';

  const [ownSingle, setOwnSingle] = useState<Date | null>(range ? null : ((props.defaultValue as Date | null) ?? null));
  const [ownRange, setOwnRange] = useState<DateRange | null>(range ? ((props.defaultValue as DateRange | null) ?? null) : null);
  const single = range ? null : props.value === undefined ? ownSingle : (props.value as Date | null);
  const span = range ? (props.value === undefined ? ownRange : (props.value as DateRange | null)) : null;
  // While choosing a range, the first pick waits here for the second.
  const [anchor, setAnchor] = useState<Date | null>(null);
  const [hover, setHover] = useState<Date | null>(null);
  // The day a mouse went down on, from which a range can be drawn.
  const pressed = useRef<Date | null>(null);

  const wish = props.defaultMonth ?? single ?? span?.start ?? today;
  // Not on a month where nothing can be chosen.
  const start = wish && min && compare(wish, min) < 0 ? min : wish && max && compare(wish, max) > 0 ? max : wish;
  const [ownFocused, setFocused] = useState(start && toDay(start));
  const [ownMonth, setMonth] = useState(ownFocused);
  // Until the person moves, both follow the starting month, which may only be known after mount.
  const focused = ownFocused ?? (start && toDay(start));
  const month = ownMonth ?? focused;
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  // Which way the month last changed, so the new one arrives from there.
  const way = useRef<1 | -1 | 0>(0);

  useLayoutEffect(() => {
    if (way.current) for (const table of tablesIn(root.current)) arrive(table, way.current);
    way.current = 0;
  }, [month]);

  useEffect(() => {
    if (moved.current) root.current?.querySelector<HTMLButtonElement>('table [tabindex="0"]')?.focus();
  }, [focused]);

  const giveUp = () => {
    setAnchor(null);
    if (props.mode === 'range') props.onDraftChange?.(null);
  };
  // Only the choice of a range ends, not the popover around it.
  useEscape(root, !!anchor, giveUp);

  // No value, no defaultMonth and no today prop: the month is only known once mounted.
  if (!month || !focused) return <div className={cx('cr-calendar cr-popover', className)} aria-busy="true" />;

  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...o, numberingSystem: 'latn' });
  const titleOf = fmt({ month: 'long', year: 'numeric' });
  const shown = Array.from({ length: months }, (_, i) => addMonths(day(month.getFullYear(), month.getMonth(), 1), i));
  const dayName = fmt({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const weekdays = monthGrid(month, weekStartsOn)[0]!.map((d) => ({ short: fmt({ weekday: 'narrow' }).format(d), long: fmt({ weekday: 'long' }).format(d) }));

  const disabled = (d: Date) => (min && compare(d, min) < 0) || (max && compare(d, max) > 0) || !!isDateDisabled?.(d);

  /** The range from the first pick to `other`, told to whoever wants to show it. */
  const draw = (from: Date, other: Date) => props.mode === 'range' && props.onDraftChange?.(between(from, other));
  /** One step on, a month that stays in sight only changes sides, so no copy of it has to leave. */
  const push = (to: 1 | -1, one: boolean) => {
    const tables = [...tablesIn(root.current)];
    for (const table of one ? tables.slice(...(to > 0 ? [0, 1] : [-1])) : tables) leave(table, to);
  };

  const go = (d: Date, focus = true) => {
    moved.current = focus;
    setFocused(d);
    if (anchor) draw(anchor, d);
    const by = apart(month, d);
    if (by < 0 || by >= months) {
      way.current = by > 0 ? 1 : -1;
      push(way.current, Math.abs(by > 0 ? by - months + 1 : by) === 1);
      setMonth(by > 0 ? addMonths(d, 1 - months) : d);
    }
  };

  /** The buttons turn one month, wherever the focus is in the two. */
  const turn = (by: 1 | -1) => {
    const to = addMonths(focused, by);
    const left = apart(month, to);
    if (months === 1 || left < 0 || left >= months) {
      go(to, false);
      return;
    }
    moved.current = false;
    way.current = by;
    push(by, true);
    setMonth(addMonths(month, by));
    setFocused(to);
  };

  const pick = (d: Date) => {
    if (disabled(d)) return;
    if (props.mode === 'range') {
      if (!anchor) {
        setAnchor(d);
        setHover(null);
        draw(d, d);
        return;
      }
      const next = between(anchor, d);
      giveUp();
      if (props.value === undefined) setOwnRange(next);
      props.onValueChange?.(next);
    } else {
      if (props.value === undefined) setOwnSingle(d);
      props.onValueChange?.(d);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const offset = (focused.getDay() - weekStartsOn + 7) % 7;
    const next: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => addDays(focused, -offset),
      End: () => addDays(focused, 6 - offset),
      PageUp: () => addMonths(focused, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focused, e.shiftKey ? 12 : 1),
    };
    if (next[e.key]) {
      e.preventDefault();
      setHover(null);
      go(next[e.key]!());
    }
  };

  // The range shown: the chosen one, or the one being chosen.
  const shownRange = anchor ? between(anchor, hover ?? focused) : span;

  return (
    <div ref={root} className={cx('cr-calendar cr-popover', className)} data-months={months > 1 ? months : undefined}>
      {shown.map((first, m) => {
        const title = titleOf.format(first);
        return (
          <div key={m} className="cr-calendar__month">
            <div className="cr-calendar__head">
              {m === 0 && (
                <button type="button" className="cr-calendar__nav" aria-label="Previous month" onClick={() => turn(-1)}>
                  <ChevronLeftIcon />
                </button>
              )}
              <h2 className="cr-calendar__title" aria-live="polite">
                <span key={title}>{title}</span>
              </h2>
              {m === months - 1 && (
                <button type="button" className="cr-calendar__nav" aria-label="Next month" onClick={() => turn(1)}>
                  <ChevronIcon />
                </button>
              )}
            </div>
            {/* The keys come up from the days. */}
            <Grid aria-label={months === 1 ? (props['aria-label'] ?? title) : title} onKeyDown={onKeyDown}>
              <thead>
                <tr>
                  {weekdays.map((w) => (
                    <th key={w.long} scope="col" abbr={w.long}>
                      {w.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody key={title}>
                {monthGrid(first, weekStartsOn).map((week, w) => (
                  <tr key={w}>
                    {week.map((d) => {
                      const outside = d.getMonth() !== first.getMonth();
                      // The month beside it has this day already.
                      if (outside && months > 1) return <td key={d.getTime()} />;
                      const selected = range ? !!shownRange && (sameDay(d, shownRange.start) || sameDay(d, shownRange.end)) : sameDay(d, single);
                      const inside = !!shownRange && compare(d, shownRange.start) > 0 && compare(d, shownRange.end) < 0;
                      const off = disabled(d);
                      return (
                        <td key={d.getTime()} role="gridcell" aria-selected={selected || inside || undefined}>
                          <button
                            type="button"
                            className="cr-calendar__day"
                            tabIndex={sameDay(d, focused) ? 0 : -1}
                            aria-label={dayName.format(d)}
                            aria-current={sameDay(d, today) ? 'date' : undefined}
                            aria-disabled={off || undefined}
                            data-outside={outside || undefined}
                            data-selected={selected || undefined}
                            data-between={inside || undefined}
                            data-start={(shownRange && sameDay(d, shownRange.start)) || undefined}
                            data-end={(shownRange && sameDay(d, shownRange.end)) || undefined}
                            onClick={() => {
                              go(d);
                              pick(d);
                            }}
                            onMouseDown={() => (pressed.current = range && !anchor && !off ? d : null)}
                            onMouseEnter={(e) => {
                              const from = e.buttons & 1 ? pressed.current : null;
                              if (from && !anchor) setAnchor(from);
                              if (!from && !anchor) return;
                              setHover(d);
                              draw((anchor ?? from)!, d);
                            }}
                            onMouseUp={() => {
                              // Drawn from another day. A press on one day is a click.
                              if (anchor && pressed.current && !sameDay(d, pressed.current)) {
                                go(d);
                                pick(d);
                              }
                              pressed.current = null;
                            }}
                          >
                            {d.getDate()}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </Grid>
          </div>
        );
      })}
    </div>
  );
}
