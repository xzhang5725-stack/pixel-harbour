/**
 * 服务端测试：搜索降级、限流、地图代理白名单、内容审核。
 *
 * 运行：npm run test --workspace server
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { TtlCache } from '../src/lib/cache.js';
import { TokenBucketLimiter } from '../src/lib/ratelimit.js';
import { moderateText, trustLabel, isOfficialHost } from '../src/lib/moderation.js';
import { runSearch, adapterStatus } from '../src/adapters/registry.js';
import { shareCodeOf, shareQuery } from '../src/lib/share.js';
import { snapshotAvailable, snapshotMeta, snapshotSlice } from '../src/lib/osmSnapshot.js';

// ---------- TTL 缓存 ----------
test('TtlCache 命中与过期', async () => {
  const cache = new TtlCache<string>(50);
  cache.set('k', 'v');
  assert.equal(cache.get('k'), 'v');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(cache.get('k'), undefined, '过期后应返回 undefined');
});

test('TtlCache LRU 容量限制', () => {
  const cache = new TtlCache<number>(10_000, 3);
  cache.set('a', 1);
  cache.set('b', 2);
  cache.set('c', 3);
  cache.get('a'); // a 变为最近使用
  cache.set('d', 4); // 淘汰最久未用的 b
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('d'), 4);
});

// ---------- 限流 ----------
test('TokenBucketLimiter 放行与拒绝', () => {
  const limiter = new TokenBucketLimiter(2, 60);
  assert.equal(limiter.consume('ip1').allowed, true);
  assert.equal(limiter.consume('ip1').allowed, true);
  const third = limiter.consume('ip1');
  assert.equal(third.allowed, false);
  assert.ok(third.retryAfterSec > 0);
});

test('TokenBucketLimiter 按 key 隔离', () => {
  const limiter = new TokenBucketLimiter(1, 60);
  assert.equal(limiter.consume('ipA').allowed, true);
  assert.equal(limiter.consume('ipB').allowed, true, '不同 IP 不应互相影响');
});

// ---------- 内容审核 ----------
test('moderateText 拦截高风险广告', () => {
  assert.equal(moderateText('包过保录取，名额有限'), 'block');
  assert.equal(moderateText('代办香港身份证，帮你搞定'), 'block');
  assert.equal(moderateText('伪造证件代办'), 'block');
});

test('moderateText 对推广话术给出 caution', () => {
  assert.equal(moderateText('某某培训买课，速来咨询，名额有限'), 'caution');
  assert.equal(moderateText('代办各类证件，收费优惠'), 'caution');
  assert.equal(moderateText('这是一家靠谱的中介'), 'allow');
  assert.equal(moderateText('入境事务处官方预约系统'), 'allow');
});

test('官方域名识别', () => {
  assert.equal(isOfficialHost('https://www.immd.gov.hk/hks/x'), true);
  assert.equal(isOfficialHost('https://www.gov.hk/icbooking'), true);
  assert.equal(isOfficialHost('https://admissions.hku.hk/'), true);
  assert.equal(isOfficialHost('https://www.ln.edu.hk/admissions'), true);
  assert.equal(isOfficialHost('https://example.com/'), false);
  assert.equal(trustLabel('https://www.immd.gov.hk/'), '官方');
  assert.equal(trustLabel('https://zhuanlan.zhihu.com/x'), '平台');
});

// ---------- 搜索适配器 ----------
test('适配器注册表状态可读', () => {
  const status = adapterStatus();
  assert.ok(status.length >= 2);
  // 公开来源适配器必须始终可用
  const pub = status.find((s) => s.name === 'public');
  assert.ok(pub);
  assert.equal(pub.available, true);
});

test('知乎已授权走官方通道，未授权时自动降级到公开来源', async () => {
  const outcome = await runSearch('香港学生签证 材料', 5);
  if (outcome.adapter === 'public') {
    assert.equal(outcome.degraded, true);
    assert.ok(outcome.notice, '降级时必须给出说明');
  } else {
    assert.equal(outcome.adapter, 'zhihu');
    assert.equal(outcome.degraded, false);
  }
  assert.ok(Array.isArray(outcome.items));
});

test('搜索结果不含高风险广告', async () => {
  const outcome = await runSearch('香港 身份证 代办 包过', 8);
  const risky = /包过|保录取|代办.{0,6}身份證|假证|伪造/i;
  for (const item of outcome.items) {
    assert.equal(
      item.title.match(risky),
      null,
      `不应出现高风险结果：${item.title}`,
    );
  }
});

// ---------- 分享码透传 ----------
test('shareCodeOf 读取合法分享码', () => {
  const req = { query: { sharecode: '6V4SKLRBUT' } } as never;
  assert.equal(shareCodeOf(req), '6V4SKLRBUT');
  assert.equal(shareQuery(req), '?sharecode=6V4SKLRBUT');
});

test('shareCodeOf 忽略非法分享码', () => {
  for (const bad of ['', 'ab', '<script>', 'a b', 'x'.repeat(65)]) {
    const req = { query: { sharecode: bad } } as never;
    assert.equal(shareCodeOf(req), '', `应拒绝：${bad}`);
    assert.equal(shareQuery(req), '');
  }
});

test('shareCodeOf 支持数组形式与缺失情形', () => {
  assert.equal(shareCodeOf({ query: { sharecode: ['A1B2C3D4', 'X'] } } as never), 'A1B2C3D4');
  assert.equal(shareCodeOf({ query: {} } as never), '');
});

// ---------- 内置 OSM 快照（兜底数据源） ----------
test('OSM 快照可用且覆盖香港中心城区', () => {
  assert.equal(snapshotAvailable(), true, '快照文件应随部署包一起上传');
  const meta = snapshotMeta();
  assert.ok(meta);
  assert.ok(meta.count > 500, `快照要素数偏少：${meta?.count}`);
  assert.match(meta!.license, /OpenStreetMap/);
});

test('快照可按 bbox 裁剪出要素', () => {
  const slice = snapshotSlice(114.164, 22.281, 114.182, 22.299);
  assert.ok(slice);
  assert.ok(slice!.features.length > 0, '应有要素落在该范围内');
  assert.equal(slice!.type, 'FeatureCollection');
  for (const f of slice!.features) {
    assert.ok(['LineString', 'Point'].includes(f.geometry.type));
  }
});

test('快照在空白区域返回空集合而不是抛错', () => {
  // 南中国海中部，远离香港本岛与跨境航线
  const slice = snapshotSlice(114.4, 21.4, 114.45, 21.45);
  assert.ok(slice);
  assert.equal(slice!.features.length, 0);
});
