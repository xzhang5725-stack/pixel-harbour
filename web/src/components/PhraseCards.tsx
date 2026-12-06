/**
 * 粤语口袋词卡（1000 条）：分类筛选、搜索、真人粤语声线朗读、跟读录音与回放。
 *
 * 新增：
 *   - 标记「已学」后自动从「待学」隐藏，进入「已学词库」可复习查看；
 *   - 搜索支持任意词句（含名字），未命中词库时用真人声线直接读出来；
 *   - ≤50 字整段文本练习，可整段朗读。
 *
 * 发音优先走服务端神经语音（zh-HK 真人声线）；不可用时严格回退到系统粤语声线，
 * 绝不用普通话声线读粤语词。录音使用 MediaRecorder，只存页面内存，不上传。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_LABELS, PHRASES, PHRASE_CATEGORIES, type Phrase, type PhraseCategory } from '../data/cantonese500';
import { tri, useLang } from '../lib/i18n';
import { playSfx } from '../lib/sfx';
import { retell, mandarinTtsUrl, API_BASE } from '../lib/api';
import { withShare } from '../lib/share';

const LEARN_KEY = 'pixelharbour:phrases:v2';
const VOICE_KEY = 'pixelharbour:phrase-voice:v2';
const PAGE_SIZE = 60;

/** 真实粤语神经声线，不再用音高/语速模拟动物音。 */
const VOICES = [
  { id: 'hiumaan', label: tri('👩 晓曼 · 自然女声', '👩 曉曼 · 自然女聲', 'Hiu-maan · natural female') },
  { id: 'wanlung', label: tri('👨 云龙 · 稳重男声', '👨 雲龍 · 穩重男聲', 'Wan-lung · calm male') },
  { id: 'hiugaai', label: tri('👧 晓佳 · 轻快女声', '👧 曉佳 · 輕快女聲', 'Hiu-gaai · bright female') },
] as const;

/** Blob URL 缓存：同一词条反复点击不重复合成。 */
const audioCache = new Map<string, string>();

function loadLearned(): string[] {
  try {
    const raw = localStorage.getItem(LEARN_KEY) ?? localStorage.getItem('pixelharbour:phrases:v1');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

function loadVoice(): number {
  try {
    const raw = localStorage.getItem(VOICE_KEY) ?? localStorage.getItem('pixelharbour:phrase-voice:v1');
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n < VOICES.length ? n : 0;
  } catch { return 0; }
}

export function PhraseCards() {
  const { t, tr } = useLang();
  const [learned, setLearned] = useState<string[]>(loadLearned);
  const [cat, setCat] = useState<PhraseCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'todo' | 'learned'>('todo');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [voiceIdx, setVoiceIdx] = useState(loadVoice);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioOwner, setAudioOwner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customText, setCustomText] = useState('');
  // 粤语/英语 → 普通话转述
  const [retellInput, setRetellInput] = useState('');
  const [retellResult, setRetellResult] = useState('');
  const [retellBusy, setRetellBusy] = useState(false);
  const [retellSpeaking, setRetellSpeaking] = useState(false);
  const [retellCaution, setRetellCaution] = useState('');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const urlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const busyRef = useRef<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PHRASES.filter((p) => {
      if (view === 'todo' && learned.includes(p.id)) return false;
      if (view === 'learned' && !learned.includes(p.id)) return false;
      if (cat !== 'all' && p.cat !== cat) return false;
      if (!q) return true;
      return [p.yue, p.jp, p.meaning['zh-Hans'], p.meaning.en].join(' ').toLowerCase().includes(q);
    });
  }, [cat, query, view, learned]);

  /** 搜索未命中词库时，把输入当作「想说的词/名字」直接朗读。 */
  const showCustom = query.trim().length > 0 && filtered.length === 0;

  const shown = filtered.slice(0, visible);
  const profile = VOICES[voiceIdx] as (typeof VOICES)[number];

  /** 严格粤语系统声线回退 */
  const systemSpeak = useCallback((text: string, id: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeakingId(null);
      setError(t('phrase.noCantoneseVoice'));
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    const hk = voices.find((v) => /^(yue|zh[-_]hk|zh[-_]yue)/i.test(v.lang))
      ?? voices.find((v) => /cantonese|粵語|粤语|香港/i.test(v.name));
    if (!hk) {
      setSpeakingId(null);
      setError(t('phrase.noCantoneseVoice'));
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.voice = hk;
    utter.lang = hk.lang;
    utter.rate = 0.95;
    utter.volume = 1;
    utter.onstart = () => setSpeakingId(id);
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => { setSpeakingId(null); setError(t('phrase.noCantoneseVoice')); };
    window.speechSynthesis.speak(utter);
  }, [t]);

  /** 通用朗读：可对词条，也可对任意自定义文本（名字/词句/整段） */
  const speakText = useCallback(async (text: string, id: string) => {
    if (!text.trim()) return;
    if (busyRef.current === id) return;
    busyRef.current = id;
    setError(null);
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeakingId(id);
    setLoadingId(id);

    const key = `${profile.id}:${text}`;
    try {
      let url = audioCache.get(key);
      if (!url) {
        const res = await fetch(withShare(`${API_BASE}/api/tts?text=${encodeURIComponent(text)}&voice=${profile.id}`), {
          signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) throw new Error(`tts ${res.status}`);
        const blob = await res.blob();
        if (!blob.size) throw new Error('empty audio');
        url = URL.createObjectURL(blob);
        audioCache.set(key, url);
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => { setSpeakingId(null); setLoadingId(null); };
      audio.onerror = () => { audioRef.current = null; setLoadingId(null); systemSpeak(text, id); };
      setLoadingId(null);
      await audio.play();
    } catch (err) {
      setLoadingId(null);
      const message = err instanceof Error ? err.message : String(err);
      if (/NotAllowed|autoplay|play\(\) failed/i.test(message)) {
        setSpeakingId(null);
        setError(t('phrase.tapAgain'));
      } else {
        systemSpeak(text, id);
      }
    } finally {
      busyRef.current = null;
    }
  }, [profile.id, systemSpeak, t]);

  const speak = useCallback((p: Phrase) => speakText(p.yue, p.id), [speakText]);

  /** 粤语/英语 → 普通话转述 */
  const doRetell = useCallback(async () => {
    const text = retellInput.trim();
    if (!text) { setError(t('phrase.retell.empty')); return; }
    if (retellBusy) return;
    setRetellBusy(true);
    setError(null);
    setRetellCaution('');
    setRetellResult('');
    try {
      const res = await retell(text);
      if (!res.ok || !res.mandarin) throw new Error(res.message ?? t('phrase.retell.fail'));
      setRetellResult(res.mandarin);
      if (res.caution) setRetellCaution(res.caution);
      playSfx('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('phrase.retell.fail'));
    } finally {
      setRetellBusy(false);
    }
  }, [retellInput, retellBusy, t]);

  /** 普通话人声朗读转述结果（zh-CN 神经声线，失败回退浏览器中文声线） */
  const speakMandarin = useCallback(async () => {
    if (!retellResult.trim() || retellSpeaking) return;
    setRetellSpeaking(true);
    setError(null);
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    try {
      const res = await fetch(mandarinTtsUrl(retellResult), { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`tts ${res.status}`);
      const blob = await res.blob();
      if (!blob.size) throw new Error('empty audio');
      const audio = new Audio(URL.createObjectURL(blob));
      audioRef.current = audio;
      audio.onended = () => setRetellSpeaking(false);
      audio.onerror = () => {
        audioRef.current = null;
        setRetellSpeaking(false);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const utter = new SpeechSynthesisUtterance(retellResult);
          utter.lang = 'zh-CN';
          utter.rate = 0.95;
          window.speechSynthesis.speak(utter);
        }
      };
      await audio.play();
    } catch {
      setRetellSpeaking(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(retellResult);
        utter.lang = 'zh-CN';
        utter.rate = 0.95;
        window.speechSynthesis.speak(utter);
      }
    }
  }, [retellResult, retellSpeaking]);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const toggleRecord = useCallback(async (p: Phrase) => {
    setError(null);
    if (recordingId === p.id) {
      recorderRef.current?.stop();
      return;
    }
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError(t('phrase.unsupported'));
      return;
    }
    try {
      recorderRef.current?.stop();
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setAudioUrl(url);
        setAudioOwner(p.id);
        setRecordingId(null);
        stopStream();
      };
      rec.start();
      recorderRef.current = rec;
      setRecordingId(p.id);
      playSfx('open');
    } catch {
      setError(t('phrase.micDenied'));
      stopStream();
    }
  }, [recordingId, stopStream, t]);

  const markLearned = useCallback((id: string) => {
    setLearned((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try { localStorage.setItem(LEARN_KEY, JSON.stringify(next)); } catch { /* 忽略 */ }
      return next;
    });
    playSfx('checkin');
  }, []);

  const unlearn = useCallback((id: string) => {
    setLearned((prev) => {
      const next = prev.filter((x) => x !== id);
      try { localStorage.setItem(LEARN_KEY, JSON.stringify(next)); } catch { /* 忽略 */ }
      return next;
    });
  }, []);

  const setVoice = useCallback((idx: number) => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeakingId(null);
    setLoadingId(null);
    busyRef.current = null;
    setVoiceIdx(idx);
    try { localStorage.setItem(VOICE_KEY, String(idx)); } catch { /* 忽略 */ }
  }, []);

  useEffect(() => { setVisible(PAGE_SIZE); }, [cat, query, view]);

  useEffect(() => () => {
    try { recorderRef.current?.stop(); } catch { /* 忽略 */ }
    stopStream();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }, [stopStream]);

  return (
    <section className="panel phrase-cards" aria-label={t('phrase.title')} id="phrases">
      <h2 className="panel__title">🗣️ {t('phrase.title')}</h2>
      <p className="panel__sub">{t('phrase.sub')}</p>

      <div className="phrase-cards__bar">
        <button type="button" className={`btn btn--sm ${view === 'todo' ? 'btn--primary' : 'btn--ghost'}`}
          onClick={() => setView('todo')} data-sfx="click">
          {t('phrase.todo')} {PHRASES.length - learned.length}
        </button>
        <button type="button" className={`btn btn--sm ${view === 'learned' ? 'btn--primary' : 'btn--ghost'}`}
          onClick={() => setView('learned')} data-sfx="click">
          {t('phrase.learned')} {learned.length}
        </button>
        <input className="phrase-cards__search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder={t('phrase.search')} aria-label={t('phrase.search')} />
        <button type="button" className="btn btn--sm btn--ghost" data-sfx="click" onClick={() => {
          const pool = PHRASES.filter((p) => !learned.includes(p.id));
          const pick = (pool.length ? pool : PHRASES)[Math.floor(Math.random() * (pool.length || PHRASES.length))]!;
          setView('todo'); setCat('all'); setQuery(pick.yue); setVisible(PAGE_SIZE);
          // 直接把抽到的卡片滚进视野并高亮，而不是让用户自己去下方找。
          setHighlightId(pick.id);
          window.setTimeout(() => {
            document.querySelector(`[data-phrase-id="${pick.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 50);
        }}>🎲 {t('phrase.random')}</button>
      </div>
      <p className="muted phrase-hint">{t('phrase.hint')}</p>

      <div className="phrase-cards__cats" role="group" aria-label={t('phrase.title')}>
        <button type="button" className={`btn btn--sm ${cat === 'all' ? 'btn--primary' : 'btn--ghost'}`}
          aria-pressed={cat === 'all'} onClick={() => setCat('all')} data-sfx="click">{t('campus.all')}</button>
        {PHRASE_CATEGORIES.map((c) => (
          <button key={c} type="button" className={`btn btn--sm ${cat === c ? 'btn--primary' : 'btn--ghost'}`}
            aria-pressed={cat === c} onClick={() => setCat(c)} data-sfx="click">{tr(CATEGORY_LABELS[c])}</button>
        ))}
      </div>

      <div className="phrase-cards__voices" role="group" aria-label={t('phrase.voice')}>
        <span className="muted">{t('phrase.voice')}:</span>
        {VOICES.map((v, i) => (
          <button key={v.id} type="button" className={`btn btn--sm ${voiceIdx === i ? 'btn--primary' : 'btn--ghost'}`}
            aria-pressed={voiceIdx === i} onClick={() => setVoice(i)} data-sfx="click">{tr(v.label)}</button>
        ))}
        <span className="muted phrase-cards__voicehint">{t('phrase.voiceHint')}</span>
      </div>

      {error ? <p className="notice notice--warn" role="status">{error}</p> : null}

      {/* 整段文本练习（≤50 字） */}
      <div className="phrase-practice">
        <label htmlFor="phrase-practice-input">{t('phrase.practice')}</label>
        <div className="phrase-practice__row">
          <input id="phrase-practice-input" className="field" value={customText} maxLength={50}
            placeholder={t('phrase.practicePlaceholder')}
            onChange={(e) => setCustomText(e.target.value.slice(0, 50))} />
          <button type="button" className="btn btn--sm btn--primary" data-sfx="click"
            disabled={!customText.trim()}
            onClick={() => void speakText(customText, 'custom-text')}>
            🔊 {speakingId === 'custom-text' ? t('phrase.speaking') : t('phrase.play')}
          </button>
        </div>
        <span className="muted">{customText.length}/50</span>
      </div>

      {/* 粤语/英语 → 普通话转述：兑现新手教学第 5 步的承诺 */}
      <div className="retell-box">
        <h4 className="retell-box__title">🔁 {t('phrase.retell.title')}</h4>
        <p className="muted retell-box__hint">{t('phrase.retell.hint')}</p>
        <div className="retell-box__row">
          <input
            className="field"
            value={retellInput}
            maxLength={200}
            placeholder={t('phrase.retell.placeholder')}
            aria-label={t('phrase.retell.title')}
            onChange={(e) => setRetellInput(e.target.value.slice(0, 200))}
            onKeyDown={(e) => { if (e.key === 'Enter') void doRetell(); }}
          />
          <button type="button" className="btn btn--sm btn--primary" data-sfx="click"
            disabled={!retellInput.trim() || retellBusy} onClick={() => void doRetell()}>
            {retellBusy ? t('phrase.retell.busy') : `🔁 ${t('phrase.retell.button')}`}
          </button>
        </div>
        <span className="muted">{retellInput.length}/200 · {t('phrase.retell.limit')}</span>
        {retellResult ? (
          <div className="retell-box__result" role="status">
            <span className="retell-box__label">{t('phrase.retell.result')}</span>
            <strong lang="zh-CN">{retellResult}</strong>
            <button type="button" className="btn btn--sm btn--ghost" data-sfx="click"
              disabled={retellSpeaking} onClick={() => void speakMandarin()}>
              🔊 {retellSpeaking ? t('phrase.retell.speaking') : t('phrase.retell.speak')}
            </button>
          </div>
        ) : null}
        {retellCaution ? <p className="notice notice--warn">{retellCaution}</p> : null}
      </div>

      <div className="phrase-cards__grid">
        {shown.map((p) => (
          <article key={p.id} data-phrase-id={p.id} className={`phrase-card ${learned.includes(p.id) ? 'is-learned' : ''} ${speakingId === p.id ? 'is-speaking' : ''} ${highlightId === p.id ? 'is-highlight' : ''}`}>
            <div className="phrase-card__head">
              <span className="phrase-card__cantonese" lang="zh-HK">{p.yue}</span>
              <span className="phrase-card__cat">{tr(CATEGORY_LABELS[p.cat])}</span>
            </div>
            <span className="phrase-card__jyutping">{p.jp}</span>
            <span className="phrase-card__meaning">{tr(p.meaning)}</span>
            <div className="phrase-card__actions">
              <button type="button" className="btn btn--sm btn--ghost" onClick={() => void speak(p)} data-sfx="click"
                aria-label={`${t('phrase.play')}: ${p.yue}`}>
                🔊 {loadingId === p.id ? t('phrase.loading') : speakingId === p.id ? t('phrase.speaking') : t('phrase.play')}
              </button>
              <button type="button" className={`btn btn--sm ${recordingId === p.id ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => void toggleRecord(p)} data-sfx="click">{recordingId === p.id ? t('phrase.stop') : t('phrase.record')}</button>
              {audioUrl && audioOwner === p.id ? (
                <button type="button" className="btn btn--sm btn--ghost" data-sfx="click"
                  onClick={() => { void new Audio(audioUrl).play().catch(() => setError(t('phrase.unsupported'))); }}>
                  ▶️ {t('phrase.replay')}
                </button>
              ) : null}
              {view === 'todo' ? (
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => markLearned(p.id)} data-sfx="checkin">
                  ✓ {t('phrase.mark')}
                </button>
              ) : (
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => unlearn(p.id)} data-sfx="cancel">
                  ↩ {t('phrase.unmark')}
                </button>
              )}
            </div>
            {audioUrl && audioOwner === p.id ? (
              <div className="phrase-card__compare">
                <span>{t('phrase.compare')}</span>
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => void speak(p)} data-sfx="click">🔊 {t('phrase.play')}</button>
                <audio controls src={audioUrl} preload="none" />
              </div>
            ) : null}
          </article>
        ))}
      </div>

      {/* 搜索未命中：把输入当作想说的词/名字直接朗读 */}
      {showCustom ? (
        <div className="phrase-custom">
          <strong>{t('phrase.customTitle')}</strong>
          <p className="muted">{t('phrase.customHint')}</p>
          <div className="phrase-card__actions">
            <span className="phrase-card__cantonese" lang="zh-HK">{query.trim()}</span>
            <button type="button" className="btn btn--sm btn--primary" data-sfx="click"
              onClick={() => void speakText(query.trim(), `custom-${query.trim()}`)}>
              🔊 {speakingId === `custom-${query.trim()}` ? t('phrase.speaking') : t('phrase.play')}
            </button>
          </div>
        </div>
      ) : null}

      {filtered.length === 0 && !showCustom ? (
        <p className="muted">{view === 'learned' ? t('phrase.learnedEmpty') : t('common.empty')}</p>
      ) : null}
      {visible < filtered.length ? (
        <button type="button" className="btn btn--sm btn--ghost phrase-cards__more" data-sfx="click"
          onClick={() => setVisible((v) => v + PAGE_SIZE)}>
          {t('result.step5')} · {shown.length}/{filtered.length}
        </button>
      ) : null}
    </section>
  );
}
