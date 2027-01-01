import {
  AgentHandoffBanner,
  AgentRunLayout,
  ApprovalPrompt,
  Button,
  CheckpointRewind,
  DiffReview,
  KillSwitch,
  NeedsYouInbox,
  PermissionLedger,
  PlanEditor,
  QuestionCard,
  RunTimeline,
  Select,
  ToolCallCard,
  checkpointItems,
  inboxItems,
  openRequests,
  permissionItems,
  timelineSteps,
  useAgentRun,
  type InboxItem,
} from '@sprungui/react';
import { deployFix, seedStaging, useSimulator } from '@sprungui/react/simulator';
import { useState } from 'react';
import { otherAgents } from './otherAgents';
import { weekend } from './weekend';

const speeds = [1, 2, 4] as const;
const scenarios = { trip: { label: 'Plan a weekend', script: weekend }, deploy: { label: 'Fix a deploy', script: deployFix }, seed: { label: 'Seed a database', script: seedStaging } };
type ScenarioName = keyof typeof scenarios;

export function App() {
  const [speed, setSpeed] = useState<number>(1);
  const [scenario, setScenario] = useState<ScenarioName>('trip');
  const [runKey, setRunKey] = useState(0);
  return (
    <Run
      key={`${runKey}:${speed}:${scenario}`}
      scenario={scenario}
      onScenarioChange={setScenario}
      speed={speed}
      onSpeedChange={setSpeed}
      onRestart={() => setRunKey((k) => k + 1)}
    />
  );
}

interface RunProps {
  scenario: ScenarioName;
  onScenarioChange: (s: ScenarioName) => void;
  speed: number;
  onSpeedChange: (s: number) => void;
  onRestart: () => void;
}

function Run({ scenario, onScenarioChange, speed, onSpeedChange, onRestart }: RunProps) {
  const sim = useSimulator(scenarios[scenario].script, { speed, autoplay: true });
  const run = useAgentRun(sim.events);
  const [selectedCallId, setSelectedCallId] = useState<string>();
  const [inboxOpen, setInboxOpen] = useState(false);
  const [note, setNote] = useState('');
  const [openedAt] = useState(Date.now);

  const open = openRequests(run);
  const [approval] = open.approvals;
  const [diff] = open.diffs;
  const [plan] = open.plans;
  const [question] = open.questions;
  const checkpoints = checkpointItems(run);
  const agentName = run.agent?.name ?? 'The agent';
  const active = run.status === 'running' || run.status === 'waiting';
  const calls = Object.values(run.toolCalls);
  const latestCall = calls.reduce<(typeof calls)[number] | undefined>((a, c) => (!a || c.startedAt >= a.startedAt ? c : a), undefined);
  const call = (selectedCallId && run.toolCalls[selectedCallId]) || latestCall;
  const denied = run.approvals.some((a) => a.decision === 'deny');
  const inbox = [...inboxItems(run), ...otherAgents(openedAt)];

  function openInboxItem(item: InboxItem) {
    setInboxOpen(false);
    if (!item.id.startsWith(`${run.runId}:`)) {
      setNote(`In a real app, "${item.title}" would open ${item.agentName}'s run. This demo only simulates one run.`);
    }
  }

  return (
    <>
      <nav className="demo-bar" aria-label="Sprung UI">
        <a className="demo-home" href="../" aria-label="Sprung UI home">
          <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
            <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--cr-color-text-default)" />
            <path d="M18.2 9.4H14.2A3.6 3.6 0 0 0 14.2 16.6H17.8A3.6 3.6 0 0 1 17.8 23.8H10.8" fill="none" stroke="var(--cr-color-bg-surface)" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="22.2" cy="9.4" r="2.3" fill="var(--cr-color-bg-surface)" />
          </svg>
          Sprung UI
        </a>
        <div className="demo-sim" role="group" aria-label="Simulation">
          {sim.state === 'paused' ? (
            <Button size="sm" onClick={sim.start}>Resume</Button>
          ) : (
            <Button size="sm" onClick={sim.pause} disabled={sim.state !== 'playing'}>Pause</Button>
          )}
          <Button size="sm" onClick={onRestart}>Restart</Button>
          <label className="demo-speed">
            Scenario
            <Select size="sm" value={scenario} onChange={(e) => onScenarioChange(e.target.value as ScenarioName)}>
              {Object.entries(scenarios).map(([name, s]) => (
                <option key={name} value={name}>{s.label}</option>
              ))}
            </Select>
          </label>
          <label className="demo-speed">
            Speed
            <Select size="sm" value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))}>
              {speeds.map((s) => (
                <option key={s} value={s}>{s}×</option>
              ))}
            </Select>
          </label>
        </div>
      </nav>
      <aside className="demo-note" aria-label="About this demo">
        One agent at work, start to finish. It is simulated: nothing is booked, paid or sent.
      </aside>
      <AgentRunLayout
        agentName={run.agent?.name ?? 'Trip Planner'}
        goal={run.goal}
        status={run.status}
        startedAt={run.startedAt}
        endedAt={run.endedAt}
        budget={run.budget && { used: run.usage.tokens, limit: run.budget.limit, unit: run.budget.unit }}
        inbox={<NeedsYouInbox items={inbox} onOpen={openInboxItem} headingLevel={2} />}
        inboxCount={inbox.length}
        inboxOpen={inboxOpen}
        onInboxOpenChange={setInboxOpen}
        actions={active && <KillSwitch compact onStop={() => sim.respond({ type: 'run.stopped' })} description={`Stops ${agentName} now.`} />}
        banner={
          run.handoff && (
            <AgentHandoffBanner
              agentName={run.agent?.name ?? 'Agent'}
              summary={run.handoff.summary}
              actions={run.handoff.nextActions}
              outcome={denied ? 'stopped' : 'completed'}
              onAction={(id) => {
                const action = run.handoff?.nextActions.find((a) => a.id === id);
                setNote(`In a real app, "${action?.label}" would continue from here. Restart to watch the run again.`);
              }}
            />
          )
        }
        timeline={
          <RunTimeline
            steps={timelineSteps(run)}
            onSelectToolCall={setSelectedCallId}
            selectedToolCallId={call?.id}
            emptyText="Starting the agent…"
          />
        }
        detail={
          <>
            {plan && (
              <PlanEditor
                key={plan.id}
                agentName={agentName}
                steps={plan.steps}
                headingLevel={2}
                onStart={(steps) => sim.respond({ type: 'plan.resolved', planId: plan.id, steps })}
              />
            )}
            {question && (
              <QuestionCard
                key={question.id}
                agentName={agentName}
                question={question.question}
                options={question.options}
                defaultValue={question.defaultValue}
                timeoutNote={question.timeoutNote}
                headingLevel={2}
                onAnswer={(answer) => sim.respond({ type: 'question.answered', questionId: question.id, answer })}
              />
            )}
            {approval && (
              <ApprovalPrompt
                key={approval.id}
                agentName={run.agent?.name}
                action={approval.action}
                target={approval.target}
                risk={approval.risk}
                reason={approval.reason}
                headingLevel={2}
                onAllow={(scope) =>
                  sim.respond({ type: 'approval.resolved', approvalId: approval.id, decision: scope === 'once' ? 'allow-once' : 'always-allow' })
                }
                onDeny={() => sim.respond({ type: 'approval.resolved', approvalId: approval.id, decision: 'deny' })}
              />
            )}
            {diff && !approval && (
              <DiffReview
                key={diff.id}
                file={diff.file}
                hunks={diff.hunks}
                headingLevel={2}
                description="Raise deploy retries so a flaky registry does not fail the whole deploy, and install from the lockfile."
                onApply={({ accepted, rejected }) => sim.respond({ type: 'diff.resolved', diffId: diff.id, accepted, rejected })}
              />
            )}
            {call ? (
              <ToolCallCard
                key={call.id}
                tool={call.tool}
                status={call.status}
                input={call.input}
                output={call.output}
                error={call.error}
                startedAt={call.startedAt}
                endedAt={call.endedAt}
                attempt={call.attempt}
                previousAttempts={call.attempts.slice(0, -1)}
                headingLevel={2}
                announce={false}
                defaultOpen
              />
            ) : (
              <p className="demo-empty">Tool calls appear here as the agent makes them. Select one in the timeline to inspect it.</p>
            )}
            {checkpoints.length > 1 && (
              <CheckpointRewind
                headingLevel={2}
                checkpoints={checkpoints}
                onRewind={(id) => setNote(`In a real app, a new run would start from "${checkpoints.find((c) => c.id === id)?.label}".`)}
              />
            )}
            {run.permissions.length > 0 && (
              <PermissionLedger
                headingLevel={2}
                permissions={permissionItems(run, () => 'During this run')}
                onRevoke={() => setNote('In a real app, the agent would have to ask from now on.')}
              />
            )}
          </>
        }
      />
      <footer className="demo-status">
        <p role="status">{note}</p>
      </footer>
    </>
  );
}
