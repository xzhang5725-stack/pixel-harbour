/**
 * 皮肤与换装面板：合成通关后解锁背景与刘看山换装，全部仅存本机。
 * 未解锁时显示灰色锁定状态，不提供付费入口。
 */
import { useLang } from '../lib/i18n';
import { SKINS, OUTFITS, deriveUnlocks, type Quest } from '../lib/quest';
import { playSfx } from '../lib/sfx';

export function SkinPanel({
  quest,
  onSelectSkin,
  onSelectOutfit,
}: {
  quest: Quest;
  onSelectSkin: (id: string) => void;
  onSelectOutfit: (id: string) => void;
}) {
  const { L } = useLang();
  const derived = deriveUnlocks(quest);
  const unlockedSkins = new Set(derived.skins);
  const unlockedOutfits = new Set(derived.outfits);

  return (
    <details className="skin-panel">
      <summary>🎨 {L('皮肤与换装')} · {L('合成通关可解锁背景与刘看山造型')}</summary>
      <div className="skin-panel__body">
        <p className="muted">
          {L('点选已解锁的背景与造型即可切换；未解锁的项在合成通关后会逐一出现。所有装扮只在本机保存，不影响任何官方资格。')}
        </p>
        <h4>{L('背景皮肤')}</h4>
        <div className="skin-panel__grid">
          {SKINS.map((s) => {
            const ok = unlockedSkins.has(s.id);
            const active = quest.activeSkin === s.id;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!ok}
                className={`skin-panel__item ${active ? 'is-active' : ''} ${ok ? '' : 'is-locked'}`}
                title={L('点选切换背景')}
                onClick={() => { playSfx('click'); onSelectSkin(s.id); }}
              >
                <span
                  className="skin-panel__swatch"
                  style={{ background: `${s.pattern ? `${s.pattern},` : ''}${s.bg}`, borderColor: s.accent }}
                >
                  <span className="skin-panel__swatch-decor">{s.decor}</span>
                </span>
                <span>{L(s.name)}</span>
                {active ? <span className="skin-panel__on">✓</span> : null}
                {!ok ? <span className="skin-panel__lock">🔒</span> : null}
              </button>
            );
          })}
        </div>
        <h4>{L('刘看山换装')}</h4>
        <div className="skin-panel__grid">
          {OUTFITS.map((o) => {
            const ok = unlockedOutfits.has(o.id);
            const active = quest.activeOutfit === o.id;
            return (
              <button
                key={o.id}
                type="button"
                disabled={!ok}
                className={`skin-panel__item ${active ? 'is-active' : ''} ${ok ? '' : 'is-locked'}`}
                title={L('点选切换造型')}
                onClick={() => { playSfx('click'); onSelectOutfit(o.id); }}
              >
                <span className="skin-panel__swatch skin-panel__swatch--icon">{o.icon || '🐱'}</span>
                <span>{L(o.name)}</span>
                {active ? <span className="skin-panel__on">✓</span> : null}
                {!ok ? <span className="skin-panel__lock">🔒</span> : null}
              </button>
            );
          })}
        </div>
      </div>
    </details>
  );
}
