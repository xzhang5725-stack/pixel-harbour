/**
 * 行走式进度条 —— 吉祥物在下方陆地上从起点走到终点。
 *
 * 本版本改进：
 *   1. 每个节点都是可点击按钮，点击后展示节点名称、完成状态、完成时间、奖励与说明；
 *   2. 已完成 / 当前 / 未开始三态明确区分，未完成节点不会被误导为已完成；
 *   3. 文案全量走 i18n，历史记录来自本地持久化数据。
 */
import { useMemo, useState } from 'react';
import { Mascot, type MascotPose } from './Mascot';
import { useLang } from '../lib/i18n';
import type { WalkNodeRecord } from '../lib/walk';

export interface WalkProgressProps {
  answered: number;
  total: number;
  currentIndex: number;
  labels?: string[];
  compact?: boolean;
  /** 节点 id，与 labels 一一对应，用于查历史记录 */
  nodeIds?: string[];
  /** 已完成题目的 questionId 集合——完成态必须以 id 判定，不能用数组位置 */
  answeredIds?: string[];
  records?: Record<string, WalkNodeRecord>;
  /** 点击已完成节点时跳转到对应问题 */
  onJump?: (nodeId: string) => void;
}

export function WalkProgress({
  answered,
  total,
  currentIndex,
  labels,
  compact = false,
  nodeIds,
  answeredIds,
  records = {},
  onJump,
}: WalkProgressProps) {
  const { t, tx } = useLang();
  const [selected, setSelected] = useState<number | null>(null);
  const percent = total > 0 ? Math.round((answered / total) * 100) : 0;
  const done = percent >= 100;
  const pose: MascotPose = done ? 'salute' : percent > 0 ? 'walk' : 'idle';

  const answeredSet = useMemo(
    () => new Set(answeredIds ?? []),
    [answeredIds],
  );
  const nodes = Array.from({ length: total }, (_, i) => {
    const id = nodeIds?.[i] ?? `q-${i + 1}`;
    // 以 questionId 判定完成态；分支变化后题序重排也不会错配。
    // 未提供 answeredIds 时（如纯展示）才退回按数量顺序点亮。
    const reached = answeredIds ? answeredSet.has(id) : i < answered;
    return {
      index: i,
      left: total <= 1 ? 50 : (i / (total - 1)) * 100,
      label: labels?.[i] ?? t('q.count', { a: i + 1, b: total }),
      id,
      reached,
      current: i === currentIndex,
    };
  });

  const chosen = selected === null ? null : nodes[selected] ?? null;
  const chosenRecord = chosen ? records[chosen.id] : undefined;

  return (
    <div className={`walk-progress ${compact ? 'walk-progress--compact' : ''}`}>
      <div className="walk-progress__head">
        <span className="walk-progress__title">{t('walk.title')}</span>
        <span className="walk-progress__count">
          {answered} / {total} · {percent}%
        </span>
      </div>

      <div
        className="walk-progress__stage"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t('walk.title')}
      >
        <div className="walk-progress__sky" />
        {nodes.map((n) => {
          const status = n.reached ? t('walk.done') : n.current ? t('walk.current') : t('walk.todo');
          return (
            <button
              key={n.index}
              type="button"
              className={`walk-progress__flag ${n.reached ? 'is-reached' : ''} ${n.current ? 'is-current' : ''} ${selected === n.index ? 'is-selected' : ''}`}
              style={{ left: `${n.left}%` }}
              onClick={() => setSelected((s) => (s === n.index ? null : n.index))}
              aria-label={`${tx(n.label)} · ${status}`}
              title={`${tx(n.label)} · ${status}`}
              data-sfx={n.reached ? 'open' : 'cancel'}
            >
              <span className="walk-progress__flagpole" />
              <span className="walk-progress__flagcloth">{n.reached ? '✓' : ''}</span>
              {n.current ? <span className="walk-progress__current-marker" aria-hidden="true">!</span> : null}
            </button>
          );
        })}

        <div className="walk-progress__walker" style={{ left: `${Math.min(96, Math.max(2, percent))}%` }}>
          <Mascot pose={pose} scale={compact ? 1.6 : 2} label={t('walk.title')} />
          <span className="walk-progress__shadow" />
        </div>

        <div className="walk-progress__ground">
          <span className="walk-progress__grass walk-progress__grass--a" />
          <span className="walk-progress__grass walk-progress__grass--b" />
          <span className="walk-progress__grass walk-progress__grass--c" />
        </div>
      </div>

      <div className="walk-progress__legend">
        <span className="walk-progress__dot is-reached" /> {t('walk.done')}
        <span className="walk-progress__dot is-current" /> {t('walk.current')}
        <span className="walk-progress__dot" /> {t('walk.todo')}
      </div>

      {chosen ? (
        <div className="walk-progress__detail" role="region" aria-label={t('walk.detail')}>
          <div className="walk-progress__detail-head">
            <strong>{tx(chosen.label)}</strong>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={() => setSelected(null)}
              aria-label={t('common.close')}
              data-sfx="close"
            >
              ✕
            </button>
          </div>
          <dl className="walk-progress__dl">
            <dt>{t('walk.current')}</dt>
            <dd>{chosen.reached ? `✓ ${t('walk.done')}` : chosen.current ? `! ${t('walk.current')}` : t('walk.todo')}</dd>
            <dt>{t('walk.completedAt')}</dt>
            <dd>{chosenRecord ? new Date(chosenRecord.at).toLocaleString() : '—'}</dd>
            <dt>{t('walk.reward')}</dt>
            <dd>{chosenRecord?.xp ? `+${chosenRecord.xp} ${t('reward.xp')}` : '—'}</dd>
            <dt>{t('walk.detail')}</dt>
            <dd>{chosenRecord ? tx(chosenRecord.note) || '—' : t('walk.unknown')}</dd>
          </dl>
          {chosen.reached && onJump ? (
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => onJump(chosen.id)} data-sfx="confirm">
              {t('result.edit')} →
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
