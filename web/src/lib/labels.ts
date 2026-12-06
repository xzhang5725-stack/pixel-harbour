/**
 * 把答案值翻译成人类可读文本（用于进度抽屉、摘要）。
 */
import type { Question } from '../machine/flowMachine';

export function titleOf(q: Question, value: string | string[] | number | undefined): string {
  if (value === undefined || value === '') return '未回答';

  const label = (v: string | number): string => {
    const hit = q.options?.find((o) => o.value === String(v));
    return hit?.label ?? String(v);
  };

  if (Array.isArray(value)) {
    return value.length ? value.map(label).join('、') : '未选择';
  }

  const text = label(value);
  return q.unit ? `${text}${q.unit}` : text;
}
