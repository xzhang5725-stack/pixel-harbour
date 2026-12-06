/**
 * 像素港助手：可拖拽 / 可固定 / 位置持久化 / 可对话 Agent。
 *
 * 两种模式，清楚区分：
 *   - about（关于像素港）：本地知识库给准确答案；
 *   - other（其他问题）：知乎直答大模型给简要回答，并可展开知乎/公开渠道的真实讨论。
 * 长者模式：大字短句，支持粤语/方言提问。
 *
 * 安全与一致性约束：
 *   1. 前端不持有任何密钥；联网一律走后端 /api/search、/api/zhida/chat；
 *   2. 拖拽限制在视口内，支持鼠标与触屏，固定后不可拖动。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Mascot, MASCOT_LICENSE } from './Mascot';
import { search, askZhida, type SearchItem } from '../lib/api';
import { MarkdownLite } from './MarkdownLite';
import { useLang } from '../lib/i18n';
import {
  FAQ, PROJECT_SUMMARY, POINTS_RULES, UNRELATED,
  matchFaq, isProjectRelated,
} from '../data/kb';
import {
  ELDER_FAQS, detectDialect, elderGreeting, matchElderFaq,
} from '../data/elderCare';
import { playSfx } from '../lib/sfx';
import type { Branch } from '../machine/flowMachine';
import { tri, type Triple } from '../lib/i18n';
import { mandarinTtsUrl } from '../lib/api';
import type { ViewMode } from '../lib/mode';

interface ChatMessage {
  id: string;
  role: 'bot' | 'user';
  text: string;
  items?: SearchItem[];
  notice?: string;
  meta?: string;
  markdown?: boolean;
  action?: 'result';
  /** other 模式：显示「看知乎真实回答」按钮，并标记是否已展开 */
  zhihu?: { query: string; expanded: boolean };
}

type Mode = 'about' | 'other';

const POS_KEY = 'pixelharbour:agent-pos:v1';
const PIN_KEY = 'pixelharbour:agent-pinned:v1';
const ELDER_KEY = 'pixelharbour:elder-mode:v1';
const FAB_W = 128;
const FAB_H = 56;
const PANEL_W = 420;
const PANEL_H = 560;

function isCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(max-width: 640px)').matches)
    || (window.visualViewport?.width ?? window.innerWidth) <= 640;
}

let seq = 0;
const nextId = () => `m${Date.now()}-${++seq}`;

function readPos(): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 0, y: 0 };
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as { x: number; y: number };
      if (Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
    }
  } catch { /* 忽略 */ }
  return { x: Math.max(8, window.innerWidth - FAB_W - 16), y: Math.max(72, window.innerHeight - FAB_H - 16) };
}

function clampPos(p: { x: number; y: number }): { x: number; y: number } {
  const maxX = Math.max(8, window.innerWidth - FAB_W - 8);
  const maxY = Math.max(72, window.innerHeight - FAB_H - 8);
  return {
    x: Math.min(maxX, Math.max(8, p.x)),
    y: Math.min(maxY, Math.max(72, p.y)),
  };
}

export function AgentWidget({
  branches,
  onJumpToResult,
  isMapReady,
  viewMode,
  onModeChange,
}: {
  branches: Branch[];
  onJumpToResult: () => void;
  isMapReady: boolean;
  viewMode?: ViewMode;
  onModeChange?: (m: ViewMode) => void;
}) {
  const { t, tr, lang, tx, L } = useLang();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>('about');
  const [pos, setPos] = useState(readPos);
  const [pinned, setPinned] = useState(() => {
    try { return localStorage.getItem(PIN_KEY) === '1'; } catch { return false; }
  });
  const [elder, setElder] = useState(() => {
    try { return localStorage.getItem(ELDER_KEY) === '1' || viewMode === 'elder'; } catch { return viewMode === 'elder'; }
  });
  // 全局模式切到长辈时，助手同步进入短句模式（报告：此前只改文案不放大全站）。
  useEffect(() => {
    if (viewMode === 'elder' && !elder) setElder(true);
    if (viewMode === 'normal' && elder) setElder(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);
  const [dragging, setDragging] = useState(false);
  // 窄屏统一走底部抽屉：微信 X5 等内核对 innerWidth / inset 简写处理不一致，
  // 用 visualViewport 与媒体查询双重判定，并让 CSS 完全接管定位。
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && isCompactViewport());
  useEffect(() => {
    const onResize = () => setCompact(isCompactViewport());
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const suppressClick = useRef(false);
  const posRef = useRef(pos);
  posRef.current = pos;

  const push = useCallback((msg: ChatMessage) => setMessages((prev) => [...prev, msg]), []);
  const patch = useCallback((id: string, fn: (m: ChatMessage) => ChatMessage) =>
    setMessages((prev) => prev.map((m) => (m.id === id ? fn(m) : m))), []);

  const branchLabels = useMemo(() => {
    const map: Record<Branch, Triple> = {
      study: tri('来港学习', '來港學習', 'Study in HK'),
      work: tri('来港工作', '來港工作', 'Work in HK'),
      travel: tri('来港旅游', '來港旅遊', 'Visit HK'),
    };
    return branches.map((b) => tr(map[b]));
  }, [branches, tr]);

  const greeting = useMemo(() => {
    if (elder) return elderGreeting(lang);
    if (lang === 'en') {
      return branches.length
        ? `Hi! You picked "${branchLabels.join(', ')}". Ask me about this site, or any question about life in Hong Kong.`
        : 'Hi! Pick your goals on the island map first, then ask me anything about Hong Kong.';
    }
    if (lang === 'zh-Hant') {
      return branches.length
        ? `你好！你選了「${branchLabels.join('、')}」。可以問我像素港怎麼用，或任何來港生活的問題。`
        : '你好！先在島嶼地圖選目的，之後任何來港生活的問題都可以問我。';
    }
    return branches.length
      ? `你好！你选了「${branchLabels.join('、')}」。可以问我像素港怎么用，或任何来港生活的问题。`
      : '你好！先在岛屿地图选目的，之后任何来港生活的问题都可以问我。';
  }, [branchLabels, lang, elder]);

  useEffect(() => {
    if (!open || messages.length > 0) return;
    push({ id: nextId(), role: 'bot', text: greeting });
  }, [open, messages.length, greeting, push]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open, busy]);

  useEffect(() => {
    const onResize = () => setPos((p) => clampPos(p));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => { setPos((p) => clampPos(p)); }, []);

  const persistPos = useCallback((p: { x: number; y: number }) => {
    try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch { /* 忽略 */ }
  }, []);

  const togglePinned = useCallback(() => {
    setPinned((v) => {
      const next = !v;
      try { localStorage.setItem(PIN_KEY, next ? '1' : '0'); } catch { /* 忽略 */ }
      playSfx(next ? 'pin' : 'cancel');
      return next;
    });
  }, []);

  const resetPos = useCallback(() => {
    const next = clampPos({ x: window.innerWidth - FAB_W - 16, y: window.innerHeight - FAB_H - 16 });
    setPos(next);
    persistPos(next);
    playSfx('pin');
  }, [persistPos]);

  /** 展开某个回答的知乎真实讨论 */
  const expandZhihu = useCallback(async (msgId: string, query: string) => {
    patch(msgId, (m) => ({ ...m, zhihu: { query, expanded: true } }));
    setBusy(true);
    try {
      const res = await search(query, 6);
      push({
        id: nextId(), role: 'bot',
        text: res.items.length
          ? (lang === 'en' ? `Found ${res.items.length} related discussions.` : lang === 'zh-Hant' ? `找到 ${res.items.length} 條相關討論。` : `找到 ${res.items.length} 条相关讨论。`)
          : (lang === 'en' ? 'No public discussion found. Try a different keyword.' : lang === 'zh-Hant' ? '暫無公開討論，可換個關鍵詞試試。' : '暂时没有公开讨论，可以换个关键词试试。'),
        items: res.items,
        notice: res.notice,
      });
    } catch (err) {
      push({ id: nextId(), role: 'bot', text: lang === 'en' ? `Search failed: ${(err as Error).message}` : `检索失败：${(err as Error).message}` });
    } finally { setBusy(false); }
  }, [patch, push, lang]);

  /** about 模式：本地知识库回答 */
  const answerFromKb = useCallback((text: string) => {
    const dialect = detectDialect(text);
    if (dialect && !elder) {
      setElder(true);
      try { localStorage.setItem(ELDER_KEY, '1'); } catch { /* 忽略 */ }
      push({ id: nextId(), role: 'bot', text: t('elder.detected'), meta: 'Senior support' });
    }
    if (elder || dialect) {
      if (/跳到|备忘录|備忘錄|memo/.test(text.toLowerCase())) {
        push({ id: nextId(), role: 'bot', text: lang === 'en' ? 'Opening your memo…' : lang === 'zh-Hant' ? '正在開啟備忘錄…' : '正在打开备忘录…', action: 'result' });
        return;
      }
      const elderFaq = matchElderFaq(text);
      if (elderFaq) {
        push({ id: nextId(), role: 'bot', text: tr(elderFaq.a), meta: `${t('elder.title')} · ${tr(elderFaq.q)}` });
        return;
      }
      push({ id: nextId(), role: 'bot', text: elderGreeting(lang), meta: t('elder.title') });
      return;
    }
    const faq = matchFaq(text);
    if (faq) {
      push({ id: nextId(), role: 'bot', text: tr(faq.a), meta: `${t('agent.knowledge')} · ${tr(faq.q)}` });
      return;
    }
    const q = text.toLowerCase();
    if (q.includes('项目') || q.includes('專案') || q.includes('什么是') || q.includes('what is') || q.includes('about')) {
      push({ id: nextId(), role: 'bot', text: tr(PROJECT_SUMMARY), meta: t('agent.knowledge') });
      return;
    }
    if (q.includes('积分') || q.includes('積分') || q.includes('point')) {
      push({ id: nextId(), role: 'bot', text: tr(POINTS_RULES), meta: t('agent.knowledge') });
      return;
    }
    if (q.includes('跳到') || q.includes('备忘录') || q.includes('備忘錄') || q.includes('memo')) {
      push({ id: nextId(), role: 'bot', text: lang === 'en' ? 'Opening your memo…' : lang === 'zh-Hant' ? '正在開啟備忘錄…' : '正在打开备忘录…', action: 'result' });
      return;
    }
    if (isProjectRelated(text)) {
      push({ id: nextId(), role: 'bot', text: tr(PROJECT_SUMMARY), meta: t('agent.knowledge') });
      return;
    }
    push({ id: nextId(), role: 'bot', text: tr(UNRELATED) });
  }, [push, tr, lang, t, elder]);

  /** other 模式：知乎直答大模型给简要回答 + 可展开知乎讨论 */
  const answerGeneral = useCallback(async (text: string) => {
    setBusy(true);
    const dialect = detectDialect(text);
    if (dialect && !elder) {
      setElder(true);
      try { localStorage.setItem(ELDER_KEY, '1'); } catch { /* 忽略 */ }
    }
    // 自动检索上下文：取最近若干轮对话，并把当前问题放在最后一轮，保证能接上「它/这个/刚才」。
    const history = messages.slice(-8).map((m) => ({
      role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: m.text,
    }));
    const contextNote = history.length
      ? `以下是本机里的对话上下文（可能包含「它/这个/刚才」指代），回答时请衔接上下文：\n${history.map((h) => `${h.role === 'user' ? '用户' : '助手'}：${h.content}`).join('\n')}\n\n`
      : '';
    try {
      const sys = elder
        ? '你是香港生活助手。用简短、口语化、每句不超过15字的句子回答，面向长者。要结合上面的对话上下文，回答「它/这个/刚才」这类指代。'
        : '你是香港生活助手。用简短清楚的中文回答，控制在120字以内，先给结论再给要点；要结合对话上下文理解指代与追问。涉及金额/时间注明以官方最新公告为准。';
      const res = await askZhida([
        { role: 'user', content: `${sys}\n\n${contextNote}当前问题：${text}` },
      ]);
      const id = nextId();
      if (res.ok && res.content) {
        push({
          id, role: 'bot', markdown: true, text: res.content,
          meta: `${t('agent.briefAnswer')}${res.caution ? ' · ' + res.caution : ''}`,
          zhihu: { query: text, expanded: false },
        });
      } else {
        // 大模型不可用：直接给知乎检索结果，仍满足「能看到别人的回答」
        push({
          id, role: 'bot', text: lang === 'en'
            ? 'The short answer is temporarily unavailable. You can still see real discussions below.'
            : lang === 'zh-Hant'
              ? '簡要回答暫時不可用，你仍可查看下方的真實討論。'
              : '简要回答暂时不可用，你仍可查看下方的真实讨论。',
          zhihu: { query: text, expanded: false },
        });
      }
    } catch {
      push({
        id: nextId(), role: 'bot',
        text: lang === 'en' ? 'Could not reach the answer service. Try "See real answers on Zhihu" below.' : '回答服务暂时连不上，可点下方「看知乎上的真实回答」。',
        zhihu: { query: text, expanded: false },
      });
    } finally { setBusy(false); }
  }, [messages, elder, push, t, lang]);

  const toggleElder = useCallback(() => {
    setElder((v) => {
      const next = !v;
      try { localStorage.setItem(ELDER_KEY, next ? '1' : '0'); } catch { /* 忽略 */ }
      onModeChange?.(next ? 'elder' : 'normal');
      playSfx(next ? 'pin' : 'cancel');
      push({ id: nextId(), role: 'bot', text: next ? elderGreeting(lang) : t('agent.elderIntro'), meta: t('elder.title') });
      return next;
    });
  }, [push, lang, t, onModeChange]);

  const handleSubmit = useCallback((raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    setInput('');
    push({ id: nextId(), role: 'user', text });
    if (mode === 'about') answerFromKb(text);
    else void answerGeneral(text);
  }, [busy, mode, push, answerFromKb, answerGeneral]);

  const quickActions = useMemo(() => {
    if (mode === 'other') {
      return [t('agent.otherQ1'), t('agent.otherQ2'), t('agent.otherQ3'), t('agent.otherQ4')];
    }
    return elder ? ELDER_FAQS.slice(0, 4).map((f) => tr(f.q)) : FAQ.slice(0, 4).map((f) => tr(f.q));
  }, [mode, elder, tr, t]);

  const panelStyle = useMemo<CSSProperties>(() => {
    if (compact) return {};
    const width = Math.min(PANEL_W, window.innerWidth - 16);
    const height = Math.min(PANEL_H, window.innerHeight - 84);
    const left = Math.min(Math.max(8, pos.x - width + FAB_W), Math.max(8, window.innerWidth - width - 8));
    const top = Math.min(Math.max(68, pos.y - height - 8), Math.max(68, window.innerHeight - height - 8));
    return { left, top, width, height };
  }, [pos, compact]);

  return (
    <>
      {open ? (
        <section className={`agent-panel ${compact ? 'is-mobile' : ''} ${elder ? 'is-elder' : ''}`} aria-label={t('agent.title')} style={panelStyle}>
          <header
            className="agent-panel__head"
            onPointerDown={(e) => {
              if (pinned || (e.target as HTMLElement).closest('button')) return;
              dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
              setDragging(true);
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = dragRef.current;
              if (!d) return;
              const dx = e.clientX - d.sx;
              const dy = e.clientY - d.sy;
              if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;
              const next = clampPos({ x: d.ox + dx, y: d.oy + dy });
              setPos(next);
            }}
            onPointerUp={(e) => {
              const d = dragRef.current;
              dragRef.current = null;
              setDragging(false);
              (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
              if (d?.moved) persistPos(posRef.current);
            }}
            onPointerCancel={() => { dragRef.current = null; setDragging(false); }}
          >
            <Mascot scale={2} pose="think" official label="刘看山" />
            <span>{t('agent.title')}</span>
            <span className="badge badge--pending" style={{ marginLeft: 'auto' }}>{tx(MASCOT_LICENSE.badge)}</span>
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => setOpen(false)} aria-label={t('common.close')} data-sfx="close">✕</button>
          </header>

          <div className="agent-panel__tools">
            <button type="button" className={`btn btn--sm ${pinned ? 'btn--primary' : 'btn--ghost'}`} onClick={togglePinned} aria-pressed={pinned} data-sfx="pin">
              {pinned ? '🔒 ' : '🔓 '}{pinned ? t('agent.unpin') : t('agent.pin')}
            </button>
            <button type="button" className="btn btn--sm btn--ghost" onClick={resetPos} data-sfx="pin">{t('agent.reset')}</button>
            <button type="button" className={`btn btn--sm ${elder ? 'btn--primary' : 'btn--ghost'}`} onClick={toggleElder} aria-pressed={elder} data-sfx="click">
              👵 {elder ? t('elder.on') : t('elder.off')}
            </button>
          </div>

          <div className="agent-modes" role="tablist" aria-label={t('agent.title')}>
            {(['about', 'other'] as Mode[]).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m}
                className={`btn btn--sm ${mode === m ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => setMode(m)} data-sfx="click">
                {m === 'about' ? `📖 ${t('agent.knowledge')}` : `💬 ${t('agent.faq')}`}
              </button>
            ))}
          </div>
          <p className="agent-mode-hint">
            {mode === 'about' ? t('agent.modeAboutHint') : t('agent.modeOtherHint')}
            {elder ? ` ${t('agent.elderIntro')}` : ''}
          </p>

          <div className="agent-panel__body" ref={bodyRef}>
            {messages.map((msg) => (
              <div key={msg.id} className={`agent-msg agent-msg--${msg.role}`}>
                {msg.markdown ? <MarkdownLite text={msg.text} /> : msg.text}
                {msg.role === 'bot' && msg.text ? (
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost agent-tts"
                    title={L('读给我听')}
                    aria-label={L('读给我听')}
                    onClick={() => { const a = new Audio(mandarinTtsUrl(msg.text.replace(/[#*`>]/g, '').slice(0, 300))); void a.play().catch(() => {}); }}
                    data-sfx="click"
                  >
                    🔊 {L('读给我听')}
                  </button>
                ) : null}
                {msg.action === 'result' ? (
                  <button type="button" className="btn btn--sm btn--primary" onClick={() => { onJumpToResult(); setOpen(false); }} data-sfx="confirm">
                    {t('progress.goto')} →
                  </button>
                ) : null}
                {msg.zhihu ? (
                  <div className="agent-zhihu">
                    {msg.zhihu.expanded ? (
                      <p className="agent-msg__meta">{t('agent.zhihuNote')}</p>
                    ) : (
                      <button type="button" className="btn btn--sm btn--ghost" data-sfx="search"
                        onClick={() => void expandZhihu(msg.id, msg.zhihu!.query)}>
                        🔍 {t('agent.viewZhihu')}
                      </button>
                    )}
                  </div>
                ) : null}
                {msg.notice ? <div className="notice notice--warn" style={{ margin: '6px 0 0' }}>ℹ️ {msg.notice}</div> : null}
                {msg.items && msg.items.length ? (
                  <div style={{ marginTop: 8 }}>
                    {msg.items.map((item) => (
                      <div key={item.url} className="search-result">
                        <div className="search-result__title">{item.title}</div>
                        <a className="search-result__url" href={item.url} target="_blank" rel="noopener noreferrer nofollow">{item.url}</a>
                        <div className="search-result__snippet">{item.snippet}</div>
                        <div className="search-result__meta">
                          <span className={`badge badge--${item.trust === '官方' ? 'official' : item.trust === '平台' ? 'platform' : 'community'}`}>{item.trust}</span>
                          <span className="badge badge--community">{item.source}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
                {msg.meta ? <div className="agent-msg__meta">{msg.meta}</div> : null}
              </div>
            ))}
            {busy ? <div className="agent-msg agent-msg--bot">{t('agent.busy')}</div> : null}
            <div className="row" style={{ gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
              {quickActions.map((qa) => (
                <button key={qa} type="button" className="btn btn--sm btn--ghost" onClick={() => handleSubmit(qa)} data-sfx="quiz">{qa}</button>
              ))}
            </div>
            {!isMapReady ? (
              <details className="agent-devnote"><summary>{lang === 'en' ? 'List mode' : lang === 'zh-Hant' ? '地圖為列表模式' : '地图为列表模式'}</summary>
                {lang === 'en' ? 'The map key is not configured. Addresses and official links still work.' : lang === 'zh-Hant' ? '後端未設定地圖金鑰，地址與官方預約入口仍可正常使用。' : '后端未配置地图密钥，地址与官方预约入口仍可正常使用。'}
              </details>
            ) : null}
          </div>

          <footer className="agent-panel__foot">
            <div className="agent-send-row">
              <input
                className="agent-input"
                value={input}
                placeholder={t('agent.input')}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(input); }}
                aria-label={t('agent.ask')}
              />
              <button type="button" className="btn btn--sm btn--primary" onClick={() => handleSubmit(input)} disabled={busy} data-sfx="confirm">{t('agent.send')}</button>
            </div>
          </footer>
        </section>
      ) : null}

      <button
        type="button"
        className={`agent-fab ${compact ? 'is-mobile' : ''} ${dragging ? 'is-dragging' : ''} ${pinned ? 'is-pinned' : ''}`}
        style={compact ? undefined : { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto', transform: 'none' }}
        aria-expanded={open}
        aria-label={t('agent.open')}
        data-sfx={pinned ? 'pin' : 'open'}
        onPointerDown={(e) => {
          const el = e.target as HTMLElement;
          const innerButton = el.closest('button');
          if (pinned || (innerButton && innerButton !== e.currentTarget)) return;
          dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
          setDragging(true);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d) return;
          const dx = e.clientX - d.sx;
          const dy = e.clientY - d.sy;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;
          setPos(clampPos({ x: d.ox + dx, y: d.oy + dy }));
        }}
        onPointerUp={(e) => {
          const d = dragRef.current;
          dragRef.current = null;
          setDragging(false);
          (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
          suppressClick.current = Boolean(d?.moved);
          if (d?.moved) persistPos(posRef.current);
        }}
        onPointerCancel={() => { dragRef.current = null; setDragging(false); suppressClick.current = true; }}
        onClick={() => {
          if (suppressClick.current) { suppressClick.current = false; return; }
          setOpen((v) => !v);
          playSfx(open ? 'close' : 'open');
        }}
        title={pinned ? t('agent.unpin') : t('agent.open')}
      >
        <span className="agent-fab__pulse" />
        <Mascot scale={2} pose={open ? 'jump' : pinned ? 'salute' : 'wave'} official label="像素港助手刘看山" />
        {open ? t('agent.close') : pinned ? t('agent.pin') : t('agent.dragme')}
      </button>
    </>
  );
}
