/**
 * 必办清单（Must-do checklist）——独立于背包收集玩法。
 *
 * 设计依据：第二轮严格体验报告第八章。
 *   - 只列 type === 'must' 的条目；建议 / 避坑 / 官方入口不进入清单；
 *   - 勾选后划掉但保留原位，记录完成日期，5 秒内可撤销；
 *   - 清单状态与结果页标题、步行进度、XP 共用同一数据源（本模块导出的统计函数）。
 *
 * 所有条目都是「导航与准备参考」，不承诺任何办理结果；官方链接以机构最新公告为准。
 */
import type { Branch } from '../machine/flowMachine';

export type MustDoType = 'must' | 'advice' | 'pitfall' | 'official';

export interface MustDoItem {
  id: string;
  title: string;
  /** 报告要求：must | advice | pitfall | official，只有 must 进入清单 */
  type: MustDoType;
  officialUrl?: string;
  /** 建议办理窗口（相对描述，非承诺） */
  deadline?: string;
  /** 预计耗时 */
  duration?: string;
  note?: string;
  source: 'official' | 'editorial';
  branch: Branch;
}

export interface MustDoState {
  done: Record<string, string>;
}

export const MUSTDO_KEY = 'pixelharbour:mustdo:v1';

/** 学习路径：报告 8.3 示例 + 官方入口。 */
const STUDY_ITEMS: MustDoItem[] = [
  { id: 'study-identity', title: '确认内地生 / 国际生 / 交换生身份', type: 'must', deadline: '决定申请方案前', duration: '1 天', note: '身份不同，签注与材料完全不同', source: 'editorial', branch: 'study' },
  { id: 'study-academic', title: '准备学历与成绩材料', type: 'must', deadline: '递交申请前', duration: '1–2 周', note: '需按院校要求翻译与公证', source: 'editorial', branch: 'study' },
  { id: 'study-visa', title: '递交学生签证申请', type: 'must', deadline: '获录取后尽快', duration: '4–8 周', officialUrl: 'https://www.immd.gov.hk/', source: 'official', branch: 'study' },
  { id: 'study-permit', title: '办理港澳通行证及签注', type: 'must', deadline: '出发前 1 个月', duration: '7–10 个工作日', officialUrl: 'https://s.nia.gov.cn/', source: 'official', branch: 'study' },
  { id: 'study-insurance', title: '购买在港医疗保险', type: 'must', deadline: '赴港前', duration: '1 天', source: 'editorial', branch: 'study' },
  { id: 'study-arrival', title: '预约入境与院校报到', type: 'must', deadline: '开学前 1–2 周', duration: '1 天', officialUrl: 'https://www.immd.gov.hk/', source: 'official', branch: 'study' },
  { id: 'study-ielts', title: '确认语言成绩有效期（雅思 / 托福）', type: 'advice', deadline: '递交申请前', duration: '1 天', source: 'editorial', branch: 'study' },
  { id: 'study-agent-fee', title: '警惕中介费退费陷阱，优先自行申请', type: 'pitfall', note: '一切以院校与入境处官方公告为准', source: 'editorial', branch: 'study' },
];

/** 工作路径。 */
const WORK_ITEMS: MustDoItem[] = [
  { id: 'work-route', title: '确认签证路径（IANG / 高才通 / 一般就业政策）', type: 'must', deadline: '投递前', duration: '1–2 天', officialUrl: 'https://www.immd.gov.hk/', note: '路径决定后续全部材料', source: 'official', branch: 'work' },
  { id: 'work-proof', title: '准备学历与工作证明', type: 'must', deadline: '递交申请前', duration: '1–2 周', source: 'editorial', branch: 'work' },
  { id: 'work-apply', title: '递交工作签证申请', type: 'must', deadline: '获聘后尽快', duration: '4–8 周', officialUrl: 'https://www.immd.gov.hk/', source: 'official', branch: 'work' },
  { id: 'work-permit', title: '办理港澳通行证及签注', type: 'must', deadline: '出发前 1 个月', duration: '7–10 个工作日', officialUrl: 'https://s.nia.gov.cn/', source: 'official', branch: 'work' },
  { id: 'work-entry', title: '预约入境', type: 'must', deadline: '获批后', duration: '1 天', officialUrl: 'https://www.immd.gov.hk/', source: 'official', branch: 'work' },
  { id: 'work-idcard', title: '办理香港身份证', type: 'must', deadline: '抵港后 30 天内', duration: '预约 + 到场', officialUrl: 'https://www.immd.gov.hk/', note: '各办事处配额制，须先预约', source: 'official', branch: 'work' },
  { id: 'work-risk-high', title: '「包过」「保证获批」类中介风险', type: 'pitfall', note: '高风险：不要为承诺付费', source: 'editorial', branch: 'work' },
  { id: 'work-risk-fee', title: '中介费用与退费陷阱', type: 'pitfall', note: '一切以官方实时信息为准', source: 'editorial', branch: 'work' },
];

/** 旅游路径。 */
const TRAVEL_ITEMS: MustDoItem[] = [
  { id: 'travel-permit', title: '港澳通行证', type: 'must', deadline: '出发前 1 个月', duration: '7–10 个工作日', officialUrl: 'https://s.nia.gov.cn/', source: 'official', branch: 'travel' },
  { id: 'travel-endorsement', title: '有效签注', type: 'must', deadline: '出发前', duration: '随通行证办理', officialUrl: 'https://s.nia.gov.cn/', source: 'official', branch: 'travel' },
  { id: 'travel-booking', title: '订票与住宿', type: 'must', deadline: '出发前 2 周', duration: '1 天', source: 'editorial', branch: 'travel' },
  { id: 'travel-payment', title: '支付准备（现金 / 八达通）', type: 'must', deadline: '出发前', duration: '1 天', note: '小店与交通可能只收现金或八达通', source: 'editorial', branch: 'travel' },
  { id: 'travel-port', title: '口岸与交通确认', type: 'must', deadline: '出发前 1 天', duration: '10 分钟', source: 'editorial', branch: 'travel' },
  { id: 'travel-advice', title: '避开口岸高峰时段', type: 'advice', note: '节假日与周末上午排队较长', source: 'editorial', branch: 'travel' },
];

const BY_BRANCH: Record<Branch, MustDoItem[]> = {
  study: STUDY_ITEMS,
  work: WORK_ITEMS,
  travel: TRAVEL_ITEMS,
};

/** 按已选目的生成清单；去重且只保留 must / advice / pitfall / official 四类。 */
export function buildMustDo(branches: Branch[]): MustDoItem[] {
  const seen = new Set<string>();
  const out: MustDoItem[] = [];
  for (const b of branches) {
    for (const item of BY_BRANCH[b] ?? []) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        out.push(item);
      }
    }
  }
  return out;
}

/** 只进入打勾清单的条目（严格 type === 'must'）。 */
export function mustOnly(items: MustDoItem[]): MustDoItem[] {
  return items.filter((i) => i.type === 'must');
}

export function emptyMustDoState(): MustDoState {
  return { done: {} };
}

/** 读取本地完成记录，兼容旧数据。 */
export function loadMustDo(): MustDoState {
  if (typeof window === 'undefined') return emptyMustDoState();
  try {
    const raw = localStorage.getItem(MUSTDO_KEY);
    if (!raw) return emptyMustDoState();
    const parsed = JSON.parse(raw) as MustDoState;
    if (parsed && typeof parsed.done === 'object' && parsed.done !== null) return parsed;
  } catch { /* 忽略损坏数据 */ }
  return emptyMustDoState();
}

export function saveMustDo(state: MustDoState): void {
  try { localStorage.setItem(MUSTDO_KEY, JSON.stringify(state)); } catch { /* 忽略配额错误 */ }
}

/** 统计口径：标题、进度条、徽章全部读这一个函数，杜绝「已走完但 0%」。 */
export function mustDoStats(items: MustDoItem[], state: MustDoState) {
  const musts = mustOnly(items);
  const doneIds = Object.keys(state.done);
  const done = musts.filter((m) => doneIds.includes(m.id)).length;
  const total = musts.length;
  return {
    done,
    total,
    percent: total ? Math.round((done / total) * 100) : 0,
    complete: total > 0 && done === total,
    remaining: Math.max(0, total - done),
  };
}
