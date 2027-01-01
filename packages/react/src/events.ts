/**
 * The event model: the one integration point between an agent backend and the kit.
 * Any backend that can emit these events (over SSE, a WebSocket, a log replay or the bundled simulator)
 * can drive every organism through `useAgentRun`. Components never import this file.
 */
import type { Risk } from './molecules/RiskLabel';
import type { ApprovalDecision } from './organisms/ApprovalPrompt';
import type { DiffHunk } from './organisms/DiffReview';
import type { HandoffAction } from './organisms/AgentHandoffBanner';
import type { PlanStep } from './organisms/PlanEditor';

export interface AgentInfo {
  id: string;
  name: string;
}

export interface Budget {
  limit: number;
  unit: 'tokens' | 'usd';
}

/** Event payloads without the envelope. Scenarios are written in this shape. */
export type AgentEventBody =
  | { type: 'run.started'; agent: AgentInfo; goal: string; budget?: Budget }
  | { type: 'step.started'; stepId: string; parentId?: string; title: string }
  | { type: 'step.completed'; stepId: string }
  | { type: 'step.failed'; stepId: string; error: string }
  | { type: 'tool.call.started'; callId: string; stepId: string; tool: string; input: unknown; attempt: number }
  | { type: 'tool.call.completed'; callId: string; output: unknown }
  | { type: 'tool.call.failed'; callId: string; error: string; retryable: boolean }
  | {
      type: 'approval.requested';
      approvalId: string;
      stepId?: string;
      action: string;
      target?: string;
      risk: Risk;
      reason: string;
    }
  | { type: 'approval.resolved'; approvalId: string; decision: ApprovalDecision }
  | { type: 'diff.proposed'; diffId: string; stepId?: string; file: string; hunks: DiffHunk[] }
  | { type: 'diff.resolved'; diffId: string; accepted: string[]; rejected: string[] }
  /** What the agent means to do. The run waits until a person approves it, usually after editing. */
  | { type: 'plan.proposed'; planId: string; steps: PlanStep[] }
  /** The plan as the person approved it, which is the one to follow. */
  | { type: 'plan.resolved'; planId: string; steps: PlanStep[] }
  | {
      type: 'question.asked';
      questionId: string;
      stepId?: string;
      question: string;
      /** Leave out for a free-text question. */
      options?: { value: string; label: string; description?: string }[];
      /** The option the agent would pick. */
      defaultValue?: string;
      /** What happens if nobody answers. */
      timeoutNote?: string;
    }
  /** `answer` is an option's value or the person's own words. */
  | { type: 'question.answered'; questionId: string; answer: string }
  /** A point the backend can go back to. Rewinding starts a new run, with its own `runId`. */
  | { type: 'checkpoint.created'; checkpointId: string; label: string; description?: string }
  /**
   * The agent may now use `tool` without asking. `uses` is cumulative: send the event again to update it.
   * Granting again after a revoke needs a new `permissionId`, so a replayed event can't undo the revoke.
   */
  | { type: 'permission.granted'; permissionId: string; tool: string; scope?: string; uses?: number }
  | { type: 'permission.revoked'; permissionId: string }
  /** Cumulative usage so far, not a delta, so a replayed or duplicated event is harmless. */
  | { type: 'usage'; tokens: number; costUsd?: number }
  /** One time round the agent's loop is over: it thought, did something and looked at the result. `tokens` are those of this turn alone. */
  | { type: 'turn.completed'; turnId: string; label: string; failed?: boolean; tokens?: number }
  | { type: 'command.started'; commandId: string; command: string }
  /** `line` counts from 0 for each command, so a replayed line is not written twice. */
  | { type: 'command.output'; commandId: string; line: number; text: string; tone?: 'good' | 'bad' | 'dim' }
  | { type: 'command.ended'; commandId: string; failed?: boolean; summary?: string }
  /** A tool server, such as one that speaks MCP. Send it again whenever its status or tools change. */
  | { type: 'server.changed'; serverId: string; name: string; status: 'connected' | 'off' | 'sign-in' | 'failed'; tools: string[] }
  /** The agent wants to run this. The hooks look at it before `tool.call.started`, which has the same `callId`. */
  | { type: 'call.proposed'; callId: string; tool: string; call: string }
  | { type: 'hook.answered'; callId: string; hookId: string; action: 'pass' | 'change' | 'stop'; text?: string; note?: string }
  /** Where the agent may go, by your own ids for the places. The whole list, each time it changes. */
  | { type: 'sandbox.changed'; open: string[] }
  | { type: 'sandbox.reached'; reachId: string; to: string; allowed: boolean }
  | { type: 'run.completed' }
  | { type: 'run.failed'; error: string }
  /** A person stopped the run. Not a failure. */
  | { type: 'run.stopped'; reason?: string }
  | { type: 'handoff'; summary: string; nextActions: HandoffAction[] };

/** Every event carries the run it belongs to and a timestamp (epoch ms). */
export type AgentEvent = AgentEventBody & { runId: string; ts: number };

export type AgentEventType = AgentEvent['type'];
