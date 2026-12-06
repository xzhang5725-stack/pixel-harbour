import { buildItinerary } from '../web/src/data/itinerary';

const plans = buildItinerary(['food'], 5);
for (const p of plans) {
  const m = p.morning?.name ?? '-';
  const a = p.afternoon?.name ?? '-';
  const e = p.evening?.name ?? '-';
  console.log(`D${p.day} ${m} | ${a} | ${e}`);
}
const keys = plans.map((p) => [p.morning?.id, p.afternoon?.id, p.evening?.id].join('/'));
console.log('唯一组合数：', new Set(keys).size, '/', keys.length);
