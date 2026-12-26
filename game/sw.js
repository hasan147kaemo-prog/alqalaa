/* ============================================================
   القلعة — عامل الخدمة (تشغيل دون اتصال + تثبيت)
   إستراتيجية: الشبكة أولًا ثم الكاش، حتى تصل التحديثات فورًا.
   ============================================================ */
const VER = 'alqalaa-v3-1';
const ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./js/audio.js",
  "./js/data.js",
  "./js/engine.js",
  "./js/icons.js",
  "./js/main.js",
  "./js/render.js",
  "./js/ui.js",
  "./fonts/rajdhani-latin-500-normal.woff2",
  "./fonts/rajdhani-latin-600-normal.woff2",
  "./fonts/rajdhani-latin-700-normal.woff2",
  "./fonts/tajawal-arabic-300-normal.woff2",
  "./fonts/tajawal-arabic-400-normal.woff2",
  "./fonts/tajawal-arabic-500-normal.woff2",
  "./fonts/tajawal-arabic-700-normal.woff2",
  "./fonts/tajawal-arabic-800-normal.woff2",
  "./fonts/tajawal-arabic-900-normal.woff2",
  "./fonts/tajawal-latin-300-normal.woff2",
  "./fonts/tajawal-latin-400-normal.woff2",
  "./fonts/tajawal-latin-500-normal.woff2",
  "./fonts/tajawal-latin-700-normal.woff2",
  "./fonts/tajawal-latin-800-normal.woff2",
  "./fonts/tajawal-latin-900-normal.woff2"
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VER);
    await Promise.all(ASSETS.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VER).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VER).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req);
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const shell = await caches.match('./index.html');
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
