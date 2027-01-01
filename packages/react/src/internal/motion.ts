'use client';

/** A duration token in ms. Zero when the person asks for reduced motion, and in tests without a stylesheet. */
export function duration(el: Element, token = '--cr-motion-duration-slow'): number {
  const value = getComputedStyle(el).getPropertyValue(token).trim();
  return (parseFloat(value) || 0) * (/[\d.]s$/.test(value) ? 1000 : 1);
}

/** `--cr-pull` in base.css, for animations started by script. */
export const pull = 'cubic-bezier(0.28, 0.08, 0.2, 1)';

export type Rgb = [number, number, number];

let pixel: CanvasRenderingContext2D | null | undefined;
/** What a CSS colour, such as `var(--cr-color-focus)`, comes to on `el`, as three numbers from 0 to 1. */
export function readColor(el: HTMLElement, css: string): Rgb {
  const probe = document.createElement('i');
  probe.style.color = css;
  el.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  pixel ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  if (!pixel) return [0, 0, 0];
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = color;
  pixel.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = pixel.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

/**
 * Calls `frame` on every animation frame while `el` is on screen, with the seconds since the last one.
 * Under reduced motion it calls it once, and again on `redraw()`. `restyle` runs first, and whenever the theme changes.
 * A `frame` that answers false has come to rest: the next one waits for `redraw()`.
 */
export function animate(el: HTMLElement, frame: (dt: number, still: boolean) => boolean | void, restyle: () => void) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const dark = window.matchMedia?.('(prefers-color-scheme: dark)');
  let raf = 0;
  let last = 0;
  let visible = true;
  const tick = (now: number) => {
    raf = 0;
    // Taken off the page; React stops the loop a moment later.
    if (!el.isConnected) return;
    const still = !!reduce?.matches;
    const more = frame(last ? Math.min((now - last) / 1000, 0.05) : 0.016, still);
    last = now;
    // The frame may have asked for the next one itself.
    if (visible && !still && more !== false && !raf) raf = requestAnimationFrame(tick);
  };
  const redraw = () => {
    if (!raf && visible) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  };
  const themed = () => {
    restyle();
    redraw();
  };
  const watch =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => {
          const entry = entries.at(-1);
          visible = !!entry?.isIntersecting;
          redraw();
        })
      : undefined;
  watch?.observe(el);
  const theme = new MutationObserver(themed);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  dark?.addEventListener('change', themed);
  reduce?.addEventListener('change', redraw);
  themed();
  return {
    redraw,
    stop() {
      cancelAnimationFrame(raf);
      visible = false;
      watch?.disconnect();
      theme.disconnect();
      dark?.removeEventListener('change', themed);
      reduce?.removeEventListener('change', redraw);
    },
  };
}
