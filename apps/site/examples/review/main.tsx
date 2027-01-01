// A code review of an agent's pull request: the changed files, each reviewed change by change,
// the run that produced them and checkpoints to rewind to. The run itself is in run.ts.
import 'fonts';
import '@sprungui/tokens/tokens.css';
import '@sprungui/react/styles.css';
import './app.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AppShell,
  Breadcrumbs,
  Button,
  Card,
  CheckpointRewind,
  Code,
  Dialog,
  DialogContent,
  DiffReview,
  Entity,
  Field,
  FileTree,
  ProgressBar,
  RunTimeline,
  StatusDot,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ThemeSwitcher,
  Toaster,
  timelineSteps,
  toast,
  type DiffHunk,
  type FileNode,
} from '@sprungui/react';
import { SampleNote } from '../SampleNote';
import { savedTheme } from '../theme';
import { reminderHunks, run, timeHunks } from './run';

interface ChangedFile {
  id: string;
  path: string;
  why: string;
  hunks: DiffHunk[];
}
const files: ChangedFile[] = [
  { id: 'src/class-time.ts', path: 'src/class-time.ts', why: 'Times were written in the studio’s time zone for everyone. The visitor’s zone is now part of the call.', hunks: timeHunks },
  { id: 'emails/reminder.ts', path: 'emails/reminder.ts', why: 'The reminder uses the zone saved with the booking, and says whose time it is.', hunks: reminderHunks },
];
const tree: FileNode[] = [
  { id: 'emails', name: 'emails', children: [{ id: 'emails/reminder.ts', name: 'reminder.ts', status: 'M' }] },
  { id: 'src', name: 'src', children: [{ id: 'src/class-time.ts', name: 'class-time.ts', status: 'M' }] },
];

const checkpoints = [
  { id: 'now', label: 'Pull request opened', time: '03:05' },
  {
    id: 'before-email',
    label: 'Before editing the reminder email',
    time: '02:12',
    undoes: { files: [{ path: 'emails/reminder.ts', added: 2, removed: 2 }], steps: ['Edit the reminder', 'Open pull request'] },
  },
  {
    id: 'before-edit',
    label: 'Before the first change',
    time: '01:10',
    undoes: { files: [{ path: 'src/class-time.ts', added: 2, removed: 1 }, { path: 'emails/reminder.ts', added: 2, removed: 2 }], steps: ['Edit class times', 'Edit the reminder', 'Run tests', 'Open pull request'], notes: ['Tokens already used are not refunded.'] },
  },
];

type Result = { accepted: string[]; rejected: string[] };

function App() {
  const [results, setResults] = useState<Record<string, Result>>({});
  const [selected, setSelected] = useState<string | null>(files[0]!.id);
  const [state, setState] = useState<'open' | 'merged' | 'changes'>('open');
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  const reviewed = Object.keys(results).length;
  const rejected = Object.values(results).some((r) => r.rejected.length > 0);

  const show = (id: string) => {
    setSelected(id);
    document.getElementById(`file-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const sidebar = (
    <nav className="ex-files" aria-label="Files">
      <FileTree nodes={tree} label="Changed files" defaultExpanded={['emails', 'src']} selected={selected} onSelect={(n) => !n.children && show(n.id)} />
      <p className="ex-muted ex-small">A test snapshot changed too: 6 generated lines, not shown.</p>
      <div className="ex-progress">
        <ProgressBar label={`Reviewed ${reviewed} of ${files.length} files`} value={reviewed} max={files.length} />
      </div>
    </nav>
  );
  const header = (
    <div className="ex-header">
      <Breadcrumbs items={[{ label: 'acme/studio', href: '#' }, { label: 'Pull requests', href: '#' }, { label: '#212' }]} />
      <span className="ex-space" />
      <ThemeSwitcher defaultValue={savedTheme} />
    </div>
  );
  const aside = (
    <div className="ex-stack">
      <h2 className="ex-aside-title">The run behind it</h2>
      <RunTimeline steps={timelineSteps(run)} live={false} label="Booking Helper’s run" />
      <CheckpointRewind
        checkpoints={checkpoints}
        headingLevel={2}
        limits="Rewinding resets the branch. It cannot take back an email that was already sent."
        onRewind={(id) => toast({ title: `Rewound to “${checkpoints.find((c) => c.id === id)?.label}”. In this sample, nothing changes.` })}
      />
    </div>
  );

  return (
    <AppShell sidebar={sidebar} header={header} aside={aside} sidebarLabel="Changed files" menuLabel="Open changed files" asideLabel="The run behind it">
      <SampleNote source="review/main.tsx" />
      <div className="ex-pr">
        <div className="ex-pr__title">
          <h1>Show class times in the visitor’s time zone</h1>
          <StatusDot status={state === 'merged' ? 'done' : state === 'changes' ? 'failed' : 'waiting'}>{state === 'merged' ? 'Merged' : state === 'changes' ? 'Changes requested' : 'Open'}</StatusDot>
        </div>
        <p className="ex-muted">
          Booking Helper wants to merge 1 commit from <Code>fix/visitor-time-zone</Code> into <Code>main</Code>.
        </p>
        {state === 'open' && (
          <div className="ex-pr__actions">
            <Button onClick={() => setAsking(true)}>Request changes</Button>
            <Button
              variant="primary"
              disabled={reviewed < files.length || rejected}
              onClick={() => {
                setState('merged');
                toast({ title: 'Merged into main. In a real app, the new reminders would start now.', tone: 'success' });
              }}
            >
              Approve and merge
            </Button>
            <span className="ex-muted ex-small" aria-live="polite">
              {rejected ? 'You rejected a change: request changes instead.' : reviewed < files.length ? `Review all ${files.length} files to merge.` : 'Every change is accepted.'}
            </span>
          </div>
        )}
      </div>
      <Tabs defaultValue="files">
        <TabsList aria-label="Pull request">
          <TabsTrigger value="conversation">Conversation</TabsTrigger>
          <TabsTrigger value="files">Files changed {files.length + 1}</TabsTrigger>
          <TabsTrigger value="checks">Checks 4</TabsTrigger>
        </TabsList>
        <TabsContent value="conversation">
          <Card className="ex-card">
            <Entity name="Booking Helper" kind="agent" description="Opened this pull request 3 minutes ago" />
            <p>Nine people wrote this week that their yoga class started an hour early or late. They booked from Lisbon and Athens, and the reminder gave the time in Berlin. Now every time is written in the visitor’s own zone.</p>
            <p>I checked it for five cities, on both sides of the clock change. The tests pass: 63 of 63.</p>
          </Card>
        </TabsContent>
        <TabsContent value="files">
          <div className="ex-stack">
            {files.map((f) => (
              <section key={f.id} id={`file-${f.id}`} className="ex-file" aria-label={f.path}>
                <DiffReview
                  file={f.path}
                  hunks={f.hunks}
                  description={f.why}
                  headingLevel={2}
                  applied={results[f.id]}
                  onApply={(r) => {
                    setResults((all) => ({ ...all, [f.id]: r }));
                    const next = files.find((x) => x.id !== f.id && !results[x.id]);
                    if (next) show(next.id);
                  }}
                />
              </section>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="checks">
          <Card className="ex-card">
            <ul className="ex-checks">
              {['Build', 'Unit tests, 63 passed', 'Type check', 'Preview email'].map((c) => (
                <li key={c}>
                  <StatusDot status="done">{c}</StatusDot>
                </li>
              ))}
            </ul>
          </Card>
        </TabsContent>
      </Tabs>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent
          title="Request changes"
          description="Booking Helper will read this and update the pull request."
          actions={
            <>
              <Button onClick={() => setAsking(false)}>Cancel</Button>
              <Button
                variant="primary"
                disabled={!note.trim()}
                onClick={() => {
                  setAsking(false);
                  setState('changes');
                  toast({ title: 'Sent to Booking Helper. In this sample, it does not reply.' });
                }}
              >
                Send
              </Button>
            </>
          }
        >
          <Field label="What should change?">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} />
          </Field>
        </DialogContent>
      </Dialog>
      <Toaster />
    </AppShell>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
