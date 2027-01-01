'use client';

import { duration, pull } from '../../internal/motion';

/** Takes the words of a field that is being emptied away from the end, as the caret runs back over them. */
export function sweep(input: HTMLInputElement) {
  const ms = typeof input.animate === 'function' ? duration(input) : 0;
  if (!ms || !input.value || input.type === 'password') return;
  const style = getComputedStyle(input);
  if (style.direction === 'rtl') return;
  const copy = document.createElement('span');
  copy.setAttribute('aria-hidden', 'true');
  copy.className = 'cr-clearable__swept';
  copy.textContent = input.value;
  Object.assign(copy.style, {
    left: `${input.offsetLeft + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)}px`,
    top: `${input.offsetTop}px`,
    height: `${input.offsetHeight}px`,
    maxWidth: `${input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)}px`,
    font: style.font,
    letterSpacing: style.letterSpacing,
    color: style.color,
  });
  input.after(copy);
  input.dataset.swept = '';
  // One box whose end is the caret, so that the words and the caret cannot come apart.
  const wipe = copy.animate({ width: [`${copy.offsetWidth}px`, '2px'] }, { duration: ms * 1.1, easing: pull });
  wipe.onfinish = wipe.oncancel = () => {
    copy.remove();
    delete input.dataset.swept;
  };
}
