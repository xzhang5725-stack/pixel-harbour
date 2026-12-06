/**
 * 经验值条与成就面板。
 *
 * 只展示本机进度；数值来自 lib/quest，无任何线上同步。
 */
import { useState } from 'react';
import { ACHIEVEMENTS, levelOf, type Quest } from '../lib/quest';
import { playSfx } from '../lib/sfx';
import { useLang } from '../lib/i18n';

function PixelStar({ filled }: { filled: boolean }) {
  return (
    <svg width="10" height="10" viewBox="0 0 5 5" shapeRendering="crispEdges" aria-hidden="true">
      <path
        d="M2 0h1v1h1v1h1v1H4v2h1v1H1V5h1V3H1V2h1V1h1z"
 fill={filled ? '#ffd166' : '#4a3a63'}
        stroke="#0f0a1a"
        strokeWidth="0.4"
      />
    </svg>
  );
}

export function XpBar({ quest }: { quest: Quest }) {
  const lv = levelOf(quest.xp);
  const { lang, tx, L } = useLang();
  return (
    <div className="xp" title={lang === 'en' ? `${lv.toNext} XP to next level` : tx(`距下一级还差 ${lv.toNext} XP`)}>
      <span className="xp__level">Lv.{lv.level}</span>
      <div className="xp__bar" role="progressbar" aria-valuenow={Math.round(lv.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <i className="xp__fill" style={{ width: `${lv.progress * 100}%` }} />
      </div>
      <span className="xp__num">{quest.xp} XP</span>
      <span className="xp__next">{lv.toNext > 0 ? `→ ${lang === 'en' ? nextEn(lv.next) : tx(lv.next ?? '')}` : (lang === 'en' ? 'MAX' : L('满级'))}</span>
    </div>
  );
}

export function XpLabelNext(next?: string): string { return next ?? ''; }

function nextEn(next?: string): string {
  const map: Record<string, string> = {
    '问路新手': 'ASKER', '材料猎手': 'COLLECTOR', '通关熟手': 'RUNNER',
    '港岛老手': 'VETERAN', '落脚大师': 'MASTER', '初到码头': 'NEWCOMER',
  };
  return map[next ?? ''] ?? 'Next level';
}

export function AchievementPanel({ quest }: { quest: Quest }) {
  const [open, setOpen] = useState(false);
  const { tx, L } = useLang();
  const got = new Set(quest.unlocked);

  return (
    <div className="ach">
      <button
 type="button"
        className="ach__toggle"
        aria-expanded={open}
 onClick={() => {
   playSfx('click');
   setOpen((v) => !v);
        }}
      >
        🏅 {L('成就')} <span className="ach__count">{got.size}/{ACHIEVEMENTS.length}</span>
      </button>

      {open ? (
        <ul className="ach__list">
   {ACHIEVEMENTS.map((a) => {
     const has = got.has(a.id);
     return (
       <li key={a.id} className={`ach__item ${has ? 'is-got' : ''}`}>
         <span className="ach__icon">
           <svg width="14" height="14" viewBox="0 0 5 5" shapeRendering="crispEdges" aria-hidden="true">
      {a.icon.flatMap((row, y) =>
        row.split('').map((ch, x) =>
          ch === '#' ? (
     <rect
       key={`${x}-${y}`}
       x={x}
       y={y}
       width={1}
       height={1}
       fill={has ? '#ffd166' : '#6b5b7d'}
     />
   ) : null,
 ),
      )}
           </svg>
  </span>
         <span className="ach__text">
           <strong>{tx(a.title)}</strong>
    <span className="ach__hint">{tx(a.hint)}</span>
         </span>
  <span className="ach__xp">{has ? '✓' : `+${a.xp}`}</span>
       </li>
     );
   })}
        </ul>
      ) : null}
    </div>
  );
}

/** 成就解锁的浮层提示。 */
export function AchievementToast({ def, onClose }: { def: { title: string; hint: string; xp: number } | null; onClose: () => void }) {
  if (!def) return null;
  return (
    <div className="ach-toast" role="status">
      <PixelStar filled />
      <div>
        <strong>成就解锁 · {def.title}</strong>
        <span>{def.hint} · +{def.xp} XP</span>
      </div>
      <button type="button" className="ach-toast__x" onClick={onClose} aria-label="关闭">
        ×
      </button>
    </div>
  );
}
