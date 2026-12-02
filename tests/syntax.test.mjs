import assert from 'node:assert/strict';
import test from 'node:test';
import { snippetFileName, syntaxClasses } from '../src/trainer/syntax.mjs';

function tokens(text, lang) {
  const classes = syntaxClasses(text, lang);
  const out = [];
  classes.forEach((cls, i) => {
    const last = out.at(-1);
    if (last && last[0] === cls) { last[1] += text[i]; } else { out.push([cls, text[i]]); }
  });
  return out.filter(([cls]) => cls).map(([cls, part]) => `${cls}:${part}`);
}

test('one class per character, plain for unknown languages', () => {
  const text = 'const a = 1;';
  assert.equal(syntaxClasses(text, 'ts').length, text.length);
  assert.deepEqual(syntaxClasses(text, 'cobol'), new Array(text.length).fill(''));
  assert.deepEqual(syntaxClasses(text, undefined), new Array(text.length).fill(''));
});

test('typescript keywords, strings, numbers, calls and comments', () => {
  assert.deepEqual(tokens("let x = load('a // b', 10); // done", 'ts'), [
    'kw:let', 'fn:load', "str:'a // b'", 'num:10', 'com:// done',
  ]);
  assert.deepEqual(tokens('if (!ok) throw new Error(`HTTP ${status}`);', 'ts'), [
    'kw:if', 'kw:throw', 'kw:new', 'fn:Error', 'str:`HTTP ${status}`',
  ]);
});

test('escaped quotes stay inside the string', () => {
  assert.deepEqual(tokens('"a \\" b" + c', 'ts'), ['str:"a \\" b"']);
});

test('identifiers with digits are not numbers', () => {
  assert.deepEqual(tokens('let id_ed25519 = u64;', 'rs'), ['kw:let', 'kw:u64']);
});

test('shell comments need whitespace before the hash', () => {
  assert.deepEqual(tokens('git rebase -i HEAD~3 # squash $HOME', 'bash'), ['num:3', 'com:# squash $HOME']);
  assert.deepEqual(tokens('echo "$USER" ${PATH}', 'bash'), ['str:"$USER"', 'var:${PATH}']);
});

test('sql keywords ignore case', () => {
  assert.deepEqual(tokens("SELECT count(*) FROM t WHERE id = $1 AND kind = 'x';", 'sql'), [
    'kw:SELECT', 'fn:count', 'kw:FROM', 'kw:WHERE', 'var:$1', 'kw:AND', "str:'x'",
  ]);
});

test('json and yaml keys differ from values', () => {
  assert.deepEqual(tokens('{ "id": 42, "tags": ["a"], "ok": true }', 'json'), [
    'key:"id"', 'num:42', 'key:"tags"', 'str:"a"', 'key:"ok"', 'num:true',
  ]);
  assert.deepEqual(tokens("    with: { node-version: 20, cache: 'pnpm' }", 'yaml'), [
    'key:with', 'key:node-version', 'num:20', 'key:cache', "str:'pnpm'",
  ]);
});

test('css properties, at-rules, colors and units', () => {
  assert.deepEqual(tokens('@media (x) { :root { --bg: #121316; gap: 1.5rem; } }', 'css'), [
    'kw:@media', 'key:--bg', 'num:#121316', 'key:gap', 'num:1.5rem',
  ]);
  assert.deepEqual(tokens('button:not(:last-child) { transform: translateY(-2px); }', 'css'), [
    'fn:not', 'key:transform', 'fn:translateY', 'num:2px',
  ]);
});

test('python decorators and constants', () => {
  assert.deepEqual(tokens('@dataclass(frozen=True)', 'py'), ['fn:@dataclass', 'num:True']);
});

test('rust macros include the bang', () => {
  assert.deepEqual(tokens('format!("{}", x)', 'rs'), ['fn:format!', 'str:"{}"']);
});

test('php variables and calls', () => {
  assert.deepEqual(tokens("$users = User::where('plan', 'team');", 'php'), [
    'var:$users', 'fn:where', "str:'plan'", "str:'team'",
  ]);
});

test('markdown headings, code spans, links and fences', () => {
  assert.deepEqual(tokens('## What changes', 'md'), ['kw:## What changes']);
  assert.deepEqual(tokens('- run `pnpm test` per [ADR](docs/a.md)', 'md'), ['com:-', 'str:`pnpm test`', 'com:(docs/a.md)']);
  assert.deepEqual(tokens('```bash\npnpm build\n```', 'md'), ['com:```bash', 'com:```']);
});

test('snippet file names follow the language', () => {
  assert.equal(snippetFileName('bash'), 'snippet.sh');
  assert.equal(snippetFileName('yaml'), 'snippet.yml');
  assert.equal(snippetFileName('nope'), 'snippet.txt');
});
