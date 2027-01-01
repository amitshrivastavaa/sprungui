import { Fragment, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { tokenize, type Token } from '../../internal/codeTokens';
import { cx } from '../../internal/cx';
import './Code.css';

export interface CodeProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Render as a `<pre>` block instead of inline `<code>`. */
  block?: boolean;
  /** For a block: a line above it, such as the file's name. */
  title?: ReactNode;
  /** At the end of the title, such as a `CopyButton`. */
  action?: ReactNode;
  /** For a block: numbers its lines. They are never copied. */
  lineNumbers?: boolean;
  /** For a block: the lines to point at, counted from 1. Change them, and the mark travels there. */
  marks?: number[];
  /** For a block: leaves out the colours, as for output that isn't code. Only a plain string is coloured. */
  plain?: boolean;
}

/** The same words, line by line. A string or a comment over several lines is cut where they end. */
function linesOf(tokens: Token[]) {
  const lines: Token[][] = [[]];
  for (const { text, kind } of tokens)
    text.split('\n').forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ text: part, kind });
    });
  return lines;
}

/** Lines that follow each other are one mark. */
function ranges(marks: number[]) {
  const out: [number, number][] = [];
  for (const n of [...new Set(marks)].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && last[1] === n - 1) last[1] = n;
    else out.push([n, n]);
  }
  return out;
}

/** Code in a line of text, or as a block of its own with `block`: coloured, with a title, line numbers and marked lines. */
export function Code({ block = false, title, action, lineNumbers, marks, plain, className, children, ...props }: CodeProps) {
  if (!block)
    return (
      <code className={cx('cr-code', className)} {...props}>
        {children}
      </code>
    );
  const text = typeof children === 'string' ? children : undefined;
  const lines = text === undefined ? undefined : linesOf(plain ? [{ text, kind: 'word' }] : tokenize(text));
  const pre = (
    // tabIndex: a scrollable region must be reachable by keyboard.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <pre className={cx('cr-code-block', title === undefined && className)} data-numbered={(lineNumbers && lines) || undefined} tabIndex={0}>
      <code {...props}>
        {lines && marks
          ? ranges(marks).map(([from, to], i) => <span key={i} className="cr-code-block__mark" aria-hidden="true" style={{ '--cr-code-at': from - 1, '--cr-code-lines': to - from + 1 } as CSSProperties} />)
          : null}
        {lines
          ? lines.map((line, i) => (
              <span key={i} className="cr-code-block__line" data-marked={marks?.includes(i + 1) || undefined}>
                {line.map((t, k) =>
                  t.kind === 'word' || t.kind === 'space' || t.kind === 'mark' ? (
                    <Fragment key={k}>{t.text}</Fragment>
                  ) : (
                    <span key={k} data-kind={t.kind}>
                      {t.text}
                    </span>
                  ),
                )}
                {'\n'}
              </span>
            ))
          : children}
      </code>
    </pre>
  );
  if (title === undefined) return pre;
  return (
    <figure className={cx('cr-code-file', className)}>
      <figcaption className="cr-code-file__title">
        <span>{title}</span>
        {action}
      </figcaption>
      {pre}
    </figure>
  );
}
