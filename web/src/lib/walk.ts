/**
 * 步行节点完成记录（本地持久化）。
 * 当前完成状态仍由答案推导，历史记录补充「完成时间 / 奖励 / 说明」。
 */
export interface WalkNodeRecord {
  nodeId: string;
  at: string;
  xp: number;
  note: string;
}

const KEY = 'pixelharbour:walk-history:v1';

export function loadWalkHistory(): Record<string, WalkNodeRecord> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, WalkNodeRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}

export function saveWalkHistory(history: Record<string, WalkNodeRecord>): void {
  try { localStorage.setItem(KEY, JSON.stringify(history)); } catch { /* 忽略 */ }
}

export function markWalkNode(nodeId: string, history: Record<string, WalkNodeRecord>, xp = 0, note = ''): Record<string, WalkNodeRecord> {
  if (history[nodeId]) return history;
  return { ...history, [nodeId]: { nodeId, at: new Date().toISOString(), xp, note } };
}
