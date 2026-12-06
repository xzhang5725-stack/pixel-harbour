/**
 * 必办清单组件。
 *
 * 与背包并存但互不替代：背包是「收集玩法」，这里是「待办玩法」。
 * 严格按报告第八章：只列 must、方框打勾、整行划线降透明度、保留原位、
 * 顶部统计、5 秒撤销、空格键切换、A4 打印样式、全部完成弹启航徽章。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../lib/i18n';
import { playSfx } from '../lib/sfx';
import {
  mustOnly, type MustDoItem, type MustDoState, type MustDoType,
} from '../lib/checklist';
import { printChecklist } from '../lib/checklistPrint';

const TYPE_BADGE: Record<MustDoType, string> = {
  must: '必办', advice: '建议办', pitfall: '避坑', official: '官方入口',
};

export function MustDoChecklist({
  items,
  state,
  onToggle,
  onAllDone,
}: {
  items: MustDoItem[];
  state: MustDoState;
  onToggle: (id: string) => void;
  onAllDone?: () => void;
}) {
  const { L } = useLang();
  const musts = useMemo(() => mustOnly(items), [items]);
  const others = useMemo(() => items.filter((i) => i.type !== 'must'), [items]);
  const doneIds = useMemo(() => Object.keys(state.done), [state.done]);
  const doneCount = musts.filter((m) => doneIds.includes(m.id)).length;
  const complete = musts.length > 0 && doneCount === musts.length;
  const [undo, setUndo] = useState<{ id: string; name: string } | null>(null);
  const undoTimer = useRef<number | null>(null);
  const announcedRef = useRef(false);

  const showUndo = useCallback((id: string, name: string) => {
    if (undoTimer.current !== null) window.clearTimeout(undoTimer.current);
    setUndo({ id, name });
    undoTimer.current = window.setTimeout(() => setUndo(null), 5000);
  }, []);

  const toggle = useCallback((item: MustDoItem) => {
    playSfx(doneIds.includes(item.id) ? 'cancel' : 'confirm');
    if (!doneIds.includes(item.id)) showUndo(item.id, item.title);
    else if (undoTimer.current !== null) { window.clearTimeout(undoTimer.current); setUndo(null); }
    onToggle(item.id);
  }, [doneIds, onToggle, showUndo]);

  // 键盘空格切换：焦点在方框上时触发，避免与页面滚动冲突
  const onBoxKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, item: MustDoItem) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      toggle(item);
    }
  };

  useEffect(() => {
    if (complete && !announcedRef.current) {
      announcedRef.current = true;
      onAllDone?.();
    }
    if (!complete) announcedRef.current = false;
  }, [complete, onAllDone]);

  useEffect(() => () => { if (undoTimer.current !== null) window.clearTimeout(undoTimer.current); }, []);

  return (
    <section className="mustdo" id="mustdo" aria-label={L('必办清单')}>
      <header className="mustdo__head">
        <div>
          <h2 className="mustdo__title">{L('必办清单 · 做一件划一件')}</h2>
          <p className="mustdo__sub">
            {L('只列必须做的事。点方框打勾，整行划掉但保留在原位；完成日期自动记录在本机。')}
          </p>
        </div>
        <div className="mustdo__stat" aria-live="polite">
          <strong>{L('已完成')} {doneCount} / {musts.length}</strong>
          <div className="mustdo__bar" aria-hidden="true">
            <i style={{ width: musts.length ? `${(doneCount / musts.length) * 100}%` : '0%' }} />
          </div>
        </div>
      </header>

      <div className="mustdo__actions no-print">
        <button type="button" className="btn btn--sm btn--primary" onClick={() => printChecklist(musts, state)} data-sfx="confirm">
          🖨️ {L('打印 A4 打勾表')}
        </button>
        {complete ? <span className="mustdo__done">{L('全部完成 · 已获得启航徽章')}</span> : null}
      </div>

      {undo ? (
        <div className="mustdo__undo no-print" role="status">
          {L('已完成')}「{L(undo.name)}」
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => {
            toggle(musts.find((m) => m.id === undo.id)!);
            if (undoTimer.current !== null) window.clearTimeout(undoTimer.current);
            setUndo(null);
          }}>{L('撤销')}</button>
        </div>
      ) : null}

      <ul className="mustdo__list">
        {musts.map((item) => {
          const isDone = doneIds.includes(item.id);
          return (
            <li key={item.id} className={`mustdo__row ${isDone ? 'is-done' : ''}`}>
              <button
                type="button"
                className="mustdo__box"
                role="checkbox"
                aria-checked={isDone}
                aria-label={`${L('完成')}：${L(item.title)}`}
                onClick={() => toggle(item)}
                onKeyDown={(e) => onBoxKeyDown(e, item)}
                data-sfx="click"
              >
                {isDone ? '✓' : ''}
              </button>
              <div className="mustdo__main">
                <div className="mustdo__label">
                  <strong>{L(item.title)}</strong>
                  <span className="mustdo__badge">{L(TYPE_BADGE[item.type])}</span>
                  <span className={`badge badge--${item.source === 'official' ? 'official' : 'pending'}`}>
                    {L(item.source === 'official' ? '官方' : '本站整理')}
                  </span>
                </div>
                <div className="mustdo__meta">
                  {item.deadline ? <span>⏱ {L(item.deadline)}</span> : null}
                  {item.duration ? <span>{L(item.duration)}</span> : null}
                  {item.note ? <span className="mustdo__note">{L(item.note)}</span> : null}
                </div>
                {item.officialUrl ? (
                  <a className="mustdo__link" href={item.officialUrl} target="_blank" rel="noopener noreferrer nofollow">
                    {L('官方办理入口')} ↗
                  </a>
                ) : null}
                {isDone && state.done[item.id] ? (
                  <span className="mustdo__doneat">{L('完成于')} {state.done[item.id]}</span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {others.length ? (
        <details className="mustdo__others no-print">
          <summary>{L('建议办 / 避坑 / 官方入口')}（{others.length}）</summary>
          <ul>
            {others.map((item) => (
              <li key={item.id}>
                <span className={`mustdo__badge mustdo__badge--${item.type}`}>{L(TYPE_BADGE[item.type])}</span>
                <strong>{L(item.title)}</strong>
                {item.note ? <span className="mustdo__note"> · {L(item.note)}</span> : null}
                {item.officialUrl ? (
                  <a href={item.officialUrl} target="_blank" rel="noopener noreferrer nofollow"> ↗</a>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
