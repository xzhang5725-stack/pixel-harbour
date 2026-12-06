/**
 * 生成几何型地标像素图（摩天轮 / 天坛大佛 / 天星小轮）。
 *
 * 用法：node scripts/gen-landmarks.mjs
 * 输出：scripts/lm-out.json（48×48 行字符串，直接粘进 Landmarks.tsx 的 ART 表）
 *
 * 为什么用脚本生成而不是手写字符画：
 *   圆环、辐条、莲座这类曲线手写极易走形，用圆方程算出来更稳。
 */
import { writeFileSync } from 'node:fs';

const W = 48;
const H = 48;

const blank = () => Array.from({ length: H }, () => Array.from({ length: W }, () => '.'));

const put = (g, x, y, c) => {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi >= 0 && xi < W && yi >= 0 && yi < H) g[yi][xi] = c;
};

const ring = (g, cx, cy, r, c, w) => {
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (Math.abs(Math.hypot(x - cx, y - cy) - r) <= w / 2) put(g, x, y, c);
    }
  }
};

const disc = (g, cx, cy, r, c) => {
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (Math.hypot(x - cx, y - cy) <= r) put(g, x, y, c);
    }
  }
};

const rows = (g) => g.map((r) => r.join(''));

// ---------- 摩天轮 ----------
{
  const g = blank();
  ring(g, 24, 19, 15, '#', 2.2);
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4;
    for (let t = 0; t < 16; t += 1) {
      put(g, 24 + Math.cos(a) * t, 19 + Math.sin(a) * t, 'o');
    }
  }
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4;
    const cx = 24 + Math.cos(a) * 15;
    const cy = 19 + Math.sin(a) * 15;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) put(g, cx + dx, cy + dy, '*');
    }
  }
  for (let y = 34; y < 46; y += 1) {
    put(g, 24, y, '#');
    put(g, 24 - Math.floor((y - 34) / 2), y, 'o');
    put(g, 24 + Math.floor((y - 34) / 2), y, 'o');
  }
  for (let x = 12; x < 37; x += 1) put(g, x, 46, 'o');
  globalThis.FERRIS = rows(g);
}

// ---------- 天星小轮 ----------
{
  const g = blank();
  for (let y = 30; y < 40; y += 1) {
    const half = 9 + (y - 30);
    for (let x = 24 - half; x <= 24 + half; x += 1) put(g, x, y, '#');
  }
  for (let x = 13; x < 36; x += 1) put(g, x, 29, 'o');
  for (let y = 21; y < 29; y += 1) {
    for (let x = 17; x < 31; x += 1) put(g, x, y, '+');
  }
  for (let x = 16; x < 32; x += 1) put(g, x, 20, 'o');
  for (const y of [23, 25, 27]) {
    for (let x = 19; x < 30; x += 2) put(g, x, y, 'o');
  }
  for (let y = 14; y < 20; y += 1) {
    for (let x = 21; x < 26; x += 1) put(g, x, y, '*');
  }
  for (let x = 7; x < 41; x += 1) put(g, x, 42, '+');
  for (let x = 5; x < 43; x += 2) put(g, x, 43, '+');
  globalThis.FERRY = rows(g);
}

// ---------- 天坛大佛 ----------
{
  const g = blank();
  ring(g, 24, 20, 18, 'o', 2.2);
  disc(g, 24, 12, 5, '#');
  for (let x = 19; x < 30; x += 1) put(g, x, 17, '#');
  for (let y = 18; y < 28; y += 1) {
    const half = 6 + Math.floor((y - 18) / 2);
    for (let x = 24 - half; x <= 24 + half; x += 1) put(g, x, y, '#');
  }
  for (let y = 22; y < 25; y += 1) {
    for (let x = 15; x < 20; x += 1) put(g, x, y, '+');
    for (let x = 29; x < 34; x += 1) put(g, x, y, '+');
  }
  for (let x = 14; x < 35; x += 1) put(g, x, 28, '+');
  for (let x = 12; x < 37; x += 1) put(g, x, 29, 'o');
  for (let x = 10; x < 39; x += 1) put(g, x, 30, '+');
  for (let x = 8; x < 41; x += 1) put(g, x, 31, 'o');
  globalThis.BIGBUDDA = rows(g);
}

const out = { ferris: FERRIS, bigbudda: BIGBUDDA, ferry: FERRY };
writeFileSync(new URL('./lm-out.json', import.meta.url), JSON.stringify(out, null, 0));

for (const name of ['ferris', 'ferry', 'bigbudda']) {
  console.log(`--- ${name}`);
  console.log(out[name].slice(12).join('\n'));
}
