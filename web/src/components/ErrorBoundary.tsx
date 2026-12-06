/**
 * 全局错误边界：任何子树渲染异常时保留可恢复界面，
 * 避免整页只剩背景条纹（用户反馈的「闪退全部消失」）。
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // 保留控制台诊断，便于定位；不把错误内容直接暴露给终端用户。
    console.error('[PixelHarbour] render error', error, info.componentStack);
  }

  private reset = () => {
    this.setState({ error: null });
  };

  private reload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="ph-error-boundary" role="alert">
        <div className="ph-error-box">
          <h2>⚠️ 页面遇到一个问题 / Page error</h2>
          <p>已保存的本地进度仍在，可尝试返回上一步或重新加载页面。</p>
          <p className="muted">Your local progress is kept. Try returning or reloading.</p>
          <div className="ph-error-actions">
            <button type="button" className="btn btn--primary" onClick={this.reset}>返回 / Retry</button>
            <button type="button" className="btn btn--ghost" onClick={this.reload}>重新加载 / Reload</button>
          </div>
          <details>
            <summary>技术信息 / Details</summary>
            <pre>{String(this.state.error?.message ?? '')}</pre>
          </details>
        </div>
      </div>
    );
  }
}
