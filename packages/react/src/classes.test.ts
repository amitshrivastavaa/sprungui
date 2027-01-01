import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

/** Kits several components are built on. */
const shared = ['cr-viz', 'cr-scene'];

test('no two components style the same class', () => {
  const src = import.meta.dirname;
  const owners = new Map<string, string[]>();
  for (const file of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.css')) continue;
    // The first class of a sheet is the component's own.
    const own = [...readFileSync(join(src, file), 'utf8').matchAll(/\.(cr-[a-z0-9-]+)/g)].map((m) => m[1]!).find((name) => !shared.includes(name));
    if (own) owners.set(own, [...(owners.get(own) ?? []), file]);
  }
  expect([...owners].filter(([, files]) => files.length > 1).map(([name, files]) => `${name}: ${files.join(', ')}`)).toEqual([]);
  expect(owners.size).toBeGreaterThan(100);
});
