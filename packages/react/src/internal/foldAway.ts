import { duration, pull } from './motion';

/** Call it just before React removes `el`: a copy folds shut in its place, so what is below moves up smoothly. */
export function foldAway(el: HTMLElement | null) {
  const ms = el && typeof el.animate === 'function' ? duration(el) : 0;
  if (!el || !ms) return;
  const copy = el.cloneNode(true) as HTMLElement;
  copy.dataset.leaving = '';
  copy.removeAttribute('role');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  el.after(copy);
  // Until React removes the real one, only one of the two takes up room.
  el.hidden = true;
  el.style.display = 'none';
  const { height, paddingTop, paddingBottom, marginTop, marginBottom } = getComputedStyle(copy);
  const from = { height, paddingTop, paddingBottom, marginTop, marginBottom, opacity: 1 };
  const to = { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 };
  Object.assign(copy.style, { minHeight: '0', overflow: 'hidden' });
  const fold = copy.animate([from, to], { duration: ms * 1.1, easing: pull });
  fold.onfinish = fold.oncancel = () => copy.remove();
}
