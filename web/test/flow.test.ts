/**
 * 前端核心逻辑测试：条件跳转、精准清理、停留天数上限、路径生成。
 *
 * 运行：npm run test --workspace web
 */
import { describe, it, expect, afterEach } from 'vitest';
import { createActor } from 'xstate';

import {
  applyCleanup,
  previewCleanup,
  visibleQuestions,
  flowMachine,
  type Answers,
  type Branch,
  type FlowContext,
} from '../src/machine/flowMachine';
import { QUESTIONS } from '../src/machine/questions';
import { MAINLAND_PERMIT_MAX_DAYS, buildDayPlans } from '../src/data/travel';
import { toMarkdown, type MemoDoc } from '../src/lib/memo';
import { withShare } from '../src/lib/share';
import { buildMemo } from '../src/lib/memoBuilder';

function ctx(overrides: Partial<FlowContext> = {}): FlowContext {
  return {
    branches: [],
    matrixAcknowledged: true,
    answers: {},
    currentQuestionId: null,
    visited: [],
    branchHistory: [],
    resultReady: false,
    ...overrides,
  };
}

describe('条件跳转', () => {
  it('只显示已选分支的问题', () => {
    const list = visibleQuestions(ctx({ branches: ['study'] }));
    expect(list.some((q) => q.scope === 'work')).toBe(false);
    expect(list.some((q) => q.scope === 'travel')).toBe(false);
    expect(list.some((q) => q.scope === 'study')).toBe(true);
  });

  it('共通问题在所有分支下都出现', () => {
    for (const b of ['study', 'work', 'travel'] as Branch[]) {
      const list = visibleQuestions(ctx({ branches: [b] }));
      expect(list.some((q) => q.id === 'common_name')).toBe(true);
    }
  });

  it('前置条件不满足时隐藏后续问题', () => {
    const base = ctx({ branches: ['study'] });
    const withoutStage = visibleQuestions(base);
    expect(withoutStage.some((q) => q.id === 'study_not_offered_reason')).toBe(false);

    const withStage = visibleQuestions(
      ctx({ branches: ['study'], answers: { study_stage: 'not_offered' } }),
    );
    expect(withStage.some((q) => q.id === 'study_not_offered_reason')).toBe(true);
  });

  it('工作分支按模式显示不同问题', () => {
    const cert = visibleQuestions(ctx({ branches: ['work'], answers: { wk_mode: 'cert' } }));
    expect(cert.some((q) => q.id === 'wk_cert_field')).toBe(true);
    expect(cert.some((q) => q.id === 'wk_role')).toBe(false);

    const full = visibleQuestions(ctx({ branches: ['work'], answers: { wk_mode: 'fulltime' } }));
    expect(full.some((q) => q.id === 'wk_role')).toBe(true);
    expect(full.some((q) => q.id === 'wk_employer')).toBe(true);
  });
});

describe('目的变更时的精准清理', () => {
  const answers: Answers = {
    common_name: '小明',
    common_city: '深圳',
    study_stage: 'applying',
    study_level: 'bachelor',
    wk_mode: 'fulltime',
    wk_role: 'it',
    tr_doc: 'mainland_permit',
    tr_prefs: ['food'],
  };

  it('取消工作分支时只清理工作字段，保留共通与学习字段', () => {
    const next = applyCleanup(answers, ['study', 'travel']);
    expect(next.common_name).toBe('小明');
    expect(next.common_city).toBe('深圳');
    expect(next.study_stage).toBe('applying');
    expect(next.tr_doc).toBe('mainland_permit');
    expect(next.wk_mode).toBeUndefined();
    expect(next.wk_role).toBeUndefined();
  });

  it('取消学习分支时保留工作与旅游字段', () => {
    const next = applyCleanup(answers, ['work', 'travel']);
    expect(next.study_stage).toBeUndefined();
    expect(next.study_level).toBeUndefined();
    expect(next.wk_mode).toBe('fulltime');
    expect(next.tr_prefs).toEqual(['food']);
  });

  it('清理预览准确列出将被清理的字段', () => {
    const preview = previewCleanup(answers, ['study']);
    expect(preview).toHaveLength(2);
    const work = preview.find((p) => p.branch === 'work');
    expect(work?.fieldIds).toContain('wk_mode');
    expect(work?.fieldIds).toContain('wk_role');
    const travel = preview.find((p) => p.branch === 'travel');
    expect(travel?.fieldIds).toContain('tr_doc');
  });

  it('共通字段永不被清理', () => {
    const next = applyCleanup(answers, []);
    expect(next.common_name).toBe('小明');
    expect(next.common_city).toBe('深圳');
  });
});

describe('状态机', () => {
  it('记录答案并生成结果', () => {
    const actor = createActor(flowMachine).start();
    actor.send({ type: 'SELECT_BRANCHES', branches: ['study'] });
    expect(actor.getSnapshot().context.branches).toEqual(['study']);

    actor.send({ type: 'CONFIRM_BRANCHES' });
    expect(actor.getSnapshot().matches('matrix')).toBe(true);

    actor.send({ type: 'CONFIRM_BRANCHES' });
    expect(actor.getSnapshot().matches('questions')).toBe(true);

    actor.send({ type: 'ANSWER', id: 'common_name', value: '小红' });
    expect(actor.getSnapshot().context.answers.common_name).toBe('小红');

    actor.send({ type: 'GENERATE_RESULT' });
    expect(actor.getSnapshot().matches('result')).toBe(true);
    expect(actor.getSnapshot().context.resultReady).toBe(true);
    actor.stop();
  });

  it('RESTORE 在任何状态下都能恢复草稿', () => {
    const actor = createActor(flowMachine).start();
    actor.send({
      type: 'RESTORE',
      answers: { common_name: '小红' },
      branches: ['study'],
      currentQuestionId: null,
      visited: [],
    });
    expect(actor.getSnapshot().context.answers.common_name).toBe('小红');
    expect(actor.getSnapshot().matches('questions')).toBe(true);
    actor.stop();
  });

  it('RESTORE 无分支时回到岛屿地图', () => {
    const actor = createActor(flowMachine).start();
    actor.send({
      type: 'RESTORE',
      answers: {},
      branches: [],
      currentQuestionId: null,
      visited: [],
    });
    expect(actor.getSnapshot().matches('island')).toBe(true);
    actor.stop();
  });

  it('分支变更后重置矩阵确认状态', () => {
    const actor = createActor(flowMachine).start();
    actor.send({ type: 'SELECT_BRANCHES', branches: ['study'] });
    actor.send({ type: 'CONFIRM_BRANCHES' });
    actor.send({ type: 'CONFIRM_BRANCHES' });
    expect(actor.getSnapshot().context.matrixAcknowledged).toBe(true);

    actor.send({ type: 'SELECT_BRANCHES', branches: ['study', 'work'] });
    expect(actor.getSnapshot().context.matrixAcknowledged).toBe(false);
    expect(actor.getSnapshot().context.branches).toEqual(['study', 'work']);
    actor.stop();
  });

  it('切换分支只清理该分支字段，保留共通字段', () => {
    const actor = createActor(flowMachine).start();
    actor.send({ type: 'SELECT_BRANCHES', branches: ['study', 'work'] });
    actor.send({ type: 'CONFIRM_BRANCHES' });
    actor.send({ type: 'CONFIRM_BRANCHES' });
    actor.send({ type: 'ANSWER', id: 'common_name', value: '小红' });
    actor.send({ type: 'ANSWER', id: 'wk_mode', value: 'fulltime' });
    actor.send({ type: 'ANSWER', id: 'study_stage', value: 'applying' });

    actor.send({ type: 'SELECT_BRANCHES', branches: ['study'] });

    const answers = actor.getSnapshot().context.answers;
    expect(answers.common_name).toBe('小红');
    expect(answers.study_stage).toBe('applying');
    expect(answers.wk_mode).toBeUndefined();
    actor.stop();
  });
});

describe('旅游停留天数限制', () => {
  it('港澳通行证上限为 7 天', () => {
    expect(MAINLAND_PERMIT_MAX_DAYS).toBe(7);
  });

  it('超过 7 天的选项带风险提示', () => {
    const q = QUESTIONS.find((x) => x.id === 'tr_days');
    expect(q).toBeDefined();
    const over = q!.options!.filter((o) => Number(o.value) > 7);
    expect(over.length).toBeGreaterThan(0);
    for (const o of over) {
      expect(o.warning).toContain('7 天');
    }
  });

  it('备忘录在港澳通行证下把天数截断到 7 天', () => {
    const memo = buildMemo(
      { tr_doc: 'mainland_permit', tr_days: '14', tr_prefs: ['food'] },
      ['travel'],
    );
    const text = toMarkdown(memo);
    expect(text).toContain('7 天');
    expect(text).toContain('已按上限调整为 7 天');
  });

  it('护照身份下 14 天不被截断', () => {
    const memo = buildMemo(
      { tr_doc: 'passport', tr_days: '14', tr_prefs: ['city'] },
      ['travel'],
    );
    expect(toMarkdown(memo)).toContain('行程时长：14 天');
  });
});

describe('未录取留学用户获得替代方向', () => {
  it('备忘录包含备选路径区块', () => {
    const memo = buildMemo(
      {
        study_stage: 'not_offered',
        study_not_offered_reason: 'score_low',
        study_preference: ['subdegree', 'taught_master'],
      },
      ['study'],
    );
    const text = toMarkdown(memo);
    expect(text).toContain('未录取时的替代路线');
    expect(text).toContain('副学士');
    expect(text).toContain('授课型硕士');
  });

  it('未录取时不给出学生签必办清单', () => {
    const memo = buildMemo({ study_stage: 'not_offered' }, ['study']);
    const text = toMarkdown(memo);
    expect(text).toContain('取得正式录取');
    expect(text).not.toContain('申请表格（ID 91');
  });
});

describe('工作分支', () => {
  it('包含兼职、全职、考证三种模式', () => {
    for (const mode of ['fulltime', 'parttime', 'cert']) {
      const memo = buildMemo({ wk_mode: mode }, ['work']);
      expect(toMarkdown(memo)).toContain('核心手续与资格');
    }
  });

  it('包含证书要求与"以官方为准"声明', () => {
    const memo = buildMemo({ wk_mode: 'fulltime', wk_role: 'teacher' }, ['work']);
    const text = toMarkdown(memo);
    expect(text).toContain('教师');
    expect(text).toContain('以雇主和官方最新要求为准');
  });

  it('始终包含风险提示与辟谣', () => {
    const memo = buildMemo({ wk_mode: 'cert' }, ['work']);
    const text = toMarkdown(memo);
    expect(text).toContain('包过');
    expect(text).toContain('代办');
    expect(text).toContain('风险提示与辟谣');
  });

  it('包含语言评估与四步学习闭环', () => {
    const memo = buildMemo(
      { wk_mode: 'fulltime', wk_role: 'sales', wk_lang_canto: 'basic', wk_lang_eng: 'basic' },
      ['work'],
    );
    const text = toMarkdown(memo);
    expect(text).toContain('语言能力评估');
    expect(text).toContain('第一步：能力评估');
    expect(text).toContain('第四步：复评');
  });
});

describe('备忘录导出', () => {
  const doc: MemoDoc = {
    title: '测试备忘录',
    subtitle: '来港学习',
    generatedAt: '2026-12-04 12:00',
    sections: [
      {
        title: '核心手续',
        tier: 'required',
        lines: [
          {
            label: '录取通知',
            detail: '需要正式录取通知',
            timing: '按各校周期',
            officialLinks: [{ label: '官方', url: 'https://example.com/' }],
          },
        ],
      },
    ],
    risks: [{ title: '风险', detail: '不要相信包过' }],
    faq: [{ q: 'Q1', a: 'A1' }],
    appendix: {
      title: '官方链接',
      links: [{ label: 'x', url: 'https://example.com/', source: 's', updatedAt: '2026-12-04' }],
    },
  };

  it('Markdown 包含分组、链接、风险与 FAQ', () => {
    const md = toMarkdown(doc);
    expect(md).toContain('【必办】');
    expect(md).toContain('https://example.com/');
    expect(md).toContain('风险提示');
    expect(md).toContain('常见问题');
    expect(md).toContain('官方链接');
  });
});

describe('路线生成', () => {
  it('按偏好与天数生成逐日路线', () => {
    const plans = buildDayPlans(['islands', 'food'], 3);
    expect(plans).toHaveLength(3);
    expect(plans[0]!.day).toBe(1);
    expect(plans.every((p) => p.spots.length > 0)).toBe(true);
  });

  it('未选偏好时给出默认方案', () => {
    const plans = buildDayPlans([], 2);
    expect(plans).toHaveLength(2);
    expect(plans[0]!.theme).toBe('经典初次到访');
  });
});

// ---------- 分享码透传 ----------
describe('分享码透传', () => {
  const original = (globalThis as { window?: unknown }).window;

  function setSearch(search: string): void {
    (globalThis as { window?: unknown }).window = { location: { search } };
  }

  afterEach(() => {
    (globalThis as { window?: unknown }).window = original;
  });

  it('无分享码时原样返回', () => {
    setSearch('');
    expect(withShare('/api/health')).toBe('/api/health');
  });

  it('带分享码时拼上查询串', () => {
    setSearch('?sharecode=TESTCODE');
    expect(withShare('/api/health')).toBe('/api/health?sharecode=TESTCODE');
    expect(withShare('/api/health?x=1')).toBe('/api/health?x=1&sharecode=TESTCODE');
  });

  it('已有 sharecode 时不重复追加', () => {
    setSearch('?sharecode=OTHER');
    expect(withShare('/api/health?sharecode=OTHER')).toBe('/api/health?sharecode=OTHER');
  });
});
