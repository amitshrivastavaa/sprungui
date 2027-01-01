// Writes packages/react/src/all.ts, which exports every component: each folder with an index.ts inside a family
// folder (atoms, charts, objects and so on). The file is not committed, so two branches that add components never
// meet in it. Runs on install, and before the package is built, tested or type-checked.
import fs from 'node:fs';
import path from 'node:path';

export const src = path.resolve(import.meta.dirname, '../packages/react/src');
/** Folders in src that hold something other than components. */
const other = ['internal', 'run', 'simulator'];

/** Every component's folder, as family and name. */
export const components = () =>
  fs
    .readdirSync(src, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !other.includes(d.name))
    .flatMap((family) => fs.readdirSync(path.join(src, family.name)).filter((name) => fs.existsSync(path.join(src, family.name, name, 'index.ts'))).map((name) => ({ family: family.name, name })))
    .sort((a, b) => (`${a.family}/${a.name}` < `${b.family}/${b.name}` ? -1 : 1));

if (process.argv[1] === import.meta.filename) {
  const all = components();
  const twice = all.filter((c, i) => all.findIndex((o) => o.name.toLowerCase() === c.name.toLowerCase()) !== i);
  if (twice.length) throw new Error(`Two components share a name: ${twice.map((c) => `${c.family}/${c.name}`).join(', ')}`);
  const text = `// Written by scripts/exports.mjs. Do not edit.\n${all.map((c) => `export * from './${c.family}/${c.name}';`).join('\n')}\n`;
  const file = path.join(src, 'all.ts');
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
  console.log(`exports: ${all.length} components`);
}
