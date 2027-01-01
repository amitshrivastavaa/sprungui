'use client';

let pen: CanvasRenderingContext2D | null | undefined;

/** How wide `text` is in the type of `el`. */
function widthOf(text: string, style: CSSStyleDeclaration) {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return undefined;
  pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if (style.letterSpacing !== 'normal') {
    if (!('letterSpacing' in pen)) return undefined;
    pen.letterSpacing = style.letterSpacing;
  } else if ('letterSpacing' in pen) pen.letterSpacing = '0px';
  return pen.measureText(text).width;
}

const plain = /^(text|search|tel|url)$/;

/**
 * A caret that glides to its new place instead of jumping. It is painted by the field's own background (Input.css), so
 * nothing is added to the page. The browser's caret comes back whenever this one could be wrong: on touch screens, under
 * reduced motion, while text is selected or composed, and in text that runs from the right.
 */
export function glidingCaret(el: HTMLInputElement) {
  const fine = window.matchMedia?.('(pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  if (!fine || typeof CSS === 'undefined' || !('registerProperty' in CSS)) return () => {};
  const events = new AbortController();
  const { signal } = events;
  let composing = false;
  let at: number | undefined;
  let frame = 0;
  let beat = false;

  const hide = () => {
    at = undefined;
    delete el.dataset.caret;
  };
  const place = () => {
    frame = 0;
    if (signal.aborted) return;
    const end = plain.test(el.type) ? el.selectionStart : null;
    if (document.activeElement !== el || !fine.matches || composing || end === null || end !== el.selectionEnd || el.readOnly) return hide();
    const style = getComputedStyle(el);
    if (style.direction === 'rtl' || !/^(start|left)$/.test(style.textAlign) || style.textTransform !== 'none') return hide();
    const width = widthOf(el.value.slice(0, end), style);
    if (width === undefined) return hide();
    const to = Math.round((parseFloat(style.paddingLeft) + width - el.scrollLeft) * 2) / 2;
    if (to === at) return;
    // The side that faces the new place sets off first. It starts to blink again once it has arrived.
    beat = !beat;
    el.dataset.caret = at === undefined ? 'still' : `${to > at ? 'on' : 'back'}${beat ? '' : ' again'}`;
    at = to;
    el.style.setProperty('--cr-caret-a', `${to}px`);
    el.style.setProperty('--cr-caret-b', `${to + 2}px`);
  };
  // The browser scrolls the text of a full field after the event.
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(place);
  };
  el.addEventListener('compositionstart', () => { composing = true; hide(); }, { signal });
  el.addEventListener('compositionend', () => { composing = false; soon(); }, { signal });
  for (const type of ['focus', 'blur', 'input', 'scroll', 'keydown', 'keyup', 'pointerup', 'select'] as const) el.addEventListener(type, soon, { signal, passive: true });
  document.addEventListener('selectionchange', () => document.activeElement === el && soon(), { signal });
  soon();
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
    hide();
  };
}
