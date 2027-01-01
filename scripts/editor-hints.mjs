// Completes the comments in the built type files, which an editor shows when you point at a name: every component gets
// a link to its page, and a prop without a comment gets one where its meaning is the same everywhere (prop-docs.mjs).
// Runs last when the package is built. The source stays as it is.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { components, src } from './exports.mjs';
import { propDoc } from './prop-docs.mjs';

const dist = path.resolve(src, '../dist');
const { homepage } = JSON.parse(fs.readFileSync(path.resolve(src, '../package.json'), 'utf8'));
/** ApprovalPrompt → approval-prompt, as in apps/site/src/links.ts. */
const slug = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase();

let links = 0;
let hints = 0;
for (const { family, name } of components()) {
  const page = `@see ${homepage}/components/${slug(name)}/`;
  let linked = false;
  const folder = path.join(dist, family, name);
  for (const file of fs.readdirSync(folder).filter((f) => f.endsWith('.d.ts'))) {
    const at = path.join(folder, file);
    const text = fs.readFileSync(at, 'utf8');
    const tree = ts.createSourceFile(at, text, ts.ScriptTarget.Latest, true);
    /** Text to put in, by position. */
    const added = [];
    const comment = (node) => ts.getJSDocCommentsAndTags(node).find(ts.isJSDoc);
    for (const s of tree.statements) {
      const own = ts.isFunctionDeclaration(s) ? s.name?.text : ts.isVariableStatement(s) ? s.declarationList.declarations[0].name.getText() : undefined;
      // `toast` is what the page of Toast is about.
      if (own === name || (own && own === name.toLowerCase())) {
        const doc = comment(s);
        if (!doc) throw new Error(`${name} has no comment above it in ${family}/${name}: say in a sentence what it is for`);
        const body = text.slice(doc.pos, doc.end).replace(/^\/\*\*[\s*]*|\s*\*\/$/g, '');
        added.push({ from: doc.pos, to: doc.end, text: `/**\n * ${body}\n *\n * ${page}\n */` });
        linked = true;
        links++;
      }
      if (!ts.isInterfaceDeclaration(s) || !s.name.text.endsWith('Props')) continue;
      const props = s.members.filter(ts.isPropertySignature);
      const siblings = props.map((p) => p.name.getText());
      for (const p of props) {
        const doc = comment(p) ? '' : propDoc(p.name.getText(), siblings, p.type?.getText().replace(/ \| undefined$/, ''));
        if (!doc) continue;
        added.push({ from: p.getStart(), to: p.getStart(), text: `/** ${doc} */\n    ` });
        hints++;
      }
    }
    if (!added.length) continue;
    const out = added.sort((a, b) => b.from - a.from).reduce((t, a) => t.slice(0, a.from) + a.text + t.slice(a.to), text);
    fs.writeFileSync(at, out);
  }
  if (!linked) throw new Error(`${name} is not declared in ${family}/${name}`);
}
console.log(`editor hints: ${links} components linked to their pages, ${hints} props explained`);
