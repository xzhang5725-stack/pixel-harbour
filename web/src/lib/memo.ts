/**
 * 备忘录导出：Markdown / 复制到剪贴板 / 打印（PDF）。
 */

export interface MemoSection {
  title: string;
  /** 分组：必办 / 建议办 / 选办 / 其他 */
  tier?: 'required' | 'recommended' | 'optional' | 'info';
  lines: MemoLine[];
}

export interface MemoLine {
  label: string;
  detail?: string;
  /** 办理 / 准备时间参考 */
  timing?: string;
  /** 官方来源链接 */
  officialLinks?: { label: string; url: string }[];
  /** 提示或风险说明 */
  note?: string;
  /** 子条目 */
  items?: string[];
}
export interface MemoDoc {
  title: string;
  subtitle?: string;
  generatedAt: string;
  sections: MemoSection[];
  /** 附录：官方链接总表 */
  appendix?: { title: string; links: { label: string; url: string; source: string; updatedAt: string }[] };
  /** 风险提示 */
  risks?: { title: string; detail: string }[];
  /** 常见问题 */
  faq?: { q: string; a: string }[];
}

const TIER_LABEL: Record<string, string> = {
  required: '必办',
  recommended: '建议办',
  optional: '选办',
  info: '参考',
};

/** 生成 Markdown 文本。 */
export function toMarkdown(doc: MemoDoc): string {
  const out: string[] = [];
  out.push(`# ${doc.title}`);
  if (doc.subtitle) out.push(`> ${doc.subtitle}`);
  out.push('');
  out.push(`生成时间：${doc.generatedAt}`);
  out.push('');
  out.push('---');
  out.push('');

  for (const section of doc.sections) {
    const tier = section.tier ? `【${TIER_LABEL[section.tier]}】` : '';
    out.push(`## ${tier}${section.title}`);
    out.push('');
    for (const line of section.lines) {
      out.push(`### ${line.label}`);
      if (line.detail) {
        out.push(line.detail);
      }
      if (line.items && line.items.length > 0) {
        out.push('');
        for (const item of line.items) out.push(`- ${item}`);
      }
      if (line.note) {
        out.push('');
        out.push(`> ⚠️ ${line.note}`);
      }
      if (line.officialLinks && line.officialLinks.length > 0) {
        out.push('');
        for (const link of line.officialLinks) {
          out.push(`- [${link.label}](${link.url}) — ${link.url}`);
        }
      }      out.push('');
    }
  }

  if (doc.risks && doc.risks.length > 0) {
    out.push('## 风险提示与辟谣');
    out.push('');
    for (const risk of doc.risks) {
      out.push(`### ${risk.title}`);
      out.push(risk.detail);
      out.push('');
    }
  }

  if (doc.faq && doc.faq.length > 0) {
    out.push('## 常见问题');
    out.push('');
    for (const item of doc.faq) {
      out.push(`**Q: ${item.q}**`);
      out.push('');
      out.push(item.a);
      out.push('');
    }
  }

  if (doc.appendix && doc.appendix.links.length > 0) {
    out.push(`## ${doc.appendix.title}`);
    out.push('');
    out.push('| 名称 | 链接 | 来源 | 更新时间 |');
    out.push('| --- | --- | --- | --- |');
    for (const link of doc.appendix.links) {
      out.push(
        `| ${link.label} | ${link.url} | ${link.source} | ${link.updatedAt} |`,
      );
    }
    out.push('');
  }

  out.push('---');
  out.push('');
  out.push('> 本备忘录由像素港 PixelHarbour 自动整理，仅作导航与准备参考。');
  out.push('> 所有办理要求、费用与时间以香港入境事务处及相关机构最新公告为准。');

  return out.join('\n');
}

/** 复制到剪贴板（带降级方案）。 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 继续尝试降级方案 */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/**
 * 打印 / 导出 PDF。
 * 打印时仅输出备忘录区域（通过 print CSS 的 body.memo-print 控制）。
 */
export function printMemo(): void {
  document.body.classList.add('memo-print');
  const cleanup = () => {
    document.body.classList.remove('memo-print');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  // 等待一帧，确保 class 已生效
  requestAnimationFrame(() => {
    window.print();
    setTimeout(cleanup, 1000);
  });
}
