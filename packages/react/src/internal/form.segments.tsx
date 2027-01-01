'use client';

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { cx } from './cx';
import { duration, pull } from './motion';
import { useGlide } from './useGlide';
import { useLayoutEffect } from './useLayoutEffect';
import '../atoms/Input/Input.css';
import './form.segments.css';

/** What a control inside `Field` is given. */
export interface FieldControlProps {
  id?: string;
  disabled?: boolean;
  /** Names it when it has no visible label. */
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
}

export interface NumberPart {
  key: string;
  /** What screen readers call it, such as "Month". */
  label: string;
  min: number;
  /** The most that can be typed. */
  max: number;
  /** Where the arrow keys turn over, if that is earlier: the 30th in April. */
  last?: number;
  digits: number;
  placeholder: string;
  value?: number;
  /** Where the arrow keys start when it is empty. */
  start: number;
  /** Two zeros are an answer, as in 00:15 on a 12-hour clock. */
  zeros?: boolean;
  /** The step of Page Up and Page Down. */
  leap?: number;
  /** What the number stands for, such as "March". */
  said?: string;
}

/** A part with two answers, such as AM and PM. */
export interface ChoicePart {
  key: string;
  label: string;
  options: [string, string];
  value?: number;
}

/** The arrow between two dates. */
export interface DividerPart {
  divider: true;
}

export type Part = string | NumberPart | ChoicePart | DividerPart;

/** Rolls the old text of a part out and the new one in, on top of the field, whose own text is hidden meanwhile. */
function roll(seg: HTMLElement, from: string, to: string, way: number) {
  const ms = duration(seg) * 0.9;
  seg.querySelector('.cr-segments__roll')?.remove();
  delete seg.dataset.rolling;
  if (!ms || typeof seg.animate !== 'function') return;
  const slot = document.createElement('span');
  slot.className = 'cr-segments__roll';
  slot.setAttribute('aria-hidden', 'true');
  const [old, next] = [from, to].map((text) => {
    const line = slot.appendChild(document.createElement('span'));
    line.textContent = text;
    return line;
  }) as [HTMLElement, HTMLElement];
  seg.append(slot);
  seg.dataset.rolling = '';
  const timing = { duration: ms, easing: pull, fill: 'both' as const };
  old.animate({ transform: ['none', `translateY(${-way * 100}%)`], opacity: [1, 0] }, timing);
  next.animate({ transform: [`translateY(${way * 100}%)`, 'none'], opacity: [0, 1] }, timing).onfinish = () => {
    if (!slot.isConnected) return;
    slot.remove();
    delete seg.dataset.rolling;
  };
}

export interface SegmentsProps extends FieldControlProps {
  parts: Part[];
  /** `undefined` empties the part. */
  onPart: (key: string, value: number | undefined, how: 'typed' | 'stepped') => void;
  /** The focus left the parts. */
  onLeave?: () => void;
  /** Answers true when it could read what was pasted into the part `key`. */
  onPasteText?: (text: string, key: string) => boolean;
  /**
   * Another way to write the same, which is read whole once it is complete: dates as 2027-03-05, though this field begins
   * with another part, or 2130 on a 12-hour clock.
   */
  reads?: 'iso' | 'clock';
  /** Alt and an arrow down. */
  onOpen?: () => void;
  trailing?: ReactNode;
  /** The whole field, for a panel to line up with. */
  box?: Ref<HTMLDivElement>;
  className?: string;
}

/** A field made of short parts, each filled by typing or with the arrow keys. DateField and TimeField are built on it. */
export function Segments({ parts, onPart, onLeave, onPasteText, reads, onOpen, trailing, box, className, id, disabled, ...aria }: SegmentsProps) {
  const strip = useRef<HTMLDivElement | null>(null);
  const glide = useGlide<HTMLDivElement>('[data-active]', strip, 0.7);
  // The digits typed into the part that has the focus, since the last time it got it.
  const typed = useRef('');
  /** The last keys, across the parts, and those that wait until it is clear what they are. */
  const run = useRef('');
  const held = useRef('');
  /** Parts whose text changed by the person's typing, which needs no motion. */
  const [byHand, setByHand] = useState('');
  /** The part that was typed into last, until the change is on the screen. */
  const quiet = useRef('');
  const shown = useRef<Record<string, string>>({});
  const invalid = aria['aria-invalid'] === true || aria['aria-invalid'] === 'true';

  const segs = () => [...(strip.current?.querySelectorAll<HTMLElement>('[data-part]') ?? [])];
  const go = (from: string, by: 1 | -1) => {
    const all = segs();
    const next = all[all.findIndex((el) => el.dataset.part === from) + by];
    next?.focus();
    return !!next;
  };
  const textOf = (part: NumberPart) => (part.value === undefined ? '' : String(part.value).padStart(byHand === part.key ? 1 : part.digits, '0'));
  const pad = (part: NumberPart) => (part.value === undefined ? '' : String(part.value).padStart(part.digits, '0'));

  // The label belongs to the first part, so the group borrows its words.
  useEffect(() => {
    const el = strip.current;
    const label = (el?.querySelector('[data-part]') as HTMLInputElement | null)?.labels?.[0]?.textContent;
    if (el && !aria['aria-label'] && label) el.setAttribute('aria-label', label);
  });

  useLayoutEffect(() => {
    for (const part of parts) {
      if (typeof part === 'string' || 'options' in part || 'divider' in part) continue;
      const now = pad(part);
      const was = shown.current[part.key];
      const el = strip.current?.querySelector<HTMLElement>(`[data-seg="${part.key}"]`);
      if (el && was !== undefined && was !== now && quiet.current !== part.key) roll(el, was || part.placeholder, now || part.placeholder, Number(now) < Number(was) ? -1 : 1);
      shown.current[part.key] = now;
      // Typed text replaces what is there, so the part stays selected.
      const input = el?.querySelector('input');
      if (input && input === document.activeElement) input.select();
    }
    quiet.current = '';
  });

  const keyDown = (e: KeyboardEvent<HTMLElement>, part: NumberPart | ChoicePart) => {
    if (e.key.length > 1 && e.key !== 'Shift' && e.key !== 'Unidentified' && e.key !== 'Process') run.current = held.current = '';
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      go(part.key, e.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (e.altKey && e.key === 'ArrowDown' && onOpen) {
      e.preventDefault();
      onOpen();
      return;
    }
    if ('options' in part) {
      if (reads === 'clock' && /^\d$/.test(e.key) && clock(e.key, part.key)) return;
      const by = part.options.findIndex((o) => o[0]?.toLowerCase() === e.key.toLowerCase());
      const next = by >= 0 && !e.metaKey && !e.ctrlKey ? by : e.key === 'ArrowUp' || e.key === 'ArrowDown' ? 1 - (part.value ?? 1) : undefined;
      if (e.key === 'Backspace') go(part.key, -1);
      if (next === undefined) return;
      e.preventDefault();
      onPart(part.key, next, 'typed');
      return;
    }
    const { min, last: max = part.max, value, start, leap = 5 } = part;
    const span = max - min + 1;
    const step = (by: number) => (value === undefined ? start : ((((value - min + by) % span) + span) % span) + min);
    const next: Record<string, () => number> = {
      ArrowUp: () => step(1),
      ArrowDown: () => step(-1),
      PageUp: () => step(leap),
      PageDown: () => step(-leap),
      Home: () => min,
      End: () => max,
    };
    if (next[e.key]) {
      e.preventDefault();
      typed.current = '';
      setByHand('');
      onPart(part.key, next[e.key]!(), 'stepped');
    } else if (e.key === 'Backspace' && value === undefined) {
      e.preventDefault();
      go(part.key, -1);
    }
  };

  /** The fourth digit of 2130 tells that the first ones were no 2:13. */
  const clock = (digit: string, key: string) => {
    run.current = (run.current + digit).slice(-5);
    if (!/^2[0-3][0-5]\d$/.test(run.current)) return false;
    const text = `${run.current.slice(0, 2)}:${run.current.slice(2)}`;
    run.current = typed.current = '';
    setByHand('');
    return !!onPasteText?.(text, key);
  };

  const type = (part: NumberPart, input: HTMLInputElement, data: string | null | undefined, deleted: boolean) => {
    setByHand(part.key);
    quiet.current = part.key;
    if (deleted) {
      typed.current = typed.current.slice(0, -1);
      onPart(part.key, typed.current ? Number(typed.current) : undefined, 'typed');
      return;
    }
    if (reads === 'clock' && data && /^\d$/.test(data)) {
      if (clock(data, part.key)) return;
    } else if (reads === 'iso' && data && /^[\d-]$/.test(data)) {
      run.current = (run.current + data).slice(-10);
      const [, whole, year] = /^((?:19|20)\d\d-(?:0\d|1[0-2])-(?:0[1-9]|[12]\d|3[01]))$|((?:19|20)\d\d-(?:$|[01]$|0[1-9]-?|1[0-2]-?)(?:[0-3]$|$))/.exec(run.current) ?? [];
      if (whole) {
        run.current = held.current = typed.current = '';
        setByHand('');
        quiet.current = '';
        if (onPasteText?.(whole, part.key)) {
          // On to the next date, if there is one.
          const all = segs();
          all.find((el, i) => all.slice(0, i).some((o) => o === input) && el.dataset.part?.split('.')[0] !== part.key.split('.')[0])?.focus();
        }
        return;
      }
      if (year && run.current.startsWith(year)) {
        held.current += data === '-' ? '' : data;
        return;
      }
      // It was something else after all.
      typed.current += held.current;
      held.current = '';
    } else run.current = held.current = '';
    const digit = /\d(?!.*\d)/.exec(data ?? input.value)?.[0];
    if (digit === undefined) {
      // A slash, a dot or a colon means: this part is done.
      if (/[\p{P}\s]/u.test(data ?? '') && typed.current) go(part.key, 1);
      input.select();
      return;
    }
    const longer = typed.current + digit;
    typed.current = longer.length <= part.digits && Number(longer) <= part.max ? longer : digit;
    onPart(part.key, Number(typed.current), 'typed');
    const full = typed.current.length === part.digits || Number(typed.current) * 10 > part.max;
    // Leaving a part ends the typing in it.
    if (full && (Number(typed.current) >= part.min || (part.zeros && typed.current === '00'))) go(part.key, 1);
  };

  const paste = (e: ClipboardEvent) => {
    if (!e.currentTarget.contains(e.target as Node)) return;
    e.preventDefault();
    setByHand('');
    typed.current = '';
    const field = e.currentTarget as HTMLElement;
    if (onPasteText?.(e.clipboardData.getData('text'), (e.target as HTMLElement).dataset.part ?? '') || typeof field.animate !== 'function') return;
    // It can't read that, and shakes its head.
    const ms = duration(field);
    if (ms) field.animate({ translate: ['0', '-5px', '4px', '-3px', '2px', '0'] }, { duration: ms, easing: 'ease-out' });
  };

  const split = parts.findIndex((part) => typeof part === 'object' && 'divider' in part);
  const firstKey = parts.find((part): part is NumberPart | ChoicePart => typeof part === 'object' && 'key' in part)?.key;

  const draw = (part: Part, i: number) =>
          typeof part === 'string' ? (
            <span key={i} aria-hidden="true" className="cr-segments__mark">
              {part}
            </span>
          ) : 'divider' in part ? (
            <svg key={i} className="cr-segments__arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          ) : 'options' in part ? (
            <button
              key={part.key}
              id={part.key === firstKey ? id : undefined}
              type="button"
              className="cr-segments__choice"
              data-part={part.key}
              disabled={disabled}
              aria-label={`${part.label}: ${part.value === undefined ? part.options.join(' / ') : part.options[part.value]}`}
              onFocus={(e) => (e.currentTarget.dataset.active = '')}
              onBlur={(e) => delete e.currentTarget.dataset.active}
              onKeyDown={(e) => keyDown(e, part)}
              onClick={() => onPart(part.key, 1 - (part.value ?? 1), 'stepped')}
            >
              {part.options.map((option, n) => (
                <span key={option} data-off={n !== (part.value ?? 0) || undefined} data-empty={part.value === undefined || undefined}>
                  {option}
                </span>
              ))}
            </button>
          ) : (
            <span key={part.key} className="cr-segments__part" data-seg={part.key} data-size={textOf(part) || part.placeholder}>
              <input
                id={part.key === firstKey ? id : undefined}
                data-part={part.key}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                role="spinbutton"
                aria-label={part.label}
                aria-valuemin={part.min}
                aria-valuemax={part.last ?? part.max}
                aria-valuenow={part.value}
                aria-valuetext={part.value === undefined ? undefined : (part.said ?? String(part.value))}
                aria-invalid={invalid || undefined}
                disabled={disabled}
                placeholder={part.placeholder}
                value={textOf(part)}
                // Not onChange, which stays silent for the second 1 of 11: the first one is selected, so the text is the same.
                onChange={() => {}}
                onInput={(e) => {
                  const native = e.nativeEvent as InputEvent;
                  type(part, e.currentTarget, native.data, native.inputType?.startsWith('delete'));
                }}
                onKeyDown={(e) => keyDown(e, part)}
                onFocus={(e) => {
                  typed.current = '';
                  e.currentTarget.select();
                  e.currentTarget.parentElement!.dataset.active = '';
                }}
                onMouseUp={(e) => {
                  // The browser would put the caret where the mouse is.
                  e.preventDefault();
                  e.currentTarget.select();
                }}
                onBlur={(e) => {
                  delete e.currentTarget.parentElement!.dataset.active;
                  if (byHand === part.key) setByHand('');
                  // A lone 0 is no month.
                  if (typed.current && Number(typed.current) < part.min && !(part.zeros && typed.current === '00')) onPart(part.key, undefined, 'typed');
                }}
              />
            </span>
          );

  return (
    <div
      ref={box}
      className={cx('cr-segments cr-input', className)}
      aria-invalid={aria['aria-invalid']}
      data-disabled={disabled || undefined}
      onPaste={paste}
      onPointerDown={(e) => {
        run.current = held.current = '';
        // A press beside the parts goes to the first empty one, or the last. What React passes on from the panel doesn't count.
        if (disabled || !e.currentTarget.contains(e.target as Node) || (e.target as Element).closest('input, button')) return;
        e.preventDefault();
        const all = segs();
        (all.find((el) => el instanceof HTMLInputElement && !el.value) ?? all.at(-1))?.focus();
      }}
    >
      <div ref={glide} role="group" aria-label={aria['aria-label']} aria-describedby={aria['aria-describedby']} className="cr-segments__strip" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onLeave?.()}>
        {split < 0 ? (
          parts.map(draw)
        ) : (
          // Where both don't fit on a line, the second goes under the first as a whole.
          <>
            <span className="cr-segments__group">{parts.slice(0, split + 1).map(draw)}</span>
            <span className="cr-segments__group">{parts.slice(split + 1).map(draw)}</span>
          </>
        )}
      </div>
      {trailing}
    </div>
  );
}

