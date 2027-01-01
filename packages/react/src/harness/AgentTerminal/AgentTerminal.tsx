'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { LiveRegion } from '../../internal/LiveRegion';
import { duration } from '../../internal/motion';
import './AgentTerminal.css';

export interface TerminalLine {
  text: string;
  tone?: 'good' | 'bad' | 'dim';
}

export interface TerminalCommand {
  id: string;
  /** What the agent typed. */
  command: string;
  /** What came back so far. Pass more lines as they come. */
  output?: readonly (string | TerminalLine)[];
  status: 'running' | 'done' | 'failed';
  /** How it ended, in a few words: "128 passed". Shown once it is folded up. */
  summary?: string;
}

export interface AgentTerminalProps {
  /** Oldest first. The last one is open; the ones before it fold up into a line each. */
  commands: TerminalCommand[];
  /** Whose terminal it is, or where it runs. */
  title: ReactNode;
  /** Right of the title, such as a button to take over. */
  actions?: ReactNode;
  /** Accessible name. Default "Terminal". */
  label?: string;
  /** Height in pixels. Default 340. */
  height?: number | string;
  className?: string;
}

const lineOf = (line: string | TerminalLine): TerminalLine => (typeof line === 'string' ? { text: line } : line);

/** The command as it is typed, one letter after the other. Read out whole. */
function Typed({ text, live }: { text: string; live: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [typing] = useState(live);
  useEffect(() => {
    const el = ref.current;
    if (!el || !typing || !duration(el)) return;
    const letters = el.children;
    const pace = Math.min(28, 620 / text.length);
    let frame = 0;
    const from = performance.now();
    for (const letter of letters) (letter as HTMLElement).style.visibility = 'hidden';
    let shown = 0;
    const step = (now: number) => {
      const to = Math.min(letters.length, Math.floor((now - from) / pace));
      for (; shown < to; shown++) (letters[shown] as HTMLElement).style.visibility = '';
      if (shown < letters.length) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      for (const letter of letters) (letter as HTMLElement).style.visibility = '';
    };
  }, [text, typing]);
  if (!typing) return <span>{text}</span>;
  return (
    <>
      <span className="cr-visually-hidden">{text}</span>
      <span ref={ref} aria-hidden="true">
        {[...text].map((letter, i) => <i key={i}>{letter}</i>)}
      </span>
    </>
  );
}

/**
 * The terminal an agent works in. What is running streams in; what is finished folds up into one line, with how it
 * ended beside it. Press a line to unfold it again.
 */
export function AgentTerminal({ commands, title, actions, label = 'Terminal', height = 340, className }: AgentTerminalProps) {
  const [turned, setTurned] = useState<Record<string, boolean>>({});
  // Only what arrives while we watch is typed out.
  const [before] = useState(() => new Set(commands.map((c) => c.id)));
  const last = commands[commands.length - 1];
  const ended = last && last.status !== 'running' ? `${last.command}: ${last.summary ?? (last.status === 'failed' ? 'failed' : 'done')}` : '';
  return (
    <section className={cx('cr-agentterminal cr-ink', className)} aria-label={label} style={{ height }}>
      <header>
        <span className="cr-agentterminal__title">{title}</span>
        {actions}
      </header>
      {/* A region that scrolls has to be reachable by keyboard. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="cr-agentterminal__screen" role="region" aria-label={`${label} output`} tabIndex={0}>
        <ol>
          {commands.map((c) => {
            const lines = (c.output ?? []).map(lineOf);
            const open = turned[c.id] ?? c === last;
            return (
              <li key={c.id} data-status={c.status} data-open={open || undefined}>
                <button type="button" aria-expanded={open} onClick={() => setTurned({ ...turned, [c.id]: !open })}>
                  <span className="cr-agentterminal__prompt" aria-hidden="true">❯</span>
                  <span className="cr-agentterminal__command">
                    <Typed text={c.command} live={!before.has(c.id)} />
                    {c.status === 'running' && <span className="cr-agentterminal__caret" aria-hidden="true" />}
                  </span>
                  {!open && lines.length > 0 && <span className="cr-agentterminal__lines">{lines.length} {lines.length === 1 ? 'line' : 'lines'}</span>}
                  <span className="cr-agentterminal__end">{c.status === 'running' ? <span className="cr-visually-hidden">running</span> : c.summary ?? (c.status === 'failed' ? 'failed' : 'done')}</span>
                </button>
                <div className="cr-agentterminal__output" aria-hidden={!open || undefined}>
                  {lines.map((line, i) => (
                    <div key={i} className="cr-agentterminal__line" data-tone={line.tone} style={{ '--cr-agentterminal-i': Math.min(lines.length - 1 - i, 12) } as CSSProperties}>
                      <span>{line.text || ' '}</span>
                    </div>
                  ))}
                </div>
              </li>
            );
          })}
          {!last && (
            <li className="cr-agentterminal__ready">
              <span className="cr-agentterminal__prompt" aria-hidden="true">❯</span>
              <span className="cr-agentterminal__caret" aria-hidden="true" />
              <span className="cr-visually-hidden">Nothing run yet</span>
            </li>
          )}
        </ol>
      </div>
      <LiveRegion message={ended} />
    </section>
  );
}
