/**
 * 昼夜光景：按本地时间给整站叠一层色调。
 *
 * 五档：清晨 / 上午 / 正午 / 午后 / 夜晚。
 * 做法是在 body 上挂 data-daypart，由 CSS 换调色板变量，
 * 而不是改每个组件——这样所有面板、按钮、背景一次同步。
 */
import { useEffect, useState } from 'react';

export type DayPart = 'dawn' | 'morning' | 'noon' | 'afternoon' | 'night';

/** 时间 → 档位（本地时区）。 */
export function dayPartOf(d: Date): DayPart {
  const h = d.getHours();
  if (h < 6) return 'night';
  if (h < 9) return 'dawn';
  if (h < 12) return 'morning';
  if (h < 15) return 'noon';
  if (h < 18) return 'afternoon';
  return 'night';
}

export const DAYPART_LABEL: Record<DayPart, { zh: string; en: string; icon: string }> = {
  dawn: { zh: '清晨', en: 'Dawn', icon: '🌅' },
  morning: { zh: '上午', en: 'Morning', icon: '🌤️' },
  noon: { zh: '正午', en: 'Noon', icon: '☀️' },
  afternoon: { zh: '午后', en: 'Afternoon', icon: '🌇' },
  night: { zh: '夜晚', en: 'Night', icon: '🌙' },
};

/**
 * 挂载到 body，并每 5 分钟检查一次是否跨档。
 * 也允许用户手动覆盖（按钮点一下切到下一档，便于截图与演示）。
 */
export function useDayPart(): {
  part: DayPart;
  label: string;
  icon: string;
  cycle: () => void;
  auto: boolean;
} {
  const [auto, setAuto] = useState(true);
  const [part, setPart] = useState<DayPart>(() => dayPartOf(new Date()));

  useEffect(() => {
    if (!auto) return;
    const tick = () => setPart(dayPartOf(new Date()));
    tick();
    const id = window.setInterval(tick, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [auto]);

  useEffect(() => {
    document.body.dataset.daypart = part;
  }, [part]);

  const order: DayPart[] = ['dawn', 'morning', 'noon', 'afternoon', 'night'];
  const cycle = () => {
    setAuto(false);
    setPart((p) => order[(order.indexOf(p) + 1) % order.length]!);
  };

  const meta = DAYPART_LABEL[part];
  return { part, label: meta.zh, icon: meta.icon, cycle, auto };
}
