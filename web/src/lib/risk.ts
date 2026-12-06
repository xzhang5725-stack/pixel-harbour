/**
 * 风险 / 避坑条目去重：同一语义只保留一条。
 * 用于跨数据集（工作风险 + 旅游风险 + 备忘录风险）汇总时的最后一道防线。
 */
export interface RiskLike { title: string; detail: string }

const norm = (s: string) => s.replace(/[\s「」『』“”"，。：；、·!！?？（）()]/g, '').toLowerCase();

/** 标题相同，或一方标题包含另一方核心词且正文关键词高度重合，视为重复。 */
export function dedupeRisks<T extends RiskLike>(items: T[]): T[] {
  const out: T[] = [];
  for (const item of items) {
    const title = norm(item.title);
    if (!title) continue;
    const detail = norm(item.detail ?? '');
    const duplicate = out.some((prev) => {
      const pTitle = norm(prev.title);
      if (pTitle === title) return true;
      const shorter = pTitle.length <= title.length ? pTitle : title;
      const longer = pTitle.length <= title.length ? title : pTitle;
      if (shorter.length >= 3 && longer.includes(shorter)) {
        const pDetail = norm(prev.detail ?? '');
        const overlap = [...shorter].filter((ch) => pDetail.includes(ch) && detail.includes(ch)).length;
        if (overlap / Math.max(1, shorter.length) > 0.6) return true;
      }
      return false;
    });
    if (!duplicate) out.push(item);
  }
  return out;
}
