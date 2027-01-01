'use client';

import { useMemo, useState } from 'react';
import { cx } from '../../internal/cx';
import './StreamText.css';

export interface StreamTextProps {
  /** The text so far. Pass a longer text as it arrives. */
  text: string;
  /** More is coming: a light waits at the end. */
  streaming?: boolean;
  className?: string;
}

/**
 * Text that condenses out of a blur, word by word, as an agent writes it. It is ordinary text: it wraps, can be
 * selected and is read out. What is there at first is simply there; only words that arrive later move.
 */
export function StreamText({ text, streaming = false, className }: StreamTextProps) {
  // Each word with the space after it, so a line breaks where it always would.
  const words = useMemo(() => text.match(/\s*\S+/g) ?? [], [text]);
  const [first] = useState(words.length);
  return (
    <span className={cx('cr-stream', className)} data-streaming={streaming || undefined}>
      {words.map((word, i) => {
        const space = /^\s*/.exec(word)![0];
        return i < first ? (
          word
        ) : (
          <span key={i}>
            {space}
            <span className="cr-stream__word">{word.slice(space.length)}</span>
          </span>
        );
      })}
      {streaming && <span className="cr-stream__light" aria-hidden="true" />}
    </span>
  );
}
