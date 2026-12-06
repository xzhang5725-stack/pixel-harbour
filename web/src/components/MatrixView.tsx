/**
 * 需求—条件矩阵。
 *
 * 交互改成「一次只看一条分支」：
 *   原来的做法是把三个分支的全部行铺成一张长表（实测 5691px 高），
 *   现在用分支标签切换，单屏内看完，避免用户被表格淹没。
 *   未选择的分支不渲染，与「先矩阵后个人情况」的设计保持一致。
 */
import { useLang } from '../lib/i18n';
import { useState } from 'react';
import { REQUIREMENT_MATRIX, MATRIX_BRANCH_LABEL } from '../machine/questions';
import type { Branch } from '../machine/flowMachine';
import { playSfx } from '../lib/sfx';

const BRANCH_COLOR: Record<Branch, string> = {
  study: '#4aa8e8',
  work: '#46d98a',
  travel: '#ffd166',
};

export function MatrixView({
  selectedBranches,
  onAcknowledge,
}: {
  selectedBranches: Branch[];
  onAcknowledge: () => void;
}) {
  const { L } = useLang();
  const [tab, setTab] = useState<Branch | null>(selectedBranches[0] ?? null);
  const current = tab && selectedBranches.includes(tab) ? tab : selectedBranches[0] ?? null;

  const rows = REQUIREMENT_MATRIX.filter((r) => r.branch === current);

  return (
    <div className="panel">
      <h2 className="panel__title">{L('这一步：看看每条路要什么条件')}</h2>
      <p className="panel__sub">
        {L('简单说：你想做的事，分别需要哪些条件、要准备哪些材料。一次只看一条，看完再填你的情况。')}
      </p>

      <div className="mtabs" role="tablist" aria-label={L('分支')}>
 {selectedBranches.map((b) => (
   <button
     key={b}
     type="button"
     role="tab"
     aria-selected={current === b}
     className={`mtab ${current === b ? 'is-active' : ''}`}
            style={{ ['--accent' as string]: BRANCH_COLOR[b] }}
     onClick={() => {
       playSfx('click');
       setTab(b);
            }}
          >
     {L(MATRIX_BRANCH_LABEL[b])}
     <span className="mtab__num">
{REQUIREMENT_MATRIX.filter((r) => r.branch === b).length}
     </span>
          </button>
        ))}
        {selectedBranches.length === 0 ? (
   <span className="muted">{L('尚未选择目的，先回岛屿地图选一条路。')}</span>
        ) : null}
      </div>

      {current ? (
        <div className="mcards">
   {rows.map((row, i) => (
     <article className="mcard" key={i} style={{ ['--accent' as string]: BRANCH_COLOR[current] }}>
       <header className="mcard__head">
         <span className="mcard__need">{row.need}</span>
  <span className="mcard__idx">{String(i + 1).padStart(2, '0')}</span>
       </header>
<dl className="mcard__rows">
         <div>
    <dt>{L('所需条件')}</dt>
    <dd>{row.condition}</dd>
  </div>
         <div>
    <dt>{L('证明材料')}</dt>
           <dd>{row.evidence}</dd>
         </div>
       </dl>
       <footer className="mcard__foot">
  <span className="mcard__src">{L('依据')}：{L(row.source.label)}</span>
  <a
    href={row.source.url}
    target="_blank"
    rel="noopener noreferrer nofollow"
    className="btn btn--sm btn--ghost"
  >
    官方页 ↗
         </a>
       </footer>
     </article>
          ))}
        </div>
      ) : null}

      <div className="notice notice--info" style={{ marginTop: 12 }}>
        {L('条件与材料依据香港入境事务处及相关机构公开说明整理，仅作导航； 官方文件会调整，最终以递交时的官方清单为准。')}
      </div>

      <div className="row" style={{ marginTop: 12 }}>
 <span className="muted">
   {L('已选')} {selectedBranches.length} {L('个目的')}：
          {selectedBranches.map((b) => L(MATRIX_BRANCH_LABEL[b])).join('、') || L('无')}
        </span>
        <div className="spacer" />
 <button
          type="button"
          className="btn btn--primary"
          onClick={onAcknowledge}
          disabled={selectedBranches.length === 0}
        >
          {L('开始填情况')} →
 </button>
      </div>
    </div>
  );
}
