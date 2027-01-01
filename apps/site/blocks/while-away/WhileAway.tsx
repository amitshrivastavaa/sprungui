'use client';

import { useState } from 'react';
import { Avatar, Button } from '@sprungui/react';
import { Alert, Check, Clock } from '@/components/sprungui/blocks/kit/icons';
import { Panel } from '@/components/sprungui/blocks/kit/Panel';
import './WhileAway.css';

export interface AwayEvent {
  id: string;
  /** Minutes after you left. */
  at: number;
  agent: string;
  /** What happened, as a sentence without the agent's name: "opened a pull request for the rate limiter". */
  text: string;
  /** `needs-you` stays open until you act; `stopped` means the agent gave up or hit a limit. */
  kind: 'done' | 'needs-you' | 'stopped';
  /** The button on a `needs-you` event: "Review 3 files". */
  action?: string;
}

export interface WhileAwayProps {
  /** When you left, as minutes after midnight. */
  leftAt: number;
  /** How long you were away, in minutes. */
  minutes: number;
  events: AwayEvent[];
  /** What the agents spent in that time, already formatted. */
  spent?: string;
  onAction?: (event: AwayEvent) => void;
}

const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.round(minutes) % 60).padStart(2, '0')}`;
const length = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const icons = { done: Check, 'needs-you': Clock, stopped: Alert };
const words = { done: 'Finished', 'needs-you': 'Needs you', stopped: 'Stopped' };

/** The first thing to see after time away: what is waiting for you, then what the agents did, on one line of time. */
export function WhileAway({ leftAt, minutes, events, spent, onAction }: WhileAwayProps) {
  const [active, setActive] = useState<string>();
  const sorted = [...events].sort((a, b) => a.at - b.at);
  const waiting = sorted.filter((e) => e.kind === 'needs-you');
  const rest = sorted.filter((e) => e.kind !== 'needs-you');
  const finished = rest.filter((e) => e.kind === 'done').length;
  const hours = Array.from({ length: Math.floor(minutes / 120) + 1 }, (_, i) => i * 120).filter((m) => m < minutes - 50);

  const row = (e: AwayEvent) => {
    const Icon = icons[e.kind];
    return (
      <li key={e.id} className={`crb-away__row${e.kind === 'needs-you' ? ' cr-ink cr-light' : ''}`} data-kind={e.kind} data-active={active === e.id || undefined} onPointerEnter={() => setActive(e.id)} onPointerLeave={() => setActive(undefined)}>
        <span className="crb-away__icon">
          <Icon />
          <span className="crb-sr">{words[e.kind]}</span>
        </span>
        <Avatar name={e.agent} size="sm" decorative />
        <p>
          <span className="crb-strong">{e.agent}</span> {e.text}
        </p>
        <time className="crb-muted crb-num">{clock(leftAt + e.at)}</time>
        {e.kind === 'needs-you' && (
          <Button size="sm" onClick={() => onAction?.(e)}>
            {e.action ?? 'Open'}
          </Button>
        )}
      </li>
    );
  };

  return (
    <Panel
      title={waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'thing needs' : 'things need'} you` : 'Nothing needs you'}
      summary={`You were away for ${length(minutes)}. ${finished} finished${spent ? `, ${spent} spent` : ''}.`}
      className="crb-away"
    >
      <div className="crb-away__sky" aria-hidden="true">
        <span className="crb-away__line" />
        {hours.map((m) => (
          <span key={m} className="crb-away__hour crb-num" style={{ left: `${(m / minutes) * 100}%` }}>
            {clock(leftAt + m)}
          </span>
        ))}
        <span className="crb-away__hour crb-num" data-end style={{ left: '100%' }}>
          Now
        </span>
        {sorted.map((e, i) => (
          <span
            key={e.id}
            className="crb-away__mark"
            data-kind={e.kind}
            data-active={active === e.id || undefined}
            style={{ left: `${(e.at / minutes) * 100}%`, animationDelay: `${200 + i * 45}ms` }}
            onPointerEnter={() => setActive(e.id)}
            onPointerLeave={() => setActive(undefined)}
          />
        ))}
      </div>
      {waiting.length > 0 && <ul className="crb-away__list" aria-label="Needs you">{waiting.map(row)}</ul>}
      {rest.length > 0 && (
        <div className="crb-away__rest">
          <h3 className="crb-label">While you were away</h3>
          <ul className="crb-away__list">{rest.map(row)}</ul>
        </div>
      )}
    </Panel>
  );
}
