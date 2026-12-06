/** 趣味问答历史与解锁状态：localStorage 持久化。 */
import { QUIZ_BANK } from '../data/quizBank';

const HISTORY_KEY = 'pixelharbour:quiz-history:v1';

export interface QuizRecord {
  qid: string;
  ok: boolean;
  at: string;
}

function read(): QuizRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as QuizRecord[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function write(records: QuizRecord[]): void {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(records.slice(-2000))); } catch { /* 忽略 */ }
}

export const quizHistory = {
  all: read,

  /** 记录一次作答；同一题只保留最新一次，避免刷历史。 */
  record(qid: string, ok: boolean): QuizRecord[] {
    const records = read().filter((r) => r.qid !== qid);
    records.push({ qid, ok, at: new Date().toISOString() });
    write(records);
    return records;
  },

  /** 已答对的题目 ID（视为已解锁，可回看）。 */
  passed(): string[] {
    return read().filter((r) => r.ok).map((r) => r.qid);
  },

  /** 已作答过的题目 ID。 */
  attempted(): string[] {
    return read().map((r) => r.qid);
  },

  /** 最近 n 条作答记录（倒序）。 */
  recent(n = 20): QuizRecord[] {
    return read().slice(-n).reverse();
  },

  /** 总统计。 */
  stats() {
    const records = read();
    const passed = records.filter((r) => r.ok).length;
    return {
      total: QUIZ_BANK.length,
      attempted: records.length,
      passed,
      accuracy: records.length ? Math.round((passed / records.length) * 100) : 0,
    };
  },

  clear(): void {
    try { localStorage.removeItem(HISTORY_KEY); } catch { /* 忽略 */ }
  },
};
