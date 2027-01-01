// Writes dist/components: one entry for each component that brings its own styles, for apps that use a few of them and
// don't want the styles of all. Runs after the package is built.
//
//   components/Button.js       imports the CSS of Button and of everything inside it, then exports Button
//   components/Button.node.js  the same without CSS, for Node, which can't load it (server rendering, tests)
//   css/Button.css             Button's own rules, which every entry with a Button in it shares
//
// The JavaScript is the very same as behind the package's main entry, so the two can be mixed.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { components, src } from './exports.mjs';

const react = path.resolve(src, '..');
const dist = path.join(react, 'dist');
const { build } = await import(createRequire(path.join(react, 'package.json')).resolve('vite'));

/** What a source file imports, in order. Types leave nothing behind. */
const imports = new Map();
function importsOf(file) {
  if (!imports.has(file)) {
    const code = fs.readFileSync(file, 'utf8');
    const found = [...code.matchAll(/^(?:import|export)\s(?!type\s)(?:[^'";]*?\sfrom\s+)?'(\.[^']+)';/gm)].map((m) => {
      const to = path.resolve(path.dirname(file), m[1]);
      const hit = [to, `${to}.ts`, `${to}.tsx`, path.join(to, 'index.ts')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
      if (!hit) throw new Error(`${file} imports ${m[1]}, which is not there`);
      return hit;
    });
    imports.set(file, found);
  }
  return imports.get(file);
}

/** The CSS files behind a source file, in the order the browser would get them. */
function stylesOf(file, seen = new Set(), out = []) {
  if (seen.has(file)) return out;
  seen.add(file);
  if (file.endsWith('.css')) out.push(file);
  else for (const next of importsOf(file)) stylesOf(next, seen, out);
  return out;
}

/** Where a CSS file goes: Button.css, or internal/base.css. */
const nameOf = (css) => {
  const from = path.relative(src, css).replace(/\.css$/, '');
  return from.startsWith('internal/') ? from.replaceAll('.', '-') : path.basename(from);
};

const all = components().map(({ family, name }) => ({ family, name, styles: stylesOf(path.join(src, family, name, 'index.ts')) }));
const files = [...new Set(all.flatMap((c) => c.styles))];
const input = Object.fromEntries(files.map((css) => [nameOf(css), css]));
if (Object.keys(input).length !== files.length) throw new Error('Two CSS files share a name');

// Through the same steps as styles.css, so that both hold the same rules.
await build({
  configFile: false,
  root: react,
  logLevel: 'error',
  build: { outDir: 'dist/css', emptyOutDir: true, cssCodeSplit: true, assetsInlineLimit: Infinity, rolldownOptions: { input, output: { assetFileNames: '[name][extname]' } } },
});
for (const f of fs.readdirSync(path.join(dist, 'css'), { recursive: true })) if (f.endsWith('.js')) fs.rmSync(path.join(dist, 'css', f));

// The main entry tells which built file each export comes from: `import { a as b } from "./file.js"`, `export { b as Name }`.
const index = fs.readFileSync(path.join(dist, 'index.js'), 'utf8');
const pairs = (list) => list.split(',').map((n) => n.trim().split(' as ')).map(([a, b = a]) => [a, b]);
const shown = new Map([...index.matchAll(/^export \{([^}]+)\};$/gm)].flatMap((m) => pairs(m[1])));
const from = [...index.matchAll(/^import \{([^}]+)\} from "\.\/([^"]+)";$/gm)].map((m) => ({
  names: pairs(m[1]).map(([there, here]) => ({ there, name: shown.get(here) })),
  file: m[2],
}));

const out = path.join(dist, 'components');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const { family, name, styles } of all) {
  const parts = from.filter((f) => f.file.startsWith(`${family}/${name}/`));
  if (!parts.length || parts.some((f) => f.names.some((n) => !n.name))) throw new Error(`${name} is not among the exports of dist/index.js`);
  const js = parts.map((f) => `export { ${f.names.map((n) => (n.there === n.name ? n.name : `${n.there} as ${n.name}`)).join(', ')} } from '../${f.file}';`).join('\n');
  const css = styles.map((s) => {
    const file = `${nameOf(s)}.css`;
    if (!fs.existsSync(path.join(dist, 'css', file))) throw new Error(`dist/css/${file} was not written`);
    return `import '../css/${file}';`;
  });
  fs.writeFileSync(path.join(out, `${name}.js`), `${css.join('\n')}\n${js}\n`);
  fs.writeFileSync(path.join(out, `${name}.node.js`), `${js}\n`);
  fs.writeFileSync(path.join(out, `${name}.d.ts`), `export * from '../${family}/${name}';\n`);
}

// With styles.css a component can lean on rules that only another one imports, and nobody notices. Here it would come
// out wrong, and so it would when it is copied in with shadcn.
const read = (file) => fs.readFileSync(file, 'utf8');
const sheets = new Map(
  files.map((css) => {
    const text = read(path.join(dist, 'css', `${nameOf(css)}.css`));
    const all = (re) => new Set([...text.matchAll(re)].map((m) => m[1]));
    return [css, { sets: all(/(--cr-[\w-]+)\s*:/g), needs: all(/var\((--cr-[\w-]+)\)/g), classes: all(/\.(cr-[\w-]+)/g) }];
  }),
);
const scripts = (file, seen = new Set()) => {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const m of read(file).matchAll(/(?:from|import) ?["'](\.[^"']+)["']/g)) scripts(path.resolve(path.dirname(file), m[1]), seen);
  return seen;
};
const missing = all.flatMap(({ name, styles }) => {
  const code = [...scripts(path.join(out, `${name}.node.js`))].map(read).join('\n');
  const mine = styles.map((css) => sheets.get(css));
  const elsewhere = (kind, word) => !mine.some((s) => s[kind].has(word)) && [...sheets].find(([, s]) => s[kind].has(word))?.[0];
  return [
    // Colours are tokens, which a rule may change for what is inside it. A component that floods sets that on itself.
    ...mine.flatMap((s) => [...s.needs]).filter((v) => !/^--cr-(color|flood)/.test(v) && !code.includes(v)).map((v) => [v, elsewhere('sets', v)]),
    ...[...code.matchAll(/["'` ](cr-[a-z][\w-]*)/g)].map((m) => [m[1], elsewhere('classes', m[1])]),
  ]
    .filter(([, css]) => css)
    .map(([word, css]) => `${name} uses ${word}, so it has to import ${path.relative(src, css)}`);
});
if (missing.length) throw new Error([...new Set(missing)].join('\n'));

console.log(`component styles: ${all.length} entries, ${files.length} CSS files`);
