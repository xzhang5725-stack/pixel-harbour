/**
 * 像素对话气泡：打字机效果 + 逐字音效。
 *
 * 用于吉祥物在关键步骤给出的短提示，让流程更像游戏里的 NPC 对话。
 */
import { useLang } from '../lib/i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { playSfx } from '../lib/sfx';

export function SpeechBubble({
  lines,
  name,
  speed = 26,
  onAdvance,
}: {
  lines: string[];
  name: string;
  /** 每字间隔（毫秒） */
  speed?: number;
  onAdvance?: (index: number) => void;
}) {
  const { L } = useLang();
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState('');
  const timer = useRef<number | null>(null);

  const safeLines = useMemo(() => (lines.length ? lines : ['…']), [lines]);
  const text = safeLines[Math.min(index, safeLines.length - 1)] ?? '';

  // 文本切换时重置
  useEffect(() => {
    setShown('');
    let i = 0;
    if (timer.current) window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      i += 1;
      setShown(text.slice(0, i));
      if (i % 3 === 0) playSfx('type');
      if (i >= text.length && timer.current) {
        window.clearInterval(timer.current);
        timer.current = null;
      }
    }, speed);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [text, speed]);

  const done = shown.length >= text.length;

  return (
    <div
      className="speech"
      onClick={() => {
        if (!done) {
          setShown(text);
          return;
        }
        const next = (index + 1) % safeLines.length;
        playSfx('click');
        setIndex(next);
        onAdvance?.(next);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!done) {
            setShown(text);
            return;
          }
          setIndex((i) => (i + 1) % safeLines.length);
        }
      }}
    >
      <span className="speech__name">▶ {L(name)}</span>
      {shown}
      {!done ? <span className="speech__cursor" aria-hidden="true" /> : null}
      {done && safeLines.length > 1 ? (
        <span style={{ float: 'right', opacity: 0.55, fontSize: 12 }}>{L('点击继续')} ▸</span>
      ) : null}
    </div>
  );
}
