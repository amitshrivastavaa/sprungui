import type { AgentEvent } from '@sprungui/react';
import type { Decision } from './DecisionTrail';

/** Every answered approval, newest first. The event model does not say who answered, so pass the person. */
export function decisionsFromEvents(events: readonly AgentEvent[], person: string, locale = 'en-GB'): Decision[] {
  const agents = new Map<string, string>();
  const asked = new Map<string, Extract<AgentEvent, { type: 'approval.requested' }>>();
  const out: Decision[] = [];
  for (const e of events) {
    if (e.type === 'run.started') agents.set(e.runId, e.agent.name);
    else if (e.type === 'approval.requested') asked.set(`${e.runId}:${e.approvalId}`, e);
    else if (e.type === 'approval.resolved') {
      const q = asked.get(`${e.runId}:${e.approvalId}`);
      // Only the first answer counts: a resent event, or a late second one, changes nothing.
      if (!q || out.some((d) => d.id === `${e.runId}:${e.approvalId}`)) continue;
      const date = new Date(e.ts);
      out.push({
        id: `${e.runId}:${e.approvalId}`,
        day: date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }),
        time: date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
        agent: agents.get(e.runId) ?? 'an agent',
        action: q.action,
        outcome: e.decision === 'deny' ? 'denied' : 'allowed',
        by: { kind: 'person', name: person },
        risk: q.risk,
        evidence: [
          { label: 'Asked', value: `${Math.round((e.ts - q.ts) / 1000)} seconds before` },
          { label: 'They saw', value: q.reason },
          ...(q.target ? [{ label: 'On', value: q.target }] : []),
          ...(e.decision === 'always-allow' ? [{ label: 'Scope', value: 'Allowed from now on, without asking' }] : []),
        ],
      });
    }
  }
  return out.reverse();
}
