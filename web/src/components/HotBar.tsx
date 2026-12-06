/**
 * 港口广播 · 今日办事提醒。
 *
 * 第二轮报告 4/10：原知乎热榜展开后是「美航降舱」等非香港内容。
 * 现改为本地「香港办事提醒」，只显示与出入境 / 院校 / 证件相关的条目，
 * 默认折叠；若后端返回香港相关条目则作为补充。绝不显示无关新闻。
 */
import { useLang, tri, type Triple } from '../lib/i18n';
import { API_BASE } from '../lib/api';
import { withShare } from '../lib/share';
import { useEffect, useState } from 'react';

interface HotItem {
  title: string;
  url: string;
  excerpt?: string;
}

const REMINDERS: Triple[] = [
  tri('港澳通行证签注通常 7–10 个工作日，出发前一个月办', '港澳通行證簽註通常 7–10 個工作日，出發前一個月辦', 'Permit endorsement takes ~7–10 working days; apply a month ahead'),
  tri('香港身份证抵港后 30 天内申领，须先网上预约', '香港身份證抵港後 30 天內申領，須先網上預約', 'Apply for HKID within 30 days of arrival; book online first'),
  tri('IANG 首申通常 24 个月，续签需受雇或创业证明', 'IANG 首申通常 24 個月，續簽需受僱或創業證明', 'First IANG grant is usually 24 months; extension needs proof'),
  tri('学生签证在录取后申请，通常 6–10 周', '學生簽證在錄取後申請，通常 6–10 週', 'Student visa after offer, usually 6–10 weeks'),
  tri('八达通可用于交通与小店，注意余额与押金', '八達通可用於交通與小店，注意餘額與押金', 'Octopus works on transport and in shops; mind balance and deposit'),
];

export function HotBar() {
  const { L, tr } = useLang();
  const [extra, setExtra] = useState<HotItem[]>([]);
  const PREF = 'pixelharbour:hotbar:open';
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(PREF) === '1'; } catch { return false; }
  });
  const toggle = () => {
    setOpen((v) => {
      try { localStorage.setItem(PREF, v ? '0' : '1'); } catch { /* 忽略 */ }
      return !v;
    });
  };

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(withShare(`${API_BASE}/api/zhihu/hot?limit=14`));
        const json = (await res.json()) as { items?: HotItem[] };
        if (!alive) return;
        const relevant = (json.items ?? []).filter((it) =>
          /香港|入境|签注|簽註|签证|簽證|院校|大学|大學|IANG|高才|优才|優才|八达通|八達通|Hong Kong|immigration|visa|university/i.test(it.title),
        );
        setExtra(relevant.slice(0, 4));
      } catch { /* 离线时仅显示本地提醒 */ }
    };
    void load();
    const timer = window.setInterval(load, 10 * 60 * 1000);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  const items: HotItem[] = [
    ...REMINDERS.map((r) => ({ title: tr(r), url: 'https://www.immd.gov.hk/' })),
    ...extra,
  ];

  return (
    <div className={`hotbar ${open ? 'hotbar--open' : ''}`} aria-label={L('港口广播 · 今日办事提醒')}>
      <button
        type="button"
        className="hotbar__toggle"
        onClick={toggle}
        aria-expanded={open}
        title={L('港口广播：香港办事提醒，与办理相关，可折叠')}
        data-sfx="click"
      >
        <span className="hotbar__tag">📻 {L('港口广播')}</span>
        <span className="hotbar__fold">{open ? L('▾ 收起') : L('▸ 展开提醒')}</span>
      </button>
      {open ? (
        <>
          <div className="hotbar__track">
            <div className="hotbar__rail">
              {items.map((item, i) => (
                <a
                  key={`${item.url}-${i}`}
                  className="hotbar__item"
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <span className="hotbar__idx">{String(i + 1).padStart(2, '0')}</span>
                  {item.title}
                </a>
              ))}
            </div>
          </div>
          <span className="hotbar__state">{L('本地提醒 · 以官方最新公告为准')}</span>
        </>
      ) : null}
    </div>
  );
}
