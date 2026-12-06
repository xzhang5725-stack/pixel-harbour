/**
 * 奖励弹窗队列：3 秒自动关闭、点叉立即关闭、严格清理计时器。
 *
 * 关键约束：
 *   1. 同一 id 只入队一次，重复解锁不会重复弹窗；
 *   2. 每次只显示队首，关闭后自动显示下一条；
 *   3. 组件卸载时清理 timer，避免关闭错误弹窗或计时器泄漏。
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export interface RewardItem {
  id: string;
  title: string;
  hint: string;
  xp: number;
  /** 奖励等级，决定音效与配色 */
  tier: 'normal' | 'achievement' | 'legendary';
}

const AUTO_CLOSE_MS = 3000;

export function useRewardQueue() {
  const [queue, setQueue] = useState<RewardItem[]>([]);
  const current = queue[0] ?? null;
  const timer = useRef<number | null>(null);
  const seen = useRef<Set<string>>(new Set());

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const push = useCallback((item: RewardItem) => {
    if (seen.current.has(item.id)) return;
    seen.current.add(item.id);
    setQueue((q) => [...q, item]);
  }, []);

  const dismiss = useCallback(() => {
    clearTimer();
    setQueue((q) => q.slice(1));
  }, [clearTimer]);

  // 每条弹窗独立计时；current 变化时重新开始，避免重复计时或关闭错误弹窗。
  useEffect(() => {
    clearTimer();
    if (!current) return;
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setQueue((q) => (q[0]?.id === current.id ? q.slice(1) : q));
    }, AUTO_CLOSE_MS);
    return clearTimer;
  }, [current?.id, clearTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  return { current, push, dismiss };
}
