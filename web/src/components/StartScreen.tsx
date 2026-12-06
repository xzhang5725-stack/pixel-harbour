/**
 * 开场画面：PRESS START。
 *
 * 只在每个会话首次进入时出现，点击 / 回车 / 空格进入主界面。
 * 纯 CSS 星空 + 像素吉祥物，无任何图片资源。
 */
import { useEffect, useState } from 'react';
import { Mascot } from './Mascot';
import { playSfx } from '../lib/sfx';
import { useLang } from '../lib/i18n';

const KEY = 'pixelharbour:started';

export function StartScreen({ onStart }: { onStart: () => void }) {
  const { lang } = useLang();
  const [show, setShow] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!show) return;
    const done = () => {
      try {
        sessionStorage.setItem(KEY, '1');
      } catch {
        /* 忽略 */
      }
      setShow(false);
      onStart();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        playSfx('confirm');
        done();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, onStart]);

  if (!show) return null;

  return (
    <div
      className="start-screen"
      role="dialog"
      aria-label={lang === 'en' ? 'Pixel Harbour start screen' : '像素港开场画面'}
      onClick={() => {
        playSfx('confirm');
        try {
          sessionStorage.setItem(KEY, '1');
        } catch {
          /* 忽略 */
        }
        setShow(false);
        onStart();
      }}
    >
      <div className="start-screen__inner">
        <div className="start-screen__fox">
          <Mascot pose="salute" scale={9} official label="刘看山在港口向你挥手" />
        </div>
        <h1 className="start-screen__logo">{lang === 'en' ? 'Pixel Harbour' : '像素港'}</h1>
        <div className="start-screen__sub">{lang === 'en' ? 'PIXEL HARBOUR · A pixel guide to Hong Kong' : 'PIXEL HARBOUR · 香港一站式像素指南'}</div>
        <span className="start-screen__press">▶ PRESS START</span>
        <div className="start-screen__bar" aria-hidden="true">
          <i />
        </div>
        <p className="start-screen__hint">
          {lang === 'en'
            ? 'Click anywhere or press Enter — study / work / travel, see the conditions first.'
            : '点击任意处或按 Enter —— 学习 / 工作 / 旅游，先看条件，再填情况'}
        </p>
      </div>
    </div>
  );
}
