'use client';

import { useEffect, useRef, useState } from 'react';
import { addMonths, compare, day } from '../molecules/Calendar/dates';
import type { Part } from './form.segments';
import { duration } from './motion';
import './form.dateParts.css';

export type DateKey = 'day' | 'month' | 'year';
export type DateDraft = Partial<Record<DateKey, number>>;

export const partsOf = (d: Date | null | undefined): DateDraft => (d ? { day: d.getDate(), month: d.getMonth() + 1, year: d.getFullYear() } : {});
const daysIn = (year: number, month: number) => new Date(year, month, 0).getDate();
export const iso = (d: Date) => `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const english = { day: 'Day', month: 'Month', year: 'Year' };

/**
 * The date that three parts make, once they do. With `near`, for the arrow keys, going from the 31st to a shorter month
 * stops at its last day. Someone who types a 31st of April is told instead.
 */
export const dateOf = ({ day: d, month: m, year: y }: DateDraft, near = false) => (d && m && y && y >= 1000 && (near || d <= daysIn(y, m)) ? day(y, m - 1, Math.min(d, daysIn(y, m))) : null);

export const dateMessages = {
  unfinished: 'Finish the date',
  noDay: (month: string, days: number) => `${month} has only ${days} days`,
  before: (date: string) => `Not before ${date}`,
  after: (date: string) => `Not after ${date}`,
  taken: 'This day is not available',
};
export type DateMessages = typeof dateMessages;

interface Limits {
  min?: Date;
  max?: Date;
  isDateDisabled?: (date: Date) => boolean;
}

/** What is wrong with the parts of a date, in words. What is merely not finished counts once the person has `left`. */
export function dateProblem(draft: DateDraft, left: boolean, locale: string, say: DateMessages, { min, max, isDateDisabled }: Limits) {
  const { day: d, month: m, year: y } = draft;
  const date = dateOf(draft);
  const long = (at: Date) => new Intl.DateTimeFormat(locale, { dateStyle: 'long', numberingSystem: 'latn' }).format(at);
  if (date) {
    if (min && compare(date, min) < 0) return say.before(long(min));
    if (max && compare(date, max) > 0) return say.after(long(max));
    return isDateDisabled?.(date) ? say.taken : undefined;
  }
  if (!left || (d === undefined && m === undefined && y === undefined)) return undefined;
  const days = m ? daysIn(y && y >= 1000 ? y : 2024, m) : 31;
  if (d && m && d > days) return say.noDay(new Intl.DateTimeFormat(locale, { month: 'long', ...(m === 2 && y && y >= 1000 && { year: 'numeric' }) }).format(day(y && y >= 1000 ? y : 2024, m - 1, 1)), days);
  return say.unfinished;
}

/** 26 means 2026, and 87 means 1987. A year of three digits means nothing. */
export const fullYear = (year: number, today = new Date()) => (year >= 1000 ? year : year < 100 ? year + (year > (today.getFullYear() % 100) + 20 ? 1900 : 2000) : undefined);

/** Sunday, Monday or Saturday, as people in the place of the locale have it on their wall. */
export function weekStart(locale: string): 0 | 1 | 5 | 6 {
  try {
    const place = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
    const first = (place.getWeekInfo?.() ?? place.weekInfo)?.firstDay;
    if (first !== undefined) return (first % 7) as 0;
    // Firefox doesn't tell, so this holds the places where many people live.
    const region = place.maximize().region ?? '';
    if (/^(AG|AS|AU|BD|BR|BS|BT|BW|BZ|CA|CO|DM|DO|ET|GT|GU|HK|HN|ID|IL|IN|JM|JP|KE|KH|KR|LA|MH|MM|MO|MT|MX|MZ|NI|NP|PA|PE|PH|PK|PR|PT|PY|SA|SG|SV|TH|TT|TW|UM|US|VE|VI|WS|YE|ZA|ZW)$/.test(region)) return 0;
    return /^(AE|AF|BH|DJ|DZ|EG|IQ|IR|JO|KW|LY|OM|QA|SD|SY)$/.test(region) ? 6 : 1;
  } catch {
    return 1;
  }
}

/** The words of the locale for day, month and year. Browsers without them say it in English. */
function words(locale: string): Record<DateKey, string> {
  try {
    const names = new Intl.DisplayNames(locale, { type: 'dateTimeField' });
    const of = (key: DateKey) => {
      const word = names.of(key) ?? english[key];
      return word.charAt(0).toLocaleUpperCase(locale) + word.slice(1);
    };
    return { day: of('day'), month: of('month'), year: of('year') };
  } catch {
    return english;
  }
}

/** How a locale writes a date: its order, the marks between the parts, and its words for them. */
export function dateStyle(locale: string) {
  const formatter = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', calendar: 'gregory', numberingSystem: 'latn' });
  const label = words(locale);
  const monthName = (n: number) => new Intl.DateTimeFormat(locale, { month: 'long' }).format(addMonths(day(2024, 0, 1), n - 1));
  // Read off any date.
  const layout = formatter.formatToParts(day(2024, 10, 22));
  const hint = (key: DateKey, digits: number) => (/^\p{Script=Latin}/u.test(label[key]) ? label[key].charAt(0).toLowerCase().repeat(digits) : label[key]);

  /** The parts of one date. `of` sets the two dates of a range apart. */
  const parts = (draft: DateDraft, today: Date | undefined, of?: { key: string; name: string }) => {
    const key = (k: DateKey) => (of ? `${of.key}.${k}` : k);
    const name = (k: DateKey) => (of ? `${of.name}: ${label[k]}` : label[k]);
    return layout.map((part): Part => {
      if (part.type === 'day') return { key: key('day'), label: name('day'), min: 1, max: 31, last: draft.month ? daysIn(draft.year && draft.year >= 1000 ? draft.year : 2024, draft.month) : 31, digits: 2, placeholder: hint('day', 2), value: draft.day, start: today?.getDate() ?? 1, leap: 7 };
      if (part.type === 'month') return { key: key('month'), label: name('month'), min: 1, max: 12, digits: 2, placeholder: hint('month', 2), value: draft.month, start: (today?.getMonth() ?? 0) + 1, leap: 3, said: draft.month ? monthName(draft.month) : undefined };
      if (part.type === 'year') return { key: key('year'), label: name('year'), min: 1, max: 9999, digits: 4, placeholder: hint('year', 4), value: draft.year, start: today?.getFullYear() ?? 2000, leap: 10 };
      return part.value.trim() ? (part.value.length > 1 ? part.value : ` ${part.value} `.replace(/ ([.]) /, '$1')) : part.value;
    });
  };

  /** Dates with the name of a month in them: "Mar 5 – 12, 2027" or "5. März – 9. April 2027". */
  const readWords = (text: string): Date[] | undefined => {
    const months = new Map<string, number>();
    const bare = (word: string) => word.toLocaleLowerCase(locale).replace(/\.$/, '');
    for (const language of [locale, 'en'])
      for (const month of ['long', 'short'] as const)
        for (const more of [{}, { day: 'numeric' as const }]) {
          const format = new Intl.DateTimeFormat(language, { month, ...more });
          for (let m = 0; m < 12; m++) {
            const word = bare(format.formatToParts(day(2024, m, 1)).find((p) => p.type === 'month')?.value ?? '');
            if (/^\p{L}{3,}/u.test(word) && !months.has(word)) months.set(word, m + 1);
          }
        }
    const found: DateDraft[] = [];
    let ahead: number | undefined;
    let named = false;
    for (const [word] of text.replace(/\d{1,2}:\d\d/g, '').matchAll(/\p{L}+|\d+/gu)) {
      const month = months.get(bare(word)) ?? (word.length > 3 ? months.get(bare(word).slice(0, 3)) : undefined);
      const last = found.at(-1);
      if (month && !/^\d/.test(word)) {
        named = true;
        // Before the first day, or after it as in "5 March".
        if (!last || ahead) ahead = month;
        else for (const date of found) date.month ??= month;
      } else if (/^\d{4}$/.test(word)) for (const date of found) date.year ??= Number(word);
      else if (/^\d{1,2}$/.test(word)) found.push({ day: Number(word), month: ahead });
    }
    if (!named) return undefined;
    const year = found.map((date) => date.year).filter(Boolean).at(-1) ?? new Date().getFullYear();
    const dates = found.map((date) => dateOf({ year, ...date }));
    return dates.every((date) => date) && dates.length <= 2 ? (dates as Date[]) : [];
  };

  /** Every date in a text, in the order of the locale, or with the year in front. */
  const read = (text: string) => {
    const named = readWords(text);
    if (named) return named;
    const found: Date[] = [];
    const numbers = text.match(/\d+/g)?.map(Number) ?? [];
    for (let i = 0; i + 2 < numbers.length; i += 3) {
      const three = numbers.slice(i, i + 3);
      const order = three[0]! > 31 ? (['year', 'month', 'day'] as const) : layout.map((p) => p.type).filter((t): t is DateKey => t in english);
      const draft: DateDraft = {};
      three.forEach((n, at) => (draft[order[at]!] = n));
      const { day: d = 0, month: m = 0 } = draft;
      const y = draft.year! < 100 ? draft.year! + 2000 : draft.year!;
      if (m < 1 || m > 12 || y > 9999 || d < 1 || d > daysIn(y, m)) return [];
      found.push(day(y, m - 1, d));
    }
    return found;
  };
  return { parts, read, yearFirst: layout[0]?.type === 'year' };
}

/** The calendar sheet on the button. A new day falls over the old one. */
export function DayLeaf({ date }: { date: number | undefined }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [was, setWas] = useState({ now: date, before: date });
  if (was.now !== date) setWas({ now: date, before: was.now });
  useEffect(() => {
    const el = ref.current;
    if (!el || was.now === was.before || typeof el.animate !== 'function') return;
    const ms = duration(el);
    if (ms) el.animate({ transform: ['rotateX(0deg)', 'rotateX(-105deg)'], opacity: [1, 1, 0] }, { duration: ms * 1.5, easing: 'cubic-bezier(0.5, 0, 0.7, 0.4)', fill: 'both' });
  }, [was]);
  return (
    <span className="cr-day-leaf" aria-hidden="true">
      <span>{date ?? ''}</span>
      <span ref={ref} key={`${was.before}-${was.now}`} className="cr-day-leaf__top">
        {was.before ?? ''}
      </span>
    </span>
  );
}

