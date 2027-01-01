'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '../../internal/cx';
import { useProblem } from '../../internal/form.problem';
import { Segments, type FieldControlProps, type Part } from '../../internal/form.segments';
import { useSprings } from '../../internal/form.useSprings';
import { useValue } from '../../internal/form.useValue';
import { useGlide } from '../../internal/useGlide';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import { useLocale } from '../../internal/useLocale';
import { Popover } from '../../molecules/Popover/Popover';
import './TimeField.css';

const english = {
  unfinished: 'Finish the time',
  before: (time: string) => `Not before ${time}`,
  after: (time: string) => `Not after ${time}`,
  /** For an end time that comes too soon. */
  later: (time: string) => `Has to be later than ${time}`,
};

export interface TimeFieldProps extends FieldControlProps {
  /** Hours and minutes on a 24-hour clock, such as "14:30", whatever the locale shows. */
  value?: string | null;
  defaultValue?: string | null;
  /** `null` while it is empty or half typed. */
  onValueChange?: (time: string | null) => void;
  /** Earlier times can still be typed, but then the field says so. The list starts here. */
  min?: string;
  max?: string;
  /** Minutes between the times in the list. Default 30. */
  step?: number;
  /** For an end time: the start. The list begins after it and says how long each would be. */
  after?: string | null;
  /** BCP 47 locale, which decides between 14:30 and 2:30 PM. Defaults to the browser's. */
  locale?: string;
  /** Overrules the locale: 12 or 24 hours. */
  hours?: 12 | 24;
  /** Sends the time with a form, as 14:30. */
  name?: string;
  defaultOpen?: boolean;
  openLabel?: string;
  /** What it says about a time that can't be, for another language or tone. An `error` of `Field` goes before it. */
  messages?: Partial<typeof english>;
  className?: string;
}

interface Draft {
  hour?: number;
  minute?: number;
  half?: number;
}

const toMinutes = (time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
};
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

const lasts = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ');
};

/** A clock whose hands turn to the time, the long way round. */
function Clock({ minutes }: { minutes: number | undefined }) {
  const ref = useRef<SVGSVGElement>(null);
  useSprings(ref, [minutes ?? 610], ([at = 0]) => {
    const [hour, minute] = ref.current?.querySelectorAll('path') ?? [];
    hour?.setAttribute('transform', `rotate(${(at / 2).toFixed(1)} 10 10)`);
    minute?.setAttribute('transform', `rotate(${(at * 6).toFixed(1)} 10 10)`);
  }, 7);
  return (
    <svg ref={ref} className="cr-time-field__clock" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true" data-empty={minutes === undefined || undefined}>
      <circle cx="10" cy="10" r="8.2" strokeWidth="1.5" />
      <path d="M10 10V6.400" strokeWidth="1.8" />
      <path d="M10 10V4.400" strokeWidth="1.4" />
    </svg>
  );
}

interface ListProps {
  times: number[];
  value: number | undefined;
  after?: number;
  label: string;
  show: (minutes: number) => string;
  onPick: (minutes: number) => void;
}

function Times({ times, value, after, label, show, onPick }: ListProps) {
  const list = useRef<HTMLUListElement | null>(null);
  const ref = useGlide<HTMLUListElement>('[data-active]', list, 0.6);
  // Opens at the time that is set, or the one after it.
  const start = Math.max(0, times.findIndex((t) => t >= (value ?? (after === undefined ? 540 : 0))));
  const [active, setActive] = useState(start);
  const id = (i: number) => `${label.replace(/\W/g, '')}-${times[i]}`;

  const [byKey, setByKey] = useState(0);
  useLayoutEffect(() => {
    const el = list.current;
    const row = el?.children[active] as HTMLElement | undefined;
    if (!el || !row) return;
    // First in the middle, then only as far as the keyboard needs.
    if (!byKey) el.scrollTop = row.offsetTop - (el.clientHeight - row.offsetHeight) / 2;
    else row.scrollIntoView?.({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byKey]);

  const keys = (e: KeyboardEvent) => {
    const to = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: times.length - 1, PageDown: active + 6, PageUp: active - 6 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      setActive(Math.min(Math.max(to, 0), times.length - 1));
      setByKey((n) => n + 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (times[active] !== undefined) onPick(times[active]);
    }
  };

  return (
    <ul ref={ref} role="listbox" tabIndex={0} aria-label={label} aria-activedescendant={times.length ? id(active) : undefined} className="cr-time-field__list cr-list" onKeyDown={keys}>
      {times.map((t, i) => (
        // The list has the focus, and its keys pick.
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events
        <li key={t} id={id(i)} role="option" aria-selected={t === value} data-active={i === active || undefined} onMouseMove={() => i !== active && setActive(i)} onClick={() => onPick(t)}>
          {show(t)}
          {after !== undefined && <span>{lasts(t - after)}</span>}
        </li>
      ))}
    </ul>
  );
}

/**
 * A time you can type or pick. Digits fill hours and minutes and move on by themselves, arrow keys count, and the clock on
 * the button turns to the time. It opens a list. Works inside `Field`.
 */
export function TimeField({
  value: asked,
  defaultValue = null,
  onValueChange,
  min,
  max,
  step = 30,
  after,
  locale: wanted,
  hours,
  name,
  defaultOpen = false,
  openLabel = 'Show times',
  messages,
  className,
  ...field
}: TimeFieldProps) {
  const locale = useLocale(wanted);
  const [value, setValue] = useValue(asked, defaultValue, onValueChange);
  const [open, setOpen] = useState(defaultOpen);
  const format = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', numberingSystem: 'latn', ...(hours && { hourCycle: hours === 12 ? 'h12' : 'h23' }) });
  const twelve = !!format.resolvedOptions().hour12;
  const at = (minutes: number) => new Date(2024, 0, 1, Math.floor(minutes / 60), minutes % 60);
  const halfName = (minutes: number) => format.formatToParts(at(minutes)).find((p) => p.type === 'dayPeriod')?.value ?? (minutes < 720 ? 'AM' : 'PM');

  const partsOf = (time: string | null): Draft => {
    if (!time) return {};
    const m = toMinutes(time);
    const hour = Math.floor(m / 60);
    return twelve ? { hour: hour % 12 || 12, minute: m % 60, half: hour < 12 ? 0 : 1 } : { hour, minute: m % 60 };
  };
  const stamp = `${value ?? ''}${twelve ? '*' : ''}`;
  const [typed, setTyped] = useState<{ for: string; draft: Draft }>({ for: stamp, draft: partsOf(value) });
  const draft = typed.for === stamp ? typed.draft : partsOf(value);

  const [left, setLeft] = useState(false);
  const send = (time: string | null, kept?: Draft) => {
    // Once it was right, it is given time to become right again.
    if (time) setLeft(false);
    setTyped({ for: `${time ?? ''}${twelve ? '*' : ''}`, draft: kept ?? partsOf(time) });
    if (time !== value) setValue(time);
  };
  const onPart = (key: string, next: number | undefined) => {
    const to: Draft = { ...draft, [key]: next };
    // 00 is midnight, once it is clear that no 1 to 9 comes after the first 0.
    if (twelve && key !== 'hour' && to.hour === 0) Object.assign(to, { hour: 12, half: 0 });
    // Typing 13 to 19 into a 12-hour clock says which half of the day it is.
    if (twelve && key === 'hour' && next !== undefined && next > 12) Object.assign(to, { hour: next - 12, half: 1 });
    const { hour, minute, half } = to;
    if (hour === undefined || minute === undefined || (twelve && half === undefined)) send(null, to);
    else send(toTime((twelve ? (hour % 12) + (half ? 12 : 0) : hour) * 60 + minute), to);
  };

  const read = (text: string) => {
    const m = /(\d{1,2})(?:\s*[:.h]\s*(\d{2}))?\s*([ap])?/i.exec(text.trim());
    if (!m) return false;
    let hour = Number(m[1]);
    const minute = Number(m[2] ?? 0);
    if (m[3]) hour = (hour % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0);
    if (hour > 23 || minute > 59) return false;
    send(toTime(hour * 60 + minute));
    return true;
  };

  const minutes = value ? toMinutes(value) : undefined;
  const from = after ? toMinutes(after) + step : min ? toMinutes(min) : 0;
  const to = max ? toMinutes(max) : 1439;
  const times: number[] = [];
  for (let t = from; t <= to; t += step) times.push(t);

  const say = { ...english, ...messages };
  const written = (time: string) => format.format(at(toMinutes(time)));
  const begun = draft.hour !== undefined || draft.minute !== undefined || draft.half !== undefined;
  const problem =
    minutes === undefined
      ? left && begun
        ? say.unfinished
        : undefined
      : after && minutes <= toMinutes(after)
        ? say.later(written(after))
        : min && minutes < toMinutes(min)
          ? say.before(written(min))
          : max && minutes > to
            ? say.after(written(max))
            : undefined;
  const { aria, note } = useProblem(field, problem);
  const leave = () => {
    // Nine o'clock is what someone means who types 9 and goes on.
    if (draft.hour !== undefined && draft.minute === undefined && (!twelve || draft.half !== undefined)) onPart('minute', 0);
    setLeft(true);
  };

  // What the clock says as far as it is known, so the hands move while you type.
  const halfway = draft.hour === undefined ? undefined : ((draft.hour % (twelve ? 12 : 24)) + (draft.half ? 12 : 0)) * 60 + (draft.minute ?? 0);

  const parts: Part[] = [
    { key: 'hour', label: 'Hour', min: twelve ? 1 : 0, max: twelve ? 19 : 23, last: twelve ? 12 : 23, zeros: twelve, digits: 2, placeholder: '--', value: draft.hour, start: 9, leap: 3 },
    ':',
    { key: 'minute', label: 'Minute', min: 0, max: 59, digits: 2, placeholder: '--', value: draft.minute, start: 0, leap: 15 },
  ];
  if (twelve) parts.push(' ', { key: 'half', label: 'AM or PM', options: [halfName(60), halfName(900)], value: draft.half });

  return (
    <>
      <Segments
        {...aria}
        className={cx('cr-time-field', className)}
        parts={parts}
        onPart={onPart}
        onLeave={leave}
        onPasteText={read}
        reads={twelve ? 'clock' : undefined}
        onOpen={() => setOpen(true)}
        trailing={
          <Popover
            open={open}
            onOpenChange={setOpen}
            align="end"
            width={after ? 210 : 150}
            aria-label={openLabel}
            className="cr-time-field__panel"
            trigger={
              <button type="button" className="cr-segments__open" aria-label={openLabel} disabled={field.disabled}>
                <Clock minutes={halfway} />
              </button>
            }
          >
            {(close) => (
              <Times
                times={times}
                value={minutes}
                after={after ? toMinutes(after) : undefined}
                label={openLabel}
                show={(m) => format.format(at(m))}
                onPick={(m) => {
                  send(toTime(m));
                  close();
                }}
              />
            )}
          </Popover>
        }
      />
      {note}
      {name && <input type="hidden" name={name} value={value ?? ''} disabled={field.disabled} />}
    </>
  );
}
