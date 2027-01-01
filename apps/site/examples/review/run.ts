// The run behind the pull request: what the agent did, as the events a backend would send. Everything in it is made up.
import { initialRunState, reduceRun, type AgentEvent, type AgentEventBody, type DiffHunk } from '@sprungui/react';

export const timeHunks: DiffHunk[] = [
  {
    id: 'zone',
    header: '@@ -4,5 +4,6 @@ classTime',
    lines: [
      { type: 'context', content: '// The start of a class, as visitors read it.', oldNumber: 4, newNumber: 4 },
      { type: 'remove', content: 'export function classTime(start: Date) {', oldNumber: 5 },
      { type: 'add', content: 'export function classTime(start: Date, timeZone: string) {', newNumber: 5 },
      { type: 'context', content: "  return start.toLocaleTimeString('en-GB', {", oldNumber: 6, newNumber: 6 },
      { type: 'context', content: "    timeStyle: 'short',", oldNumber: 7, newNumber: 7 },
      { type: 'add', content: '    timeZone,', newNumber: 8 },
      { type: 'context', content: '  });', oldNumber: 8, newNumber: 9 },
    ],
  },
];

export const reminderHunks: DiffHunk[] = [
  {
    id: 'visitor',
    header: '@@ -11,3 +11,3 @@ reminder',
    lines: [
      { type: 'context', content: 'export function reminder(booking: Booking) {', oldNumber: 11, newNumber: 11 },
      { type: 'remove', content: '  const time = classTime(booking.start);', oldNumber: 12 },
      { type: 'add', content: '  const time = classTime(booking.start, booking.visitor.timeZone);', newNumber: 12 },
      { type: 'context', content: '  return {', oldNumber: 13, newNumber: 13 },
    ],
  },
  {
    id: 'subject',
    header: '@@ -18,3 +18,3 @@ reminder',
    lines: [
      { type: 'context', content: '    to: booking.visitor.email,', oldNumber: 18, newNumber: 18 },
      { type: 'remove', content: '    subject: `Your class is at ${time}`,', oldNumber: 19 },
      { type: 'add', content: '    subject: `Your class is at ${time}, your time`,', newNumber: 19 },
      { type: 'context', content: '    body: text(booking, time),', oldNumber: 20, newNumber: 20 },
    ],
  },
];

/** Milliseconds since the event before, and what happened. */
const story: [number, AgentEventBody][] = [
  [0, { type: 'run.started', agent: { id: 'booking-helper', name: 'Booking Helper' }, goal: 'Show class times in the visitor’s own time zone' }],
  [600, { type: 'step.started', stepId: 'find', title: 'Find where the time goes wrong' }],
  [500, { type: 'tool.call.started', callId: 'read-messages', stepId: 'find', tool: 'read_messages', input: { topic: 'wrong time', since: '7d' }, attempt: 1 }],
  [1800, { type: 'tool.call.completed', callId: 'read-messages', output: { messages: 9, from: ['Lisbon', 'Athens'] } }],
  [700, { type: 'tool.call.started', callId: 'search', stepId: 'find', tool: 'search_code', input: { text: 'toLocaleTimeString' }, attempt: 1 }],
  [1200, { type: 'tool.call.completed', callId: 'search', output: { file: 'src/class-time.ts', line: 6 } }],
  [300, { type: 'step.completed', stepId: 'find' }],
  [500, { type: 'step.started', stepId: 'edit', title: 'Use the visitor’s time zone' }],
  [900, { type: 'tool.call.started', callId: 'edit-files', stepId: 'edit', tool: 'edit_files', input: { files: ['src/class-time.ts', 'emails/reminder.ts'] }, attempt: 1 }],
  [2200, { type: 'tool.call.completed', callId: 'edit-files', output: { added: 4, removed: 3 } }],
  [300, { type: 'step.completed', stepId: 'edit' }],
  [500, { type: 'step.started', stepId: 'check', title: 'Check it in five cities' }],
  [400, { type: 'tool.call.started', callId: 'tests', stepId: 'check', tool: 'run_tests', input: { suite: 'bookings' }, attempt: 1 }],
  [2600, { type: 'tool.call.failed', callId: 'tests', error: 'The test calendar did not answer within 10 seconds', retryable: true }],
  [900, { type: 'tool.call.started', callId: 'tests', stepId: 'check', tool: 'run_tests', input: { suite: 'bookings' }, attempt: 2 }],
  [2400, { type: 'tool.call.completed', callId: 'tests', output: { passed: 63, failed: 0 } }],
  [200, { type: 'step.completed', stepId: 'check' }],
  [500, { type: 'step.started', stepId: 'open', title: 'Open the pull request' }],
  [900, { type: 'step.completed', stepId: 'open' }],
  [400, { type: 'run.completed' }],
];

const length = story.reduce((sum, [after]) => sum + after, 0);
let at = Date.now() - length - 120_000;
export const run = story.map(([after, body]) => ({ ...body, runId: 'run-41', ts: (at += after) }) as AgentEvent).reduce(reduceRun, initialRunState);
