/**
 * 全站搜索：搜「签注」「IANG」「租房」等直达对应段落。
 *
 * 报告 3.3 / 9：结果页全站搜索，把术语词典、费用总表、院校、清单、
 * 香港 101 汇成统一索引，点击结果滚动到对应板块或打开官方链接。
 */
import { useMemo, useState } from 'react';
import { useLang } from '../lib/i18n';
import { GLOSSARY, HK101, COST_ROWS, SCENARIOS } from '../data/newcomerKit';
import { UNIVERSITIES } from '../data/universities';
import type { MustDoItem } from '../lib/checklist';

interface Hit {
  id: string;
  title: string;
  excerpt: string;
  target: string;
  url?: string;
}

export function SiteSearch({
  musts,
  open,
  onClose,
}: {
  musts: MustDoItem[];
  open: boolean;
  onClose: () => void;
}) {
  const { L, tr } = useLang();
  const [q, setQ] = useState('');

  const index = useMemo<Hit[]>(() => {
    const hits: Hit[] = [];
    for (const m of musts) {
      hits.push({ id: `must-${m.id}`, title: m.title, excerpt: [m.deadline, m.note].filter(Boolean).join(' · '), target: '#mustdo', url: m.officialUrl });
    }
    for (const g of GLOSSARY) {
      hits.push({ id: `gl-${g.id}`, title: `${g.term} · ${tr(g.short)}`, excerpt: tr(g.detail).slice(0, 120), target: '#newcomer-kit' });
    }
    for (const c of HK101) {
      hits.push({ id: `hk-${c.id}`, title: tr(c.title), excerpt: tr(c.body).slice(0, 120), target: '#newcomer-kit' });
    }
    for (const r of COST_ROWS) {
      hits.push({ id: `cost-${r.id}`, title: tr(r.item), excerpt: `${tr(r.cost)} · ${tr(r.timing)}`, target: '#newcomer-kit' });
    }
    for (const s of SCENARIOS) {
      hits.push({ id: `sc-${s.id}`, title: tr(s.title), excerpt: `${tr(s.fit)}｜${tr(s.tradeoff)}`, target: '#newcomer-kit' });
    }
    for (const u of UNIVERSITIES) {
      hits.push({ id: `uni-${u.id}`, title: u.shortName, excerpt: u.highlights.join('；'), target: '#newcomer-kit', url: u.admissionsUrl });
    }
    return hits;
  }, [musts, tr]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return index.filter((h) => `${h.title} ${h.excerpt}`.toLowerCase().includes(needle)).slice(0, 12);
  }, [q, index]);

  if (!open) return null;

  const go = (hit: Hit) => {
    if (hit.target) {
      document.querySelector(hit.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (hit.url) window.open(hit.url, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <div className="site-search" role="dialog" aria-label={L('全站搜索')}>
      <div className="site-search__box">
        <header>
          <strong>🔎 {L('全站搜索')}</strong>
          <button type="button" className="btn btn--sm btn--ghost" onClick={onClose} aria-label={L('关闭')}>✕</button>
        </header>
        <input
          className="field"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={L('搜索签注 / IANG / 租房 / 院校…')}
          aria-label={L('搜索')}
        />
        <ul className="site-search__list">
          {results.map((h) => (
            <li key={h.id}>
              <button type="button" onClick={() => go(h)}>
                <strong>{h.title}</strong>
                <span className="muted">{h.excerpt}</span>
              </button>
            </li>
          ))}
        </ul>
        {q.trim() && results.length === 0 ? (
          <p className="muted">{L('没有匹配内容，可试试更短的关键词。')}</p>
        ) : null}
        <p className="site-search__note">{L('搜索在本机完成，不上传你的输入。')}</p>
      </div>
    </div>
  );
}
