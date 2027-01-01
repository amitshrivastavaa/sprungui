import { expect, test } from 'vitest';
import type { AgentEvent, AgentEventBody } from '../events';
import { initialRunState, reduceRun } from './reduceRun';
import { hookedCall, stepMarks, toolServers } from './selectors';

const run = (bodies: [number, AgentEventBody][]) => {
  const events = bodies.map(([ts, body]) => ({ ...body, runId: 'r', ts }) as AgentEvent);
  const once = events.reduce(reduceRun, initialRunState);
  // After a reconnect the whole run may come again.
  expect(events.slice(1).reduce(reduceRun, once)).toEqual(once);
  return once;
};
const start: [number, AgentEventBody] = [0, { type: 'run.started', agent: { id: 'a', name: 'Agent' }, goal: 'Mend it' }];

test('a command collects its lines, and one still running is cut short by the end of the run', () => {
  const s = run([
    start,
    [1, { type: 'command.started', commandId: 'c', command: 'npm test' }],
    [2, { type: 'command.output', commandId: 'c', line: 0, text: 'one' }],
    [3, { type: 'command.output', commandId: 'c', line: 1, text: 'two', tone: 'bad' }],
    [4, { type: 'command.ended', commandId: 'c', failed: true, summary: '1 failed' }],
    [5, { type: 'command.started', commandId: 'd', command: 'sleep' }],
    [6, { type: 'run.stopped' }],
  ]);
  expect(s.commands).toMatchObject([
    { status: 'failed', summary: '1 failed', output: [{ text: 'one' }, { text: 'two', tone: 'bad' }] },
    { status: 'failed', summary: 'Cut short' },
  ]);
});

test('servers, the tool in use, hooks, turns and the sandbox', () => {
  const s = run([
    start,
    [1, { type: 'server.changed', serverId: 'db', name: 'Orders', status: 'sign-in', tools: ['query'] }],
    [2, { type: 'server.changed', serverId: 'db', name: 'Orders', status: 'connected', tools: ['query'] }],
    [3, { type: 'server.changed', serverId: 'web', name: 'Web', status: 'failed', tools: [] }],
    [4, { type: 'step.started', stepId: 's', title: 'Look' }],
    [5, { type: 'call.proposed', callId: 'c', tool: 'query', call: 'drop table' }],
    [6, { type: 'hook.answered', callId: 'c', hookId: 'safe', action: 'change', text: 'select 1' }],
    [7, { type: 'tool.call.started', callId: 'c', stepId: 's', tool: 'query', input: {}, attempt: 1 }],
    [8, { type: 'turn.completed', turnId: 't1', label: 'Asks' }],
    [9, { type: 'sandbox.changed', open: ['db'] }],
    [10, { type: 'sandbox.reached', reachId: 'r1', to: 'db', allowed: true }],
  ]);
  expect(toolServers(s)).toEqual({
    servers: [{ id: 'db', name: 'Orders', tools: ['query'] }, { id: 'web', name: 'Web', tools: [], status: 'failed' }],
    connected: ['db'],
    calling: { server: 'db', tool: 'query' },
  });
  expect(hookedCall(s)).toMatchObject({ callId: 'c', call: 'drop table', done: true, results: [{ action: 'change', text: 'select 1' }] });
  expect(s.turns).toHaveLength(1);
  expect(s.sandbox).toMatchObject({ open: ['db'], reaches: [{ to: 'db', allowed: true }] });
});

test('step marks leave out the time spent waiting for a person, once where two waits overlap', () => {
  const s = run([
    start,
    [0, { type: 'step.started', stepId: 'a', title: 'A' }],
    [4_000, { type: 'step.completed', stepId: 'a' }],
    [5_000, { type: 'step.started', stepId: 'b', title: 'B' }],
    [6_000, { type: 'approval.requested', approvalId: 'x', action: 'x', risk: 'low', reason: '' }],
    [8_000, { type: 'question.asked', questionId: 'q', question: '?' }],
    [16_000, { type: 'approval.resolved', approvalId: 'x', decision: 'allow-once' }],
    [18_000, { type: 'question.answered', questionId: 'q', answer: 'y' }],
    [20_000, { type: 'step.completed', stepId: 'b' }],
  ]);
  expect(stepMarks(s)).toEqual([4, 8]);
});
