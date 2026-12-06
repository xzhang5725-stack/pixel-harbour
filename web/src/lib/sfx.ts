/**
 * 8-bit 音效引擎（Web Audio，零素材）。
 *
 * 本版本改进：
 *   1. 按控件语义分发不同音效（click / confirm / reward / unlock / drag / pin …）；
 *   2. 增加音量控制（0~1）并持久化；静音、加载失败、同名高频触发均不影响主流程；
 *   3. 节流：同一音效 60ms 内不重复；不同音效 24ms 内不叠加，避免刺耳。
 */
export type SfxName =
  | 'click'
  | 'hover'
  | 'open'
  | 'close'
  | 'confirm'
  | 'cancel'
  | 'error'
  | 'success'
  | 'step'
  | 'coin'
  | 'type'
  | 'reward'
  | 'unlock'
  | 'drag'
  | 'pin'
  | 'checkin'
  | 'quiz'
  | 'jump'
  | 'legendary';

interface Note {
  f: number;
  d: number;
  w?: OscillatorType;
  g?: number;
}

const SCORES: Record<SfxName, Note[]> = {
  click: [{ f: 660, d: 0.045, w: 'square', g: 0.16 }],
  hover: [{ f: 880, d: 0.025, w: 'square', g: 0.05 }],
  open: [
    { f: 392, d: 0.05, w: 'square', g: 0.13 },
    { f: 523, d: 0.05, w: 'square', g: 0.13 },
    { f: 784, d: 0.07, w: 'square', g: 0.12 },
  ],
  close: [
    { f: 523, d: 0.05, w: 'square', g: 0.12 },
    { f: 330, d: 0.07, w: 'square', g: 0.12 },
  ],
  confirm: [
    { f: 523, d: 0.05, w: 'square', g: 0.14 },
    { f: 659, d: 0.05, w: 'square', g: 0.14 },
    { f: 988, d: 0.09, w: 'square', g: 0.12 },
  ],
  cancel: [
    { f: 330, d: 0.06, w: 'square', g: 0.13 },
    { f: 220, d: 0.1, w: 'square', g: 0.13 },
  ],
  error: [
    { f: 196, d: 0.09, w: 'sawtooth', g: 0.12 },
    { f: 0, d: 0.03 },
    { f: 147, d: 0.14, w: 'sawtooth', g: 0.12 },
  ],
  success: [
    { f: 523, d: 0.06, w: 'square', g: 0.12 },
    { f: 659, d: 0.06, w: 'square', g: 0.12 },
    { f: 784, d: 0.06, w: 'square', g: 0.12 },
    { f: 1047, d: 0.14, w: 'square', g: 0.11 },
  ],
  step: [{ f: 440, d: 0.03, w: 'triangle', g: 0.09 }],
  coin: [
    { f: 988, d: 0.04, w: 'square', g: 0.12 },
    { f: 1319, d: 0.1, w: 'square', g: 0.1 },
  ],
  type: [{ f: 1200, d: 0.012, w: 'square', g: 0.03 }],
  /** 普通奖励：两音上行 */
  reward: [
    { f: 659, d: 0.06, w: 'square', g: 0.12 },
    { f: 880, d: 0.06, w: 'square', g: 0.12 },
    { f: 1175, d: 0.14, w: 'square', g: 0.11 },
  ],
  /** 成就解锁：四音琶音，区别于普通奖励 */
  unlock: [
    { f: 523, d: 0.05, w: 'square', g: 0.12 },
    { f: 659, d: 0.05, w: 'square', g: 0.12 },
    { f: 784, d: 0.05, w: 'square', g: 0.12 },
    { f: 1047, d: 0.18, w: 'square', g: 0.11 },
  ],
  /** 拖拽：低短三角波，连续拖动也不会刺耳 */
  drag: [{ f: 300, d: 0.025, w: 'triangle', g: 0.045 }],
  pin: [
    { f: 784, d: 0.04, w: 'square', g: 0.11 },
    { f: 523, d: 0.08, w: 'square', g: 0.1 },
  ],
  checkin: [
    { f: 587, d: 0.05, w: 'square', g: 0.11 },
    { f: 784, d: 0.05, w: 'square', g: 0.11 },
    { f: 988, d: 0.12, w: 'square', g: 0.1 },
  ],
  quiz: [
    { f: 440, d: 0.04, w: 'square', g: 0.1 },
    { f: 0, d: 0.02 },
    { f: 660, d: 0.08, w: 'square', g: 0.1 },
  ],
  jump: [
    { f: 392, d: 0.05, w: 'square', g: 0.11 },
    { f: 784, d: 0.09, w: 'square', g: 0.1 },
  ],
  legendary: [
    { f: 523, d: 0.06, w: 'square', g: 0.12 },
    { f: 659, d: 0.06, w: 'square', g: 0.12 },
    { f: 784, d: 0.06, w: 'square', g: 0.12 },
    { f: 1047, d: 0.06, w: 'square', g: 0.12 },
    { f: 1319, d: 0.2, w: 'square', g: 0.11 },
  ],
};

const STORAGE_KEY = 'pixelharbour:sfx';
const VOLUME_KEY = 'pixelharbour:sfx:volume';
let ctx: AudioContext | null = null;
let enabled = true;
let volume = 0.7;
const lastPlayed = new Map<SfxName, number>();
let lastAny = 0;

function readPref(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === null ? true : raw === 'on';
  } catch { return true; }
}

function readVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    const v = raw === null ? 0.7 : Number(raw);
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.7;
  } catch { return 0.7; }
}

enabled = readPref();
volume = readVolume();

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try { ctx = new Ctor(); } catch { return null; }
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

export function isSfxOn(): boolean { return enabled; }
export function getSfxVolume(): number { return volume; }

export function setSfxVolume(next: number): void {
  volume = Math.max(0, Math.min(1, next));
  try { localStorage.setItem(VOLUME_KEY, String(volume)); } catch { /* 忽略 */ }
}

export function setSfxEnabled(next: boolean): void {
  enabled = next;
  try { localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off'); } catch { /* 忽略 */ }
  if (next) playSfx('coin');
}

export function toggleSfx(): boolean {
  setSfxEnabled(!enabled);
  return enabled;
}

/** 播放音效；异常一律吞掉，节流避免连续点击叠加。 */
export function playSfx(name: SfxName): void {
  if (!enabled || volume <= 0) return;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - lastAny < 24) return;
  const last = lastPlayed.get(name) ?? -Infinity;
  if (now - last < 60) return;
  lastAny = now;
  lastPlayed.set(name, now);

  const ac = audio();
  if (!ac) return;
  try {
    let t = ac.currentTime;
    for (const note of SCORES[name]) {
      if (note.f <= 0) { t += note.d; continue; }
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = note.w ?? 'square';
      osc.frequency.setValueAtTime(note.f, t);
      const vol = (note.g ?? 0.12) * volume;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.004);
      gain.gain.setValueAtTime(vol, t + Math.max(0.004, note.d - 0.012));
      gain.gain.linearRampToValueAtTime(0, t + note.d);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + note.d + 0.01);
      t += note.d;
    }
  } catch { /* 忽略音频异常 */ }
}

/** 控件语义 → 音效。可用 data-sfx 覆盖。 */
function sfxFor(el: Element): SfxName {
  const explicit = el.getAttribute('data-sfx');
  if (explicit && explicit in SCORES) return explicit as SfxName;
  if (el.closest('.agent-fab, .walk-progress__flag')) return 'open';
  if (el.closest('.ach__toggle, .ach-toast')) return 'unlock';
  if (el.closest('.btn--primary, .island, .digest-tab')) return 'confirm';
  if (el.closest('.btn--danger, .btn--ghost')) return 'cancel';
  if (el.closest('a')) return 'click';
  return 'click';
}

/** 全局事件委托：按控件语义播放差异化音效。 */
export function installGlobalSfx(): () => void {
  if (typeof document === 'undefined') return () => {};

  const isInteractive = (el: Element | null): boolean =>
    Boolean(el?.closest('button, .btn, .option, .level-chip, .island, .pxwin__key, [role="radio"], [role="checkbox"], a'));

  const onClick = (e: Event) => {
    const target = e.target as Element | null;
    if (!target) return;
    const el = target.closest('[data-sfx], button, .btn, .option, .island, a');
    if (el && isInteractive(el)) playSfx(sfxFor(el));
  };

  let lastHover: Element | null = null;
  const onOver = (e: Event) => {
    const el = (e.target as Element | null)?.closest('button, .option, .island, .level-chip');
    if (el && el !== lastHover) {
      lastHover = el;
      playSfx('hover');
    }
  };

  document.addEventListener('click', onClick, true);
  document.addEventListener('pointerover', onOver, true);
  return () => {
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('pointerover', onOver, true);
  };
}
