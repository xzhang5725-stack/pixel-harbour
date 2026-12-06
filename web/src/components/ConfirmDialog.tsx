/**
 * 像素确认框：统一替代 window.confirm / alert。
 *
 * 视觉上是一台 8-bit 机器的系统弹窗：标题栏 + 图标 + 正文 + 底部按钮，
 * 支持 Esc 取消、Enter 确认，出现时播放 8-bit 音效。
 */
import { useEffect, useRef } from 'react';
import { playSfx } from '../lib/sfx';

export interface ConfirmOptions {
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  /** 危险操作：确认键用红色 */
  danger?: boolean;
  /** 只有「知道了」一个键 */
  infoOnly?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function ConfirmDialog({ options }: { options: ConfirmOptions | null }) {
  const okRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!options) return;
    playSfx(options.infoOnly ? 'open' : 'open');
    // 危险操作默认聚焦「取消」，避免误按回车执行不可撤销动作
    if (options.danger && cancelRef.current) cancelRef.current.focus();
    else okRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playSfx('cancel');
        options.onCancel?.();
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        playSfx(options.danger ? 'error' : 'confirm');
        options.onConfirm();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options]);

  if (!options) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={options.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playSfx('cancel');
          options.onCancel?.();
        }
      }}
    >
      <div className="modal" style={{ maxWidth: 520 }}>
        <div className="modal__head">
          <span className="modal__head-title">{options.title}</span>
          <span className="modal__head-meta">8-BIT OS</span>
          <button
            type="button"
            className="pxwin__key"
            style={{ marginLeft: 4 }}
            aria-label="关闭弹窗"
            onClick={() => {
              playSfx('close');
              options.onCancel?.();
            }}
          >
            ×
          </button>
        </div>
        <div className="modal__body">
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <span aria-hidden="true" className={`modal__icon ${options.danger ? 'is-danger' : ''}`}>
              {/* 内联 SVG：不依赖系统 emoji 字体，任何设备都渲染一致 */}
              <svg width="28" height="28" viewBox="0 0 14 14" shapeRendering="crispEdges">
                <path d="M6 1h2v1H6zM5 2h1v1H5zM8 2h1v1H8zM4 3h1v1H4zM9 3h1v1H9zM4 4h1v6H4zM9 4h1v6H9zM3 10h1v1H3zM10 10h1v1h-1zM2 11h10v2H2z" fill="currentColor" />
              </svg>
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>{options.message}</div>
          </div>
        </div>
        <div className="modal__foot">
          {options.infoOnly ? (
            <button
              ref={okRef}
              type="button"
              className="btn btn--primary"
              onClick={() => {
                playSfx('confirm');
                options.onConfirm();
              }}
            >
              知道了
            </button>
          ) : (
            <>
              <button
                ref={cancelRef}
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  playSfx('cancel');
                  options.onCancel?.();
                }}
              >
                {options.cancelText ?? '取消'}
              </button>
              <button
                ref={okRef}
                type="button"
                className={`btn ${options.danger ? 'btn--danger' : 'btn--primary'}`}
                onClick={() => {
                  playSfx(options.danger ? 'error' : 'confirm');
                  options.onConfirm();
                }}
              >
                {options.confirmText ?? '确认'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
