'use client';

import { forwardRef, useEffect, useState } from 'react';
import { IconButton, type IconButtonProps } from '../../atoms/IconButton';
import { LiveRegion } from '../../internal/LiveRegion';
import { CheckIcon, CopyIcon } from '../../internal/icons';
import { cx } from '../../internal/cx';
import './CopyButton.css';

export interface CopyButtonProps extends Omit<IconButtonProps, 'icon' | 'label' | 'onClick' | 'value' | 'onCopy'> {
  /** The text to copy, or a function that returns it at click time, also as a promise. */
  value: string | (() => string | Promise<string>);
  /** What is copied, as the button's name: "Copy command", "Copy run ID". */
  label?: string;
  onCopy?: (text: string) => void;
}

/** Pages without https, and frames that aren't allowed to, have no clipboard. The old way still works there. */
async function copyText(text: string) {
  if (navigator.clipboard) {
    try {
      return await navigator.clipboard.writeText(text);
    } catch {
      // Falls through to the old way.
    }
  }
  const field = document.createElement('textarea');
  const back = document.activeElement;
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;opacity:0';
  // Inside an open dialog only its own contents can take the focus.
  (back?.closest('[role="dialog"]') ?? document.body).append(field);
  field.select();
  const done = document.execCommand?.('copy');
  field.remove();
  if (back instanceof HTMLElement) back.focus({ preventScroll: true });
  if (!done) throw new Error('Copy was refused');
}

/** Copies text to the clipboard. The icon turns to a check for two seconds and screen readers hear "Copied". */
export const CopyButton = forwardRef<HTMLButtonElement, CopyButtonProps>(function CopyButton(
  { value, label = 'Copy', onCopy, className, size = 'sm', ...props },
  ref,
) {
  const [copied, setCopied] = useState(0);
  const [failed, setFailed] = useState(0);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(0), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <>
      <IconButton
        ref={ref}
        size={size}
        tooltip={false}
        label={label}
        icon={copied ? <CheckIcon /> : <CopyIcon />}
        className={cx('cr-copy-button', className)}
        data-copied={copied ? '' : undefined}
        onClick={async () => {
          const text = typeof value === 'function' ? value() : value;
          setFailed(0);
          try {
            // Safari only copies during the press, so a text still on its way is handed over as a promise.
            if (typeof text !== 'string' && typeof ClipboardItem !== 'undefined' && navigator.clipboard) {
              await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((t) => new Blob([t], { type: 'text/plain' })) })]);
            } else await copyText(await text);
          } catch {
            // The browser said no, or the text never came. Never say that it was copied.
            setFailed(Date.now());
            return;
          }
          onCopy?.(await text);
          setCopied(Date.now());
        }}
        {...props}
      />
      {/* A new key each time so a second copy is announced again. */}
      {failed ? <LiveRegion key={failed} message="Couldn't copy" /> : null}
      {copied ? <LiveRegion key={copied} message="Copied" /> : null}
    </>
  );
});
