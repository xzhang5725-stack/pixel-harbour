/**
 * 我的方案摘要卡 + 预算计算器。
 *
 * 报告 3.2 / 3.3：中年用户只要 3 个数字（费用区间 / 周期 / 必须项数）
 * 和 1 个「今天做什么」按钮；学生要输入预算后联动院校、费用与情景。
 */
import { useMemo, useState } from 'react';
import { useLang, tri, type Triple } from '../lib/i18n';
import type { Branch } from '../machine/flowMachine';
import type { MustDoItem } from '../lib/checklist';
import { COST_ROWS, SCENARIOS } from '../data/newcomerKit';
import { UNIVERSITIES } from '../data/universities';

const BRANCH_LABEL: Record<Branch, Triple> = {
  study: tri('学习', '學習', 'Study'),
  work: tri('工作', '工作', 'Work'),
  travel: tri('旅游', '旅遊', 'Travel'),
};

/** 从费用文本里抽取数字上下界，做保守的区间估算（仅参考，非承诺）。 */
function parseRange(text: string): [number, number] {
  const nums = Array.from(text.matchAll(/[\d,]+(?:\.\d+)?/g)).map((m) => Number(m[0].replaceAll(',', '')));
  if (nums.length === 0) return [0, 0];
  const n = nums.filter((v) => Number.isFinite(v));
  return [Math.min(...n), Math.max(...n)];
}

export function PlanSummary({
  branches,
  musts,
  doneCount,
  onGoChecklist,
}: {
  branches: Branch[];
  musts: MustDoItem[];
  doneCount: number;
  onGoChecklist: () => void;
}) {
  const { tr, L, lang } = useLang();
  const [budgetInput, setBudgetInput] = useState('');
  const [budget, setBudget] = useState<number | null>(null);

  const scope = useMemo(() => COST_ROWS.filter((r) => branches.includes(r.branch)), [branches]);
  const range = useMemo(() => {
    let lo = 0; let hi = 0;
    for (const r of scope) {
      const [a, b] = parseRange(tr(r.cost));
      lo += a; hi += b;
    }
    return [lo, hi] as const;
  }, [scope, tr]);

  const days = useMemo(() => {
    const all = scope.map((r) => tr(r.timing));
    const nums = all.flatMap((t) => Array.from(t.matchAll(/(\d+)\s*(?:周|週|weeks?|天|days?)/gi)).map((m) => Number(m[1])));
    const max = nums.length ? Math.max(...nums) : 0;
    if (!max) return L('按官方周期');
    return /周|weeks?/i.test(all.join(' ')) ? L(`约 ${max} 周`) : L(`约 ${max} 天`);
  }, [scope, tr, L]);

  const pending = musts.filter((m) => m.id);
  const todayItem = pending[0];

  const affordable = useMemo(() => {
    if (budget === null) return null;
    return UNIVERSITIES.filter((u) => {
      const n = Number(String(u.highlights.join(' ')).match(/(\d{2,3}),?\d{3}/)?.[1]?.replace(',', '') ?? 0);
      return !n || budget >= n;
    }).slice(0, 3);
  }, [budget]);

  const applyBudget = () => {
    const n = Number(budgetInput.replace(/[^\d.]/g, ''));
    setBudget(Number.isFinite(n) && n > 0 ? n : null);
  };

  const scenarios = SCENARIOS.filter((s) => branches.includes(s.branch));

  return (
    <section className="plan-summary" id="plan-summary" aria-label={L('我的方案摘要')}>
      <header className="plan-summary__head">
        <h2>{L('我的方案摘要')}</h2>
        <span className="muted">{branches.map((b) => tr(BRANCH_LABEL[b])).join(' · ') || L('尚未选择目的')}</span>
      </header>
      <div className="plan-summary__stats">
        <div className="plan-summary__stat">
          <span className="plan-summary__num">
            {range[0] === 0 ? L('按需') : lang === 'en' ? `≈ ${range[0]}–${range[1]}` : `约 ${range[0]}–${range[1]}`}
          </span>
          <span className="plan-summary__label">{L('费用区间（参考）')}</span>
        </div>
        <div className="plan-summary__stat">
          <span className="plan-summary__num">{days}</span>
          <span className="plan-summary__label">{L('办理周期')}</span>
        </div>
        <div className="plan-summary__stat">
          <span className="plan-summary__num">{doneCount} / {musts.length}</span>
          <span className="plan-summary__label">{L('必须项完成')}</span>
        </div>
      </div>
      <div className="plan-summary__today">
        <strong>{L('今天做什么')}</strong>
        <span>{todayItem ? L(todayItem.title) : L('先选一个目的岛')}</span>
        <button type="button" className="btn btn--sm btn--primary" onClick={onGoChecklist} data-sfx="confirm">
          {L('去打勾')} →
        </button>
      </div>
      <details className="plan-summary__budget no-print">
        <summary>{L('预算计算器 · 输入预算看可承受方案')}</summary>
        <div className="plan-summary__budgetrow">
          <input
            className="field"
            type="number"
            min={0}
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
            placeholder={L('例如 200000（人民币 / 港币按项目原币种）')}
            aria-label={L('总预算')}
          />
          <button type="button" className="btn btn--sm btn--primary" onClick={applyBudget}>{L('计算')}</button>
        </div>
        {budget !== null ? (
          <div className="plan-summary__result">
            <p>{L('按你输入的预算，以下院校与情景可能更适合（费用为区间参考，以院校官网为准）：')}</p>
            {affordable?.length ? (
              <ul>
                {affordable.map((u) => <li key={u.id}><strong>{u.shortName}</strong> · {u.highlights.slice(0, 2).join('；')}</li>)}
              </ul>
            ) : <p className="muted">{L('当前预算下暂无匹配院校，可查看费用总表了解区间。')}</p>}
            {scenarios.map((s) => (
              <p key={s.id}><strong>{tr(s.title)}</strong> — {L('适合')}：{tr(s.fit)}；{L('取舍')}：{tr(s.tradeoff)}</p>
            ))}
          </div>
        ) : null}
      </details>
      <p className="plan-summary__disclaimer">
        {L('以上为区间参考，不构成费用承诺；办理要求、费用与时间以香港入境事务处及相关机构最新公告为准。')}
      </p>
    </section>
  );
}
