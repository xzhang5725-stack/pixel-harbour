/**
 * 全局阅读模式：normal / elder / student / focus。
 *
 * 报告 P0 要求：一键切换字号、信息密度、游戏化模块，而不是只在助手里把回答变短。
 *   elder   长辈模式：正文 ≥16px、行高 1.8、按钮 ≥44px、隐藏 XP/徽章/合成台/小知识；
 *   student 学生模式：默认关闭签到、徽章、合成台、小知识，只留清单与工具箱；
 *   focus   专注模式：同 student 的密度，另隐藏港口广播与地标装饰。
 *
 * 模式写入 document.body.dataset.mode，由 CSS 统一驱动；localStorage 持久化。
 */
export type ViewMode = 'normal' | 'elder' | 'student' | 'focus';

export const MODE_KEY = 'pixelharbour:view-mode:v1';

export const MODES: ViewMode[] = ['normal', 'elder', 'student', 'focus'];

export function loadMode(): ViewMode {
  if (typeof window === 'undefined') return 'normal';
  try {
    const raw = localStorage.getItem(MODE_KEY);
    if (raw && MODES.includes(raw as ViewMode)) return raw as ViewMode;
  } catch { /* 忽略 */ }
  return 'normal';
}

export function saveMode(mode: ViewMode): void {
  try { localStorage.setItem(MODE_KEY, mode); } catch { /* 忽略 */ }
}

/** 是否隐藏游戏化模块（签到 / 徽章 / 合成台 / 小知识 / 金币）。 */
export function hidesGame(mode: ViewMode): boolean {
  return mode === 'elder' || mode === 'student' || mode === 'focus';
}

/** 是否隐藏港口广播与地标装饰。 */
export function hidesAmbient(mode: ViewMode): boolean {
  return mode === 'elder' || mode === 'focus';
}
