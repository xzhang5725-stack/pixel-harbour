/**
 * 岛屿场景动画：单一时间源驱动字幕与角色姿态，避免两个 interval 不同步。
 * 减少动态效果或窄屏时停止计时器，避免持续 setState。
 */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Mascot } from './Mascot';

export type SceneBranch = 'study' | 'work' | 'travel';
type Pose = 'walk' | 'book' | 'operate' | 'camera' | 'celebrate' | 'phone';

export const TIMELINES: Record<SceneBranch, { at: number; label: string; pose: Pose }[]> = {
  study: [
    { at: 0, label: '出门 · 去学校', pose: 'walk' },
    { at: 0.3, label: '进校门 · 上课', pose: 'book' },
    { at: 0.6, label: '下课 · 图书馆', pose: 'book' },
    { at: 0.85, label: '回家 · 今天学到不少', pose: 'celebrate' },
  ],
  work: [
    { at: 0, label: '坐地铁 · 去上班', pose: 'walk' },
    { at: 0.3, label: '到写字楼 · 开工', pose: 'operate' },
    { at: 0.6, label: '加班 · 灯还亮着', pose: 'operate' },
    { at: 0.85, label: '下班 · 领到工资', pose: 'celebrate' },
  ],
  travel: [
    { at: 0, label: '出发 · 去口岸', pose: 'walk' },
    { at: 0.3, label: '到景点 · 打卡', pose: 'camera' },
    { at: 0.6, label: '转场 · 下一站', pose: 'walk' },
    { at: 0.85, label: '返程 · 相册满了', pose: 'celebrate' },
  ],
};

const CYCLE: Record<SceneBranch, number> = { study: 18, work: 20, travel: 16 };
const PhaseContext = createContext<number>(0);

export function AnimatedScene({
  branch, children, className,
}: { branch: SceneBranch; children: ReactNode; className?: string }) {
  const [phase, setPhase] = useState(0);
  const nodes = TIMELINES[branch];
  const cycleMs = CYCLE[branch] * 1000;

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const narrow = window.matchMedia?.('(max-width: 640px)')?.matches;
    if (reduced || narrow) return;
    // 按 TIMELINES.at 的时间点切换，而不是等分周期
    const marks = nodes.map((n) => Math.round(n.at * cycleMs));
    let t = 0;
    const id = window.setInterval(() => {
      t = (t + 250) % cycleMs;
      let next = 0;
      marks.forEach((m, i) => { if (t >= m) next = i; });
      setPhase((p) => (p === next ? p : next));
    }, 250);
    return () => window.clearInterval(id);
  }, [cycleMs, nodes]);

  const current = nodes[phase] ?? nodes[0]!;
  const value = useMemo(() => phase, [phase]);

  return (
    <PhaseContext.Provider value={value}>
      <div className={`anim-scene anim-scene--${branch} ${className ?? ''}`} data-phase={phase}>
        {children}
        <div className="anim-scene__caption" aria-live="polite">
          <span className="anim-scene__dot" aria-hidden="true" />
          {current.label}
        </div>
      </div>
    </PhaseContext.Provider>
  );
}

/** 场景里的角色：姿态与字幕共用同一个 phase。 */
export function SceneActor({ branch }: { branch: SceneBranch }) {
  const phase = useContext(PhaseContext);
  const pose = TIMELINES[branch][phase]?.pose ?? 'walk';
  return (
    <span className={`anim-actor anim-actor--${branch}`} aria-hidden="true">
      <Mascot pose={pose} scale={2} />
    </span>
  );
}

export function StudyProps() {
  return <><span className="prop prop--schoolgate" aria-hidden="true" /><span className="prop prop--windowlights" aria-hidden="true" /><span className="prop prop--bookfloat" aria-hidden="true" /><span className="prop prop--clock" aria-hidden="true" /></>;
}
export function WorkProps() {
  return <><span className="prop prop--officelights" aria-hidden="true" /><span className="prop prop--neon" aria-hidden="true" /><span className="prop prop--metro" aria-hidden="true" /><span className="prop prop--coinfly" aria-hidden="true" /></>;
}
export function TravelProps() {
  return <><span className="prop prop--ferris" aria-hidden="true" /><span className="prop prop--flash" aria-hidden="true" /><span className="prop prop--ferry" aria-hidden="true" /><span className="prop prop--wave" aria-hidden="true" /></>;
}
