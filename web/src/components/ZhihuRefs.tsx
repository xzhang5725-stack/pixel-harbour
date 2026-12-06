/**
 * 知乎引用卡片：在景点、行程、证书旁展示真实讨论。
 *
 * 合规处理：
 *   1. 每条都显示「知乎 @作者」，作者名可点击回到其主页；
 *   2. 只展示标题 + 摘要片段 + 原文链接，不搬运正文；
 *   3. 图片用官方缩略图 URL，下方固定标注「图片来自知乎，侵权可删」；
 *   4. 接口失败或未授权时整块隐藏，不显示占位假数据。
 */
import { useEffect, useState } from 'react';
import { useLang } from '../lib/i18n';

export interface ZhihuRef {
  title: string;
  url: string;
  excerpt: string;
  author: string;
  authorUrl?: string;
  thumbnail?: string;
  contentType?: string;
  updatedAt?: string;
}

const cache = new Map<string, ZhihuRef[]>();

export function useZhihuRefs(query: string, limit = 3) {
  const [items, setItems] = useState<ZhihuRef[]>(cache.get(query) ?? []);
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'off'>(
    cache.has(query) ? 'ok' : 'idle',
  );

  useEffect(() => {
    if (!query || query.length < 2) return;
    const hit = cache.get(query);
    if (hit) {
      setItems(hit);
      setState('ok');
      return;
    }
    let alive = true;
    setState('loading');
    void (async () => {
      try {
        const res = await fetch(
          `/api/zhihu/refs?q=${encodeURIComponent(query)}&limit=${limit}`,
        );
        const json = (await res.json()) as { items?: ZhihuRef[] };
        if (!alive) return;
        if (json.items && json.items.length) {
          cache.set(query, json.items);
          setItems(json.items);
          setState('ok');
        } else {
          setState('off');
        }
      } catch {
        if (alive) setState('off');
      }
    })();
    return () => {
      alive = false;
    };
  }, [query, limit]);

  return { items, state };
}

export function ZhihuRefs({
  query,
  title = '知乎上的经验',
  limit = 3,
  compact = false,
}: {
  query: string;
  title?: string;
  limit?: number;
  compact?: boolean;
}) {
  const { items, state } = useZhihuRefs(query, limit);
  const { t, L } = useLang();
  const [open, setOpen] = useState(!compact);
  const searchUrl = `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(query)}`;

  // 知乎接口未授权 / 不可用时，依然提供可验证的公开讨论入口，避免「经验」整块消失。
  if (state === 'off' || (state === 'ok' && items.length === 0)) {
    return (
      <section className={`zrefs zrefs--compact`}>
        <div className="zrefs__head">
          <span className="zrefs__badge">知</span>
          <span className="zrefs__title">{L(title) || t('ref.title')}</span>
          <span className="zrefs__count">{t('study.zhihuReq')}</span>
        </div>
        <div className="zrefs__offline">
          <p>{L('知乎密钥未配置，显示可验证的知乎搜索入口（非官方内容）。')}</p>
          <a href={searchUrl} target="_blank" rel="noopener noreferrer nofollow" data-sfx="click">
            🔍 {L('查看知乎讨论')}：{query} ↗
          </a>
          <p className="muted">{L('以上为公开讨论入口，非本站整理内容，观点不代表本站立场。')}</p>
        </div>
      </section>
    );
  }

  return (
    <section className={`zrefs ${compact ? 'zrefs--compact' : ''}`}>
      <button
        type="button"
        className="zrefs__head"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="zrefs__badge">知</span>
        <span className="zrefs__title">{title}</span>
        <span className="zrefs__count">{state === 'loading' ? t('ref.loading') : `${items.length} ${t('ref.count')}`}</span>
        <span className="zrefs__fold">{open ? '▴' : '▾'}</span>
      </button>

      {open ? (
        <>
          <ul className="zrefs__list">
            {items.map((it) => (
              <li key={it.url} className="zref">
                {it.thumbnail ? (
                  <figure className="zref__fig">
                    <img
                      src={it.thumbnail}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                      }}
                    />
                    <figcaption>{t('ref.imageNote')}</figcaption>
                  </figure>
                ) : null}
                <div className="zref__body">
                  <a
                    className="zref__link"
                    href={it.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    {it.title}
                  </a>
                  {it.excerpt ? <p className="zref__ex">{it.excerpt}…</p> : null}
                  <div className="zref__meta">
                    <span className="zref__by">{t('common.source')}：知乎</span>
                    {it.authorUrl ? (
                      <a
                        className="zref__author"
                        href={it.authorUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                      >
                        @{it.author}
                      </a>
                    ) : (
                      <span className="zref__author">@{it.author}</span>
                    )}
                    {it.updatedAt ? (
                      <span className="zref__date">{it.updatedAt.slice(0, 10)}</span>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="zrefs__note">
            {t('ref.note')}
          </p>
        </>
      ) : null}
    </section>
  );
}
