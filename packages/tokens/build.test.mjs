// Checks the generated tokens.css. Run after `pnpm build`.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const css = await readFile(new URL('./dist/tokens.css', import.meta.url), 'utf8');

test('dark follows data-theme or the .dark class', () => {
  assert.match(css, /^:root:where\(\[data-theme="dark"\], \.dark\) \{\n {2}color-scheme: dark;/m);
});

test('the system dark setting applies unless data-theme or the .light class asks for light', () => {
  assert.match(css, /@media \(prefers-color-scheme: dark\) \{\n {2}:root:where\(:not\(\[data-theme="light"\], \.light\)\) \{/);
});

const shadcn = await readFile(new URL('./dist/shadcn.css', import.meta.url), 'utf8');

test('the shadcn theme only sets tokens that exist, and every colour the kit reads follows the app', () => {
  const known = new Set([...css.matchAll(/^\s*(--cr-[\w-]+):/gm)].map((m) => m[1]));
  const set = new Set([...shadcn.matchAll(/^\s*(--cr-[\w-]+):/gm)].map((m) => m[1]));
  assert.deepEqual([...set].filter((name) => !known.has(name)), []);
  // No shadcn counterpart, or a colour with a meaning: amber waits on a person, green is done or added.
  const own = /^--cr-color-(sky-star|bg-overlay|signal-.*|success-text|tether-taut|button-done(-fg)?|status-(waiting|done)-.*|risk-medium-.*|diff-added-.*)$/;
  assert.deepEqual([...known].filter((name) => /^--cr-color-(?!gray|blue|red|green|amber)/.test(name) && !own.test(name) && !set.has(name)), []);
});
