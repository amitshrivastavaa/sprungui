'use client';

import { Children, Fragment, isValidElement, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { inert } from '../../internal/inert';
import { duration } from '../../internal/motion';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import './ResizablePanels.css';

export interface ResizablePanelProps {
  /** What is in it, such as "Files". The handle beside it is called "Resize Files". */
  label: string;
  /** Its share in percent. Panels without one share what is left. */
  defaultSize?: number;
  /** The least it can be, in percent. Default 10. */
  min?: number;
  /** The least it can be in pixels, for what breaks when it gets narrower. The larger of the two counts. */
  minPixels?: number;
  max?: number;
  /** Pulled to less than half its least, it closes. Enter on its handle does it too. */
  collapsible?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** One part of `ResizablePanels`. */
export function ResizablePanel({ children, className, style }: ResizablePanelProps) {
  return (
    <div className={cx('cr-resizable-panels__panel', className)} style={style}>
      {children}
    </div>
  );
}

export interface ResizablePanelsProps {
  /** Two or more `ResizablePanel`. */
  children: ReactNode;
  /** `row` puts them beside each other, `column` under each other. Default `row`. */
  direction?: 'row' | 'column';
  /** The share of each panel in percent, if you want to hold it. */
  sizes?: number[];
  onSizesChange?: (sizes: number[]) => void;
  /** Keeps the sizes in this browser under this name. */
  storageKey?: string;
  /** What a handle is called. Default "Resize" and the panel's label. */
  handleLabel?: (panel: string) => string;
  className?: string;
}

/** Fills in the sizes that were not given, so that they add up to 100. */
function start(panels: ResizablePanelProps[]) {
  const given = panels.reduce((sum, p) => sum + (p.defaultSize ?? 0), 0);
  const open = panels.filter((p) => p.defaultSize === undefined).length;
  const sizes = panels.map((p) => p.defaultSize ?? Math.max(0, 100 - given) / open);
  const total = sizes.reduce((a, b) => a + b, 0) || 1;
  return sizes.map((s) => (s / total) * 100);
}

const REACH = 34;

/** The line between two panels, bent sideways by `by` pixels around `at`. */
const line = (length: number, at: number, by: number) => {
  const half = Math.min(90, length / 2);
  const p = Math.min(Math.max(at, 0), length);
  return `M${REACH} 0V${p - half}C${REACH} ${p - half * 0.45} ${REACH + by} ${p - half * 0.4} ${REACH + by} ${p}S${REACH} ${p + half * 0.45} ${REACH} ${p + half}V${length}`;
};

/** Every edge on the page, so that two that meet can be pulled together. */
const edges = new Map<Element, { column: boolean; grab: (x: number, y: number) => void; pull: (x: number, y: number) => void; drop: () => void }>();

/** The edges across this one that meet it where the pointer is. */
const crossing = (el: Element, x: number, y: number) =>
  [...edges].flatMap(([other, edge]) => {
    if (other === el || edge.column === edges.get(el)?.column) return [];
    const box = other.getBoundingClientRect();
    return x > box.left - NEAR && x < box.right + NEAR && y > box.top - NEAR && y < box.bottom + NEAR ? [other] : [];
  });
const NEAR = 9;

interface HandleProps {
  name: string;
  controls: string;
  column: boolean;
  now: number;
  min: number;
  max: number;
  onGrab: () => void;
  /** Moves the edge by so many pixels since it was grabbed, and answers how many it could not go. */
  onPull: (px: number) => number;
  onDrop: () => void;
  onKey: (e: KeyboardEvent) => void;
  onReset: () => void;
}

/**
 * The edge between two panels, like a string: it lags behind a quick pull, bends towards the pointer where a panel can
 * give no more, and swings back when it is let go.
 */
function Handle({ name, controls, column, now, min, max, onGrab, onPull, onDrop, onKey, onReset }: HandleProps) {
  const el = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const string = useRef({ at: 0, by: 0, speed: 0, goal: 0, kick: 0, frame: 0, last: 0, from: undefined as number | undefined, scale: 1 });

  const draw = () => {
    const box = el.current;
    const s = string.current;
    if (box) path.current?.setAttribute('d', line(column ? box.offsetWidth : box.offsetHeight, s.at, s.by));
  };
  useEffect(() => {
    const box = el.current;
    const s = string.current;
    if (!box) return;
    draw();
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(draw) : undefined;
    watch?.observe(box);
    return () => {
      watch?.disconnect();
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [column]);

  const swing = () => {
    const s = string.current;
    if (!el.current || !duration(el.current)) {
      s.by = 0;
      return;
    }
    if (s.frame) return;
    s.last = performance.now();
    const step = (time: number) => {
      const dt = Math.min(Math.max(time - s.last, 1), 32) / 1000;
      s.last = time;
      s.kick *= Math.exp(-14 * dt);
      const goal = s.goal + s.kick;
      for (let i = 0; i < 6; i++) {
        s.speed += (520 * (goal - s.by) - 17 * s.speed) * (dt / 6);
        s.by += s.speed * (dt / 6);
      }
      const rest = Math.abs(s.by - goal) < 0.05 && Math.abs(s.speed) < 2 && Math.abs(s.kick) < 0.05;
      if (rest) Object.assign(s, { by: s.goal, speed: 0, kick: 0 });
      draw();
      s.frame = rest ? 0 : requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  };

  const place = (x: number, y: number) => (column ? y : x);
  const before = useRef(0);
  const grab = (x: number, y: number) => {
    const s = string.current;
    const box = el.current!.getBoundingClientRect();
    el.current!.dataset.held = '';
    s.scale = (column ? box.width / el.current!.offsetWidth : box.height / el.current!.offsetHeight) || 1;
    s.at = (column ? x - box.left : y - box.top) / s.scale;
    s.from = place(x, y);
    before.current = s.from;
    onGrab();
  };
  const pull = (x: number, y: number) => {
    const s = string.current;
    if (s.from === undefined) return;
    const box = el.current!.getBoundingClientRect();
    s.at = (column ? x - box.left : y - box.top) / s.scale;
    const over = onPull((place(x, y) - s.from) / s.scale);
    const by = place(x, y) - before.current;
    before.current = place(x, y);
    // Past the end it gives, less and less.
    s.goal = Math.sign(over) * REACH * 0.8 * (1 - Math.exp(-Math.abs(over) / 60));
    // On the way it trails behind the hand.
    if (!over) s.kick = Math.max(-22, Math.min(22, s.kick - by * 0.8));
    swing();
  };
  const drop = () => {
    const s = string.current;
    if (s.from === undefined) return;
    s.from = undefined;
    s.goal = 0;
    delete el.current?.dataset.held;
    swing();
    onDrop();
  };
  useEffect(() => {
    const own = el.current!;
    edges.set(own, { column, grab, pull, drop });
    return () => void edges.delete(own);
  });

  /** The edges that go along, as they meet this one where it was taken. */
  const along = useRef<Element[]>([]);
  const meet = (others: Element[]) => {
    for (const other of along.current) if (!others.includes(other)) delete (other as HTMLElement).dataset.met;
    for (const other of others) (other as HTMLElement).dataset.met = '';
    if (others.length) el.current!.dataset.met = '';
    else delete el.current!.dataset.met;
    along.current = others;
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    meet(crossing(e.currentTarget, e.clientX, e.clientY));
    for (const edge of [e.currentTarget, ...along.current]) edges.get(edge)?.grab(e.clientX, e.clientY);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (string.current.from === undefined) {
      if (e.pointerType === 'mouse') meet(crossing(e.currentTarget, e.clientX, e.clientY));
      return;
    }
    for (const edge of [e.currentTarget, ...along.current]) edges.get(edge)?.pull(e.clientX, e.clientY);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (string.current.from === undefined) return;
    for (const edge of [e.currentTarget, ...along.current]) edges.get(edge)?.drop();
    meet([]);
  };

  return (
    // A separator with a value is a control: it takes the focus, and arrow keys move it.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={el}
      role="separator"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      aria-label={name}
      aria-controls={controls}
      aria-orientation={column ? 'horizontal' : 'vertical'}
      aria-valuenow={Math.round(now)}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(max)}
      className="cr-resizable-panels__handle"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={() => string.current.from === undefined && meet([])}
      onLostPointerCapture={up}
      onDoubleClick={onReset}
      onKeyDown={onKey}
    >
      <svg aria-hidden="true">
        <path ref={path} />
      </svg>
      <span aria-hidden="true" />
    </div>
  );
}

/**
 * Panels with an edge to pull between them. The edge is a string: it bends where a panel can give no more. Double-click it
 * to go back to the start, and take two where they meet to pull both. Arrow keys move it, and Enter closes a panel that can close.
 */
export function ResizablePanels({ children, direction = 'row', sizes: asked, onSizesChange, storageKey, handleLabel = (panel) => `Resize ${panel}`, className }: ResizablePanelsProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const panels = Children.toArray(children).filter((c): c is ReactElement<ResizablePanelProps> => isValidElement(c));
  const props = panels.map((p) => p.props);
  const [own, setOwn] = useState(() => start(props));
  const known = asked ?? own;
  const sizes = known.length === panels.length ? known : start(props);
  const grabbed = useRef({ sizes, px: 1 });
  /** What a closed panel measured before. */
  const open = useRef<Record<number, number>>({});
  const column = direction === 'column';

  // Read before the first paint, but not while rendering: the server can't know it.
  useLayoutEffect(() => {
    if (!storageKey || asked) return;
    try {
      const kept = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as unknown;
      if (Array.isArray(kept) && kept.length === panels.length && kept.every((n) => typeof n === 'number' && n >= 0) && Math.abs(kept.reduce((a: number, b: number) => a + b, 0) - 100) < 1) setOwn(kept as number[]);
    } catch {
      // Not readable: it starts as if there were nothing.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const send = (next: number[]) => {
    if (!asked) setOwn(next);
    onSizesChange?.(next);
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // No room, or not allowed.
    }
  };

  /** How large the panels are on the screen, where a least in pixels may have changed the shares. */
  const measure = () => {
    const cells = ([...(root.current?.children ?? [])] as HTMLElement[]).filter((c) => c.matches('.cr-resizable-panels__cell')).map((c) => (column ? c.offsetHeight : c.offsetWidth));
    const px = cells.reduce((a, b) => a + b, 0);
    return px && props.some((p) => p.minPixels) ? { sizes: cells.map((c) => (c / px) * 100), px } : { sizes, px: px || 1 };
  };
  const least = (i: number) => Math.max(props[i]?.min ?? 10, ((props[i]?.minPixels ?? 0) / grabbed.current.px) * 100);
  const most = (i: number) => props[i]?.max ?? 100;

  /** The sizes with the edge after panel `i` moved by `by` percent, as far as its two panels allow. */
  const moved = (from: number[], i: number, by: number) => {
    const both = from[i]! + from[i + 1]!;
    let a = from[i]! + by;
    const can = (n: number) => props[n]?.collapsible;
    if (can(i) && a < least(i) / 2) a = 0;
    else if (can(i + 1) && both - a < least(i + 1) / 2) a = both;
    else a = Math.min(Math.max(a, least(i), both - most(i + 1)), most(i), both - least(i + 1));
    const next = [...from];
    next[i] = a;
    next[i + 1] = both - a;
    return next;
  };

  const remember = (i: number) => {
    if (sizes[i]! > 0) open.current[i] = sizes[i]!;
  };
  const toggle = (i: number) => {
    const n = props[i]?.collapsible ? i : props[i + 1]?.collapsible ? i + 1 : -1;
    if (n < 0) return;
    grabbed.current = measure();
    const { sizes } = grabbed.current;
    const other = n === i ? i + 1 : i;
    const both = sizes[i]! + sizes[i + 1]!;
    const next = [...sizes];
    if (sizes[n]) {
      remember(n);
      next[n] = 0;
    } else next[n] = Math.min(open.current[n] ?? Math.max(props[n]?.defaultSize ?? 0, least(n)), both - least(other));
    next[other] = both - next[n]!;
    send(next);
  };

  const keys = (e: KeyboardEvent, i: number) => {
    grabbed.current = measure();
    const { sizes } = grabbed.current;
    const by = e.shiftKey ? 10 : 2;
    const jump = 1000;
    const back = column ? 'ArrowUp' : 'ArrowLeft';
    const on = column ? 'ArrowDown' : 'ArrowRight';
    if (e.key === 'Enter') {
      e.preventDefault();
      toggle(i);
      return;
    }
    const step = { [back]: -by, [on]: by, Home: -jump, End: jump }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    // From closed, a step opens it to its least.
    let next = moved(sizes, i, step);
    if (sizes[i] === 0 && step > 0) next = moved(sizes, i, Math.max(step, least(i)));
    else if (sizes[i + 1] === 0 && step < 0) next = moved(sizes, i, Math.min(step, -least(i + 1)));
    // Otherwise the keys stop at the least, and Enter closes it.
    else if (next[i] === 0 || next[i + 1] === 0) {
      const both = sizes[i]! + sizes[i + 1]!;
      next = [...sizes];
      next[i] = step < 0 ? least(i) : both - least(i + 1);
      next[i + 1] = both - next[i];
    }
    if (next[i] !== sizes[i]) send(next);
  };

  return (
    <div ref={root} className={cx('cr-resizable-panels', className)} data-direction={direction}>
      {panels.map((panel, i) => (
        <Fragment key={panel.key ?? i}>
          {/* A closed panel keeps its content as it was, out of reach. */}
          <div id={`${id}-${i}`} className="cr-resizable-panels__cell" style={{ flexGrow: sizes[i], [column ? 'minHeight' : 'minWidth']: sizes[i] ? props[i]?.minPixels : undefined }} data-closed={sizes[i] === 0 || undefined} {...inert(sizes[i] === 0)}>
            {panel}
          </div>
          {i < panels.length - 1 && (
            <Handle
              name={handleLabel(props[i]!.label)}
              controls={`${id}-${i}`}
              column={column}
              now={sizes[i]!}
              min={props[i]?.collapsible ? 0 : (props[i]?.min ?? 10)}
              max={Math.min(most(i), sizes[i]! + sizes[i + 1]! - (props[i + 1]?.collapsible ? 0 : (props[i + 1]?.min ?? 10)))}
              onGrab={() => {
                const box = root.current!;
                grabbed.current = measure();
                remember(i);
                remember(i + 1);
                box.dataset.pulling = '';
              }}
              onPull={(px) => {
                const { sizes: from, px: whole } = grabbed.current;
                const next = moved(from, i, (px / whole) * 100);
                if (next[i] !== sizes[i]) {
                  // Snapping shut or open is a jump, which may take its time.
                  const snaps = !next[i] !== !sizes[i] || !next[i + 1] !== !sizes[i + 1];
                  if (snaps) {
                    delete root.current!.dataset.pulling;
                    setTimeout(() => root.current?.querySelector('[data-held]') && (root.current.dataset.pulling = ''), 220);
                  }
                  send(next);
                }
                return px - ((next[i]! - from[i]!) / 100) * whole;
              }}
              onDrop={() => delete root.current?.dataset.pulling}
              onKey={(e) => keys(e, i)}
              onReset={() => send(start(props))}
            />
          )}
        </Fragment>
      ))}
    </div>
  );
}
