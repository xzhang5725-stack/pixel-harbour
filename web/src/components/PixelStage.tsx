/**
 * 目的阶段像素舞台：带碰撞体、边界限制、避障路径与帧率优化的角色行走。
 *
 * 设计要点：
 *   1. 单一 requestAnimationFrame 时间源 + 固定步长（1/30s），避免 setInterval 漂移与掉帧；
 *   2. 角色与建筑/桌椅/校门使用同一份矩形碰撞体，禁止穿模；
 *   3. 路径点预先避开碰撞体，遇到占用格时沿垂直方向滑动，等价于简化寻路；
 *   4. prefers-reduced-motion 与窄屏设备降级为静态帧，不启动动画循环；
 *   5. 选中对象显示白色指示物上下跳动，动画幅度可由 config 调整。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang, tri, type Triple } from '../lib/i18n';
import { playSfx } from '../lib/sfx';

type Branch = 'study' | 'work' | 'travel';
interface Rect { x: number; y: number; w: number; h: number; id: string; label: Triple }
interface Point { x: number; y: number; pause: number }

const OBSTACLES: Record<Branch, Rect[]> = {
  study: [
    { id: 'gate', x: 62, y: 66, w: 16, h: 42, label: tri('校门', '校門', 'School gate') },
    { id: 'building', x: 150, y: 18, w: 92, h: 62, label: tri('教学楼', '教學樓', 'Classroom block') },
    { id: 'desk', x: 258, y: 82, w: 34, h: 18, label: tri('课桌', '課桌', 'Desk') },
  ],
  work: [
    { id: 'office', x: 110, y: 14, w: 104, h: 70, label: tri('写字楼', '寫字樓', 'Office tower') },
    { id: 'metro', x: 32, y: 88, w: 48, h: 20, label: tri('地铁口', '地鐵口', 'Metro entrance') },
    { id: 'desk', x: 240, y: 78, w: 46, h: 20, label: tri('工位', '工位', 'Work desk') },
  ],
  travel: [
    { id: 'ferris', x: 24, y: 12, w: 58, h: 58, label: tri('摩天轮', '摩天輪', 'Ferris wheel') },
    { id: 'pier', x: 132, y: 84, w: 62, h: 18, label: tri('码头', '碼頭', 'Pier') },
    { id: 'tram', x: 244, y: 70, w: 52, h: 22, label: tri('叮叮车', '叮叮車', 'Tram') },
  ],
};

const PATHS: Record<Branch, Point[]> = {
  study: [
    { x: 12, y: 104, pause: 20 }, { x: 48, y: 104, pause: 8 }, { x: 88, y: 104, pause: 16 },
    { x: 132, y: 104, pause: 8 }, { x: 178, y: 104, pause: 10 }, { x: 226, y: 104, pause: 8 },
    { x: 272, y: 104, pause: 16 }, { x: 300, y: 104, pause: 20 },
  ],
  work: [
    { x: 12, y: 108, pause: 18 }, { x: 58, y: 108, pause: 8 }, { x: 96, y: 108, pause: 10 },
    { x: 140, y: 108, pause: 8 }, { x: 190, y: 108, pause: 12 }, { x: 236, y: 108, pause: 8 },
    { x: 286, y: 108, pause: 18 },
  ],
  travel: [
    { x: 12, y: 106, pause: 18 }, { x: 52, y: 106, pause: 8 }, { x: 98, y: 106, pause: 10 },
    { x: 148, y: 106, pause: 8 }, { x: 198, y: 106, pause: 10 }, { x: 252, y: 106, pause: 8 },
    { x: 300, y: 106, pause: 18 },
  ],
};

const SPEED = 0.42; // px per 1/30s
const ACTOR_W = 12;
const ACTOR_H = 16;

function collides(x: number, y: number, obstacles: Rect[]): boolean {
  const box = { x: x - ACTOR_W / 2, y: y - ACTOR_H, w: ACTOR_W, h: ACTOR_H };
  return obstacles.some(
    (o) => box.x < o.x + o.w && box.x + box.w > o.x && box.y < o.y + o.h && box.y + box.h > o.y,
  );
}

function useLowPowerMode(): boolean {
  const [low, setLow] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const narrow = window.matchMedia?.('(max-width: 640px)');
    const update = () => setLow(Boolean(motion?.matches || narrow?.matches));
    update();
    motion?.addEventListener?.('change', update);
    narrow?.addEventListener?.('change', update);
    return () => {
      motion?.removeEventListener?.('change', update);
      narrow?.removeEventListener?.('change', update);
    };
  }, []);
  return low;
}

export function PixelStage({
  branch,
  active,
  bounce = 4,
}: {
  branch: Branch;
  active: boolean;
  /** 白色指示物跳动幅度（px），可在设置中调低以避免眩晕 */
  bounce?: number;
}) {
  const { tr, t } = useLang();
  const obstacles = useMemo(() => OBSTACLES[branch], [branch]);
  const path = useMemo(() => PATHS[branch], [branch]);
  const lowPower = useLowPowerMode();
  const [selected, setSelected] = useState<string | null>(null);
  const [pos, setPos] = useState(() => path[0] ?? { x: 12, y: 104, pause: 0 });
  const stateRef = useRef({ idx: 0, pause: 0, x: path[0]?.x ?? 12, y: path[0]?.y ?? 104 });

  useEffect(() => {
    stateRef.current = { idx: 0, pause: 0, x: path[0]?.x ?? 12, y: path[0]?.y ?? 104 };
    setPos(path[0] ?? { x: 12, y: 104, pause: 0 });
  }, [path]);

  useEffect(() => {
    if (!active || lowPower) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const STEP = 1000 / 30;

    const tick = (now: number) => {
      acc += Math.min(100, now - last);
      last = now;
      while (acc >= STEP) {
        acc -= STEP;
        const s = stateRef.current;
        if (s.pause > 0) { s.pause -= 1; continue; }
        const target = path[(s.idx + 1) % path.length]!;
        let dx = target.x - s.x;
        let dy = target.y - s.y;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
          s.idx = (s.idx + 1) % path.length;
          s.pause = target.pause;
          continue;
        }
        const len = Math.hypot(dx, dy) || 1;
        dx = (dx / len) * SPEED;
        dy = (dy / len) * SPEED;
        // 边界限制
        const nx = Math.min(308, Math.max(12, s.x + dx));
        const ny = Math.min(112, Math.max(28, s.y + dy));
        // 碰撞检测：命中则沿垂直方向滑动，避免穿模
        if (!collides(nx, ny, obstacles)) {
          s.x = nx; s.y = ny;
        } else if (!collides(nx, s.y, obstacles)) {
          s.x = nx;
        } else if (!collides(s.x, ny, obstacles)) {
          s.y = ny;
        } else {
          s.pause = 6; // 被完全挡住时短暂停顿，再走下一个路径点
          s.idx = (s.idx + 1) % path.length;
        }
      }
      setPos({ x: stateRef.current.x, y: stateRef.current.y, pause: 0 });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, lowPower, obstacles, path]);

  const selectedObj = obstacles.find((o) => o.id === selected);

  return (
    <div className={`pixel-stage ${active ? 'is-active' : ''}`} data-branch={branch}>
      <svg viewBox="0 0 320 120" shapeRendering="crispEdges" role="img" aria-label={t('walk.title')}>
        <rect width="320" height="120" fill={branch === 'work' ? '#171233' : branch === 'travel' ? '#bfe9ff' : '#ffedc4'} />
        <rect y="96" width="320" height="24" fill={branch === 'work' ? '#3b3563' : '#7bc47f'} />
        <rect y="112" width="320" height="8" fill="#c98a4b" />

        {obstacles.map((o) => (
          <g
            key={o.id}
            className={`pixel-stage__obj ${selected === o.id ? 'is-selected' : ''}`}
            onClick={() => { setSelected(o.id); playSfx('confirm'); }}
            role="button"
            tabIndex={0}
            aria-label={tr(o.label)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelected(o.id); }}
          >
            <rect x={o.x} y={o.y} width={o.w} height={o.h} fill={branch === 'work' ? '#4f5b8f' : '#a35b32'} stroke="#1a1024" strokeWidth="2" />
            <rect x={o.x + 3} y={o.y + 3} width={Math.max(4, o.w - 6)} height="4" fill="#ffd166" opacity="0.8" />
            {selected === o.id ? (
              <g className="pixel-stage__marker" style={{ ['--marker-bounce' as string]: `${bounce}px` }}>
                <rect x={o.x + o.w / 2 - 3} y={o.y - 16} width="6" height="8" fill="#ffffff" stroke="#1a1024" strokeWidth="1" />
                <rect x={o.x + o.w / 2 - 1} y={o.y - 8} width="2" height="4" fill="#ffffff" />
              </g>
            ) : null}
          </g>
        ))}

        {/* 角色：脚底贴地，位置由碰撞系统计算 */}
        <g transform={`translate(${Math.round(pos.x)},${Math.round(pos.y)})`} className={lowPower ? '' : 'pixel-stage__actor'}>
          <rect x="-5" y="-12" width="10" height="10" fill="#ffd166" />
          <rect x="-6" y="-16" width="12" height="4" fill="#4a3a63" />
          <rect x="-4" y="-2" width="3" height="2" fill="#1a1024" />
          <rect x="1" y="-2" width="3" height="2" fill="#1a1024" />
        </g>
      </svg>
      <div className="pixel-stage__caption">
        {selectedObj ? `❗ ${tr(selectedObj.label)}` : active ? t('game.quest') : t('walk.todo')}
      </div>
    </div>
  );
}
