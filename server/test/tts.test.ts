import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CANTONESE_VOICES, resolveVoice, ttsInfo } from '../src/lib/cantoneseTts.js';

test('粤语声线白名单仅含 zh-HK 真人声线', () => {
  assert.equal(CANTONESE_VOICES.length, 3);
  for (const v of CANTONESE_VOICES) {
    assert.equal(v.locale, 'zh-HK');
    assert.match(v.name, /^zh-HK-.*Neural$/);
  }
  assert.equal(resolveVoice('hiumaan')?.name, 'zh-HK-HiuMaanNeural');
  assert.equal(resolveVoice('en-US-AriaNeural'), null);
  assert.equal(resolveVoice(''), null);
});

test('健康检查暴露声线信息但不暴露凭据', () => {
  const info = ttsInfo();
  assert.equal(info.enabled, true);
  assert.deepEqual(info.voices.map((v) => v.id), ['hiumaan', 'wanlung', 'hiugaai']);
  assert.ok(!JSON.stringify(info).includes('6A5AA1D4'));
});
