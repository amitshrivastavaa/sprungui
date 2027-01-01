'use client';

import { useRef, useState } from 'react';
import { cx } from '../../internal/cx';
import { dateMessages, dateOf, dateProblem, dateStyle, DayLeaf, fullYear, iso, partsOf, weekStart, type DateDraft, type DateKey, type DateMessages } from '../../internal/form.dateParts';
import { useProblem } from '../../internal/form.problem';
import { Segments, type FieldControlProps } from '../../internal/form.segments';
import { useValue } from '../../internal/form.useValue';
import { useLocale } from '../../internal/useLocale';
import { useNow } from '../../internal/useNow';
import { VisuallyHidden } from '../../internal/VisuallyHidden';
import { Calendar, type DateRange } from '../../molecules/Calendar/Calendar';
import { compare, sameDay, toDay } from '../../molecules/Calendar/dates';
import { Popover } from '../../molecules/Popover/Popover';
import './DateRangeField.css';

const english = {
  start: 'Start',
  end: 'End',
  open: 'Open calendar',
  /** Under the calendar, before the first day is chosen. */
  hint: 'Pick the first day',
  next: 'Now the last day',
};

export interface DateRangeFieldProps extends FieldControlProps {
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  /** Two whole dates at noon, local time, the earlier one first, or `null` while one of them is missing. */
  onValueChange?: (range: DateRange | null) => void;
  /** Dates outside can still be typed, but then the field says so. */
  min?: Date;
  max?: Date;
  isDateDisabled?: (date: Date) => boolean;
  /** Shortcuts under the calendar, such as "Next week". */
  presets?: { label: string; range: DateRange }[];
  /** Months side by side in the calendar, where there is room. Default 2. */
  months?: 1 | 2;
  /** BCP 47 locale, which decides the order of day, month and year. Defaults to the browser's. */
  locale?: string;
  /** 0 Sunday, 1 Monday. Default is what people in the place of the locale are used to. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Sends both dates with a form, as `<name>-start` and `<name>-end`. */
  name?: string;
  /** Override "today", for tests and screenshots. */
  today?: Date;
  defaultOpen?: boolean;
  /** Your own words, for another language. */
  labels?: Partial<typeof english>;
  /** What it says about dates that can't be. An `error` of `Field` goes before it. */
  messages?: Partial<DateMessages>;
  className?: string;
}

interface Draft {
  a: DateDraft;
  b: DateDraft;
}

const draftOf = (range: DateRange | null | undefined): Draft => ({ a: partsOf(range?.start), b: partsOf(range?.end) });
const stampOf = (range: DateRange | null | undefined) => (range ? `${iso(range.start)}/${iso(range.end)}` : '');
const daysOf = (range: DateRange) => Math.round(compare(range.end, range.start) / 86_400_000) + 1;

/**
 * Two dates in one field, from the first day to the last. Type both in one go, paste them, or draw them across two months:
 * the field shows the days as you move, and how many they are. Dates typed the wrong way round change places by themselves.
 */
export function DateRangeField({
  value: asked,
  defaultValue = null,
  onValueChange,
  min,
  max,
  isDateDisabled,
  presets,
  months = 2,
  locale: wanted,
  weekStartsOn,
  name,
  today: fixed,
  defaultOpen = false,
  labels,
  messages,
  className,
  ...field
}: DateRangeFieldProps) {
  const say = { ...english, ...labels };
  const box = useRef<HTMLDivElement>(null);
  const locale = useLocale(wanted);
  const now = useNow(60_000, false);
  const today = fixed ?? (now === undefined ? undefined : new Date(now));
  const [value, setValue] = useValue(asked, defaultValue, onValueChange);
  const [open, setOpen] = useState(defaultOpen);
  const [wide, setWide] = useState(true);
  // What is typed so far. It counts only as long as the value is still the one it was typed over.
  const stamp = stampOf(value);
  const [typed, setTyped] = useState<{ for: string; draft: Draft }>({ for: stamp, draft: draftOf(value) });
  /** The days under the pointer while the second one is being chosen. */
  const [drawn, setDrawn] = useState<DateRange | null>(null);
  const draft = drawn ? draftOf(drawn) : typed.for === stamp ? typed.draft : draftOf(value);
  const [left, setLeft] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);

  const send = (range: DateRange) => {
    // Once it was right, it is given time to become right again.
    setLeft(false);
    setTyped({ for: stampOf(range), draft: draftOf(range) });
    if (stampOf(range) !== stamp) setValue(range);
  };
  const settle = (to: Draft, near = false) => {
    const start = dateOf(to.a, near);
    const end = dateOf(to.b, near);
    if (start && end && compare(start, end) <= 0) {
      send({ start, end });
      return;
    }
    // Two finished dates in the wrong order wait until the person leaves the field: the second may still change.
    setTyped({ for: '', draft: { a: start ? partsOf(start) : to.a, b: end ? partsOf(end) : to.b } });
    if (value) setValue(null);
  };

  const onPart = (path: string, next: number | undefined, how: 'typed' | 'stepped') => {
    const [which, key] = path.split('.') as ['a' | 'b', DateKey];
    const to: Draft = { ...draft, [which]: { ...draft[which], [key]: next } };
    if (key === 'year' && next && next < 1000) {
      // Halfway through a year there is nothing to tell yet.
      setTyped({ for: stamp, draft: to });
      return;
    }
    settle(to, how === 'stepped');
  };

  const onLeave = () => {
    setLeft(true);
    const whole = (d: DateDraft): DateDraft => (d.year === undefined ? d : { ...d, year: fullYear(d.year, today) });
    const to = { a: whole(draft.a), b: whole(draft.b) };
    const start = dateOf(to.a);
    const end = dateOf(to.b);
    if (start && end && compare(start, end) > 0) send({ start: end, end: start });
    else if (to.a.year !== draft.a.year || to.b.year !== draft.b.year) settle(to);
  };

  const style = dateStyle(locale);
  const read = (text: string, key: string) => {
    const [one, two] = style.read(text);
    if (!one) return false;
    if (!two) settle({ ...draft, [key.split('.')[0] ?? 'a']: partsOf(one) });
    else send(compare(one, two) > 0 ? { start: two, end: one } : { start: one, end: two });
    return true;
  };

  const off = (d: Date) => (!!min && compare(d, min) < 0) || (!!max && compare(d, max) > 0) || !!isDateDisabled?.(d);
  const words = { ...dateMessages, ...messages };
  const limits = { min, max, isDateDisabled };
  // Two whole dates in the wrong order are only on their way to change places.
  const problem = drawn ? undefined : (dateProblem(draft.a, left, locale, words, limits) ?? dateProblem(draft.b, left, locale, words, limits) ?? (left && !value && (draft.a.day || draft.b.day) ? words.unfinished : undefined));
  const { aria, note } = useProblem(field, problem);
  const shown = drawn ?? value;
  const days = shown && new Intl.NumberFormat(locale, { style: 'unit', unit: 'day', unitDisplay: 'long', numberingSystem: 'latn' }).format(daysOf(shown));
  const start = draft.a.day;

  const show = (to: boolean) => {
    clearTimeout(closing.current);
    if (to) setWide(typeof matchMedia !== 'function' || matchMedia('(min-width: 660px)').matches);
    else setDrawn(null);
    setOpen(to);
  };

  return (
    <>
      <Segments
        {...aria}
        box={box}
        className={cx('cr-date-range', className)}
        parts={[...style.parts(draft.a, today, { key: 'a', name: say.start }), { divider: true }, ...style.parts(draft.b, dateOf(draft.a) ?? today, { key: 'b', name: say.end })]}
        onPart={onPart}
        onLeave={onLeave}
        onPasteText={read}
        reads={style.yearFirst ? undefined : 'iso'}
        onOpen={() => show(true)}
        trailing={
          <Popover
            open={open}
            onOpenChange={show}
            anchor={box}
            align="start"
            width="auto"
            aria-label={say.open}
            className="cr-date-panel"
            onOpenAutoFocus={(e) => {
              const first = (e.target as Element).querySelector<HTMLElement>('[role="grid"] [tabindex="0"]');
              if (!first) return;
              e.preventDefault();
              first.focus();
            }}
            trigger={
              <button type="button" className="cr-segments__open" aria-label={say.open} disabled={field.disabled}>
                <DayLeaf date={start} />
              </button>
            }
          >
            <Calendar
              mode="range"
              months={wide ? months : 1}
              value={value}
              onDraftChange={setDrawn}
              onValueChange={(range) => {
                setDrawn(null);
                send(range);
                // Long enough to see what was chosen.
                closing.current = setTimeout(() => setOpen(false), 320);
              }}
              min={min}
              max={max}
              isDateDisabled={isDateDisabled}
              locale={wanted}
              weekStartsOn={weekStartsOn ?? weekStart(locale)}
              today={today}
            />
            <div className="cr-date-range__foot cr-date-panel__foot">
              {presets && (
                <div className="cr-date-panel__presets">
                  {presets.map(({ label, range }) => (
                    <button
                      key={label}
                      type="button"
                      disabled={off(range.start) || off(range.end)}
                      aria-pressed={sameDay(range.start, value?.start) && sameDay(range.end, value?.end)}
                      onClick={() => {
                        send({ start: toDay(range.start), end: toDay(range.end) });
                        show(false);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <span className="cr-date-range__days">{drawn && daysOf(drawn) === 1 ? say.next : (days ?? say.hint)}</span>
            </div>
          </Popover>
        }
      />
      {note}
      <VisuallyHidden role="status">{value && new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).formatRange(value.start, value.end)}</VisuallyHidden>
      {name && value && (
        <>
          <input type="hidden" name={`${name}-start`} value={iso(value.start)} disabled={field.disabled} />
          <input type="hidden" name={`${name}-end`} value={iso(value.end)} disabled={field.disabled} />
        </>
      )}
    </>
  );
}
