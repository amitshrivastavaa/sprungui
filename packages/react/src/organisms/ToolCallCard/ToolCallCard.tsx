'use client';

import { useEffect, useRef } from 'react';
import { Button } from '../../atoms/Button/Button';
import { Code } from '../../atoms/Code/Code';
import { ToolCallHeader, type ToolCallStatus } from '../../molecules/ToolCallHeader/ToolCallHeader';
import { cx } from '../../internal/cx';
import { AlertIcon, RetryIcon } from '../../internal/icons';
import { LiveRegion } from '../../internal/LiveRegion';
import { useHeightMotion } from '../../internal/useHeightMotion';
import './ToolCallCard.css';

export interface ToolCallCardProps {
  tool: string;
  status: ToolCallStatus;
  /** Arguments the agent passed. Shown as collapsible JSON. */
  input?: unknown;
  output?: unknown;
  error?: string | undefined;
  startedAt?: number | undefined;
  endedAt?: number | undefined;
  attempt?: number;
  /** Earlier attempts that failed, oldest first, so a retried call still shows what went wrong. */
  previousAttempts?: Array<{ attempt: number; error?: string | undefined }>;
  /** Shows a Retry button on error. Omit it when the agent retries on its own. */
  onRetry?: () => void;
  /** Hide Retry when the backend says the failure is permanent. Default true. */
  retryable?: boolean | undefined;
  /** Open the input section initially. */
  defaultOpen?: boolean;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Announce failures in a live region. Turn off when a parent (like RunTimeline) already announces them. */
  announce?: boolean;
  className?: string;
}

function json(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

/** One tool call with its input, its result or its error, and the attempts before it. */
export function ToolCallCard({
  tool,
  status,
  input,
  output,
  error,
  startedAt,
  endedAt,
  attempt = 1,
  previousAttempts = [],
  onRetry,
  retryable = true,
  defaultOpen = false,
  headingLevel = 3,
  announce = true,
  className,
}: ToolCallCardProps) {
  const card = useRef<HTMLElement>(null);
  useHeightMotion(card, status);
  // "Retry" goes away when the call starts again, so the card takes the focus.
  const retried = useRef(false);
  useEffect(() => {
    if (retried.current && document.activeElement === document.body) card.current?.focus({ preventScroll: true });
    retried.current = false;
  }, [status]);

  return (
    <article ref={card} tabIndex={-1} className={cx('cr-tool-card cr-surface', status === 'running' && 'cr-light', className)} data-status={status} data-light={status === 'running' ? 'running' : undefined}>
      <ToolCallHeader
        tool={tool}
        status={status}
        startedAt={startedAt}
        endedAt={endedAt}
        attempt={attempt}
        headingLevel={headingLevel}
      />

      {previousAttempts.length > 0 && (
        <ul className="cr-tool-card__attempts" aria-label="Earlier attempts">
          {previousAttempts.map((a) => (
            <li key={a.attempt}>
              Attempt {a.attempt} failed{a.error ? `: ${a.error}` : ''}
            </li>
          ))}
        </ul>
      )}

      {input !== undefined && (
        <details className="cr-tool-card__section cr-fold" open={defaultOpen}>
          <summary>Input</summary>
          <Code block className="cr-ink">{json(input)}</Code>
        </details>
      )}

      {status === 'pending' && <p className="cr-tool-card__note">Waiting to start</p>}
      {status === 'success' && output !== undefined && (
        <details className="cr-tool-card__section cr-fold">
          <summary>Result</summary>
          <Code block className="cr-ink">{json(output)}</Code>
        </details>
      )}
      {status === 'error' && (
        <div className="cr-tool-card__error">
          <p>
            <AlertIcon /> <span className="cr-visually-hidden">Error: </span>
            {error ?? 'The tool call failed.'}
          </p>
          {onRetry && retryable && (
            <Button size="sm" onClick={() => {
                retried.current = true;
                onRetry();
              }}>
              <RetryIcon /> Retry
            </Button>
          )}
        </div>
      )}
      {announce && <LiveRegion message={status === 'error' ? `Tool call ${tool} failed: ${error ?? ''}` : ''} />}
    </article>
  );
}
