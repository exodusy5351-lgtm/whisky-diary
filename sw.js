// 위스키 다이어리 서비스워커
// 네트워크 우선: 인터넷이 되면 항상 새 파일을 받아 쓰고(업데이트가 바로 보임), 안 되면 저장해 둔 파일로 열림.
// 기록은 localStorage에 있어 이 파일과 상관없이 그대로 남음.
const VERSION = 'v14';
const CACHE = 'whisky-diary-' + VERSION;
const FILES = ['./', 'index.html', 'catalog.js', 'pairing.js', 'prices.json', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  // 하나가 없어도 나머지는 저장되도록 개별로 담음
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache: 'reload'})).catch(() => {})))));
});

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return; // AI 호출 등 다른 주소는 건드리지 않음
  e.respondWith((async () => {
    try {
      const r = await fetch(req, {cache: 'no-cache'}); // 브라우저 캐시에 묵은 파일 대신 서버에 새 버전 확인
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    } catch {
      return (await caches.match(req, {ignoreSearch: true})) ||
        (req.mode === 'navigate' ? await caches.match('./') || await caches.match('index.html') : Response.error());
    }
  })());
});
