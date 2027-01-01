'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '../../internal/cx';
import { useValue } from '../../internal/form.useValue';
import { SearchIcon } from '../../internal/icons';
import { duration, pull } from '../../internal/motion';
import { useGlide } from '../../internal/useGlide';
import './EmojiPicker.css';

export interface EmojiPickerProps {
  onPick: (emoji: string, details: { name: string }) => void;
  /** Emoji shown first, newest first. Keep them yourself to have them again next time. */
  recent?: string[];
  /** The skin tone, from 0 for the plain yellow to 5 for the darkest. */
  tone?: number;
  defaultTone?: number;
  onToneChange?: (tone: number) => void;
  /** Emoji in a row. Default 8. */
  columns?: number;
  /** Rows to see at once. Default 6. */
  rows?: number;
  /** Your own words, for another language. */
  labels?: Partial<typeof english>;
  className?: string;
}

const english = {
  picker: 'Emoji',
  search: 'Search emoji',
  empty: 'No emoji found',
  recent: 'Recent',
  results: 'Results',
  tone: 'Skin tone',
  tones: ['No tone', 'Light', 'Medium light', 'Medium', 'Medium dark', 'Dark'],
  idle: 'Pick one',
};

interface Emoji {
  emoji: string;
  name: string;
  toned: boolean;
  /** Name and other words, for the search. */
  words: string;
  /** What people call it in chats. */
  nick: string;
}

type Row = { title: string; id: string } | { cells: Emoji[]; key: string };

type Group = { name: string; list: Emoji[] };
let known: Group[] | undefined;
let coming: Promise<Group[]> | undefined;
/** The list is long, so it comes by itself when the first picker is drawn, and doesn't weigh on the page before. */
const load = () =>
  (coming ??= import('../../internal/emoji.data').then(({ groups, nicknames }) => {
    const nicks = new Map(nicknames.split('|').map((line) => [line.slice(0, line.indexOf(' ')), `${line.slice(line.indexOf(' '))} `]));
    return (known = groups.map(([name, lines]) => ({
      name,
      list: lines.split('\n').map((line) => {
        const [emoji = '', title = '', words = ''] = line.split('|');
        const face = emoji.replace(/^\+/, '');
        const nick = nicks.get(face) ?? '';
        return { emoji: face, toned: emoji.startsWith('+'), name: title, nick, words: ` ${title} ${words}${nick}`.toLowerCase().replace(/-(?=\p{L})/gu, ' ') };
      }),
    })));
  }));

const SIZE = 40;
const TITLE = 32;

/** The emoji in a skin tone: the modifier goes behind each person or hand. */
const dye = (e: Emoji, tone: number) => (tone && e.toned ? e.emoji.replace(/(\p{Emoji_Modifier_Base})\uFE0F?/gu, `$1${String.fromCodePoint(0x1f3fa + tone)}`) : e.emoji);

/** The groups, each with a face for its button at the top. */
const faces = [['Smileys', '😀'], ['People', '👋'], ['Animals and nature', '🌿'], ['Food and drink', '🍓'], ['Travel and places', '⛵️'], ['Activities', '🎨'], ['Objects', '💡'], ['Symbols', '❤️'], ['Flags', '🏁']] as const;

/**
 * Every emoji, with a search that knows what people call them, skin tones and the recent ones. The one under the pointer
 * swells and its neighbours make room. Put it in a `Popover`, or on the page.
 */
export function EmojiPicker({ onPick, recent, tone: askedTone, defaultTone = 0, onToneChange, columns = 8, rows: seen = 6, labels, className }: EmojiPickerProps) {
  const say = { ...english, ...labels };
  const id = useId();
  const [query, setQuery] = useState('');
  const [tone, setTone] = useValue(askedTone, defaultTone, onToneChange);
  const [toning, setToning] = useState(false);
  const [top, setTop] = useState(0);
  const [at, setAt] = useState<[row: number, col: number]>();
  const [over, setOver] = useState<Emoji>();
  const [all, setAll] = useState(known);
  const view = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const tabs = useGlide<HTMLDivElement>('[data-active]', undefined, 0.8);
  const height = seen * SIZE + TITLE;

  useEffect(() => {
    let here = true;
    if (!all)
      load().then(
        (list) => here && setAll(list),
        // Without a connection it is asked for again by the next picker.
        () => (coming = undefined),
      );
    return () => {
      here = false;
    };
  }, [all]);

  const rows = useMemo<Row[]>(() => {
    if (!all) return [];
    const lay = (title: string, key: string, list: Emoji[]): Row[] => {
      const out: Row[] = [{ title, id: key }];
      for (let i = 0; i < list.length; i += columns) out.push({ cells: list.slice(i, i + columns), key: `${key}-${i}` });
      return out;
    };
    // :heart_eyes: is how it is written in chats.
    const asked = query.trim().toLowerCase().replace(/^:|:$/g, '').replace(/_|-(?=\p{L})/gu, ' ');
    const words = asked.split(/\s+/).filter(Boolean);
    if (words.length) {
      const flat = all.flatMap((g) => g.list);
      const hits = flat.filter((e) => words.every((w) => e.words.includes(` ${w}`)) || e.emoji === query.trim());
      // Its very name comes first, then what people call it, then names with the word in them, and then what it is known by:
      // "fire" is the fire before a heart on fire, "lol" is 😂 before a lollipop.
      const rank = (e: Emoji) => {
        const title = ` ${e.name.toLowerCase().replace(/-(?=\p{L})/gu, ' ')} `;
        if (title.trim() === asked) return 4;
        if (e.nick.includes(` ${asked} `)) return 3;
        return words.every((w) => [' ', 's ', 'ing ', 'ed '].some((end) => title.includes(` ${w}${end}`))) ? 2 : words.every((w) => `${e.words} `.includes(` ${w} `)) ? 1 : 0;
      };
      hits.sort((a, b) => rank(b) - rank(a));
      return hits.length ? lay(say.results, 'results', hits) : [];
    }
    const bare = (s: string) => s.replace(/\p{Emoji_Modifier}|\uFE0F/gu, '');
    const flat = recent?.length ? all.flatMap((g) => g.list) : [];
    const latest = (recent ?? []).flatMap((r) => flat.find((e) => bare(e.emoji) === bare(r)) ?? []).slice(0, columns * 2);
    return [...(latest.length ? lay(say.recent, 'recent', latest) : []), ...all.flatMap((g) => lay(g.name, g.name, g.list))];
  }, [all, query, columns, recent, say.results, say.recent]);

  const { tops, total } = useMemo(() => {
    let y = 0;
    const list = rows.map((row) => {
      const now = y;
      y += 'title' in row ? TITLE : SIZE;
      return now;
    });
    return { tops: list, total: y };
  }, [rows]);

  // Only the rows in sight are drawn, and one more on either side.
  const visible = rows.map((row, i) => ({ row, i, y: tops[i]! })).filter(({ y }) => y > top - SIZE * 2 && y < top + height + SIZE);
  const current = rows.filter((row, i) => 'title' in row && tops[i]! <= top + 4).at(-1);
  const currentId = current && 'title' in current ? current.id : undefined;

  // The title of the group stays at the top until the next one pushes it out.
  const nextTitle = rows.findIndex((row, i) => 'title' in row && tops[i]! > top + 4);
  const push = nextTitle < 0 ? 0 : Math.min(0, tops[nextTitle]! - top - TITLE);

  const jump = (y: number) => {
    if (view.current) view.current.scrollTop = y;
    setTop(y);
  };

  // The focus follows once the row it goes to is drawn.
  useEffect(() => {
    if (at) view.current?.querySelector<HTMLElement>(`[data-at="${at.join('-')}"]`)?.focus({ preventScroll: true });
  }, [at]);

  const goTo = (row: number, col: number) => {
    const cells = rows[row] as { cells: Emoji[] };
    const y = tops[row]!;
    // Its title comes along, if it is the first of its group.
    if (y - TITLE < top) jump(Math.max(0, y - TITLE));
    else if (y + SIZE > top + height) jump(y + SIZE - height);
    setAt([row, Math.min(col, cells.cells.length - 1)]);
  };
  const nextRow = (from: number, by: 1 | -1) => {
    for (let r = from + by; r >= 0 && r < rows.length; r += by) if ('cells' in rows[r]!) return r;
    return -1;
  };

  const pick = (e: Emoji, from?: HTMLElement) => {
    const ms = from && typeof from.animate === 'function' ? duration(from) : 0;
    // A small hop says that it was taken.
    if (ms) from!.animate({ transform: ['translateY(0) scale(1.1, 0.82)', 'translateY(-13px) scale(1.35)', 'translateY(0) scale(1.2, 0.95)', getComputedStyle(from!).transform] }, { duration: ms * 2, easing: pull });
    onPick(dye(e, tone), { name: e.name });
  };

  const keys = (e: KeyboardEvent, row: number, col: number) => {
    const { cells } = rows[row] as { cells: Emoji[] };
    const down = nextRow(row, 1);
    const up = nextRow(row, -1);
    const moves: Record<string, () => void> = {
      ArrowRight: () => (col < cells.length - 1 ? goTo(row, col + 1) : down >= 0 && goTo(down, 0)),
      ArrowLeft: () => (col ? goTo(row, col - 1) : up >= 0 && goTo(up, columns)),
      ArrowDown: () => down >= 0 && goTo(down, col),
      ArrowUp: () => {
        if (up >= 0) return goTo(up, col);
        setAt(undefined);
        jump(0);
        search.current?.focus();
      },
      Home: () => goTo(row, 0),
      End: () => goTo(row, columns),
    };
    if (moves[e.key]) {
      e.preventDefault();
      moves[e.key]!();
    } else if (e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Typing goes on in the search.
      search.current?.focus();
    }
  };

  const firstRow = nextRow(-1, 1);
  // Enter in the search picks the first one found, so that is the one to show.
  const hit = query.trim() && !at && rows[firstRow] && 'cells' in rows[firstRow]! ? rows[firstRow].cells[0] : undefined;
  const shown = over ?? hit;
  const entry = at && rows[at[0]] && 'cells' in rows[at[0]]! ? at : [firstRow, 0];

  return (
    <div role="group" aria-label={say.picker} className={cx('cr-emoji-picker', className)} style={{ width: columns * SIZE + 16 }}>
      <label className="cr-emoji-picker__search">
        <SearchIcon />
        <input
          ref={search}
          type="search"
          aria-label={say.search}
          placeholder={say.search}
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.currentTarget.value);
            setAt(undefined);
            setOver(undefined);
            jump(0);
          }}
          onKeyDown={(e) => {
            const first = rows[firstRow];
            if (e.nativeEvent.isComposing || !first || !('cells' in first)) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              goTo(firstRow, 0);
            } else if (e.key === 'Enter' && query.trim()) {
              e.preventDefault();
              pick(first.cells[0]!);
            }
          }}
        />
      </label>
      <div ref={tabs} className="cr-emoji-picker__groups cr-list" data-off={!!query.trim() || undefined}>
        {faces.map(([name, face]) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            title={name}
            data-active={(!query.trim() && name === currentId) || undefined}
            onClick={() => {
              setQuery('');
              setAt(undefined);
              // The list without a search is drawn in the next frame.
              requestAnimationFrame(() => {
                const title = view.current?.querySelector<HTMLElement>('[data-tops]')?.dataset.tops;
                const y = title && (JSON.parse(title) as Record<string, number>)[name];
                if (typeof y === 'number') jump(y);
              });
            }}
          >
            {face}
          </button>
        ))}
      </div>
      <div ref={view} className="cr-emoji-picker__view" style={{ height }} onScroll={(e) => setTop(e.currentTarget.scrollTop)} onPointerLeave={() => setOver(undefined)}>
        {current && 'title' in current && (
          <div className="cr-emoji-picker__held" aria-hidden="true">
            <span className="cr-emoji-picker__title" style={{ height: TITLE, transform: `translateY(${push}px)` }}>
              {current.title}
            </span>
          </div>
        )}
        {!all && (
          <div className="cr-emoji-picker__wait" aria-hidden="true" style={{ paddingTop: TITLE }}>
            {Array.from({ length: columns * seen }, (_, i) => (
              <i key={i} style={{ animationDelay: `${((i % columns) + Math.floor(i / columns)) * 60}ms` }} />
            ))}
          </div>
        )}
        <div role="grid" aria-label={say.picker} aria-rowcount={rows.length} className="cr-emoji-picker__grid" style={{ height: total }} data-tops={JSON.stringify(Object.fromEntries(rows.flatMap((row, i) => ('title' in row ? [[row.id, tops[i]]] : []))))}>
          {visible.map(({ row, i, y }) =>
            'title' in row ? (
              <div key={row.id} role="row" aria-rowindex={i + 1} className="cr-emoji-picker__title" style={{ top: y, height: TITLE }}>
                <span role="rowheader">{row.title}</span>
              </div>
            ) : (
              <div key={row.key} role="row" aria-rowindex={i + 1} className="cr-emoji-picker__row" style={{ top: y }}>
                {row.cells.map((e, col) => (
                  <span key={e.emoji} role="gridcell">
                    <button
                      type="button"
                      data-at={`${i}-${col}`}
                      data-hit={e === hit || undefined}
                      tabIndex={entry[0] === i && entry[1] === col ? 0 : -1}
                      aria-label={e.name}
                      onClick={(event) => pick(e, event.currentTarget.firstElementChild as HTMLElement)}
                      onPointerEnter={() => setOver(e)}
                      onFocus={() => setOver(e)}
                      onKeyDown={(event) => keys(event, i, col)}
                    >
                      <span>{dye(e, tone)}</span>
                    </button>
                  </span>
                ))}
              </div>
            ),
          )}
        </div>
        {all && !rows.length && (
          <p className="cr-emoji-picker__empty" role="status">
            {say.empty}
          </p>
        )}
      </div>
      <div className="cr-emoji-picker__foot">
        <span key={shown?.name ?? 'idle'} className="cr-emoji-picker__name" aria-hidden="true">
          {shown ? (
            <>
              <b>{dye(shown, tone)}</b>
              <span>{shown.name}</span>
            </>
          ) : (
            <span data-idle="">{say.idle}</span>
          )}
        </span>
        {/* The hand that is chosen has the focus, not the group. */}
        {/* eslint-disable-next-line jsx-a11y/interactive-supports-focus */}
        <div
          role="radiogroup"
          aria-label={say.tone}
          className="cr-emoji-picker__tones"
          data-open={toning || undefined}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setToning(false)}
          onKeyDown={(e) => {
            const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!by) return;
            e.preventDefault();
            const next = (tone + by + 6) % 6;
            setToning(true);
            setTone(next);
            (e.currentTarget.children[next] as HTMLElement).focus();
          }}
        >
          {say.tones.map((label, i) => (
            <button
              key={label}
              id={`${id}-${i}`}
              type="button"
              role="radio"
              aria-checked={tone === i}
              aria-label={label}
              tabIndex={tone === i ? 0 : -1}
              onClick={() => {
                if (toning) setTone(i);
                setToning(!toning);
              }}
            >
              {i ? `✋${String.fromCodePoint(0x1f3fa + i)}` : '✋'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
