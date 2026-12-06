/** 延伸出行攻略：澳门 / 台湾地区 / 美国签证，按分类折叠展示。 */
import { useLang } from '../lib/i18n';
import { SIDE_TRIPS } from '../data/sideTrips';

export function SideTrips() {
  const { tr, L } = useLang();
  return (
    <div className="side-trips">
      <p className="panel__sub">
        {L('从香港出发还能顺路去哪：澳门需要单独签注；台湾地区需通行证加签注与入台证；美国签证按目的申请。政策会调整，以官方公告为准。')}
      </p>
      <div className="side-trips__grid">
        {SIDE_TRIPS.map((g) => (
          <details key={g.id} className="side-trip">
            <summary>
              <span className="side-trip__icon" aria-hidden="true">{g.icon}</span>
              <strong>{tr(g.title)}</strong>
              <span className="side-trip__sum">{tr(g.summary)}</span>
            </summary>
            <ul className="side-trip__points">
              {g.points.map((p, i) => <li key={i}>{tr(p)}</li>)}
            </ul>
            <div className="side-trip__links">
              {g.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">
                  🔗 {l.label} ↗
                </a>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
