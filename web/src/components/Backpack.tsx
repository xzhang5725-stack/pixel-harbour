/**
 * 背包格收纳视图 —— 把已完成的备忘录内容可视化为背包里的格子。
 *
 * 设计：像素背包（背带 / 包身 / 翻盖 / 扣带 / 侧袋）正中就是包内空间，
 * 已收纳的每一件物品以「背包格」方块的形式排布在包内。
 * 点击格子即在背包下方展开该格内容；底部抽屉可查看全部物品的完整正文。
 */
import { useLang } from '../lib/i18n';
import { useMemo, useState } from 'react';
import { Mascot } from './Mascot';

/** 收纳物品种类。 */
export type PackKind =
  | 'material'
  | 'timeline'
  | 'template'
  | 'link'
  | 'case'
  | 'risk'
  | 'task'
  | 'tip';

export interface PackItem {
  id: string;
  kind: PackKind;
  title: string;
  /** 一句话摘要（收起时可见） */
  summary?: string;
  /** 展开后的正文 */
  body?: string;
  /** 官方链接 */
  href?: string;
  /** 时间参考 */
  timing?: string;
  /** 角标（如「必办」） */
  badge?: string;
  /** 归类分组 */
  group?: string;
}

const KIND_META: Record<PackKind, { label: string; color: string }> = {
  material: { label: '材料', color: '#4dabf7' },
  timeline: { label: '时间线', color: '#9d5cff' },
  template: { label: '模板', color: '#ff9f45' },
  link: { label: '官方链接', color: '#1b9aaa' },
  case: { label: '案例', color: '#3ddc84' },
  risk: { label: '风险提示', color: '#ff6b6b' },
  task: { label: '必办', color: '#ffd166' },
  tip: { label: '小贴士', color: '#c9a0ff' },
};

/** 5×5 像素图标（'#' 为实心点，'.' 为空）。 */
const KIND_ICON: Record<PackKind, string[]> = {
  // 单页
  material: ['####.', '#...#', '#...#', '#...#', '####.'],
  // 圆表
  timeline: ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  // 斜角笔
  template: ['...##', '..##.', '.##..', '##...', '##...'],
  // 地球
  link: ['.###.', '##.##', '#####', '##.##', '.###.'],
  // 双页
  case: ['####.', '#...#', '####.', '#...#', '####.'],
  // 警示三角
  risk: ['..#..', '.###.', '.###.', '#####', '#####'],
  // 对勾
  task: ['....#', '....#', '#...#', '.#.#.', '..#..'],
  // 灯泡
  tip: ['.###.', '#.#.#', '#.#.#', '.###.', '..#..'],
};

/** 像素图标渲染。 */
function PixelIcon({ kind, size = 14 }: { kind: PackKind; size?: number }) {
  const rows = KIND_ICON[kind];
  const color = KIND_META[kind].color;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rows.flatMap((row, y) =>
        row.split('').map((ch, x) =>
          ch === '#' ? (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color} />
          ) : null,
        ),
      )}
    </svg>
  );
}

/** 包内可见的格子数量上限（超出部分进抽屉）。 */
const VISIBLE_CELLS = 24;

/** 背包外壳 + 内嵌格子阵列。 */
function BackpackShell({
  items,
  selectedId,
  onSelect,
}: {
  items: PackItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const { L } = useLang();
  const total = items.length;
  const cap = total > 0 ? Math.min(1, total / VISIBLE_CELLS) : 0;
  const visible = items.slice(0, VISIBLE_CELLS);
  const overflow = total - visible.length;

  return (
    <div className="backpack__shell">
      <div className="backpack__stage">
        <svg
          viewBox="0 0 320 200"
          className="backpack__art"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {/* 背带 */}
          <rect x="52" y="2" width="10" height="30" fill="#5c3a1c" />
          <rect x="258" y="2" width="10" height="30" fill="#5c3a1c" />
          <rect x="55" y="5" width="4" height="24" fill="#8b5a2b" />
          <rect x="261" y="5" width="4" height="24" fill="#8b5a2b" />
          {/* 包身 */}
          <rect x="30" y="26" width="260" height="164" fill="#5c3a1c" />
          <rect x="34" y="30" width="252" height="156" fill="#8b5a2b" />
          <rect x="34" y="30" width="252" height="4" fill="#a9713c" />
          {/* 包内暗区（格子落在这里） */}
          <rect x="46" y="74" width="228" height="104" fill="#402812" />
          <rect x="46" y="74" width="228" height="3" fill="#2e1c0a" />
          {/* 翻盖 */}
          <rect x="30" y="26" width="260" height="42" fill="#c98a4b" />
          <rect x="30" y="26" width="260" height="4" fill="#e8b878" />
          <rect x="30" y="64" width="260" height="4" fill="#7a4c22" />
          {/* 扣带与扣子 */}
          <rect x="142" y="52" width="36" height="22" fill="#5c3a1c" />
          <rect x="150" y="58" width="20" height="12" fill="#ffd166" />
          <rect x="150" y="58" width="20" height="4" fill="#ffe6a3" />
          {/* 侧袋 */}
          <rect x="8" y="96" width="22" height="40" fill="#5c3a1c" />
          <rect x="8" y="96" width="22" height="4" fill="#8b5a2b" />
          <rect x="290" y="96" width="22" height="40" fill="#5c3a1c" />
          <rect x="290" y="96" width="22" height="4" fill="#8b5a2b" />
          {/* 底部包边 */}
          <rect x="34" y="176" width="252" height="10" fill="#5c3a1c" />
        </svg>

        {/* 包内格子：HTML 覆盖层，坐标与 SVG 内暗区严格对齐 */}
        <div className="backpack__slots" role="list" aria-label="背包格">
          {visible.map((it, idx) => {
            const meta = KIND_META[it.kind];
            const active = selectedId === it.id;
            return (
              <button
                key={it.id}
                type="button"
                role="listitem"
                className={`pack-slot${active ? ' is-active' : ''}`}
                style={{ ['--cell-accent' as string]: meta.color }}
                title={`${meta.label} · ${it.title}`}
                aria-pressed={active}
                onClick={() => onSelect(active ? '' : it.id)}
              >
                <span className="pack-slot__num">{idx + 1}</span>
                <span className="pack-slot__icon">
                  <PixelIcon kind={it.kind} />
                </span>
                {it.badge ? <span className="pack-slot__badge">{it.badge}</span> : null}
              </button>
            );
          })}
          {overflow > 0 ? (
            <div className="pack-slot pack-slot--more" title={`另有 ${overflow} 件在下方抽屉中`}>
              +{overflow}
            </div>
          ) : null}
        </div>
      </div>

      <div className="backpack__cap" aria-hidden="true">
        <span className="backpack__capfill" style={{ width: `${cap * 100}%` }} />
      </div>
      <div className="backpack__meta">
        <Mascot pose={total > 0 ? 'travelbag' : 'idle'} scale={2} />
        <span>
          {L('背包已收纳')} <strong>{total}</strong> {L('件')}
          {total > 0 ? `（${L('包内展示')} ${visible.length} ${L('格')}）` : ''}
        </span>
      </div>
    </div>
  );
}

export function Backpack({
  items,
  emptyHint = '完成问答并生成备忘录后，收纳的内容会出现在这里。',
  groupBy = true,
  defaultOpen = false,
}: {
  items: PackItem[];
  emptyHint?: string;
  groupBy?: boolean;
  defaultOpen?: boolean;
}) {
  const { L } = useLang();
  const [openId, setOpenId] = useState<string | null>(null);

  const groups = useMemo(() => {
    if (!groupBy) return [{ name: '', items }];
    const map = new Map<string, PackItem[]>();
    for (const it of items) {
      const key = it.group ?? KIND_META[it.kind].label;
      const list = map.get(key) ?? [];
      list.push(it);
      map.set(key, list);
    }
    return [...map.entries()].map(([name, list]) => ({ name, items: list }));
  }, [items, groupBy]);

  const selected = items.find((it) => it.id === openId) ?? null;

  if (items.length === 0) {
    return (
      <div className="backpack backpack--empty">
        <BackpackShell items={[]} selectedId={null} onSelect={() => {}} />
        <p className="backpack__empty">{emptyHint}</p>
      </div>
    );
  }

  return (
    <div className="backpack">
      <BackpackShell items={items} selectedId={openId} onSelect={(id) => setOpenId(id || null)} />

      {/* 图例：颜色对应物品类型 */}
      <ul className="backpack__legend" aria-label="背包格图例">
        {Object.entries(KIND_META).map(([kind, meta]) => (
          <li key={kind} style={{ ['--cell-accent' as string]: meta.color }}>
            <span className="backpack__legenddot" aria-hidden="true" />
            {meta.label}
          </li>
        ))}
      </ul>

      {/* 展开当前选中的格子 */}
      {selected ? (
        <article
          className="pack-detail"
          style={{ ['--cell-accent' as string]: KIND_META[selected.kind].color }}
        >
          <header className="pack-detail__head">
            <span className="pack-detail__icon" aria-hidden="true">
              <PixelIcon kind={selected.kind} size={16} />
            </span>
            <h4>{selected.title}</h4>
            <span className="pack-detail__kind">{KIND_META[selected.kind].label}</span>
            {selected.badge ? (
              <span className="pack-cell__badge">{selected.badge}</span>
            ) : null}
            <button
              type="button"
              className="pack-detail__close"
              onClick={() => setOpenId(null)}
              aria-label="收起这一格"
            >
              ×
            </button>
          </header>
          {selected.timing ? <p className="pack-detail__timing">{L('时间参考')}：{L(String(selected.timing))}</p> : null}
          {selected.summary ? <p className="pack-cell__summary">{selected.summary}</p> : null}
          {selected.body ? <p className="pack-cell__text">{selected.body}</p> : null}
          {selected.href ? (
            <a href={selected.href} target="_blank" rel="noopener noreferrer nofollow">
              打开官方页面 ↗
            </a>
          ) : null}
        </article>
      ) : (
        <p className="pack-hint">{L('点击背包里的任意一格，展开查看已收纳的具体内容。')}</p>
      )}

      <details className="backpack__drawer" open={defaultOpen}>
        <summary className="backpack__drawerhead">
          <span>{L('打开背包 · 查看全部已收纳内容')}</span>
          <span className="backpack__drawercount">{items.length} 件</span>
        </summary>

        <div className="backpack__grid">
          {groups.map((g) => (
            <section key={g.name || 'all'} className="backpack__group">
              {g.name ? <h4 className="backpack__groupname">{g.name}</h4> : null}
              <div className="backpack__cells">
                {g.items.map((it) => {
                  const meta = KIND_META[it.kind];
                  const open = openId === it.id;
                  return (
                    <details
                      key={it.id}
                      className={`pack-cell ${open ? 'is-open' : ''}`}
                      style={{ ['--cell-accent' as string]: meta.color }}
                      open={open}
                      onToggle={(e) => {
                        const target = e.currentTarget;
                        setOpenId(target.open ? it.id : null);
                      }}
                    >
                      <summary className="pack-cell__head">
                        <span className="pack-cell__glyph" aria-hidden="true">
                          <PixelIcon kind={it.kind} />
                        </span>
                        <span className="pack-cell__title">{it.title}</span>
                        {it.badge ? <span className="pack-cell__badge">{it.badge}</span> : null}
                      </summary>
                      <div className="pack-cell__body">
                        {it.summary ? <p className="pack-cell__summary">{it.summary}</p> : null}
                        {it.body ? <p className="pack-cell__text">{it.body}</p> : null}
                        {it.href ? (
                          <a href={it.href} target="_blank" rel="noopener noreferrer nofollow">
                            打开官方页面 ↗
                          </a>
                        ) : null}
                      </div>
                    </details>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </details>
    </div>
  );
}
