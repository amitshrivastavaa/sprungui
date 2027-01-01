import { useState } from 'react';
import { WhileAway, type AwayEvent } from './WhileAway';

export const night: AwayEvent[] = [
  { id: 'a', at: 18, agent: 'Docs Writer', text: 'published the changelog for 4.2', kind: 'done' },
  { id: 'b', at: 74, agent: 'Data Loader', text: 'finished the September backfill, 1.2M rows', kind: 'done' },
  { id: 'c', at: 131, agent: 'Deploy Fixer', text: 'wants to restart the payments worker', kind: 'needs-you', action: 'Decide' },
  { id: 'd', at: 188, agent: 'Upgrader', text: 'stopped after three failed test runs on react-router 7', kind: 'stopped' },
  { id: 'e', at: 263, agent: 'Triage', text: 'closed 11 duplicate issues', kind: 'done' },
  { id: 'f', at: 342, agent: 'Docs Writer', text: 'has a question about the refund policy', kind: 'needs-you', action: 'Answer' },
  { id: 'g', at: 431, agent: 'Deploy Fixer', text: 'opened a pull request for the rate limiter', kind: 'needs-you', action: 'Review 3 files' },
];

export default function Demo() {
  const [events, setEvents] = useState(night);
  return <WhileAway leftAt={22 * 60 + 40} minutes={492} events={events} spent="$4.18" onAction={(e) => setEvents((all) => all.map((x) => (x.id === e.id ? { ...x, kind: 'done', text: `${x.text} (you handled it)` } : x)))} />;
}
