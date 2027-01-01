const names: Record<string, string> = {
  '⌘': 'meta', cmd: 'meta', command: 'meta', win: 'meta',
  '⇧': 'shift',
  '⌥': 'alt', option: 'alt', opt: 'alt',
  '⌃': 'control', ctrl: 'control',
  '↵': 'enter', '⏎': 'enter', return: 'enter',
  '⌫': 'backspace', '⇥': 'tab', esc: 'escape', del: 'delete',
  '↑': 'arrowup', '↓': 'arrowdown', '←': 'arrowleft', '→': 'arrowright',
};
const nameOf = (word: string) => names[word] ?? word;

/** The keys that a label such as "⌘K", "Ctrl+S" or "Space" stands for. */
export function keysOf(label: string) {
  const words = label.trim().toLowerCase().match(/[⌘⇧⌥⌃]|[^\s+⌘⇧⌥⌃]+|\+$/g) ?? [];
  return words.map(nameOf);
}

const keys = new Set<HTMLElement>();
const down = new Set<string>();
let events: AbortController | undefined;

const show = () => {
  for (const el of keys) {
    const mine = keysOf(el.textContent ?? '');
    el.toggleAttribute('data-down', mine.length > 0 && mine.every((key) => down.has(key)));
  }
};

const keyOf = (e: KeyboardEvent) => {
  if (e.key === ' ') return 'space';
  // With Alt held a Mac types another letter.
  return e.altKey && e.code.startsWith('Key') ? e.code.slice(3).toLowerCase() : e.key.toLowerCase();
};

/** Marks `el` with `data-down` for as long as the key named in it is held. One listener serves the whole page. */
export function followKeys(el: HTMLElement) {
  keys.add(el);
  if (!events) {
    events = new AbortController();
    const how = { signal: events.signal, capture: true };
    const release = () => {
      down.clear();
      show();
    };
    addEventListener('keydown', (e) => {
      // Filling in a password from the browser sends a keydown without a key.
      if (!e.key || e.repeat) return;
      down.add(keyOf(e));
      show();
    }, how);
    addEventListener('keyup', (e) => {
      if (!e.key) return;
      // A Mac never says that a letter came up while ⌘ was held.
      if (e.key === 'Meta') return release();
      down.delete(keyOf(e));
      show();
    }, how);
    addEventListener('blur', release, { signal: events.signal });
  }
  return () => {
    keys.delete(el);
    if (keys.size) return;
    events?.abort();
    events = undefined;
    down.clear();
  };
}
