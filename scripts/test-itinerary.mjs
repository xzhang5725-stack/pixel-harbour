import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

// 用 tsx 直接跑 TS（项目已装 tsx）
const out = execSync(
  'npx tsx scripts/run-itinerary.ts',
  { encoding: 'utf8' },
);
console.log(out);
