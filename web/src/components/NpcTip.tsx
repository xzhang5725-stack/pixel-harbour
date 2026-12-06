/** 可关闭的 NPC 提示：红色感叹号 + 重点高亮，不遮挡操作。 */
import { useState } from 'react';
import { useLang } from '../lib/i18n';

export function NpcTip({ lines, storageKey }: { lines: string[]; storageKey: string }) {
  const { t, tx } = useLang();
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(`pixelharbour:tip:${storageKey}`) === '1'; } catch { return false; }
  });
  if (hidden) return null;
  return (
    <aside className="npc-tip" role="note">
      <span className="npc-tip__bang" aria-hidden="true">!</span>
      <div className="npc-tip__body">
        <strong>{t('alert.important')} · {t('npc.default')}</strong>
        {lines.map((line, i) => <p key={i}>{tx(line)}</p>)}
      </div>
      <button
        type="button"
        className="btn btn--sm btn--ghost"
        onClick={() => {
          try { localStorage.setItem(`pixelharbour:tip:${storageKey}`, '1'); } catch { /* 忽略 */ }
          setHidden(true);
        }}
        aria-label={t('npc.dismiss')}
        data-sfx="close"
      >
        {t('npc.dismiss')} ✕
      </button>
    </aside>
  );
}
