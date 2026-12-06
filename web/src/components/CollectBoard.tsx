/**
 * 背包 · 收集 + 拖拽 + 合成。
 *
 * 交互模型（三级信息架构，避免一次塞太多）：
 *   1. 包外「待办理台」按分类分栏，每栏默认只展开一组，只放该分类的前几件；
 *   2. 点击或拖拽把物品放进背包（背包只显示当前选中分类的格子，最多 12 格）；
 *   3. 全部「必办」收集完成后，合成台亮起，可合成「启航徽章」通关装备。
 *
 * 全部状态由父组件持有（quest），本组件只负责呈现与交互，便于和成就系统联动。
 */
import { useLang } from '../lib/i18n';
import { useCallback, useMemo, useState } from 'react';
import { Mascot } from './Mascot';
import type { PackItem } from './Backpack';
import { playSfx } from '../lib/sfx';

interface CollectItem extends PackItem {
  /** 是否必办（决定能否合成） */
  must?: boolean;
  /** 分类键（材料 / 时间线 / 官方 / 风险…） */
  cat: string;
}

/** 分类元信息：颜色 + 中文名 + 顺序。 */
const CATS: { key: string; label: string; color: string; hint: string }[] = [
  { key: 'must', label: '必办', color: '#ff5d73', hint: '全部必办动作，收齐即可合成' },
  { key: 'material', label: '材料', color: '#4dabf7', hint: '证件、表格、证明' },
  { key: 'timeline', label: '时间线', color: '#9d5cff', hint: '什么时候做什么' },
  { key: 'link', label: '官方入口', color: '#1b9aaa', hint: '官网与预约' },
  { key: 'risk', label: '避坑', color: '#ff6b6b', hint: '风险与辟谣' },
  { key: 'tip', label: '小贴士', color: '#c9a0ff', hint: '经验与省事技巧' },
];

const CAT_INDEX: Record<string, number> = Object.fromEntries(CATS.map((c, i) => [c.key, i]));

/** 5×5 像素图标。每个分类都有专属图标，避免回退成空心方框（看起来像未渲染的豆腐块）。 */
const ICON: Record<string, string[]> = {
  doc: ['####.', '#...#', '#.#.#', '#...#', '####.'],
  clock: ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  check: ['....#', '....#', '#...#', '.#.#.', '..#..'],
  globe: ['.###.', '##.##', '#####', '##.##', '.###.'],
  warn: ['..#..', '.###.', '.###.', '#####', '#####'],
  bulb: ['.###.', '#.#.#', '#.#.#', '.###.', '..#..'],
  bag: ['#####', '#...#', '#.#.#', '#...#', '#####'],
  lock: ['.###.', '#...#', '#####', '#...#', '#####'],
  // 任务/必办：带勾选的清单，取代原先回退的空心方框
  task: ['#####', '#.#.#', '#.#.#', '#.#.#', '#####'],
  taskDone: ['#####', '#..##', '#.#.#', '##..#', '#####'],
};

/** 分类配色：task 用琥珀色，和「必办」红色区分，避免误读成警告。 */
const CAT_COLOR: Record<string, string> = {
  must: '#ff5d73',
  task: '#ff9f45',
  material: '#4dabf7',
  timeline: '#9d5cff',
  link: '#1b9aaa',
  risk: '#ff6b6b',
  tip: '#c9a0ff',
};

function colorOf(cat: string): string {
  return CAT_COLOR[cat] ?? CATS[CAT_INDEX[cat] ?? 0]?.color ?? '#4dabf7';
}

function iconOf(it: CollectItem, collected: boolean): string[] {
  if (it.cat === 'task') return collected ? (ICON.taskDone ?? ICON.task)! : ICON.task!;
  return ICON[it.cat] ?? ICON.doc!;
}

function Icon({ rows, color, size = 14 }: { rows: string[]; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 5 5" shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        row.split('').map((ch, x) =>
   ch === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color} /> : null,
 ),
      )}
    </svg>
  );
}

/** 从 PackItem 推断分类。 */
function catOf(item: PackItem): string {
  if (item.kind === 'timeline') return 'timeline';
  if (item.kind === 'link') return 'link';
  if (item.kind === 'risk') return 'risk';
  if (item.kind === 'task') return 'task';
  // 材料 / 模板 / 案例都归入「材料与模板」，避免出现空分类
  if (item.kind === 'material' || item.kind === 'template' || item.kind === 'case') return 'material';
  return 'tip';
}

/** 背包内可见格数上限：一屏内不让人找东西。 */
const PACK_CAP = 12;
/** 待办理台每栏默认显示件数。 */
const TRAY_PREVIEW = 4;

export interface CollectBoardProps {
  items: PackItem[];
  collected: string[];
  crafted: boolean;
  onCollect: (id: string) => void;
  onDrop: (id: string) => void;
  onCraft: () => void;
  onRead?: (id: string) => void;
}

export function CollectBoard({
  items,
  collected,
  crafted,
  onCollect,
  onDrop,
  onCraft,
  onRead,
}: CollectBoardProps) {
  const { L } = useLang();
  const [cat, setCat] = useState<string>('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [overBag, setOverBag] = useState(false);
  const [openItem, setOpenItem] = useState<string | null>(null);

  const all = useMemo<CollectItem[]>(
    () =>
      items.map((it) => ({
        ...it,
        cat: catOf(it),
        // 必办口径严格对齐：只有 kind=task 或角标为「必办」的条目进入。
        // 报告 P0：风险/避坑条目的 badge 是「必读」，此前被误判成必办，
        // 导致背包「必办」里出现「包过骗局」「中介退费陷阱」等避坑内容。
        must: it.kind === 'task' || it.badge === '必办',
      })),
    [items],
  );

  /** 取某个分类下的全部条目；「必办」是跨分类的视图。 */
  const listFor = useCallback(
    (key: string): CollectItem[] =>
      key === 'must' ? all.filter((i) => i.must) : all.filter((i) => i.cat === key),
    [all],
  );

  const byCat = useMemo(() => {
    const map = new Map<string, CollectItem[]>();
    for (const c of CATS) map.set(c.key, listFor(c.key));
    return map;
  }, [listFor]);

  const collectedSet = useMemo(() => new Set(collected), [collected]);

  /** 默认停在第一个有内容的分类，避免一进来就是空列表。 */
  const activeCat = cat || CATS.find((c) => (byCat.get(c.key) ?? []).length > 0)?.key || 'material';

  /** 必办总数与已收数（决定能否合成）。 */
  const mustItems = all.filter((i) => i.must);
  // 调试占位：无
  const mustDone = mustItems.filter((i) => collectedSet.has(i.id)).length;
  const canCraft = mustItems.length > 0 && mustDone === mustItems.length && !crafted;

  const trayAll = byCat.get(activeCat) ?? [];
  const tray = trayAll.filter((i) => !collectedSet.has(i.id));
  const shown = expanded === activeCat ? tray : tray.slice(0, TRAY_PREVIEW);

  const bagItems = all.filter((i) => collectedSet.has(i.id));
  const bagInCat = bagItems.filter((i) => (activeCat === 'must' ? i.must : i.cat === activeCat));

  const take = (id: string) => {
    playSfx('coin');
    onCollect(id);
  };

  return (
    <div className="board">
      {/* 顶部：分类标签，一次只看一类 */}
      <div className="board__cats" role="tablist" aria-label="物品分类">
        {CATS.filter((c) => (byCat.get(c.key) ?? []).length > 0).map((c) => {
          const total = (byCat.get(c.key) ?? []).length;
          const done = (byCat.get(c.key) ?? []).filter((i) => collectedSet.has(i.id)).length;
          return (
            <button
       key={c.key}
type="button"
       role="tab"
       aria-selected={activeCat === c.key}
className={`board__cat ${activeCat === c.key ? 'is-active' : ''}`}
       style={{ ['--accent' as string]: c.color }}
       onClick={() => {
  playSfx('click');
  setCat(c.key);
         setExpanded(null);
       }}
     >
       <span className="board__catlabel">{L(c.label)}</span>
       <span className="board__catnum">
  {done}/{total}
       </span>
     </button>
          );
        })}
      </div>

      <div className="board__cols">
 {/* 左：待办理台（包外） */}
 <section className="tray" aria-label="待收集">
   <header className="tray__head">
     <span>{L('待办理')} · {L(CATS[CAT_INDEX[activeCat] ?? 0]?.label ?? '')}</span>
     <span className="tray__count">{tray.length} {L('件待收')}</span>
   </header>
   <p className="tray__hint">
     {L('点「收」或拖进右边背包；长条较多时先展开。')}
   </p>

          <ul className="tray__list">
            {shown.map((it) => (
<li key={it.id} className={`tray__row ${it.must ? 'is-must' : ''}`}>
  <span className="tray__icon" style={{ ['--accent' as string]: colorOf(it.cat) }}>
           <Icon rows={iconOf(it, false)} color={colorOf(it.cat)} />
  </span>
         <span className="tray__main">
    <span className="tray__title" title={L(it.title)}>
      {L(it.title)}
      {it.must ? <span className="tray__must">{L('必办')}</span> : null}
           </span>
    {it.summary ? <span className="tray__sum">{L(it.summary)}</span> : null}
           {it.timing ? <span className="tray__time">⏱ {L(it.timing)}</span> : null}
           {it.body ? (
             <span className="tray__body">
               {L(it.body.split(String.fromCharCode(10)).filter(Boolean).slice(0, 3).join(' · '))}
             </span>
           ) : null}
  </span>
         <button
           type="button"
           className="btn btn--sm btn--primary tray__take"
    onClick={() => take(it.id)}
    aria-label={`${L('收')} ${L(it.title)}`}
  >
    {L('收')} ↗
  </button>
  <span
           className="tray__grip"
    draggable
    role="button"
    tabIndex={0}
           aria-label={`拖动${it.title}到背包`}
    onDragStart={(e) => {
      setDragging(it.id);
      e.dataTransfer.setData('text/plain', it.id);
      e.dataTransfer.effectAllowed = 'move';
           }}
           onDragEnd={() => setDragging(null)}
         >
    ⠿
  </span>
       </li>
     ))}
     {tray.length === 0 ? (
<li className="tray__empty">{L('这一类已经全部收进背包了。')}</li>
            ) : null}
          </ul>

          {tray.length > TRAY_PREVIEW ? (
     <button
       type="button"
       className="btn btn--sm btn--ghost tray__more"
       onClick={() => setExpanded(expanded === activeCat ? null : activeCat)}
     >
       {expanded === activeCat ? '收起' : `展开其余 ${tray.length - TRAY_PREVIEW} 件`}
            </button>
          ) : null}
        </section>

        {/* 右：背包（可拖入） */}
        <section
   className={`pack ${overBag ? 'is-over' : ''}`}
          aria-label="背包"
          onDragOver={(e) => {
     e.preventDefault();
     setOverBag(true);
          }}
          onDragLeave={() => setOverBag(false)}
          onDrop={(e) => {
            e.preventDefault();
     setOverBag(false);
     const id = e.dataTransfer.getData('text/plain') || dragging;
     if (id) take(id);
          }}
        >
   <header className="pack__head">
     <span>{L('背包')} · {L(CATS[CAT_INDEX[activeCat] ?? 0]?.label ?? '')}</span>
     <span className="pack__count">
       {bagInCat.length} {L('件已收')}
     </span>
          </header>
          <p className="pack__hint muted" style={{ fontSize: 12, margin: '4px 10px 0' }}>
            {L('点一次只收一件；清单里的「必办」在合成时会自动计入，不会重复增加背包件数。双击格子可放回。')}
          </p>

   <div className="pack__grid" role="list">
     {Array.from({ length: PACK_CAP }).map((_, i) => {
       const it = bagInCat[i];
       if (!it) {
  return <span key={`e${i}`} className="pack__slot pack__slot--empty" aria-hidden="true" />;
       }
       return (
         <button
    key={it.id}
           type="button"
           role="listitem"
    className={`pack__slot has-item ${openItem === it.id ? 'is-open' : ''}`}
    style={{ ['--accent' as string]: colorOf(it.cat) }}
    onClick={() => {
      playSfx('open');
      setOpenItem(openItem === it.id ? null : it.id);
      onRead?.(it.id);
    }}
    onDoubleClick={() => onDrop(it.id)}
    title={`${L(it.title)} · ${L('双击放回')}`}
  >
    <Icon rows={iconOf(it, true)} color={colorOf(it.cat)} size={16} />
           <span className="pack__slotname">{L(it.title)}</span>
         </button>
       );
     })}
          </div>

          <p className="pack__hint">
     {overBag ? L('松手放入背包') : L('拖动或点击放入；双击格子可放回待办理台')}
          </p>

   {openItem && bagItems.find((i) => i.id === openItem) ? (
     <article
       className="pack__detail"
       style={{
  ['--accent' as string]: colorOf(bagItems.find((i) => i.id === openItem)!.cat),
       }}
            >
       <h4>{L(bagItems.find((i) => i.id === openItem)!.title)}</h4>
       {bagItems.find((i) => i.id === openItem)!.summary ? (
         <p>{L(bagItems.find((i) => i.id === openItem)!.summary ?? '')}</p>
       ) : null}
       {bagItems.find((i) => i.id === openItem)!.timing ? (
         <p className="pack__timing">⏱ {L(bagItems.find((i) => i.id === openItem)!.timing ?? '')}</p>
       ) : null}
       {bagItems.find((i) => i.id === openItem)!.href ? (
         <a
           href={bagItems.find((i) => i.id === openItem)!.href}
    target="_blank"
    rel="noopener noreferrer nofollow"
  >
    {L('官方页面')} ↗
         </a>
       ) : null}
     </article>
          ) : null}

   {bagInCat.length > PACK_CAP ? (
     <p className="pack__warn">
       {L('这一分类还有')} {bagInCat.length - PACK_CAP} {L('件放不下，先双击放回几件再收。')}
     </p>
   ) : null}
 </section>
      </div>

      {/* 合成台 */}
      <section className={`craft ${canCraft ? 'is-ready' : ''} ${crafted ? 'is-done' : ''}`}>
        <div className="craft__slot" aria-hidden="true">
          <Icon rows={ICON.lock} color="#7a6795" size={28} />
        </div>
        <div className="craft__body">
   <strong className="craft__title">{L('合成台 · 启航徽章')}</strong>
   <p className="craft__sub">
     {crafted
       ? L('已合成：启航徽章（通关装备）。它只是一枚纪念徽章，不代表任何官方资格。')
       : canCraft
         ? L('必办材料已齐全，可以合成了。')
         : L(`必办还差 ${Math.max(0, mustItems.length - mustDone)} 件（${mustDone}/${mustItems.length}）。`)}
   </p>
          <div className="craft__bar" aria-hidden="true">
            <i style={{ width: `${mustItems.length ? (mustDone / mustItems.length) * 100 : 0}%` }} />
   </div>
        </div>
        <button
          type="button"
   className="btn btn--primary craft__btn"
   disabled={!canCraft}
          onClick={() => {
            playSfx('success');
     onCraft();
          }}
        >
   {crafted ? L('✓ 已通关') : canCraft ? L('⚒ 合成') : L('未满足')}
        </button>
      </section>

      {crafted ? (
        <div className="craft__award">
   <Mascot pose="celebrate" scale={3} label={L('庆祝通关')} />
          <div>
     <strong>{L('启航徽章')} · SET SAIL</strong>
     <p>
       {L('恭喜走完这段流程。徽章只记录你在这台设备上的进度，不发生任何真实效力； 办理结果仍以香港入境事务处及相关机构为准。')}
     </p>
   </div>
        </div>
      ) : null}
    </div>
  );
}

/** 单一语言标题：简中显示简体、繁中显示繁体、英文显示译文，不再同时输出两种汉字。 */
export function TitlePair({ text }: { text: string }) {
  const { L } = useLang();
  return <span className="tp">{L(text)}</span>;
}

export { CATS as PACK_CATS };
