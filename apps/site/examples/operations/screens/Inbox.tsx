// Inbox: everything the agents are waiting on, and the request you picked, ready to answer.
import { ApprovalPrompt, Card, DiffReview, EmptyState, NeedsYouInbox, QuestionCard, Table, toast, type InboxItem } from '@sprungui/react';
import { refundRunId, priceHunks } from '../data';
import { PageHead, Shell, icons, type App } from '../shell';

const refunds = [
  { item: 'Trail tent, green', orders: 9, total: '$801' },
  { item: 'Trail tent, sand', orders: 5, total: '$445' },
];

export function Inbox({ app, selected }: { app: App; selected?: string }) {
  const item = app.inbox.find((i) => i.id === selected) ?? app.inbox[0];
  // Answering takes the request out of the inbox and moves on to the next one.
  const done = (title: string) => {
    toast({ title, tone: 'success' });
    app.go('inbox');
  };

  return (
    <Shell app={app} route="inbox" crumbs={[{ label: 'Inbox' }]}>
      <PageHead title="Inbox" sub={app.inbox.length ? `${app.inbox.length} requests from your agents. The most urgent are first.` : 'Nothing is waiting for you.'} />
      {item ? (
        <div className="ex-grid ex-grid--inbox">
          <Card as="section" className="ex-card">
            <NeedsYouInbox items={app.inbox} onOpen={(i) => app.go(`inbox/${i.id}`)} title="Waiting" headingLevel={2} />
          </Card>
          <div className="ex-stack" key={item.id}>
            <Request item={item} app={app} done={done} />
          </div>
        </div>
      ) : (
        <Card className="ex-card">
          <EmptyState icon={icons.inbox} title="You are all caught up" description="When an agent needs a decision, it appears here." headingLevel={2} />
        </Card>
      )}
    </Shell>
  );
}

function Request({ item, app, done }: { item: InboxItem; app: App; done: (title: string) => void }) {
  const finish = () => {
    app.resolve(item.id);
  };
  switch (item.id) {
    case 'a1':
      return (
        <>
          <ApprovalPrompt
            agentName="Refund Desk"
            action="Refund 14 orders"
            target="batch 0417, $1,246"
            risk="medium"
            reason="These tents left the factory with a weak seam at the door. Nine customers have written so far. A refund cannot be taken back."
            headingLevel={2}
            autoFocus={false}
            onAllow={(scope) => {
              app.decideRefund(scope === 'once' ? 'allow-once' : 'always-allow');
              done('Allowed. Refund Desk is paying the money back.');
            }}
            onDeny={() => {
              app.decideRefund('deny');
              done('Denied. Refund Desk will stop and explain.');
            }}
          />
          <Card as="section" className="ex-card" aria-labelledby="cmd-h">
            <h3 id="cmd-h">What it will pay back</h3>
            <Table
              caption="What it will pay back"
              rows={refunds}
              rowKey={(r) => r.item}
              columns={[
                { key: 'item', header: 'Item', rowHeader: true, cell: (r) => r.item },
                { key: 'orders', header: 'Orders', align: 'end', cell: (r) => r.orders },
                { key: 'total', header: 'Total', align: 'end', cell: (r) => r.total },
              ]}
            />
            <p className="ex-muted ex-small">
              Part of <a href={`#run/${refundRunId}`}>Refund the torn tents</a>, step 3 of 5.
            </p>
          </Card>
        </>
      );
    case 'r1':
      return (
        <DiffReview
          file="prices.csv"
          hunks={priceHunks}
          headingLevel={2}
          description="The supplier raised one boot by $5 and lowered both trekking packs by $10. Three boots had no price in the list, so they stay as they are."
          onApply={({ accepted }) => {
            finish();
            done(`Applied ${accepted.length} of ${priceHunks.length} changes to prices.csv.`);
          }}
        />
      );
    case 'q1':
      return (
        <QuestionCard
          agentName="Stock Keeper"
          question="Which warehouse should I count first?"
          headingLevel={2}
          options={[
            { value: 'Leipzig', label: 'Leipzig', description: 'The smaller one, about 4 minutes.' },
            { value: 'Rotterdam', label: 'Rotterdam', description: 'Most orders leave from here, about 11 minutes.' },
          ]}
          timeoutNote="If nobody answers within an hour, it starts with Leipzig."
          onAnswer={(answer) => {
            finish();
            done(`Answered: ${answer}. Stock Keeper is counting.`);
          }}
        />
      );
    case 'a2':
      return (
        <ApprovalPrompt
          agentName="Listing Writer"
          action="Publish 8 autumn listings"
          target="acme.example"
          risk="low"
          reason="The pages are written from the supplier’s sheets, and Priya has read them. You can take any of them offline again at once."
          headingLevel={2}
          autoFocus={false}
          onAllow={() => {
            finish();
            done('Allowed. Listing Writer is publishing.');
          }}
          onDeny={() => {
            finish();
            done('Denied. The listings stay drafts.');
          }}
        />
      );
    default:
      return (
        <QuestionCard
          agentName={item.agentName}
          question={item.title}
          headingLevel={2}
          options={[
            { value: 'yes', label: 'Yes, keep 30 days' },
            { value: 'no', label: 'No, make it 60 days' },
          ]}
          onAnswer={(answer) => {
            finish();
            done(`Answered: ${answer}.`);
          }}
        />
      );
  }
}
