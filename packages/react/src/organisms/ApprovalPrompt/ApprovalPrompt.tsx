'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Button } from '../../atoms/Button/Button';
import '../../atoms/Code/Code.css';
import { KeyboardHint } from '../../molecules/KeyboardHint/KeyboardHint';
import { RiskLabel, type Risk } from '../../molecules/RiskLabel/RiskLabel';
import { cx } from '../../internal/cx';
import { deprecate } from '../../internal/deprecate';
import { isTyping } from '../../internal/isTyping';
import { LiveRegion } from '../../internal/LiveRegion';
import { Mark } from '../../internal/Mark';
import { useHeightMotion } from '../../internal/useHeightMotion';
import './ApprovalPrompt.css';

export type ApprovalDecision = 'allow-once' | 'always-allow' | 'deny';

export interface ApprovalPromptProps {
  /** The exact command or operation, e.g. "npm install zod@3". */
  action: string;
  /** What it acts on, e.g. a file, repo or environment. */
  target?: string | undefined;
  risk: Risk;
  /** Why the agent wants to do this, in the agent's words. */
  reason: string;
  agentName?: string | undefined;
  /**
   * Called with the scope the person allowed: just this once, or always. Return a promise and further
   * answers are ignored until it settles, so a slow request can't be answered twice.
   */
  onAllow?: (scope: 'once' | 'always') => void;
  /**
   * @deprecated Renamed to `onAllow` in 0.2.0, to match the "Allow" buttons. Still works, with a
   * development warning; removed in 1.0. Run `npx sprungui-codemod-on-allow src` to migrate.
   */
  onApprove?: (scope: 'once' | 'always') => void;
  /** Called when the person denies. May return a promise, like `onAllow`. */
  onDeny?: () => void;
  /** Once set, the prompt shows the outcome instead of the buttons. */
  decision?: ApprovalDecision | undefined;
  /** Offer "Always allow". Defaults to false for high risk: a dangerous action should be confirmed every time. */
  allowAlways?: boolean;
  /**
   * Move focus to the prompt when it appears, unless the person is typing in a field. Default true;
   * turn off when several prompts render at once.
   */
  autoFocus?: boolean;
  /**
   * A, Shift+A and D while focus is inside the prompt. Default true. High risk has no key for allowing,
   * only for denying: a dangerous action takes a deliberate button press.
   */
  shortcuts?: boolean;
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const outcome: Record<ApprovalDecision, { text: string; status: 'done' | 'failed' }> = {
  'allow-once': { text: 'Allowed once', status: 'done' },
  'always-allow': { text: 'Always allowed', status: 'done' },
  deny: { text: 'Denied', status: 'failed' },
};

/** Keys pressed this soon after the prompt appears, or after other typing, were meant for something else. */
const TYPING_GAP = 600;
/** Answers this close together are one double press. */
const ANSWER_GAP = 1000;

/**
 * Asks a person to allow or deny one action before an agent takes it. Give it `onAllow` and `onDeny`, and set `decision` once it is answered.
 *
 * Takes focus when it appears, unless someone is typing. A high-risk action has no shortcut for allowing it.
 */
export function ApprovalPrompt({
  action,
  target,
  risk,
  reason,
  agentName = 'The agent',
  onAllow,
  onApprove,
  onDeny,
  decision,
  allowAlways = risk !== 'high',
  autoFocus = true,
  shortcuts = true,
  headingLevel = 3,
  className,
}: ApprovalPromptProps) {
  const titleId = useId();
  const reasonId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const outcomeRef = useRef<HTMLParagraphElement>(null);
  const Heading = `h${headingLevel}` as const;

  const usesOnApprove = onApprove !== undefined;
  useEffect(() => {
    if (usesOnApprove) {
      deprecate(
        'ApprovalPrompt.onApprove',
        'ApprovalPrompt: `onApprove` is deprecated and will be removed in 1.0. Rename it to `onAllow`. See docs/MIGRATIONS.md.',
      );
    }
  }, [usesOnApprove]);
  const allow = onAllow ?? onApprove;
  const allowKey = shortcuts && risk !== 'high';

  // Only an answer given while the prompt is on screen animates; one from a run's history is just there.
  const [decisionAtMount] = useState(decision);
  const quietUntil = useRef(0);
  const answering = useRef(false);
  const [allowing, setAllowing] = useState(false);

  function answer(send: () => unknown, once = false) {
    if (answering.current) return;
    answering.current = true;
    const unlock = () => {
      answering.current = false;
      setAllowing(false);
    };
    let result: unknown;
    try {
      result = send();
    } catch (error) {
      unlock();
      throw error;
    }
    // `finally` rather than `then`, so a rejection is still reported as unhandled.
    if (result instanceof Promise) {
      setAllowing(once);
      void result.finally(unlock);
    } else setTimeout(unlock, ANSWER_GAP);
  }

  // The second click of a double click may land here after answering the prompt before this one.
  function press(e: MouseEvent<HTMLElement>, send: () => unknown, once = false) {
    if (e.detail > 1 || decision) return;
    // Where the answer opens from: the button, as a share of the card's width.
    const root = rootRef.current;
    if (root) {
      const box = root.getBoundingClientRect();
      const from = e.currentTarget.getBoundingClientRect();
      root.style.setProperty('--cr-approval-x', `${((from.left + from.width / 2 - box.left) / box.width) * 100}%`);
    }
    answer(send, once);
  }

  useEffect(() => {
    quietUntil.current = Date.now() + TYPING_GAP;
    if (autoFocus && !decision && !isTyping()) rootRef.current?.focus();
    // Only on mount: re-focusing on every render would steal focus from the buttons.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After a decision the buttons disappear; keep focus in the prompt instead of dropping it to <body>.
  // Only when the decision changes: a prompt that was already decided when it appeared leaves focus alone.
  const lastDecision = useRef(decision);
  useEffect(() => {
    if (lastDecision.current === decision) return;
    lastDecision.current = decision;
    const active = document.activeElement;
    if (decision && (active === document.body || rootRef.current?.contains(active))) outcomeRef.current?.focus();
  }, [decision]);

  useHeightMotion(rootRef, decision);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!shortcuts || decision || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return;
    // Shift, Tab and the like are not typing.
    if (e.key.length !== 1) return;
    const now = Date.now();
    const key = e.key.toLowerCase();
    const send =
      key === 'a' && allowKey && (!e.shiftKey || allowAlways)
        ? () => allow?.(e.shiftKey ? 'always' : 'once')
        : key === 'd' && !e.shiftKey
          ? () => onDeny?.()
          : undefined;
    if (!send || now < quietUntil.current) {
      quietUntil.current = now + TYPING_GAP;
      return;
    }
    answer(send, key === 'a' && !e.shiftKey);
    e.preventDefault();
  }

  const answered = decision !== undefined && decision !== decisionAtMount;
  const announcement = decision
    ? `${outcome[decision].text}: ${action}`
    : `Approval needed. ${agentName} wants to run ${action}. ${risk} risk.`;

  return (
    // A labelled group, not a modal: the person can still read the run before deciding.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={rootRef}
      role="group"
      aria-labelledby={titleId}
      aria-describedby={reasonId}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className={cx('cr-approval cr-ink', !decision && 'cr-light', className)}
      data-risk={risk}
      data-resolved={decision ? true : undefined}
      data-answered={answered || undefined}
    >
      {decision && <span className="cr-approval__flood" data-tone={outcome[decision].status} />}
      <div className="cr-approval__head">
        <Mark status="waiting" />
        <Heading id={titleId} className="cr-approval__title">
          <span className="cr-approval__who">{agentName} wants to run</span> <code className="cr-code">{action}</code>
          {target && (
            <>
              {' '}
              on <code className="cr-code">{target}</code>
            </>
          )}
        </Heading>
        <RiskLabel level={risk} />
      </div>
      <p id={reasonId} className="cr-approval__reason">
        {reason}
      </p>

      {decision && (
        <p ref={outcomeRef} tabIndex={-1} className="cr-approval__outcome">
          <Mark status={outcome[decision].status} />
          {outcome[decision].text}
        </p>
      )}
      {/* The buttons stay until the answer has covered them. */}
      {(!decision || answered) && (
        <div className="cr-approval__actions" data-leaving={answered || undefined} aria-hidden={answered || undefined}>
          <Button variant="primary" status={allowing ? 'working' : 'idle'} onClick={(e) => press(e, () => allow?.('once'), true)} aria-keyshortcuts={allowKey ? 'A' : undefined}>
            Allow once {allowKey && <KeyboardHint keys={['A']} />}
          </Button>
          {allowAlways && (
            <Button onClick={(e) => press(e, () => allow?.('always'))} aria-keyshortcuts={allowKey ? 'Shift+A' : undefined}>
              Always allow {allowKey && <KeyboardHint keys={['Shift', 'A']} />}
            </Button>
          )}
          <Button variant="danger" onClick={(e) => press(e, () => onDeny?.())} aria-keyshortcuts={shortcuts ? 'D' : undefined}>
            Deny {shortcuts && <KeyboardHint keys={['D']} />}
          </Button>
        </div>
      )}
      <LiveRegion message={announcement} />
    </div>
  );
}
