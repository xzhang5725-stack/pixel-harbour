/**
 * 问卷状态机（XState v5）。
 *
 * 设计要点：
 *   1. 需求—条件矩阵先行：先展示「需求 ↔ 所需条件」矩阵，再进入个人情况填写。
 *   2. 条件跳转：每个问题有 visibleWhen 谓词，前置条件不满足时不显示后续问题。
 *   3. 目的变更时的精准清理：只清理受影响分支的字段，保留共通字段。
 *   4. 步骤历史：记录已访问的问题，支持回看与跳转修改。
 */
import { setup, assign } from 'xstate';
import { QUESTIONS } from './questions';

/** 三大目的分支。 */
export type Branch = 'study' | 'work' | 'travel';

/** 问题的作用域，决定变更目的时哪些字段需要清理。 */
export type Scope = 'common' | Branch;

export type QuestionType =
  | 'single'
  | 'multi'
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'level';

export interface QuestionOption {
  value: string;
  label: string;
  hint?: string;
  /** 选中该项会触发的附加说明（风险提示等） */
  warning?: string;
  /** 选中后显示的具体建议（正向引导，非风险） */
  advice?: string;
}

export interface Question {
  id: string;
  /** 所属作用域 */
  scope: Scope;
  /** 分组标题 */
  group: string;
  title: string;
  description?: string;
  type: QuestionType;
  options?: QuestionOption[];
  /** 条件显示谓词 */
  visibleWhen?: (answers: Answers) => boolean;
  /** 数值范围校验 */
  min?: number;
  max?: number;
  /** 单位 */
  unit?: string;
  /** 是否必答 */
  required?: boolean;
  /** 该问题回答后附加的提示 */
  tips?: string[];
  /** 风险提示 */
  risk?: string;
  /** 语音输入支持的语种 */
  speech?: 'en-US' | 'yue-Hant-HK' | 'zh-HK' | 'zh-CN';
}

export type Answers = Record<string, string | string[] | number | undefined>;

/** 需求—条件一一对应矩阵条目。 */
export interface MatrixRow {
  branch: Branch;
  /** 需求（用户想达成的事） */
  need: string;
  /** 所需条件 */
  condition: string;
  /** 证明材料 */
  evidence: string;
  /** 官方依据 */
  source: { label: string; url: string };
}

export interface FlowContext {
  /** 已选择的分支（可多选） */
  branches: Branch[];
  /** 是否已确认矩阵 */
  matrixAcknowledged: boolean;
  /** 所有答案 */
  answers: Answers;
  /** 当前问题 id */
  currentQuestionId: string | null;
  /** 已访问问题顺序（用于回看与跳转） */
  visited: string[];
  /** 目的变更前的完整快照，用于回看「当时结果」 */
  branchHistory: {
    branches: Branch[];
    answers: Answers;
    at: string;
  }[];
  /** 是否已生成结果 */
  resultReady: boolean;
}

export type FlowEvent =
  | { type: 'SELECT_BRANCHES'; branches: Branch[] }
  | { type: 'CONFIRM_BRANCHES' }
  | { type: 'ACKNOWLEDGE_MATRIX' }
  | { type: 'ANSWER'; id: string; value: string | string[] | number | undefined }
  | { type: 'NEXT' }
  | { type: 'PREV' }
  | { type: 'JUMP'; id: string }
  | { type: 'CLEAR_BRANCH'; branch: Branch }
  | { type: 'GENERATE_RESULT' }
  | { type: 'BACK' }
  | { type: 'GOTO_ISLAND' }
  | { type: 'RESET' }
  | {
      type: 'RESTORE';
      answers: Answers;
      branches: Branch[];
      currentQuestionId: string | null;
      visited: string[];
      branchHistory?: FlowContext['branchHistory'];
      /** 草稿保存时所在阶段，恢复后回到同一阶段而非强制 questions */
      phase?: 'island' | 'matrix' | 'questions' | 'result';
    };

/** 清理预览：返回将被清理的字段，供 UI 弹窗确认。 */
export function previewCleanup(
  answers: Answers,
  nextBranches: Branch[],
): { branch: Branch; fieldIds: string[] }[] {
  const result: { branch: Branch; fieldIds: string[] }[] = [];
  for (const branch of ['study', 'work', 'travel'] as Branch[]) {
    if (nextBranches.includes(branch)) continue;
    const fieldIds = QUESTIONS.filter(
      (q) => q.scope === branch && answers[q.id] !== undefined,
    ).map((q) => q.id);
    if (fieldIds.length > 0) result.push({ branch, fieldIds });
  }
  return result;
}

/**
 * 只清理受影响分支的字段；共通字段与仍被选中的分支的字段全部保留。
 */
export function applyCleanup(answers: Answers, nextBranches: Branch[]): Answers {
  const toRemove = new Set<string>();
  for (const q of QUESTIONS) {
    if (q.scope === 'common') continue;
    if (!nextBranches.includes(q.scope) && answers[q.id] !== undefined) {
      toRemove.add(q.id);
    }
  }
  const next: Answers = {};
  for (const [k, v] of Object.entries(answers)) {
    if (!toRemove.has(k)) next[k] = v;
  }
  return next;
}

/** 依据当前答案与分支，计算当前应该展示的问题序列。 */
export function visibleQuestions(context: FlowContext): Question[] {
  const active = new Set<Scope>(['common', ...context.branches]);
  return QUESTIONS.filter((q) => {
    if (!active.has(q.scope)) return false;
    if (q.visibleWhen && !q.visibleWhen(context.answers)) return false;
    return true;
  });
}

/** 计算新分支下的第一个可见问题（用于分支变更后重置游标）。 */
function firstVisibleId(context: FlowContext): string | null {
  const list = visibleQuestions(context);
  return list[0]?.id ?? null;
}

export const flowMachine = setup({
  types: {
    context: {} as FlowContext,
    events: {} as FlowEvent,
  },
  actions: {
    selectBranches: assign(({ context, event }) => {
      if (event.type !== 'SELECT_BRANCHES') return {};

      const next = event.branches;
      const changed =
        next.length !== context.branches.length ||
        next.some((b, i) => b !== context.branches[i]);
      if (!changed) return {};

      // 只清理被移除分支的字段，保留共通字段与仍选中的分支
      const answers = applyCleanup(context.answers, next);
      const nextContext: FlowContext = { ...context, branches: next, answers };

      // 当前问题若在新分支下不可见，游标重置到第一个可见问题
      const stillVisible = QUESTIONS.some(
        (q) => q.id === context.currentQuestionId && visibleQuestions(nextContext).includes(q),
      );

      return {
        branches: next,
        answers,
        matrixAcknowledged: false,
        resultReady: false,
        currentQuestionId: stillVisible ? context.currentQuestionId : firstVisibleId(nextContext),
        branchHistory: [
          {
            branches: [...context.branches],
            answers: { ...context.answers },
            at: new Date().toISOString(),
          },
          ...context.branchHistory,
        ].slice(0, 20),
      };
    }),

    acknowledgeMatrix: assign({ matrixAcknowledged: true }),

    recordAnswer: assign(({ context, event }) => {
      if (event.type !== 'ANSWER') return {};
      const answers = { ...context.answers };
      const isEmpty =
        event.value === undefined ||
        event.value === '' ||
        (Array.isArray(event.value) && event.value.length === 0);
      if (isEmpty) {
        delete answers[event.id];
      } else {
        answers[event.id] = event.value;
      }
      return {
        answers,
        visited: context.visited.includes(event.id) ? context.visited : [...context.visited, event.id],
      };
    }),

    goNext: assign(({ context }) => {
      const list = visibleQuestions(context);
      const idx = list.findIndex((q) => q.id === context.currentQuestionId);
      const next = list[idx + 1];
      return { currentQuestionId: next ? next.id : list[list.length - 1]?.id ?? null };
    }),

    goPrev: assign(({ context }) => {
      const list = visibleQuestions(context);
      const idx = list.findIndex((q) => q.id === context.currentQuestionId);
      const prev = list[idx - 1];
      return { currentQuestionId: prev ? prev.id : list[0]?.id ?? null };
    }),

    jumpTo: assign(({ event }) => (event.type === 'JUMP' ? { currentQuestionId: event.id } : {})),

    clearBranch: assign(({ context, event }) => {
      if (event.type !== 'CLEAR_BRANCH') return {};
      const toRemove = new Set(
        QUESTIONS.filter((q) => q.scope === event.branch).map((q) => q.id),
      );
      const kept: Answers = {};
      for (const [k, v] of Object.entries(context.answers)) {
        if (!toRemove.has(k)) kept[k] = v;
      }
      return { answers: kept, resultReady: false };
    }),

    generateResult: assign({ resultReady: true }),

    reset: assign({
      branches: [],
      answers: {},
      matrixAcknowledged: false,
      currentQuestionId: null,
      visited: [],
      resultReady: false,
      branchHistory: [],
    }),

    restore: assign(({ event }) => {
      if (event.type !== 'RESTORE') return {};
      return {
        answers: event.answers ?? {},
        branches: event.branches ?? [],
        currentQuestionId: event.currentQuestionId ?? null,
        visited: event.visited ?? [],
        branchHistory: event.branchHistory ?? [],
        matrixAcknowledged: true,
        resultReady: false,
      };
    }),
  },
}).createMachine({
  id: 'hkFlow',
  initial: 'island',
  context: {
    branches: [],
    matrixAcknowledged: false,
    answers: {},
    currentQuestionId: null,
    visited: [],
    branchHistory: [],
    resultReady: false,
  },
  // 根级事件：在任何状态下都能处理（尤其是 RESTORE，用于刷新后恢复草稿）
  on: {
    RESTORE: [
      {
        // 明确停在选岛阶段（即使已有选择），尊重用户上次离开的位置
        target: '.island',
        guard: ({ event }) => event.type === 'RESTORE' && event.phase === 'island',
        actions: 'restore',
      },
      {
        target: '.matrix',
        guard: ({ event }) => event.type === 'RESTORE' && event.phase === 'matrix' && event.branches.length > 0,
        actions: 'restore',
      },
      {
        target: '.result',
        guard: ({ event }) => event.type === 'RESTORE' && event.phase === 'result' && event.branches.length > 0,
        actions: 'restore',
      },
      {
        target: '.questions',
        guard: ({ event }) => event.type === 'RESTORE' && event.branches.length > 0,
        actions: 'restore',
      },
      { target: '.island', actions: 'restore' },
    ],
    RESET: { target: '.island', actions: 'reset' },
  },
  states: {
    /** 岛屿地图：选择目的（可多选） */
    island: {
      on: {
        SELECT_BRANCHES: { actions: 'selectBranches' },
        CONFIRM_BRANCHES: { target: 'matrix' },
      },
    },
    /** 需求—条件矩阵：先完整展示，再进入个人情况填写 */
    matrix: {
      on: {
        SELECT_BRANCHES: { actions: 'selectBranches' },
        CONFIRM_BRANCHES: { target: 'questions', actions: 'acknowledgeMatrix' },
        // 允许从矩阵直接跳到结果页（步骤条跳转）
        GENERATE_RESULT: { target: 'result', actions: 'generateResult' },
        BACK: { target: 'island' },
      },
    },
    /** 个人情况填写 */
    questions: {
      on: {
        SELECT_BRANCHES: { actions: 'selectBranches' },
        ACKNOWLEDGE_MATRIX: { actions: 'acknowledgeMatrix' },
        ANSWER: { actions: 'recordAnswer' },
        NEXT: { actions: 'goNext' },
        PREV: { actions: 'goPrev' },
        JUMP: { actions: 'jumpTo' },
        CLEAR_BRANCH: { actions: 'clearBranch' },
        GENERATE_RESULT: { target: 'result', actions: 'generateResult' },
        BACK: { target: 'matrix' },
        GOTO_ISLAND: { target: 'island' },
      },
    },
    /** 备忘录式结果页 */
    result: {
      on: {
        JUMP: { target: 'questions', actions: 'jumpTo' },
        ANSWER: { target: 'questions', actions: 'recordAnswer' },
        SELECT_BRANCHES: { target: 'questions', actions: 'selectBranches' },
        GENERATE_RESULT: { actions: 'generateResult' },
        BACK: { target: 'questions' },
        GOTO_ISLAND: { target: 'island' },
      },
    },
  },
});

export { QUESTIONS };
