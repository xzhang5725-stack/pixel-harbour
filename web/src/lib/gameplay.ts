/** 可玩性扩展：每日签到、一次性小任务、场景收集，规则内防止刷分。 */
export interface GameplayState {
  /** 本地日期 YYYY-MM-DD */
  lastCheckIn: string;
  /** 已完成的一次性小任务 id */
  quests: string[];
  /** 已发现的彩蛋 id */
  eggs: string[];
  /** 像素场景已拾取的金币 id */
  coins: string[];
}

const KEY = 'pixelharbour:gameplay:v1';

export const EMPTY_GAMEPLAY: GameplayState = { lastCheckIn: '', quests: [], eggs: [], coins: [] };

export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadGameplay(): GameplayState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY_GAMEPLAY };
    const p = JSON.parse(raw) as Partial<GameplayState>;
    return {
      lastCheckIn: typeof p.lastCheckIn === 'string' ? p.lastCheckIn : '',
      quests: Array.isArray(p.quests) ? p.quests : [],
      eggs: Array.isArray(p.eggs) ? p.eggs : [],
      coins: Array.isArray(p.coins) ? p.coins : [],
    };
  } catch { return { ...EMPTY_GAMEPLAY }; }
}

export function saveGameplay(s: GameplayState): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 忽略 */ }
}

/** 签到：每天仅一次，返回是否真正发放奖励。 */
export function checkIn(s: GameplayState): { state: GameplayState; fresh: boolean } {
  const day = today();
  if (s.lastCheckIn === day) return { state: s, fresh: false };
  return { state: { ...s, lastCheckIn: day }, fresh: true };
}

/** 完成一次性小任务 / 彩蛋；重复调用不会重复给分。 */
export function completeOnce(s: GameplayState, id: string, kind: 'quest' | 'egg'): { state: GameplayState; fresh: boolean } {
  const list = kind === 'quest' ? s.quests : s.eggs;
  if (list.includes(id)) return { state: s, fresh: false };
  return {
    state: kind === 'quest' ? { ...s, quests: [...s.quests, id] } : { ...s, eggs: [...s.eggs, id] },
    fresh: true,
  };
}

/** 拾取金币；重复拾取不会重复计数。 */
export function collectCoin(s: GameplayState, id: string): { state: GameplayState; fresh: boolean } {
  if (s.coins.includes(id)) return { state: s, fresh: false };
  return { state: { ...s, coins: [...s.coins, id] }, fresh: true };
}

export const MINI_QUESTS = [
  { id: 'answer-one', xp: 10, zh: '回答第一道问题', en: 'Answer your first question' },
  { id: 'collect-three', xp: 15, zh: '收集三件材料', en: 'Collect three documents' },
  { id: 'visit-study', xp: 10, zh: '打开「找学校学习」', en: 'Open "Find a school"' },
] as const;
