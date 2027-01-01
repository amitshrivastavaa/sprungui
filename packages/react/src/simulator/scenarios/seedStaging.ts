import type { Scenario } from '../createSimulator';

/**
 * "Seed a staging database": about 20 seconds at speed 1. The closely supervised run: a plan to approve,
 * a question, a standing permission, a diff review, and a checkpoint before each change.
 */
export const seedStaging: Scenario = [
  { after: 0, event: { type: 'run.started', agent: { id: 'order-seeder', name: 'Order Seeder' }, goal: 'Seed a staging database with last week\'s orders', budget: { limit: 20_000, unit: 'tokens' } } },
  { after: 800, event: { type: 'plan.proposed', planId: 'plan', steps: [
    { id: 'choose', text: 'Find the staging database to seed' },
    { id: 'config', text: 'Point the seed config at it' },
    { id: 'load', text: 'Load last week\'s orders with customer details masked' },
  ] } },
  { waitFor: 'plan.resolved', id: 'plan' },
  { after: 300, event: { type: 'checkpoint.created', checkpointId: 'start', label: 'Start', description: 'Before the agent changed anything' } },

  { after: 400, event: { type: 'step.started', stepId: 'choose', title: 'Find the staging database' } },
  { after: 300, event: { type: 'permission.granted', permissionId: 'read', tool: 'list_databases', scope: 'Staging only' } },
  { after: 200, event: { type: 'tool.call.started', callId: 'list', stepId: 'choose', tool: 'list_databases', input: { environment: 'staging' }, attempt: 1 } },
  { after: 1400, event: { type: 'tool.call.completed', callId: 'list', output: ['staging-eu', 'staging-us'] } },
  { after: 100, event: { type: 'permission.granted', permissionId: 'read', tool: 'list_databases', scope: 'Staging only', uses: 1 } },
  { after: 500, event: {
    type: 'question.asked',
    questionId: 'which-db',
    stepId: 'choose',
    question: 'Which staging database should I seed?',
    options: [
      { value: 'staging-eu', label: 'staging-eu', description: 'Used by the web team. Last seeded 3 days ago.' },
      { value: 'staging-us', label: 'staging-us', description: 'Being migrated this week.' },
    ],
    timeoutNote: 'I will wait for your answer, not guess.',
  } },
  { waitFor: 'question.answered', id: 'which-db' },
  { after: 300, event: { type: 'step.completed', stepId: 'choose' } },
  { after: 100, event: { type: 'usage', tokens: 3_400 } },
  { after: 100, event: { type: 'checkpoint.created', checkpointId: 'chosen', label: 'Database chosen', description: 'Before editing the seed config' } },

  { after: 500, event: { type: 'step.started', stepId: 'config', title: 'Update the seed config' } },
  { after: 1200, event: { type: 'diff.proposed', diffId: 'seed-config', stepId: 'config', file: 'seed/config.yaml', hunks: [
    { id: 'source', header: '@@ -1,3 +1,4 @@', lines: [
      { type: 'context', content: 'source: orders', oldNumber: 1, newNumber: 1 },
      { type: 'remove', content: 'days: 1', oldNumber: 2 },
      { type: 'add', content: 'days: 7', newNumber: 2 },
      { type: 'add', content: 'mask: [name, email, address]', newNumber: 3 },
      { type: 'context', content: 'batch: 500', oldNumber: 3, newNumber: 4 },
    ] },
  ] } },
  { waitFor: 'diff.resolved', id: 'seed-config' },
  { after: 300, event: { type: 'step.completed', stepId: 'config' } },
  { after: 100, event: { type: 'checkpoint.created', checkpointId: 'configured', label: 'Config updated', description: 'Before loading any data' } },

  { after: 500, event: { type: 'step.started', stepId: 'load', title: 'Load the orders' } },
  { after: 300, event: { type: 'tool.call.started', callId: 'seed', stepId: 'load', tool: 'seed_database', input: { config: 'seed/config.yaml' }, attempt: 1 } },
  { after: 5000, event: { type: 'tool.call.completed', callId: 'seed', output: { orders: 4_812, masked: true } } },
  { after: 200, event: { type: 'step.completed', stepId: 'load' } },
  { after: 100, event: { type: 'usage', tokens: 7_900 } },
  { after: 400, event: { type: 'run.completed' } },
  { after: 300, event: { type: 'handoff', summary: 'The database you chose now has 4,812 orders from last week, with customer details masked.', nextActions: [{ id: 'view-data', label: 'View the data', primary: true }] } },
];
