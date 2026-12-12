import React from 'react';
import ReactDOM from 'react-dom/client';
// Import PWA install listener eagerly so early beforeinstallprompt events are captured
import './store/usePwaInstall';
import { App } from './App';
import './index.css';

// Register PWA Service Worker for full installability & offline capability
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker
      .register(swUrl, { scope: import.meta.env.BASE_URL })
      .then((reg) => {
        // Check for updates in background so refreshed deploys activate promptly
        reg.update().catch(() => {});
      })
      .catch(() => {
        // Ignore service worker registration errors in restricted test runners
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
