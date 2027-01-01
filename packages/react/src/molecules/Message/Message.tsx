import type { ReactNode } from 'react';
import { StreamText } from '../../atoms/StreamText/StreamText';
import { cx } from '../../internal/cx';
import { Mark } from '../../internal/Mark';
import { VisuallyHidden } from '../../internal/VisuallyHidden';
import './Message.css';

export interface MessageProps {
  /** `user` sits on the right in a tile. `assistant` is plain text on the page, under its name. */
  from: 'user' | 'assistant';
  /** Who is speaking. Shown above an assistant message; read out for a user message. Default "You" or "Assistant". */
  name?: string;
  /** Beside the name of an assistant message, usually an Avatar. */
  avatar?: ReactNode;
  /**
   * `pending` shows moving bars before the first word. `streaming` puts a light at the end of the text, and plain
   * text arrives word by word.
   * Default `done`.
   */
  status?: 'pending' | 'streaming' | 'done';
  /** What screen readers hear while `pending`. Default "{name} is thinking". */
  pendingLabel?: string;
  /** Under a finished assistant message: copy, try again, feedback. */
  actions?: ReactNode;
  /** The message. Render markdown yourself; the kit does not parse it. */
  children?: ReactNode;
  className?: string;
}

/** One turn in a conversation. The message body is whatever you render, including Reasoning, Sources and tool calls. */
export function Message({ from, name, avatar, status = 'done', pendingLabel, actions, children, className }: MessageProps) {
  const who = name ?? (from === 'user' ? 'You' : 'Assistant');
  return (
    <div className={cx('cr-message', className)} data-from={from} data-status={status}>
      {from === 'assistant' ? (
        <div className="cr-message__who">
          {avatar}
          <span>{who}</span>
        </div>
      ) : (
        <VisuallyHidden>{who}: </VisuallyHidden>
      )}
      {status === 'pending' ? (
        <div className="cr-message__pending" role="status">
          <Mark status="running" />
          <VisuallyHidden>{pendingLabel ?? `${who} is thinking`}</VisuallyHidden>
          <span className="cr-gleam" aria-hidden="true">
            Thinking
          </span>
        </div>
      ) : (
        <div className="cr-message__content">
          {/* Plain text arrives word by word. */}
          {from === 'assistant' && typeof children === 'string' ? <StreamText text={children} streaming={status === 'streaming'} /> : children}
        </div>
      )}
      {actions && status === 'done' && <div className="cr-message__actions">{actions}</div>}
    </div>
  );
}
