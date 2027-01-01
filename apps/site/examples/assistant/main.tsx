// An assistant chat: past chats, a new-chat screen with suggestions, and replies that stream in.
// The assistant is a stand-in with a few fixed answers; nothing is sent anywhere.
import 'fonts';
import '@sprungui/tokens/tokens.css';
import '@sprungui/react/styles.css';
import './app.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AppShell,
  Citation,
  Code,
  CopyButton,
  Entity,
  IconButton,
  ModelPicker,
  Sidebar,
  ThemeSwitcher,
  Toaster,
  toast,
  Chat,
  type ChatMessage,
  type PromptAttachment,
} from '@sprungui/react';
import { SampleNote } from '../SampleNote';
import { savedTheme } from '../theme';

const glyph = (d: string) => (
  <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const icons = {
  plus: glyph('M8 3v10M3 8h10'),
  retry: glyph('M13 8a5 5 0 1 1-1.5-3.6M13 2.8v2.8h-2.8'),
  chat: glyph('M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5a1.5 1.5 0 0 1-1.5 1.5H7l-3 2.5V11h-.5A.5.5 0 0 1 3 10.5z'),
};

const models = [
  { value: 'small', label: 'Small', description: 'Fastest, for short questions.' },
  { value: 'medium', label: 'Medium', description: 'Balanced. The default.' },
  { value: 'large', label: 'Large', description: 'Slower, most careful with long work.' },
];

/** A message whose text is known, so it can be streamed and copied. */
type Turn = ChatMessage & { text?: string };
interface Thread {
  id: string;
  title: string;
  group: 'Today' | 'Previous 7 days' | 'Older';
  turns: Turn[];
}

const you = (id: string, text: string): Turn => ({ id, from: 'user', content: text, text });
const said = (id: string, text: string, extra: Partial<Turn> = {}): Turn => ({ id, from: 'assistant', content: <p>{text}</p>, text, ...extra });

// ── Past chats. The café and its numbers are made up. ────────────────────────────────────────
const billAnswer = (
  <>
    <p>
      You used more power; the price did not change. October shows 2,940 kWh, up from 2,310 in September.
      <Citation index={1} label="Source 1, power-october.pdf" /> Nearly all of the difference is at night, between 22:00 and 05:00, and it starts on 6 October.
      <Citation index={2} label="Source 2, meter readings" />
    </p>
    <pre className="ex-code">
      <code>{'          September    October\nUse       2,310 kWh    2,940 kWh\nPrice     €0.31        €0.31\nTotal     €716.10      €911.40'}</code>
    </pre>
    <p>The second fridge arrived on 6 October, so I would start there:</p>
    <ol>
      <li>
        Check that its door closes and that it is set to <Code>4 °C</Code>, not colder.
      </li>
      <li>Read the meter tonight at closing and again before you open.</li>
      <li>If the night still uses twice as much, ask the fitter to look at it.</li>
    </ol>
  </>
);
const initial: Thread[] = [
  {
    id: 'power-bill',
    title: 'Why is the power bill up?',
    group: 'Today',
    turns: [
      { ...you('b1', 'Why is October’s power bill so much higher? It is attached.'), content: <><span className="ex-attached">power-october.pdf · 48 KB</span>Why is October’s power bill so much higher? It is attached.</> },
      {
        ...said('b2', 'You used more power; the price did not change. October shows 2,940 kWh, up from 2,310 in September. Nearly all of the difference is at night and starts on 6 October, the day the second fridge arrived. Check its door and its temperature first, then read the meter at closing and before you open.'),
        content: billAnswer,
        reasoning: { seconds: 6, content: 'Compare the price per kWh first, then the use. The price is the same in both months, so look at when the extra use happens and what changed in the café around that day.' },
        sources: [
          { title: 'power-october.pdf', detail: 'Attached · page 2' },
          { title: 'Meter readings', detail: 'By the hour · 1 to 31 October' },
        ],
      },
      you('b3', 'Write that as a short message to the fitter.'),
      said('b4', 'Hello Jonas, since you connected our second fridge on 6 October, the café uses about twice as much power at night. The door closes well and it is set to 4 °C. Could you take a look this week? Any morning before 11 suits us.'),
    ],
  },
  {
    id: 'apology',
    title: 'Sorry about the late cake',
    group: 'Today',
    turns: [you('p1', 'A birthday cake went out two hours late yesterday. Write to the customer.'), said('p2', 'Dear Ms Lindqvist, your cake reached you two hours late yesterday, on a day when that mattered. I am sorry. Our driver had two orders at the same time, and we did not call you. From now on cakes go out first. I have refunded the delivery, and your next cake is on us.')],
  },
  {
    id: 'shifts',
    title: 'One long shift or two short?',
    group: 'Previous 7 days',
    turns: [you('r1', 'Saturdays: one shift of nine hours, or two of five that overlap?'), said('r2', 'Two that overlap. It costs one more hour, but you have both people between 11:00 and 12:00, which is when a third of Saturday’s orders come in. It also leaves each of them a free half day.')],
  },
  {
    id: 'flour',
    title: 'Compare two flour prices',
    group: 'Previous 7 days',
    turns: [you('l1', '25 kg for €21.50, or 10 kg for €9.20?'), said('l2', 'The large sack: €0.86 a kilo against €0.92. You bake through about 40 kg a week, so it stays fresh, and you save roughly €10 a month. Keep it off the floor, away from the oven.')],
  },
  {
    id: 'week',
    title: 'How did last week go?',
    group: 'Previous 7 days',
    turns: [you('w1', 'How did last week go?'), said('w2', '612 orders, 48 more than the week before. Saturday was the busiest day with 141. Cinnamon buns sold out on four of six days, always before noon, so bake one more tray.')],
  },
  {
    id: 'menu',
    title: 'Names for the winter menu',
    group: 'Previous 7 days',
    turns: [you('s1', 'I need a name for a hot chocolate with orange and sea salt.'), said('s2', 'Three to try: Orange Harbour, Salt & Peel, or simply Winter Orange. I would take the last one. People see at once what is in the cup, and it is quick to say in a queue.')],
  },
  {
    id: 'first-day',
    title: 'A good first day',
    group: 'Older',
    turns: [you('o1', 'What should a new colleague do on the first day?'), said('o2', 'Meet everyone, learn the till with somebody beside them, and make ten coffees that nobody has to pay for. Leave the lunch rush for the second day. End with five minutes to ask what was unclear.')],
  },
];

// ── The stand-in assistant: fixed answers to the suggestions, and an honest reply to anything else. ──
const suggestions = ['Explain a bill', 'Summarise this week’s sales', 'Answer a review', 'Plan next week’s shifts'];
const answers: Record<string, string> = {
  'Explain a bill': 'Attach the bill, or type its total and the one before. I will say what changed, whether it is the price or the amount, and what I would check first.',
  'Summarise this week’s sales': '612 orders this week, 48 more than last week. Saturday was the busiest day with 141, Tuesday the quietest with 62. Cinnamon buns sold out on four of six days, always before noon.',
  'Answer a review': 'Paste the review here. I will write a short reply that thanks the guest, answers the one thing that bothered them, and promises only what you can keep.',
  'Plan next week’s shifts': 'Who is away, and which day needs an extra pair of hands? Tell me both and I will draw up a week where nobody closes late and opens the next morning.',
};
const fallback = 'This is a sample assistant with a few fixed answers, so it cannot answer that. In a real app your message would go to a model, and its reply would stream in here, word by word, like this one.';

const read = () => window.location.hash.slice(1) || 'new';
const go = (route: string) => (window.location.hash = route);
let count = 0;
const uid = (prefix: string) => `${prefix}${Date.now()}-${count++}`;

/** The stand-in assistant: it thinks for a moment, then streams its answer word by word. */
function standIn(setThreads: (change: (all: Thread[]) => Thread[]) => void, setWorking: (working: boolean) => void) {
  let timers: ReturnType<typeof setTimeout>[] = [];
  const update = (threadId: string, id: string, patch: Partial<Turn>) =>
    setThreads((all) => all.map((t) => (t.id === threadId ? { ...t, turns: t.turns.map((m) => (m.id === id ? { ...m, ...patch } : m)) } : t)));
  const stop = () => {
    timers.forEach(clearTimeout);
    timers = [];
    setWorking(false);
  };
  return {
    stop,
    reply(threadId: string, prompt: string) {
      stop();
      const text = answers[prompt] ?? fallback;
      const id = uid('a');
      const words = text.split(' ');
      setWorking(true);
      setThreads((all) => all.map((t) => (t.id === threadId ? { ...t, turns: [...t.turns, { id, from: 'assistant', status: 'pending' }] } : t)));
      words.forEach((_, i) => timers.push(setTimeout(() => update(threadId, id, { status: 'streaming', content: words.slice(0, i + 1).join(' ') }), 700 + i * 45)));
      timers.push(
        setTimeout(() => {
          update(threadId, id, { status: 'done', content: <p>{text}</p>, text, reasoning: { seconds: 1, content: answers[prompt] ? 'A starting suggestion; answer from the sample data.' : 'Not one of the fixed answers; say so plainly.' } });
          setWorking(false);
        }, 800 + words.length * 45),
      );
    },
  };
}

function App() {
  const [threads, setThreads] = useState(initial);
  const [route, setRoute] = useState(read);
  const [working, setWorking] = useState(false);
  const [model, setModel] = useState('medium');
  const [files, setFiles] = useState<PromptAttachment[]>([]);
  const [bot] = useState(() => standIn(setThreads, setWorking));

  useEffect(() => {
    const onHash = () => setRoute(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => () => bot.stop(), [bot]);

  const thread = threads.find((t) => t.id === route);
  useEffect(() => {
    document.title = `${thread?.title ?? 'New chat'} · Assistant · Sprung UI examples`;
  }, [thread]);

  const update = (id: string, change: (turns: Turn[]) => Turn[]) => setThreads((all) => all.map((t) => (t.id === id ? { ...t, turns: change(t.turns) } : t)));
  const stop = () => bot.stop();
  const reply = (threadId: string, prompt: string) => bot.reply(threadId, prompt);

  const send = (text: string) => {
    const attached = files;
    setFiles([]);
    const turn: Turn = {
      ...you(uid('u'), text),
      content: attached.length ? <>{attached.map((f) => <span key={f.id} className="ex-attached">{f.name} · {f.detail}</span>)}{text}</> : text,
    };
    let id = thread?.id;
    if (!id) {
      // The first message of a new chat names it.
      id = uid('c');
      const title = text.length > 40 ? `${text.slice(0, 38)}…` : text;
      const created: Thread = { id, title, group: 'Today', turns: [turn] };
      setThreads((all) => [created, ...all]);
      go(id);
    } else {
      update(id, (turns) => [...turns, turn]);
    }
    reply(id, text);
  };

  // Every finished answer can be copied or asked again.
  const withActions = (turns: Turn[]): ChatMessage[] =>
    turns.map((m) =>
      m.from === 'assistant' && (m.status ?? 'done') === 'done' && m.text
        ? {
            ...m,
            actions: (
              <>
                <CopyButton value={m.text} label="Copy answer" size="sm" />
                <IconButton
                  size="sm"
                  label="Try again"
                  icon={icons.retry}
                  disabled={working}
                  onClick={() => {
                    const index = turns.indexOf(m);
                    const asked = turns.slice(0, index).reverse().find((t) => t.from === 'user')?.text ?? '';
                    update(thread!.id, (all) => all.filter((t) => t.id !== m.id));
                    reply(thread!.id, asked);
                  }}
                />
              </>
            ),
          }
        : m,
    );

  const groups = (['Today', 'Previous 7 days', 'Older'] as const)
    .map((g) => ({ title: g, items: threads.filter((t) => t.group === g).map((t) => ({ label: t.title, href: `#${t.id}`, icon: icons.chat, current: t.id === route })) }))
    .filter((g) => g.items.length);

  const sidebar = (
    <Sidebar
      variant="flush"
      label="Chats"
      header={
        <div className="ex-brand">
          <strong>Assistant</strong>
          <IconButton label="New chat" icon={icons.plus} onClick={() => go('new')} />
        </div>
      }
      groups={groups}
      footer={<Entity name="Sam Rivera" kind="human" description="Acme Café" />}
    />
  );
  const header = (
    <div className="ex-header">
      <h1 className="ex-title">{thread?.title ?? 'New chat'}</h1>
      <ThemeSwitcher defaultValue={savedTheme} />
      {thread && <CopyButton value={() => window.location.href} label="Copy link to this chat" onCopy={() => toast({ title: 'Link copied. It only works in this sample, on this device.' })} />}
    </div>
  );

  return (
    <AppShell sidebar={sidebar} header={header} sidebarLabel="Chats" menuLabel="Open chats">
      <SampleNote company="Acme Café" source="assistant/main.tsx" />
      <Chat
        key={thread?.id ?? 'new'}
        className="ex-chat"
        agentName="Assistant"
        messages={withActions(thread?.turns ?? [])}
        status={working ? 'working' : 'ready'}
        onStop={() => {
          stop();
          if (thread) update(thread.id, (turns) => turns.filter((t) => t.status !== 'pending').map((t) => (t.status === 'streaming' ? { ...t, status: 'done' } : t)));
        }}
        onSend={send}
        suggestions={thread ? undefined : suggestions}
        empty={
          <div className="ex-empty">
            <h2>What can I help with?</h2>
            <p>Pick a starting point below, or write your own. Answers can be wrong; check anything important.</p>
          </div>
        }
        placeholder={thread ? 'Message Assistant' : 'Ask anything, or attach a file'}
        tools={<ModelPicker models={models} value={model} onValueChange={setModel} />}
        attachments={files}
        onAttach={(picked) => setFiles((f) => [...f, ...picked.map((file) => ({ id: `${file.name}-${file.size}`, name: file.name, detail: `${Math.max(1, Math.round(file.size / 1024))} KB` }))])}
        onRemoveAttachment={(id) => setFiles((f) => f.filter((x) => x.id !== id))}
      />
      <Toaster />
    </AppShell>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

