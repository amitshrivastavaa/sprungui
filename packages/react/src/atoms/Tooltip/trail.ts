/** Where the last tooltip was, for as long as the next one may follow on from it. */
let last: { x: number; y: number } | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const middle = (el: Element) => {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
const set = (next: typeof last) => {
  last = next;
  listeners.forEach((listener) => listener());
};

export const warm = () => last !== undefined;
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** A tooltip at `el` closed. */
export function leave(el: Element) {
  clearTimeout(timer);
  set(middle(el));
  timer = setTimeout(() => set(undefined), 350);
}

/** How far the last tooltip was from `el`, if it was near and has only just gone. */
export function from(el: Element) {
  if (!last) return undefined;
  const at = middle(el);
  const way = { x: Math.round(last.x - at.x), y: Math.round(last.y - at.y) };
  return Math.hypot(way.x, way.y) < 260 ? way : undefined;
}
