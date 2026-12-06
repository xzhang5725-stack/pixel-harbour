/**
 * 备忘录 → 背包格数据转换。
 *
 * 把 MemoDoc 的分组与条目映射为「背包格」：每条内容变成一件可展开的收纳物。
 */
import type { MemoDoc } from './memo';
import type { PackItem, PackKind } from '../components/Backpack';

const TIER_TO_KIND: Record<string, PackKind> = {
  required: 'task',
  recommended: 'tip',
  optional: 'material',
  info: 'template',
};

const TIER_BADGE: Record<string, string | undefined> = {
  required: '必办',
  recommended: '建议',
  optional: '选办',
  info: undefined,
};

export function memoToPack(doc: MemoDoc): PackItem[] {
  const items: PackItem[] = [];

  /**
   * 摘要取正文首行，正文则去掉这一行，避免展开后首句重复。
   */
  const splitSummary = (text?: string): { summary?: string; body?: string } => {
    if (!text) return {};
    const lines = text.split('\n');
    const first = (lines[0] ?? '').trim();
    const rest = lines.slice(1).join('\n').trim();
    return {
      summary: first || undefined,
      body: rest || undefined,
    };
  };

  for (const section of doc.sections) {
    const tier = section.tier ?? 'info';
    section.lines.forEach((line, idx) => {
      const hasLink = Boolean(line.officialLinks && line.officialLinks.length);
      const kind: PackKind = hasLink
        ? 'link'
        : line.timing
          ? 'timeline'
          : (TIER_TO_KIND[tier] ?? 'template');

      // 摘要取 detail 首行，正文从第二行开始，避免展开后首句重复
      const detailLines = (line.detail ?? '').split('\n');
      const summary = (detailLines[0] ?? '').trim() || undefined;
      const detailRest = detailLines.slice(1).join('\n').trim();

      const bodyParts: string[] = [];
      if (detailRest) bodyParts.push(detailRest);
      if (line.items && line.items.length) {
        bodyParts.push(line.items.map((i) => `· ${i}`).join('\n'));
      }
      if (line.note) bodyParts.push(`⚠️ ${line.note}`);
      if (hasLink) {
        bodyParts.push(
          (line.officialLinks ?? [])
            .map((l) => `🔗 ${l.label} — ${l.url}`)
            .join('\n'),
        );
      }

      items.push({
        id: `sec-${section.title}-${line.label}-${idx}`,
        kind,
        group: section.title,
        title: line.label,
        summary,
        body: bodyParts.join('\n\n') || undefined,
        timing: line.timing,
        href: line.officialLinks?.[0]?.url,
        badge: TIER_BADGE[tier],
      });
    });
  }

  for (const risk of doc.risks ?? []) {
    const { summary, body } = splitSummary(risk.detail);
    items.push({
      id: `risk-${risk.title}`,
      kind: 'risk',
      group: '风险提示与辟谣',
      title: risk.title,
      summary,
      body: body ?? risk.detail,
      badge: '必读',
    });
  }

  for (const item of doc.faq ?? []) {
    items.push({
      id: `faq-${item.q}`,
      kind: 'case',
      group: '常见问题',
      title: item.q,
      body: item.a,
    });
  }

  for (const link of doc.appendix?.links ?? []) {
    items.push({
      id: `link-${link.url}`,
      kind: 'link',
      group: doc.appendix?.title ?? '官方链接总表',
      title: link.label,
      summary: `来源：${link.source} · 更新 ${link.updatedAt}`,
      body: link.url,
      href: link.url,
    });
  }

  return items;
}
