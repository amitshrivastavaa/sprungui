import type { Scenario } from '@sprungui/react/simulator';

/**
 * "Plan a weekend in Porto": about 30 seconds at speed 1. A search that fails once and is tried again,
 * a question, a payment to approve, and checkpoints to go back to.
 */
export const weekend: Scenario = [
  { after: 0, event: { type: 'run.started', agent: { id: 'trip-planner', name: 'Trip Planner' }, goal: 'Two nights in Porto in May, for four friends, under €900', budget: { limit: 40_000, unit: 'tokens' } } },
  { after: 300, event: { type: 'checkpoint.created', checkpointId: 'start', label: 'Start', description: 'Before anything was booked' } },

  { after: 500, event: { type: 'step.started', stepId: 'travel', title: 'Find trains for everyone' } },
  { after: 300, event: { type: 'permission.granted', permissionId: 'calendars', tool: 'read_calendars', scope: 'Free or busy only' } },
  { after: 200, event: { type: 'tool.call.started', callId: 'calendars', stepId: 'travel', tool: 'read_calendars', input: { people: ['Ines', 'Tom', 'Amara', 'Kofi'], month: 'May' }, attempt: 1 } },
  { after: 1600, event: { type: 'tool.call.completed', callId: 'calendars', output: { everyoneIsFree: ['8 to 10 May', '22 to 24 May'] } } },
  { after: 100, event: { type: 'permission.granted', permissionId: 'calendars', tool: 'read_calendars', scope: 'Free or busy only', uses: 1 } },
  { after: 500, event: { type: 'tool.call.started', callId: 'trains', stepId: 'travel', tool: 'search_trains', input: { from: 'Lisbon', to: 'Porto', seats: 4 }, attempt: 1 } },
  { after: 1900, event: { type: 'tool.call.failed', callId: 'trains', error: 'The timetable did not answer within 10 seconds', retryable: true } },
  { after: 1200, event: { type: 'tool.call.started', callId: 'trains', stepId: 'travel', tool: 'search_trains', input: { from: 'Lisbon', to: 'Porto', seats: 4 }, attempt: 2 } },
  { after: 2000, event: { type: 'tool.call.completed', callId: 'trains', output: { friday: '17:09, €31 each', sunday: '18:43, €29 each' } } },
  { after: 300, event: { type: 'step.completed', stepId: 'travel' } },
  { after: 100, event: { type: 'usage', tokens: 8_300 } },

  { after: 600, event: { type: 'step.started', stepId: 'stay', title: 'Choose a place to stay' } },
  { after: 300, event: { type: 'tool.call.started', callId: 'rooms', stepId: 'stay', tool: 'search_rooms', input: { city: 'Porto', nights: 2, beds: 4, under: '€600' }, attempt: 1 } },
  { after: 2100, event: { type: 'tool.call.completed', callId: 'rooms', output: { found: 14, good: ['House with a lemon tree', 'Two rooms by the river'] } } },
  { after: 500, event: {
    type: 'question.asked',
    questionId: 'which-stay',
    stepId: 'stay',
    question: 'Where would you rather wake up?',
    options: [
      { value: 'house', label: 'House with a lemon tree', description: '€480 for two nights. Quiet, 20 minutes on foot from the river.' },
      { value: 'river', label: 'Two rooms by the river', description: '€540 for two nights. In the middle of everything.' },
    ],
    timeoutNote: 'I will wait for your answer, not guess.',
  } },
  { waitFor: 'question.answered', id: 'which-stay' },
  { after: 300, event: { type: 'step.completed', stepId: 'stay' } },
  { after: 100, event: { type: 'usage', tokens: 14_600 } },
  { after: 100, event: { type: 'checkpoint.created', checkpointId: 'chosen', label: 'Place chosen', description: 'Before paying for anything' } },

  { after: 600, event: { type: 'step.started', stepId: 'book', title: 'Book the trains' } },
  { after: 700, event: {
    type: 'approval.requested',
    approvalId: 'pay-trains',
    stepId: 'book',
    action: 'Pay €240 for eight train tickets',
    target: 'your travel card',
    risk: 'medium',
    reason: 'Four seats there on Friday 8 May at 17:09 and four back on Sunday at 18:43. They can be changed until the day before, but not refunded.',
  } },
  {
    waitFor: 'approval.resolved',
    id: 'pay-trains',
    ifDenied: [
      { after: 400, event: { type: 'step.failed', stepId: 'book', error: 'You did not want these tickets.' } },
      { after: 600, event: { type: 'run.completed' } },
      { after: 300, event: { type: 'handoff', summary: 'Nothing is booked and nothing was paid. The trains and the place you chose are saved.', nextActions: [{ id: 'other-trains', label: 'Look for other trains', primary: true }, { id: 'share', label: 'Share the plan' }] } },
    ],
  },
  { after: 400, event: { type: 'tool.call.started', callId: 'pay', stepId: 'book', tool: 'book_trains', input: { seats: 4, there: 'Fri 17:09', back: 'Sun 18:43' }, attempt: 1 } },
  { after: 2600, event: { type: 'tool.call.completed', callId: 'pay', output: { tickets: 8, coach: 3, seats: '41 to 44' } } },
  { after: 300, event: { type: 'step.completed', stepId: 'book' } },
  { after: 100, event: { type: 'usage', tokens: 19_200 } },

  { after: 600, event: { type: 'step.started', stepId: 'tell', title: 'Write to the others' } },
  { after: 300, event: { type: 'tool.call.started', callId: 'draft', stepId: 'tell', tool: 'draft_message', input: { to: 'Friday people', about: 'Porto' }, attempt: 1 } },
  { after: 1800, event: { type: 'tool.call.completed', callId: 'draft', output: { saved: 'as a draft, not sent' } } },
  { after: 300, event: { type: 'step.completed', stepId: 'tell' } },
  { after: 400, event: { type: 'run.completed' } },
  { after: 300, event: { type: 'handoff', summary: 'You leave for Porto on Friday 8 May at 17:09, four seats together in coach 3. The place you chose is held until tomorrow at noon, and a message to the others is waiting as a draft.', nextActions: [{ id: 'read-draft', label: 'Read the draft', primary: true }, { id: 'pay-stay', label: 'Pay for the place' }] } },
];
