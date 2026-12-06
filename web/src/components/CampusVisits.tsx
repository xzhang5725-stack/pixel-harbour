/** 大学参观参考：按区域筛选，卡片式展示港铁、接驳、预约与官方入口。 */
import { useMemo, useState } from 'react';
import { CAMPUS_TIPS, CAMPUS_VISITS } from '../data/campusVisits';
import { useLang } from '../lib/i18n';

const AREAS = ['全部', '港岛', '九龙', '新界'] as const;

export function CampusVisits() {
  const { t, tr } = useLang();
  const [area, setArea] = useState<(typeof AREAS)[number]>('全部');
  const list = useMemo(
    () => CAMPUS_VISITS.filter((v) => area === '全部' || v.area === area),
    [area],
  );

  return (
    <section className="panel campus" id="campus">
      <h2 className="panel__title">🎓 {t('campus.title')}</h2>
      <p className="panel__sub">{t('campus.sub')}</p>
      <div className="campus__filters" role="group" aria-label={t('campus.title')}>
        {AREAS.map((a) => (
          <button key={a} type="button" className={`btn btn--sm ${area === a ? 'btn--primary' : 'btn--ghost'}`}
            aria-pressed={area === a} onClick={() => setArea(a)} data-sfx="click">
            {a === '全部' ? t('campus.all') : t(`area.${a}`)}
          </button>
        ))}
      </div>

      <div className="campus__grid">
        {list.map((v) => (
          <details key={v.id} className="campus-card">
            <summary>
              <span className="campus-card__name">{tr(v.name)}</span>
              <span className="campus-card__area">{t(`area.${v.area}`)}</span>
              <span className="campus-card__mtr">🚇 {tr(v.mtr)}</span>
            </summary>
            <dl className="campus-card__facts">
              <div><dt>{t('campus.connect')}</dt><dd>{tr(v.connection)}</dd></div>
              <div><dt>{t('campus.access')}</dt><dd>{tr(v.access)}</dd></div>
              <div><dt>{t('campus.booking')}</dt><dd>{tr(v.booking)}</dd></div>
              <div><dt>{t('campus.highlight')}</dt><dd>{tr(v.highlight)}</dd></div>
            </dl>
            <div className="campus-card__links">
              <a href={v.url} target="_blank" rel="noopener noreferrer nofollow">🔗 {t('campus.official')}</a>
              {v.bookingUrl ? <a href={v.bookingUrl} target="_blank" rel="noopener noreferrer nofollow">📝 {t('campus.reserve')}</a> : null}
            </div>
          </details>
        ))}
      </div>

      <div className="campus__tips">
        <strong>{t('campus.tips')}</strong>
        <ul>{CAMPUS_TIPS.map((tip, i) => <li key={i}>{tr(tip)}</li>)}</ul>
      </div>
    </section>
  );
}
