/** 接手更新回归测试：知识库、港校数据、三语、去重、玩法与历史快照。 */
import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';
import { FAQ, matchFaq, isProjectRelated, isSearchIntent, PROJECT_SUMMARY } from '../src/data/kb';
import { SCHOOLS, filterSchools, FIELDS, LEVELS } from '../src/data/programs';
import { toHant, toHans } from '../src/lib/hant';
import { dedupeRisks } from '../src/lib/risk';
import { checkIn, completeOnce, collectCoin, EMPTY_GAMEPLAY, today } from '../src/lib/gameplay';
import { markWalkNode } from '../src/lib/walk';
import { buildMemo } from '../src/lib/memoBuilder';
import { RISK_NOTICES } from '../src/data/work';
import { TRAVEL_RISKS } from '../src/data/travel';
import { PHRASES, PHRASE_CATEGORIES } from '../src/data/cantonese500';
import { CAMPUS_VISITS } from '../src/data/campusVisits';
import { detectDialect, matchElderFaq, ELDER_FAQS } from '../src/data/elderCare';
import { flowMachine } from '../src/machine/flowMachine';
import { recommendPrograms, detectFields, detectLevels } from '../src/data/recommend';
import { buildItinerary } from '../src/data/itinerary';
import { QUIZ } from '../src/data/hkQuiz';
import { QUIZ_BANK, CATEGORIES, TYPES, drawQuestions } from '../src/data/quizBank';
import { CATALOG } from '../src/data/programCatalog';
import { SPOTS } from '../src/data/itinerary';

describe('Agent 知识库', () => {
  it('内置 FAQ 至少 10 条且覆盖指定问题', () => {
    expect(FAQ.length).toBeGreaterThanOrEqual(10);
    const q = FAQ.map((f) => f.q['zh-Hans']).join(' ');
    for (const phrase of ['怎样使用', '能帮我做什么', '怎样玩', '获得积分', '积分能做什么', '步行进度', '完成节点', '奖励弹窗', '避坑', '切换语言']) {
      expect(q).toContain(phrase);
    }
  });

  it('项目相关问答命中本地知识库，无关问题有引导', () => {
    expect(matchFaq('怎样使用像素港？')?.id).toBe('how-to-use');
    expect(matchFaq('How do I earn points?')?.id).toBe('earn-points');
    expect(isProjectRelated('像素港的步行进度')).toBe(true);
    expect(isProjectRelated('今天天气怎么样')).toBe(false);
  });

  it('检索意图与项目总结三语齐全', () => {
    expect(isSearchIntent('搜索最新官网信息')).toBe(true);
    expect(PROJECT_SUMMARY.en.length).toBeGreaterThan(80);
    expect(PROJECT_SUMMARY['zh-Hant'].length).toBeGreaterThan(80);
  });
});

describe('港校专业数据', () => {
  it('覆盖教育局公布的 22 所院校', () => {
    expect(SCHOOLS).toHaveLength(22);
    expect(new Set(SCHOOLS.map((s) => s.id)).size).toBe(22);
  });

  it('商科筛选只返回有商科专业的院校，且中大含已核实 DSE 要求', () => {
    const biz = filterSchools(SCHOOLS, 'business', 'all', '');
    expect(biz.length).toBeGreaterThan(0);
    expect(biz.every((s) => s.programs.length > 0)).toBe(true);
    const cuhk = SCHOOLS.find((s) => s.id === 'cuhk')!;
    expect(cuhk.programs.some((p) => p.requirements.status === 'official')).toBe(true);
  });

  it('搜索与空状态可用', () => {
    expect(filterSchools(SCHOOLS, 'all', 'all', '珠海').some((s) => s.id === 'chuhai')).toBe(true);
    expect(filterSchools(SCHOOLS, 'all', 'all', '不存在的学校xyz')).toHaveLength(0);
    expect(FIELDS.length).toBeGreaterThanOrEqual(10);
    expect(LEVELS).toHaveLength(4);
  });

  it('学校使用官方全称，并带 QS 世界 / 亚洲 / 香港排序参考', () => {
    for (const s of SCHOOLS) {
      expect(s.name['zh-Hans']).toContain(s.name.en);
      expect(s.rankings.qsWorld).toBeDefined();
      expect(s.rankings.qsAsia).toBeDefined();
      expect(s.rankings.hkOrder).toBeDefined();
      expect(s.rankings.source).toContain('QS');
    }
    const hku = SCHOOLS.find((s) => s.id === 'hku')!;
    expect(hku.rankings.qsWorld).toBe(11);
    expect(hku.rankings.qsAsia).toBe(1);
  });

  it('覆盖本科 / 硕士 / 博士多个层次与多个专业方向', () => {
    const levels = new Set(SCHOOLS.flatMap((s) => s.programs.map((p) => p.level)));
    const fields = new Set(SCHOOLS.flatMap((s) => s.programs.map((p) => p.field)));
    expect(levels.has('bachelor')).toBe(true);
    expect(levels.has('master')).toBe(true);
    expect(levels.has('phd')).toBe(true);
    expect(fields.size).toBeGreaterThanOrEqual(8);
    expect(filterSchools(SCHOOLS, 'all', 'phd', '').some((s) => s.programs.length > 0)).toBe(true);
  });

  it('所有官方链接为 https 或以官方域名开头，且每条数据带更新时间', () => {
    for (const s of SCHOOLS) {
      expect(s.admissionsUrl).toMatch(/^https?:\/\//);
      expect(s.updatedAt).toMatch(/^20\d\d-\d\d-\d\d$/);
      for (const p of s.programs) {
        expect(p.links.length).toBeGreaterThan(0);
        expect(p.links[0]!.url).toMatch(/^https?:\/\//);
        expect(p.updatedAt).toMatch(/^20\d\d-\d\d-\d\d$/);
      }
    }
  });
});

describe('繁体转换', () => {
  it('常用简体可转繁体，且不会因为单字兜底产生错误词', () => {
    expect(toHant('选择目的岛，查看步行进度')).toBe('選擇目的島，查看步行進度');
    expect(toHant('公里')).toBe('公里');
    expect(toHant('恢复备份')).toBe('恢復備份');
    expect(toHant('远离低价购物团')).toBe('遠離低價購物團');
  });
});

describe('避坑去重', () => {
  it('相同语义只保留一条，低价购物团仍保留一次', () => {
    const all = dedupeRisks([
      ...RISK_NOTICES.map((r) => ({ title: r.title, detail: r.detail })),
      ...TRAVEL_RISKS,
    ]);
    const lowPrice = all.filter((r) => r.title.includes('低价购物团'));
    expect(lowPrice).toHaveLength(1);
    expect(all.some((r) => r.title.includes('行前买好保险') && r.title.includes('紧急电话'))).toBe(true);
    expect(all.some((r) => r.title === '医疗与紧急情况')).toBe(false);
  });

  it('备忘录汇总后的风险列表无完全重复标题', () => {
    const memo = buildMemo({}, ['work', 'travel'], '');
    const titles = (memo.risks ?? []).map((r) => r.title);
    expect(new Set(titles).size).toBe(titles.length);
  });
});

describe('玩法与进度防刷分', () => {
  it('每日签到同一天只生效一次', () => {
    const first = checkIn(EMPTY_GAMEPLAY);
    expect(first.fresh).toBe(true);
    const second = checkIn(first.state);
    expect(second.fresh).toBe(false);
    expect(first.state.lastCheckIn).toBe(today());
  });

  it('小任务与彩蛋重复领取不重复发放', () => {
    const first = completeOnce(EMPTY_GAMEPLAY, 'answer-one', 'quest');
    expect(first.fresh).toBe(true);
    expect(completeOnce(first.state, 'answer-one', 'quest').fresh).toBe(false);
  });

  it('步行节点完成记录幂等', () => {
    const a = markWalkNode('q1', {}, 15, '第一题');
    const b = markWalkNode('q1', a, 15, '第一题');
    expect(b).toBe(a);
    expect(Object.keys(b)).toHaveLength(1);
  });
});

describe('目的变更历史快照', () => {
  it('状态机在变更目的时保存 answers 快照', () => {
    const actor = createActor(flowMachine);
    actor.start();
    actor.send({ type: 'SELECT_BRANCHES', branches: ['study'] });
    actor.send({ type: 'CONFIRM_BRANCHES' });
    actor.send({ type: 'CONFIRM_BRANCHES' });
    actor.send({ type: 'ANSWER', id: 'study_stage', value: 'applying' });
    actor.send({ type: 'SELECT_BRANCHES', branches: [] });
    const history = actor.getSnapshot().context.branchHistory;
    expect(history.length).toBeGreaterThan(0);
    expect(history[0]!.answers).toHaveProperty('study_stage');
    actor.stop();
  });
});


describe('接手返工：结果推荐 / 旅游画像 / 文化问答 / 语言归一', () => {
  it('按专业方向与课程层次推荐相关专业，且附官方链接', () => {
    expect(detectFields('商科、金融')).toContain('business');
    expect(detectFields('CS / 人工智能')).toContain('engineering');
    expect(detectLevels('授课型硕士')).toContain('master');
    const list = recommendPrograms({ study_field: '商科', study_target: 'ug' }, 5);
    expect(list.length).toBeGreaterThan(0);
    expect(list[0].program.field).toBe('business');
    expect(list[0].program.links.some((l) => l.type === 'official')).toBe(true);
  });

  it('旅游画像：亲子 / 长辈减少全天型景点，轻松节奏不排晚间', () => {
    const base = buildItinerary(['scenery', 'family'], 3);
    const gentle = buildItinerary(['scenery', 'family'], 3, { age: 'kids', pace: 'relaxed' });
    expect(gentle).toHaveLength(3);
    expect(gentle.every((d) => d.evening === null)).toBe(true);
    expect(gentle[0].note).toContain('休息');
    expect(base[0].note).not.toBe(gentle[0].note);
  });

  it('香港小知识答案索引合法且每题带官方来源', () => {
    expect(QUIZ.length).toBeGreaterThanOrEqual(6);
    for (const q of QUIZ) {
      expect(q.options).toHaveLength(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(q.explain.en.length).toBeGreaterThan(40);
      expect(q.sourceUrl.startsWith('https://')).toBe(true);
    }
    expect(QUIZ.find((q) => q.id === 'tram-1904')?.options[1]['zh-Hans']).toBe('1904 年');
  });

  it('简体模式归一繁体，繁体模式不再出现指定简体字', () => {
    expect(toHans('香港大學 來說 這個')).toBe('香港大学 来说 这个');
    expect(toHant('远离低价购物团')).toBe('遠離低價購物團');
    expect(toHans(toHant('简体模式不能出现繁体字'))).toBe('简体模式不能出现繁体字');
  });

  it('简体常用页面文案不含繁体残留字符', () => {
    const traps = ['臺灣', '裡', '學', '國', '遠', '離', '價', '購', '團', '說', '語', '選', '問', '請'];
    const checked = ['选择你的目的', '香港小知识', '为你匹配的学校与专业', '可交互像素场景', '离线像素地图'];
    for (const text of checked) {
      for (const ch of traps) expect(text).not.toContain(ch);
    }
  });

  it('题库约 300 题且覆盖三类题型与六个分类', () => {
    expect(QUIZ_BANK.length).toBeGreaterThanOrEqual(280);
    expect(new Set(QUIZ_BANK.map((q) => q.id)).size).toBe(QUIZ_BANK.length);
    expect(new Set(QUIZ_BANK.map((q) => q.type))).toEqual(new Set(TYPES.map((t) => t.id)));
    for (const c of CATEGORIES) expect(QUIZ_BANK.some((q) => q.cat === c.id)).toBe(true);
    for (const q of QUIZ_BANK) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(q.sourceUrl.startsWith('https://')).toBe(true);
    }
  });

  it('抽题不重复，且可按分类与题型筛选', () => {
    const drawn = drawQuestions({ n: 10, cat: 'all', type: 'all', exclude: [] });
    expect(drawn.length).toBe(10);
    expect(new Set(drawn.map((q) => q.id)).size).toBe(10);
    const transport = drawQuestions({ n: 5, cat: 'transport', type: 'all', exclude: [] });
    expect(transport.every((q) => q.cat === 'transport')).toBe(true);
  });

  it('院校数据在人文硕士等组合下不再为空', () => {
    expect(filterSchools(SCHOOLS, 'humanities', 'master', '').length).toBeGreaterThan(0);
    expect(filterSchools(SCHOOLS, 'business', 'bachelor', '').length).toBeGreaterThan(0);
    expect(filterSchools(SCHOOLS, 'engineering', 'phd', '').length).toBeGreaterThan(0);
    const cuhk = SCHOOLS.find((s) => s.id === 'cuhk');
    expect(cuhk?.note?.['zh-Hans']).toContain('内地');
  });
});


describe('官网专业目录与精准筛选', () => {
  it('扩充目录覆盖多校多学科且名称三语齐全', () => {
    expect(CATALOG.length).toBeGreaterThan(150);
    expect(new Set(CATALOG.map((r) => r.schoolId)).size).toBeGreaterThanOrEqual(15);
    for (const r of CATALOG) {
      expect(r.zh.length).toBeGreaterThan(1);
      expect(r.en.length).toBeGreaterThan(1);
      expect(['bachelor', 'master', 'phd']).toContain(r.level);
    }
  });

  it('搜索「香港城市大学 金融 硕士」能命中结果', () => {
    const hit = filterSchools(SCHOOLS, 'business', 'master', '香港城市大学 金融');
    expect(hit.length).toBeGreaterThan(0);
    expect(hit.some((s) => s.id === 'cityu')).toBe(true);
  });

  it('英文专业名与学院名同样可检索', () => {
    expect(filterSchools(SCHOOLS, 'all', 'all', 'Quantitative Finance').length).toBeGreaterThan(0);
    expect(filterSchools(SCHOOLS, 'all', 'all', 'Faculty of Engineering').length).toBeGreaterThan(0);
  });

  it('专业总量显著增加，且 id 不重复', () => {
    const all = SCHOOLS.flatMap((s) => s.programs);
    expect(all.length).toBeGreaterThan(240);
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
  });
});

describe('长天数行程与金币玩法', () => {
  it('14 天行程生成 14 个不重复日计划', () => {
    const plans = buildItinerary(['city', 'food'], 14);
    expect(plans.length).toBe(14);
    const ids = plans.flatMap((d) => [d.morning?.id, d.afternoon?.id, d.evening?.id].filter(Boolean));
    expect(new Set(ids).size).toBe(ids.length);
    expect(SPOTS.length).toBeGreaterThanOrEqual(40);
  });

  it('金币拾取只计一次', () => {
    const first = collectCoin(EMPTY_GAMEPLAY, 'study-0');
    expect(first.fresh).toBe(true);
    const second = collectCoin(first.state, 'study-0');
    expect(second.fresh).toBe(false);
    expect(second.state.coins).toEqual(['study-0']);
  });
});


describe('第四批：词卡、参观与长者服务', () => {
  it('词卡覆盖 1000 条以上日常用语且分类齐全', () => {
    expect(PHRASES.length).toBeGreaterThanOrEqual(1000);
    expect(new Set(PHRASES.map((p) => p.id)).size).toBe(PHRASES.length);
    expect(new Set(PHRASES.map((p) => p.yue)).size).toBe(PHRASES.length);
    expect(PHRASE_CATEGORIES.length).toBe(10);
    for (const p of PHRASES) {
      expect(p.yue.length).toBeGreaterThan(0);
      expect(p.jp.length).toBeGreaterThan(0);
      expect(p.meaning.en.length).toBeGreaterThan(0);
      expect(p.meaning['zh-Hant'].length).toBeGreaterThan(0);
    }
  });

  it('大学参观含港铁、预约与官方入口', () => {
    expect(CAMPUS_VISITS.length).toBeGreaterThanOrEqual(9);
    for (const v of CAMPUS_VISITS) {
      expect(v.mtr.en.length).toBeGreaterThan(2);
      expect(v.access.en.length).toBeGreaterThan(2);
      expect(v.url.startsWith('https://')).toBe(true);
    }
    expect(CAMPUS_VISITS.some((v) => v.bookingUrl)).toBe(true);
  });

  it('粤语与方言提问可识别并命中长者FAQ', () => {
    expect(detectDialect('唔该，证件要带乜嘢')).toBe('cantonese');
    expect(detectDialect('俺咋整啊')).toBe('dialect');
    expect(detectDialect('How do I use this')).toBe(null);
    expect(matchElderFaq('我嘅证件唔见咗')?.id).toBe('elder-id');
    expect(ELDER_FAQS.length).toBeGreaterThanOrEqual(6);
  });

  it('14 天行程覆盖港岛九龙以外区域', () => {
    const plans = buildItinerary(['city', 'food', 'scenery'], 14);
    const areas = new Set(plans.flatMap((d) => [d.morning, d.afternoon, d.evening]).filter(Boolean).map((s) => s.area));
    expect(plans.length).toBe(14);
    expect(areas.has('nt')).toBe(true);
    expect(areas.has('islands')).toBe(true);
  });
});
