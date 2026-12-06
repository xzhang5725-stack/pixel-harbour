/**
 * 新手引导：首次进入时弹出，6 步介绍整个像素港的界面与用法。
 * 用弹窗 + 像素箭头模拟点击效果，讲解每个按钮的作用。
 * 只在首次（localStorage 标记）自动弹出，之后可从顶栏「引导」再次打开。
 */
import { useCallback, useEffect, useState } from 'react';
import { useLang } from '../lib/i18n';
import { Mascot } from './Mascot';
import { playSfx } from '../lib/sfx';

const KEY = 'pixelharbour:onboarded:v2';

export function shouldShowOnboarding(): boolean {
  try { return localStorage.getItem(KEY) !== '1'; } catch { return true; }
}

interface Step {
  title: string;
  body: string;
  /** 模拟点击的界面控件中文名（用像素箭头指向它们） */
  targets: string[];
  icon: string;
}

const STEPS: Step[] = [
  {
    title: '① 先选你想来香港做什么',
    body: '这一页是「选岛」。点一下学习岛、工作岛或旅游岛（可以多选），白色小箭头会跳起来表示选中。选好后按「下一步」。这里就像选游戏关卡。',
    targets: ['学习岛 / 工作岛 / 旅游岛', '下一步'],
    icon: '🗺️',
  },
  {
    title: '② 看看每条路要什么条件',
    body: '这一页告诉你：想做的事需要哪些条件、要准备哪些材料。一次只看一条，点上面的标签切换。看完按「开始填情况」。',
    targets: ['要什么条件', '证明材料', '开始填情况'],
    icon: '📋',
  },
  {
    title: '③ 按你的情况回答问题',
    body: '系统只问与你有关的问题，不适用的自动跳过。每答一题，下方步行进度的小旗就亮一格。可以按「上一步 / 下一步」随时改，进度自动存在本机。顶栏的时段按钮可循环切换清晨、上午、正午、午后、夜晚五档界面色调。',
    targets: ['问题卡片', '上一步 / 下一步', '清晨（时段配色）'],
    icon: '✍️',
  },
  {
    title: '④ 顶栏按钮都是做什么的',
    body: '顶栏从左到右：☰进度看填写情况；❓引导重看这份教学；🌐语言点一下选简体/繁体/英文；🔊音效与音量；▢ CRT 是复古游戏机的扫描线画面效果，点一下开关，不影响数据；⬆️导入备份、💾导出备份、🗑️清空数据。顶栏太挤时先点☰。',
    targets: ['进度', '语言', '音效 / CRT 画面', '导入 / 导出 / 清空'],
    icon: '🔧',
  },
  {
    title: '⑤ 学习区包括什么',
    body: '找学校学习可查 22 所香港院校的专业、招生要求与 QS 排名，并展开官网链接；香港小知识答题答对有奖；粤语词卡有 1000 多个词，点卡片听真人粤语发音、按「跟读」录音，还能搜索任意词或名字朗读、练习整段句子，并听别人的粤语/英语回答转述成普通话。',
    targets: ['找学校学习', '香港小知识', '粤语词卡'],
    icon: '📚',
  },
  {
    title: '⑥ 结果页与右下角助手',
    body: '生成备忘录后，结果页可分步查看：清单、行程、院校、学习、全部。点「收」把材料放进背包，必办收齐后合成徽章或解锁背景、换装形象。右下角「像素港助手」可以问任何问题——问网站用法选「关于像素港」，问换钱坐地铁等选「其他问题」。每页右下角的↑按钮可随时回到顶部；想回首页点顶部「选岛」。',
    targets: ['清单 / 行程 / 院校 / 全部', '像素港助手', '回到顶部 / 回首页'],
    icon: '🎁',
  },
];

/** 英文版步骤（按界面语言整体切换，避免中英混杂）。 */
const STEPS_EN: Step[] = [
  {
    title: '1. Pick what you want to do in Hong Kong',
    body: 'This is the island page. Tap the Study, Work or Travel island (you can pick several). A white marker bounces on the selected one. Then press Next — think of it as choosing a game level.',
    targets: ['Study / Work / Travel island', 'Next'], icon: '🗺️',
  },
  {
    title: '2. See what each path requires',
    body: 'This page shows what each goal needs and which documents to prepare. View one at a time and switch with the tabs. Then press "Start answering".',
    targets: ['Requirements', 'Documents', 'Start answering'], icon: '📋',
  },
  {
    title: '3. Answer only the questions for you',
    body: 'We only ask what applies to you; the rest are skipped automatically. Each answer lights up a flag in the walk progress. Use Back / Next anytime — everything is saved on your device. The day-part button in the top bar cycles through five colour themes: dawn, morning, noon, afternoon and night.',
    targets: ['Question card', 'Back / Next', 'Day-part theme'], icon: '✍️',
  },
  {
    title: '4. What the top-bar buttons do',
    body: 'Left to right: ☰ progress; ❓ replay this guide; 🌐 language (Simplified / Traditional / English); 🔊 sound and volume; ▢ CRT is a retro scanline screen effect you can toggle (it does not affect your data); ⬆️ import, 💾 export, 🗑️ reset. If the bar looks crowded, tap ☰ first.',
    targets: ['Progress', 'Language', 'Sound / CRT', 'Import / Export / Reset'], icon: '🔧',
  },
  {
    title: '5. What the Learn area includes',
    body: 'Find a school covers 22 Hong Kong universities with programmes, entry requirements and QS rankings, plus expandable official website links. HK trivia rewards correct answers. Cantonese cards have 1000+ words: tap to hear a real voice, press Record to practise, search any word or name, rehearse a full sentence, and hear Cantonese/English answers retold in Mandarin.',
    targets: ['Find a school', 'HK trivia', 'Cantonese cards'], icon: '📚',
  },
  {
    title: '6. The result page and the assistant',
    body: 'After building your memo, the result page has steps: checklist, itinerary, schools, Learn and All. Press "Take" to put a document in your backpack; collect all required items to craft a badge or unlock backgrounds and mascot outfits. The Pixel Harbour Assistant answers anything — choose "About Pixel Harbour" for site questions or "Other questions" for money, MTR and more. The ↑ button on every page returns to the top; tap "Islands" to go home.',
    targets: ['Checklist / Itinerary / Schools / Learn / All', 'Pixel Harbour Assistant', 'Back to top / Home'], icon: '🎁',
  },
];

export function Onboarding({ forceOpen = false, onClose }: { forceOpen?: boolean; onClose: () => void }) {
  const { lang, t } = useLang();
  const [show, setShow] = useState(() => forceOpen || shouldShowOnboarding());
  const [step, setStep] = useState(0);

  const finish = useCallback(() => {
    try { localStorage.setItem(KEY, '1'); } catch { /* 忽略 */ }
    setShow(false);
    playSfx('confirm');
    onClose();
  }, [onClose]);

  // 外部（顶栏「引导」按钮）再次打开时，重置到第一步。
  useEffect(() => {
    if (forceOpen) { setStep(0); setShow(true); }
  }, [forceOpen]);

  const steps = lang === 'en' ? STEPS_EN : STEPS;
  const cur = steps[Math.min(step, steps.length - 1)]!;

  const next = useCallback(() => {
    if (step >= steps.length - 1) finish();
    else { playSfx('click'); setStep((s) => s + 1); }
  }, [step, steps.length, finish]);
  const prev = useCallback(() => {
    if (step > 0) { playSfx('click'); setStep((s) => s - 1); }
  }, [step]);

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
      if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, finish, next, prev]);

  if (!show) return null;

  return (
    <div className="onboard-backdrop" role="dialog" aria-modal="true" aria-label={t('onboard.title')}>
      <div className="onboard-card">
        <div className="onboard-head">
          <Mascot pose={step === steps.length - 1 ? 'salute' : 'wave'} scale={3} official label="刘看山" />
          <span>{t('onboard.title')}</span>
          <button type="button" className="btn btn--sm btn--ghost" onClick={finish} aria-label={t('common.close')} data-sfx="close">✕</button>
        </div>
        <div className="onboard-progress" aria-hidden="true">
          {steps.map((_, i) => <i key={i} className={i <= step ? 'is-on' : ''} />)}
        </div>
        <div className="onboard-body">
          <div className="onboard-icon" aria-hidden="true">{cur.icon}</div>
          <h3>{cur.title}</h3>
          <p>{cur.body}</p>
          {/* 像素箭头模拟：列出会用到的真实控件中文名，避免技术类名 */}
          <div className="onboard-demo" aria-hidden="true">
            {cur.targets.map((label) => (
              <div key={label} className="onboard-demo__row">
                <span className="onboard-demo__arrow">▶</span>
                <span className="onboard-demo__chip">{label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="onboard-foot">
          <button type="button" className="btn btn--sm btn--ghost" onClick={prev} disabled={step === 0}>← {t('q.prev')}</button>
          <span className="muted">{step + 1} / {steps.length}</span>
          <button type="button" className="btn btn--sm btn--primary" onClick={next} data-sfx="confirm">
            {step === steps.length - 1 ? (lang === 'en' ? 'Got it, start' : '知道了，开始') : t('common.next')} →
          </button>
        </div>
        <button type="button" className="onboard-skip" onClick={finish} data-sfx="cancel">
          {lang === 'en' ? 'Skip guide' : '跳过引导'}
        </button>
      </div>
    </div>
  );
}
