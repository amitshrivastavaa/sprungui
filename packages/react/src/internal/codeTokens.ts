export interface Token {
  text: string;
  kind: 'space' | 'comment' | 'string' | 'number' | 'keyword' | 'call' | 'word' | 'mark';
}

const pattern = /(\s+)|(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#(?![0-9a-fA-F]{3,8}\b)[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d[\w.]*)|([A-Za-z_$][\w$]*)|([^\sA-Za-z_$\d])/g;
const keywords = new Set(
  'as async await break case catch class const continue def default delete do elif else export extends false finally fn for from func function if implements import in interface is lambda let match mut new nil None not null of or and pass private pub public raise return self static struct super switch this throw true True False try type typeof undefined use var void while with yield'.split(' '),
);

/** Splits code into words, strings, marks and spaces. Close enough to colour common languages, not a parser. */
export function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  for (const m of code.matchAll(pattern)) {
    const text = m[0];
    const next = code[m.index + text.length];
    const kind = m[1] ? 'space' : m[2] ? 'comment' : m[3] ? 'string' : m[4] ? 'number' : m[6] ? 'mark' : keywords.has(text) ? 'keyword' : next === '(' ? 'call' : 'word';
    tokens.push({ text, kind });
  }
  return tokens;
}
