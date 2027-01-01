// One run as a conversation: the agent explains, asks before it acts, and carries on once you answer.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ApprovalPrompt, Avatar, BudgetMeter, Button, Card, Chat, Citation, Code, EmptyState, Steps, ToolCallCard, toast, type ApprovalDecision, type ChatMessage, type StepItem } from '@sprungui/react';
import { refundRunId } from '../data';
import { PageHead, Shell, icons, type App } from '../shell';

const opening: ChatMessage[] = [
  { id: 'm1', from: 'user', content: 'People write that their tent tore on the first night. Can you find out who is affected and put it right?' },
  {
    id: 'm2',
    from: 'assistant',
    reasoning: { seconds: 8, content: 'Nine messages, all about the seam at the door of the two-person trail tent. If it is one batch, more customers have the same tent and have not used it yet. Look up the batch first.' },
    content: (
      <>
        <ToolCallCard tool="find_orders" status="success" input={{ item: 'trail-tent-2', batch: '0417' }} output="14 orders, 12 to 26 September" headingLevel={2} announce={false} />
        <p>
          Every torn tent comes from batch <Code>0417</Code>, whose door seam was sewn with the wrong thread.
          <Citation index={1} label="Source 1, Supplier note, batch 0417" /> You sold 14 of them. Nine customers have written; the other five may not know yet.
          <Citation index={2} label="Source 2, Orders with batch 0417" />
        </p>
        <p>I can refund all 14 and write to each of them, so nobody finds out on a rainy night. That is $1,246 and cannot be taken back, so I will ask before I do it.</p>
      </>
    ),
    sources: [
      { title: 'Supplier note, batch 0417', detail: 'Received 2 October' },
      { title: 'Orders with batch 0417', detail: '14 orders · $89 each' },
    ],
  },
];

const after: Record<ApprovalDecision, ReactNode> = {
  'allow-once': (
    <p>
      Refunded all 14 orders, $1,246 in total. The money arrives in three to five days. Next I will write to the customers; you can read the message before it goes out.
    </p>
  ),
  'always-allow': (
    <p>
      Refunded all 14 orders, $1,246 in total. I will not ask again before refunding tents from batch <Code>0417</Code>. Next I will write to the customers.
    </p>
  ),
  deny: (
    <p>
      Understood, I refunded nothing. The 14 orders are in a list called <Code>batch 0417</Code>, so you can offer a new tent instead. Nobody has been told yet.
    </p>
  ),
};

function plan(decision: ApprovalDecision | undefined, stopped: boolean): StepItem[] {
  const denied = decision === 'deny';
  return [
    { title: 'Read the complaints', description: 'Nine, all about the door seam.', status: 'done' },
    { title: 'Find the orders', description: '14 from batch 0417.', status: 'done' },
    { title: 'Refund them', description: decision ? (denied ? 'You denied it.' : '$1,246 paid back.') : 'Waiting for your approval.', status: decision ? (denied ? 'error' : 'done') : 'current' },
    { title: 'Write to the customers', status: decision && !denied && !stopped ? 'current' : 'upcoming' },
    { title: 'Take the batch off sale', status: 'upcoming' },
  ];
}

export function RunChat({ app, runId }: { app: App; runId?: string }) {
  if (runId !== refundRunId) {
    return (
      <Shell app={app} route="runs" crumbs={[{ label: 'Runs', href: '#runs' }, { label: 'Run' }]}>
        <PageHead title="Run" sub="A run from the sample data." />
        <Card className="ex-card">
          <EmptyState
            icon={icons.runs}
            title="This sample has one run to open"
            description="In a real app every run opens like this. Here only Refund the torn tents has a conversation behind it."
            action={<Button onClick={() => app.go(`run/${refundRunId}`)}>Open Refund the torn tents</Button>}
            headingLevel={2}
          />
        </Card>
      </Shell>
    );
  }
  return <Conversation app={app} />;
}

function Conversation({ app }: { app: App }) {
  const decision = app.refundDecision;
  // If you answered from the inbox, the run has already moved on when you open it.
  const [messages, setMessages] = useState<ChatMessage[]>(() => (decision ? [...opening, { id: 'm3', from: 'assistant', content: after[decision] }] : opening));
  const [working, setWorking] = useState(false);
  const [stopped, setStopped] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /** The agent thinks for a moment, then answers. */
  const say = (content: ReactNode) => {
    const id = `m${Date.now()}`;
    setWorking(true);
    setMessages((m) => [...m, { id, from: 'assistant', status: 'pending' }]);
    timers.current.push(
      setTimeout(() => {
        setMessages((m) => m.map((x) => (x.id === id ? { ...x, status: 'done', content } : x)));
        setWorking(false);
      }, 1100),
    );
  };

  const decide = (d: ApprovalDecision) => {
    app.decideRefund(d);
    say(after[d]);
  };

  const aside = (
    <div className="ex-stack ex-run-aside">
      <h2>This run</h2>
      <Steps orientation="vertical" label="Plan" steps={plan(decision, stopped)} />
      <BudgetMeter label="Tokens" used={decision && decision !== 'deny' ? 14200 : 9800} limit={50000} unit="tokens" />
      <div>
        <h3 className="ex-label">What it will change</h3>
        <ul className="ex-files">
          <li>14 orders<span>{decision && decision !== 'deny' ? 'Refunded' : 'Not yet'}</span></li>
          <li>Stock of the trail tent<span>Not yet</span></li>
        </ul>
      </div>
      <Button
        variant="danger"
        disabled={stopped}
        onClick={() => {
          setStopped(true);
          timers.current.forEach(clearTimeout);
          setWorking(false);
          toast({ title: 'Run stopped. Refund Desk will not take another step.', tone: 'danger' });
        }}
      >
        {stopped ? 'Stopped' : 'Stop the run'}
      </Button>
    </div>
  );

  return (
    <Shell app={app} route="runs" crumbs={[{ label: 'Runs', href: '#runs' }, { label: 'Refund the torn tents' }]} aside={aside}>
      <h1 className="ex-sr">Refund the torn tents</h1>
      <Chat
        className="ex-chat"
        agentName="Refund Desk"
        avatar={<Avatar name="Refund Desk" kind="agent" size="sm" decorative />}
        messages={messages}
        status={working ? 'working' : 'ready'}
        onStop={() => {
          timers.current.forEach(clearTimeout);
          setMessages((m) => m.filter((x) => x.status !== 'pending'));
          setWorking(false);
        }}
        disabled={stopped}
        placeholder={stopped ? 'This run is stopped' : 'Reply to Refund Desk'}
        onSend={(text) => {
          setMessages((m) => [...m, { id: `u${Date.now()}`, from: 'user', content: text }]);
          say(<p>This is a sample agent, so it cannot act on that. In a real app your message would go to Refund Desk, which would answer here.</p>);
        }}
      >
        {!decision && !stopped && (
          <ApprovalPrompt
            agentName="Refund Desk"
            action="Refund 14 orders"
            target="batch 0417, $1,246"
            risk="medium"
            reason="The money goes back to the cards it came from. A refund cannot be taken back."
            headingLevel={2}
            onAllow={(scope) => decide(scope === 'once' ? 'allow-once' : 'always-allow')}
            onDeny={() => decide('deny')}
          />
        )}
      </Chat>
    </Shell>
  );
}
