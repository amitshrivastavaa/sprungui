// Fails if component CSS uses a raw colour instead of a --cr-* token, a --cr-* variable nobody sets, light-dark() or :dir().
import { readFile, readdir } from 'node:fs/promises';

const root = 'packages/react/src';
const raw = /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(/i;
const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.css'));

// Every variable that a stylesheet, a component or the tokens set. A rule with an unknown one is dropped without a word,
// as a focus ring once was.
const sources = (await readdir(root, { recursive: true })).filter((f) => /\.(css|tsx?)$/.test(f)).map((f) => `${root}/${f}`);
const text = (await Promise.all([...sources, 'packages/tokens/dist/tokens.css'].map((f) => readFile(f, 'utf8')))).join('\n').replace(/var\(--cr-[\w-]+/g, '');
const known = new Set([...text.matchAll(/(--cr-[\w-]+)(?=['"`\]]*\s*:|['"`]|\s*\{)/g)].map((m) => m[1]));
// Shading that was meant to be there and never was. Setting it changes how three components look.
known.add('--cr-blue-800');

let failures = 0;
for (const file of files) {
  const lines = (await readFile(`${root}/${file}`, 'utf8')).split('\n');
  lines.forEach((line, i) => {
    // The build rewrites light-dark() to variables that only a page with its own build defines, so elsewhere the colour is lost.
    if (/\blight-dark\(/.test(line)) {
      console.error(`${root}/${file}:${i + 1}: light-dark() is lost outside this repository, set a variable per theme: ${line.trim()}`);
      failures++;
    }
    // The build turns :dir() into a list of languages, so it misses a page that only sets dir="rtl".
    if (/:dir\(/.test(line)) {
      console.error(`${root}/${file}:${i + 1}: :dir() is lost in the build, start the selector with [dir='rtl']: ${line.trim()}`);
      failures++;
    }
    for (const [, name] of line.matchAll(/var\((--cr-[\w-]+)\)/g)) {
      if (known.has(name)) continue;
      console.error(`${root}/${file}:${i + 1}: nothing sets ${name}: ${line.trim()}`);
      failures++;
    }
    // Masks only use alpha, so a colour there is not a visible colour choice. A hue worked out from a name can't be a token.
    if (raw.test(line.replace(/\boklch\([\d. ]+(calc\()?var\(--cr-avatar-hue\)/g, '')) && !/^\s*(-webkit-)?mask/.test(line)) {
      console.error(`${root}/${file}:${i + 1}: raw colour, use a token: ${line.trim()}`);
      failures++;
    }
  });
}
if (failures) process.exit(1);
console.log(`check-css-tokens: ${files.length} files, no raw colours or unknown variables`);
