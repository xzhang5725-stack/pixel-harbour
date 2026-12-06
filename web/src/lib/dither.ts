/**
 * 4×4 Bayer 有序抖动背景生成器。
 *
 * 第二轮体验报告第五章硬约束：
 *   - 凡彩色背景都用相近 4 色像素点交错铺成，禁止整块纯色；
 *   - 像素边长锁 4px，整数倍网格，image-rendering: pixelated；
 *   - 色阶差控制在同色相 ±15% 明度内；
 *   - 时段切换只换色阶组，不换布局。
 *
 * 实现：生成一个 16×16 的 SVG data URI（16 个 4×4 方格按 Bayer 阈值分配 4 个颜色），
 * 由 CSS 以 16px 16px 平铺。SVG 是矢量的，但 4px 整数网格 + crispEdges 保证无半像素模糊。
 */

/** 标准 4×4 Bayer 阈值矩阵（0–15）。 */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const hexOk = (s: string) => /^#[0-9a-fA-F]{6}$/.test(s);

/**
 * 生成同色系抖动背景 data URI。
 * @param colors 恰好 4 个颜色（深→浅），建议明度差 12%–15%
 */
export function bayerDither(colors: string[]): string {
  const palette = colors.length === 4 && colors.every(hexOk) ? colors : ['#124a5c', '#1c6b7d', '#2a8fa3', '#54c4d3'];
  const rects = BAYER.flatMap((row, y) =>
    row.map((v, x) => {
      const ci = v >> 2; // 0-3 -> 0, 4-7 -> 1, 8-11 -> 2, 12-15 -> 3
      return `<rect x="${x * 4}" y="${y * 4}" width="4" height="4" fill="${palette[ci]}"/>`;
    }),
  ).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** 色系定义：来自报告 5.2 与站点现有令牌。 */
export const DITHER_PALETTES: Record<string, string[]> = {
  leaf: ['#0f5c39', '#1f7a4d', '#2f9c63', '#4fc08a'],       // 学习 / 完成
  night: ['#2a1a4a', '#3d2763', '#56388c', '#7d5cc4'],       // 工作 / 夜晚
  ocean: ['#124a5c', '#1c6b7d', '#2a8fa3', '#54c4d3'],       // 旅游 / 白天
  sand: ['#8a5a1f', '#b7791f', '#e0a53a', '#ffd166'],        // 黄昏
  dawn: ['#6f6fa8', '#9b8ec4', '#d9a8c7', '#ffd7c9'],        // 清晨
  plum: ['#170f23', '#211634', '#2c2148', '#3a2f6b'],        // 深夜
};

/** 皮肤 → 色系。 */
export const SKIN_PALETTE: Record<string, string> = {
  classic: 'ocean',
  forest: 'leaf',
  ocean: 'ocean',
  sunset: 'sand',
  night: 'night',
};

/** 时段 → 色系（时段切换只换色阶组）。 */
export const DAYPART_PALETTE: Record<string, string> = {
  dawn: 'dawn',
  morning: 'ocean',
  noon: 'ocean',
  afternoon: 'sand',
  night: 'plum',
};

/** 当前应使用的色系：皮肤优先于时段（皮肤是用户主动选择）。 */
export function paletteFor(skinId: string, dayPart: string): string {
  return SKIN_PALETTE[skinId] ?? DAYPART_PALETTE[dayPart] ?? 'ocean';
}
