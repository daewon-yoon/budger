/* VinUS(와인 셀러 앱) 연결 — 순수 도우미. 화면은 app.js의 'VinUS' 부분.
   - 연결 코드는 VinUS 설정 › Budger 연결에서 만든다. 이 폰에만 둔다(공유·동기화 안 함).
   - 보내는 것: 가게 이름·날짜·합계·영수증의 술 품목(이름·수량·한 병 값)·영수증 사진(고른 경우). 카드·계좌·메모는 안 보낸다.
   - 받는 것: VinUS에 직접 넣은 병의 구매(구매일·구매처·합계). 카드 내역과 맞으면 '술'로 묶고, 없으면 확인할 거로.
   - 두 번 잡히지 않게: Budger에서 보낸 병은 VinUS가 돌려주지 않고, 받은 구매는 key로 한 번만 처리한다. */
(function (root) {
  const ORIGIN = ((root.GGB_CONFIG || {}).vinusOrigin || 'https://vinus-opal.vercel.app').replace(/\/$/, '');
  // 술을 파는 곳 (마시는 곳은 술 분류만 하고 VinUS에 담을지는 묻지 않음)
  const SHOP = /와인|wine|리쿼|리커|liquor|주류|위스키|whisky|whiskey|보틀|bottle|바틀|맥주|비어|beer|사케|양주|데일리샷|dailyshot|술마켓|술담화|보틀벙커|와인앤모어|와인나라|라빈(?!스)|레뱅/i;
  const BAR = /바$|\bbar\b|펍|pub|호프|포차|이자카야|주점|술집|라운지|lounge/i;
  const isDrink = (merchant) => SHOP.test(String(merchant || ''));
  const isShop = (merchant) => isDrink(merchant) && !BAR.test(String(merchant || '').trim());

  const dayDiff = (a, b) => Math.abs((Date.parse(a) - Date.parse(b)) / 864e5);
  const near = (a, b) => Math.abs(a - b) <= Math.max(100, Math.round(b * 0.01)); // 할인·끝전: 1% 또는 100원
  const norm = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
  /* VinUS 구매 → 내 장부 거래 맞추기.
     purchases: [{key, date, place, total, bottles:[{name, price}]}], txs: 내 거래, seen: {key: total} (이미 처리한 것)
     → links: [{key, txId}] (카드 내역과 같은 구매), fresh: [purchase] (장부에 없는 구매), stale: [{key, txId}] (VinUS 쪽에서 만든 확인할 거가 이제 진짜 카드 내역과 겹침) */
  function match(purchases, txs, seen = {}) {
    const links = [], fresh = [], stale = [];
    const live = txs.filter((t) => !t.deleted && !t.partner && (t.t === 'spend' || t.t === 'out'));
    const used = new Set(live.filter((t) => t.vinusRef).map((t) => t.id));
    for (const p of purchases) {
      if (!p || !p.key || !(p.total > 0)) continue;
      const own = live.find((t) => t.vinusRef === p.key);
      if (own) {
        // 우리가 만든 확인할 거인데, 같은 구매의 진짜 카드 내역이 들어와 있으면 그쪽으로 옮김
        if (own.source === 'vinus' && own.status === 'inbox') {
          const real = best(p, live.filter((t) => t.source !== 'vinus' && !used.has(t.id)));
          if (real) { stale.push({ key: p.key, txId: real.id, dropId: own.id }); used.add(real.id); }
        }
        continue;
      }
      if (seen[p.key] === p.total) continue;
      const t = best(p, live.filter((x) => !used.has(x.id) && x.source !== 'vinus'));
      if (t) { links.push({ key: p.key, txId: t.id }); used.add(t.id); } else fresh.push(p);
    }
    return { links, fresh, stale };
  }
  function best(p, cands) {
    let pick = null, score = -1;
    for (const t of cands) {
      if (!near(t.amt, p.total) || dayDiff(t.date, p.date) > 3) continue;
      const s = (t.amt === p.total ? 2 : 1) + (p.place && norm(t.merchant).includes(norm(p.place).slice(0, 4)) ? 2 : 0) + (isDrink(t.merchant) || t.cat === 'drink' ? 1 : 0) - dayDiff(t.date, p.date) * 0.3;
      if (s > score) { score = s; pick = t; }
    }
    return pick;
  }
  const bottlesMemo = (bottles) => {
    const c = new Map(); for (const b of bottles || []) c.set(b.name, (c.get(b.name) || 0) + 1);
    return [...c].map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)).join(', ').slice(0, 60);
  };
  const linesMemo = (lines) => (lines || []).map((l) => (l.qty > 1 ? `${l.name} ×${l.qty}` : l.name)).join(', ').slice(0, 60);
  /* 보낼 본문: 필요한 칸만 */
  function payload(tx, read, photo) {
    return {
      ref: String(tx.id).replace(/[^\w-]/g, '').slice(0, 64),
      store: (read && read.store) || tx.merchant || null,
      date: tx.date || (read && read.date) || null,
      total: tx.amt || null,
      lines: ((read && read.items) || []).filter((l) => l.on !== false).map((l) => ({ name: l.name, qty: l.qty, unit_price: l.unit_price, kind: l.kind || null })),
      photo: photo || null,
    };
  }
  async function call(code, path, body) {
    const r = await fetch(ORIGIN + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + code, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'VinUS에 닿지 못했어요'); e.status = r.status; throw e; }
    return j;
  }
  const send = (code, body) => call(code, '/api/budger/intake', body);
  const purchases = (code) => call(code, '/api/budger/purchases').then((j) => (Array.isArray(j.purchases) ? j.purchases : []));
  // 연결 코드 모양: base64url.서명 (VinUS auth.signValue)
  const validCode = (s) => /^[\w-]{20,}\.[\w-]{20,}$/.test(String(s || '').trim());

  const api = { ORIGIN, isDrink, isShop, match, payload, bottlesMemo, linesMemo, send, purchases, validCode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBVinus = api;
})(typeof window !== 'undefined' ? window : globalThis);
