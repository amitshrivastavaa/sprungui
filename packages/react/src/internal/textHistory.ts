'use client';

/** Where the selection is, as the way down to its two ends. */
type Spot = [from: number[], to: number[]];
interface Step {
  html: string;
  spot?: Spot;
}

const way = (root: Node, node: Node, offset: number) => {
  const path = [offset];
  for (let at = node; at !== root; at = at.parentNode!) path.unshift([...at.parentNode!.childNodes].indexOf(at as ChildNode));
  return path;
};
const find = (root: Node, path: number[]): [Node, number] => {
  let node = root;
  for (const i of path.slice(0, -1)) {
    const next = node.childNodes[i];
    if (!next) break;
    node = next;
  }
  return [node, Math.min(path.at(-1) ?? 0, node.nodeType === 3 ? node.nodeValue!.length : node.childNodes.length)];
};
const spotOf = (root: Node): Spot | undefined => {
  const { anchorNode: a, anchorOffset: ao, focusNode: b, focusOffset: bo } = getSelection() ?? {};
  return a && b && root.contains(a) && root.contains(b) ? [way(root, a, ao!), way(root, b, bo!)] : undefined;
};

/** How long a pause in the typing is, before the next letters count as a step of their own. */
const PAUSE = 700;
const MOST = 200;

/**
 * What there was in an editor, step by step. The browser's own undo knows nothing of what a script changed in between,
 * and loses words over it.
 */
export function textHistory() {
  let steps: Step[] = [];
  let at = 0;
  let last = { kind: '', time: 0, letters: 0 };

  const show = (root: HTMLElement, step: Step) => {
    root.innerHTML = step.html;
    if (step.spot) getSelection()?.setBaseAndExtent(...find(root, step.spot[0]), ...find(root, step.spot[1]));
    last.kind = '';
  };

  return {
    /** Starts over from what is there now. */
    begin(root: HTMLElement) {
      steps = [{ html: root.innerHTML }];
      at = 0;
      last.kind = '';
    },
    /** Before a change: undoing it brings the caret back to here. */
    before(root: HTMLElement) {
      const now = steps[at];
      if (now && now.html === root.innerHTML) now.spot = spotOf(root) ?? now.spot;
    },
    /** After a change. Letters typed in one go make one step. */
    add(root: HTMLElement, kind: string) {
      const html = root.innerHTML;
      if (html === steps[at]?.html) return;
      const time = Date.now();
      const goes = kind !== '' && kind === last.kind && time - last.time < PAUSE && last.letters < 60 && at > 0 && at === steps.length - 1;
      steps = steps.slice(0, goes ? at : at + 1);
      steps.push({ html, spot: spotOf(root) });
      if (steps.length > MOST) steps.shift();
      at = steps.length - 1;
      last = { kind, time, letters: goes ? last.letters + 1 : 1 };
    },
    /** The caret was put elsewhere, so what is typed next is a step of its own. */
    apart() {
      last.kind = '';
    },
    /** Goes `by` steps, and answers whether there was one. */
    go(root: HTMLElement, by: 1 | -1) {
      const step = steps[at + by];
      if (!step) return false;
      at += by;
      show(root, step);
      return true;
    },
  };
}
