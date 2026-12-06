/**
 * 香港小知识：紧凑入口 + 弹窗刷题中心。
 *
 * 设计：主页面只保留一行入口卡片（历史数据概览），点击后打开全屏弹窗，
 * 内含「刷题 / 考试 / 题库 / 历史」四个分区；题型与分类均可选，
 * 每次随机抽题不重复；答对解锁该题，可在题库中回看并参加考试。
 */
import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLang, type Triple } from '../lib/i18n';
import { playSfx } from '../lib/sfx';
import { QUIZ_BANK, CATEGORIES, TYPES, drawQuestions, type QuizCategory, type QuizType, type QuizQuestion } from '../data/quizBank';
import { quizHistory, type QuizRecord } from '../lib/quizHistory';

type HubTab = 'practice' | 'exam' | 'bank' | 'history';

export const HkQuiz = memo(function HkQuiz({
  completed,
  onCorrect,
}: {
  completed: string[];
  onCorrect: (id: string) => void;
}) {
  void completed; // 历史解锁由 quizHistory 自管理，此参数仅为兼容旧调用
  const { t, tr, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<HubTab>('practice');
  const [cat, setCat] = useState<QuizCategory | 'all'>('all');
  const [type, setType] = useState<QuizType | 'all'>('all');
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');

  // 历史只读一次存进 state：作答后三个派生数据共用同一份快照，不再重复解析 localStorage。
  const [records, setRecords] = useState<QuizRecord[]>(() => quizHistory.all());
  const stats = useMemo(() => {
    const passed = records.filter((r) => r.ok).length;
    return {
      total: QUIZ_BANK.length,
      attempted: records.length,
      passed,
      accuracy: records.length ? Math.round((passed / records.length) * 100) : 0,
    };
  }, [records]);
  const unlocked = useMemo(() => new Set(records.filter((r) => r.ok).map((r) => r.qid)), [records]);
  const recent = useMemo(() => records.slice(-12).reverse(), [records]);

  /** 题库按分类预分组只做一次；题库页默认每类渲染 20 题，按需展开，避免一次挂载 300 项。 */
  const bankByCat = useMemo(() => CATEGORIES.map((c) => ({
    c, list: QUIZ_BANK.filter((q) => q.cat === c.id),
  })), []);
  const [bankLimit, setBankLimit] = useState(20);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qi, setQi] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [examDone, setExamDone] = useState(false);
  const [examScore, setExamScore] = useState(0);

  const current = questions[qi];

  // 弹窗打开时锁定背景滚动并置顶，同时冻结背景动画与重型图层，避免弹窗期间整页掉帧。
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('is-quiz-open');
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => {
      document.body.style.overflow = prev;
      document.body.classList.remove('is-quiz-open');
    };
  }, [open]);

  const start = useCallback((nextMode: 'practice' | 'exam') => {
    setMode(nextMode);
    const n = nextMode === 'exam' ? 10 : 1;
    const pool = nextMode === 'exam'
      ? drawQuestions({ cat, type, n, exclude: [] })
      : drawQuestions({ cat, type, n, exclude: quizHistory.attempted() });
    // 练习模式若已刷完，允许重刷已解锁题目
    const list = pool.length ? pool : drawQuestions({ cat, type, n });
    setQuestions(list);
    setQi(0);
    setChoice(null);
    setExamDone(false);
    setExamScore(0);
    setTab(nextMode === 'exam' ? 'exam' : 'practice');
    setOpen(true);
    playSfx('open');
  }, [cat, type]);

  // 移动端 WebView 偶尔吞掉 click；pointerup 作为备用触发，350ms 去重避免重复打开。
  const openGuard = useRef(0);
  const openQuiz = useCallback((nextMode: 'practice' | 'exam') => {
    const now = Date.now();
    if (now - openGuard.current < 350) return;
    openGuard.current = now;
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch { /* 忽略 */ }
    start(nextMode);
  }, [start]);

  const next = useCallback(() => {
    if (!questions.length) return;
    if (mode === 'practice') {
      const list = drawQuestions({ cat, type, n: 1, exclude: quizHistory.attempted() });
      setQuestions(list.length ? list : drawQuestions({ cat, type, n: 1 }));
      setQi(0);
      setChoice(null);
      return;
    }
    if (qi + 1 < questions.length) {
      setQi(qi + 1);
      setChoice(null);
    } else {
      setExamDone(true);
    }
  }, [questions, qi, mode, cat, type]);

  const answer = useCallback((i: number) => {
    if (!current || choice !== null) return;
    setChoice(i);
    setRecords(quizHistory.record(current.id, i === current.answer));
    if (i === current.answer) {
      playSfx('reward');
      // 答题反馈优先渲染，积分/徽章这类整页状态更新放到低优先级，避免点击后卡一帧。
      startTransition(() => onCorrect(current.id));
      if (mode === 'exam') setExamScore((s) => s + 1);
    } else {
      playSfx('cancel');
    }
  }, [current, choice, mode, onCorrect]);

  const fmtTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return lang === 'en'
        ? d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch { return iso; }
  };

  const catLabel = (id: QuizCategory) => tr(CATEGORIES.find((c) => c.id === id)?.label ?? CATEGORIES[0]!.label);
  const qById = (id: string) => QUIZ_BANK.find((q) => q.id === id);

  return (
    <>
      {/* 紧凑入口：只占一行，显示历史数据与进入按钮 */}
      <section className="quiz-entry" id="hk-quiz">
        <div className="quiz-entry__icon">🧠</div>
        <div className="quiz-entry__body">
          <strong>{t('quiz.title')}</strong>
          <span className="muted">
            {t('quiz.entryStats', { a: stats.attempted, b: stats.passed, c: stats.total, d: stats.accuracy })}
          </span>
        </div>
        <button
          type="button"
          className="btn btn--sm btn--primary"
          onClick={() => openQuiz('practice')}
          onPointerUp={() => openQuiz('practice')}
          data-sfx="confirm"
        >
          {t('quiz.open')} →
        </button>
      </section>

      {open ? createPortal(
        <div className="modal-backdrop quiz-backdrop" role="dialog" aria-modal="true" aria-label={t('quiz.title')}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="modal quiz-hub">
            <div className="modal__head">
              <span>🧠 {t('quiz.title')} · {t('quiz.hub')}</span>
              <button type="button" className="btn btn--sm btn--ghost" onClick={() => setOpen(false)} aria-label={t('common.close')} data-sfx="close">✕</button>
            </div>

            <div className="quiz-hub__stats">
              <span className="badge badge--official">{t('quiz.statTotal', { n: stats.total })}</span>
              <span className="badge badge--platform">{t('quiz.statAttempted', { n: stats.attempted })}</span>
              <span className="badge badge--community">{t('quiz.statPassed', { n: stats.passed })}</span>
              <span className="badge badge--pending">{t('quiz.statAccuracy', { n: stats.accuracy })}</span>
            </div>

            <div className="quiz-hub__tabs" role="tablist">
              {(['practice', 'exam', 'bank', 'history'] as HubTab[]).map((k) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k}
                  className={`btn btn--sm ${tab === k ? 'btn--primary' : 'btn--ghost'}`}
                  onClick={() => { setTab(k); playSfx('click'); }} data-sfx="click">
                  {t(`quiz.tab.${k}` as Parameters<typeof t>[0])}
                </button>
              ))}
            </div>

            <div className="modal__body quiz-hub__body">
              {/* 筛选器：刷题 / 考试共用 */}
              {(tab === 'practice' || tab === 'exam') ? (
                <div className="quiz-filters">
                  <div className="quiz-filters__row">
                    <span className="quiz-filters__label">{t('quiz.filterCat')}</span>
                    <button type="button" className={`btn btn--sm ${cat === 'all' ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setCat('all')} data-sfx="click">{t('quiz.all')}</button>
                    {CATEGORIES.map((c) => (
                      <button key={c.id} type="button" className={`btn btn--sm ${cat === c.id ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setCat(c.id)} data-sfx="click">
                        {c.icon} {tr(c.label)}
                      </button>
                    ))}
                  </div>
                  <div className="quiz-filters__row">
                    <span className="quiz-filters__label">{t('quiz.filterType')}</span>
                    <button type="button" className={`btn btn--sm ${type === 'all' ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setType('all')} data-sfx="click">{t('quiz.all')}</button>
                    {TYPES.map((x) => (
                      <button key={x.id} type="button" className={`btn btn--sm ${type === x.id ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setType(x.id)} data-sfx="click">{tr(x.label)}</button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* 刷题 */}
              {tab === 'practice' ? (
                <div className="quiz-panel">
                  <div className="quiz-panel__bar">
                    <span className="muted">{t('quiz.practiceHint')}</span>
                    <div className="quiz-panel__actions">
                      <button type="button" className="btn btn--sm btn--primary" onClick={() => start('practice')} data-sfx="confirm">{t('quiz.startPractice')}</button>
                      <button type="button" className="btn btn--sm btn--ghost" onClick={() => start('exam')} data-sfx="confirm">{t('quiz.startExam')}</button>
                    </div>
                  </div>
                  {current ? (
                    <QuestionView q={current} choice={choice} onAnswer={answer} onNext={next} tr={tr} t={t}
                      tag={`${catLabel(current.cat)} · ${tr(TYPES.find((x) => x.id === current.type)?.label ?? TYPES[0]!.label)}`} />
                  ) : (
                    <p className="muted quiz-panel__empty">{t('quiz.emptyPrompt')}</p>
                  )}
                </div>
              ) : null}

              {/* 考试 */}
              {tab === 'exam' ? (
                <div className="quiz-panel">
                  <div className="quiz-panel__bar">
                    <span className="muted">{t('quiz.examHint', { n: 10 })}</span>
                    <button type="button" className="btn btn--sm btn--primary" onClick={() => start('exam')} data-sfx="confirm">{t('quiz.startExam')}</button>
                  </div>
                  {examDone ? (
                    <div className="quiz-exam-result" role="status">
                      <strong>{t('quiz.examResult', { a: examScore, b: questions.length })}</strong>
                      <p className="muted">{t('quiz.examNote')}</p>
                      <button type="button" className="btn btn--sm btn--ghost" onClick={() => start('exam')} data-sfx="click">{t('quiz.retry')}</button>
                    </div>
                  ) : current ? (
                    <>
                      <p className="quiz-exam-progress">{t('quiz.qProgress', { a: qi + 1, b: questions.length })} · {t('quiz.examScore', { n: examScore })}</p>
                      <QuestionView q={current} choice={choice} onAnswer={answer} onNext={next} tr={tr} t={t}
                        tag={`${catLabel(current.cat)} · ${tr(TYPES.find((x) => x.id === current.type)?.label ?? TYPES[0]!.label)}`} />
                    </>
                  ) : (
                    <p className="muted quiz-panel__empty">{t('quiz.emptyPrompt')}</p>
                  )}
                </div>
              ) : null}

              {/* 题库：按分类存放已解锁题目 */}
              {tab === 'bank' ? (
                <div className="quiz-bank">
                  <p className="panel__sub">{t('quiz.bankHint')}</p>
                  {bankByCat.map(({ c, list }) => {
                    const openList = list.filter((q) => unlocked.has(q.id));
                    const shown = list.slice(0, bankLimit);
                    return (
                      <details key={c.id} className="quiz-bank__cat">
                        <summary>
                          {c.icon} {tr(c.label)} · {t('quiz.unlockedStats', { a: openList.length, b: list.length })}
                        </summary>
                        <div className="quiz-bank__list">
                          {shown.map((q) => unlocked.has(q.id) ? (
                            <details key={q.id} className="quiz-bank__item">
                              <summary>✅ {tr(q.q)}</summary>
                              <p><strong>{t('quiz.answerLabel')}：</strong>{tr(q.options[q.answer] ?? q.options[0]!)}</p>
                              <p>{tr(q.explain)}</p>
                              <p className="quiz-feedback__source">{t('common.source')}：
                                <a href={q.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">{q.source} ↗</a>
                              </p>
                            </details>
                          ) : (
                            <div key={q.id} className="quiz-bank__item quiz-bank__item--locked">🔒 {t('quiz.locked')}</div>
                          ))}
                          {shown.length < list.length ? (
                            <button type="button" className="btn btn--sm btn--ghost quiz-bank__more"
                              onClick={() => setBankLimit((n) => n + 20)} data-sfx="click">
                              {t('quiz.bankMore', { n: Math.min(20, list.length - shown.length) })}
                            </button>
                          ) : null}
                        </div>
                      </details>
                    );
                  })}
                </div>
              ) : null}

              {/* 历史 */}
              {tab === 'history' ? (
                <div className="quiz-history">
                  <p className="panel__sub">{t('quiz.historyHint')}</p>
                  {recent.length === 0 ? (
                    <p className="muted quiz-panel__empty">{t('quiz.historyEmpty')}</p>
                  ) : (
                    <ul className="quiz-history__list">
                      {recent.map((r, i) => {
                        const q = qById(r.qid);
                        return (
                          <li key={`${r.qid}-${i}`} className={`quiz-history__item ${r.ok ? 'is-ok' : 'is-bad'}`}>
                            <span className="quiz-history__mark">{r.ok ? '✅' : '❌'}</span>
                            <span className="quiz-history__q">{q ? tr(q.q) : r.qid}</span>
                            <span className="quiz-history__time muted">{fmtTime(r.at)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>,
        document.body
      ) : null}
    </>
  );
});

function QuestionView({
  q, choice, onAnswer, onNext, tr, t, tag,
}: {
  q: QuizQuestion;
  choice: number | null;
  onAnswer: (i: number) => void;
  onNext: () => void;
  tr: (v: Triple | string) => string;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tag?: string;
}) {
  const correct = choice === q.answer;
  return (
    <div className="quiz-card">
      {tag ? <span className="quiz-card__tag">{tag}</span> : null}
      <h3 className="quiz-card__q">{tr(q.q)}</h3>
      <div className={`quiz-card__options ${q.type === 'judge' ? 'quiz-card__options--judge' : ''}`} role="radiogroup" aria-label={tr(q.q)}>
        {q.options.map((opt, i) => {
          const isAnswer = choice !== null && i === q.answer;
          const isWrong = choice === i && i !== q.answer;
          return (
            <button key={i} type="button" role="radio" aria-checked={choice === i}
              className={`quiz-option ${isAnswer ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''}`}
              onClick={() => onAnswer(i)} data-sfx="click" disabled={choice !== null}>
              <span className="quiz-option__key">{'ABCD'[i] ?? String(i + 1)}</span>
              <span className="quiz-option__text">{tr(opt)}</span>
              {isAnswer ? ' ✓' : isWrong ? ' ✕' : ''}
            </button>
          );
        })}
      </div>
      {choice !== null ? (
        <div className={`quiz-feedback ${correct ? 'is-correct' : 'is-wrong'}`} role="status">
          <strong>{correct ? t('quiz.correct') : t('quiz.wrong')}</strong>
          <p>{tr(q.explain)}</p>
          <p className="quiz-feedback__source">
            {t('common.source')}：
            <a href={q.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">{q.source} ↗</a>
          </p>
        </div>
      ) : null}
      {choice !== null ? (
        <button type="button" className="btn btn--sm btn--ghost quiz-card__next" onClick={onNext} data-sfx="click">{t('quiz.next')} →</button>
      ) : null}
    </div>
  );
}
