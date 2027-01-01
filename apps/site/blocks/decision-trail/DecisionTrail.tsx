'use client';

import { useId, useState } from 'react';
import { Avatar, RiskLabel, SearchInput, ToggleGroup, ToggleGroupItem, type Risk } from '@sprungui/react';
import { Clock, Next, Shield } from '@/components/sprungui/blocks/kit/icons';
import { Panel } from '@/components/sprungui/blocks/kit/Panel';
import './DecisionTrail.css';

export interface Decision {
  id: string;
  /** "09:42" */
  time: string;
  /** "Today", "Monday 21 December". Decisions with the same day are grouped, in the order given. */
  day: string;
  agent: string;
  /** The exact action, such as a command. */
  action: string;
  outcome: 'allowed' | 'denied';
  /** Who or what decided. `nobody` is a request that ran out of time. */
  by: { kind: 'person'; name: string } | { kind: 'rule'; name: string } | { kind: 'nobody'; name: string };
  risk: Risk;
  /** What the person saw or what the rule matched: the evidence for the decision. */
  evidence: { label: string; value: string }[];
}

export interface DecisionTrailProps {
  decisions: Decision[];
  title?: string;
}

/** Who let an agent do what, and what they knew when they decided. */
export function DecisionTrail({ decisions, title = 'Decision trail' }: DecisionTrailProps) {
  const [by, setBy] = useState('all');
  const [text, setText] = useState('');
  const [open, setOpen] = useState<string>();
  const uid = useId();
  const shown = decisions.filter((d) => (by === 'all' || d.by.kind === by) && `${d.agent} ${d.action} ${d.by.name}`.toLowerCase().includes(text.trim().toLowerCase()));
  const days = [...new Set(shown.map((d) => d.day))];
  const people = decisions.filter((d) => d.by.kind === 'person').length;
  const nobody = decisions.filter((d) => d.by.kind === 'nobody').length;

  return (
    <Panel
      title={title}
      summary={`${decisions.length} decisions. People made ${people} of them${nobody ? `, and ${nobody} ran out of time` : ''}.`}
      className="crb-trail"
      actions={<SearchInput aria-label="Search decisions" placeholder="Search" value={text} onChange={(e) => setText(e.currentTarget.value)} />}
    >
      <div className="crb-trail__filter crb-rule">
        <ToggleGroup type="single" value={by} onValueChange={(v: string) => v && setBy(v)} aria-label="Decided by">
          <ToggleGroupItem value="all">Everyone</ToggleGroupItem>
          <ToggleGroupItem value="person">People</ToggleGroupItem>
          <ToggleGroupItem value="rule">Rules</ToggleGroupItem>
          <ToggleGroupItem value="nobody">Nobody</ToggleGroupItem>
        </ToggleGroup>
        <span className="crb-sr" role="status">
          {shown.length} shown
        </span>
      </div>
      {days.map((day) => (
        <section key={day} className="crb-trail__day" aria-label={day}>
          <h3 className="crb-label">{day}</h3>
          <ol>
            {shown
              .filter((d) => d.day === day)
              .map((d) => (
                <li key={d.id} data-outcome={d.outcome} data-open={open === d.id || undefined}>
                  <button type="button" className="crb-plain crb-trail__row" aria-expanded={open === d.id} aria-controls={`${uid}-${d.id}`} onClick={() => setOpen(open === d.id ? undefined : d.id)}>
                    <span className="crb-trail__node">{d.by.kind === 'person' ? <Avatar name={d.by.name} kind="human" size="sm" decorative /> : d.by.kind === 'rule' ? <Shield /> : <Clock />}</span>
                    <span className="crb-trail__what">
                      <span className="crb-mono crb-trail__action">{d.action}</span>
                      <span className="crb-muted">
                        <span className={d.outcome === 'denied' ? 'crb-danger crb-strong' : 'crb-trail__ok crb-strong'}>{d.outcome === 'denied' ? 'Denied' : 'Allowed'}</span>
                        {d.by.kind === 'nobody' ? ` because ${d.by.name}` : ` by ${d.by.name}`}, for {d.agent}
                      </span>
                    </span>
                    <time className="crb-muted crb-num">{d.time}</time>
                    <Next className="crb-trail__chevron" />
                  </button>
                  <div className="crb-trail__more" id={`${uid}-${d.id}`} hidden={open !== d.id}>
                    <RiskLabel level={d.risk} />
                    <dl>
                      {d.evidence.map((e) => (
                        <div key={e.label}>
                          <dt className="crb-muted">{e.label}</dt>
                          <dd>{e.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </li>
              ))}
          </ol>
        </section>
      ))}
      {shown.length === 0 && <p className="crb-trail__empty crb-muted">No decision matches. Clear the search or choose Everyone.</p>}
    </Panel>
  );
}
