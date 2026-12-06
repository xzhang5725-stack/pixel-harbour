/**
 * 结果页个性化推荐：根据用户选择的课程类型与目标专业方向，
 * 从已核实的港校专业库中给出相关学校 / 专业 / 要求 / 官方链接。
 *
 * 规则：只使用 programs.ts 中已核实的资料，不编造分数；对每个推荐给出可解释的理由。
 */
import { SCHOOLS, type Field, type Level, type Program, type School } from './programs';

export interface RecommendedProgram {
  school: School;
  program: Program;
  reason: string;
  score: number;
}

const FIELD_WORDS: Record<Field, string[]> = {
  business: ['商科', '商学', '金融', '会计', '工商管理', 'bba', 'mba', 'finance', 'account', 'business', '经济', 'marketing', 'marketing', '金融科技'],
  engineering: ['工科', '理工', '工程', '计算机', 'cs', 'computer', 'software', 'engineering', '数据', 'ai', '人工智能', '土木', '电子'],
  science: ['理科', '科学', '生物', '化学', '物理', 'science', 'statistics', '统计'],
  humanities: ['人文', '历史', '文学', '哲学', '语言', 'humanities', 'history', 'literature'],
  social: ['社科', '社会科学', '心理', '社工', '社会学', 'psychology', 'social', '政治'],
  health: ['医学', '医护', '护理', '药', '健康', 'medicine', 'nursing', '医疗'],
  education: ['教育', '师范', 'education', 'teaching'],
  law: ['法律', '法学', 'law', 'llm', '司法'],
  creative: ['设计', '传媒', '创意', '艺术', '新闻', 'design', 'media', 'film', '传播'],
  other: ['其他', '不确定', '其他方向'],
};

/** 把用户填写的专业方向文本归一到专业方向 id。 */
export function detectFields(text: string): Field[] {
  const t = text.toLowerCase();
  const hits = (Object.keys(FIELD_WORDS) as Field[]).filter((field) =>
    FIELD_WORDS[field].some((word) => t.includes(word.toLowerCase())),
  );
  return hits.length ? hits : [];
}

/** 把「想读什么类型的课程」归一到学历层次。 */
export function detectLevels(target: string): Level[] {
  const t = (target || '').toLowerCase();
  if (t.includes('phd') || t.includes('博士') || t.includes('research_master') || t.includes('研究型')) return ['master', 'phd'];
  if (t.includes('master') || t.includes('硕士')) return ['master'];
  return ['bachelor'];
}

function rankBonus(rank: number | string): number {
  return typeof rank === 'number' ? Math.max(0, 4 - rank / 20) : 0;
}

export function recommendPrograms(
  answers: Record<string, unknown>,
  limit = 6,
): RecommendedProgram[] {
  const rawField = String(answers.study_field ?? '');
  const fields = detectFields(rawField);
  const levels = detectLevels(String(answers.study_target ?? ''));
  const out: RecommendedProgram[] = [];

  for (const school of SCHOOLS) {
    for (const program of school.programs) {
      let score = 0;
      const reasons: string[] = [];
      if (fields.includes(program.field)) {
        score += 8;
        reasons.push(`方向匹配：你填写的「${rawField || '专业方向'}」`);
      }
      if (levels.includes(program.level)) {
        score += 5;
        reasons.push('学历层次匹配');
      }
      if (program.requirements.status === 'official') {
        score += 2;
        reasons.push('招生要求来自官方页面');
      }
      score += rankBonus(school.rankings.qsWorld);
      if (score <= 0) continue;
      out.push({ school, program, reason: reasons.join(' · '), score });
    }
  }

  return out
    .sort((a, b) => b.score - a.score || rankBonus(b.school.rankings.qsWorld) - rankBonus(a.school.rankings.qsWorld))
    .slice(0, limit);
}

/** 无专业方向输入时的兜底：按目标层次给出 QS 靠前且有对应课程的代表性院校。 */
export function fallbackPrograms(target: string, limit = 6): RecommendedProgram[] {
  const levels = detectLevels(target);
  return SCHOOLS.flatMap((school) => school.programs.map((program) => ({ school, program })))
    .filter(({ program }) => levels.includes(program.level))
    .map(({ school, program }) => ({
      school, program, score: rankBonus(school.rankings.qsWorld), reason: '按目标学历与 QS 排名推荐',
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
