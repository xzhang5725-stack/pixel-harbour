/** 奖励弹窗：3 秒自动关闭（由 useRewardQueue 控制），点叉立即关闭。 */
import { useLang } from '../lib/i18n';
import type { RewardItem } from '../lib/reward';

export function RewardToast({ item, onClose }: { item: RewardItem | null; onClose: () => void }) {
  const { t } = useLang();
  if (!item) return null;
  return (
    <div className={`reward-toast reward-toast--${item.tier}`} role="status" aria-live="polite">
      <span className="reward-toast__badge" aria-hidden="true">★</span>
      <div className="reward-toast__text">
        <strong>
          {item.tier === 'achievement' ? t('reward.title') : t('game.daily')} · {item.title}
        </strong>
        <span>{item.hint} · +{item.xp} {t('reward.xp')}</span>
      </div>
      <button
        type="button"
        className="reward-toast__x"
        onClick={onClose}
        aria-label={t('common.close')}
        data-sfx="close"
      >
        ×
      </button>
      <span className="reward-toast__timer" aria-hidden="true" />
    </div>
  );
}
