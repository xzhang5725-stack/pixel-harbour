import { buildMemo } from '../web/src/lib/memoBuilder';

const cases = [
  { name: '全职+金融', answers: { common_name: 'A', wk_mode: 'fulltime', wk_role: 'finance' } },
  { name: '考证+证券', answers: { common_name: 'B', wk_mode: 'cert', wk_cert_field: 'securities' } },
];

for (const c of cases) {
  const doc = buildMemo(c.answers as never, ['work'] as never, 'x');
  const labels = doc.sections.flatMap((s) => s.lines.map((l) => `${s.title} / ${l.label}`));
  console.log(`\n=== ${c.name} ===`);
  console.log(labels.filter((l) => l.includes('须知') || l.includes('证书')).join('\n') || '（无证书须知）');
}
