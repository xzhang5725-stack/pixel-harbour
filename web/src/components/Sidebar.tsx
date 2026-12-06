/**
 * 侧边栏 / 进度导航。
 *
 * 展示：当前路径、已完成问题、未完成问题，支持逐步前后回看与跳转修改。
 */
import type { Branch, Question } from '../machine/flowMachine';
import { useLang } from '../lib/i18n';
import { MATRIX_BRANCH_LABEL } from '../machine/questions';
import { WalkProgress } from './WalkProgress';

const BRANCH_EMOJI: Record<Branch, string> = {
  study: '🎓',
  work: '💼',
  travel: '🧭',
};

export function Sidebar({
  questions,
  currentQuestionId,
  answers,
  branches,
  visited,
  onJump,
  onBack,
  onForward,
  open,
  onClose,
}: {
  questions: Question[];
  currentQuestionId: string | null;
  answers: Record<string, string | string[] | number | undefined>;
  branches: Branch[];
  visited: string[];
  onJump: (id: string) => void;
  onBack: () => void;
  onForward: () => void;
  open: boolean;
  onClose: () => void;
}) {
  const { L, tx } = useLang();
  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const answeredIds = questions.filter((q) => answers[q.id] !== undefined).map((q) => q.id);
  const total = questions.length;

  const currentIndex = questions.findIndex((q) => q.id === currentQuestionId);

  // 按分组聚合：同名分组（如分处两处的「旅游 · 证件」）合并为同一组
  const groups: { name: string; items: Question[] }[] = [];
  const groupIndex = new Map<string, number>();
  for (const q of questions) {
    const idx = groupIndex.get(q.group);
    if (idx === undefined) {
      groupIndex.set(q.group, groups.length);
      groups.push({ name: q.group, items: [q] });
    } else {
      groups[idx]!.items.push(q);
    }
  }

  const branchPath = branches.length
    ? branches.map((b) => `${BRANCH_EMOJI[b]} ${L(MATRIX_BRANCH_LABEL[b])}`).join('  →  ')
    : '尚未选择目的';

  return (
    <>
      {open ? <div className="sidebar-backdrop" onClick={onClose} /> : null}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label={L('进度导航')}>
        <div className="sidebar__head">
          <button
            type="button"
            className="sidebar__close btn btn--sm btn--ghost"
            onClick={onClose}
            aria-label={L('关闭进度面板')}
            title={L('关闭（也可按 Esc 或点面板外）')}
            data-sfx="close"
          >
            ✕ {L('关闭')}
          </button>
          <div className="sidebar__path">
            <strong>{L('当前路径')}</strong>
            <br />
            {branchPath}
          </div>
        </div>

        <div className="sidebar__progress">
          <WalkProgress
            answered={answered}
            total={total}
            currentIndex={currentIndex}
            labels={questions.map((q) => q.title)}
            nodeIds={questions.map((q) => q.id)}
            answeredIds={answeredIds}
            compact
          />
        </div>

        <div className="sidebar__list">
          {groups.map((group) => (
            <div key={group.name}>              <div className="sidebar__group">{tx(group.name)}</div>
              {group.items.map((q) => {
                const done = answers[q.id] !== undefined;
                const active = q.id === currentQuestionId;
                const wasVisited = visited.includes(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`step-item ${active ? 'step-item--active' : ''} ${
                      done ? 'step-item--done' : ''
                    } ${active ? 'step-item--current' : ''}`}
                    onClick={() => {
                      onJump(q.id);
                      onClose();
                    }}
                    aria-current={active ? 'step' : undefined}
                  >
                    <span className="step-dot" />
                    <span className="step-text">{tx(q.title)}</span>
                    {done ? <span className="step-check">✓</span> : null}
                    {!done && wasVisited ? <span className="muted">·</span> : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="sidebar__progress" style={{ borderBottom: 'none', borderTop: '2px solid var(--px-ink)' }}>
          <div className="row">
            <button type="button" className="btn btn--sm btn--ghost" onClick={onBack} disabled={currentIndex <= 0}>
              ← {L('上一步')}
            </button>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={onForward}
              disabled={currentIndex < 0 || currentIndex >= total - 1}
            >
              {L('下一步')} →
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
