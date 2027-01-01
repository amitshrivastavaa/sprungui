// Adapters from RunState to the plain props the organisms take.
import type { Checkpoint } from '../organisms/CheckpointRewind';
import type { SkyAgent } from '../organisms/FleetSky';
import type { InboxItem, InboxUrgency } from '../organisms/NeedsYouInbox';
import type { StandingPermission } from '../organisms/PermissionLedger';
import type { TimelineStep } from '../organisms/RunTimeline';
import { formatDuration } from '../internal/formatDuration';
import { openRequests, type RunState } from './reduceRun';

/** The step tree, with steps that have an open approval, diff or question marked as waiting. */
export function timelineSteps(state: RunState): TimelineStep[] {
  const open = openRequests(state);
  const waiting = new Set([...open.approvals, ...open.diffs, ...open.questions].map((r) => r.stepId));
  const toStep = (id: string): TimelineStep[] => {
    const s = state.steps[id];
    if (!s) return [];
    return [
      {
        id: s.id,
        title: s.title,
        status: waiting.has(s.id) && s.status === 'running' ? 'waiting' : s.status,
        startedAt: s.startedAt,
        endedAt: s.endedAt,
        error: s.error,
        toolCalls: s.toolCallIds.flatMap((cid) => {
          const c = state.toolCalls[cid];
          return c
            ? [{ id: c.id, tool: c.tool, status: c.status, startedAt: c.startedAt, endedAt: c.endedAt, attempt: c.attempt, error: c.error }]
            : [];
        }),
        children: s.childIds.flatMap(toStep),
      },
    ];
  };
  return state.rootStepIds.flatMap(toStep);
}

const riskUrgency: Record<string, InboxUrgency> = { high: 'high', medium: 'normal', low: 'low' };

/** What this run is waiting on a person for, as inbox items. */
export function inboxItems(state: RunState): InboxItem[] {
  const agentName = state.agent?.name ?? 'Agent';
  const open = openRequests(state);
  const items: InboxItem[] = [
    ...open.approvals.map((a) => ({
      id: `${state.runId}:${a.id}`,
      kind: 'approval' as const,
      title: `Allow ${a.action}?`,
      detail: a.target,
      agentName,
      createdAt: a.requestedAt,
      urgency: riskUrgency[a.risk] ?? 'normal',
    })),
    ...open.diffs.map((d) => ({
      id: `${state.runId}:${d.id}`,
      kind: 'review' as const,
      title: `Review changes to ${d.file}`,
      detail: `${d.hunks.length} ${d.hunks.length === 1 ? 'hunk' : 'hunks'}`,
      agentName,
      createdAt: d.proposedAt,
      urgency: 'normal' as const,
    })),
    ...open.plans.map((p) => ({
      id: `${state.runId}:${p.id}`,
      kind: 'review' as const,
      title: 'Review the plan',
      detail: `${p.steps.length} ${p.steps.length === 1 ? 'step' : 'steps'}`,
      agentName,
      createdAt: p.proposedAt,
      urgency: 'normal' as const,
    })),
    ...open.questions.map((q) => ({
      id: `${state.runId}:${q.id}`,
      kind: 'question' as const,
      title: q.question,
      agentName,
      createdAt: q.askedAt,
      urgency: 'normal' as const,
    })),
  ];
  if (state.status === 'failed') {
    items.push({
      id: `${state.runId}:failed`,
      kind: 'failed-run',
      title: state.goal ?? 'Run failed',
      detail: state.error,
      agentName,
      createdAt: state.endedAt ?? 0,
      urgency: 'high',
    });
  }
  return items;
}

/** This run as one agent in a FleetSky. */
export function skyAgent(state: RunState): SkyAgent {
  const open = openRequests(state);
  const [approval] = open.approvals;
  const detail = approval
    ? `wants to run ${approval.action}`
    : open.diffs.length > 0
      ? 'has changes to review'
      : open.plans.length > 0
        ? 'has a plan to review'
        : open.questions.length > 0
          ? 'has a question'
          : undefined;
  const status = { idle: 'blocked', running: 'running', waiting: 'waiting', completed: 'done', failed: 'failed', stopped: 'blocked' } as const;
  return {
    id: state.runId ?? 'run',
    name: state.agent?.name ?? 'Agent',
    status: status[state.status],
    detail,
  };
}

/**
 * Checkpoints for CheckpointRewind: newest first, starting with where the run is now, each with the
 * steps and applied changes that going back to it would undo.
 */
export function checkpointItems(state: RunState): Checkpoint[] {
  if (state.checkpoints.length === 0) return [];
  const time = (at: number) => formatDuration(at - (state.startedAt ?? at));
  const items = state.checkpoints.map((c): Checkpoint => {
    const steps = state.rootStepIds.filter((id) => !c.stepIds.includes(id)).map((id) => state.steps[id]!.title);
    const files = state.diffs.flatMap((d) => {
      const accepted = d.resolution?.accepted ?? [];
      if (accepted.length === 0 || c.diffIds.includes(d.id)) return [];
      const lines = d.hunks.filter((h) => accepted.includes(h.id)).flatMap((h) => h.lines);
      return [{ path: d.file, added: lines.filter((l) => l.type === 'add').length, removed: lines.filter((l) => l.type === 'remove').length }];
    });
    return { id: c.id, label: c.label, description: c.description, time: time(c.createdAt), ...((steps.length > 0 || files.length > 0) && { undoes: { files, steps } }) };
  });
  // Nothing has happened since the last checkpoint: that is where the run is.
  if (!items.at(-1)!.undoes) return items.reverse();
  const latest = state.steps[state.rootStepIds.at(-1)!];
  return [{ id: 'now', label: latest?.title ?? 'Latest changes', time: time(state.updatedAt ?? 0) }, ...items.reverse()];
}

/**
 * Permissions for PermissionLedger. `granted` words when each was given; by default it is the UTC date,
 * which is the same on the server and in the browser.
 */
export function permissionItems(
  state: RunState,
  granted: (at: number) => StandingPermission['granted'] = (at) => new Date(at).toISOString().slice(0, 10),
): StandingPermission[] {
  return state.permissions.map((p) => ({
    id: p.id,
    tool: p.tool,
    agent: state.agent?.name ?? 'Agent',
    scope: p.scope ?? 'Anywhere',
    granted: granted(p.grantedAt),
    uses: p.uses,
    revoked: p.revokedAt !== undefined,
  }));
}

/** Every tool server, which are connected, and the one whose tool is in use. */
export function toolServers(state: RunState): { servers: { id: string; name: string; status?: 'sign-in' | 'failed'; tools: string[] }[]; connected?: string[]; calling?: { server: string; tool: string } } {
  const running = Object.values(state.toolCalls).filter((c) => c.status === 'running');
  const used = state.servers.flatMap((s) => (s.status === 'connected' ? running.filter((c) => s.tools.includes(c.tool)).map((c) => ({ server: s.id, tool: c.tool, at: c.startedAt })) : []));
  const latest = used.sort((a, b) => b.at - a.at)[0];
  return {
    servers: state.servers.map(({ id, name, status, tools }) => ({ id, name, tools, ...((status === 'sign-in' || status === 'failed') && { status }) })),
    connected: state.servers.filter((s) => s.status === 'connected').map((s) => s.id),
    ...(latest && { calling: { server: latest.server, tool: latest.tool } }),
  };
}

/** The call that is in the hooks now, or was last, ready to show. Use `callId` as the `key`. */
export function hookedCall(state: RunState): { callId: string; call: string; tool: string; results: RunState['hookedCalls'][number]['results']; done: boolean } | undefined {
  const last = state.hookedCalls[state.hookedCalls.length - 1];
  return last && { callId: last.callId, call: last.call, tool: last.tool, results: last.results, done: !!state.toolCalls[last.callId] };
}

/**
 * The seconds from the start at which each top-level step ended. Time spent waiting for a person is left out,
 * so two runs can be compared by what the agent did.
 */
export function stepMarks(state: RunState): number[] {
  const waits = [
    ...state.approvals.map((a) => [a.requestedAt, a.resolvedAt]),
    ...state.diffs.map((d) => [d.proposedAt, d.resolution?.resolvedAt]),
    ...state.plans.map((p) => [p.proposedAt, p.resolution?.resolvedAt]),
    ...state.questions.map((q) => [q.askedAt, q.answeredAt]),
  ]
    .filter((w): w is [number, number] => w[1] !== undefined)
    .sort((a, b) => a[0] - b[0]);
  return state.rootStepIds.flatMap((id) => {
    const at = state.steps[id]?.endedAt;
    if (at === undefined) return [];
    let waited = 0;
    let from = 0;
    // Two requests can be open at once; that time counts once.
    for (const [a, b] of waits) {
      waited += Math.max(0, Math.min(b, at) - Math.max(a, from));
      from = Math.max(from, Math.min(b, at));
    }
    return [(at - (state.startedAt ?? at) - waited) / 1000];
  });
}
