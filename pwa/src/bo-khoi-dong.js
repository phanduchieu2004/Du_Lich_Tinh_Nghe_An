import './giao-dien.css';

import '../../src/public/js/trang-ngon-ngu.js';

const frame = document.querySelector('#main-site');
const offlinePanel = document.querySelector('#offline-panel');
const siteUrl = new URL(
  import.meta.env.VITE_MAIN_SITE_URL ||
    (import.meta.env.DEV ? 'http://127.0.0.1:3000/' : '/'),
  window.location.href,
);

if (import.meta.env.PROD && siteUrl.origin !== window.location.origin) {
  throw new Error('The PWA and main website must use the same origin.');
}

const siteRoutes = {
  '#home': '/',
  '#places': '/kham-pha?section=destinations',
  '#map': '/ban-do',
  '#events': '/le-hoi',
  '#vr360': '/vr360',
  '#journey': '/bat-dau-hanh-trinh',
};

const sitePath = siteRoutes[window.location.hash] || '/';
const destination = new URL(sitePath, siteUrl);
const language = new URLSearchParams(window.location.search).get('lang');
if (language === 'vi' || language === 'en' || language === 'lo') {
  destination.searchParams.set('lang', language);
}
frame.allow = `geolocation ${siteUrl.origin}; fullscreen ${siteUrl.origin}`;
let hasLoadedSite = false;

function updateConnectionState() {
  const isOffline = !navigator.onLine;
  frame.hidden = isOffline;
  offlinePanel.hidden = !isOffline;
  if (!isOffline && !hasLoadedSite) {
    frame.src = destination.href;
    hasLoadedSite = true;
  }
}

window.addEventListener('online', updateConnectionState);
window.addEventListener('offline', updateConnectionState);
updateConnectionState();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}dich-vu-trinh-lam-viec.js`, {
        scope: import.meta.env.BASE_URL,
      })
      .catch((error) => {
        console.error('Could not register the PWA service worker.', error);
      });
  });
}
