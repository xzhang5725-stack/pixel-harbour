/**
 * 知乎开放平台通道的运行期状态。
 *
 * 用于 /api/health 向前端如实反映「知乎搜索 / 直答大模型」当前是否真的可用，
 * 避免前端显示一个与实际不一致的「已授权」标记。
 */

export type ZhihuStatusKind = 'unknown' | 'ok' | 'error' | 'unconfigured';

export interface ZhihuStatus {
  status: ZhihuStatusKind;
  message: string;
  /** 最近一次检测时间 */
  at: string | null;
  /** 是否已完成过一次自检 */
  checked: boolean;
}

let current: ZhihuStatus = {
  status: 'unknown',
  message: '尚未检测',
  at: null,
  checked: false,
};

/** 记录一次状态变更。 */
export function markZhihuStatus(status: ZhihuStatusKind, message: string): void {
  current = { status, message, at: new Date().toISOString(), checked: true };
}

/** 读取当前状态。 */
export function getZhihuStatus(): ZhihuStatus {
  return { ...current };
}
