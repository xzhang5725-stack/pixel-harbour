/**
 * 进度总览：把「每一步发生了什么」收进一个可点开的抽屉。
 *
 * 目的：减少页面纵向滚动——长内容（材料、官方链接、已答题目）
 * 都进这里，主流程只保留当前一步。
 */
import { useState } from 'react';
import type { Branch, Question } from '../machine/flowMachine';
import { MATRIX_BRANCH_LABEL } from '../machine/questions';
import { playSfx } from '../lib/sfx';
import { titleOf } from '../lib/labels';

export interface StepSummary {
  key: string;
  label: string;
  value: string;
  done: boolean;
}

export function ProgressDrawer({
  questions,
  answers,
  branches,
  currentQuestionId,
  onJump,
  onGoResult,
  onGoMatrix,
}: {
  questions: Question[];
  answers: Record<string, string | string[] | number | undefined>;
  branches: Branch[];
  currentQuestionId: string | null;
  onJump: (id: string) => void;
  /** 直接跳到结果页 */
  onGoResult: () => void;
  /** 回到矩阵看条件 */
  onGoMatrix: () => void;
}) {
  const [open, setOpen] = useState(false);

  const answered = questions.filter((q) => answers[q.id] !== undefined).length;

  return (
    <div className={`pdrawer ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="pdrawer__toggle"
 aria-expanded={open}
        onClick={() => {
   playSfx('click');
   setOpen((v) => !v);
        }}
      >
        <span className="pdrawer__icon" aria-hidden="true">
   ▤
        </span>
 进度与已答内容
        <span className="pdrawer__count">
   {answered}/{questions.length}
        </span>
        <span className="pdrawer__fold" aria-hidden="true">
          {open ? '▴' : '▾'}
        </span>
      </button>

      {open ? (
        <div className="pdrawer__body">
          <div className="pdrawer__branches">
     <span className="pdrawer__label">当前路径</span>
     {branches.length ? (
       branches.map((b) => (
         <span key={b} className="pdrawer__chip">
    {MATRIX_BRANCH_LABEL[b]}
  </span>
       ))
            ) : (
       <span className="pdrawer__muted">尚未选择目的</span>
     )}
          </div>

          <div className="pdrawer__actions">
            <button type="button" className="btn btn--sm btn--ghost" onClick={onGoMatrix}>
              ← 回看条件
            </button>
            <button type="button" className="btn btn--sm btn--primary" onClick={onGoResult}>
              直接看结果 →
            </button>
          </div>

          <ol className="pdrawer__list">
     {questions.map((q, i) => {
       const v = answers[q.id];
       const done = v !== undefined;
       const current = q.id === currentQuestionId;
       const text = done ? titleOf(q, v) : '未回答';
return (
         <li key={q.id} className={`pdrawer__item ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}>
           <button
      type="button"
      onClick={() => {
        playSfx('step');
        onJump(q.id);
      }}
           >
      <span className="pdrawer__num">{done ? '✓' : String(i + 1).padStart(2, '0')}</span>
      <span className="pdrawer__q">{q.title}</span>
      <span className="pdrawer__a">{text}</span>
    </button>
  </li>
       );
     })}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
