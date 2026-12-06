/** 目的变更历史：每条可点击进入，查看当时的完整结果快照。 */
import { useState } from 'react';
import { useLang, tri, type Triple } from '../lib/i18n';
import { buildMemo } from '../lib/memoBuilder';
import type { Branch } from '../machine/flowMachine';
import type { DraftSnapshot } from '../lib/storage';

type Snapshot = NonNullable<DraftSnapshot['branchHistory']>[number];

const BRANCH_LABEL: Record<Branch, Triple> = {
  study: tri('来港学习', '來港學習', 'Study'),
  work: tri('来港工作', '來港工作', 'Work'),
  travel: tri('来港旅游', '來港旅遊', 'Travel'),
};

export function GoalHistory({
  history,
  currentBranches,
  onJumpToIsland,
}: {
  history: Snapshot[];
  currentBranches: Branch[];
  onJumpToIsland?: () => void;
}) {
  const { t, tr, tx } = useLang();
  const [selected, setSelected] = useState<number | null>(null);

  if (history.length === 0) {
    return (
      <div className="history-empty" role="status">
        <strong>{t('history.title')}</strong>
        <p>{t('history.empty')}</p>
      </div>
    );
  }

  const labels = (branches: string[]) =>
    branches.length
      ? branches.map((b) => tr(BRANCH_LABEL[b as Branch] ?? tri(b, b, b))).join('、')
      : '—';

  if (selected !== null) {
    const snap = history[selected];
    if (!snap) return null;
    const memo = buildMemo(
      snap.answers as Record<string, string | string[] | number | undefined>,
      snap.branches as Branch[],
      (snap.answers.common_name as string) ?? '',
    );
    const mustCount = memo.sections
      .filter((sec) => sec.tier === 'required')
      .reduce((n, sec) => n + sec.lines.length, 0);
    const removed = snap.answers
      ? Object.keys(snap.answers).filter((k) => k.startsWith('st_') || k.startsWith('wk_') || k.startsWith('tr_'))
      : [];

    return (
      <div className="history-detail" role="region" aria-label={t('history.result')}>
        <div className="history-detail__head">
          <strong>{t('history.result')} · {new Date(snap.at).toLocaleString()}</strong>
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelected(null)} data-sfx="close">
            {t('common.back')}
          </button>
        </div>
        <dl className="history-detail__dl">
          <dt>{t('history.time')}</dt><dd>{new Date(snap.at).toLocaleString()}</dd>
          <dt>{t('history.before')}</dt><dd>{labels(snap.branches)}</dd>
          <dt>{t('history.after')}</dt><dd>{labels(currentBranches as string[])}</dd>
          <dt>{t('history.result')}</dt>
          <dd>{t('history.required', { n: mustCount })} · {t('history.sections', { n: memo.sections.length })}</dd>
          <dt>{t('reward.title')}</dt>
          <dd>{removed.length ? `${removed.length} ${t('bag.required')}` : '—'}</dd>
        </dl>
        <ul className="history-detail__sections">
          {memo.sections.map((sec, i) => (
            <li key={`${sec.title}-${i}`}>
              <details className="history-sec">
                <summary>
                  <strong>{tx(sec.title)}</strong>
                  <span className="history-sec__count">{sec.lines.length} 项</span>
                </summary>
                <ul className="history-sec__lines">
                  {sec.lines.map((line, j) => (
                    <li key={j}>
                      <strong>{tx(line.label)}</strong>
                      {line.detail ? <span className="history-sec__detail">{tx(line.detail)}</span> : null}
                      {line.items && line.items.length ? (
                        <ul>{line.items.map((it, k) => <li key={k}>{tx(it)}</li>)}</ul>
                      ) : null}
                      {line.timing ? <span className="history-sec__timing">🕘 {tx(line.timing)}</span> : null}
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
        {onJumpToIsland ? (
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => { onJumpToIsland(); setSelected(null); }} data-sfx="confirm">
            {t('q.changeGoal')} →
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="history-list">
      {history.map((h, i) => (
        <button
          key={`${h.at}-${i}`}
          type="button"
          className="history-item"
          onClick={() => setSelected(i)}
          data-sfx="open"
          aria-label={`${t('history.detail')} ${new Date(h.at).toLocaleString()}`}
        >
          <span className="history-item__time">{new Date(h.at).toLocaleString()}</span>
          <span className="history-item__goal">{labels(h.branches)}</span>
          <span className="history-item__cta">{t('history.detail')} →</span>
        </button>
      ))}
    </div>
  );
}
