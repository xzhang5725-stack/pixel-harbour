/** 找学校来学习：22 所港校、多学科 / 多学历筛选、官方与知乎来源标注、排名参考。 */
import { useEffect, useMemo, useState } from 'react';
import { useLang, tri, type Triple } from '../lib/i18n';
import {
  FIELDS, LEVELS, SCHOOLS, SOURCES, filterSchools, suggestRelaxedFilters,
  type Field, type Level, type School, type Program,
} from '../data/programs';
import { UNIVERSITIES } from '../data/universities';

const QUICK: Triple[] = [
  tri('金融','金融','Finance'), tri('会计','會計','Accounting'), tri('计算机','電腦','Computer'),
  tri('人工智能','人工智能','AI'), tri('数据科学','數據科學','Data science'), tri('心理学','心理學','Psychology'),
  tri('医学','醫學','Medicine'), tri('法律','法律','Law'), tri('传媒','傳媒','Media'), tri('工程','工程','Engineering'),
];

type Sort = 'name' | 'rank' | 'updated';
type FieldFilter = 'all' | Field;
type LevelFilter = 'all' | Level;

function ReqRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="study-req">
      <span className="study-req__key">{label}</span>
      <span className="study-req__val">{value}</span>
    </div>
  );
}

function ProgramCard({ p }: { p: Program }) {
  const { t, tr } = useLang();
  const statusLabel =
    p.requirements.status === 'official'
      ? t('study.officialReq')
      : p.requirements.status === 'zhihu'
        ? t('study.zhihuReq')
        : t('common.pending');
  return (
    <li className="study-program">
      <div className="study-program__head">
        <strong>{tr(p.name)}</strong>
        <span className="badge badge--community">{tr(LEVELS.find((l) => l.id === p.level)?.label ?? LEVELS[0]!.label)}</span>
        <span className="badge badge--official">{statusLabel}</span>
      </div>
      <div className="study-program__faculty">{tr(p.faculty)} · {t('study.duration')}: {tr(p.duration)}</div>
      <ReqRow label="DSE" value={p.requirements.dse ? tr(p.requirements.dse) : undefined} />
      <ReqRow label="Gaokao" value={p.requirements.gaokao ? tr(p.requirements.gaokao) : undefined} />
      <ReqRow label={t('study.language')} value={p.requirements.language ? tr(p.requirements.language) : undefined} />
      <ReqRow label={t('study.interview')} value={p.requirements.interview ? tr(p.requirements.interview) : undefined} />
      <ReqRow label={t('study.academic')} value={p.requirements.academic ? tr(p.requirements.academic) : undefined} />
      <ReqRow label={t('study.otherReq')} value={p.requirements.other ? tr(p.requirements.other) : undefined} />
      <div className="study-program__links">
        {p.links.map((l) => (
          <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">
            {l.type === 'official' ? '🔗' : '💬'} {l.label}
          </a>
        ))}
      </div>
      <div className="study-program__foot">
        {t('common.source')}: {p.source} · {t('common.updated')} {p.updatedAt}
      </div>
    </li>
  );
}

function SchoolCard({ school }: { school: School }) {
  const { t, tr } = useLang();
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? school.programs : school.programs.slice(0, 3);
  return (
    <li className="study-card">
      <header className="study-card__head">
        <div>
          <strong>{tr(school.name)}</strong>
          <div className="study-card__ranks">
            <span className="badge badge--official">{t('study.rankWorld')}: {school.rankings.qsWorld}</span>
            <span className="badge badge--platform">{t('study.rankAsia')}: {school.rankings.qsAsia}</span>
            <span className="badge badge--community">{t('study.rankHk')}: {school.rankings.hkOrder}</span>
          </div>
        </div>
        <a href={school.admissionsUrl} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">{t('study.visit')} ↗</a>
      </header>

      {school.note ? <p className="study-card__note">❗ {tr(school.note)}</p> : null}

      {school.programs.length === 0 ? (
        <p className="study-card__empty">{t('study.none')}</p>
      ) : (
        <>
          <ul className="study-programs">{shown.map((p) => <ProgramCard key={p.id} p={p} />)}</ul>
          {school.programs.length > 3 ? (
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => setExpanded((v) => !v)} data-sfx="click">
              {expanded ? '−' : '+'} {school.programs.length - 3}
            </button>
          ) : null}
        </>
      )}
      <footer className="study-card__foot">
        {t('common.source')}: {school.source} · {t('common.updated')} {school.updatedAt}
        <br />{t('study.rankSource')}: <a href="https://www.topuniversities.com/qs-top-uni-wur" target="_blank" rel="noopener noreferrer nofollow">QS 2027</a>
      </footer>
    </li>
  );
}

export function StudyFinder({
  onBack,
  initialField = 'all',
  initialLevel = 'all',
}: {
  onBack?: () => void;
  initialField?: FieldFilter;
  initialLevel?: LevelFilter;
}) {
  const { t, tr } = useLang();
  const [field, setField] = useState<FieldFilter>(initialField);
  const [level, setLevel] = useState<LevelFilter>(initialLevel);
  useEffect(() => { setField(initialField); }, [initialField]);
  useEffect(() => { setLevel(initialLevel); }, [initialLevel]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('rank');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;

  const list = useMemo(() => {
    const filtered = filterSchools(SCHOOLS, field, level, query);
    return [...filtered].sort((a, b) => {
      if (sort === 'updated') return b.updatedAt.localeCompare(a.updatedAt);
      if (sort === 'rank') {
        const rankOf = (s: School) => (typeof s.rankings.qsWorld === 'number' ? s.rankings.qsWorld : 9999);
        return rankOf(a) - rankOf(b);
      }
      return a.short.localeCompare(b.short, 'zh-Hans-CN');
    });
  }, [field, level, query, sort]);

  useEffect(() => { setPage(1); }, [field, level, query, sort]);

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const programCount = list.reduce((n, s) => n + s.programs.length, 0);
  const advice = useMemo(
    () => (list.length === 0 ? suggestRelaxedFilters(SCHOOLS, field, level, query) : null),
    [list.length, field, level, query],
  );

  return (
    <section className="panel study-finder">
      <div className="panel__head">
        <h2 className="panel__title">🎓 {t('study.title')}</h2>
        {onBack ? <button type="button" className="btn btn--sm btn--ghost" onClick={onBack} data-sfx="cancel">{t('common.back')}</button> : null}
      </div>
      <p className="panel__sub">{t('study.subtitle')}</p>

      <div className="notice notice--info">
        <span className="notice__title">❗ {t('alert.important')}</span>
        {t('study.scope')} · {t('study.sourceNote')}
      </div>

      <details className="study-all-sites">
        <summary>🔗 {tr(tri('所有院校官网（点击展开 / 收起）', '所有院校官網（點擊展開 / 收起）', 'All official school websites (expand / collapse)'))}</summary>
        <ul className="study-all-sites__list">
          {UNIVERSITIES.map((u) => (
            <li key={u.id}>
              <strong>{u.shortName}</strong>
              <a href={u.admissionsUrl} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">{u.admissionsUrl} ↗</a>
              {u.extraLinks?.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">{l.label} ↗</a>
              ))}
            </li>
          ))}
        </ul>
      </details>

      <div className="study-toolbar">
        <label className="study-search">
          <span aria-hidden="true">🔍</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('study.search')} aria-label={t('study.search')} />
        </label>
        <div className="study-fields" role="group" aria-label={t('study.field')}>
          {FIELDS.map((f) => (
            <button key={f.id} type="button" className={`btn btn--sm ${field === f.id ? 'btn--primary' : 'btn--ghost'}`} aria-pressed={field === f.id} onClick={() => setField(f.id as FieldFilter)} data-sfx="click">{tr(f.label)}</button>
          ))}
        </div>
        <div className="study-fields" role="group" aria-label={t('study.level')}>
          {LEVELS.map((l) => (
            <button key={l.id} type="button" className={`btn btn--sm ${level === l.id ? 'btn--primary' : 'btn--ghost'}`} aria-pressed={level === l.id} onClick={() => setLevel(l.id as LevelFilter)} data-sfx="click">{tr(l.label)}</button>
          ))}
        </div>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSort((s) => (s === 'rank' ? 'updated' : s === 'updated' ? 'name' : 'rank'))} data-sfx="click">
          ↕ {sort === 'rank' ? t('study.sortRank') : sort === 'updated' ? t('study.sortUpdated') : t('study.sortName')}
        </button>
        {(field !== 'all' || level !== 'all' || query) ? (
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => { setField('all'); setLevel('all'); setQuery(''); }} data-sfx="cancel">
            ↺ {t('study.relax')}
          </button>
        ) : null}
      </div>

      <div className="study-quick" role="group" aria-label={t('study.quick')}>
        <span className="study-quick__label">{t('study.quick')}:</span>
        {QUICK.map((item) => (
          <button key={item.en} type="button" className="study-quick__chip" data-sfx="click"
            onClick={() => setQuery(tr(item))}>{tr(item)}</button>
        ))}
      </div>

      <p className="muted study-count">{t('study.count', { n: list.length })} · {t('study.programCount', { n: programCount })}</p>

      {list.length === 0 ? (
        <div className="study-empty" role="status">
          <strong>{t('common.empty')}</strong>
          <p>{t('study.filterEmpty')}</p>
          {advice ? (
            <>
              <p>{t('study.suggest')}</p>
              <ul className="study-advice">
                {advice.fields.map((f) => (
                  <li key={f}><button type="button" className="btn btn--sm btn--ghost" data-sfx="click" onClick={() => setField(f)}>{tr(FIELDS.find((x) => x.id === f)?.label ?? FIELDS[0]!.label)}</button></li>
                ))}
                {advice.levels.map((l) => (
                  <li key={l}><button type="button" className="btn btn--sm btn--ghost" data-sfx="click" onClick={() => setLevel(l)}>{tr(LEVELS.find((x) => x.id === l)?.label ?? LEVELS[0]!.label)}</button></li>
                ))}
              </ul>
              {advice.sample.length ? <p className="muted">{advice.sample.join(' · ')}</p> : null}
            </>
          ) : null}
        </div>
      ) : (
        <ul className="study-list">{paged.map((s) => <SchoolCard key={s.id} school={s} />)}</ul>
      )}
      {list.length > PAGE_SIZE ? (
        <div className="study-pager">
          <button type="button" className="btn btn--sm btn--ghost" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} data-sfx="click">← {t('q.prev')}</button>
          <span className="muted">{currentPage} / {totalPages}</span>
          <button type="button" className="btn btn--sm btn--ghost" disabled={currentPage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} data-sfx="click">{t('q.next')} →</button>
        </div>
      ) : null}

      <details className="template study-sources">
        <summary>{t('common.source')} · {t('common.updated')} 2026-12-05</summary>
        <ul className="memo-list">
          {SOURCES.map((s) => (
            <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">{s.label} — {s.url}</a></li>
          ))}
        </ul>
      </details>
    </section>
  );
}
