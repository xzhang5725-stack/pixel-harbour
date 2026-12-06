/**
 * NPC「准备好了吗」互动：每次进入新阶段时，刘看山换一套装扮来问一句。
 *
 * 设计：
 *   1. 同一阶段只问一次（记在 sessionStorage），不打断连续操作；
 *   2. 装扮 = 吉祥物姿态 + 场景道具的组合，不新增美术资源；
 *   3. 点「出发」才进入，点「再等等」留下看当前页。
 */
import { useLang } from '../lib/i18n';
import { useEffect, useMemo, useState } from 'react';
import { Mascot, type MascotPose } from './Mascot';
import { playSfx } from '../lib/sfx';
import { Landmark, type LandmarkId } from './Landmarks';

export type ReadyStage = 'matrix' | 'questions' | 'result';

interface Outfit {
  pose: MascotPose;
  /** 装扮名（繁体在上、简体在下） */
  name: string;
  /** 台词 */
  line: string;
  /** 旁边摆的地标 */
  landmark: LandmarkId;
  /** 确认按钮文案 */
  cta: string;
}

const OUTFITS: Record<ReadyStage, Outfit> = {
  matrix: {
    pose: 'map',
    name: '看地图的人',
    line: '这是全部条件。准备好了吗？看完我们就开始问你的情况。',
    landmark: 'skyline',
    cta: '看完了，开始',
  },
  questions: {
    pose: 'pen',
    name: '拿笔的记录员',
    line: '我会一题一题问，不适用的会自动跳过。准备好回答了吗？',
    landmark: 'hightrain',
    cta: '准备好了',
  },
  result: {
    pose: 'celebrate',
    name: '举旗的接站员',
    line: '行李都收好了？点开背包逐件确认，必办齐了就能合成徽章。',
    landmark: 'tram',
    cta: '去看背包',
  },
};

const SEEN_KEY = 'pixelharbour:ready-seen';

export function ReadyPrompt({
  stage,
  onConfirm,
  onDismiss,
}: {
  stage: ReadyStage;
  onConfirm: () => void;
  onDismiss?: () => void;
}) {
  const { L } = useLang();
  const [open, setOpen] = useState(false);
  const outfit = useMemo(() => OUTFITS[stage], [stage]);

  useEffect(() => {
    try {
      const seen = new Set(JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? '[]') as string[]);
      if (!seen.has(stage)) {
 setOpen(true);
        seen.add(stage);
 sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
      }
    } catch {
      /* 隐私模式：不弹，避免每次刷新都打断 */
    }
  }, [stage]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop ready-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={L(outfit.name)}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
   playSfx('cancel');
   setOpen(false);
   onDismiss?.();
        }
      }}
    >
      <div className="modal ready">
        <div className="modal__head">
   <span className="modal__head-title">{L('刘看山 · 准备出发')}</span>
   <span className="modal__head-meta">READY?</span>
   <button
     type="button"
     className="pxwin__key"
     aria-label={L('关闭')}
     onClick={() => {
       playSfx('close');
       setOpen(false);
       onDismiss?.();
            }}
          >
     ×
          </button>
        </div>

 <div className="modal__body ready__body">
   <div className="ready__figure">
     <Landmark id={outfit.landmark} size={70} />
     <Mascot pose={outfit.pose} scale={6} label={`${L('刘看山')} ${L(outfit.name)}`} />
          </div>
   <div className="ready__copy">
     <p className="ready__name">
       <span className="tp">{L(outfit.name)}</span>
            </p>
     <p className="ready__line">{L(outfit.line)}</p>
          </div>
 </div>

        <div className="modal__foot">
          <button
     type="button"
            className="btn btn--ghost"
            onClick={() => {
       playSfx('cancel');
       setOpen(false);
       onDismiss?.();
     }}
          >
            {L('再等等')}
   </button>
   <button
     type="button"
     className="btn btn--primary"
     onClick={() => {
playSfx('confirm');
setOpen(false);
       onConfirm();
     }}
   >
     {L(outfit.cta)} →
   </button>
        </div>
      </div>
    </div>
  );
}
