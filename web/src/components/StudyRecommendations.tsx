/** 结果页：根据用户答案推荐相关港校专业，带来源、排名与官方链接。 */
import { useMemo } from 'react';
import { useLang } from '../lib/i18n';
import { detectFields, fallbackPrograms, recommendPrograms } from '../data/recommend';
import { type Field, type Level } from '../data/programs';

export function StudyRecommendations({
  answers,
  onOpenFinder,
}: {
  answers: Record<string, unknown>;
  onOpenFinder: (field: Field | 'all', level: Level | 'all') => void;
}) {
  const { t, tr } = useLang();
  const items = useMemo(() => {
    const found = recommendPrograms(answers);
    return found.length ? found : fallbackPrograms(String(answers.study_target ?? ''));
  }, [answers]);

  const target = String(answers.study_target ?? '');
  const level: Level | 'all' = target.includes('master') || target.includes('硕士') ? 'master'
    : target.includes('phd') || target.includes('博士') ? 'phd' : 'bachelor';
  const field: Field | 'all' = detectFields(String(answers.study_field ?? ''))[0] ?? 'all';

  return (
    <section className="panel recommend-panel" id="school-recommend">
      <div className="panel__head">
        <h2 className="panel__title">🎯 {t('recommend.title')}</h2>
        <button type="button" className="btn btn--sm btn--primary" onClick={() => onOpenFinder(field, level)} data-sfx="confirm">
          {t('recommend.more')} →
        </button>
      </div>
      <p className="panel__sub">{t('recommend.subtitle')}</p>
      <div className="notice notice--info">
        <span className="notice__title">❗ {t('alert.important')}</span>
        {t('recommend.notice')}
      </div>
      <ul className="recommend-list">
        {items.map(({ school, program, reason }) => (
          <li key={program.id} className="recommend-card">
            <div className="recommend-card__title">
              <strong>{tr(program.name)}</strong>
              <span className="badge badge--official">{tr(school.name)}</span>
            </div>
            <div className="recommend-card__meta">
              {tr(program.faculty)} · {t('study.duration')}: {tr(program.duration)} · QS {school.rankings.qsWorld}
            </div>
            <p className="recommend-card__reason">✓ {reason}</p>
            <p className="recommend-card__req">
              {program.requirements.dse ? `${t('study.requirement')}（DSE）：${tr(program.requirements.dse)}` :
                program.requirements.gaokao ? `${t('study.requirement')}（Gaokao）：${tr(program.requirements.gaokao)}` :
                  program.requirements.academic ? tr(program.requirements.academic) : ''}
            </p>
            {school.note ? <p className="recommend-card__note">❗ {tr(school.note)}</p> : null}
            <div className="recommend-card__links">
              {program.links.filter((l) => l.type === 'official').slice(0, 2).map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">🔗 {l.label} ↗</a>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="recommend-foot">
        <span className="muted">{t('recommend.foot')}</span>
        <a href="https://lifeplanning.edb.gov.hk/sc/study/local-further-study/bachelor-degree-programmes.html" target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">
          {t('study.rankSource')}: 香港教育局 ↗
        </a>
      </div>
    </section>
  );
}
