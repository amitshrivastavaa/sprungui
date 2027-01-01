'use client';

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { arrive, clamp, drag, settle, spring, useFrames, useHeld } from '../../internal/object.motion';
import '../../internal/object.hues.css';
import './CompareSlider.css';

export interface CompareSliderProps {
  /** On the left. It sets the size. */
  before: ReactNode;
  /** On the right, in the same size. */
  after: ReactNode;
  /** Small names in the corners. */
  names?: [before: ReactNode, after: ReactNode];
  /** Where the edge is, from 0 to 100. Leave it out to let the component keep it. */
  value?: number;
  onValueChange?: (value: number) => void;
  /** What is compared, for screen readers. */
  label: string;
  className?: string;
}

const POINTS = 24;

/** Two versions with an edge between them that you pull across. The edge is soft: it bends behind your hand and swings straight. */
export function CompareSlider({ before, after, names, value, onValueChange, label, className }: CompareSliderProps) {
  const [now, setNow] = useHeld(value, 50, onValueChange);
  const rootRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const edgeRef = useRef<SVGPathElement>(null);
  const handleRef = useRef<HTMLSpanElement>(null);
  // The handle leads, and the ends of the edge follow it.
  const move = useRef({ hand: spring(now), ends: spring(now), y: spring(0.5), held: false });

  const wake = useFrames(rootRef, (dt, still) => {
    const m = move.current;
    const { offsetWidth: w, offsetHeight: h } = rootRef.current!;
    let busy = m.held;
    if (still) {
      arrive(m.hand);
      m.ends.to = m.hand.at;
      arrive(m.ends);
      arrive(m.y);
    } else {
      busy = settle(m.hand, m.held ? 32 : 4.6, dt, 0.02) || busy;
      m.ends.to = m.hand.at;
      busy = settle(m.ends, 10, dt, 0.02) || busy;
      busy = settle(m.y, 14, dt) || busy;
    }
    const bow = clamp(m.hand.at - m.ends.at, -16, 16);
    let line = '';
    const shape: string[] = [];
    for (let i = 0; i <= POINTS; i++) {
      const v = i / POINTS;
      const near = Math.exp(-(((v - m.y.at) / 0.3) ** 2));
      const x = clamp(m.hand.at - bow * (1 - near), 0, 100);
      shape.push(`${x.toFixed(2)}% ${(v * 100).toFixed(2)}%`);
      line += `${i ? 'L' : 'M'}${((x / 100) * w).toFixed(2)} ${(v * h).toFixed(2)}`;
    }
    afterRef.current!.style.clipPath = `polygon(${shape.join(', ')}, 100% 100%, 100% 0%)`;
    edgeRef.current!.setAttribute('d', line);
    handleRef.current!.style.transform = `translate(${(m.hand.at / 100) * w - 24}px, ${m.y.at * h - 24}px)`;
    return busy;
  });

  useEffect(() => {
    const m = move.current;
    if (!m.held) m.hand.to = now;
    wake();
  }, [now, wake]);

  const grab = (e: PointerEvent<HTMLElement>) => {
    const m = move.current;
    const box = rootRef.current!.getBoundingClientRect();
    const place = (p: { clientX: number; clientY: number }) => {
      m.hand.to = clamp(((p.clientX - box.left) / box.width) * 100, 0, 100);
      m.y.to = clamp((p.clientY - box.top) / box.height, 0.12, 0.88);
      wake();
    };
    drag(e, {
      move: (_, __, ev) => {
        m.held = true;
        place(ev);
      },
      end: (_, __, moved) => {
        m.held = false;
        m.y.to = 0.5;
        if (!moved) place(e);
        setNow(Math.round(m.hand.to));
        wake();
      },
    });
  };

  return (
    <div ref={rootRef} className={cx('cr-compare', className)} onPointerDown={grab}>
      <div className="cr-compare__side">
        {before}
        {names && <span className="cr-compare__name">{names[0]}</span>}
      </div>
      <div ref={afterRef} className="cr-compare__side" data-after="">
        {after}
        {names && (
          <span className="cr-compare__name" data-after="">
            {names[1]}
          </span>
        )}
      </div>
      <svg className="cr-compare__edge" aria-hidden="true">
        <path ref={edgeRef} />
      </svg>
      <input className="cr-compare__input" type="range" min={0} max={100} value={now} aria-label={label} onChange={(e) => setNow(Number(e.currentTarget.value))} />
      <span ref={handleRef} className="cr-compare__handle" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
        </svg>
      </span>
    </div>
  );
}
