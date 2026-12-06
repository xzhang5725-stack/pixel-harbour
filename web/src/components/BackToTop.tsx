/**
 * 全局「回到顶部」悬浮按钮：每一页右下角常驻，点击平滑回到页面顶部。
 * 与右下角助手错开，避免遮挡。
 */
import { useEffect, useState } from 'react';
import { useLang } from '../lib/i18n';
import { playSfx } from '../lib/sfx';

export function BackToTop() {
  const { t } = useLang();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      className="back-to-top"
      title={t('common.backToTop')}
      aria-label={t('common.backToTop')}
      onClick={() => {
        playSfx('click');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
    >
      ↑
    </button>
  );
}
