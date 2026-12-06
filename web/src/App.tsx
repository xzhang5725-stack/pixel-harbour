/**
 * 像素港 PixelHarbour — 主应用。
 *
 * 流程：岛屿地图（多选目的）→ 需求条件矩阵 → 个人情况问答 → 备忘录结果页。
 * 状态管理：XState 状态机 + IndexedDB/localStorage 自动保存。
 *
 * 信息架构要点：
 *   每个屏幕都是**互斥**的单屏视图，任何时刻只渲染当前步骤的内容；
 *   分支相关区块按已选目的**按需渲染**（只选「来港工作」时不会出现港校列表、
 *   旅游口岸或学签材料），避免长页面堆叠无关信息。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMachine } from '@xstate/react';

import { flowMachine, visibleQuestions, previewCleanup, type Branch, type FlowContext } from './machine/flowMachine';
import { QUESTIONS, MATRIX_BRANCH_LABEL } from './machine/questions';
import { IslandMap } from './components/IslandMap';
import { Hero } from './components/Hero';
import { MatrixView } from './components/MatrixView';
import { Sidebar } from './components/Sidebar';
import { QuestionCard } from './components/QuestionCard';
import { MemoView } from './components/MemoView';
import { AgentWidget } from './components/AgentWidget';
import { StartScreen } from './components/StartScreen';
import { ProgressDrawer } from './components/ProgressDrawer';
import { ReadyPrompt, type ReadyStage } from './components/ReadyPrompt';
import { LangSwitch, tri, useLang } from './lib/i18n';
import { useDayPart, DAYPART_LABEL } from './lib/daypart';
import { ClickSparkles } from './components/ClickSparkles';
import { Landmark, LANDMARK_LABEL, type LandmarkId } from './components/Landmarks';
import { HotBar } from './components/HotBar';
import { ConfirmDialog, type ConfirmOptions } from './components/ConfirmDialog';
import { SpeechBubble } from './components/SpeechBubble';
import { MapPanel } from './components/MapPanel';
import { Mascot, MASCOT_LICENSE } from './components/Mascot';
import { WalkProgress } from './components/WalkProgress';
import { buildMemo } from './lib/memoBuilder';
import {
  saveDraft,
  loadDraft,
  clearAll,
  exportBackup,
  importBackup,
  downloadText,
  type DraftSnapshot,
} from './lib/storage';
import { fetchHealth, type HealthResponse } from './lib/api';
import { installGlobalSfx, isSfxOn, toggleSfx, playSfx } from './lib/sfx';
import { loadQuest, saveQuest, collectItem, dropItem, unlock, EMPTY_QUEST, type Quest } from './lib/quest';
import { XpBar } from './components/QuestPanel';
import { SKINS, skinIsDark } from './lib/quest';
import { ID_CARD_OFFICES, ID_CARD_BOOKING_URL, ID_CARD_PHONE } from './data/idcard';
import { UNIVERSITIES } from './data/universities';
import { WORK_MODES, JOB_ROLES, RISK_NOTICES } from './data/work';
import { CONTROL_POINTS, PERMIT_GUIDE, TRANSPORT_OPTIONS } from './data/travel';
import { STUDY_VISA_CHECKLIST } from './data/study';
import { StudyFinder } from './components/StudyFinder';
import { GoalHistory } from './components/GoalHistory';
import { GameplayPanel } from './components/GameplayPanel';
import { NpcTip } from './components/NpcTip';
import { RewardToast } from './components/RewardToast';
import { useRewardQueue } from './lib/reward';
import { loadWalkHistory, saveWalkHistory, markWalkNode } from './lib/walk';
import { loadGameplay, saveGameplay, checkIn, completeOnce, collectCoin, EMPTY_GAMEPLAY } from './lib/gameplay';
import { getSfxVolume, setSfxVolume } from './lib/sfx';
import { memoToPack } from './lib/pack';
import { StudyRecommendations } from './components/StudyRecommendations';
import { HkQuiz } from './components/HkQuiz';
import type { Field, Level } from './data/programs';
import { PixelWorld } from './components/PixelWorld';
import { PhraseCards } from './components/PhraseCards';
import { Onboarding } from './components/Onboarding';
import { BackToTop } from './components/BackToTop';
import { NewcomerKit } from './components/NewcomerKit';
import { MustDoChecklist } from './components/MustDoChecklist';
import { DitherBackdrop } from './components/DitherBackdrop';
import { PlanSummary } from './components/PlanSummary';
import { SiteSearch } from './components/SiteSearch';
import {
  buildMustDo, loadMustDo, saveMustDo, mustDoStats, emptyMustDoState,
  type MustDoState,
} from './lib/checklist';
import { loadMode, saveMode, type ViewMode } from './lib/mode';
import { bayerDither, DITHER_PALETTES, paletteFor } from './lib/dither';

type Screen = 'island' | 'matrix' | 'questions' | 'result';

const SCREEN_ORDER: Screen[] = ['island', 'matrix', 'questions', 'result'];

type ResultStep = 'checklist' | 'trip' | 'schools' | 'learn' | 'all';

/** 结果页分步：行程仅在选了旅游时出现，院校仅在选了学习时出现。 */
const RESULT_STEP_KEY: Record<ResultStep, string> = {
  checklist: 'result.step1',
  trip: 'result.step2',
  schools: 'result.step3',
  learn: 'result.step4',
  all: 'result.step5',
};

/** 结果页分步的悬停说明，让「清单」等按钮一眼看懂用途。 */
const RESULT_STEP_HINT: Record<ResultStep, string> = {
  checklist: '清单：按必办、建议办、选办分类的材料与步骤，可收进背包',
  trip: '行程：按天数排好的每日路线，可采纳推荐或刷新换一条',
  schools: '院校：22 所香港院校的专业、招生要求与官网链接',
  learn: '学习：粤语词卡、香港小知识与粤语/英语转述练习',
  all: '全部：一次看完所有内容，通关徽章与解锁奖励也在这里',
};

function visibleResultSteps(branches: Branch[]): ResultStep[] {
  const steps: ResultStep[] = ['checklist'];
  if (branches.includes('travel')) steps.push('trip');
  if (branches.includes('study')) steps.push('schools');
  steps.push('learn', 'all');
  return steps;
}


/** 步骤名的字典键，供三语切换使用。 */
const SCREEN_KEY: Record<Screen, string> = {
  island: 'nav.step1',
  matrix: 'nav.step2',
  questions: 'nav.step3',
  result: 'nav.step4',
};

const SCENE_KEY: Record<Branch, string> = { study: 'scene.study', work: 'game.sceneWork', travel: 'game.sceneTravel' };

const BRANCH_EMOJI: Record<Branch, string> = {
  study: '🎓',
  work: '💼',
  travel: '🧭',
};

export default function App() {
  const { t, lang, L } = useLang();
  const day = useDayPart();
  const [state, send] = useMachine(flowMachine);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [restoreReady, setRestoreReady] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [pendingCleanup, setPendingCleanup] = useState<
    { branch: Branch; fieldIds: string[] }[] | null
  >(null);
  const [pendingBranches, setPendingBranches] = useState<Branch[] | null>(null);
  /** 分支速览当前聚焦的分支（标签页） */

  const [confirmOpts, setConfirmOpts] = useState<ConfirmOptions | null>(null);
  const [sfxOn, setSfxOn] = useState(isSfxOn);
  const [crtOn, setCrtOn] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(loadMode);
  const [mustDo, setMustDo] = useState<MustDoState>(loadMustDo);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quest, setQuest] = useState<Quest>(() => loadQuest());
  const [readyStage, setReadyStage] = useState<ReadyStage | null>(null);
  /** 找学校学习界面（独立单屏，不干扰主流程） */
  const [showStudy, setShowStudy] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [sceneBranch, setSceneBranch] = useState<Branch | null>(null);
  const [resultStep, setResultStep] = useState<ResultStep>('checklist');
  /** 首页二级分页：plan=地图与下一步，extras=词卡/问答/工具箱/小任务 */
  const [islandPage, setIslandPage] = useState<'plan' | 'extras'>('plan');
  const [studyInit, setStudyInit] = useState<{ field: Field | 'all'; level: Level | 'all' }>({ field: 'all', level: 'all' });
  const sceneVisited = useRef<Record<Branch, Set<string>>>({ study: new Set(), work: new Set(), travel: new Set() });
  const logoClicks = useRef(0);
  const [walkHistory, setWalkHistory] = useState(loadWalkHistory);
  const [gameplay, setGameplay] = useState(loadGameplay);
  const rewards = useRewardQueue();
  const toastTimer = useRef<number | null>(null);
  const restoredRef = useRef(false);

  const context = state.context;
  const branches = context.branches;

  /** 屏幕由状态机状态唯一推导，避免出现两套真相。 */
  const screen: Screen = state.matches('island')
    ? 'island'
    : state.matches('matrix')
      ? 'matrix'
      : state.matches('result')
        ? 'result'
        : 'questions';

  // 结果页分步随已选目的动态调整；若当前步骤不再可见则回退到清单。
  const resultSteps = useMemo(() => visibleResultSteps(branches), [branches]);
  useEffect(() => {
    if (!resultSteps.includes(resultStep)) setResultStep('checklist');
  }, [resultSteps, resultStep]);

  // ---------- 首屏恢复本地草稿 ----------
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    void (async () => {
      const draft = await loadDraft();
      if (draft && (draft.branches.length > 0 || Object.keys(draft.answers).length > 0)) {
        send({
          type: 'RESTORE',
          answers: draft.answers,
          branches: draft.branches as Branch[],
          currentQuestionId: draft.currentQuestionId,
          visited: draft.visited,
          branchHistory: (draft.branchHistory ?? []) as FlowContext['branchHistory'],
          phase: draft.phase,
        });
        flash(L('已恢复上次的填写进度'));
      }
      setRestoreReady(true);
    })();
  }, [send]);

  // ---------- 自动保存（未登录也必须本地保存）----------
  useEffect(() => {
    if (!restoreReady) return;
    const draft: DraftSnapshot = {
      version: 1,
      answers: context.answers,
      branches: context.branches,
      currentQuestionId: context.currentQuestionId,
      visited: context.visited,
      branchHistory: context.branchHistory,
      phase: screen,
      updatedAt: new Date().toISOString(),
    };
    const timer = setTimeout(() => {
      void saveDraft(draft);
    }, 250);
    return () => clearTimeout(timer);
  }, [context.answers, context.branches, context.currentQuestionId, context.visited, screen, restoreReady]);

  // ---------- 经验值与成就 ----------
  useEffect(() => {
    saveQuest(quest);
  }, [quest]);

  /** 解锁成就并弹出提示（重复解锁不会重复加经验）。 */
  const grant = useCallback((id: string, tier: 'normal' | 'achievement' | 'legendary' = 'achievement') => {
    setQuest((q) => {
      const { quest: next, fresh } = unlock(q, id);
      if (fresh) {
        rewards.push({ id: fresh.id, title: fresh.title, hint: fresh.hint, xp: fresh.xp, tier });
      }
      return next;
    });
  }, [rewards.push]);

  // 目的选择相关成就
  useEffect(() => {
    if (context.branches.length >= 1) grant('first-island');
    if (context.branches.length === 3) grant('triple-line');
  }, [context.branches.length, grant]);

  // 答题相关成就（用状态机上下文计算，避免依赖下方声明的 visible）
  useEffect(() => {
    const answered = Object.keys(context.answers).length;
    if (answered >= 1) grant('first-answer');
    if (answered >= 8) grant('all-answered');
  }, [context.answers, grant]);

  // 收集相关成就
  useEffect(() => {
    if (quest.collected.length >= 5) grant('collector-5');
  }, [quest.collected.length, grant]);

  const handleCollect = useCallback((id: string) => {
    setQuest((q) => collectItem(q, id));
  }, []);

  const handleDrop = useCallback((id: string) => {
    setQuest((q) => dropItem(q, id));
  }, []);

  const handleRead = useCallback((id: string) => {
    setQuest((q) => {
      if (q.readIds.includes(id)) return q;
      const next = { ...q, readIds: [...q.readIds, id] };
      if (next.readIds.length >= 6) {
        const unlocked = unlock(next, 'reader');
        if (unlocked.fresh) {
          rewards.push({ id: unlocked.fresh.id, title: unlocked.fresh.title, hint: unlocked.fresh.hint, xp: unlocked.fresh.xp, tier: 'achievement' });
        }
        return unlocked.quest;
      }
      return next;
    });
  }, [rewards.push]);


  // ---------- 全局 8-bit 音效 / CRT 扫描线 ----------
  useEffect(() => installGlobalSfx(), []);

  useEffect(() => {
    document.body.classList.toggle('crt', crtOn);
    return () => document.body.classList.remove('crt');
  }, [crtOn]);

  // 全局模式：正文/按钮尺寸、信息密度、游戏化模块显隐统一由 body[data-mode] 驱动
  useEffect(() => {
    document.body.dataset.mode = viewMode;
    saveMode(viewMode);
  }, [viewMode]);

  // 必办清单完成状态本地持久化
  useEffect(() => { saveMustDo(mustDo); }, [mustDo]);

  const toggleMustDo = useCallback((id: string) => {
    setMustDo((prev) => {
      const done = { ...prev.done };
      if (done[id]) delete done[id];
      else done[id] = new Date().toISOString().slice(0, 16);
      return { done };
    });
    playSfx('click');
  }, []);

  // ---------- 后端能力探测 ----------
  useEffect(() => {
    void fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const visible = useMemo(() => visibleQuestions(context), [context]);

  // ---------- 步行节点完成记录（完成时间 / 奖励 / 说明） ----------
  useEffect(() => {
    setWalkHistory((prev) => {
      let next = prev;
      visible.forEach((q) => {
        if (context.answers[q.id] !== undefined && !next[q.id]) {
          next = markWalkNode(q.id, next, 15, q.title);
        }
      });
      if (next !== prev) saveWalkHistory(next);
      return next;
    });
  }, [visible, context.answers]);

  // ---------- 可玩性：签到与小任务（一次性，不刷分） ----------
  useEffect(() => saveGameplay(gameplay), [gameplay]);

  useEffect(() => {
    if (Object.keys(context.answers).length >= 1 && !gameplay.quests.includes('answer-one')) {
      const r = completeOnce(gameplay, 'answer-one', 'quest');
      if (r.fresh) {
        setGameplay(r.state);
        setQuest((q) => ({ ...q, xp: q.xp + 10 }));
      }
    }
  }, [context.answers, gameplay]);

  useEffect(() => {
    if (quest.collected.length >= 3 && !gameplay.quests.includes('collect-three')) {
      const r = completeOnce(gameplay, 'collect-three', 'quest');
      if (r.fresh) {
        setGameplay(r.state);
        setQuest((q) => ({ ...q, xp: q.xp + 15 }));
      }
    }
  }, [quest.collected.length, gameplay]);

  const handleCheckIn = useCallback(() => {
    const r = checkIn(gameplay);
    if (!r.fresh) return;
    setGameplay(r.state);
    setQuest((q) => ({ ...q, xp: q.xp + 5 }));
    rewards.push({ id: 'checkin-' + r.state.lastCheckIn, title: '每日签到', hint: '今天已签到，明天再来', xp: 5, tier: 'normal' });
  }, [gameplay, rewards.push]);

  const openStudy = useCallback((field: Field | 'all' = 'all', level: Level | 'all' = 'all') => {
    setStudyInit({ field, level });
    setShowStudy(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    playSfx('open');
    if (!gameplay.quests.includes('visit-study')) {
      const r = completeOnce(gameplay, 'visit-study', 'quest');
      if (r.fresh) {
        setGameplay(r.state);
        setQuest((q) => ({ ...q, xp: q.xp + 10 }));
      }
    }
  }, [gameplay]);
  const handleSceneVisit = useCallback((id: string) => {
    if (!sceneBranch) return;
    const seen = sceneVisited.current[sceneBranch];
    if (seen.has(id)) return;
    seen.add(id);
    if (seen.size >= 3) {
      const r = completeOnce(gameplay, `scene-explorer-${sceneBranch}`, 'quest');
      if (r.fresh) {
        setGameplay(r.state);
        setQuest((q) => ({ ...q, xp: q.xp + 12 }));
        rewards.push({ id: `scene-explorer-${sceneBranch}`, title: '像素探索者', hint: '你在场景中发现了三个互动点', xp: 12, tier: 'achievement' });
      }
    }
  }, [sceneBranch, gameplay, rewards.push]);

  const handleEasterEgg = useCallback((id: string) => {
    if (!sceneBranch) return;
    const eggId = `egg-${sceneBranch}-${id}`;
    const r = completeOnce(gameplay, eggId, 'egg');
    if (!r.fresh) return;
    setGameplay(r.state);
    setQuest((q) => ({ ...q, xp: q.xp + 20 }));
    rewards.push({ id: eggId, title: '隐藏彩蛋：像素港的老朋友', hint: '你找到了场景里藏起来的小秘密', xp: 20, tier: 'legendary' });
    flash('🎁 彩蛋触发！获得 20 积分');
  }, [sceneBranch, gameplay, rewards.push]);

  const handleCoin = useCallback((id: string) => {
    setGameplay((g) => collectCoin(g, id).state);
  }, []);

  const handleCoinAnswer = useCallback((id: string) => {
    setQuest((q) => ({ ...q, xp: q.xp + 5 }));
    rewards.push({ id: `coin-answer-${id}`, title: '金币小课堂', hint: '你答对了像素场景里的知识题', xp: 5, tier: 'normal' });
  }, [rewards.push]);

  const handleQuizCorrect = useCallback((id: string) => {
    const r = completeOnce(gameplay, `quiz-${id}`, 'quest');
    if (!r.fresh) return;
    setGameplay(r.state);
    setQuest((q) => ({ ...q, xp: q.xp + 5 }));
    rewards.push({ id: `quiz-${id}`, title: t('quiz.rewardTitle'), hint: t('quiz.rewardHint'), xp: 5, tier: 'normal' });
  }, [gameplay, rewards.push, t]);

  const quizCompleted = useMemo(
    () => gameplay.quests.filter((q) => q.startsWith('quiz-')).map((q) => q.slice(5)),
    [gameplay.quests],
  );

  const handleLogoEgg = useCallback(() => {
    logoClicks.current += 1;
    if (logoClicks.current < 5) return;
    logoClicks.current = 0;
    const r = completeOnce(gameplay, 'egg-logo', 'egg');
    if (!r.fresh) return;
    setGameplay(r.state);
    setQuest((q) => ({ ...q, xp: q.xp + 15 }));
    rewards.push({ id: 'egg-logo', title: t('egg.title'), hint: t('egg.hint'), xp: 15, tier: 'legendary' });
  }, [gameplay, rewards.push, t]);

  const currentQuestion = visible.find((q) => q.id === context.currentQuestionId) ?? visible[0];
  const currentIndex = visible.findIndex((q) => q.id === currentQuestion?.id);

  /**
   * 屏幕/题目/结果分步切换后的定位：
   * - 问答页：直接滚到当前题目卡片，避免回到页顶还要再往下翻；
   * - 其他屏：回到页顶。
   */
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (screen === 'questions') {
        const card = document.querySelector('.screen--quiz .question-card');
        const title = document.querySelector<HTMLElement>('.screen--quiz .question-card__title');
        if (card) {
          // scroll-margin-top 保证标题不被顶栏盖住；tabIndex=-1 使其可编程聚焦，
          // 键盘用户切题后焦点落在题目标题上，不用重新 Tab。
          if (title) {
            title.tabIndex = -1;
            title.focus({ preventScroll: true });
          }
          card.scrollIntoView({ behavior: 'auto', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 30);
    return () => window.clearTimeout(id);
  }, [screen, resultStep, currentQuestion?.id]);

  const memo = useMemo(
    () => buildMemo(context.answers, context.branches, context.answers.common_name as string),
    [context.answers, context.branches],
  );

  // 合成校验复用已缓存的 memo，避免每次点击重新生成整份备忘录造成卡顿。
  const requiredPack = useMemo(
    () => memoToPack(memo).filter((item) => item.kind === 'task'),
    [memo],
  );
  const flash = useCallback((msg: string) => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = window.setTimeout(() => {
      toastTimer.current = null;
      setToast(null);
    }, 2800);
  }, []);
  const handleCraft = useCallback(() => {
    if (quest.crafted) return;
    const enough = requiredPack.length > 0 && requiredPack.every((item) => quest.collected.includes(item.id));
    if (!enough) return;
    // 先计算奖励，再一次性提交状态，避免在 setState updater 内产生副作用（StrictMode 下会执行两次）。
    const { quest: after, fresh } = unlock({ ...quest, crafted: true }, 'crafted');
    setQuest({ ...after, craftCount: quest.craftCount + 1, skins: ['classic', 'forest'], outfits: ['classic', 'cap'], activeSkin: 'forest', activeOutfit: 'cap' });
    if (fresh) {
      rewards.push({ id: fresh.id, title: fresh.title, hint: fresh.hint, xp: fresh.xp, tier: 'legendary' });
      flash(L('🎉 合成成功！解锁「森林风光」背景与「戴帽子」刘看山，已自动换上，并在背包与皮肤面板查看。'));
      // 合成后跳到结果页「全部」，让用户立刻看到通关徽章与完整备忘录，而不是停在原地。
      setResultStep('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [quest, requiredPack, rewards.push, flash, L]);

  const selectSkin = useCallback((id: string) => {
    setQuest((q) => ({ ...q, activeSkin: id }));
    flash(L('背景已切换'));
  }, [flash]);
  const selectOutfit = useCallback((id: string) => {
    setQuest((q) => ({ ...q, activeOutfit: id }));
    flash(L('刘看山造型已切换'));
  }, [flash]);

  const activeSkin = SKINS.find((s) => s.id === quest.activeSkin) ?? SKINS[0];

  /** 必办清单：只列 type=must，标题/进度/徽章共用这一份统计。 */
  const mustDoItems = useMemo(() => buildMustDo(branches), [branches]);
  const mustStats = useMemo(() => mustDoStats(mustDoItems, mustDo), [mustDoItems, mustDo]);

  /** 同色系 4 阶抖动背景：皮肤优先、时段兜底，切换时只换色阶组。 */
  const ditherUrl = useMemo(
    () => bayerDither(DITHER_PALETTES[paletteFor(activeSkin.id, day.part)] ?? DITHER_PALETTES.ocean),
    [activeSkin.id, day.part],
  );
  const ditherTint = (DITHER_PALETTES[paletteFor(activeSkin.id, day.part)] ?? DITHER_PALETTES.ocean)[0]!;

  useEffect(() => () => { if (toastTimer.current !== null) window.clearTimeout(toastTimer.current); }, []);
  /** 切换语言时清掉旧语言生成的 toast，避免英文界面残留中文提示。 */
  useEffect(() => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = null;
    setToast(null);
  }, [lang]);

  // ---------- 岛屿地图：多选与变更确认 ----------
  const handleToggle = useCallback(
    (branch: Branch) => {
      const current = context.branches;
      const next = current.includes(branch)
        ? current.filter((b) => b !== branch)
        : [...current, branch];

      if (next.length === 0) {
        send({ type: 'SELECT_BRANCHES', branches: next });
        return;
      }

      // 取消某个分支 → 预览将被清理的字段，弹窗确认
      const removed = current.filter((b) => !next.includes(b));
      if (removed.length > 0) {
        const preview = previewCleanup(context.answers, next);
        if (preview.length > 0) {
          setPendingBranches(next);
          setPendingCleanup(preview);
          return;
        }
      }
      send({ type: 'SELECT_BRANCHES', branches: next });
    },
    [context.branches, context.answers, send],
  );

  const confirmCleanup = useCallback(() => {
    if (!pendingBranches) return;
    send({ type: 'SELECT_BRANCHES', branches: pendingBranches });
    setPendingBranches(null);
    setPendingCleanup(null);
    flash('已更新目的，并仅清理了不再相关的字段');
  }, [pendingBranches, send, flash]);

  const cancelCleanup = useCallback(() => {
    setPendingBranches(null);
    setPendingCleanup(null);
  }, []);

  // ---------- 备份导出 / 导入 / 清空 ----------
  const handleExportBackup = useCallback(async () => {
    const json = await exportBackup();
    downloadText(`pixelharbour-backup-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
    flash('✅ 备份文件已下载');
  }, [flash]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const res = await importBackup(text);
      if (res.ok) {
        send({
          type: 'RESTORE',
          answers: {},
          branches: [],
          currentQuestionId: null,
          visited: [],
        });
        const draft = await loadDraft();
        if (draft) {
          send({
            type: 'RESTORE',
            answers: draft.answers,
            branches: draft.branches as Branch[],
            currentQuestionId: draft.currentQuestionId,
            visited: draft.visited,
          });
        }
        flash('✅ 备份已恢复');
      } else {
        flash(`❌ ${res.message}`);
      }
    },
    [send, flash],
  );

  const handleClear = useCallback(() => {
    setConfirmOpts({
      title: '清空本地数据',
      danger: true,
      confirmText: '确认清空',
      cancelText: '先不清空',
      message: (
        <>
          <p style={{ marginTop: 0 }}>
            将删除本机保存的全部草稿、目的选择、答题记录与偏好设置。
            {L('此操作')}<strong>{L('不可撤销')}</strong>{L('，但不会影响线上账号数据。')}
          </p>
          <p className="muted" style={{ marginBottom: 0 }}>
            建议先「导出备份」再清空。
          </p>
        </>
      ),
      onCancel: () => setConfirmOpts(null),
      onConfirm: () => {
        setConfirmOpts(null);
        void clearAll();
        send({ type: 'RESET' });
        // XP / 金币 / 徽章 / 皮肤 / 步行记录同属「本地数据」，一并归零，
        // 否则弹窗承诺的「清空」与界面残留的 XP 自相矛盾。
        setQuest({ ...EMPTY_QUEST });
        setGameplay({ ...EMPTY_GAMEPLAY, quests: [], eggs: [], coins: [] });
        setWalkHistory({});
        setMustDo(emptyMustDoState());
        setResultStep('checklist');
        flash(L('已清空本地数据，积分与徽章已归零'));
      },
    });
  }, [send, flash]);

  const jumpTo = useCallback(
    (id: string) => {
      send({ type: 'JUMP', id });
    },
    [send],
  );

  /** 步骤条跳转：结果页需要先生成备忘录，其他步骤直接切。 */
  const jumpToScreen = useCallback(
    (target: 'island' | 'matrix' | 'questions' | 'result') => {
      if (target === state.value) return;
      if (target === 'island') send({ type: 'GOTO_ISLAND' });
      else if (target === 'matrix') {
        send({ type: 'CONFIRM_BRANCHES' });
      } else if (target === 'questions') {
        send({ type: 'CONFIRM_BRANCHES' });
      } else {
        // 步骤条直达：无论当前处于哪一步，都先补齐前置状态再生成
        if (state.value !== 'questions' && state.value !== 'result') {
          send({ type: 'CONFIRM_BRANCHES' });
        }
        send({ type: 'GENERATE_RESULT' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [send, state.value],
  );

  const goNext = useCallback(() => {
    const q = visible[currentIndex];
    if (q && context.answers[q.id] === undefined && !q.required) {
      flash(L('已跳过「') + q.title + L('」，可返回补填'));
    }
    send({ type: 'NEXT' });
  }, [send, visible, currentIndex, context.answers, flash, L]);

  const goPrev = useCallback(() => {
    send({ type: 'PREV' });
  }, [send]);

  const generateResult = useCallback(() => {
    const unanswered = visible.filter((q) => context.answers[q.id] === undefined);
    const unfinished = unanswered.filter((q) => q.required);
    if (unanswered.length > 0) {
      setConfirmOpts({
        title: L('还有题目未回答'),
        confirmText: L('仍要生成'),
        cancelText: L('回去补答'),
        message: (
          <>
            <p style={{ marginTop: 0 }}>
              {unfinished.length > 0
                ? L('还有必填项未答，结果可能不完整。')
                : L('还有题目未答，结果可能不完整。')}
            </p>
            <p className="muted">{L('未答')} {unanswered.length} {L('题')}：
              {unanswered.slice(0, 6).map((q) => L(q.title)).join('、')}
              {unanswered.length > 6 ? '…' : ''}
            </p>
          </>
        ),
        onCancel: () => setConfirmOpts(null),
        onConfirm: () => {
          setConfirmOpts(null);
          send({ type: 'GENERATE_RESULT' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      });
      return;
    }
    send({ type: 'GENERATE_RESULT' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [send, visible, context.answers, L]);

  // 页面级：手动打印
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** 每一步的 NPC 提示（点击气泡可翻页） */
  const hints: string[] = (() => {
    if (screen === 'island')
      return [
        L('欢迎来到像素港！我是刘看山。先用鼠标点选你的目的岛，可以多选。'),
        L('学习岛是晨光校园，工作岛是夜色写字楼，旅游岛是白昼港湾——选好后我会划船过去。'),
      ];
    if (screen === 'matrix')
      return [
        L('先看全貌再填细节：这张矩阵把「需求 → 所需条件 → 材料」一次摊开。'),
        L('别被条目吓到，其中只有一部分会落到你身上，下一步才问你个人情况。'),
      ];
    if (screen === 'questions')
      return [
        L('按你的情况逐题回答即可，不适用的题目会自动跳过。'),
        L('答到哪一步都会自动存到本机，关掉页面也不怕丢。'),
        L('右上角可以随时改目的，我也只清理不再相关的那部分答案。'),
      ];
    return [
      L('旅程完成！所有材料、步骤、模板都收进了背包，点格子就能展开。'),
      L('需要打印就按「打印 / 导出 PDF」，纸质版带去办事处最稳。'),
    ];
  })();

  // 进入新阶段时让刘看山换装问一句「准备好了吗」（每阶段一次）
  useEffect(() => {
    if (screen === 'matrix') setReadyStage('matrix');
    else if (screen === 'questions' && currentQuestion?.id === visible[0]?.id) setReadyStage('questions');
    // 结果页不弹：流程已走完，再拦一次只会挡住背包
  }, [screen, currentQuestion?.id, visible]);

  const BRANCH_KEY: Record<Branch, string> = { study: 'branch.study', work: 'branch.work', travel: 'branch.travel' };
  const pathLabel = branches.length
    ? branches.map((b) => `${BRANCH_EMOJI[b]} ${t(BRANCH_KEY[b])}`).join(' → ')
    : L('尚未选择目的');

  return (
    <div
      className="app-shell"
      data-skin={quest.activeSkin}
      data-skin-dark={skinIsDark(quest.activeSkin) ? '1' : '0'}
      data-outfit={quest.activeOutfit}
      style={{
        ['--skin-bg' as string]: activeSkin.bg,
        ['--skin-paper' as string]: activeSkin.paper,
        ['--skin-ink' as string]: activeSkin.ink,
        ['--skin-accent' as string]: activeSkin.accent,
        ['--skin-pattern' as string]: activeSkin.pattern,
        ['--dither-url' as string]: ditherUrl,
      }}
    >
      <DitherBackdrop url={ditherUrl} tint={ditherTint} />
      <header className="topbar">
        <button
          type="button"
          className="btn btn--sm sidebar-toggle"
          onClick={() => setSidebarOpen((v) => !v)}
          aria-label="切换侧边栏"
          title={L('点开查看每题进度，点题目可直接跳过去修改')}
        >
          ☰ {t('nav.progress')}
        </button>

        <a className="topbar__brand" href="#top" onClick={handleLogoEgg} title={t('egg.hint')}>
          <Mascot scale={2} pose="idle" />
          像素港 PixelHarbour
        </a>
        <button
          type="button"
          className="btn btn--sm btn--ghost topbar__home"
          title={L('回到首页重新选择目的')}
          onClick={() => { setShowStudy(false); setSceneBranch(null); jumpToScreen('island'); }}
        >
          🏠 {L('首页')}
        </button>
        <span className="topbar__tagline">{pathLabel}</span>

        <XpBar quest={quest} />

        <div className="topbar__spacer" />

        <div className="topbar__actions">
          <button
            type="button"
            className="daychip"
            title={L('按本地时间自动切换；点一下可手动切到下一档')}
            onClick={day.cycle}
          >
            {day.icon} {lang === 'en' ? DAYPART_LABEL[day.part].en : day.label}
          </button>
          <label className="volume-control" title={L('音量')}>
            🔊
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              defaultValue={getSfxVolume()}
              onChange={(e) => setSfxVolume(Number(e.target.value))}
              aria-label="Volume"
            />
          </label>
          <button
            type="button"
            className="btn btn--sm btn--ghost help-reopen"
            title={L('重看新手引导')}
            onClick={() => { playSfx('open'); setShowOnboarding(true); }}
          >
            ❓ {lang === 'en' ? 'Guide' : '引导'}
          </button>
          <LangSwitch />
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            aria-pressed={sfxOn}
            title={L('开关 8-bit 音效')}
            onClick={() => setSfxOn(toggleSfx())}
          >
            {sfxOn ? `🔊 ${t('nav.sound')}` : `🔇 ${t('nav.mute')}`}
          </button>
          <button
            type="button"
            className="btn btn--sm btn--ghost topbar__search"
            title={L('全站搜索：签注 / IANG / 租房')}
            onClick={() => setSearchOpen(true)}
          >
            🔎 {L('搜索')}
          </button>
          <button
            type="button"
            className="btn btn--sm btn--ghost topbar__settings"
            aria-expanded={settingsOpen}
            title={L('设置：模式、时段、音量、备份')}
            onClick={() => setSettingsOpen((v) => !v)}
          >
            ⚙ {L('设置')}
          </button>
        </div>
      </header>

      {settingsOpen ? (
        <div className="settings-drawer" role="region" aria-label={L('设置抽屉')}>
          <div className="settings-drawer__head">
            <strong>⚙ {L('设置')}</strong>
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSettingsOpen(false)} aria-label={L('关闭设置')}>✕</button>
          </div>
          <div className="settings-drawer__row">
            <span>{L('阅读模式')}</span>
            <div className="mode-switch" role="group" aria-label={L('阅读模式')}>
              {(['normal', 'elder', 'student', 'focus'] as ViewMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`btn btn--sm ${viewMode === m ? 'btn--primary' : 'btn--ghost'}`}
                  aria-pressed={viewMode === m}
                  onClick={() => { setViewMode(m); flash(L(`已切换到${m === 'normal' ? '标准' : m === 'elder' ? '长辈' : m === 'student' ? '学生' : '专注'}模式`)); }}
                >
                  {L(m === 'normal' ? '标准' : m === 'elder' ? '长辈' : m === 'student' ? '学生' : '专注')}
                </button>
              ))}
            </div>
          </div>
          <p className="settings-drawer__hint">
            {L('长辈模式放大字号与按钮并隐藏游戏化内容；学生/专注模式只留清单与工具箱。')}
          </p>
          <div className="settings-drawer__row settings-drawer__tools">
            <button type="button" className="daychip" title={L('切换时段')} onClick={day.cycle}>{day.icon} {lang === 'en' ? DAYPART_LABEL[day.part].en : day.label}</button>
            <label className="volume-control" title={L('音量')}>🔊
              <input type="range" min={0} max={1} step={0.1} defaultValue={getSfxVolume()} onChange={(e) => setSfxVolume(Number(e.target.value))} aria-label="Volume" />
            </label>
            <button type="button" className="btn btn--sm btn--ghost" title={L('重看新手引导')} onClick={() => { playSfx('open'); setShowOnboarding(true); }}>❓ {L('引导')}</button>
            <LangSwitch />
            <button type="button" className="btn btn--sm btn--ghost" aria-pressed={sfxOn} onClick={() => setSfxOn(toggleSfx())}>{sfxOn ? `🔊 ${t('nav.sound')}` : `🔇 ${t('nav.mute')}`}</button>
            <button type="button" className="btn btn--sm btn--ghost" aria-pressed={crtOn} title={L('CRT 复古扫描线，默认关闭')} onClick={() => { playSfx('click'); setCrtOn((v) => !v); }}>{crtOn ? '▤ CRT' : '▢ CRT'}</button>
            <label className="btn btn--sm btn--ghost" style={{ cursor: 'pointer' }}>
              {L('恢复记录')}
              <input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportBackup(file);
                e.target.value = '';
              }} />
            </label>
            <button type="button" className="btn btn--sm btn--ghost" onClick={handleExportBackup}>💾 {t('nav.export')}</button>
            <button type="button" className="btn btn--sm btn--danger" onClick={handleClear}>🗑️ {t('nav.clear')}</button>
          </div>
        </div>
      ) : null}

      <SiteSearch musts={mustDoItems} open={searchOpen} onClose={() => setSearchOpen(false)} />

      <HotBar />

      <div className="app-main" style={showStudy ? { display: 'none' } : undefined}>
        <Sidebar
          questions={visible}
          currentQuestionId={currentQuestion?.id ?? null}
          answers={context.answers}
          branches={branches}
          visited={context.visited}
          onJump={jumpTo}
          onBack={goPrev}
          onForward={goNext}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <main className="content-col" id="top">
          {toast ? (
            <div className="notice notice--ok" role="status">
              {toast}
            </div>
          ) : null}

          {/* ========== 屏幕一：岛屿地图 ========== */}
          {screen === 'island' ? (
            <div className="screen" data-skin-decor={activeSkin.decor}>
              <ScreenHead screen={screen} branches={branches} onJump={jumpToScreen} />
              <div className="npc-strip">
                <Mascot pose="wave" scale={3} official label="刘看山在港口打招呼" />
                <SpeechBubble name="刘看山" lines={hints} speed={22} />
              </div>
              <div className={`island-plan ${islandPage === 'plan' ? '' : 'is-hidden'}`}>
                <Hero
                  branchCount={branches.length}
                  onStart={() => {
                    document.querySelector('.island-map')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
                <div className="panel island-main">
                  <h2 className="panel__title">{L('选择你的目的（可多选）')}</h2>
                  <p className="panel__sub">
                    {L('每座岛是一条来港路径：学习岛是晨光中的校园，工作岛是夜色里的写字楼，旅游岛是白昼的港湾。选好后吉祥物会划船 / 走路 / 跳跃抵达，再展开专属问题。')}
                  </p>

                  <IslandMap
                    selected={branches}
                    onToggle={handleToggle}
                    onConfirm={() => {
                      send({ type: 'CONFIRM_BRANCHES' });
                    }}
                  />
                  {branches.includes('study') ? (
                    <div className="notice notice--info study-entry">
                      <span className="notice__title">🎓 {t('study.title')}</span>
                      <span>{t('study.subtitle')}</span>
                      <button type="button" className="btn btn--sm btn--primary" onClick={() => openStudy()} data-sfx="confirm">
                        {t('study.visit')} →
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="island-pages" role="tablist" aria-label={t('island.page1')}>
                <button type="button" role="tab" aria-selected={islandPage === 'plan'} className={`btn btn--sm ${islandPage === 'plan' ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setIslandPage('plan')} data-sfx="click">{t('island.page1')}</button>
                <button type="button" role="tab" aria-selected={islandPage === 'extras'} className={`btn btn--sm ${islandPage === 'extras' ? 'btn--primary' : 'btn--ghost'}`} onClick={() => { setIslandPage('extras'); try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch { /* 忽略 */ } }} data-sfx="confirm">{t('island.page2')}</button>
                <span className="island-pages__hint">{t('island.page2Hint')}</span>
              </div>

              <div className={`panel island-extras ${islandPage === 'extras' ? '' : 'is-hidden'}`}>
                {islandPage === 'extras' ? (
                  <button type="button" className="btn btn--sm btn--ghost island-pages__back" onClick={() => { setIslandPage('plan'); try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch { /* 忽略 */ } }} data-sfx="click">← {t('island.page1')}</button>
                ) : null}
                <NpcTip storageKey="island" lines={[
                  L('选中岛屿时，白色指示物会上下跳动表示当前目标。'),
                  L('像素角色会沿道路行走，遇到建筑或桌椅会自动绕开，不会穿模。'),
                ]} />
                <NewcomerKit branches={branches} />
                <GameplayPanel state={gameplay} onCheckIn={handleCheckIn} onOpenStudy={openStudy} />
                <HkQuiz completed={quizCompleted} onCorrect={handleQuizCorrect} />
                <div className="notice notice--info scene-entry">
                  <span className="notice__title">🕹️ {t('game.sceneTitle')}</span>
                  <span>{t('game.sceneDesc')}</span>
                  <button type="button" className="btn btn--sm btn--primary" onClick={() => { setSceneBranch(branches.includes('study') ? 'study' : branches[0] ?? 'study'); playSfx('open'); }} data-sfx="confirm">
                    {t('game.sceneEnter')} →
                  </button>
                </div>

                <div className="landmark-strip" aria-label="香港地标">
    <span className="landmark-strip__label">{L('香港 · 你会遇到')}</span>
    {(['skyline', 'ferris', 'tram', 'bigbudda', 'hightrain', 'ferry'] as LandmarkId[]).map((id) => (
      <span key={id} className="landmark-strip__item" title={L(LANDMARK_LABEL[id])}>
        <Landmark id={id} size={40} />
        <span>{L(LANDMARK_LABEL[id])}</span>
      </span>
    ))}
  </div>

          <div className="history-wrap">
            <GoalHistory
              history={context.branchHistory}
              currentBranches={branches}
              onJumpToIsland={() => send({ type: 'GOTO_ISLAND' })}
            />
          </div>
              </div>
            </div>
          ) : null}

          {/* ========== 屏幕二：需求条件矩阵 ========== */}
          {screen === 'matrix' ? (
            <div className="screen screen--wide" data-skin-decor={activeSkin.decor}>
              <ScreenHead screen={screen} branches={branches} onJump={jumpToScreen} />
              <MatrixView
                selectedBranches={branches}
                onAcknowledge={() => {
                  send({ type: 'CONFIRM_BRANCHES' });
                }}
              />
       {/* 分支速览已移除：与备忘录内容重复，且把页面拉到 5000px+ */}
       <p className="muted" style={{ marginTop: 10 }}>
  {L('材料清单与官方入口会在生成备忘录后按分类给出。')}
       </p>
            </div>
          ) : null}

          {/* ========== 屏幕三：个人情况问答 ========== */}
          {screen === 'questions' && currentQuestion ? (
            <div className="screen screen--quiz" data-skin-decor={activeSkin.decor}>
              <ScreenHead screen={screen} branches={branches} onJump={jumpToScreen} />

              <div className="panel panel--tight">
                <div className="row">
                  <span className="muted">
                  {t('q.count', { a: currentIndex + 1, b: visible.length })}
                  </span>
                  <div className="spacer" />
                  <button type="button" className="btn btn--sm btn--ghost" onClick={() => send({ type: 'GOTO_ISLAND' })}>
                    🗺️ {t('q.changeGoal')}
                  </button>
                </div>
              </div>

              <div className="npc-strip npc-strip--compact">
                <Mascot pose="think" scale={2} official label="刘看山在思考" />
                <SpeechBubble name="刘看山" lines={hints} speed={18} />
              </div>

              <QuestionCard
                key={currentQuestion.id}
                question={currentQuestion}
                value={context.answers[currentQuestion.id]}
                onAnswer={(value) => send({ type: 'ANSWER', id: currentQuestion.id, value })}
              />

              <div className="toolbar">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={goPrev}
                  disabled={currentIndex <= 0}
                >
                  ← {t('q.prev')}
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={goNext}
                  disabled={currentIndex >= visible.length - 1}
                >
                  {t('q.next')} →
                </button>
                <button type="button" className="btn btn--grape" onClick={generateResult}>
                  📋 {t('q.make')}
                </button>
              </div>

       {/* 进度与已答内容：全部收进抽屉，避免页面继续变长 */}
       <ProgressDrawer
         questions={visible}
  answers={context.answers}
  branches={branches}
         currentQuestionId={currentQuestion?.id ?? null}
         onJump={jumpTo}
         onGoResult={generateResult}
         onGoMatrix={() => send({ type: 'CONFIRM_BRANCHES' })}
       />
            </div>
          ) : null}

          {/* ========== 屏幕四：备忘录结果 ========== */}
          {screen === 'result' ? (
            <div className={`screen screen--wide result-step-${resultStep}`}>
              <div className="result-steps" role="tablist" aria-label={t('result.stepHint')}>
                <button
                  type="button"
                  className="btn btn--sm btn--ghost result-home"
                  title={L('回到首页，重新选择目的')}
                  onClick={() => jumpToScreen('island')}
                  data-sfx="click"
                >
                  🏠 {L('回首页')}
                </button>
                {resultSteps.map((step) => (
                  <button key={step} type="button" role="tab" aria-selected={resultStep === step}
                    className={`btn btn--sm ${resultStep === step ? 'btn--primary' : 'btn--ghost'}`}
                    title={L(RESULT_STEP_HINT[step])}
                    onClick={() => setResultStep(step)} data-sfx="click">
                    {t(RESULT_STEP_KEY[step])}
                  </button>
                ))}
                <span className="muted">{t('result.stepHint')}</span>
              </div>
              <section className="panel no-print result-journey">
                <h3 className="panel__title">
                  <span aria-hidden="true">🏁</span>{' '}
                  {mustStats.complete
                    ? L('必办清单已全部完成，启航徽章已点亮')
                    : L(`还差 ${mustStats.remaining} 件事`)}
                </h3>
                <WalkProgress
                  answered={visible.filter((q) => context.answers[q.id] !== undefined).length}
                  total={visible.length}
                  currentIndex={currentIndex}
                  labels={visible.map((q) => q.title)}
                  nodeIds={visible.map((q) => q.id)}
                  answeredIds={visible.filter((q) => context.answers[q.id] !== undefined).map((q) => q.id)}
                  records={walkHistory}
                  onJump={(id) => { send({ type: 'JUMP', id }); send({ type: 'BACK' }); }}
                />
              </section>

              {/* P0：独立必办清单（打勾划掉）与方案摘要，与背包收集玩法并存 */}
              <PlanSummary
                branches={branches}
                musts={mustDoItems}
                doneCount={mustStats.done}
                onGoChecklist={() => document.querySelector('#mustdo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              />
              <MustDoChecklist
                items={mustDoItems}
                state={mustDo}
                onToggle={toggleMustDo}
                onAllDone={() => {
                  flash(L('🎉 必办清单全部完成，启航徽章已点亮'));
                  playSfx('success');
                }}
              />
              {branches.includes('study') ? (
                <StudyRecommendations answers={context.answers} onOpenFinder={openStudy} />
              ) : null}
              <HkQuiz completed={quizCompleted} onCorrect={handleQuizCorrect} />
              <PhraseCards />
              <MemoView
  doc={memo}
  quest={quest}
         onCollect={handleCollect}
         onDrop={handleDrop}
  onCraft={handleCraft}
         onRead={handleRead}
         prefs={Array.isArray(context.answers.tr_prefs) ? (context.answers.tr_prefs as string[]) : []}
         days={Number(context.answers.tr_days) || 3}
         age={String(context.answers.tr_age ?? '')}
         pace={String(context.answers.tr_pace ?? '')}
         travelDoc={String(context.answers.tr_doc ?? '')}
         branches={branches}
         onEdit={() => send({ type: 'GOTO_ISLAND' })}
         onBackToQuestions={() => send({ type: 'BACK' })}
         onSelectSkin={selectSkin}
         onSelectOutfit={selectOutfit}
       />
            </div>
          ) : null}
        </main>
      </div>

      {sceneBranch ? (
        <div className="modal-backdrop scene-backdrop" role="dialog" aria-modal="true" aria-label={t('game.sceneTitle')}>
          <div className="modal scene-modal">
            <div className="modal__head">
              <span>🕹️ {t('game.sceneTitle')}</span>
              <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSceneBranch(null)} aria-label={t('common.close')} data-sfx="close">✕</button>
            </div>
            <div className="scene-modal__tabs" role="tablist">
              {(['study', 'work', 'travel'] as Branch[]).map((b) => (
                <button key={b} type="button" role="tab" aria-selected={sceneBranch === b}
                  className={`btn btn--sm ${sceneBranch === b ? 'btn--primary' : 'btn--ghost'}`}
                  onClick={() => setSceneBranch(b)} data-sfx="click">
                  {BRANCH_EMOJI[b]} {t(SCENE_KEY[b])}
                </button>
              ))}
            </div>
            <div className="modal__body">
              <PixelWorld branch={sceneBranch} onVisit={handleSceneVisit} onEasterEgg={handleEasterEgg}
                onCoin={handleCoin} onCoinAnswer={handleCoinAnswer} collectedCoins={gameplay.coins} />
            </div>
          </div>
        </div>
      ) : null}

      {showStudy ? (
        <main className="content-col" id="top">
          <StudyFinder onBack={() => setShowStudy(false)} initialField={studyInit.field} initialLevel={studyInit.level} />
        </main>
      ) : null}

      <footer className="footer">
        <div className="footer__grid">
          <div>
            <strong>{t('app.name')} PixelHarbour</strong>
            <br />
            {L('原创品牌，独立部署。与任何第三方站点无数据、账号、Cookie、统计或部署关联。')}
            <br />
            {L('吉祥物')}「{L(MASCOT_LICENSE.codename)}」：{L(MASCOT_LICENSE.source)}，
            <span className="badge badge--pending">{L(MASCOT_LICENSE.badge)}</span>
          </div>
          <div>
            <strong>{L('能力状态')}</strong>
            <br />
            {L('知乎开放平台')}：{health?.capabilities.zhihuAuthorized ? L('已授权') : L('未授权（公开来源降级）')}
            <br />
            {L('地图服务')}：{health?.capabilities.mapEnabled ? L('已启用') : L('未配置（列表模式）')}
            <br />
            {L('本地自动保存：始终开启（未登录亦可）')}
          </div>
          <div>
            <strong>{L('免责声明')}</strong>
            <br />
            {L('本站内容仅为信息整理与导航，不构成法律或专业建议。 所有办理要求、费用与时间以香港入境事务处及相关机构最新公告为准。')}
          </div>
        </div>
        <div>
          {L('数据本地存储于你的浏览器（IndexedDB + localStorage），不会上传到任何第三方。 搜索请求经由本站后端代理转发，密钥仅存在于服务端。')}
        </div>
        <details className="footer-changelog">
          <summary>{L('本次更新 · 2026-12-06')}</summary>
          <ul>
            <li>{L('修复追加目的后答案按题序错配，完成状态改为按题目 ID 判定。')}</li>
            <li>{L('首次进入回到上次所在阶段；「看完了，开始」现在真的进入填情况。')}</li>
            <li>{L('清空数据同步归零积分、徽章与金币；生成备忘录前提示未答题。')}</li>
            <li>{L('新增新手工具箱：香港 101、术语词典、费用总表（可导出 CSV）、情景对比。')}</li>
            <li>{L('补全英文文案与缺失回退；知乎热榜默认折叠为「港口广播」。')}</li>
            <li>{L('通关徽章改名「启航徽章」；按钮四态、焦点框与减少动效支持。')}</li>
          </ul>
        </details>
      </footer>

      <AgentWidget
        branches={branches}
        onJumpToResult={generateResult}
        isMapReady={Boolean(health?.capabilities.mapEnabled)}
        viewMode={viewMode}
        onModeChange={setViewMode}
      />
      <BackToTop />

      <StartScreen onStart={() => flash(L('欢迎来到像素港 · 选择你的目的岛'))} />

      <Onboarding forceOpen={showOnboarding} onClose={() => setShowOnboarding(false)} />

      {readyStage ? (
 <ReadyPrompt
   stage={readyStage}
          onConfirm={() => {
            const stage = readyStage;
            setReadyStage(null);
            if (stage === 'matrix') {
              // 文案「看完了，开始」必须真的进入填情况阶段并滚到顶部
              send({ type: 'CONFIRM_BRANCHES' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } else if (stage === 'result') {
              document.querySelector('.backpack, .result-journey')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
          onDismiss={() => setReadyStage(null)}
        />
      ) : null}

      <ConfirmDialog options={confirmOpts} />

      <ClickSparkles />

      <RewardToast item={rewards.current} onClose={rewards.dismiss} />

      {/* 目的变更确认弹窗 */}
      {pendingCleanup && pendingBranches ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal__head">{L('确认清理无关字段')}</div>
            <div className="modal__body">
              <p>
                {L('你的目的发生了变化。以下字段属于')}<strong>{L('已取消的分支')}</strong>，
                {L('清理后')}<strong>{L('共通字段与其他分支的答案会完整保留')}</strong>：
              </p>
              <ul className="memo-list">
                {pendingCleanup.map((c) => (
                  <li key={c.branch}>
                    <strong>{L(MATRIX_BRANCH_LABEL[c.branch])}</strong>
                    ：{c.fieldIds.length} {L('项')}
                    <ul className="memo-list">
                      {c.fieldIds.map((id) => (
                        <li key={id}>
                          {L(QUESTIONS.find((q) => q.id === id)?.title ?? id)}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
              <div className="notice notice--info">
                {L('清理后仍可在侧边栏查看目的变更历史，随时可以改回来。')}
              </div>
            </div>
            <div className="modal__foot">
              <button type="button" className="btn btn--ghost" onClick={cancelCleanup}>
                {L('取消，保持原样')}
              </button>
              <button type="button" className="btn btn--primary" onClick={confirmCleanup}>
                {L('确认清理并继续')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** 步骤指示头：显示当前处于哪一步、已选目的。 */
function ScreenHead({
  screen,
  branches,
  onJump,
}: {
  screen: Screen;
  branches: Branch[];
  /** 点击步骤条直接跳转（含直达结果页） */
  onJump?: (s: Screen) => void;
}) {
  const { t, L } = useLang();
  const idx = SCREEN_ORDER.indexOf(screen);
  return (
    <div className="screen__head">
      <h1 className="screen__title">
        <Mascot scale={1.6} pose={screen === 'result' ? 'salute' : 'idle'} />
        {t(SCREEN_KEY[screen])}
      </h1>
      <div className="screen__steps">
        {SCREEN_ORDER.map((s, i) => (
          <button
            key={s}
            type="button"
            className={`screen__step ${s === screen ? 'is-active' : ''} ${
              i < idx ? 'is-done' : ''
            }`}
            onClick={() => onJump?.(s)}
            title={`${L('跳到')}「${t(SCREEN_KEY[s])}」`}
          >
            {i < idx ? '✓ ' : ''}
            {t(SCREEN_KEY[s])}
          </button>
        ))}
      </div>
      {branches.length ? (
        <span className="screen__steps" style={{ marginLeft: 0 }}>
          {branches.map((b) => (
            <span key={b} className="screen__branch">
              {L(MATRIX_BRANCH_LABEL[b])}
            </span>
          ))}
        </span>
      ) : null}
    </div>
  );
}

/**
 * 分支速览：按已选目的分标签页展示，只显示对应分支的内容。
 * 只选「来港工作」时，这里不会出现港校列表、学签材料或旅游口岸。
 */
export function BranchDigest({
  branches,
  active,
  onTab,
  mapEnabled,
}: {
  branches: Branch[];
  active: Branch | null;
  onTab: (b: Branch) => void;
  mapEnabled: boolean;
}) {
  const { L } = useLang();
  if (branches.length === 0) return null;
  const current = active && branches.includes(active) ? active : branches[0]!;

  return (
    <section className="panel">
      <h2 className="panel__title">{L('分支速览 · 只显示你选中的那一条')}</h2>
      <p className="panel__sub">
        {L('切换标签查看对应分支的关键材料与官方依据。未选中的分支不会出现在本页。')}
      </p>

      <div className="digest-tabs" role="tablist" aria-label={L('分支速览')}>
        {branches.map((b) => (
          <button
            key={b}
            type="button"
            role="tab"
            aria-selected={b === current}
            className={`digest-tab ${b === current ? 'is-active' : ''}`}
            onClick={() => onTab(b)}
          >
            {BRANCH_EMOJI[b]} {L(MATRIX_BRANCH_LABEL[b])}
          </button>
        ))}
      </div>

      <div className="digest-body" role="tabpanel">
        {current === 'study' ? <StudyDigest /> : null}
        {current === 'work' ? <WorkDigest /> : null}
        {current === 'travel' ? <TravelDigest /> : null}
        {current !== 'travel' ? <IdCardDigest mapEnabled={mapEnabled} /> : null}
      </div>
    </section>
  );
}

/** 学习分支速览。 */
function StudyDigest() {
  const { L } = useLang();
  return (
    <div className="digest-pane">
      <h3 className="digest-pane__title">{L('港校官方招生链接')}</h3>
      <p className="muted" style={{ fontSize: 10 }}>
        以下链接于 2026-12-04 实测可达，标注了来源与更新时间。
      </p>
      <div className="matrix-wrap">
        <table className="matrix">
          <thead>
            <tr>
              <th style={{ width: 92 }}>{L('院校')}</th>
              <th>{L('官方招生 / 申请页面')}</th>
              <th style={{ width: 190 }}>{L('备用入口')}</th>
              <th style={{ width: 104 }}>{L('来源与更新')}</th>
            </tr>
          </thead>
          <tbody>
            {UNIVERSITIES.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.shortName}</strong>
                  <div className="muted" style={{ marginTop: 3 }}>
                    {u.highlights.slice(0, 2).join('；')}
                  </div>
                </td>
                <td>
                  <a href={u.admissionsUrl} target="_blank" rel="noopener noreferrer nofollow">
                    {u.admissionsUrl}
                  </a>
                </td>
                <td>
                  {u.extraLinks?.map((l) => (
                    <div key={l.url}>
                      <a href={l.url} target="_blank" rel="noopener noreferrer nofollow">
                        {l.label}
                      </a>
                    </div>
                  ))}
                </td>
                <td className="muted">
                  {u.source}
                  <br />{L('更新')} {u.updatedAt}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="digest-pane__title">{L('学生签材料清单（摘要）')}</h3>
      <ul className="memo-list">
        {STUDY_VISA_CHECKLIST.slice(0, 8).map((c) => (
          <li key={c.id}>
            <strong>{c.title}</strong>
            <span className="muted"> · {c.timing}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 工作分支速览。 */
const RISK_BADGE = tri('高风险', '高風險', 'High risk');
const NOTE_BADGE = tri('提醒', '提醒', 'Note');

function WorkDigest() {
  const { L, tr } = useLang();
  return (
    <div className="digest-pane">
      <h3 className="digest-pane__title">{L('三种工作模式')}</h3>
      <div className="digest-cards">
        {WORK_MODES.map((m) => (
          <div key={m.id} className="digest-card">
            <strong>{m.title}</strong>
            <p className="muted">{m.subtitle}</p>
          </div>
        ))}
      </div>

      <h3 className="digest-pane__title">{L('常见岗位与证书要求')}</h3>
      <ul className="memo-list">
        {JOB_ROLES.slice(0, 6).map((r) => (
          <li key={r.id}>
            <strong>{r.title}</strong>
            {r.certs.length ? `：${r.certs.map((c) => c.name).join('、')}` : '：无强制证书要求'}
            <br />
            <span className="muted">{r.disclaimer}</span>
          </li>
        ))}
      </ul>

      <h3 className="digest-pane__title" style={{ color: 'var(--px-bad)' }}>
        ⚠️ 风险提示与辟谣
      </h3>
      <div className="risk-list">
        {RISK_NOTICES.map((r) => (
          <article key={r.id} className={`risk-card ${r.severity === 'high' ? 'risk-card--high' : ''}`}>
            <header className="risk-card__head">
              <span className="risk-card__icon" aria-hidden="true">{r.icon}</span>
              <span className="risk-card__badge">{r.severity === 'high' ? tr(RISK_BADGE) : tr(NOTE_BADGE)}</span>
              <strong>{r.title}</strong>
            </header>
            <p className="risk-card__detail">{r.detail}</p>
            {r.officialLinks?.length ? (
              <div className="risk-card__links">
                {r.officialLinks.map((l) => (
                  <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">🔗 {l.label}</a>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}

/** 旅游分支速览。 */
function TravelDigest() {
  const { L } = useLang();
  return (
    <div className="digest-pane">
      <h3 className="digest-pane__title">{L('港澳通行证与签注')}</h3>
      <ul className="memo-list">
        {PERMIT_GUIDE.map((p) => (
          <li key={p.title}>
            <strong>{p.title}</strong>：{p.detail}
          </li>
        ))}
      </ul>

      <h3 className="digest-pane__title">{L('常见口岸与开放时间')}</h3>
      <ul className="memo-list">
        {CONTROL_POINTS.map((c) => (
          <li key={c.name}>
            <strong>{c.name}</strong>：{c.hours}
          </li>
        ))}
      </ul>

      <h3 className="digest-pane__title">{L('内地来港交通方式')}</h3>
      <ul className="memo-list">
        {TRANSPORT_OPTIONS.map((t) => (
          <li key={t.mode}>
            <strong>{t.mode}</strong>：{t.detail}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 身份证办理地点（学习与工作分支都需要，旅游不需要）。 */
function IdCardDigest({ mapEnabled }: { mapEnabled: boolean }) {
  const { L } = useLang();
  const markers = useMemo(
    () =>
      ID_CARD_OFFICES.filter((o) => o.active).map((o) => ({
        id: o.id,
        name: o.name,
        address: o.address,
        lat: o.lat,
        lng: o.lng,
        info: o.hours,
      })),
    [],
  );

  return (
    <div className="digest-pane">
      <h3 className="digest-pane__title">{L('办理香港身份证 · 官方地点与预约')}</h3>
      <p className="muted" style={{ fontSize: 10 }}>
        各办事处实行配额制，必须先在官方系统预约后本人到场办理。本站不提供任何代办服务。
      </p>

      <MapPanel
        markers={markers}
        center={[22.33, 114.17]}
        zoom={11}
        height="map-canvas"
        enabled={mapEnabled}
      />

      <ul className="office-list" style={{ marginTop: 12 }}>
        {ID_CARD_OFFICES.map((o) => (
          <li key={o.id} className={`office-item ${o.active ? '' : 'office-item--inactive'}`}>
            <div className="office-item__name">
              {o.name}
              <span className={`badge badge--${o.active ? 'official' : 'caution'}`}>
                {o.active ? '在运作' : '已停止'}
              </span>
            </div>
            <div className="office-item__meta">📍 {o.address}</div>
            <div className="office-item__meta">🕘 {o.hours}</div>
            <div className="office-item__meta">🚇 {o.transit}</div>
          </li>
        ))}
      </ul>

      <div className="notice notice--info">
        <span className="notice__title">{L('官方预约入口')}</span>
        <a href={ID_CARD_BOOKING_URL} target="_blank" rel="noopener noreferrer nofollow">
          {ID_CARD_BOOKING_URL}
        </a>
        <br />
        电话预约热线：{ID_CARD_PHONE} · 地址与时间来源：入境事务处官方新闻稿（更新 2026-12-04）
        <br />
        <span className="muted">{L('以官方实时公告为准。')}</span>
      </div>
    </div>
  );
}

/**
 * 问答页「相关官方资料」折叠区：只列出与已选分支直接相关的官方链接。
 */
// 该组件目前未被主流程直接引用，保留给「分支速览」复用，避免删除后重写。
export function BranchMaterials({ branches }: { branches: Branch[] }) {
  const items: { label: string; url: string }[] = [];

  if (branches.includes('study')) {
    for (const u of UNIVERSITIES) {
      items.push({ label: `${u.shortName} 官方招生页`, url: u.admissionsUrl });
    }
    items.push({ label: '香港入境事务处 · 获准入境许可', url: 'https://www.immd.gov.hk/' });
  }
  if (branches.includes('work')) {
    items.push({ label: '香港入境事务处 · 工作签证', url: 'https://www.immd.gov.hk/' });
    items.push({ label: '劳工处 · 求职与招聘', url: 'https://www.labour.gov.hk/' });
    items.push({ label: '职业训练局 · 证书课程', url: 'https://www.vtc.edu.hk/' });
    items.push({ label: '香港身份证预约', url: ID_CARD_BOOKING_URL });
  }
  if (branches.includes('travel')) {
    items.push({ label: '国家移民管理局 · 港澳通行证', url: 'https://s.nia.gov.cn/' });
    items.push({ label: '香港入境事务处 · 抵港入境安排', url: 'https://www.immd.gov.hk/' });
    items.push({ label: '香港旅游发展局', url: 'https://www.discoverhongkong.com/' });
  }

  if (items.length === 0) {
    return <p className="muted">尚未选择目的分支，暂无相关官方资料。</p>;
  }

  return (
    <ul className="memo-list">
      {items.map((i) => (
        <li key={i.url}>
          <a href={i.url} target="_blank" rel="noopener noreferrer nofollow">
            {i.label} — {i.url}
          </a>
        </li>
      ))}
    </ul>
  );
}
