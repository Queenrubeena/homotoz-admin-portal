import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import './index.css';

// Global error and unhandled rejection handling
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    try {
      if (event.preventDefault) {
        event.preventDefault();
      }
      const reason = event.reason;
      const details = reason && typeof reason === 'object'
        ? (reason.message || reason.code || reason.name || String(reason))
        : String(reason || 'Unknown rejection');
      console.warn('[Window Unhandled Rejection Handled]:', details);
    } catch {
      // Prevent secondary errors
    }
  });
}

const rootElement = document.getElementById('root');

if (!rootElement) {
  const fatalMsg = 'Fatal Error: Target container #root was not found in document DOM.';
  console.error(fatalMsg);
  document.body.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#020617;color:#f87171;font-family:sans-serif;padding:24px;text-align:center;">
      <div>
        <h2 style="font-size:20px;margin-bottom:8px;">Root Element Missing</h2>
        <p style="color:#94a3b8;font-size:14px;">The application container (#root) could not be located in index.html.</p>
      </div>
    </div>
  `;
} else {
  try {
    const root = createRoot(rootElement);
    root.render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>
    );
    console.log('[React]: Root mounted successfully to #root');
  } catch (mountErr) {
    console.error('[React Mount Fatal Error]:', mountErr);
  }
}

