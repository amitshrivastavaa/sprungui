import { DecisionTrail, type Decision } from './DecisionTrail';

export const decisions: Decision[] = [
  { id: '1', day: 'Today', time: '09:42', agent: 'Deploy Fixer', action: 'kubectl rollout restart deploy/payments', outcome: 'allowed', by: { kind: 'person', name: 'Sam Rivera' }, risk: 'high', evidence: [{ label: 'Asked', value: '40 seconds before' }, { label: 'They saw', value: 'Error rate at 8%, two failed health checks, the last 20 log lines' }, { label: 'Can be undone', value: 'Yes, by rolling back to revision 41' }] },
  { id: '2', day: 'Today', time: '09:38', agent: 'Deploy Fixer', action: 'git push origin fix/payments-timeout', outcome: 'allowed', by: { kind: 'rule', name: 'Branches that are not main' }, risk: 'low', evidence: [{ label: 'Rule', value: 'Allow git push when the branch is not main or release/*' }, { label: 'Added by', value: 'Priya Nair, 3 November' }] },
  { id: '3', day: 'Today', time: '08:15', agent: 'Data Loader', action: 'DELETE FROM sessions WHERE created_at < now() - interval \'90 days\'', outcome: 'denied', by: { kind: 'person', name: 'Priya Nair' }, risk: 'high', evidence: [{ label: 'They saw', value: '2.4M rows would go, with no backup since Sunday' }, { label: 'They said', value: 'Take a snapshot first, then ask again' }] },
  { id: '4', day: 'Yesterday', time: '23:51', agent: 'Upgrader', action: 'npm install react-router@7', outcome: 'denied', by: { kind: 'nobody', name: 'nobody answered in 30 minutes' }, risk: 'medium', evidence: [{ label: 'Told', value: 'Sam Rivera in Slack, then Priya Nair by phone' }, { label: 'Then', value: 'The run paused with its work saved' }] },
  { id: '5', day: 'Yesterday', time: '17:06', agent: 'Docs Writer', action: 'Publish “Refunds and credits” to the help centre', outcome: 'allowed', by: { kind: 'person', name: 'Sam Rivera' }, risk: 'medium', evidence: [{ label: 'They saw', value: 'The page preview and a diff of 14 lines' }] },
];

export default function Demo() {
  return <DecisionTrail decisions={decisions} />;
}
