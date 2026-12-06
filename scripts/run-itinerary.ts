import { buildItinerary } from '../web/src/data/itinerary';

for (const days of [1, 3, 5, 7]) {
  const plans = buildItinerary(['food', 'city'], days);
  console.log(`\n=== ${days} 天（偏好：美食+城市）===`);
  const seen = new Set<string>();
  let dup = 0;
  for (const p of plans) {
    const names = [p.morning?.name, p.afternoon?.name, p.evening?.name].filter(Boolean);
    console.log(`D${p.day} [${p.theme}] ${names.join(' → ')}`);
    const key = names.join('|');
    if (seen.has(key)) dup += 1;
    seen.add(key);
  }
  console.log(`重复天数：${dup}`);
}

const plans3 = buildItinerary(['food'], 3);
const sig = plans3.map((p) => [p.morning?.id, p.afternoon?.id, p.evening?.id].join('/'));
console.log('\n三天签名：', sig);
console.log('三天是否完全相同：', new Set(sig).size === 1);
