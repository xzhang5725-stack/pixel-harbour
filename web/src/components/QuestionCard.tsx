/**
 * 问题卡片：单选 / 多选 / 文本 / 数字 / 日期 / 等级量表 + 语音输入。
 */
import { useLang } from '../lib/i18n';
import { useEffect, useState } from 'react';
import type { Question } from '../machine/flowMachine';
import { useSpeech, type SpeechLang } from '../hooks/useSpeech';

function isEmpty(v: unknown): boolean {
  return v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
}

export function QuestionCard({
  question,
  value,
  onAnswer,
}: {
  question: Question;
  value: string | string[] | number | undefined;
  onAnswer: (value: string | string[] | number | undefined) => void;
}) {
  const { tx } = useLang();
  const speech = useSpeech();
  const [text, setText] = useState(() => (typeof value === 'string' ? value : ''));
  const [showSpeech, setShowSpeech] = useState(false);

  // 从外部值同步（例如切换分支后回看）
  useEffect(() => {
    if (question.type === 'text' || question.type === 'textarea') {
      setText(typeof value === 'string' ? value : '');
    }
  }, [question.id, question.type, value]);

  const speechLang: SpeechLang =
    question.speech === 'en-US'
      ? 'en-US'
      : question.speech === 'zh-HK'
        ? 'yue-Hant-HK'
        : 'yue-Hant-HK';

  const handleVoice = () => {
    if (speech.listening) {
      speech.stop();
      return;
    }
    speech.reset();
    setShowSpeech(true);
    speech.start(speechLang);
  };

  // 识别结束后把最终文本填入输入框
  useEffect(() => {
    if (showSpeech && speech.final) {
      setText((prev) => (prev ? `${prev} ${speech.final}` : speech.final));
      onAnswer(speech.final);
    }
  }, [speech.final, showSpeech, onAnswer]);

  const selectedValues = Array.isArray(value) ? value : [];

  return (
    <div className="question-card">
      <div className="question-card__group">
        {tx(question.group)}
        {question.required ? (
          <span className="badge badge--required" style={{ marginLeft: 8 }}>
            {tx('必填')}
          </span>
        ) : null}
      </div>

      <h2 className="question-card__title">{tx(question.title)}</h2>
      {question.description ? <p className="question-card__desc">{tx(question.description)}</p> : null}

      {question.type === 'single' && question.options ? (
        <div className="option-list" role="radiogroup" aria-label={tx(question.title)}>
          {question.options.map((opt) => {
            const active = value === opt.value;
            return (
              <div
                key={opt.value}
                className={`option ${active ? 'option--selected' : ''}`}
                onClick={() => onAnswer(active ? undefined : opt.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onAnswer(active ? undefined : opt.value);
                  }
                }}
                role="radio"
                aria-checked={active}
                tabIndex={0}
              >
                <span className="option__box">{active ? '✓' : ''}</span>
                <span className="option__main">
                  <span className="option__label">{tx(opt.label)}</span>
                  {opt.hint ? <span className="option__hint">{tx(opt.hint)}</span> : null}
                  {active && opt.warning ? <span className="option__warning">⚠️ {tx(opt.warning)}</span> : null}
                  {active && opt.advice ? <span className="option__advice">💡 {tx(opt.advice)}</span> : null}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      {question.type === 'multi' && question.options ? (
        <div className="option-list">
          {question.options.map((opt) => {
            const active = selectedValues.includes(opt.value);
            return (
              <div
                key={opt.value}
                className={`option ${active ? 'option--selected' : ''}`}
                onClick={() => {
                  const next = active
                    ? selectedValues.filter((v) => v !== opt.value)
                    : [...selectedValues, opt.value];
                  onAnswer(next);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const next = active
                      ? selectedValues.filter((v) => v !== opt.value)
                      : [...selectedValues, opt.value];
                    onAnswer(next);
                  }
                }}
                role="checkbox"
                aria-checked={active}
                tabIndex={0}
              >
                <span className="option__box">{active ? '✓' : ''}</span>
                <span className="option__main">
                  <span className="option__label">{tx(opt.label)}</span>
                  {opt.hint ? <span className="option__hint">{tx(opt.hint)}</span> : null}
                  {active && opt.advice ? <span className="option__advice">💡 {tx(opt.advice)}</span> : null}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      {question.type === 'level' && question.options ? (
        <div className="level-row" role="radiogroup" aria-label={tx(question.title)}>
          {question.options.map((opt) => {
            const active = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`level-chip ${active ? 'level-chip--active' : ''}`}
                onClick={() => onAnswer(active ? undefined : opt.value)}
                role="radio"
                aria-checked={active}
                title={opt.hint ? tx(opt.hint) : undefined}
              >
                {tx(opt.label)}
              </button>
            );
          })}
        </div>
      ) : null}

      {question.type === 'text' || question.type === 'textarea' ? (
        <div className="stack">
          <input
            className="field"
            type="text"
            value={text}
            placeholder="请输入…"
            onChange={(e) => {
              setText(e.target.value);
              onAnswer(e.target.value);
            }}
          />
          {question.type === 'textarea' ? (
            <textarea
              className="field field--textarea"
              value={text}
              placeholder="请输入…"
              onChange={(e) => {
                setText(e.target.value);
                onAnswer(e.target.value);
              }}
            />
          ) : null}
        </div>
      ) : null}

      {question.type === 'number' ? (
        <div className="row">
          <input
            className="field"
            type="number"
            style={{ maxWidth: 220 }}
            min={question.min}
            max={question.max}
            value={typeof value === 'number' || typeof value === 'string' ? value : ''}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                onAnswer(undefined);
                return;
              }
              let n = Number(raw);
              if (question.min !== undefined && n < question.min) n = question.min;
              if (question.max !== undefined && n > question.max) n = question.max;
              onAnswer(n);
            }}
          />
          {question.unit ? <span className="muted">{question.unit}</span> : null}
        </div>
      ) : null}

      {question.type === 'date' ? (
        <input
          className="field"
          type="date"
          style={{ maxWidth: 260 }}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onAnswer(e.target.value || undefined)}
        />
      ) : null}

      {question.tips && question.tips.length > 0 ? (
        <div className="notice notice--info">
          {question.tips.map((tip, i) => (
            <div key={i}>💡 {tx(tip)}</div>
          ))}
        </div>
      ) : null}

      {question.risk ? (
        <div className="notice notice--danger">
          <span className="notice__title">⚠️ 风险提示</span>
          {question.risk}
        </div>
      ) : null}

      {/* 语音输入：仅在文本类问题可用 */}
      {(question.type === 'text' || question.type === 'textarea') && (
        <div className="stack" style={{ marginTop: 10 }}>
          <div className="row">
            <button
              type="button"
              className={`btn btn--sm ${speech.listening ? 'btn--danger' : 'btn--info'}`}
              onClick={handleVoice}
            >
              {speech.listening ? tx('● 停止录音') : tx('🎤 语音输入')}
            </button>
            {speech.activeLang ? (
              <span className="badge badge--platform">
                {tx('识别语种')}：{speech.activeLang}
              </span>
            ) : null}
            {!speech.supported ? (
              <span className="badge badge--caution">{tx('当前浏览器不支持语音识别，请手动输入')}</span>
            ) : null}
          </div>
          {speech.listening ? (
            <div className="notice notice--info">
              正在识别…{speech.interim || '请说话'}
            </div>
          ) : null}
          {speech.error ? (
            <div className="notice notice--warn">
              <span className="notice__title">语音识别提示</span>
              {speech.error}
              <br />
              <span className="muted">
                浏览器兼容性说明：语音识别依赖 Web Speech API，Chrome / Edge 支持较好，
                Firefox 默认不支持。识别由浏览器厂商的服务器处理音频，请勿在公开场合录入敏感信息。
                上方输入框始终可用，可随时手动输入。
              </span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export { isEmpty };
