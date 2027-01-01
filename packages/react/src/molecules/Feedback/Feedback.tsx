'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../atoms/Button';
import { Textarea } from '../../atoms/Textarea';
import { cx } from '../../internal/cx';
import { floods } from '../../internal/touch';
import { ThumbIcon } from '../../internal/icons';
import { Mark } from '../../internal/Mark';
import { useHeightMotion } from '../../internal/useHeightMotion';
import './Feedback.css';

export type FeedbackRating = 'up' | 'down';

export interface FeedbackProps {
  /** Default "Was this useful?" */
  question?: ReactNode;
  /** Label of the comment box, per rating. */
  commentLabel?: (rating: FeedbackRating) => ReactNode;
  /** Answers to tap, per rating, such as `{ down: ['Out of date', 'Too long'] }`. Any number of them can be picked. */
  reasons?: Partial<Record<FeedbackRating, string[]>>;
  onSubmit: (feedback: { rating: FeedbackRating; comment: string; reasons?: string[] }) => void;
  /** Shown after sending. Default "Thanks for the feedback." */
  thanks?: ReactNode;
  className?: string;
}

const focus = (el: HTMLElement | null) => el?.focus();

/** Thumbs up or down, then reasons to tap and an optional comment. Sends nothing until the person presses Send. */
export function Feedback({
  question = 'Was this useful?',
  commentLabel = (r) => (r === 'up' ? 'What worked?' : 'What went wrong?'),
  reasons,
  onSubmit,
  thanks = 'Thanks for the feedback.',
  className,
}: FeedbackProps) {
  const qId = useId();
  const [rating, setRating] = useState<FeedbackRating | null>(null);
  const [comment, setComment] = useState('');
  const [sent, setSent] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const box = useRef<HTMLTextAreaElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const all = useRef<HTMLDivElement>(null);
  useHeightMotion(all, sent ? 'sent' : rating && 'open');
  const thumbs = useRef<HTMLDivElement>(null);

  const choose = (r: FeedbackRating) => {
    if (r !== rating) setPicked([]);
    setRating(r);
    // On to the first thing to answer. A box to write in would also call up a phone's keyboard, over the reasons.
    requestAnimationFrame(() => (more.current?.querySelector<HTMLElement>('.cr-feedback__reason') ?? box.current)?.focus({ preventScroll: true }));
  };

  const options = (rating && reasons?.[rating]) || [];
  return (
    <div ref={all} className={cx('cr-feedback', className)} data-rated={rating ?? undefined}>
      {sent ? (
        // The button that sent it is gone, so this takes the focus.
        <p ref={focus} tabIndex={-1} role="status" className="cr-feedback__thanks">
          <Mark status="done" />
          {thanks}
        </p>
      ) : (
    <form
      className="cr-feedback__form"
      aria-labelledby={qId}
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) return;
        onSubmit({ rating, comment: comment.trim(), ...(reasons && { reasons: picked }) });
        setSent(true);
      }}
    >
      <div ref={thumbs} className="cr-feedback__row">
        <span id={qId} className="cr-feedback__question">
          {question}
        </span>
        <button type="button" className="cr-feedback__thumb cr-floods" {...floods} aria-label="Useful" aria-pressed={rating === 'up'} onClick={() => choose('up')}>
          <ThumbIcon />
        </button>
        <button
          type="button"
          className="cr-feedback__thumb cr-floods" {...floods}
          data-down=""
          aria-label="Not useful"
          aria-pressed={rating === 'down'}
          onClick={() => choose('down')}
        >
          <ThumbIcon />
        </button>
      </div>
      {rating && (
        <div key={rating} ref={more} className="cr-feedback__more">
          {options.length > 0 && (
            <div role="group" aria-labelledby={`${qId}-why`} className="cr-feedback__reasons">
              {options.map((reason) => {
                const on = picked.includes(reason);
                return (
                  <button key={reason} type="button" className="cr-feedback__reason cr-floods" {...floods} aria-pressed={on} onClick={() => setPicked(on ? picked.filter((p) => p !== reason) : [...picked, reason])}>
                    {reason}
                  </button>
                );
              })}
            </div>
          )}
          <label id={`${qId}-why`} className="cr-feedback__label" htmlFor={`${qId}-comment`}>
            {commentLabel(rating)}
          </label>
          <Textarea ref={box} id={`${qId}-comment`} rows={3} value={comment} onChange={(e) => setComment(e.currentTarget.value)} />
          <div className="cr-feedback__actions">
            <Button type="submit" variant="primary">
              Send feedback
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                thumbs.current?.querySelector<HTMLElement>("[aria-pressed='true']")?.focus();
                setRating(null);
                setComment('');
                setPicked([]);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </form>
      )}
    </div>
  );
}
