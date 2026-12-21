/* 앱 셸 캐시: 오프라인에서도 열리고, 온라인이면 새 버전을 받아 둔다 */
const V = 'budger-v123'; // app.js의 APPV와 같이 올린다
const SHELL = ['./', 'index.html', 'landing.html', 'qr.svg', 'fonts/brand/bricolage-800.woff2', 'app.js', 'cards.js', 'advisor.js', 'gift.js', 'tips.js', 'biz.js', 'vinus.js', 'badger-rig.js', 'buzzer-life.js', 'core.js', 'ledger.js', 'tax.js', 'parser.js', 'sync.js', 'importer.js', 'shot.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg', 'mascot/budger-happy.svg', 'mascot.js', 'mascot/budger-default.svg', 'fonts/budger.css', 'fonts/SUIT-Variable.woff2', 'fonts/bricolage-grotesque-latin-600-normal.woff2', 'fonts/bricolage-grotesque-latin-800-normal.woff2', 'changelog.json'];
self.addEventListener('message', (e) => { if (e.data === 'ver' && e.ports[0]) e.ports[0].postMessage(V); });
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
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
    // 앱 본체(/ 또는 index.html)만 './' 자리에 두고, landing.html 같은 다른 페이지는 제 주소로 둔다 (오프라인에 엉뚱한 화면이 뜨지 않게)
    const shell = /\/(index\.html)?$/.test(u.pathname);
    e.respondWith(fetch(r).then((res) => { if (res.ok) { const c = res.clone(); caches.open(V).then((ca) => ca.put(shell ? './' : r, c)); } return res; })
      .catch(() => (shell ? caches.match('./') : caches.match(r, { ignoreSearch: true }).then((h) => h || caches.match('./')))));
    return;
  }
  e.respondWith(caches.match(r).then((hit) => {
    const net = fetch(r).then((res) => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then((ca) => ca.put(r, c)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});

/* 설치한 안드로이드 크롬: 앱을 안 열어도 하루 몇 번 연결한 카드·은행에서 가져와 IndexedDB에 쌓아 둔다(열면 장부에 합침) */
function idb() { return new Promise((res, rej) => { const q = indexedDB.open('budger', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
function idbGet(db, k) { return new Promise((res) => { const g = db.transaction('kv').objectStore('kv').get(k); g.onsuccess = () => res(g.result); g.onerror = () => res(null); }); }
function idbPut(db, k, v) { return new Promise((res) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; }); }
const d8 = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
async function bgPull() {
  const db = await idb(); const cfg = await idbGet(db, 'link'); if (!cfg?.url || !cfg.cid) return;
  const drops = (await idbGet(db, 'drops')) || [];
  for (const l of cfg.links) {
    const since = Math.max(l.last || 0, ...drops.filter((d) => d.id === l.id).map((d) => d.at)) || Date.now() - 92 * 864e5;
    try {
      const r = await fetch(cfg.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'fetch', kind: l.kind, org: l.org, connectedId: cfg.cid, start: d8(since - 3 * 864e5), end: d8(Date.now()) }) }).then((x) => x.json());
      if (!r.error && r.records?.length) drops.push({ id: l.id, at: Date.now(), records: r.records });
    } catch (e) {}
  }
  await idbPut(db, 'drops', drops.slice(-30));
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'budger-pull') e.waitUntil(bgPull()); });
