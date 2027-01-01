'use client';

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { cx } from '../../internal/cx';
import { useProblem } from '../../internal/form.problem';
import type { FieldControlProps } from '../../internal/form.segments';
import { useValue } from '../../internal/form.useValue';
import { CheckIcon, ChevronDownIcon, SearchIcon } from '../../internal/icons';
import { useGlide } from '../../internal/useGlide';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import { useLocale } from '../../internal/useLocale';
import { useListbox } from '../../molecules/Combobox/useListbox';
import { Popover } from '../../molecules/Popover/Popover';
import { areaOf, dials, type Dial } from './phone.data';
import '../../atoms/Input/Input.css';
import './PhoneField.css';

const english = {
  short: 'Some digits are missing',
  long: 'That is more digits than numbers there have',
  code: 'No country has this code',
};

export interface PhoneFieldProps extends FieldControlProps {
  /** The number the way machines keep it, such as "+4915123456789". Empty is "". */
  value?: string;
  defaultValue?: string;
  /**
   * `complete` says that it is long enough for its country. Whether the number exists only a message to it can tell.
   */
  onValueChange?: (value: string, details: { country: string; complete: boolean }) => void;
  /** The country it starts with, as two letters. Default "US". */
  defaultCountry?: string;
  /** Countries listed first. */
  preferred?: string[];
  /** Only these countries. */
  countries?: string[];
  /** BCP 47 locale for the names of the countries. Defaults to the browser's. */
  locale?: string;
  /** Sends the number with a form, as +4915123456789. */
  name?: string;
  countryLabel?: string;
  searchLabel?: string;
  emptyMessage?: string;
  /** What it says when you leave a number that can't be right. An `error` of `Field` goes before it. */
  messages?: Partial<typeof english>;
  className?: string;
}

const flag = (country: string) => String.fromCodePoint(...Array.from(country, (c) => 0x1f1a5 + c.charCodeAt(0)));

let drawn: boolean | undefined;
/** Windows has no flags and writes two plain letters instead. A flag has colour, and letters haven't. */
function hasFlags() {
  if (drawn !== undefined) return drawn;
  const ctx = Object.assign(document.createElement('canvas'), { width: 24, height: 24 }).getContext?.('2d', { willReadFrequently: true });
  if (!ctx) return (drawn = true);
  ctx.font = '18px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(flag('DE'), 0, 2);
  const { data } = ctx.getImageData(0, 0, 24, 24);
  drawn = false;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 100 && Math.abs(data[i]! - data[i + 2]!) > 60) drawn = true;
  return drawn;
}
const never = () => () => {};

function Flag({ country }: { country: string }) {
  const flags = useSyncExternalStore(never, hasFlags, () => true);
  return (
    <span className="cr-phone-field__flag" data-letters={!flags || undefined}>
      {flags ? flag(country) : country}
    </span>
  );
}
const find = (country: string) => dials.find((d) => d.country === country) ?? dials.find((d) => d.country === 'US')!;
const expected = (d: Dial) => d.groups.reduce((a, b) => a + b, 0);
const complete = (d: Dial, digits: string) => digits.length <= d.max && digits.length >= Math.max(d.min, expected(d) - 2);

/** London and some more write 20 7946 0958, the rest of the country 7700 900123. */
const groupsOf = (d: Dial, digits: string) => (d.country === 'GB' && digits.startsWith('2') ? [2, 4, 4] : d.groups);

/** Digits in the groups of their country; what goes beyond them joins the last. */
function group(d: Dial, digits: string) {
  const groups = groupsOf(d, digits);
  const out: string[] = [];
  let at = 0;
  groups.forEach((size, i) => {
    const part = digits.slice(at, i === groups.length - 1 ? undefined : at + size);
    if (part) out.push(part);
    at += size;
  });
  return out.join(' ');
}

/** The dots that stand for the digits still to come. */
function rest(d: Dial, digits: string) {
  const whole = groupsOf(d, digits).map((size) => '•'.repeat(size)).join(' ');
  return whole.slice(group(d, digits).length);
}

/** Which country a number with its code belongs to. The present one keeps it if the code is shared, as +1 is. */
function split(value: string, now: string, only?: string[]): { country: string; digits: string } | undefined {
  const all = value.replace(/\D/g, '');
  const fits = dials.filter((d) => all.startsWith(d.code)).sort((a, b) => b.code.length - a.code.length);
  const may = (d: Dial) => !only || only.includes(d.country);
  // An area code tells more, unless the person chose one of the countries that share the code.
  const area = fits[0] && areaOf(fits[0].code, all.slice(fits[0].code.length));
  const own = fits.find((d) => d.country === now && may(d));
  const hit =
    own ??
    (area ? fits.find((d) => d.country === area && may(d)) : undefined) ??
    fits.find((d) => d.main && may(d)) ??
    (only && fits.find(may));
  return hit && { country: hit.country, digits: all.slice(hit.code.length) };
}

/**
 * A phone number with its country. It groups the digits the way that country does while you type, dots stand for the ones
 * still to come, and a pasted number with a code picks its country. Works inside `Field`.
 */
export function PhoneField({
  value: asked,
  defaultValue = '',
  onValueChange,
  defaultCountry = 'US',
  preferred,
  countries,
  locale: wanted,
  name,
  countryLabel = 'Country',
  searchLabel = 'Search countries',
  emptyMessage = 'No country found',
  messages,
  className,
  disabled,
  id,
  ...aria
}: PhoneFieldProps) {
  const locale = useLocale(wanted);
  const [value, setValue] = useValue(asked, defaultValue);
  const [chosen, setChosen] = useState(() => split(asked ?? defaultValue, defaultCountry, countries)?.country ?? defaultCountry);
  const known = value ? split(value, chosen, countries) : undefined;
  /** A code that no country has, or not all of it yet: it stays as it was written, and belongs to nobody. */
  const stray = !!value && !known;
  const [plus, setPlus] = useState(false);
  const [left, setLeft] = useState(false);
  /** A 0 was typed and left out, as at home. A second one means a country code comes. */
  const zero = useRef(false);
  /** The country was picked from the list, and not found by its number. */
  const picked = useRef(false);
  const dial = find(known?.country ?? chosen);
  const digits = known?.digits ?? '';
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  /** How many digits stand before the caret, to find its place again once the groups have moved. */
  const caret = useRef<number>(undefined);
  const text = stray ? value : plus && !value ? '+' : group(dial, digits);
  const done = complete(dial, digits);

  const say = { ...english, ...messages };
  const wrong = !left || !value || done ? undefined : stray ? say.code : digits.length > dial.max ? say.long : say.short;
  const { aria: given, note } = useProblem(aria, wrong);

  const send = (country: string, next: string) => {
    const d = find(country);
    // No number in the world is longer. One that is too long for its country stays whole, and is called wrong.
    const cut = next.slice(0, 15 - d.code.length);
    const full = cut ? `+${d.code}${cut}` : '';
    setPlus(false);
    setChosen(country);
    if (full === value && country === dial.country) return;
    setValue(full);
    onValueChange?.(full, { country, complete: complete(d, cut) });
  };

  useLayoutEffect(() => {
    const el = input.current;
    if (caret.current === undefined || !el || el !== document.activeElement) return;
    let at = 0;
    for (let seen = 0; seen < caret.current && at < el.value.length; at++) if (/\d/.test(el.value[at]!)) seen++;
    el.setSelectionRange(at, at);
    caret.current = undefined;
  });

  const change = (raw: string, at: number) => {
    // Once it was right, it is given time to become right again.
    if (done) setLeft(false);
    // A number with its code: typed, pasted or filled in by the browser. It counts from its plus on.
    const code = raw.lastIndexOf('+');
    const again = zero.current && raw === '0';
    zero.current = dial.zero && raw === '0' && !again;
    if (again) raw = '+';
    if (code >= 0 || again || /^\s*00\s*\d/.test(raw)) {
      const abroad = (code >= 0 ? raw.slice(code) : raw.replace(/^\s*00/, '')).replace(/\D/g, '');
      const hit = split(abroad, picked.current ? dial.country : '', countries);
      if (hit) {
        caret.current = hit.digits.length;
        send(hit.country, hit.digits.replace(find(hit.country).zero ? /^0/ : /^$/, ''));
        // The code has moved to its place in front. Without a digit behind it there is nothing to keep yet.
        return;
      }
      caret.current = undefined;
      setPlus(true);
      const full = abroad && `+${abroad.slice(0, 15)}`;
      if (full === value) return;
      setValue(full);
      onValueChange?.(full, { country: dial.country, complete: false });
      return;
    }
    let next = raw.replace(/\D/g, '');
    let before = raw.slice(0, at).replace(/\D/g, '').length;
    // The 0 that people write at home is not part of the number abroad.
    if (dial.zero && next.startsWith('0')) {
      next = next.slice(1);
      before = Math.max(0, before - 1);
    }
    // Deleting a space deletes the digit next to it.
    if (next === digits && raw.length < text.length && before > 0) {
      next = next.slice(0, before - 1) + next.slice(before);
      before--;
    }
    caret.current = before;
    // The first digits may belong to a country that shares this code, unless this one was picked by hand.
    const area = picked.current ? undefined : (areaOf(dial.code, next) ?? (next.length > 2 && !dial.main ? dials.find((d) => d.main && d.code === dial.code)?.country : undefined));
    send(area && (!countries || countries.includes(area)) ? area : dial.country, next);
  };

  return (
    <>
    <div
      className={cx('cr-phone-field cr-input', className)}
      data-disabled={disabled || undefined}
      data-done={done || undefined}
      aria-invalid={given['aria-invalid']}
      data-stray={stray || (plus && !value) || undefined}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && !open && setLeft(true)}
    >
      <Popover
        open={open}
        onOpenChange={setOpen}
        align="start"
        width={290}
        aria-label={countryLabel}
        className="cr-phone-field__panel"
        trigger={
          <button type="button" className="cr-phone-field__country" disabled={disabled} aria-label={`${countryLabel}: ${nameOf(dial.country, locale)} +${dial.code}`}>
            <Flag key={dial.country} country={dial.country} />
            <ChevronDownIcon />
          </button>
        }
      >
        {(close) => (
          <Countries
            current={dial.country}
            locale={locale}
            preferred={preferred}
            only={countries}
            searchLabel={searchLabel}
            label={countryLabel}
            emptyMessage={emptyMessage}
            onPick={(country) => {
              picked.current = true;
              send(country, digits);
              close();
              // Now the number itself.
              setTimeout(() => input.current?.focus());
            }}
          />
        )}
      </Popover>
      {!stray && !(plus && !value) && (
        <span key={dial.code} className="cr-phone-field__code" aria-hidden="true">
          +{dial.code}
        </span>
      )}
      <span className="cr-phone-field__number">
        <span className="cr-phone-field__rest" aria-hidden="true">
          {!stray && !plus && (
            <>
              <i>{text}</i>
              {rest(dial, digits)}
            </>
          )}
        </span>
        <input
          ref={input}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          disabled={disabled}
          {...given}
          value={text}
          onChange={(e) => change(e.currentTarget.value, e.currentTarget.selectionStart ?? e.currentTarget.value.length)}
        />
      </span>
      {done && (
        <span className="cr-phone-field__done" aria-hidden="true">
          <CheckIcon />
        </span>
      )}
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
    {note}
    </>
  );
}

function nameOf(country: string, locale: string) {
  try {
    return new Intl.DisplayNames(locale, { type: 'region' }).of(country) ?? country;
  } catch {
    return country;
  }
}

interface CountriesProps {
  current: string;
  locale: string;
  preferred?: string[];
  only?: string[];
  label: string;
  searchLabel: string;
  emptyMessage: string;
  onPick: (country: string) => void;
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function Countries({ current, locale, preferred, only, label, searchLabel, emptyMessage, onPick }: CountriesProps) {
  const [query, setQuery] = useState('');
  const all = useMemo(() => {
    const names = dials.filter((d) => !only || only.includes(d.country)).map((d) => ({ ...d, key: d.country, name: nameOf(d.country, locale) }));
    const first = preferred ?? [];
    const rank = (c: string) => (first.includes(c) ? first.indexOf(c) : first.length);
    return names.sort((a, b) => rank(a.country) - rank(b.country) || a.name.localeCompare(b.name, locale));
  }, [locale, only, preferred]);
  const items = useMemo(() => {
    const q = plain(query.trim()).replace(/^\+|^00/, '');
    if (!q) return all;
    const hits = all.filter((d) => plain(d.name).includes(q) || d.code.startsWith(q) || d.country.toLowerCase() === q);
    // What starts with the words you typed comes first.
    return hits.sort((a, b) => Number(plain(b.name).startsWith(q)) - Number(plain(a.name).startsWith(q)));
  }, [all, query]);
  const list = useListbox(items, true, (d) => onPick(d.country), undefined, query.trim() ? undefined : current);
  const box = useRef<HTMLUListElement | null>(null);
  const ref = useGlide<HTMLUListElement>('[data-active]', box, 0.6);

  // It opens at the country it has, in the middle of the list.
  useLayoutEffect(() => {
    const el = box.current;
    const row = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el && row) el.scrollTop = row.offsetTop - (el.clientHeight - row.offsetHeight) / 2;
  }, []);

  return (
    <>
      <div className="cr-phone-field__search">
        <SearchIcon />
        <input
          role="combobox"
          aria-expanded
          aria-controls={list.listId}
          aria-autocomplete="list"
          aria-activedescendant={list.activeDescendant}
          aria-label={searchLabel}
          placeholder={searchLabel}
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
          onKeyDown={(e) => list.onKeyDown(e, () => {})}
        />
      </div>
      <ul ref={ref} id={list.listId} role="listbox" aria-label={label} className="cr-phone-field__list cr-list">
        {items.map((d, i) => (
          // Reached from the keyboard through the search field.
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events
          <li key={d.country} id={list.optionId(i)} role="option" aria-selected={d.country === current} data-active={i === list.active || undefined} onMouseMove={() => i !== list.active && list.setActive(i)} onClick={() => onPick(d.country)}>
            <Flag country={d.country} />
            <span>{d.name}</span>
            <small>+{d.code}</small>
          </li>
        ))}
        {!items.length && (
          <li role="presentation" className="cr-phone-field__empty">
            {emptyMessage}
          </li>
        )}
      </ul>
    </>
  );
}
