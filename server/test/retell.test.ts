import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retellLocally } from '../src/routes/retell.js';

test('粤语转普通话：常用口语词', () => {
  const r = retellLocally('我而家要去中环，你系边度？');
  assert.equal(r.mode, 'cantonese');
  assert.match(r.mandarin, /我现在要去中环/);
  assert.match(r.mandarin, /你在哪里/);
  assert.doesNotMatch(r.mandarin, /而家|系边度/);
});

test('粤语转普通话：礼貌用语与找换店', () => {
  const r = retellLocally('唔该，我想换钱，边度有找换店？');
  assert.equal(r.mandarin, '麻烦你，我想换钱，哪里有兑换店？');
});

test('英文转普通话：常见短语', () => {
  const r = retellLocally('I would like to take the MTR to Central');
  assert.equal(r.mode, 'english');
  assert.match(r.mandarin, /我想/);
  assert.match(r.mandarin, /坐地铁/);
  assert.match(r.mandarin, /中环/);
  assert.doesNotMatch(r.mandarin, /[A-Za-z]{3,}/);
});

test('普通话原样返回且标记未转换', () => {
  const r = retellLocally('今日天气好好');
  assert.equal(r.mode, 'mandarin');
  assert.equal(r.conversion, false);
  assert.equal(r.mandarin, '今日天气好好');
});

test('转述不回答问句', () => {
  const r = retellLocally('边度有找换店？');
  assert.equal(r.mandarin, '哪里有兑换店？');
  assert.doesNotMatch(r.mandarin, /上环|建议|可以|通常/);
});

test('空文本安全处理', () => {
  assert.equal(retellLocally('').mandarin, '');
});
