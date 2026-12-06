/**
 * 备忘录结果页。
 *
 * 信息架构（按「少即是多」重排）：
 *   1. 顶部只留标题 + 关键动作；
 *   2. 主区是「收集 → 背包 → 合成」三步交互，而不是一屏长文；
 *   3. 长文本收进折叠块，标题「繁体在上、简体在下」，正文只留简体；
 *   4. 官方链接不再铺一张总表，只保留必要的入口，其余折叠。
 */
import { useMemo, useState } from 'react';
import type { MemoDoc } from '../lib/memo';
import { toMarkdown, copyToClipboard, printMemo } from '../lib/memo';
import { memoToPack } from '../lib/pack';
import { downloadText } from '../lib/storage';
import { CollectBoard, TitlePair } from './CollectBoard';
import { TripPlan } from './TripPlan';
import { useLang } from '../lib/i18n';
import { MapPanel } from './MapPanel';
import { ID_CARD_OFFICES } from '../data/idcard';
import { AchievementPanel } from './QuestPanel';
import type { Quest } from '../lib/quest';
import { MaterialUpload } from './MaterialUpload';
import { SkinPanel } from './SkinPanel';
import { WorkGuide } from './WorkGuide';

const TIER_ORDER: Array<NonNullable<MemoDoc['sections'][number]['tier']>> = [
  'required',
  'recommended',
  'optional',
  'info',
];

const TIER_LABEL: Record<string, string> = {
  required: '必办',
  recommended: '建议办',
  optional: '选办',
  info: '参考',
};

const TIER_COLOR: Record<string, string> = {
  required: '#ff5d73',
  recommended: '#ff9f45',
  optional: '#46d98a',
  info: '#2f9fb5',
};

export function MemoView({
  doc,
  onEdit,
  onBackToQuestions,
  quest,
  onCollect,
  onDrop,
  onCraft,
  onRead,
  prefs,
  days,
  age,
  pace,
  travelDoc,
  branches,
  onSelectSkin,
  onSelectOutfit,
}: {
  doc: MemoDoc;
  onEdit: () => void;
  onBackToQuestions: () => void;
  quest: Quest;
  onCollect: (id: string) => void;
  onDrop: (id: string) => void;
  onCraft: () => void;
  onRead: (id: string) => void;
  /** 旅游偏好与天数：用于生成逐日行程 */
  prefs: string[];
  days: number;
  age?: string;
  pace?: string;
  /** 旅游证件类型，用于长天数行程的签注合规提示 */
  travelDoc?: string;
  branches: string[];
  onSelectSkin: (id: string) => void;
  onSelectOutfit: (id: string) => void;
}) {
  const { t, L } = useLang();
  const [toast, setToast] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, MemoDoc['sections']>();
    for (const tier of TIER_ORDER) {
      const list = doc.sections.filter((s) => (s.tier ?? 'info') === tier);
      if (list.length) map.set(tier, list);
    }
    return map;
  }, [doc]);

  const pack = useMemo(() => memoToPack(doc), [doc]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(toMarkdown(doc));
    flash(ok ? L('已复制到剪贴板') : L('复制失败，请改用导出 Markdown'));
  };

  const handleMarkdown = () => {
    downloadText(
      `像素港备忘录-${new Date().toISOString().slice(0, 10)}.md`,
      toMarkdown(doc),
      'text/markdown',
    );
    flash(L('Markdown 已下载'));
  };

  return (
    <div className="memo">
      <header className="memo__head">
        <div className="memo__headrow">
   <h1 className="memo__title">
     <TitlePair text={doc.title} />
          </h1>
        </div>
 {doc.subtitle ? <div className="muted memo__sub">{L(doc.subtitle)}</div> : null}
        <div className="memo__meta">
          {L('生成于')} {doc.generatedAt} · {L('全部要求以香港官方最新公告为准')}
        </div>
        <nav className="memo__jump" aria-label={L('页内跳转')}>
          <a className="btn btn--sm btn--ghost" href="#backpack">{t('bag.bag')}</a>
          {branches.includes('travel') ? (
            <a className="btn btn--sm btn--ghost" href="#trip">{t('trip.title')}</a>
          ) : null}
          <a className="btn btn--sm btn--ghost" href="#fixes">{t('fix.title')}</a>
          <a className="btn btn--sm btn--ghost" href="#places">{t('map.title')}</a>
          <a className="btn btn--sm btn--ghost" href="#official">{L('官方入口')}</a>
        </nav>
      </header>

      <div className="toolbar no-print">
 <button type="button" className="btn btn--primary" onClick={() => printMemo()}>
          {L('打印 / PDF')}
 </button>
        <button type="button" className="btn btn--ghost" onClick={handleMarkdown}>
          {L('导出 MD')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={handleCopy}>
          {L('复制全文')}
        </button>
        <button type="button" className="btn btn--info" onClick={onBackToQuestions}>
          {L('改答案')}
        </button>
        <button type="button" className="btn btn--grape" onClick={onEdit}>
   {L('改目的')}
        </button>
        <AchievementPanel quest={quest} />
      </div>

      {toast ? (
        <div className="notice notice--ok no-print" role="status">
   {toast}
        </div>
      ) : null}

      {/* 主交互：收集 → 背包 → 合成 */}
      <section className="panel no-print" id="backpack">
 <h2 className="panel__title">
   <TitlePair text="收纳与通关" />
        </h2>
        <p className="panel__sub">
          {L('怎么用：左边是分好类的待办清单，点「收」就把这一项放进右边背包，表示「我准备好了」；背包只显示当前分类。必办全部收齐后，合成台会亮起，点「合成」获得通关徽章。点「收」不会删除清单，随时可以再点「放回」。')}
        </p>
        <CollectBoard
          items={pack}
   collected={quest.collected}
          crafted={quest.crafted}
          onCollect={onCollect}
          onDrop={onDrop}
   onCraft={onCraft}
          onRead={onRead}
 />
      </section>

      {/* 来港工作补充：一键跳转改答案 + 香港简历与工作类型介绍 */}
      {branches.includes('work') ? (
        <section className="panel work-guide-panel" id="work-guide">
          <h2 className="panel__title">{L('补充你的工作需求')}</h2>
          <p className="panel__sub">
            {L('清单里的「补充工作需求」可以先「收」进背包；想现在完善，点下面的按钮回到对应问题一键补充。同时附上香港简历写法与常见工作类型。')}
          </p>
          <button type="button" className="btn btn--primary" onClick={onBackToQuestions} data-sfx="confirm">
            ✏️ {L('一键补充工作需求')} →
          </button>
          <details className="work-guide-fold">
            <summary>{L('展开：香港简历与工作类型介绍')}</summary>
            <WorkGuide />
          </details>
        </section>
      ) : null}

      {/* 皮肤与换装：合成通关后解锁 */}
      <div className="no-print">
        <SkinPanel quest={quest} onSelectSkin={onSelectSkin} onSelectOutfit={onSelectOutfit} />
      </div>

      {/* 材料上传记录：只记文件名，保护隐私 */}
      <MaterialUpload />

      {/* 旅游分支：逐日行程（含知乎引用），默认展开 */}
      {branches.includes('travel') ? <TripPlan prefs={prefs} days={days} age={age} pace={pace} doc={travelDoc} /> : null}

      {/* 办事地点：把地图模块放到结果页，默认折叠以免页面过长 */}
      <details className="panel no-print fold-panel" id="places">
        <summary className="fold-panel__sum">
          <span className="panel__title" style={{ margin: 0, border: 'none', padding: 0 }}>
            {t('map.title')}
          </span>
          <span className="fold-panel__hint">{L('展开看官方地图与办事处')}</span>
        </summary>
        <p className="panel__sub" style={{ marginTop: 8 }}>
          {L('官方地图由香港地政总署提供；点位是本站按你的分支筛出的办事地点。')}
        </p>
        <MapPanel
          markers={ID_CARD_OFFICES.slice(0, 6).map((o) => ({
            id: o.id,
            name: o.name,
            lat: o.lat,
            lng: o.lng,
            kind: 'office' as const,
            address: o.address ?? '',
          }))}
          center={[22.3193, 114.1694]}
          zoom={11}
          height="map-canvas map-canvas--short"
        />
      </details>

      {/* 卡住了怎么办：把解决办法单独成块，便于查找 */}
      {doc.sections.some((s2) => s2.title === '卡住了怎么办') ? (
        <section className="panel" id="fixes">
          <h2 className="panel__title">{t('fix.title')}</h2>
          <div className="fixes">
            {doc.sections
              .filter((s2) => s2.title === '卡住了怎么办')
              .flatMap((s2) => s2.lines)
              .map((line) => (
                <article key={line.label} className="fix">
                  <h4 className="fix__q">{line.label}</h4>
                  {line.detail ? <p className="fix__time">{line.detail}</p> : null}
                  <ol className="fix__steps">
                    {(line.items ?? []).map((it, i) => (
                      <li key={i}>{it.replace(/^\d+\.\s*/, '')}</li>
                    ))}
                  </ol>
                  {line.officialLinks?.length ? (
                    <div className="fix__links">
                      {line.officialLinks.map((l) => (
                        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow">
                          {l.label} ↗
                        </a>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))}
          </div>
        </section>
      ) : null}

      {/* 清单：默认只展开必办 */}
      {[...grouped.entries()].map(([tier, sections], tierIdx) => {
 const total = sections.reduce((n, s) => n + s.lines.length, 0);
        const openByDefault = tier === 'required';
 if (!openByDefault && !showAll && tierIdx > 0) return null;
        return (
          <details key={tier} className="tier" open={openByDefault}>
     <summary
       className="tier__head"
       style={{ ['--tier' as string]: TIER_COLOR[tier] ?? '#2f9fb5' }}
     >
       <span className="tier__label">{TIER_LABEL[tier]}</span>
       <span className="tier__count">{total} 项</span>
       <span className="tier__fold" aria-hidden="true">
         ▾
       </span>
            </summary>

     {sections.map((section) => (
       <div key={`${tier}-${section.title}`} className="tier__body">
         <h3 className="tier__sect">
    <TitlePair text={section.title} />
         </h3>
  {section.lines.map((line, i) => (
           <article className="memo-item" key={`${section.title}-${i}`}>
      <h4 className="memo-item__title">
        <TitlePair text={line.label} />
 {line.timing ? <span className="memo-item__timing">{L(line.timing)}</span> : null}
      </h4>
      {line.detail ? (
        <p className="memo-item__detail">{L(line.detail)}</p>
      ) : null}
      {line.items && line.items.length ? (
 <ul className="memo-list">
          {line.items.map((item, j) => (
     <li key={j}>{L(item)}</li>
   ))}
        </ul>
      ) : null}
      {line.note ? <div className="memo-item__note">{L(line.note)}</div> : null}
      {line.officialLinks && line.officialLinks.length ? (
        <details className="memo-item__links">
   <summary>{L('官方入口')}（{line.officialLinks.length}）</summary>
   {line.officialLinks.map((link, li) => (
     <a
       key={`${link.label}-${link.url}-${li}`}
       href={link.url}
       target="_blank"
       rel="noopener noreferrer nofollow"
     >
       {L(link.label)} ↗
            </a>
   ))}
 </details>
      ) : null}
           </article>
         ))}
       </div>
     ))}
   </details>
        );
      })}

      {!showAll ? (
        <button type="button" className="btn btn--block btn--ghost no-print" onClick={() => setShowAll(true)}>
          {L('展开全部建议与参考')}
        </button>
      ) : null}

      {doc.risks && doc.risks.length ? (
        <details className="tier">
          <summary className="tier__head" style={{ ['--tier' as string]: '#ff5d73' }}>
     <span className="tier__label">{t('bag.risk')}</span>
     <span className="tier__count">{doc.risks.length} {L('条')}</span>
     <span className="tier__fold" aria-hidden="true">
       ▾
            </span>
          </summary>
          <div className="tier__body">
     {doc.risks.map((risk, i) => (
       <article className="memo-item" key={i}>
         <h4 className="memo-item__title">
           <TitlePair text={risk.title} />
         </h4>
  <p className="memo-item__detail">{L(risk.detail)}</p>
       </article>
     ))}
   </div>
        </details>
      ) : null}

      {doc.faq && doc.faq.length ? (
        <details className="tier">
   <summary className="tier__head" style={{ ['--tier' as string]: '#a06cff' }}>
     <span className="tier__label">{L('常见问题')}</span>
     <span className="tier__count">{doc.faq.length} {L('条')}</span>
     <span className="tier__fold" aria-hidden="true">
       ▾
     </span>
   </summary>
   <div className="tier__body">
     {doc.faq.map((item, i) => (
       <article className="memo-item" key={i}>
  <h4 className="memo-item__title">{L(item.q)}</h4>
         <p className="memo-item__detail">{L(item.a)}</p>
       </article>
     ))}
   </div>
        </details>
      ) : null}

      {doc.appendix?.links?.length ? (
        <details className="tier appendix" id="official">
          <summary className="tier__head" style={{ ['--tier' as string]: '#2f9fb5' }}>
     <span className="tier__label">{L('官方入口')}</span>
     <span className="tier__count">{doc.appendix.links.length} {L('个')}</span>
            <span className="tier__fold" aria-hidden="true">
       ▾
     </span>
   </summary>
          <div className="tier__body">
            <ul className="appendix__list">
       {doc.appendix.links.map((link) => (
         <li key={link.url}>
    <a href={link.url} target="_blank" rel="noopener noreferrer nofollow">
      {L(link.label)}
    </a>
           <span className="appendix__src">{L(link.source)}</span>
  </li>
))}
     </ul>
          </div>
 </details>
      ) : null}

      <footer className="memo__foot">
        {L('本备忘录由像素港 PixelHarbour 自动整理，仅作导航与准备参考。 所有办理要求、费用与时间以香港入境事务处及相关机构最新公告为准。')}
      </footer>
    </div>
  );
}
