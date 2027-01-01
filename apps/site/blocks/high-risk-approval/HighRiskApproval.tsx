'use client';

import { useId, useState } from 'react';
import { Button, Input, RiskLabel } from '@sprungui/react';
import { HoldButton } from '@/components/sprungui/blocks/kit/HoldButton';
import { Alert, Undo } from '@/components/sprungui/blocks/kit/icons';
import { Mark } from '@/components/sprungui/blocks/kit/Mark';
import { Panel } from '@/components/sprungui/blocks/kit/Panel';
import './HighRiskApproval.css';

export interface HighRiskApprovalProps {
  agent: string;
  /** The exact command or operation. */
  action: string;
  /** What the person must type to unlock the button: the name of the thing at stake. */
  confirmWord: string;
  /** What will be different afterwards. Mark what cannot be undone. */
  changes: { text: string; permanent?: boolean }[];
  /** A safer way to get the same result, offered first. */
  alternative?: { label: string; description: string };
  onAllow: () => void;
  onDeny: () => void;
  onAlternative?: () => void;
}

/**
 * For the few actions that cannot be taken back. It never takes focus and has no single-key shortcut:
 * the person types what is at stake, then holds the button.
 */
export function HighRiskApproval({ agent, action, confirmWord, changes, alternative, onAllow, onDeny, onAlternative }: HighRiskApprovalProps) {
  const [typed, setTyped] = useState('');
  const [answer, setAnswer] = useState<'allowed' | 'denied' | 'alternative'>();
  const id = useId();
  const ready = typed.trim() === confirmWord;
  const decide = (a: NonNullable<typeof answer>, tell?: () => void) => {
    setAnswer(a);
    tell?.();
  };

  if (answer) {
    return (
      <Panel
        className="crb-high"
        title={answer === 'allowed' ? `${agent} can go ahead` : answer === 'denied' ? `${agent} was told no` : `${agent} will take the safer way`}
        summary={<span role="status">{answer === 'alternative' ? alternative?.label : <span className="crb-mono">{action}</span>}</span>}
        actions={<Mark status={answer === 'denied' ? 'failed' : 'done'} />}
      />
    );
  }

  return (
    <Panel className="crb-high" title={`${agent} wants to do something it cannot undo`} actions={<RiskLabel level="high" />}>
      <pre className="crb-high__command crb-mono cr-ink cr-light">{action}</pre>
      <ul className="crb-high__changes">
        {changes.map((c) => (
          <li key={c.text}>
            {c.permanent ? <Alert className="crb-danger" /> : <Undo className="crb-muted" />}
            <span>
              {c.text} <span className={c.permanent ? 'crb-danger' : 'crb-muted'}>{c.permanent ? 'Permanent.' : 'Can be undone.'}</span>
            </span>
          </li>
        ))}
      </ul>
      {alternative && (
        <div className="crb-high__alt">
          <div>
            <p className="crb-strong">{alternative.label}</p>
            <p className="crb-muted">{alternative.description}</p>
          </div>
          <Button variant="primary" onClick={() => decide('alternative', onAlternative)}>
            Do this instead
          </Button>
        </div>
      )}
      <div className="crb-high__confirm crb-rule">
        <label htmlFor={id}>
          To allow it anyway, type <span className="crb-mono crb-strong">{confirmWord}</span>
        </label>
        <div className="crb-high__row">
          <Input id={id} value={typed} onChange={(e) => setTyped(e.currentTarget.value)} autoComplete="off" spellCheck={false} />
          <HoldButton tone="danger" disabled={!ready} onHold={() => decide('allowed', onAllow)}>
            Hold to allow
          </HoldButton>
          <Button onClick={() => decide('denied', onDeny)}>Deny</Button>
        </div>
      </div>
    </Panel>
  );
}
