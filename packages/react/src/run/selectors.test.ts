import { expect, test } from 'vitest';
import type { AgentEventBody } from '../events';
import { scenarioEvents } from '../simulator/createSimulator';
import { deployFix } from '../simulator/scenarios/deployFix';
import { initialRunState, openRequests, reduceRun } from './reduceRun';
import { checkpointItems, inboxItems, permissionItems, skyAgent, timelineSteps } from './selectors';

const events = scenarioEvents(deployFix);
const upTo = (type: string) => events.slice(0, events.findIndex((e) => e.type === type) + 1).reduce(reduceRun, initialRunState);

test('a step with an open approval shows as waiting, and the approval is an inbox item', () => {
  const state = upTo('approval.requested');
  const install = timelineSteps(state).find((s) => s.id === 'install');
  expect(install?.status).toBe('waiting');
  expect(inboxItems(state)).toMatchObject([{ kind: 'approval', title: 'Allow npm install zod@3?', urgency: 'normal' }]);
});

test('nested steps and tool calls map into the timeline', () => {
  const state = events.reduce(reduceRun, initialRunState);
  const verify = timelineSteps(state).find((s) => s.id === 'verify');
  expect(verify?.children?.map((c) => c.id)).toEqual(['verify-tests', 'verify-build']);
  const investigate = timelineSteps(state)[0];
  expect(investigate?.toolCalls?.map((c) => [c.tool, c.status, c.attempt])).toEqual([
    ['read_logs', 'success', 1],
    ['run_tests', 'success', 2],
  ]);
});

const play = (...bodies: AgentEventBody[]) =>
  [{ type: 'run.started', agent: { id: 'a', name: 'Agent' }, goal: 'g' } as const, ...bodies]
    .map((body, i) => ({ ...body, runId: 'r', ts: i * 1000 }))
    .reduce(reduceRun, initialRunState);

const plan: AgentEventBody = { type: 'plan.proposed', planId: 'p', steps: [{ id: '1', text: 'Look' }] };
const question: AgentEventBody = { type: 'question.asked', questionId: 'q', stepId: 's', question: 'Which one?' };
const step = (stepId: string): AgentEventBody => ({ type: 'step.started', stepId, title: `Step ${stepId}` });

test('plans and questions wait for a person until the first answer', () => {
  const asked = play(plan, step('s'), question);
  expect(asked.status).toBe('waiting');
  expect(inboxItems(asked).map((i) => [i.kind, i.title])).toEqual([['review', 'Review the plan'], ['question', 'Which one?']]);
  expect(timelineSteps(asked)[0]!.status).toBe('waiting');
  expect(skyAgent(asked)).toMatchObject({ status: 'waiting', detail: 'has a plan to review' });

  const answered = play(
    plan,
    question,
    { type: 'plan.resolved', planId: 'p', steps: [] },
    { type: 'plan.resolved', planId: 'p', steps: [{ id: '2', text: 'Late' }] },
    // An empty answer is still an answer.
    { type: 'question.answered', questionId: 'q', answer: '' },
    { type: 'question.answered', questionId: 'q', answer: 'late' },
  );
  expect(answered.status).toBe('running');
  expect(answered.plans[0]!.resolution!.steps).toEqual([]);
  expect(answered.questions[0]!.answer).toBe('');
});

test('stopping is not a failure, and closes everything that was open', () => {
  const s = play(plan, step('s'), question, { type: 'run.stopped', reason: 'Wrong repo' }, { type: 'run.failed', error: 'aborted' });
  expect(s).toMatchObject({ status: 'stopped', stopReason: 'Wrong repo' });
  expect(s.error).toBeUndefined();
  expect(Object.values(openRequests(s)).flat()).toEqual([]);
  expect(s.unanswered).toMatchObject({ plans: [{ id: 'p' }], questions: [{ id: 'q' }] });
  expect(s.steps.s).toMatchObject({ status: 'failed', error: 'Stopped' });
  expect(inboxItems(s)).toEqual([]);
  expect(skyAgent(s).status).toBe('blocked');
});

test('a checkpoint lists the steps and applied changes after it, newest first', () => {
  const lines = [{ type: 'add' as const, content: 'x', newNumber: 1 }];
  const hunks = [{ id: 'h1', header: '@@', lines }, { id: 'h2', header: '@@', lines }];
  const events: AgentEventBody[] = [
    { type: 'checkpoint.created', checkpointId: 'c1', label: 'Start' },
    step('a'),
    { type: 'diff.proposed', diffId: 'd', file: 'a.ts', hunks },
    { type: 'diff.resolved', diffId: 'd', accepted: ['h1'], rejected: ['h2'] },
    { type: 'checkpoint.created', checkpointId: 'c2', label: 'Edited' },
  ];
  expect(checkpointItems(play())).toEqual([]);
  const now = checkpointItems(play(...events));
  expect(now.map((c) => c.id)).toEqual(['c2', 'c1']);
  expect(now[1]!.undoes).toEqual({ files: [{ path: 'a.ts', added: 1, removed: 0 }], steps: ['Step a'] });
  const later = checkpointItems(play(...events, step('b')));
  expect(later.map((c) => [c.id, c.undoes?.steps])).toEqual([['now', undefined], ['c2', ['Step b']], ['c1', ['Step a', 'Step b']]]);
});

test('a replayed grant updates uses but never undoes a revoke', () => {
  const grant: AgentEventBody = { type: 'permission.granted', permissionId: 'p', tool: 'npm install', scope: 'web/' };
  const s = play(grant, { ...grant, uses: 3 }, { type: 'run.completed' }, { type: 'permission.revoked', permissionId: 'p' }, grant);
  expect(permissionItems(s)).toEqual([
    { id: 'p', tool: 'npm install', agent: 'Agent', scope: 'web/', granted: '1970-01-01', uses: 3, revoked: true },
  ]);
});
