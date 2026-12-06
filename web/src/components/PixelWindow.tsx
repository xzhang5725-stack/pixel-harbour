/**
 * 像素窗口组件：带标题栏、系统键、内容区与按钮区。
 *
 * 用于统一全站所有「弹窗 / 卡片式浮层」的外观，
 * 让界面更像一台 8-bit 机器的窗口系统，而不是普通网页卡片。
 */
import type { ReactNode } from 'react';
import { playSfx } from '../lib/sfx';

export interface PixelWindowProps {
  title: ReactNode;
  children: ReactNode;
  /** 底部按钮区 */
  footer?: ReactNode;
  /** 关闭回调；提供时标题栏出现 × 键 */
  onClose?: () => void;
  /** 标题栏右侧附加信息（如「第 2 / 5 步」） */
  meta?: ReactNode;
  /** 内容区去掉内边距（用于贴边插图 / 列表） */
  flush?: boolean;
  className?: string;
  /** 是否高亮标题栏 */
  active?: boolean;
  /** 无障碍角色 */
  role?: string;
}

export function PixelWindow({
  title,
  children,
  footer,
  onClose,
  meta,
  flush,
  className,
  active = true,
  role,
}: PixelWindowProps) {
  return (
    <section
      className={`pxwin ${className ?? ''}`}
      role={role}
      aria-label={typeof title === 'string' ? title : undefined}
    >
      <header className={`pxwin__bar ${active ? 'pxwin__bar--active' : ''}`}>
        <span className="pxwin__icon" aria-hidden="true" />
        <span className="pxwin__title">{title}</span>
        {meta ? <span className="pxwin__meta">{meta}</span> : null}
        <span className="pxwin__keys">
          <span className="pxwin__key" aria-hidden="true">
            _
          </span>
          <span className="pxwin__key" aria-hidden="true">
            □
          </span>
          {onClose ? (
            <button
              type="button"
              className="pxwin__key"
              onClick={() => {
                playSfx('close');
                onClose();
              }}
              aria-label="关闭窗口"
            >
              ×
            </button>
          ) : (
            <span className="pxwin__key" aria-hidden="true">
              ×
            </span>
          )}
        </span>
      </header>
      <div className={`pxwin__body ${flush ? 'pxwin__body--flush' : ''}`}>{children}</div>
      {footer ? <footer className="pxwin__foot">{footer}</footer> : null}
    </section>
  );
}
