/**
 * 成就与经验值系统（纯前端、本地持久化）。
 *
 * 设计目标：让「答题 → 收集材料 → 合成」这条链路有即时反馈，
 * 但所有奖励只存在本机，不影响任何线上数据，也不构成任何承诺。
 */

export interface Quest {
  xp: number;
  /** 已收集的物品 id */
  collected: string[];
  /** 已解锁成就 id */
  unlocked: string[];
  /** 是否已合成通关装备 */
  crafted: boolean;
  /** 已阅读的收纳物 id（用于 reader 成就，只计一次） */
  readIds: string[];
  /** 合成解锁的背景皮肤 id（默认只有 classic） */
  skins: string[];
  /** 合成解锁的刘看山换装 id */
  outfits: string[];
  /** 当前选中的背景皮肤 / 换装 */
  activeSkin: string;
  activeOutfit: string;
  /** 合成次数：每次合成解锁一套背景与一件换装 */
  craftCount: number;
}

export const QUEST_KEY = 'pixelharbour:quest:v1';

export const EMPTY_QUEST: Quest = {
  xp: 0, collected: [], unlocked: [], crafted: false, readIds: [],
  skins: ['classic'], outfits: ['classic'], activeSkin: 'classic', activeOutfit: 'classic', craftCount: 0,
};

/**
 * 合成可解锁的背景皮肤。
 * 每个皮肤不只是换渐变色，还带：色相（paper/accent）、像素纹理图案、装饰 emoji。
 * 这样切换时整页气质明显不同：白天港口 / 森林 / 海洋 / 黄昏 / 霓虹夜。
 */
export const SKINS = [
  {
    id: 'classic', name: '经典港口', en: 'Classic harbour',
    bg: 'linear-gradient(180deg,#ffe7bd 0%,#c8ecff 100%)',
    paper: '#fff8ec', ink: '#241a35', accent: '#2f9fb5',
    pattern: 'none', decor: '⚓', mood: 'warm',
  },
  {
    id: 'forest', name: '森林风光', en: 'Forest',
    bg: 'linear-gradient(180deg,#bfe3c0 0%,#4f8f5b 100%)',
    paper: '#f2faef', ink: '#1d3b22', accent: '#3f8f4f',
    pattern: 'repeating-linear-gradient(90deg,rgba(46,110,58,.10) 0 2px,transparent 2px 14px)',
    decor: '🌲', mood: 'cool',
  },
  {
    id: 'ocean', name: '海洋风光', en: 'Ocean',
    bg: 'linear-gradient(180deg,#bfe9ff 0%,#22689c 100%)',
    paper: '#eef8ff', ink: '#12324a', accent: '#1e7fb8',
    pattern: 'repeating-linear-gradient(0deg,rgba(30,127,184,.10) 0 2px,transparent 2px 12px)',
    decor: '🌊', mood: 'cool',
  },
  {
    id: 'sunset', name: '维港黄昏', en: 'Harbour sunset',
    bg: 'linear-gradient(180deg,#ffd08a 0%,#e86a86 55%,#7a3d8f 100%)',
    paper: '#fff3ea', ink: '#3d2233', accent: '#d4576f',
    pattern: 'repeating-linear-gradient(135deg,rgba(212,87,111,.10) 0 3px,transparent 3px 16px)',
    decor: '🌇', mood: 'warm',
  },
  {
    id: 'night', name: '霓虹夜色', en: 'Neon night',
    bg: 'linear-gradient(180deg,#3a2f6b 0%,#15102c 100%)',
    paper: '#f3eefa', ink: '#2b1b45', accent: '#8b5cf6',
    pattern: 'repeating-linear-gradient(45deg,rgba(192,132,252,.10) 0 2px,transparent 2px 18px)',
    decor: '🌃', mood: 'dark',
  },
] as const;

/** 皮肤是否属于深色系：面板与文字配色据此切换。 */
export function skinIsDark(id: string): boolean {
  return SKINS.find((s) => s.id === id)?.mood === 'dark';
}

/** 合成可解锁的刘看山换装（用 emoji 帽子/配饰叠加在官方形象上）。 */
export const OUTFITS = [
  { id: 'classic', name: '原版', en: 'Classic', icon: '' },
  { id: 'cap', name: '戴帽子', en: 'Cap', icon: '🧢' },
  { id: 'scarf', name: '戴围巾', en: 'Scarf', icon: '🧣' },
  { id: 'glasses', name: '戴眼镜', en: 'Glasses', icon: '👓' },
  { id: 'sunnies', name: '墨镜度假', en: 'Sunglasses', icon: '🕶️' },
] as const;

/** 等级表：xp 门槛与称号。 */
export const LEVELS = [
  { min: 0, title: '初到码头', en: 'NEWCOMER' },
  { min: 80, title: '问路新手', en: 'ASKER' },
  { min: 200, title: '材料猎手', en: 'COLLECTOR' },
  { min: 360, title: '通关熟手', en: 'RUNNER' },
  { min: 560, title: '港岛老手', en: 'VETERAN' },
  { min: 800, title: '落脚大师', en: 'MASTER' },
] as const;

export function levelOf(xp: number) {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (xp >= LEVELS[i]!.min) idx = i;
  }
  const cur = LEVELS[idx]!;
  const next = LEVELS[idx + 1];
  const span = next ? next.min - cur.min : 1;
  const done = next ? xp - cur.min : span;
  return {
    level: idx + 1,
    title: cur.title,
    en: cur.en,
    next: next?.title,
    progress: Math.max(0, Math.min(1, done / span)),
    toNext: next ? Math.max(0, next.min - xp) : 0,
  };
}

export interface AchievementDef {
  id: string;
  title: string;
  hint: string;
  /** 像素图标（5×5） */
  icon: string[];
  xp: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-island',
    title: '登岛第一步',
    hint: '选定第一座目的岛',
    icon: ['..#..', '.###.', '#####', '.###.', '..#..'],
    xp: 20,
  },
  {
    id: 'triple-line',
    title: '三线并行',
    hint: '同时选中学习、工作、旅游',
    icon: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    xp: 40,
  },
  {
    id: 'first-answer',
    title: '开口问路',
    hint: '回答第一道问题',
    icon: ['.###.', '#...#', '..#..', '#...#', '.###.'],
    xp: 15,
  },
  {
    id: 'all-answered',
    title: '问到底',
    hint: '把当前路径的问题全部答完',
    icon: ['#####', '#...#', '#.#.#', '#...#', '#####'],
    xp: 60,
  },
  {
    id: 'collector-5',
    title: '装包学徒',
    hint: '收集 5 件材料',
    icon: ['#####', '#.#.#', '#.#.#', '#.#.#', '#####'],
    xp: 30,
  },
  {
    id: 'collector-all',
    title: '行囊齐备',
    hint: '把全部「必办」材料装进背包',
    icon: ['#...#', '##.##', '#.#.#', '##.##', '#...#'],
    xp: 80,
  },
  {
    id: 'reader',
    title: '读过再说',
    hint: '展开阅读 6 件收纳物',
    icon: ['####.', '#...#', '####.', '#..#.', '####.'],
    xp: 25,
  },
  {
    id: 'zhida',
    title: '问过看山',
    hint: '用过一次知乎直答',
    icon: ['..#..', '.###.', '#####', '.###.', '..#..'],
    xp: 20,
  },
  {
    id: 'crafted',
    title: '通关装备',
    hint: '必办全齐后合成出「启航徽章」',
    icon: ['#.#.#', '.###.', '#####', '.###.', '#.#.#'],
    xp: 120,
  },
];

/** 依据通关状态与经验值推导已解锁的皮肤/换装；合成通关立即解锁第一套。 */
export function deriveUnlocks(q: Quest): { skins: string[]; outfits: string[] } {
  const skins = ['classic'];
  const outfits = ['classic'];
  if (q.crafted) { skins.push('forest'); outfits.push('cap'); }
  if (q.xp >= 200) { skins.push('ocean'); outfits.push('scarf'); }
  if (q.xp >= 360) { skins.push('sunset'); outfits.push('glasses'); }
  if (q.xp >= 560) { skins.push('night'); outfits.push('sunnies'); }
  return { skins, outfits };
}

export function loadQuest(): Quest {
  try {
    const raw = localStorage.getItem(QUEST_KEY);
    if (!raw) return { ...EMPTY_QUEST };
    const parsed = JSON.parse(raw) as Partial<Quest>;
    return {
      xp: Number(parsed.xp) || 0,
      collected: Array.isArray(parsed.collected) ? parsed.collected : [],
      unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : [],
      crafted: Boolean(parsed.crafted),
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      skins: Array.isArray(parsed.skins) && parsed.skins.length ? parsed.skins : ['classic'],
      outfits: Array.isArray(parsed.outfits) && parsed.outfits.length ? parsed.outfits : ['classic'],
      activeSkin: typeof parsed.activeSkin === 'string' ? parsed.activeSkin : 'classic',
      activeOutfit: typeof parsed.activeOutfit === 'string' ? parsed.activeOutfit : 'classic',
      craftCount: Number(parsed.craftCount) || 0,
    };
  } catch {
    return { ...EMPTY_QUEST };
  }
}

export function saveQuest(q: Quest): void {
  try {
    localStorage.setItem(QUEST_KEY, JSON.stringify(q));
  } catch {
    /* 隐私模式忽略 */
  }
}

/** 收集一件物品：返回新的 quest（不修改入参）。 */
export function collectItem(q: Quest, id: string): Quest {
  if (q.collected.includes(id)) return q;
  return { ...q, xp: q.xp + 15, collected: [...q.collected, id] };
}

/** 取出一件（放回待收集区）。 */
export function dropItem(q: Quest, id: string): Quest {
  if (!q.collected.includes(id)) return q;
  return { ...q, xp: Math.max(0, q.xp - 15), collected: q.collected.filter((x) => x !== id) };
}

/** 解锁成就；返回新状态与本次新解锁的成就（用于弹通知）。 */
export function unlock(q: Quest, id: string): { quest: Quest; fresh: AchievementDef | null } {
  if (q.unlocked.includes(id)) return { quest: q, fresh: null };
  const def = ACHIEUVEMENTS_MAP[id];
  if (!def) return { quest: q, fresh: null };
  return {
    quest: { ...q, unlocked: [...q.unlocked, id], xp: q.xp + def.xp },
    fresh: def,
  };
}

const ACHIEUVEMENTS_MAP: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
);

/** 成就定义查询。 */
export function achievementOf(id: string): AchievementDef | undefined {
  return ACHIEUVEMENTS_MAP[id];
}
