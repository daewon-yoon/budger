/* 앱 셸 캐시: 오프라인에서도 열리고, 온라인이면 새 버전을 받아 둔다 */
const V = 'budger-v23';
const SHELL = ['./', 'index.html', 'app.js', 'badger-rig.js', 'core.js', 'tax.js', 'parser.js', 'sync.js', 'importer.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg', 'mascot/budger-happy.svg', 'mascot.js', 'mascot/budger-default.svg', 'fonts/pretendard.css', 'changelog.json'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.pathname.includes('/rest/v1/')) return;
  const sameOrigin = u.origin === location.origin;
  if (!sameOrigin) return;
  // 페이지 이동(공유·단축어 ?text= 포함)은 네트워크 우선, 실패하면 캐시된 셸
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => { const c = res.clone(); caches.open(V).then((ca) => ca.put('./', c)); return res; }).catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(r).then((hit) => {
    const net = fetch(r).then((res) => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then((ca) => ca.put(r, c)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
