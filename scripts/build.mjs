import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

const layoutFile = process.argv[2] ?? 'layouts/raise2-stock.json';
const layout = JSON.parse(read(layoutFile));
const template = read('src/index.html');
const corpus = read('src/corpus.js');
const legends = JSON.parse(read('reference/bazecor/languages.json'));
const geometry = JSON.parse(read('reference/bazecor/geometry.json'));

const html = template
  .replace('/*__LAYOUT__*/null', JSON.stringify(layout))
  .replace('/*__CORPUS__*/', corpus)
  .replace('/*__LEGENDS__*/{}', JSON.stringify(legends))
  .replace('/*__GEOMETRY__*/{}', JSON.stringify(geometry));

const script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
new Function(script);

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
console.log(`dist/index.html ${html.length} bytes, bundled layout: ${layoutFile}`);
