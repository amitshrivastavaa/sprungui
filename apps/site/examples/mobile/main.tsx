// The kit at phone size: what needs you, a request opened as a sheet, and a run you can stop.
// Three phones run the same small app, each starting somewhere different.
import 'fonts';
import '@sprungui/tokens/tokens.css';
import '@sprungui/react/styles.css';
import './app.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ApprovalPrompt,
  BudgetMeter,
  IconButton,
  KillSwitch,
  NeedsYouInbox,
  PhoneFrame,
  QuestionCard,
  StatusDot,
  Steps,
  ThemeSwitcher,
  Toaster,
  toast,
  type InboxItem,
  type StepItem,
} from '@sprungui/react';
import { SampleNote } from '../SampleNote';
import { savedTheme } from '../theme';

const minute = 60_000;
const openedAt = Date.now();
const requests: InboxItem[] = [
  { id: 'a1', kind: 'approval', title: 'Buy 2 tickets for the 18:40, $84', agentName: 'Trip Planner', createdAt: openedAt - 3 * minute, urgency: 'high', detail: 'Rebook the cancelled train' },
  { id: 'q1', kind: 'question', title: 'Which room should I book for Lisbon?', agentName: 'Stay Finder', createdAt: openedAt - 31 * minute, urgency: 'normal', detail: 'A weekend in Lisbon' },
  { id: 'a2', kind: 'approval', title: 'Move dinner with Noor to 21:00', agentName: 'Calendar Keeper', createdAt: openedAt - 60 * minute, urgency: 'low', detail: 'Keep the evening free of clashes' },
];

const glyph = (d: string) => (
  <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const close = glyph('M4 4l8 8M12 4l-8 8');

type Tab = 'inbox' | 'run';

function Phone({ tab: startTab, open: startOpen, name }: { tab: Tab; open?: string; name: string }) {
  const [tab, setTab] = useState<Tab>(startTab);
  const [items, setItems] = useState(requests);
  const [open, setOpen] = useState(startOpen);
  const [bought, setBought] = useState(false);
  const [stopped, setStopped] = useState(false);
  const item = items.find((i) => i.id === open);

  const answer = (id: string, title: string) => {
    setItems((all) => all.filter((i) => i.id !== id));
    setOpen(undefined);
    toast({ title: `${name}: ${title}` });
  };
  const steps: StepItem[] = [
    { title: 'Read the cancellation', status: 'done' },
    { title: 'Find the next train', status: 'done' },
    { title: 'Buy 2 tickets', status: bought ? 'done' : 'current', description: bought ? 'You allowed it' : 'Waiting for you' },
    { title: 'Tell the hotel', status: stopped ? 'error' : bought ? 'current' : 'upcoming', description: stopped ? 'Stopped by you' : bought ? 'Writing that you arrive at 20:15' : undefined },
    { title: 'Update the calendar', status: 'upcoming' },
  ];

  return (
    <div className="ex-phone">
      {/* While a sheet is open, the page behind it can't be reached. */}
      <div className="ex-phone__page" inert={!!item}>
        {tab === 'inbox' ? (
          <NeedsYouInbox items={items} title="Needs you" headingLevel={2} onOpen={(i) => setOpen(i.id)} emptyText="Nothing is waiting for you." />
        ) : (
          <div className="ex-phone__run">
            <h2>Rebook the cancelled train</h2>
            <StatusDot status={stopped ? 'failed' : bought ? 'running' : 'waiting'}>{stopped ? 'Stopped' : bought ? 'Running' : 'Waiting for you'} · Trip Planner</StatusDot>
            <Steps orientation="vertical" label="Plan" steps={steps} />
            <BudgetMeter label="Trip budget" used={bought ? 296 : 212} limit={400} unit="usd" />
            <KillSwitch
              compact
              stopped={stopped}
              onStop={() => setStopped(true)}
              onResume={() => setStopped(false)}
              description="It stops before the next step."
            />
          </div>
        )}
      </div>
      <nav className="ex-phone__tabs" aria-label={`${name}, sections`} inert={!!item}>
        <button type="button" aria-current={tab === 'inbox' ? 'page' : undefined} onClick={() => setTab('inbox')}>
          Needs you {items.length}
        </button>
        <button type="button" aria-current={tab === 'run' ? 'page' : undefined} onClick={() => setTab('run')}>
          Run
        </button>
      </nav>
      {item && (
        <div className="ex-sheet">
          <button type="button" className="ex-sheet__scrim" aria-label="Close" tabIndex={-1} onClick={() => setOpen(undefined)} />
          <section className="ex-sheet__panel" aria-label={item.title}>
            <div className="ex-sheet__close">
              <IconButton size="sm" label="Close" icon={close} onClick={() => setOpen(undefined)} />
            </div>
            {item.kind === 'approval' ? (
              <ApprovalPrompt
                agentName={item.agentName}
                action={item.id === 'a1' ? 'Buy 2 tickets for the 18:40' : 'Move dinner to 21:00'}
                target={item.id === 'a1' ? 'your trip budget, $84' : 'your calendar'}
                risk={item.id === 'a1' ? 'medium' : 'low'}
                reason={item.id === 'a1' ? 'The 17:10 is cancelled. This is the next train with two free seats.' : 'Your new train arrives at 20:15. Noor said any time is fine.'}
                autoFocus={!startOpen}
                headingLevel={3}
                onAllow={() => {
                  if (item.id === 'a1') setBought(true);
                  answer(item.id, 'allowed.');
                }}
                onDeny={() => answer(item.id, 'denied.')}
              />
            ) : (
              <QuestionCard
                agentName={item.agentName}
                question={item.title}
                headingLevel={3}
                options={[
                  { value: 'the room by the river', label: 'By the river, $112 a night' },
                  { value: 'the room in the old town', label: 'In the old town, $96 a night' },
                ]}
                onAnswer={(a) => answer(item.id, `booking ${a}.`)}
              />
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function App() {
  return (
    <main className="ex-page">
      <div className="ex-top">
        <SampleNote source="mobile/main.tsx" />
        <ThemeSwitcher defaultValue={savedTheme} />
      </div>
      <header className="ex-intro">
        <h1>Approvals on the go</h1>
        <p>The same components at phone size. Each phone works on its own: open a request, answer it, or hold to stop the run.</p>
      </header>
      <div className="ex-phones">
        <PhoneFrame width={320} caption="What needs you">
          <Phone tab="inbox" name="First phone" />
        </PhoneFrame>
        <PhoneFrame width={320} caption="A request, as a sheet">
          <Phone tab="inbox" open="a1" name="Second phone" />
        </PhoneFrame>
        <PhoneFrame width={320} caption="A run you can stop">
          <Phone tab="run" name="Third phone" />
        </PhoneFrame>
      </div>
      <Toaster />
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
