/**
 * 第二轮：补足「叮叮车 / 高铁 / 天星小轮」的识别特征。
 *
 * 上一版的问题：
 *   渡轮 = 红色梯形，读成山体；叮叮车缺集电杆与轨道；高铁车头是钝的。
 * 这一版按真实轮廓算：
 *   渡轮 = 侧视船体（上宽下窄）+ 白色客舱 + 红烟囱 + 冒烟 + 水线；
 *   叮叮车 = 双层车身 + 车顶集电杆 + 头顶电线 + 下方轨道；
 *   高铁 = 尖头流线车鼻 + 一条连续窗带。
 */
import { readFileSync, writeFileSync } from 'node:fs';

const W = 48;
const H = 48;
const blank = () => Array.from({ length: H }, () => Array.from({ length: W }, () => '.'));
const put = (g, x, y, c) => {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi >= 0 && xi < W && yi >= 0 && yi < H) g[yi][xi] = c;
};
const hline = (g, x1, x2, y, c) => {
  for (let x = x1; x <= x2; x += 1) put(g, x, y, c);
};
const vline = (g, x, y1, y2, c) => {
  for (let y = y1; y <= y2; y += 1) put(g, x, y, c);
};
const box = (g, x1, y1, x2, y2, c) => {
  for (let y = y1; y <= y2; y += 1) for (let x = x1; x <= x2; x += 1) put(g, x, y, c);
};
const rows = (g) => g.map((r) => r.join(''));

// ---------- 天星小轮（侧视，船头朝右） ----------
{
  const g = blank();
  // 船体：上宽下窄，右端略翘
  for (let y = 27; y <= 38; y += 1) {
    const inset = Math.floor((y - 27) * 0.55);
    hline(g, 6 + inset, 40 - inset, y, '#');
  }
  // 吃水线下的暗部
  hline(g, 10, 36, 38, 'o');
  // 舷窗
  for (let x = 12; x <= 34; x += 4) {
    put(g, x, 30, '+');
    put(g, x, 31, '+');
  }
  // 白色上层客舱
  box(g, 12, 19, 32, 26, '+');
  hline(g, 11, 33, 18, 'o');
  // 客舱窗（两排）
  for (let x = 14; x <= 30; x += 3) {
    put(g, x, 21, 'o');
    put(g, x, 23, 'o');
  }
  // 驾驶台
  box(g, 33, 21, 37, 26, '+');
  hline(g, 33, 37, 20, 'o');
  put(g, 35, 22, 'o');
  // 红烟囱 + 冒烟
  box(g, 22, 12, 26, 17, '*');
  hline(g, 21, 27, 12, '*');
  put(g, 27, 9, '*');
  put(g, 28, 7, '*');
  put(g, 26, 6, '*');
  // 海水
  hline(g, 2, 45, 41, '#');
  for (let x = 4; x <= 44; x += 3) put(g, x, 42, '+');
  for (let x = 6; x <= 42; x += 4) put(g, x, 43, '+');
  // 旗帜
  put(g, 39, 17, '$');
  put(g, 39, 16, '$');
  put(g, 39, 14, '$');
  globalThis.FERRY = rows(g);
}

// ---------- 叮叮车（双层 + 集电杆 + 轨道） ----------
{
  const g = blank();
  // 头顶电线
  hline(g, 2, 45, 4, 'o');
  // 集电杆（斜撑到电线）
  for (let t = 0; t < 9; t += 1) put(g, 24 - t, 5 + t, 'o');
  // 车顶
  hline(g, 10, 37, 13, '+');
  box(g, 10, 14, 37, 15, '+');
  // 上层
  box(g, 11, 16, 36, 24, '#');
  hline(g, 11, 36, 16, 'o');
  for (let x = 13; x <= 34; x += 3) {
    for (let y = 18; y <= 22; y += 1) put(g, x, y, '$');
  }
  // 上下层分隔
  hline(g, 10, 37, 25, 'o');
  // 下层
  box(g, 11, 26, 36, 33, '#');
  for (let x = 13; x <= 34; x += 3) {
    for (let y = 27; y <= 31; y += 1) put(g, x, y, '$');
  }
  // 车门
  box(g, 30, 26, 33, 33, 'o');
  // 底盘与轮
  hline(g, 9, 38, 34, 'o');
  for (const wx of [15, 20, 29, 34]) {
    box(g, wx, 35, wx + 2, 37, 'o');
  }
  // 轨道
  hline(g, 3, 44, 39, '+');
  hline(g, 3, 44, 40, 'o');
  for (let x = 5; x <= 43; x += 6) vline(g, x, 39, 40, 'o');
  globalThis.TRAM = rows(g);
}

// ---------- 高铁（尖头 + 连续窗带） ----------
{
  const g = blank();
  // 车体：右端向左收成尖鼻
  for (let x = 4; x <= 41; x += 1) {
    const top = 14;
    const bottom = 30;
    for (let y = top; y <= bottom; y += 1) put(g, x, y, '#');
  }
  // 车鼻：右侧阶梯收窄
  for (let i = 0; i < 8; i += 1) {
    const x = 41 + 0;
    for (let y = 15 + i; y <= 29 - i; y += 1) put(g, x - 0 + i, y, '#');
  }
  // 车顶亮部 + 底盘
  hline(g, 4, 40, 14, '+');
  hline(g, 4, 32, 30, 'o');
  hline(g, 4, 38, 31, 'o');
  // 连续窗带
  for (let x = 7; x <= 33; x += 1) {
    put(g, x, 18, '$');
    put(g, x, 19, '$');
    put(g, x, 20, '$');
  }
  // 车窗分隔
  for (let x = 7; x <= 33; x += 4) {
    put(g, x, 18, 'o');
    put(g, x, 19, 'o');
    put(g, x, 20, 'o');
  }
  // 驾驶舱斜窗
  for (let i = 0; i < 6; i += 1) {
    put(g, 34 + i, 17 + i, '+');
    put(g, 35 + i, 18 + i, '+');
  }
  // 车门
  box(g, 36, 18, 37, 29, 'o');
  // 转向架与轮
  for (const wx of [10, 15, 26, 31]) box(g, wx, 32, wx + 3, 34, 'o');
  // 轨道
  hline(g, 2, 45, 37, '+');
  hline(g, 2, 45, 38, 'o');
  globalThis.TRAIN = rows(g);
}

const file = new URL('./lm-out.json', import.meta.url);
const prev = JSON.parse(readFileSync(file, 'utf8'));
const merged = { ...prev, ferry: FERRY, tram: TRAM, hightrain: TRAIN };
writeFileSync(file, JSON.stringify(merged));

for (const n of ['ferry', 'tram', 'hightrain']) {
  console.log(`--- ${n}`);
  console.log(merged[n].slice(2).join('\n'));
}
