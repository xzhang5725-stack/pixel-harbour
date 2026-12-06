/**
 * 逐日行程视图：卡面 + 时段 + 预算 + 雨天备选 + 知乎引用。
 *
 * 每晚/每早的景点都带像素地标，避免整页只有文字。
 */
import { useCallback, useEffect, useState } from 'react';
import { buildItinerary, type DayPlanV2 } from '../data/itinerary';
import { Landmark } from './Landmarks';
import { ZhihuRefs } from './ZhihuRefs';
import { CampusVisits } from './CampusVisits';
import { SideTrips } from './SideTrips';
import { useLang, tri } from '../lib/i18n';
import { playSfx } from '../lib/sfx';
import { STAY_TIERS, BOOKING_CHANNELS, STAY_NOTES, STAY_SOURCE } from '../data/accommodation';

const STAY_TITLE = tri('住哪里 · 香港住宿参考', '住哪裡 · 香港住宿參考', 'Where to stay · HK accommodation');
const STAY_SUMMARY = tri('价格区间与比价渠道，不代订不收手续费', '價格區間與比價管道，不代訂不收手續費', 'Price ranges and comparison sites, no booking or fees');

/** 住宿参考：区间价格 + 比价入口 + 避坑提示，明确「非实时」。 */
function StayGuide() {
  const { tr, L } = useLang();
  return (
    <div className="stay-guide">
      <div className="notice notice--warn stay-guide__disclaimer">
        <span className="notice__title">ℹ️ {L('仅为参考，非实时价格')}</span>
        {L('下面价格是公开渠道的区间参考，会随日期、房型、展会大幅浮动；请点比价平台按你的日期查实时价格。')}
      </div>

      <h4>{L('每晚大概多少钱（港币）')}</h4>
      <div className="stay-guide__tiers">
        {STAY_TIERS.map((tier) => (
          <div key={tier.id} className="stay-tier">
            <strong>{tr(tier.label)}</strong>
            <div><span className="muted">{L('平日/淡季')}：</span>{tier.weekday}</div>
            <div><span className="muted">{L('周末/旺季')}：</span>{tier.peak}</div>
            <div className="muted stay-tier__ex">{tr(tier.example)}</div>
          </div>
        ))}
      </div>

      <h4>{L('去哪里比价（点开查你的日期）')}</h4>
      <div className="stay-guide__channels">
        {BOOKING_CHANNELS.map((c) => (
          <a key={c.id} href={c.url} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">
            <strong>{tr(c.label)} ↗</strong>
            <span className="muted">{tr(c.note)}</span>
          </a>
        ))}
      </div>

      <h4>{L('省钱与避坑')}</h4>
      <ul className="stay-guide__notes">
        {STAY_NOTES.map((n, i) => <li key={i}>{tr(n)}</li>)}
      </ul>

      <p className="muted stay-guide__source">{tr(STAY_SOURCE)}</p>
    </div>
  );
}

const VISA_NOTICE = tri(
  '你选择了超过 7 天的行程：港澳通行证旅游签注每次赴港停留不超过 7 天。下面仍按你选的天数生成完整路线；若持旅游签注，请把行程拆成两次，或改用符合停留期限的其他证件。',
  '你選擇了超過 7 天的行程：港澳通行證旅遊簽註每次赴港停留不超過 7 天。以下仍按你選的天數生成完整路線；若持旅遊簽註，請把行程拆成兩次，或改用符合停留期限的其他證件。',
  'You selected more than 7 days. A mainland travel endorsement allows at most 7 days per visit. The full route is shown as requested; split it into two trips or use another document with a longer permitted stay.',
);

const SLOTS: { key: 'morning' | 'afternoon' | 'evening'; dict: string }[] = [
  { key: 'morning', dict: 'trip.morning' },
  { key: 'afternoon', dict: 'trip.afternoon' },
  { key: 'evening', dict: 'trip.evening' },
];

const VISA_TITLE = tri('停留天数提醒', '停留天數提醒', 'Length-of-stay notice');

export function TripPlan({
  prefs, days, age, pace, doc,
}: {
  prefs: string[]; days: number; age?: string; pace?: string; doc?: string;
}) {
  const { t, tx, tr, L } = useLang();
  const [active, setActive] = useState(0);
  const [seed, setSeed] = useState(0);
  const [adopted, setAdopted] = useState<number | null>(null);
  const [flash, setFlash] = useState('');
  const storageKey = 'pixelharbour:adopted-route:v1';

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setAdopted(Number(saved));
    } catch { /* 忽略 */ }
  }, []);

  const plans = buildItinerary(prefs, days, { age, pace, seed });
  const day = plans[Math.min(active, plans.length - 1)] as DayPlanV2 | undefined;

  const refresh = useCallback(() => {
    playSfx('click');
    setSeed((s) => (s + 1) % 100);
    setActive(0);
    setFlash(L('已换一批路线，可继续刷新，共约 100 种组合。'));
    window.setTimeout(() => setFlash(''), 2600);
  }, [L]);

  const adopt = useCallback(() => {
    playSfx('confirm');
    setAdopted(seed);
    try { localStorage.setItem(storageKey, String(seed)); } catch { /* 忽略 */ }
    setFlash(L('已采纳这条路线，下次打开会记住它。点「查看已采纳」可随时回看。'));
    window.setTimeout(() => setFlash(''), 3200);
  }, [seed, L]);

  const viewAdopted = useCallback(() => {
    if (adopted === null) return;
    playSfx('click');
    setSeed(adopted);
    setActive(0);
  }, [adopted]);

  if (!day) return null;

  const firstSpot = day.morning ?? day.afternoon ?? day.evening;

  return (
    <section className="panel trip" id="trip">
      <h2 className="panel__title">{t('trip.title')}</h2>
      <p className="panel__sub">
        {L('这一页放的是「每天去哪、怎么玩」：上午 / 下午 / 晚上的景点、交通、预算和雨天备选。系统按你的偏好生成，点日期切换查看一日行程。')}
      </p>
      {flash ? <div className="notice notice--ok" role="status">{flash}</div> : null}
      <div className="trip__controls">
        <button type="button" className="btn btn--sm btn--ghost" onClick={refresh} data-sfx="click">
          🔄 {L('换一批推荐')}
        </button>
        <button type="button" className="btn btn--sm btn--primary" onClick={adopt} data-sfx="confirm">
          ✅ {L('采纳这条路线')}
        </button>
        {adopted !== null ? (
          <button type="button" className="btn btn--sm btn--ghost" onClick={viewAdopted} data-sfx="click">
            📌 {L('查看已采纳')}
          </button>
        ) : null}
        <span className="muted">{L('路线编号')} #{seed + 1} · {L('可刷新约 100 种组合')}</span>
      </div>

      {days > 7 && doc === 'mainland_permit' ? (
        <div className="notice notice--warn trip__visa" role="status">
          <span className="notice__title">⚠️ {tr(VISA_TITLE)}</span>
          {tr(VISA_NOTICE)}
        </div>
      ) : null}

      <div className="trip__days" role="tablist" aria-label={t('trip.title')}>
        {plans.map((p, i) => (
          <button
            key={p.day}
            type="button"
            role="tab"
            aria-selected={i === active}
            className={`trip__day ${i === active ? 'is-active' : ''}`}
            onClick={() => {
              playSfx('click');
              setActive(i);
            }}
          >
            <span className="trip__daynum">D{p.day}</span>
            <span className="trip__daytheme">{tx(p.theme)}</span>
          </button>
        ))}
      </div>

      <div className="trip__body">
        <div className="trip__art">
          {firstSpot?.landmark ? (
            <Landmark id={firstSpot.landmark} size={96} />
          ) : (
            <Landmark id="skyline" size={96} />
          )}
          <span className="trip__artcap">{firstSpot ? tx(firstSpot.area === 'islands' ? '离岛' : '市区') : ''}</span>
        </div>

        <div className="trip__detail">
          <h3 className="trip__theme">{tx(day.theme)}</h3>
          <ul className="trip__slots">
            {SLOTS.map(({ key, dict }) => {
              const spot = day[key];
              if (!spot) return null;
              return (
                <li key={key} className="trip__slot">
                  <span className="trip__tag">{t(dict)}</span>
                  <div className="trip__slotmain">
                    <strong>{tx(spot.name)}</strong>
                    <span className="trip__hl">{tx(spot.highlight)}</span>
                    <span className="trip__meta">
                      {tx(spot.duration)} · {tx(spot.cost)}
                    </span>
                    <span className="trip__tip">⚠ {tx(spot.tip)}</span>
                  </div>
                </li>
              );
            })}
          </ul>

          <dl className="trip__facts">
            <div>
              <dt>{t('trip.transit')}</dt>
              <dd>{tx(day.transit)}</dd>
            </div>
            <div>
              <dt>{t('trip.budget')}</dt>
              <dd>{tx(day.budget)}</dd>
            </div>
            <div>
              <dt>{t('trip.rain')}</dt>
              <dd>{tx(day.rainPlan)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {firstSpot ? (
        <ZhihuRefs query={firstSpot.query} title={`知乎上的「${firstSpot.name}」经验`} limit={3} />
      ) : null}

      <details className="trip__campus">
        <summary>🎓 {t('campus.title')} · {t('campus.summary')}</summary>
        <CampusVisits />
      </details>

      <details className="trip__stay">
        <summary>🏨 {tr(STAY_TITLE)} · {tr(STAY_SUMMARY)}</summary>
        <StayGuide />
      </details>

      <details className="trip__sidetrips">
        <summary>🧭 {L('延伸出行：澳门 / 台湾地区 / 美国签证')} · {L('签注与办理路径')}</summary>
        <SideTrips />
      </details>
    </section>
  );
}
