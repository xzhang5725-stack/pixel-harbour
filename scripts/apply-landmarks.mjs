import { readFileSync, writeFileSync } from 'node:fs';
const art = JSON.parse(readFileSync(new URL('./lm-out.json', import.meta.url), 'utf8'));
const file = new URL('../web/src/components/Landmarks.tsx', import.meta.url);
let src = readFileSync(file, 'utf8');

function replaceRows(key, rows) {
  const keyIdx = src.indexOf(`  ${key}: {`);
  if (keyIdx < 0) throw new Error('key not found: ' + key);
  const rowsIdx = src.indexOf('rows: [', keyIdx);
  const endIdx = src.indexOf('],', rowsIdx);
  const body = rows.map((r) => `      '${r}',`).join('\n');
  src = src.slice(0, rowsIdx) + 'rows: [\n' + body + '\n    ' + src.slice(endIdx);
}

replaceRows('ferris', art.ferris);
replaceRows('bigbudda', art.bigbudda);
replaceRows('ferry', art.ferry);
if (art.tram) replaceRows('tram', art.tram);
if (art.hightrain) replaceRows('hightrain', art.hightrain);
writeFileSync(file, src);
console.log('applied');
