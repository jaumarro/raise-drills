const words = list => new Set(list.split(' '));

const C_COMMENTS = { line: ['//'], block: ['/*', '*/'] };

const RULES = {
  ts: {
    ...C_COMMENTS, quotes: '\'"`',
    keywords: words('const let var function return if else for while do switch case break continue new throw try catch finally async await export import from default type interface extends implements class of in instanceof typeof keyof as declare readonly unique enum void satisfies yield delete'),
    constants: words('true false null undefined this NaN Infinity'),
  },
  bash: {
    line: ['#'], quotes: '\'"', vars: true,
    keywords: words('if then elif else fi for in do done while case esac function return export local'),
  },
  sql: {
    line: ['--'], quotes: '\'', vars: true, caseless: true,
    keywords: words('select from where and or not null is in as on join left right inner outer full group by order having limit offset insert into values update set delete create alter table add column index concurrently with over partition default returning conflict do nothing filter explain analyze buffers desc asc distinct case when then else end interval any all exists union between like timestamptz uuid json jsonb text int'),
    constants: words('true false'),
  },
  yaml: { line: ['#'], quotes: '\'"', identifier: /^[A-Za-z_][\w-]*/, keys: true, constants: words('true false null') },
  json: { quotes: '"', stringKeys: true, constants: words('true false null') },
  css: { block: ['/*', '*/'], quotes: '\'"', identifier: /^-{0,2}[A-Za-z_][\w-]*/, keys: true, at: 'kw', hex: true, units: true },
  py: {
    line: ['#'], quotes: '\'"', at: 'fn',
    keywords: words('def return if elif else for while in not and or is with as import from class try except finally raise async await lambda yield pass break continue global nonlocal del assert'),
    constants: words('True False None self'),
  },
  go: {
    ...C_COMMENTS, quotes: '"`',
    keywords: words('func return if else for range var const type struct interface map chan go defer select switch case default break continue package import string int int64 bool error byte rune float64'),
    constants: words('nil true false iota'),
  },
  rs: {
    ...C_COMMENTS, quotes: '"', macros: true,
    keywords: words('let mut fn pub impl struct enum trait for in while loop if else match return use mod crate dyn move async await where as ref const static type unsafe extern u8 u16 u32 u64 usize i32 i64 f64 bool str'),
    constants: words('true false self Self Some None Ok Err'),
  },
  php: {
    ...C_COMMENTS, quotes: '\'"', vars: true,
    keywords: words('public private protected function return if else elseif foreach for while as fn new throw echo namespace use class static try catch finally extends implements'),
    constants: words('true false null'),
  },
};

const IDENTIFIER = /^[A-Za-z_][\w]*/;
const NUMBER = /^(0x[\da-f]+|\d[\d_]*(?:\.\d+)*(?:e[+-]?\d+)?)/i;
const MARKDOWN_SPANS = { '`': 'str', '*': 'kw', ']': 'com' };

const isWordChar = ch => ch !== undefined && /[\w$]/.test(ch);

function stringEnd(text, start) {
  const quote = text[start];
  let i = start + 1;
  while (i < text.length) {
    if (text[i] === '\\') { i += 2; continue; }
    if (text[i] === quote) { return i + 1; }
    if (text[i] === '\n' && quote !== '`') { return i; }
    i++;
  }
  return text.length;
}

function identifierClass(text, word, end, rules) {
  const name = rules.caseless ? word.toLowerCase() : word;
  if (rules.keywords?.has(name)) { return 'kw'; }
  if (rules.constants?.has(name)) { return 'num'; }
  if (rules.keys && /^\s*:(\s|$)/.test(text.slice(end))) { return 'key'; }
  if (text[end] === '(') { return 'fn'; }
  return '';
}

function lineComment(text, i, rules) {
  const prev = text[i - 1];
  return (rules.line ?? []).some(marker => text.startsWith(marker, i) && (marker !== '#' || prev === undefined || /\s/.test(prev)));
}

/* One token starting at i: [end, class]. end is always past i. */
function nextToken(text, i, rules) {
  const ch = text[i];
  const rest = text.slice(i);
  if (lineComment(text, i, rules)) {
    const newline = text.indexOf('\n', i);
    return [newline < 0 ? text.length : newline, 'com'];
  }
  if (rules.block && rest.startsWith(rules.block[0])) {
    const close = text.indexOf(rules.block[1], i + rules.block[0].length);
    return [close < 0 ? text.length : close + rules.block[1].length, 'com'];
  }
  if (rules.quotes?.includes(ch)) {
    const end = stringEnd(text, i);
    const isKey = rules.stringKeys && /^\s*:/.test(text.slice(end));
    return [end, isKey ? 'key' : 'str'];
  }
  const variable = rules.vars && ch === '$' && /^\$(\w+|\{[^}\n]*\})/.exec(rest);
  if (variable) { return [i + variable[0].length, 'var']; }
  const atRule = rules.at && ch === '@' && /^@[\w-]+/.exec(rest);
  if (atRule) { return [i + atRule[0].length, rules.at]; }
  const hexColor = rules.hex && ch === '#' && /^#[\da-f]{3,8}\b/i.exec(rest);
  if (hexColor) { return [i + hexColor[0].length, 'num']; }
  const number = !isWordChar(text[i - 1]) && text[i - 1] !== '.' && NUMBER.exec(rest);
  if (number) {
    const unit = rules.units ? /^[a-z%]*/i.exec(rest.slice(number[0].length))?.[0] ?? '' : '';
    return [i + number[0].length + unit.length, 'num'];
  }
  const identifier = (rules.identifier ?? IDENTIFIER).exec(rest);
  if (identifier && !isWordChar(text[i - 1])) {
    let end = i + identifier[0].length;
    if (rules.macros && text.startsWith('!(', end)) { end++; }
    return [end, identifierClass(text, identifier[0], end, rules)];
  }
  return [i + 1, ''];
}

function fillClass(classes, from, to, cls) {
  for (let i = from; i < to; i++) { classes[i] = cls; }
}

function markdownLine(line, offset, classes) {
  if (/^#{1,6}\s/.test(line)) { fillClass(classes, offset, offset + line.length, 'kw'); return; }
  const marker = /^\s*(?:[-*+]|\d+\.|>|\|)(?=\s)/.exec(line);
  if (marker) { fillClass(classes, offset, offset + marker[0].length, 'com'); }
  for (const span of line.matchAll(/`[^`\n]+`|\*\*[^*\n]+\*\*|\]\([^)\n]*\)/g)) {
    const from = offset + span.index + (span[0][0] === ']' ? 1 : 0);
    fillClass(classes, from, offset + span.index + span[0].length, MARKDOWN_SPANS[span[0][0]]);
  }
}

function markdown(text, classes) {
  let fenced = false;
  let offset = 0;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) {
      fillClass(classes, offset, offset + line.length, 'com');
      fenced = !fenced;
    } else if (!fenced) {
      markdownLine(line, offset, classes);
    }
    offset += line.length + 1;
  }
}

/* A syntax class per character ('' for plain text): kw, str, num, com, fn, key or var. Unknown languages stay plain. */
export function syntaxClasses(text, lang) {
  const classes = new Array(text.length).fill('');
  if (lang === 'md') { markdown(text, classes); return classes; }
  const rules = RULES[lang];
  if (!rules) { return classes; }
  let i = 0;
  while (i < text.length) {
    const [end, cls] = nextToken(text, i, rules);
    if (cls) { fillClass(classes, i, end, cls); }
    i = end;
  }
  return classes;
}

const EXTENSIONS = { ts: 'ts', bash: 'sh', sql: 'sql', yaml: 'yml', json: 'json', css: 'css', md: 'md', py: 'py', go: 'go', rs: 'rs', php: 'php' };

export function snippetFileName(lang) {
  return `snippet.${EXTENSIONS[lang] ?? 'txt'}`;
}
