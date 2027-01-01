// The library may grow, but importing one component must stay cheap. Bundles each component on its own, with everything
// it pulls in, and fails when one passes the limit (JavaScript, minified and gzipped, without React and Radix). Then once
// more through the package's main entry, where nothing of the others may come along, and its styles have a limit too.
// Run after `pnpm build`.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { components } from './exports.mjs';

const limit = 12_000;
/** The same for a component's CSS from `@sprungui/react/components/<Name>`. */
const cssLimit = 8_000;
const react = path.resolve(import.meta.dirname, '../packages/react');
// Vite's own bundler, so there is nothing more to install.
const { rolldown } = createRequire(createRequire(path.join(react, 'package.json')).resolve('vite'))('rolldown');

/** What an app gets, minified and gzipped, that has only this line in it. */
async function sizeOf(code) {
  const bundle = await rolldown({
    input: 'one',
    external: [/^react($|\/)/, /^react-dom($|\/)/, /^@radix-ui\//],
    logLevel: 'silent',
    plugins: [
      {
        name: 'one',
        resolveId: (id) => (id === 'one' ? id : undefined),
        load: (id) => (id === 'one' ? code : undefined),
      },
    ],
  });
  const { output } = await bundle.generate({ format: 'esm', minify: true });
  await bundle.close();
  return gzipSync(output[0].code).length;
}

const main = JSON.stringify(path.join(react, 'dist/index.js'));
const sizes = [];
for (const { family, name } of components()) {
  const dir = path.join(react, 'dist', family, name);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
  const entry = fs.readFileSync(path.join(react, 'dist/components', `${name}.js`), 'utf8');
  const names = [...entry.matchAll(/^export \{ (.+) \} from/gm)].flatMap((m) => m[1].split(', ').map((n) => n.split(' as ').at(-1)));
  const css = [...entry.matchAll(/^import '(.+\.css)';$/gm)].map((m) => fs.readFileSync(path.join(react, 'dist/components', m[1]), 'utf8')).join('');
  sizes.push({
    name: `${family}/${name}`,
    size: await sizeOf(files.map((f) => `export * from ${JSON.stringify(path.join(dir, f))};`).join('\n')),
    shaken: await sizeOf(`export { ${names.join(', ')} } from ${main};`),
    css: gzipSync(css).length,
  });
}
sizes.sort((a, b) => b.size - a.size);
const kb = (n) => `${(n / 1000).toFixed(1)} kB`;
const over = sizes.filter((s) => s.size > limit);
for (const s of over) console.error(`${s.name} costs ${kb(s.size)} on its own; the limit is ${kb(limit)}`);
// A little room, as the two are not packed in the same order.
const along = sizes.filter((s) => s.shaken > s.size * 1.03 + 60);
for (const s of along) console.error(`${s.name} costs ${kb(s.shaken)} when it is imported from @sprungui/react, and ${kb(s.size)} by itself: something else comes along`);
const styled = sizes.filter((s) => s.css > cssLimit);
for (const s of styled) console.error(`${s.name} brings ${kb(s.css)} of styles; the limit is ${kb(cssLimit)}`);
if (over.length || along.length || styled.length) process.exit(1);
console.log(`component sizes: ${sizes.length} components, the middle one ${kb(sizes[sizes.length >> 1].size)}, the largest ${sizes.slice(0, 3).map((s) => `${s.name} ${kb(s.size)}`).join(', ')}`);
sizes.sort((a, b) => b.css - a.css);
console.log(`component styles: the middle one ${kb(sizes[sizes.length >> 1].css)}, the largest ${sizes.slice(0, 3).map((s) => `${s.name} ${kb(s.css)}`).join(', ')}`);
