import type { AgentEvent, AgentInfo, Budget } from '../events';
import type { HandoffAction } from '../organisms/AgentHandoffBanner';
import type { ApprovalDecision } from '../organisms/ApprovalPrompt';
import type { DiffHunk } from '../organisms/DiffReview';
import type { PlanStep } from '../organisms/PlanEditor';
import type { Risk } from '../molecules/RiskLabel';
import type { ToolCallStatus } from '../molecules/ToolCallHeader';

export interface Step {
  id: string;
  parentId?: string;
  title: string;
  status: 'running' | 'done' | 'failed';
  startedAt: number;
  endedAt?: number;
  error?: string;
  /** The run ended while this step was still running. A late result for it is still recorded. */
  interrupted?: true;
  childIds: string[];
  toolCallIds: string[];
}

export interface ToolCallAttempt {
  attempt: number;
  startedAt: number;
  endedAt?: number;
  error?: string;
}

export interface ToolCall {
  id: string;
  stepId: string;
  tool: string;
  input: unknown;
  status: ToolCallStatus;
  attempt: number;
  startedAt: number;
  endedAt?: number;
  output?: unknown;
  error?: string;
  retryable?: boolean;
  /** The run ended while this call was still running. A late result for it is still recorded. */
  interrupted?: true;
  /** Every attempt, oldest first, including the current one. */
  attempts: ToolCallAttempt[];
}

export interface Approval {
  id: string;
  stepId?: string;
  action: string;
  target?: string;
  risk: Risk;
  reason: string;
  requestedAt: number;
  decision?: ApprovalDecision;
  resolvedAt?: number;
}

export interface Diff {
  id: string;
  stepId?: string;
  file: string;
  hunks: DiffHunk[];
  proposedAt: number;
  resolution?: { accepted: string[]; rejected: string[]; resolvedAt: number };
}

export interface Plan {
  id: string;
  /** As the agent proposed it. */
  steps: PlanStep[];
  proposedAt: number;
  /** As the person approved it. */
  resolution?: { steps: PlanStep[]; resolvedAt: number };
}

export interface Question {
  id: string;
  stepId?: string;
  question: string;
  options?: { value: string; label: string; description?: string }[];
  defaultValue?: string;
  timeoutNote?: string;
  askedAt: number;
  answer?: string;
  answeredAt?: number;
}

export interface RunCheckpoint {
  id: string;
  label: string;
  description?: string;
  createdAt: number;
  /** Top-level steps that had started, and diffs that were resolved, by this point. A rewind keeps these. */
  stepIds: string[];
  diffIds: string[];
}

export interface Permission {
  id: string;
  tool: string;
  scope?: string;
  uses: number;
  grantedAt: number;
  revokedAt?: number;
}

export interface RunTurn {
  id: string;
  label: string;
  failed?: boolean;
  tokens?: number;
  endedAt: number;
}

export interface RunCommand {
  id: string;
  command: string;
  output: { text: string; tone?: 'good' | 'bad' | 'dim' }[];
  status: 'running' | 'done' | 'failed';
  summary?: string;
  startedAt: number;
  endedAt?: number;
}

export interface RunServer {
  id: string;
  name: string;
  status: 'connected' | 'off' | 'sign-in' | 'failed';
  tools: string[];
  changedAt: number;
}

/** A call on its way through the hooks. */
export interface HookedCall {
  callId: string;
  tool: string;
  call: string;
  results: { hookId: string; action: 'pass' | 'change' | 'stop'; text?: string; note?: string }[];
}

/** Everything the agent can wait on a person for. */
export interface OpenRequests {
  approvals: Approval[];
  diffs: Diff[];
  plans: Plan[];
  questions: Question[];
}

export type RunStatus = 'idle' | 'running' | 'waiting' | 'completed' | 'failed' | 'stopped';

export interface RunState {
  runId?: string;
  status: RunStatus;
  agent?: AgentInfo;
  goal?: string;
  budget?: Budget;
  startedAt?: number;
  endedAt?: number;
  error?: string;
  /** Top-level steps in order. Children hang off `Step.childIds`. */
  rootStepIds: string[];
  steps: Record<string, Step>;
  toolCalls: Record<string, ToolCall>;
  /** In request order. One without a `decision` is waiting for the person. */
  approvals: Approval[];
  /** One without a `resolution` is waiting for the person. */
  diffs: Diff[];
  /** One without a `resolution` is waiting for the person. */
  plans: Plan[];
  /** One without `answeredAt` is waiting for the person. */
  questions: Question[];
  /** Oldest first. */
  checkpoints: RunCheckpoint[];
  /** What the agent may do without asking, including what was revoked. */
  permissions: Permission[];
  /** Every time round the agent's loop, oldest first. */
  turns: RunTurn[];
  /** What it ran in its terminal, oldest first. */
  commands: RunCommand[];
  /** In the order they were first heard of. */
  servers: RunServer[];
  /** Calls that went through the hooks, oldest first. */
  hookedCalls: HookedCall[];
  /** Where the agent may go, and where it went or tried to. */
  sandbox: { open: string[]; changedAt?: number; reaches: { id: string; to: string; allowed: boolean }[] };
  /** Why the person stopped the run, if they said. */
  stopReason?: string;
  /** What was still waiting for the person when the run ended. Nothing can answer these any more. */
  unanswered?: OpenRequests;
  usage: { tokens: number; costUsd: number };
  handoff?: { summary: string; nextActions: HandoffAction[]; at: number };
  /** The time of the latest event: a stable "now" for anything derived from the stream. */
  updatedAt?: number;
}

/** A run before its first event. */
export const initialRunState: RunState = {
  status: 'idle',
  rootStepIds: [],
  steps: {},
  toolCalls: {},
  approvals: [],
  diffs: [],
  plans: [],
  questions: [],
  checkpoints: [],
  permissions: [],
  turns: [],
  commands: [],
  servers: [],
  hookedCalls: [],
  sandbox: { open: [], reaches: [] },
  usage: { tokens: 0, costUsd: 0 },
};

/** What the run is waiting on a person for. */
export function openRequests(state: RunState): OpenRequests {
  return {
    approvals: state.approvals.filter((a) => !a.decision),
    diffs: state.diffs.filter((d) => !d.resolution),
    plans: state.plans.filter((p) => !p.resolution),
    questions: state.questions.filter((q) => q.answeredAt === undefined),
  };
}

/** 'waiting' whenever a human decision is open, otherwise 'running'. */
function settle(state: RunState): RunState {
  if (state.status !== 'running' && state.status !== 'waiting') return state;
  return { ...state, status: Object.values(openRequests(state)).some((list) => list.length > 0) ? 'waiting' : 'running' };
}

const isOver = (state: RunState) => state.endedAt !== undefined;

/**
 * Ends the run once. Nothing is left running or waiting: open requests move to `unanswered`, and
 * unfinished steps and calls are closed.
 */
function end(state: RunState, status: 'completed' | 'failed' | 'stopped', at: number): RunState {
  const steps = { ...state.steps };
  for (const step of Object.values(steps)) {
    if (step.status !== 'running') continue;
    steps[step.id] = { ...step, status: status === 'completed' ? 'done' : 'failed', endedAt: at, interrupted: true, ...(status === 'stopped' && { error: 'Stopped' }) };
  }
  const toolCalls = { ...state.toolCalls };
  for (const call of Object.values(toolCalls)) {
    if (call.status !== 'running') continue;
    toolCalls[call.id] = { ...call, status: 'error', endedAt: at, error: 'The run ended before this call finished.', retryable: false, interrupted: true };
  }
  const open = openRequests(state);
  return {
    ...state,
    status,
    endedAt: at,
    commands: state.commands.map((c) => (c.status === 'running' ? { ...c, status: 'failed', endedAt: at, summary: 'Cut short' } : c)),
    steps,
    toolCalls,
    approvals: state.approvals.filter((a) => a.decision),
    diffs: state.diffs.filter((d) => d.resolution),
    plans: state.plans.filter((p) => p.resolution),
    questions: state.questions.filter((q) => q.answeredAt !== undefined),
    ...(Object.values(open).some((list) => list.length > 0) && { unanswered: open }),
  };
}

function finishStep(state: RunState, id: string, change: Pick<Step, 'status' | 'endedAt' | 'error'>): RunState {
  const step = state.steps[id];
  if (!step || (step.status !== 'running' && !step.interrupted)) return state;
  const next = { ...step, ...change };
  delete next.interrupted;
  if (change.error === undefined) delete next.error;
  return { ...state, steps: { ...state.steps, [id]: next } };
}

/** Changes a command that is still running. What it says after its end is a replay. */
const changeCommand = (state: RunState, id: string, change: (command: RunCommand) => RunCommand): RunState => ({
  ...state,
  commands: state.commands.map((c) => (c.id === id && c.status === 'running' ? change(c) : c)),
});

function patch<T>(record: Record<string, T>, id: string, change: Partial<T>): Record<string, T> {
  const current = record[id];
  return current ? { ...record, [id]: { ...current, ...change } } : record;
}

/**
 * Pure reducer from one event to the next state.
 * Events for another run, or that reference unknown steps or calls, are ignored rather than thrown:
 * a live UI must survive a flaky or out-of-order stream. So is anything already recorded, which makes it
 * safe to replay a run from its start after a reconnect: the first answer, result or ending stands.
 */
export function reduceRun(state: RunState, event: AgentEvent): RunState {
  if (event.type === 'run.started') {
    if (event.runId === state.runId) return state;
    return {
      ...initialRunState,
      runId: event.runId,
      status: 'running',
      agent: event.agent,
      goal: event.goal,
      ...(event.budget && { budget: event.budget }),
      startedAt: event.ts,
      updatedAt: event.ts,
    };
  }
  if (!state.runId || event.runId !== state.runId) return state;

  const s: RunState = { ...state, updatedAt: Math.max(state.updatedAt ?? 0, event.ts) };

  switch (event.type) {
    case 'step.started': {
      if (s.steps[event.stepId] || isOver(s)) return s;
      const step: Step = {
        id: event.stepId,
        title: event.title,
        status: 'running',
        startedAt: event.ts,
        childIds: [],
        toolCallIds: [],
        ...(event.parentId && { parentId: event.parentId }),
      };
      const parent = event.parentId ? s.steps[event.parentId] : undefined;
      const steps = { ...s.steps, [step.id]: step };
      if (parent) steps[parent.id] = { ...parent, childIds: [...parent.childIds, step.id] };
      return {
        ...s,
        steps,
        rootStepIds: parent ? s.rootStepIds : [...s.rootStepIds, step.id],
      };
    }
    case 'step.completed':
      return finishStep(s, event.stepId, { status: 'done', endedAt: event.ts });
    case 'step.failed':
      return finishStep(s, event.stepId, { status: 'failed', endedAt: event.ts, error: event.error });

    case 'tool.call.started': {
      const step = s.steps[event.stepId];
      if (!step || isOver(s)) return s;
      const existing = s.toolCalls[event.callId];
      // A retry has a higher attempt number. Anything else is a repeat, and must not reopen the call.
      if (existing && event.attempt <= existing.attempt) return s;
      const attempt: ToolCallAttempt = { attempt: event.attempt, startedAt: event.ts };
      const call: ToolCall = {
        id: event.callId,
        stepId: event.stepId,
        tool: event.tool,
        input: event.input,
        status: 'running',
        attempt: event.attempt,
        startedAt: event.ts,
        attempts: [...(existing?.attempts ?? []), attempt],
      };
      return {
        ...s,
        toolCalls: { ...s.toolCalls, [call.id]: call },
        steps: existing ? s.steps : patch(s.steps, step.id, { toolCallIds: [...step.toolCallIds, call.id] }),
      };
    }
    case 'tool.call.completed':
    case 'tool.call.failed': {
      const call = s.toolCalls[event.callId];
      if (!call || (call.status !== 'running' && !call.interrupted)) return s;
      // The result of an earlier attempt, replayed while a retry is running.
      if (event.ts < call.startedAt) return s;
      const failed = event.type === 'tool.call.failed';
      const attempts = call.attempts.map((a, i) =>
        i === call.attempts.length - 1
          ? { ...a, endedAt: event.ts, ...(failed && { error: event.error }) }
          : a,
      );
      const next: ToolCall = failed
        ? { ...call, status: 'error', endedAt: event.ts, error: event.error, retryable: event.retryable, attempts }
        : { ...call, status: 'success', endedAt: event.ts, output: event.output, attempts };
      delete next.interrupted;
      if (!failed) {
        delete next.error;
        delete next.retryable;
      }
      return { ...s, toolCalls: { ...s.toolCalls, [call.id]: next } };
    }

    case 'approval.requested': {
      if (isOver(s) || s.approvals.some((a) => a.id === event.approvalId)) return s;
      const approval: Approval = {
        id: event.approvalId,
        action: event.action,
        risk: event.risk,
        reason: event.reason,
        requestedAt: event.ts,
        ...(event.stepId && { stepId: event.stepId }),
        ...(event.target && { target: event.target }),
      };
      return settle({ ...s, approvals: [...s.approvals, approval] });
    }
    case 'approval.resolved':
      return settle({
        ...s,
        approvals: s.approvals.map((a) =>
          a.id === event.approvalId && !a.decision ? { ...a, decision: event.decision, resolvedAt: event.ts } : a,
        ),
      });

    case 'diff.proposed': {
      if (isOver(s) || s.diffs.some((d) => d.id === event.diffId)) return s;
      const diff: Diff = {
        id: event.diffId,
        file: event.file,
        hunks: event.hunks,
        proposedAt: event.ts,
        ...(event.stepId && { stepId: event.stepId }),
      };
      return settle({ ...s, diffs: [...s.diffs, diff] });
    }
    case 'diff.resolved':
      return settle({
        ...s,
        diffs: s.diffs.map((d) =>
          d.id === event.diffId && !d.resolution
            ? { ...d, resolution: { accepted: event.accepted, rejected: event.rejected, resolvedAt: event.ts } }
            : d,
        ),
      });

    case 'plan.proposed':
      if (isOver(s) || s.plans.some((p) => p.id === event.planId)) return s;
      return settle({ ...s, plans: [...s.plans, { id: event.planId, steps: event.steps, proposedAt: event.ts }] });
    case 'plan.resolved':
      return settle({
        ...s,
        plans: s.plans.map((p) =>
          p.id === event.planId && !p.resolution ? { ...p, resolution: { steps: event.steps, resolvedAt: event.ts } } : p,
        ),
      });

    case 'question.asked': {
      if (isOver(s) || s.questions.some((q) => q.id === event.questionId)) return s;
      const question: Question = {
        id: event.questionId,
        question: event.question,
        askedAt: event.ts,
        ...(event.stepId && { stepId: event.stepId }),
        ...(event.options && { options: event.options }),
        ...(event.defaultValue !== undefined && { defaultValue: event.defaultValue }),
        ...(event.timeoutNote && { timeoutNote: event.timeoutNote }),
      };
      return settle({ ...s, questions: [...s.questions, question] });
    }
    case 'question.answered':
      return settle({
        ...s,
        questions: s.questions.map((q) =>
          q.id === event.questionId && q.answeredAt === undefined ? { ...q, answer: event.answer, answeredAt: event.ts } : q,
        ),
      });

    case 'checkpoint.created': {
      if (isOver(s) || s.checkpoints.some((c) => c.id === event.checkpointId)) return s;
      const checkpoint: RunCheckpoint = {
        id: event.checkpointId,
        label: event.label,
        createdAt: event.ts,
        stepIds: s.rootStepIds,
        diffIds: s.diffs.filter((d) => d.resolution).map((d) => d.id),
        ...(event.description && { description: event.description }),
      };
      return { ...s, checkpoints: [...s.checkpoints, checkpoint] };
    }

    // Permissions outlive the run, so these also count after it ends.
    case 'permission.granted': {
      const uses = event.uses ?? 0;
      if (s.permissions.some((p) => p.id === event.permissionId)) {
        return { ...s, permissions: s.permissions.map((p) => (p.id === event.permissionId ? { ...p, uses: Math.max(p.uses, uses) } : p)) };
      }
      const permission: Permission = { id: event.permissionId, tool: event.tool, uses, grantedAt: event.ts, ...(event.scope && { scope: event.scope }) };
      return { ...s, permissions: [...s.permissions, permission] };
    }
    case 'permission.revoked':
      return {
        ...s,
        permissions: s.permissions.map((p) => (p.id === event.permissionId && p.revokedAt === undefined ? { ...p, revokedAt: event.ts } : p)),
      };

    case 'usage':
      // Cumulative, so a lower number is an old event replayed.
      return { ...s, usage: { tokens: Math.max(s.usage.tokens, event.tokens), costUsd: Math.max(s.usage.costUsd, event.costUsd ?? 0) } };

    case 'turn.completed': {
      if (isOver(s) || s.turns.some((t) => t.id === event.turnId)) return s;
      return { ...s, turns: [...s.turns, { id: event.turnId, label: event.label, endedAt: event.ts, ...(event.failed && { failed: true }), ...(event.tokens !== undefined && { tokens: event.tokens }) }] };
    }
    case 'command.started': {
      if (isOver(s) || s.commands.some((c) => c.id === event.commandId)) return s;
      return { ...s, commands: [...s.commands, { id: event.commandId, command: event.command, output: [], status: 'running', startedAt: event.ts }] };
    }
    case 'command.output':
      return changeCommand(s, event.commandId, (c) => (event.line === c.output.length ? { ...c, output: [...c.output, { text: event.text, ...(event.tone && { tone: event.tone }) }] } : c));
    case 'command.ended':
      return changeCommand(s, event.commandId, (c) => ({ ...c, status: event.failed ? 'failed' : 'done', endedAt: event.ts, ...(event.summary && { summary: event.summary }) }));
    case 'server.changed': {
      const { serverId: id, name, status, tools } = event;
      const known = s.servers.find((server) => server.id === id);
      if (known && event.ts < known.changedAt) return s;
      const server: RunServer = { id, name, status, tools, changedAt: event.ts };
      return { ...s, servers: known ? s.servers.map((other) => (other === known ? server : other)) : [...s.servers, server] };
    }
    case 'call.proposed':
      if (isOver(s) || s.hookedCalls.some((c) => c.callId === event.callId)) return s;
      return { ...s, hookedCalls: [...s.hookedCalls, { callId: event.callId, tool: event.tool, call: event.call, results: [] }] };
    case 'hook.answered': {
      const { hookId, action, text, note } = event;
      const result = { hookId, action, ...(text !== undefined && { text }), ...(note && { note }) };
      return { ...s, hookedCalls: s.hookedCalls.map((c) => (c.callId === event.callId && !c.results.some((r) => r.hookId === hookId) ? { ...c, results: [...c.results, result] } : c)) };
    }
    case 'sandbox.changed':
      if (event.ts < (s.sandbox.changedAt ?? 0)) return s;
      return { ...s, sandbox: { ...s.sandbox, open: event.open, changedAt: event.ts } };
    case 'sandbox.reached': {
      if (s.sandbox.reaches.some((r) => r.id === event.reachId)) return s;
      return { ...s, sandbox: { ...s.sandbox, reaches: [...s.sandbox.reaches, { id: event.reachId, to: event.to, allowed: event.allowed }] } };
    }

    case 'run.completed':
      return isOver(s) ? s : end(s, 'completed', event.ts);
    case 'run.failed':
      return isOver(s) ? s : { ...end(s, 'failed', event.ts), error: event.error };
    case 'run.stopped':
      return isOver(s) ? s : { ...end(s, 'stopped', event.ts), ...(event.reason && { stopReason: event.reason }) };
    case 'handoff':
      return { ...s, handoff: { summary: event.summary, nextActions: event.nextActions, at: event.ts } };
  }
}
