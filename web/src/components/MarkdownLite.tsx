/**
 * 轻量 Markdown 渲染（只覆盖模型回答常见语法）。
 *
 * 为什么不用 dangerouslySetInnerHTML：
 *   模型输出属于外部内容，直接注入 HTML 有 XSS 风险。
 *   这里逐行解析成 React 元素，任何 HTML 片段都会被当作纯文本显示。
 *
 * 支持：# / ## 标题、- 与 1. 列表、**粗体**、`代码`、> 引用、空行分段。
 */
import type { ReactNode } from 'react';

/** 行内解析：**bold**、`code`、普通文本。 */
function inline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const token = m[0];
    const key = `${keyBase}-i${i++}`;
    if (token.startsWith('**')) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else {
      nodes.push(
        <code key={key} className="md-code">
          {token.slice(1, -1)}
        </code>,
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** 表格行：以 | 分隔且至少两列。 */
const isRow = (t: string): boolean => t.startsWith('|') && t.indexOf('|', 1) > 0;

/** 表格分隔线：|---|---| 之类。 */
const isDivider = (t: string): boolean => /^\|?[\s:|-]+\|?$/.test(t) && t.includes('-');

const cells = (t: string): string[] =>
  t
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

export function MarkdownLite({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushList = (key: string) => {
    if (!list) return;
    const items = list.items.map((item, i) => <li key={`${key}-li${i}`}>{inline(item, `${key}-${i}`)}</li>);
    blocks.push(
      list.ordered ? (
        <ol key={key} className="md-list">
          {items}
        </ol>
      ) : (
        <ul key={key} className="md-list">
          {items}
        </ul>
      ),
    );
    list = null;
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx]!;
    const key = `l${idx}`;

    // 表格：当前行是 |a|b| 且下一行是分隔线
    if (isRow(raw.trim()) && idx + 1 < lines.length && isDivider(lines[idx + 1]!.trim())) {
      flushList(key);
      const header = cells(raw.trim());
      const body: string[][] = [];
      let j = idx + 2;
      while (j < lines.length && isRow(lines[j]!.trim())) {
        body.push(cells(lines[j]!.trim()));
        j += 1;
      }
      blocks.push(
        <div key={key} className="md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                {header.map((h, i) => (
                  <th key={`${key}-h${i}`}>{inline(h, `${key}-h${i}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, r) => (
                <tr key={`${key}-r${r}`}>
                  {header.map((_, c) => (
                    <td key={`${key}-r${r}c${c}`}>{inline(row[c] ?? '', `${key}-${r}-${c}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      idx = j - 1;
      continue;
    }
    const line = raw.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flushList(key);
      continue;
    }

    // 列表项（- * • 或 1.）
    const bullet = /^[-*•]\s+(.*)$/.exec(trimmed);
    const ordered = /^(\d+)[.)]\s+(.*)$/.exec(trimmed);
    if (bullet || ordered) {
      const isOrdered = Boolean(ordered);
      const content = bullet ? bullet[1]! : ordered![2]!;
      if (!list || list.ordered !== isOrdered) {
        flushList(key);
        list = { ordered: isOrdered, items: [] };
      }
      list.items.push(content);
      continue;
    }

    flushList(key);

    // 标题
    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (heading) {
      const level = heading[1]!.length;
      const content = inline(heading[2]!, key);
      if (level <= 2) blocks.push(<h4 key={key} className="md-h">{content}</h4>);
      else blocks.push(<h5 key={key} className="md-h md-h--sub">{content}</h5>);
      continue;
    }

    // 引用
    if (trimmed.startsWith('>')) {
      blocks.push(
        <blockquote key={key} className="md-quote">
          {inline(trimmed.replace(/^>\s?/, ''), key)}
        </blockquote>,
      );
      continue;
    }

    // 分隔线
    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      blocks.push(<hr key={key} className="md-hr" />);
      return;
    }

    blocks.push(
      <p key={key} className="md-p">
        {inline(trimmed, key)}
      </p>,
    );
  }

  flushList('tail');
  return <div className="md">{blocks}</div>;
}
