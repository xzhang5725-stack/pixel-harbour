/** 游戏化小面板：每日签到、一次性小任务、彩蛋收集（不干扰主流程）。 */
import { useLang } from '../lib/i18n';
import { toHant } from '../lib/hant';
import { MINI_QUESTS, today, type GameplayState } from '../lib/gameplay';

export function GameplayPanel({
  state,
  onCheckIn,
  onOpenStudy,
}: {
  state: GameplayState;
  onCheckIn: () => void;
  onOpenStudy: () => void;
}) {
  const { t, lang } = useLang();
  const signed = state.lastCheckIn === today();
  return (
    <section className="gameplay-panel" aria-label={t('game.quest')}>
      <div className="gameplay-panel__head">
        <strong>🎮 {t('game.quest')}</strong>
        <span className="badge badge--community">{t('game.collect')} {state.eggs.length}/3</span>
      </div>
      <div className="gameplay-panel__row">
        <button
          type="button"
          className={`btn btn--sm ${signed ? 'btn--ghost' : 'btn--primary'}`}
          onClick={onCheckIn}
          disabled={signed}
          data-sfx={signed ? 'cancel' : 'checkin'}
        >
          {signed ? `✓ ${t('game.signed')}` : `📅 ${t('game.daily')} +5`}
        </button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={onOpenStudy} data-sfx="confirm">
          🎓 {t('nav.study')}
        </button>
      </div>
      <ul className="gameplay-panel__quests">
        {MINI_QUESTS.map((q) => {
          const done = state.quests.includes(q.id);
          return (
            <li key={q.id} className={done ? 'is-done' : ''}>
              <span>{done ? '✓' : '○'}</span>
              <span>{lang === 'en' ? q.en : lang === 'zh-Hant' ? toHant(q.zh) : q.zh}</span>
              <span>+{q.xp}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
