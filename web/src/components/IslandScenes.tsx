/**
 * 像素港 — 岛屿场景素材（原创像素美术）。
 *
 * 三条来港路径使用**完全不同的景观**：
 *   学习岛 = 晨光 · 校园（钟楼 / 图书馆 / 学位帽 / 书本雕塑）
 *   工作岛 = 夜色 · 写字楼（玻璃幕墙 / 霓虹招牌 / 吊机 / 集装箱）
 *   旅游岛 = 白昼 · 港湾（摩天轮 / 港式招牌 / 叮叮车 / 棕榈）
 *
 * 全部图形由 rect/path 以 crispEdges 渲染，不引用任何外部图片。
 */

interface SceneProps {
  /** 是否为当前选中状态 */
  active?: boolean;
  className?: string;
  /** 无障碍描述 */
  label?: string;
}

const VB = '0 0 160 90';

/** 像素太阳（阶梯圆形）。 */
function PixelSun({ x, y, r = 9, fill = '#ffd166' }: { x: number; y: number; r?: number; fill?: string }) {
  return (
    <g fill={fill}>
      <rect x={x - r + 3} y={y - r} width={r * 2 - 6} height={2} />
      <rect x={x - r} y={y - r + 3} width={2} height={r * 2 - 6} />
      <rect x={x + r - 2} y={y - r + 3} width={2} height={r * 2 - 6} />
      <rect x={x - r + 3} y={y + r - 2} width={r * 2 - 6} height={2} />
    </g>
  );
}

/** 像素云。 */
function PixelCloud({ x, y, s = 1, fill = '#fff8ec' }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g fill={fill}>
      <rect x={x} y={y} width={10 * s} height={3 * s} />
      <rect x={x + 2 * s} y={y - 3 * s} width={6 * s} height={3 * s} />
      <rect x={x + 4 * s} y={y - 5 * s} width={3 * s} height={2 * s} />
    </g>
  );
}

/** 像素树（树干 + 三层树冠）。 */
function PixelTree({
  x,
  y,
  s = 1,
  leaf = '#3ddc84',
  dark = '#2bbd6d',
}: {
  x: number;
  y: number;
  s?: number;
  leaf?: string;
  dark?: string;
}) {
  return (
    <g>
      <rect x={x + 3 * s} y={y + 6 * s} width={2 * s} height={5 * s} fill="#6b4423" />
      <rect x={x} y={y + 2 * s} width={8 * s} height={4 * s} fill={dark} />
      <rect x={x + 2 * s} y={y} width={4 * s} height={2 * s} fill={dark} />
      <rect x={x + 1 * s} y={y + 3 * s} width={6 * s} height={3 * s} fill={leaf} />
      <rect x={x + 2 * s} y={y + 1 * s} width={4 * s} height={2 * s} fill={leaf} />
    </g>
  );
}

/** 像素棕榈树（旅游岛用）。 */
function PixelPalm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g>
      <rect x={x + 3 * s} y={y + 4 * s} width={2 * s} height={8 * s} fill="#a9713c" />
      <rect x={x} y={y + 2 * s} width={8 * s} height={2 * s} fill="#2bbd6d" />
      <rect x={x + 2 * s} y={y} width={4 * s} height={2 * s} fill="#3ddc84" />
      <rect x={x} y={y + 4 * s} width={3 * s} height={2 * s} fill="#3ddc84" />
      <rect x={x + 5 * s} y={y + 4 * s} width={3 * s} height={2 * s} fill="#3ddc84" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// 学习岛 · 晨光校园
// ---------------------------------------------------------------------------
export function StudyScene({ active, className, label }: SceneProps) {
  return (
    <svg
      className={className}
      viewBox={VB}
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={label ?? '学习岛：晨光中的校园与钟楼'}
      shapeRendering="crispEdges"
      data-scene="study"
      data-active={active ? '1' : '0'}
    >
      {/* 天空：晨光三段渐变 */}
      <rect x="0" y="0" width="160" height="26" fill="#ffb26b" />
      <rect x="0" y="26" width="160" height="18" fill="#ffc178" />
      <rect x="0" y="44" width="160" height="20" fill="#ffd166" />
      <PixelSun x={124} y={20} r={10} fill="#fff6ec" />
      <PixelCloud x={16} y={14} s={1} />
      <PixelCloud x={54} y={8} s={1} />
      <PixelCloud x={100} y={30} s={1} />

      {/* 远山 */}
      <path d="M0 62 L18 44 L34 62 Z" fill="#8f6bb5" />
      <path d="M24 62 L46 40 L68 62 Z" fill="#7a5aa3" />
      <path d="M120 62 L142 42 L160 62 Z" fill="#8f6bb5" />

      {/* 主教学楼：红砖 + 白窗 + 钟楼 */}
      <rect x="40" y="38" width="56" height="28" fill="#c8543f" />
      <rect x="40" y="38" width="56" height="3" fill="#8f3a2b" />
      <rect x="58" y="24" width="20" height="14" fill="#a8412f" />
      <path d="M56 24 L68 12 L80 24 Z" fill="#6b4423" />
      <rect x="64" y="15" width="8" height="7" fill="#fff6ec" />
      <rect x="66" y="17" width="4" height="3" fill="#241a35" />
      {/* 窗格 */}
      {[46, 54, 78, 86].map((wx) =>
        [46, 56].map((wy) => (
          <rect key={`${wx}-${wy}`} x={wx} y={wy} width="6" height="6" fill="#fff6ec" />
        )),
      )}
      <rect x="64" y="54" width="8" height="12" fill="#6b4423" />

      {/* 图书馆（青绿圆顶） */}
      <rect x="106" y="44" width="38" height="22" fill="#d9c8a8" />
      <path d="M106 44 L125 30 L144 44 Z" fill="#1b9aaa" />
      <rect x="122" y="30" width="6" height="14" fill="#0d6b7a" />
      {[110, 118, 132, 138].map((wx) => (
        <rect key={wx} x={wx} y="50" width="5" height="7" fill="#4dabf7" />
      ))}

      {/* 书本雕塑 */}
      <g>
        <rect x="18" y="60" width="18" height="3" fill="#ff9f45" />
        <rect x="20" y="57" width="14" height="3" fill="#ff6b6b" />
        <rect x="18" y="63" width="18" height="3" fill="#4dabf7" />
      </g>

      {/* 学位帽（悬浮） */}
      <g fill="#241a35">
        <rect x="62" y="6" width="16" height="4" />
        <rect x="66" y="10" width="8" height="4" />
        <rect x="79" y="7" width="2" height="6" />
        <rect x="81" y="12" width="3" height="2" />
      </g>

      {/* 草地 */}
      <rect x="0" y="66" width="160" height="24" fill="#3ddc84" />
      <rect x="0" y="66" width="160" height="3" fill="#2bbd6d" />
      <rect x="6" y="74" width="8" height="2" fill="#2bbd6d" />
      <rect x="96" y="78" width="10" height="2" fill="#2bbd6d" />
      <rect x="138" y="72" width="7" height="2" fill="#2bbd6d" />

      <PixelTree x={6} y={50} s={1} />
      <PixelTree x={148} y={52} s={1} />
      <PixelTree x={88} y={58} s={1} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// 工作岛 · 夜色写字楼
// ---------------------------------------------------------------------------
export function WorkScene({ active, className, label }: SceneProps) {
  return (
    <svg
      className={className}
      viewBox={VB}
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={label ?? '工作岛：夜色中的写字楼与霓虹招牌'}
      shapeRendering="crispEdges"
      data-scene="work"
      data-active={active ? '1' : '0'}
    >
      {/* 夜空 */}
      <rect x="0" y="0" width="160" height="34" fill="#241a35" />
      <rect x="0" y="34" width="160" height="22" fill="#3b1f4e" />
      <rect x="0" y="56" width="160" height="12" fill="#54307a" />
      {/* 星 */}
      <g fill="#fff8ec">
        <rect x="12" y="8" width="2" height="2" />
        <rect x="34" y="18" width="2" height="2" />
        <rect x="70" y="6" width="2" height="2" />
        <rect x="104" y="16" width="2" height="2" />
        <rect x="146" y="10" width="2" height="2" />
        <rect x="88" y="26" width="2" height="2" />
      </g>
      {/* 月亮 */}
      <PixelSun x={138} y={22} r={8} fill="#ffe9a8" />

      {/* 远景楼群 */}
      <rect x="0" y="44" width="26" height="24" fill="#2b1d3d" />
      <rect x="22" y="38" width="20" height="30" fill="#33234a" />
      <rect x="118" y="40" width="22" height="28" fill="#2b1d3d" />
      <rect x="136" y="48" width="24" height="20" fill="#33234a" />

      {/* 主写字楼（玻璃幕墙） */}
      <rect x="44" y="18" width="48" height="50" fill="#2f4a6b" />
      <rect x="44" y="18" width="48" height="3" fill="#4dabf7" />
      {/* 窗格灯光 */}
      <g fill="#ffd166">
        <rect x="49" y="26" width="5" height="5" />
        <rect x="59" y="26" width="5" height="5" />
        <rect x="81" y="26" width="5" height="5" />
        <rect x="49" y="38" width="5" height="5" />
        <rect x="69" y="38" width="5" height="5" />
        <rect x="81" y="38" width="5" height="5" />
        <rect x="59" y="50" width="5" height="5" />
        <rect x="81" y="50" width="5" height="5" />
      </g>
      <g fill="#3ddc84">
        <rect x="69" y="26" width="5" height="5" />
        <rect x="59" y="38" width="5" height="5" />
      </g>
      <rect x="44" y="62" width="48" height="6" fill="#4dabf7" />

      {/* 霓虹招牌（竖排） */}
      <g>
        <rect x="102" y="22" width="12" height="30" fill="#2b1d3d" />
        <rect x="104" y="24" width="8" height="26" fill="#ff6b6b" />
        <g fill="#fff6ec">
          <rect x="106" y="27" width="4" height="4" />
          <rect x="106" y="33" width="4" height="4" />
          <rect x="106" y="39" width="4" height="4" />
          <rect x="106" y="45" width="4" height="3" />
        </g>
      </g>
      {/* 青色横招牌 */}
      <rect x="0" y="30" width="26" height="6" fill="#1b9aaa" />
      <g fill="#fff6ec">
        <rect x="4" y="31" width="4" height="4" />
        <rect x="11" y="31" width="4" height="4" />
        <rect x="18" y="31" width="4" height="4" />
      </g>

      {/* 塔吊 */}
      <g fill="#ffd166">
        <rect x="124" y="34" width="2" height="34" />
        <rect x="104" y="32" width="34" height="2" />
        <rect x="104" y="40" width="2" height="6" />
        <rect x="126" y="34" width="8" height="6" />
      </g>

      {/* 集装箱 */}
      <rect x="8" y="60" width="22" height="8" fill="#ff6b6b" />
      <rect x="8" y="60" width="22" height="2" fill="#c94b4b" />
      <rect x="12" y="68" width="22" height="8" fill="#4dabf7" />
      <rect x="12" y="68" width="22" height="2" fill="#3a86c8" />

      {/* 地面 */}
      <rect x="0" y="76" width="160" height="14" fill="#5b4a6b" />
      <rect x="0" y="76" width="160" height="2" fill="#7a6b8f" />
      <g fill="#ffd166">
        <rect x="14" y="80" width="8" height="2" />
        <rect x="58" y="80" width="8" height="2" />
        <rect x="104" y="80" width="8" height="2" />
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// 旅游岛 · 白昼港湾
// ---------------------------------------------------------------------------
export function TravelScene({ active, className, label }: SceneProps) {
  return (
    <svg
      className={className}
      viewBox={VB}
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={label ?? '旅游岛：白昼的维港、摩天轮与叮叮车'}
      shapeRendering="crispEdges"
      data-scene="travel"
      data-active={active ? '1' : '0'}
    >
      {/* 晴空 */}
      <rect x="0" y="0" width="160" height="30" fill="#7fd6f5" />
      <rect x="0" y="30" width="160" height="14" fill="#a9e6f7" />
      <PixelSun x={22} y={16} r={9} fill="#ffd166" />
      <PixelCloud x={62} y={12} s={1} />
      <PixelCloud x={116} y={22} s={1} />
      <PixelCloud x={18} y={34} s={1} />

      {/* 远山与城市天际线 */}
      <path d="M0 56 L20 34 L40 56 Z" fill="#4a9d7f" />
      <path d="M32 56 L52 38 L72 56 Z" fill="#3f8a70" />
      <g fill="#6b8fa8">
        <rect x="76" y="42" width="8" height="14" />
        <rect x="86" y="36" width="10" height="20" />
        <rect x="98" y="44" width="7" height="12" />
      </g>

      {/* 摩天轮 */}
      <g>
        <circle cx="120" cy="32" r="20" fill="none" stroke="#ff6b6b" strokeWidth="3" />
        <circle cx="120" cy="32" r="13" fill="none" stroke="#ffd166" strokeWidth="2" />
        <g stroke="#fff6ec" strokeWidth="2">
          <rect x="119" y="13" width="2" height="38" />
          <rect x="101" y="31" width="38" height="2" />
        </g>
        <g fill="#1b9aaa">
          <rect x="117" y="10" width="6" height="6" />
          <rect x="137" y="29" width="6" height="6" />
          <rect x="117" y="48" width="6" height="6" />
          <rect x="97" y="29" width="6" height="6" />
        </g>
        <rect x="118" y="50" width="4" height="14" fill="#8f6bb5" />
      </g>

      {/* 港式竖招牌 */}
      <g>
        <rect x="62" y="28" width="11" height="28" fill="#8f3a2b" />
        <rect x="63" y="29" width="9" height="26" fill="#ff9f45" />
        <g fill="#fff6ec">
          <rect x="65" y="31" width="5" height="4" />
          <rect x="65" y="37" width="5" height="4" />
          <rect x="65" y="43" width="5" height="4" />
          <rect x="65" y="49" width="5" height="4" />
        </g>
      </g>

      {/* 叮叮车 */}
      <g>
        <rect x="14" y="42" width="36" height="14" fill="#ff6b6b" />
        <rect x="14" y="42" width="36" height="2" fill="#c94b4b" />
        <rect x="18" y="45" width="12" height="7" fill="#a9e6f7" />
        <rect x="34" y="45" width="12" height="7" fill="#a9e6f7" />
        <rect x="12" y="56" width="40" height="3" fill="#6b4423" />
        <g fill="#241a35">
          <rect x="17" y="59" width="6" height="6" />
          <rect x="41" y="59" width="6" height="6" />
        </g>
      </g>

      {/* 海面 */}
      <rect x="0" y="60" width="160" height="12" fill="#1b9aaa" />
      <rect x="0" y="60" width="160" height="2" fill="#0d6b7a" />
      <g fill="#7fd6f5">
        <rect x="10" y="64" width="16" height="2" />
        <rect x="44" y="67" width="22" height="2" />
        <rect x="96" y="64" width="14" height="2" />
        <rect x="130" y="68" width="18" height="2" />
      </g>

      {/* 码头 */}
      <rect x="0" y="72" width="160" height="18" fill="#d9a066" />
      <rect x="0" y="72" width="160" height="3" fill="#a9713c" />
      <g fill="#8b5a2b">
        <rect x="8" y="78" width="4" height="12" />
        <rect x="72" y="78" width="4" height="12" />
        <rect x="136" y="78" width="4" height="12" />
      </g>

      <PixelPalm x={56} y={56} s={1} />
      <PixelPalm x={146} y={58} s={1} />
    </svg>
  );
}

/** 按分支 id 取对应场景。 */
export function IslandScene({
  branch,
  active,
  className,
}: {
  branch: 'study' | 'work' | 'travel';
  active?: boolean;
  className?: string;
}) {
  if (branch === 'study') return <StudyScene active={active} className={className} />;
  if (branch === 'work') return <WorkScene active={active} className={className} />;
  return <TravelScene active={active} className={className} />;
}
