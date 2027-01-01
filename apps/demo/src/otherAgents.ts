import type { InboxItem } from '@sprungui/react';

const min = 60_000;

/** Work waiting from other (pretend) agents, so the inbox shows more than this one run. */
export function otherAgents(now: number): InboxItem[] {
  return [
    { id: 'q1', kind: 'question', title: 'Which photo should go on the invitation?', agentName: 'Party Helper', createdAt: now - 14 * min, urgency: 'normal', detail: 'The lake or the long table' },
    { id: 'f1', kind: 'failed-run', title: 'Pay the piano tuner', agentName: 'Invoice Clerk', createdAt: now - 42 * min, urgency: 'high', detail: 'The bank asked for a new code' },
    { id: 'r1', kind: 'review', title: 'Read the letter to the landlord', agentName: 'Letter Writer', createdAt: now - 6 * min, urgency: 'low', detail: 'One page' },
  ];
}
