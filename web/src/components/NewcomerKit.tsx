/**
 * 新手工具箱：把体验反馈报告建议的四项内容集中到一个可折叠面板。
 *   1. 香港 101 新手卡 —— 零基础扫盲
 *   2. 术语悬浮词典 —— IANG / 高才通 / 八达通等点击即解释
 *   3. 费用与时间总表 —— 可导出 CSV
 *   4. 情景对比器 —— 天数 / 预算 / 目的快速匹配
 * 所有条目带来源可信度标识（官方 / 本站整理）。
 */
import { useMemo, useState } from 'react';
import { useLang, tri, type Triple } from '../lib/i18n';
import { downloadText } from '../lib/storage';
import type { Branch } from '../machine/flowMachine';
import {
  HK101, GLOSSARY, COST_ROWS, SCENARIOS, SOURCE_TAGS,
  type SourceLevel,
} from '../data/newcomerKit';

type Tab = 'hk101' | 'glossary' | 'cost' | 'scenario';

const TAB_LABEL: Record<Tab, Triple> = {
  hk101: tri('香港 101', '香港 101', 'HK 101'),
  glossary: tri('术语词典', '術語詞典', 'Glossary'),
  cost: tri('费用总表', '費用總表', 'Costs'),
  scenario: tri('情景对比', '情景對比', 'Compare'),
};

function SourceBadge({ level, url }: { level: SourceLevel; url?: string }) {
  const { tr } = useLang();
  const tag = SOURCE_TAGS[level];
  const cls = level === 'official' ? 'badge badge--official' : 'badge badge--pending';
  return (
    <a
      className={cls}
      href={url ?? 'https://www.immd.gov.hk/'}
      target="_blank"
      rel="noopener noreferrer nofollow"
      title={level === 'official' ? '官方公开说明' : '本站据公开资料整理'}
    >
      {tr(tag.label)} ↗
    </a>
  );
}

export function NewcomerKit({ branches = [] }: { branches?: Branch[] }) {
  const { t, tr, L, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('hk101');
  const [query, setQuery] = useState('');
  const [activeTerm, setActiveTerm] = useState<string | null>(null);
  const [scBranch, setScBranch] = useState<Branch | 'all'>(
    branches[0] ?? 'all',
  );

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY;
    return GLOSSARY.filter((g) =>
      `${g.term} ${g.en} ${g.short['zh-Hans']}`.toLowerCase().includes(q),
    );
  }, [query]);

  const costRows = useMemo(() => {
    if (scBranch === 'all') return COST_ROWS;
    return COST_ROWS.filter((r) => r.branch === scBranch);
  }, [scBranch]);

  const exportCsv = () => {
    const header = ['类别', '项目', '费用区间', '周期', '来源'];
    const scopeName = scBranch === 'all'
      ? L('全部')
      : L(tri('学习', '學習', 'Study')['zh-Hans']);
    const branchLabel: Record<Branch, string> = {
      study: L('来港学习'),
      work: L('来港工作'),
      travel: L('来港旅游'),
    };
    const rows = costRows.map((r) => [
      branchLabel[r.branch],
      tr(r.item),
      tr(r.cost),
      tr(r.timing),
      tr(SOURCE_TAGS[r.source.level].label),
    ]);
    const esc = (s: string) => `"${s.replaceAll('"', '""')}"`;
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
    downloadText(
      `pixelharbour-costs-${scopeName}-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv',
    );
  };

  return (
    <section className={`panel newcomer-kit ${open ? 'is-open' : ''}`} id="newcomer-kit">
      <button
        type="button"
        className="newcomer-kit__toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        data-sfx="click"
      >
        <span className="newcomer-kit__title">
          🧰 {L('新手工具箱')}
          <span className="newcomer-kit__sub">
            {L('香港 101 · 术语词典 · 费用总表 · 情景对比')}
          </span>
        </span>
        <span className="newcomer-kit__fold">{open ? '▾' : '▸'}</span>
      </button>

      {open ? (
        <div className="newcomer-kit__body">
          <div className="newcomer-kit__tabs" role="tablist">
            {(Object.keys(TAB_LABEL) as Tab[]).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                className={`btn btn--sm ${tab === k ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => setTab(k)}
                data-sfx="click"
              >
                {tr(TAB_LABEL[k])}
              </button>
            ))}
          </div>

          {/* 香港 101 */}
          {tab === 'hk101' ? (
            <div className="nk-grid">
              {HK101.map((card) => (
                <article key={card.id} className="nk-card">
                  <header>
                    <span className="nk-card__icon" aria-hidden="true">{card.icon}</span>
                    <strong>{tr(card.title)}</strong>
                    <SourceBadge level={card.source.level} url={card.source.url} />
                  </header>
                  <p>{tr(card.body)}</p>
                </article>
              ))}
            </div>
          ) : null}

          {/* 术语词典 */}
          {tab === 'glossary' ? (
            <div className="nk-glossary">
              <input
                className="field"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={L('搜索术语，例如 IANG / 高才通 / 八达通')}
                aria-label={L('搜索术语')}
              />
              <div className="nk-glossary__list">
                {filteredTerms.map((g) => (
                  <article key={g.id} className={`nk-term ${activeTerm === g.id ? 'is-open' : ''}`}>
                    <button
                      type="button"
                      className="nk-term__head"
                      aria-expanded={activeTerm === g.id}
                      onClick={() => setActiveTerm(activeTerm === g.id ? null : g.id)}
                    >
                      <strong>{g.term}</strong>
                      <span className="muted">{tr(g.short)}</span>
                      <span className="nk-term__fold">{activeTerm === g.id ? '▾' : '▸'}</span>
                    </button>
                    {activeTerm === g.id ? (
                      <div className="nk-term__detail">
                        <p>{tr(g.detail)}</p>
                        <SourceBadge level={g.source.level} url={g.source.url} />
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {/* 费用与时间总表 */}
          {tab === 'cost' ? (
            <div className="nk-cost">
              <div className="nk-cost__bar">
                <span>{L('按目的筛选')}：</span>
                {(['all', 'travel', 'study', 'work'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`btn btn--sm ${scBranch === b ? 'btn--primary' : 'btn--ghost'}`}
                    onClick={() => setScBranch(b)}
                  >
                    {b === 'all' ? L('全部') : L(branchLabel(b))}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn--sm btn--primary"
                  onClick={exportCsv}
                  data-sfx="confirm"
                >
                  ⬇ {L('导出 CSV')}
                </button>
              </div>
              <div className="matrix-wrap">
                <table className="matrix">
                  <thead>
                    <tr>
                      <th>{L('目的')}</th>
                      <th>{L('项目')}</th>
                      <th>{L('费用区间')}</th>
                      <th>{L('周期')}</th>
                      <th>{L('来源')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {costRows.map((r) => (
                      <tr key={r.id}>
                        <td>{L(branchLabel(r.branch))}</td>
                        <td>{tr(r.item)}</td>
                        <td>{tr(r.cost)}</td>
                        <td>{tr(r.timing)}</td>
                        <td><SourceBadge level={r.source.level} url={r.source.url} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                {L('费用与周期为区间参考，会随政策与市场波动；办理前请以官方最新公告为准。')}
              </p>
            </div>
          ) : null}

          {/* 情景对比器 */}
          {tab === 'scenario' ? (
            <div className="nk-scenarios">
              <p className="panel__sub">
                {L('先选目的，再看常见方案的适配点与取舍。这不是个性化承诺，仅是决策参考。')}
              </p>
              <div className="nk-cost__bar">
                {(['all', 'travel', 'study', 'work'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`btn btn--sm ${scBranch === b ? 'btn--primary' : 'btn--ghost'}`}
                    onClick={() => setScBranch(b)}
                  >
                    {b === 'all' ? L('全部') : L(branchLabel(b))}
                  </button>
                ))}
              </div>
              <div className="nk-grid">
                {SCENARIOS.filter((s) => scBranch === 'all' || s.branch === scBranch).map((s) => (
                  <article key={s.id} className="nk-card">
                    <header><strong>{tr(s.title)}</strong></header>
                    <p>
                      <span className="nk-scenarios__label">{L('适合')}：</span>{tr(s.fit)}
                    </p>
                    <p>
                      <span className="nk-scenarios__label">{L('取舍')}：</span>{tr(s.tradeoff)}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>
            {t('common.source')}：{L('香港入境事务处、运输署、教育局及政府一站通公开说明；本站整理项仅供量级参考。')}
            {lang === 'en' ? ' (Some notes remain in Chinese where no official English wording is available.)' : ''}
          </p>
        </div>
      ) : null}
    </section>
  );
}

/** 分支中文名（供筛选按钮与表格复用） */
function branchLabel(b: Branch): string {
  return b === 'study' ? '来港学习' : b === 'work' ? '来港工作' : '来港旅游';
}
