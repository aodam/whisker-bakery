// Offline-ready Service Worker for Whisker Bakery (v2.7)
// Network-first for live freshness, cache fallback when offline.
const CACHE_NAME = 'whisker-bakery-v2.7';
const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './assets/icon.svg',
  './src/main.js',
  './src/core/config.js',
  './src/core/i18n.js',
  './src/core/GameEngine.js',
  './src/core/SaveManager.js',
  './src/platform/PlatformAdapter.js',
  './src/platform/WebAdapter.js',
  './src/platform/CrazyGamesAdapter.js',
  './src/platform/PokiAdapter.js',
  './src/platform/WeChatAdapter.js',
  './src/view/ProceduralArt.js',
  './src/view/CanvasRenderer.js',
  './src/view/InputController.js',
  './src/view/SoundSynth.js',
  './src/view/ShareCardGenerator.js',
  './src/view/WheelRenderer.js',
  './src/view/UIOverlay.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
