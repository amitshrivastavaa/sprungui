'use client';

import { useRef, useState } from 'react';
import { cx } from '../../internal/cx';
import { dateMessages, dateOf, dateProblem, dateStyle, fullYear, iso, partsOf, DayLeaf, weekStart, type DateDraft, type DateMessages } from '../../internal/form.dateParts';
import { useProblem } from '../../internal/form.problem';
import { Segments, type FieldControlProps } from '../../internal/form.segments';
import { useValue } from '../../internal/form.useValue';
import { useLocale } from '../../internal/useLocale';
import { useNow } from '../../internal/useNow';
import { Calendar } from '../../molecules/Calendar/Calendar';
import { compare, sameDay, toDay } from '../../molecules/Calendar/dates';
import { Popover } from '../../molecules/Popover/Popover';
import './DateField.css';

export interface DateFieldProps extends FieldControlProps {
  value?: Date | null;
  defaultValue?: Date | null;
  /** A whole date at noon, local time, or `null` while it is empty or half typed. */
  onValueChange?: (date: Date | null) => void;
  /** Earlier dates can still be typed, but then the field says so. */
  min?: Date;
  max?: Date;
  isDateDisabled?: (date: Date) => boolean;
  /** Shortcuts under the calendar, such as "Tomorrow". */
  presets?: { label: string; date: Date }[];
  /** BCP 47 locale, which decides the order of day, month and year. Defaults to the browser's. */
  locale?: string;
  /** 0 Sunday, 1 Monday. Default is what people in the place of the locale are used to. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Sends the date with a form, as 2026-03-09. */
  name?: string;
  /** Override "today", for tests and screenshots. */
  today?: Date;
  defaultOpen?: boolean;
  openLabel?: string;
  /** What it says about a date that can't be, for another language or tone. An `error` of `Field` goes before it. */
  messages?: Partial<DateMessages>;
  className?: string;
}

/**
 * A date you can type or pick. Day, month and year stand in the order of the locale: digits fill them and move on by
 * themselves, arrow keys count up and down, and a pasted date is read. The button opens a calendar. Works inside `Field`.
 */
export function DateField({
  value: asked,
  defaultValue = null,
  onValueChange,
  min,
  max,
  isDateDisabled,
  presets,
  locale: wanted,
  weekStartsOn,
  name,
  today: fixed,
  defaultOpen = false,
  openLabel = 'Open calendar',
  messages,
  className,
  ...field
}: DateFieldProps) {
  const box = useRef<HTMLDivElement>(null);
  const locale = useLocale(wanted);
  const now = useNow(60_000, false);
  const today = fixed ?? (now === undefined ? undefined : new Date(now));
  const [value, setValue] = useValue(asked, defaultValue, onValueChange);
  const [open, setOpen] = useState(defaultOpen);
  // What is typed so far. It counts only as long as the value is still the one it was typed over.
  const stamp = value ? iso(value) : '';
  const [typed, setTyped] = useState<{ for: string; draft: DateDraft }>({ for: stamp, draft: partsOf(value) });
  const draft = typed.for === stamp ? typed.draft : partsOf(value);

  const [left, setLeft] = useState(false);

  const send = (date: Date | null) => {
    setTyped({ for: date ? iso(date) : '', draft: partsOf(date) });
    // Once it was right, it is given time to become right again.
    setLeft(false);
    setValue(date);
  };

  const onPart = (key: string, next: number | undefined, how: 'typed' | 'stepped') => {
    const to: DateDraft = { ...draft, [key]: next };
    const date = dateOf(to, how === 'stepped');
    if (date) {
      send(date);
      return;
    }
    // Halfway through a year there is no date yet, and nothing to tell.
    const waits = key === 'year' && !!next;
    setTyped({ for: waits ? stamp : '', draft: to });
    if (value && !waits) setValue(null);
  };

  const onLeave = () => {
    if (draft.year !== undefined && draft.year < 1000) onPart('year', fullYear(draft.year, today), 'typed');
    setLeft(true);
  };

  const style = dateStyle(locale);
  const read = (text: string) => {
    const [found] = style.read(text);
    if (found) send(found);
    return !!found;
  };

  const limits = { min, max, isDateDisabled };
  const { aria, note } = useProblem(field, dateProblem(draft, left, locale, { ...dateMessages, ...messages }, limits));
  const off = (d: Date) => (!!min && compare(d, min) < 0) || (!!max && compare(d, max) > 0) || !!isDateDisabled?.(d);

  return (
    <>
      <Segments
        {...aria}
        box={box}
        className={cx('cr-date-field', className)}
        parts={style.parts(draft, today)}
        onPart={onPart}
        onLeave={onLeave}
        onPasteText={read}
        reads={style.yearFirst ? undefined : 'iso'}
        onOpen={() => setOpen(true)}
        trailing={
          <Popover
            open={open}
            onOpenChange={setOpen}
            anchor={box}
            align="start"
            width="auto"
            aria-label={openLabel}
            className="cr-date-panel"
            // Straight to the chosen day, where the arrow keys work.
            onOpenAutoFocus={(e) => {
              const start = (e.target as Element).querySelector<HTMLElement>('[role="grid"] [tabindex="0"]');
              if (!start) return;
              e.preventDefault();
              start.focus();
            }}
            trigger={
              <button type="button" className="cr-segments__open" aria-label={openLabel} disabled={field.disabled}>
                <DayLeaf date={draft.day} />
              </button>
            }
          >
            {(close) => (
              <>
                <Calendar
                  value={value}
                  onValueChange={(d) => {
                    send(d);
                    close();
                  }}
                  min={min}
                  max={max}
                  isDateDisabled={isDateDisabled}
                  locale={wanted}
                  weekStartsOn={weekStartsOn ?? weekStart(locale)}
                  today={today}
                />
                {presets && (
                  <div className="cr-date-panel__presets cr-date-panel__foot">
                    {presets.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={off(preset.date)}
                        aria-pressed={sameDay(preset.date, value)}
                        onClick={() => {
                          send(toDay(preset.date));
                          close();
                        }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </Popover>
        }
      />
      {note}
      {name && <input type="hidden" name={name} value={stamp} disabled={field.disabled} />}
    </>
  );
}
