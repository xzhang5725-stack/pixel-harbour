/**
 * 鼠标互动层：点击产生像素粒子，悬停关键控件显示小提示。
 *
 * 约束：
 *   1. 只用 DOM + CSS 动画，不引入库；
 *   2. 粒子数量封顶，避免长按刷屏；
 *   3. 尊重 prefers-reduced-motion；
 *   4. 静音时不出声（音效由 sfx 统一控制）。
 */
import { useEffect, useRef } from 'react';
import { playSfx } from '../lib/sfx';

const COLORS = ['#ffd166', '#ff5d73', '#46d98a', '#8ee4f5', '#a06cff'];

export function ClickSparkles() {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const countRef = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const onDown = (e: PointerEvent) => {
      const layer = layerRef.current;
      if (!layer) return;
      if (countRef.current > 60) return;

      const n = 6;
      for (let i = 0; i < n; i += 1) {
        const dot = document.createElement('span');
        dot.className = 'spark';
        const angle = (Math.PI * 2 * i) / n + Math.random() * 0.6;
        const dist = 14 + Math.random() * 18;
        dot.style.left = `${e.clientX}px`;
        dot.style.top = `${e.clientY}px`;
        dot.style.background = COLORS[i % COLORS.length]!;
        dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
        layer.appendChild(dot);
        countRef.current += 1;
        window.setTimeout(() => {
          dot.remove();
          countRef.current -= 1;
        }, 520);
      }
    };

    window.addEventListener('pointerdown', onDown, true);
    return () => window.removeEventListener('pointerdown', onDown, true);
  }, []);

  return <div className="spark-layer" ref={layerRef} aria-hidden="true" />;
}

/**
 * 把一段文案做成「逐字显示」的提示，用于结果页的引导语。
 * 与 SpeechBubble 的区别：这个不依赖角色，纯文本节奏。
 */
export function useTypewriter(text: string, speed = 28) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = '';
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      el.textContent = text.slice(0, i);
      if (i % 4 === 0) playSfx('type');
      if (i >= text.length) window.clearInterval(id);
    }, speed);
    return () => window.clearInterval(id);
  }, [text, speed]);

  return ref;
}
