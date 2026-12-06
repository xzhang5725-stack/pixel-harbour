/**
 * 同色系抖动背景层。
 *
 * 两层交叉淡入（240ms ease，不用 steps），切换皮肤 / 时段时只换色阶组，
 * 不会出现整块跳变或扫描线闪烁。固定在最底层 z-index:-1，文字层始终在其上，
 * 且正文容器（.panel 等）本身是实心纸面，天然避免文字与像素点穿模。
 */
import { useEffect, useRef, useState } from 'react';

export function DitherBackdrop({ url, tint }: { url: string; tint: string }) {
  const [layers, setLayers] = useState([{ url, key: 0 }, { url, key: 1 }]);
  const [front, setFront] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setLayers((prev) => {
      const nextKey = Math.max(...prev.map((l) => l.key)) + 1;
      const nextFront = front === 0 ? 1 : 0;
      const next = [...prev];
      next[nextFront] = { url, key: nextKey };
      setFront(nextFront);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  useEffect(() => {
    document.body.style.backgroundColor = tint;
    return () => { document.body.style.backgroundColor = ''; };
  }, [tint]);

  return (
    <div className="dither-backdrop" aria-hidden="true">
      {layers.map((l, i) => (
        <div
          key={`${l.key}-${i}`}
          className={`dither-backdrop__layer ${front === i ? 'is-front' : ''}`}
          style={{ backgroundImage: l.url }}
        />
      ))}
      <div className="dither-backdrop__wash" />
    </div>
  );
}
