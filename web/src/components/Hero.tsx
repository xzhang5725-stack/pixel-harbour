/**
 * 首页顶部横幅：像素港主视觉。
 */
import { Mascot, MASCOT_LICENSE } from './Mascot';
import { TravelScene } from './IslandScenes';
import { useLang } from '../lib/i18n';

export function Hero({
  branchCount,
  onStart,
}: {
  branchCount: number;
  onStart: () => void;
}) {
  const { lang, t, tx } = useLang();
  const en = lang === 'en';
  return (
    <section className="hero">
      <div className="hero__art" aria-hidden="true">
        <TravelScene className="hero__scene" />
        <div className="hero__voyage">
          <div className="hero__fox">
            <Mascot pose="boat" scale={4} official label="刘看山划船前往香港" />
          </div>
          <div className="hero__boat">
            <PixelBoatBoat />
          </div>
        </div>
      </div>

      <div className="hero__copy">
        <h1 className="hero__title">
          {en ? 'Pixel Harbour' : '像素港'} <span className="hero__title-en">PixelHarbour</span>
        </h1>
        <p className="hero__tagline">
          {en
            ? 'Sail to your own island — study, work or travel. See the conditions first, then answer a few questions and take away a printable memo.'
            : tx('划船到属于你的那座岛 —— 学习、工作还是旅游，先看条件，再填情况，最后带走一份能打印的备忘录。')}
        </p>
        <div className="hero__meta">
          <span className="badge badge--official">{en ? 'See what you need first' : tx('先看要什么条件')}</span>
          <span className="badge badge--recommended">{en ? 'Only answer questions for you' : tx('只问与你有关的问题')}</span>
          <span className="badge badge--optional">{en ? 'Get a printable checklist' : tx('得到可打印的清单')}</span>
          <span className="badge badge--caution">{en ? 'Saved on this device' : tx('自动保存在本机')}</span>
        </div>
        {branchCount > 0 ? (
          <div className="notice notice--ok" style={{ marginTop: 12 }}>
            {en ? `Selected ${branchCount} / 3 goals.` : tx(`已选 ${branchCount} / 3 个目的。向下选择岛屿，或直接看看要什么条件。`)}
          </div>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onStart} style={{ marginTop: 14 }}>
            🚤 {en ? t('home.start') : tx(t('home.start'))}
          </button>
        )}
        <p className="muted hero__license">
          <span className="badge badge--official">{tx(MASCOT_LICENSE.badge)}</span>
          {tx(MASCOT_LICENSE.codename)} · {en ? 'Official event asset, for competition use only' : tx('官方素材，仅用于赛事展示')}
        </p>
      </div>
    </section>
  );
}

/** 横幅里的像素小船（原创）。 */
function PixelBoatBoat() {
  const cells: [number, number, string][] = [
    [0, 2, '#8b5a2b'], [1, 2, '#8b5a2b'], [2, 2, '#8b5a2b'], [3, 2, '#8b5a2b'],
    [4, 2, '#8b5a2b'], [5, 2, '#8b5a2b'], [6, 2, '#8b5a2b'],
    [0, 3, '#a9713c'], [1, 3, '#a9713c'], [2, 3, '#a9713c'], [3, 3, '#a9713c'],
    [4, 3, '#a9713c'], [5, 3, '#a9713c'], [6, 3, '#a9713c'],
    [0, 4, '#6b4423'], [1, 4, '#6b4423'], [2, 4, '#6b4423'], [3, 4, '#6b4423'],
    [4, 4, '#6b4423'], [5, 4, '#6b4423'], [6, 4, '#6b4423'],
    [7, 3, '#f4e3c1'],
  ];
  return (
    <svg width={96} height={60} viewBox="0 0 8 5" role="img" aria-label="像素小船"
      style={{ imageRendering: 'pixelated', display: 'block' }}>
      {cells.map(([x, y, fill], i) => (
        <rect key={i} x={x} y={y} width={1} height={1} fill={fill} />
      ))}
    </svg>
  );
}
