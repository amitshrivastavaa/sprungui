// Sample data for the examples app. Acme sells tents, boots and backpacks; it and everything in it is made up, and nothing is connected.
import type { DiffHunk, DotStatus, InboxItem, StandingPermission } from '@sprungui/react';

const minute = 60_000;
/** Ages are relative to when the page opened, so "waiting 3m" stays true. */
export const openedAt = Date.now();

export interface Agent {
  id: string;
  name: string;
  status: DotStatus;
  state: string;
  description: string;
  week: number[];
  permissions: number;
}

export const agents: Agent[] = [
  { id: 'refund-desk', name: 'Refund Desk', status: 'waiting', state: 'Waiting', description: 'Finds what went wrong with an order, and pays it back.', week: [3, 5, 2, 6, 4, 7, 5], permissions: 5 },
  { id: 'stock-keeper', name: 'Stock Keeper', status: 'running', state: 'Running', description: 'Counts the warehouses and reorders before shelves are empty.', week: [1, 2, 4, 2, 3, 1, 2], permissions: 3 },
  { id: 'listing-writer', name: 'Listing Writer', status: 'waiting', state: 'Waiting', description: 'Writes product pages from the supplier’s sheets.', week: [2, 1, 3, 2, 0, 1, 2], permissions: 2 },
  { id: 'price-watcher', name: 'Price Watcher', status: 'failed', state: 'Failed', description: 'Keeps prices in step with what suppliers charge.', week: [1, 0, 2, 1, 1, 0, 1], permissions: 4 },
  { id: 'bookkeeper', name: 'Bookkeeper', status: 'done', state: 'Idle', description: 'Matches payouts to orders and flags what is missing.', week: [0, 1, 0, 1, 0, 0, 1], permissions: 3 },
  { id: 'mail-sorter', name: 'Mail Sorter', status: 'done', state: 'Idle', description: 'Labels new messages and passes them to the right person.', week: [4, 6, 5, 3, 6, 2, 4], permissions: 1 },
];

export type RunStatus = 'waiting' | 'running' | 'done' | 'failed' | 'stopped';
export interface Run {
  id: string;
  title: string;
  agent: string;
  status: RunStatus;
  steps: [number, number];
  tokens: number;
  seconds: number;
  /** Minutes ago. */
  started: number;
  byMe: boolean;
}

const named: Omit<Run, 'id'>[] = [
  { title: 'Refund the torn tents', agent: 'Refund Desk', status: 'waiting', steps: [3, 5], tokens: 9800, seconds: 252, started: 3, byMe: true },
  { title: 'Count the warehouses', agent: 'Stock Keeper', status: 'running', steps: [2, 4], tokens: 4100, seconds: 760, started: 12, byMe: false },
  { title: 'Write the autumn listings', agent: 'Listing Writer', status: 'waiting', steps: [5, 6], tokens: 18000, seconds: 543, started: 60, byMe: true },
  { title: 'Match the supplier’s prices', agent: 'Price Watcher', status: 'failed', steps: [4, 7], tokens: 31200, seconds: 1338, started: 180, byMe: false },
  { title: 'Pay back the double charges', agent: 'Refund Desk', status: 'done', steps: [3, 3], tokens: 2400, seconds: 111, started: 1500, byMe: true },
  { title: 'Reorder the sold-out boots', agent: 'Stock Keeper', status: 'done', steps: [5, 5], tokens: 44000, seconds: 2290, started: 1560, byMe: false },
  { title: 'Sort the weekend’s mail', agent: 'Mail Sorter', status: 'done', steps: [2, 2], tokens: 3300, seconds: 48, started: 1620, byMe: false },
  { title: 'Reconcile September payouts', agent: 'Bookkeeper', status: 'stopped', steps: [1, 3], tokens: 6300, seconds: 125, started: 2900, byMe: true },
  { title: 'Settle the lost parcels', agent: 'Refund Desk', status: 'done', steps: [4, 4], tokens: 12000, seconds: 400, started: 3000, byMe: true },
  { title: 'Update the shipping rates', agent: 'Price Watcher', status: 'done', steps: [5, 5], tokens: 27000, seconds: 1042, started: 4300, byMe: false },
];
// Older runs repeat the same jobs, so the table has pages to turn.
export const runs: Run[] = [
  ...named,
  ...named.slice(2).flatMap((r, i) => [{ ...r, status: 'done' as const, steps: [r.steps[1], r.steps[1]] as [number, number], started: r.started + 4400 + i * 1500 }]),
  ...named.slice(4).map((r, i) => ({ ...r, status: 'done' as const, steps: [r.steps[1], r.steps[1]] as [number, number], started: r.started + 16000 + i * 1700 })),
].map((r, i) => ({ ...r, id: `r${41 - i}` }));

/** The one run with a conversation behind it. */
export const refundRunId = 'r41';

export const inbox: InboxItem[] = [
  { id: 'a1', kind: 'approval', title: 'Refund 14 orders, $1,246', agentName: 'Refund Desk', createdAt: openedAt - 3 * minute, urgency: 'high', detail: 'Refund the torn tents, step 3 of 5' },
  { id: 'r1', kind: 'review', title: 'Review 2 changes to prices.csv', agentName: 'Price Watcher', createdAt: openedAt - 14 * minute, urgency: 'normal', detail: 'Match the supplier’s prices' },
  { id: 'q1', kind: 'question', title: 'Which warehouse should I count first?', agentName: 'Stock Keeper', createdAt: openedAt - 31 * minute, urgency: 'normal', detail: 'Count the warehouses' },
  { id: 'a2', kind: 'approval', title: 'Publish 8 autumn listings', agentName: 'Listing Writer', createdAt: openedAt - 60 * minute, urgency: 'low', detail: 'Write the autumn listings' },
  { id: 'q2', kind: 'question', title: 'Keep the 30 day return window?', agentName: 'Refund Desk', createdAt: openedAt - 120 * minute, urgency: 'low', detail: 'Settle the lost parcels' },
];

export const priceHunks: DiffHunk[] = [
  {
    id: 'h1',
    header: '@@ -4,3 +4,3 @@ boots',
    lines: [
      { type: 'context', content: 'boot-ridge-41,   129.00', oldNumber: 4, newNumber: 4 },
      { type: 'remove', content: 'boot-valley-41,   99.00', oldNumber: 5 },
      { type: 'add', content: 'boot-valley-41,  104.00', newNumber: 5 },
      { type: 'context', content: 'boot-coast-41,    89.00', oldNumber: 6, newNumber: 6 },
    ],
  },
  {
    id: 'h2',
    header: '@@ -18,3 +18,3 @@ backpacks',
    lines: [
      { type: 'context', content: 'pack-day-20l,     59.00', oldNumber: 18, newNumber: 18 },
      { type: 'remove', content: 'pack-trek-45l,   149.00', oldNumber: 19 },
      { type: 'remove', content: 'pack-trek-60l,   179.00', oldNumber: 20 },
      { type: 'add', content: 'pack-trek-45l,   139.00', newNumber: 19 },
      { type: 'add', content: 'pack-trek-60l,   169.00', newNumber: 20 },
    ],
  },
];

export const permissions: StandingPermission[] = [
  { id: 'p1', tool: 'read_orders', agent: 'All agents', scope: 'The last 12 months', granted: '2 weeks ago, by you', uses: 412 },
  { id: 'p2', tool: 'send_reply', agent: 'Refund Desk', scope: 'Customers who wrote first', granted: '5 days ago, by you', uses: 38 },
  { id: 'p3', tool: 'edit_listing', agent: 'Listing Writer', scope: 'Drafts only', granted: 'Yesterday, by you', uses: 57 },
  { id: 'p4', tool: 'read_payouts', agent: 'Bookkeeper', scope: 'This year', granted: '3 days ago, by you', uses: 6 },
  { id: 'p5', tool: 'update_stock', agent: 'Stock Keeper', scope: 'Up to 20 pieces at a time', granted: '1 week ago, by you', uses: 22 },
];

export const decisions = [
  { id: 'd1', when: '1 hour ago', agent: 'Listing Writer', what: 'edit_listing: trail-tent (draft)', result: 'Always allowed' },
  { id: 'd2', when: '3 hours ago', agent: 'Price Watcher', what: 'set_price: all boots, +20%', result: 'Denied' },
  { id: 'd3', when: 'Yesterday', agent: 'Stock Keeper', what: 'order_stock: 60 pairs of boots', result: 'Allowed once' },
  { id: 'd4', when: 'Yesterday', agent: 'Refund Desk', what: 'refund: 3 double charges, $187', result: 'Allowed once' },
];

// Thirty days of tokens, in thousands, ending yesterday. Fixed, so the charts look the same on every visit.
const tokens = [36, 41, 39, 52, 47, 33, 29, 44, 58, 51, 63, 49, 38, 31, 42, 55, 48, 61, 73, 39, 28, 64, 82, 77, 91, 68, 45, 96, 88, 79];
const previous = [31, 35, 40, 38, 44, 30, 27, 39, 47, 45, 52, 44, 35, 28, 38, 44, 51, 47, 58, 35, 30, 52, 60, 66, 70, 62, 41, 74, 70, 65];
const lastDay = new Date(2026, 9, 11);
const day = (back: number) => new Date(lastDay.getTime() - back * 86_400_000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export function tokenSeries(days: number) {
  return {
    labels: Array.from({ length: days }, (_, i) => day(days - 1 - i)),
    current: tokens.slice(-days),
    previous: previous.slice(-days),
  };
}

export const limits = [
  { agent: 'Refund Desk', used: 412, limit: 600 },
  { agent: 'Stock Keeper', used: 268, limit: 300 },
  { agent: 'Listing Writer', used: 190, limit: 500 },
  { agent: 'Price Watcher', used: 160, limit: 400 },
  { agent: 'Mail Sorter', used: 110, limit: 300 },
  { agent: 'Bookkeeper', used: 60, limit: 200 },
];

export interface Service {
  id: string;
  name: string;
  about: string;
  scope?: string;
}
export const services: Service[] = [
  { id: 'shop', name: 'Online shop', about: 'Orders, products and prices.', scope: 'acme.example' },
  { id: 'payments', name: 'Payments', about: 'Read charges, and pay money back once you allow it.', scope: 'refunds ask first' },
  { id: 'chat', name: 'Team chat', about: 'Post run results and ask for approvals in a channel.', scope: '#orders' },
  { id: 'parcels', name: 'Parcel tracking', about: 'See where a parcel is, and when it got stuck.' },
  { id: 'accounting', name: 'Accounting', about: 'Send matched payouts to your books each month.' },
  { id: 'webhooks', name: 'Webhooks', about: 'Send run events to your own endpoint.', scope: '2 endpoints' },
];

export const toolServers = [
  { id: 'orders', tools: 6, usedBy: 'All agents', ok: true, latency: '12 ms' },
  { id: 'warehouse', tools: 3, usedBy: 'Stock Keeper', ok: true, latency: '40 ms' },
  { id: 'browser', tools: 4, usedBy: 'Price Watcher', ok: false, latency: '—' },
];

export interface AuditEvent {
  id: string;
  time: string;
  actor: string;
  kind: 'agent' | 'human';
  event: string;
  target: string;
  result: 'Waiting' | 'Succeeded' | 'Denied' | 'Failed';
  detail: Record<string, string | number | boolean>;
}
export const audit: AuditEvent[] = [
  { id: 'e7', time: '10:42', actor: 'Refund Desk', kind: 'agent', event: 'Asked for permission', target: 'refund 14 orders, $1,246', result: 'Waiting', detail: { event: 'permission.requested', run: 'Refund the torn tents', orders: 14, amount_usd: 1246, risk: 'medium' } },
  { id: 'e6', time: '10:41', actor: 'Refund Desk', kind: 'agent', event: 'Called a tool', target: 'find_orders batch 0417', result: 'Succeeded', detail: { event: 'tool.called', tool: 'find_orders', input: 'batch 0417', found: 14, duration_ms: 1800 } },
  { id: 'e5', time: '10:38', actor: 'Sam Rivera', kind: 'human', event: 'Started a run', target: 'Refund the torn tents', result: 'Succeeded', detail: { event: 'run.started', agent: 'Refund Desk', budget_tokens: 50000 } },
  { id: 'e4', time: '09:55', actor: 'Sam Rivera', kind: 'human', event: 'Granted a permission', target: 'edit_listing for Listing Writer', result: 'Succeeded', detail: { event: 'permission.granted', tool: 'edit_listing', scope: 'Drafts only', always: true } },
  { id: 'e3', time: '07:20', actor: 'Price Watcher', kind: 'agent', event: 'Asked for permission', target: 'set_price all boots, +20%', result: 'Denied', detail: { event: 'permission.denied', run: 'Match the supplier’s prices', action: 'set_price all boots, +20%', risk: 'high', decided_by: 'Sam Rivera', reason: 'Change them one by one' } },
  { id: 'e2', time: '07:18', actor: 'Price Watcher', kind: 'agent', event: 'Read the supplier’s list', target: 'boots-autumn.xlsx', result: 'Failed', detail: { event: 'tool.failed', tool: 'read_sheet', rows_read: 45, rows_without_price: 3 } },
  { id: 'e1', time: '06:02', actor: 'Mail Sorter', kind: 'agent', event: 'Labelled a message', target: 'message 1182', result: 'Succeeded', detail: { event: 'message.labelled', message: 1182, labels: 'return, tent' } },
];

export const members = [
  { id: 'm1', name: 'Sam Rivera', email: 'owner@acme.example', role: 'Owner' },
  { id: 'm2', name: 'Priya Natarajan', email: 'priya@acme.example', role: 'Admin' },
  { id: 'm3', name: 'Jonas Weber', email: 'jonas@acme.example', role: 'Member' },
];

export const formatTokens = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}K` : String(n));
export const formatAgo = (min: number) =>
  min < 60 ? `${min} min ago` : min < 24 * 60 ? `${Math.round(min / 60)} hour${min < 120 ? '' : 's'} ago` : min < 48 * 60 ? 'Yesterday' : `${Math.round(min / 1440)} days ago`;
export const formatDuration = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`);
