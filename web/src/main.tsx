import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider } from './lib/i18n';
import './styles/pixel.css';
import './styles/pixel-v2.css';
import './styles/pixel-ui.css';
import './styles/pixel-pack.css';
import './styles/pixel-scene.css';
import './styles/pixel-daypart.css';
import './styles/pixel-harbour.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('找不到 #root 容器');
}

createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </ErrorBoundary>
  </StrictMode>,
);
