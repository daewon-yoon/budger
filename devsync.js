/* 내 기기끼리 같은 장부 (폰·PC·웹). 구글 로그인으로 받은 내 전용 열쇠로 잠가서 ggb_items 에 줄 단위로 둔다.
   - 짝꿍 공유(sync.js)와 열쇠·자리가 다르다: 짝꿍은 이 줄을 찾을 수도 열 수도 없다. 서버는 암호문만 본다.
   - 자리(hh)는 열쇠에서 만들어 낸다. 열쇠를 모르면 자리도 모른다.
   - S.dev.sh[id] = '내용해시.updated' = 서버와 마지막으로 같았던 모습. 지금 내용과 다르면 내가 고친 것.
   - 절대 안 보내는 것: 몸 리듬·가족·성별·소득과 세금 답(tax·sme, 정산의 월소득)·사업자등록번호·앱 잠금·버저 대화·AI 기록·진단·연결 열쇠(받은함·VinUS)·장소 기억 (아래 목록에 없는 것은 전부 안 감) */
(function (root) {
  const ROWS = ['txs', 'accs', 'goals', 'events', 'loans', 'recur', 'wish', 'asks'];
  const MAPS = ['mmap', 'usmap', 'pgmap', 'backmap', 'aicat', 'nameFix', 'nameOk', 'quietOk', 'snz', 'later', 'pocketAsked', 'pgAsked', 'splitAsked', 'sentAsked', 'backFrom', 'backNo'];
  const SETS = ['radarSeen', 'loanAsked', 'tipSeen', 'iconCat'];
  const VALS = ['me', 'partner', 'hh', 'cats', 'assets', 'budget', 'budgetBy', 'payday', 'paydayShift', 'monthBase', 'settle', 'biz', 'autoRules', 'shareAns', 'saveMonthly', 'baselineOff', 'myNames', 'coupons', 'wallets'];
  const LOCAL = { txs: ['nameImg'], me: ['sex'], biz: ['regNo'], settle: ['incMe', 'incYou', 'history'] }; // 이 기기에만 두는 칸(화면에 '이 폰에만'이라고 적은 것). history는 줄로 따로 보냄
  const NB = 16, AUTHOR = 'me', OFF = 'off', MAX = 31500;

  const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, i) => { o[i] = x[i]; return o; }, {}) : x));
  function hash(v) { // 53비트(cyrb53). 보안용이 아니라 '바뀌었나'만 본다
    const s = typeof v === 'string' ? v : stable(v); let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const GONE = '-';
  const bucket = (k) => parseInt(hash('k' + k).slice(-4), 36) % NB;
  const drop = (o, keys) => { if (!keys.some((k) => o[k] !== undefined)) return o; const c = { ...o }; for (const k of keys) delete c[k]; return c; };
  const clone = (v) => JSON.parse(JSON.stringify(v));

  /* 장부 → 줄(id → 값) */
  function flat(S) {
    const m = new Map();
    for (const c of ROWS) for (const r of S[c] || []) if (r && r.id && !r.partner) m.set(c + ':' + r.id, c === 'txs' ? drop(r, LOCAL.txs) : r);
    for (const h of S.settle?.history || []) if (h?.id) m.set('sh:' + h.id, h);
    for (const c of MAPS) { const b = {}; for (const [k, v] of Object.entries(S[c] || {})) if (v !== undefined) (b[bucket(k)] ||= {})[k] = v; for (const i in b) m.set(`m:${c}:${i}`, b[i]); }
    for (const c of SETS) if (Array.isArray(S[c]) && S[c].length) m.set('s:' + c, S[c]);
    for (const c of VALS) {
      let v = S[c]; if (v === undefined || v === null) continue;
      if (LOCAL[c]) v = drop(v, LOCAL[c]);
      m.set('v:' + c, v);
    }
    return m;
  }
  /* 줄 하나를 장부에 넣는다(값이 null이면 뺀다). 기록은 같은 객체를 그 자리에서 바꿔 열려 있는 화면이 놓치지 않게 */
  function put(S, id, v, ix) {
    const i = id.indexOf(':'), c = id.slice(0, i), key = id.slice(i + 1);
    if (ROWS.includes(c) || c === 'sh') {
      const L = c === 'sh' ? ((S.settle ||= {}).history ||= []) : (S[c] ||= []);
      const M = (ix[c] ||= new Map(L.map((r) => [r.id, r]))), old = M.get(key);
      if (v === null) { if (old) { L.splice(L.indexOf(old), 1); M.delete(key); } return; }
      const n = clone(v); if (!old) { L.push(n); M.set(key, n); return; }
      const keep = {}; for (const k of LOCAL[c] || []) if (old[k] !== undefined) keep[k] = old[k];
      for (const k of Object.keys(old)) delete old[k]; Object.assign(old, n, keep); return;
    }
    if (c === 'm') { const [n, b] = key.split(':'); if (!MAPS.includes(n)) return; const o = (S[n] ||= {}); for (const k of Object.keys(o)) if (bucket(k) === +b) delete o[k]; if (v) Object.assign(o, clone(v)); return; }
    if (c === 's') { if (SETS.includes(key)) S[key] = v ? clone(v) : []; return; }
    if (c === 'v' && VALS.includes(key)) {
      if (v === null) return; // 값은 지우지 않는다(연결 끊기·빈 값이 다른 기기로 번지지 않게)
      const n = clone(v);
      for (const k of LOCAL[key] || []) { delete n[k]; if (S[key]?.[k] !== undefined) n[k] = S[key][k]; }
      if (key === 'settle') n.history ||= [];
      S[key] = n;
    }
  }
  const unionIds = (a, b) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))];
  const shOf = (D, id) => { const s = D.sh[id]; if (!s) return null; const i = s.lastIndexOf('.'); return { h: s.slice(0, i), u: +s.slice(i + 1) }; };
  const setSh = (D, id, h, u) => { D.sh[id] = h + '.' + u; };
  const liveTx = (r) => r.id.startsWith('txs:') && !r.deleted && r.v && !r.v.deleted;
  const untouched = (t) => (t.recurId || t.loanId) && t.created === t.updated; // 고정 지출·대출로 저절로 적힌 그대로

  /* 처음 이을 때 이 기기에만 있는 기록(서버에 같은 결제가 있으면 겹침) */
  function onlyHere(S, rows, findDup) {
    const ids = new Set(rows.map((r) => r.id)), pool = rows.filter(liveTx).map((r) => r.v), fresh = [], dup = [];
    for (const t of S.txs || []) {
      if (t.partner || t.deleted || ids.has('txs:' + t.id)) continue;
      const i = pool.findIndex((p) => (t.recurId && p.recurId === t.recurId && p.date === t.date) || (findDup && findDup(t, [p])));
      if (i >= 0) { dup.push(t); pool.splice(i, 1); } else fresh.push(t);
    }
    return { fresh, dup };
  }
  /* 받은 줄을 장부에 합친다. 바뀐 줄 수를 돌려준다 */
  function merge(S, D, rows, o = {}) {
    const first = !D.joined, F = flat(S), ix = {}; let n = 0;
    const mine = (S.txs || []).filter((t) => !t.partner && !t.deleted).length, theirs = rows.filter(liveTx).length;
    const hereWins = first && mine > theirs; // 처음 이을 때 이름·예산 같은 값은 기록이 더 많은 쪽 것
    const last = new Map(); for (const r of rows) last.set(r.id, r);
    if (first && theirs) {
      for (const t of onlyHere(S, rows, o.findDup).dup) { put(S, 'txs:' + t.id, null, ix); F.delete('txs:' + t.id); }
      const used = new Set([...(S.txs || []), ...(S.loans || [])].flatMap((t) => [t.acc, t.to, t.from]).concat((S.recur || []).map((r) => r.tpl?.acc)));
      for (const id of o.defAccs || []) if (F.has('accs:' + id) && !last.has('accs:' + id) && !used.has(id)) { put(S, 'accs:' + id, null, ix); F.delete('accs:' + id); }
    }
    for (const r of last.values()) {
      if (r.id === OFF) continue;
      const sh = shOf(D, r.id), cur = F.has(r.id) ? F.get(r.id) : null, ch = cur === null ? GONE : hash(cur), rv = r.deleted ? null : r.v, rh = rv === null ? GONE : hash(rv);
      if (sh && (r.updated < sh.u || (r.updated === sh.u && rh === sh.h))) continue;
      const k = r.id.split(':')[0], dirty = ch !== (sh ? sh.h : GONE);
      setSh(D, r.id, rh, r.updated);
      if (ch === rh) continue;
      let take = true;
      if (dirty && cur === null) take = true; // 여기서 뺐는데 그 뒤 저쪽이 고쳤으면 되살림
      else if (dirty && (k === 'm' || k === 's')) { if (rv !== null) { const mg = k === 'm' ? { ...rv, ...cur } : [...new Set([...rv, ...cur])]; put(S, r.id, mg, ix); n++; } take = false; }
      else if (dirty) {
        if (cur.updated && k !== 'v') take = rv === null ? r.updated > cur.updated : untouched(cur) && !sh ? true : (rv.updated || 0) > cur.updated;
        else take = first && !hereWins;
        if (r.id === 'v:cats' && rv) { const mg = take ? unionIds(rv, cur) : unionIds(cur, rv); put(S, r.id, mg, ix); n++; take = false; }
      }
      if (take) { put(S, r.id, rv, ix); n++; }
    }
    D.joined = true;
    return n;
  }
  /* 서버와 달라진 줄 */
  function diff(S, D, now) {
    const F = flat(S), out = [];
    for (const [id, v] of F) { const sh = shOf(D, id), h = hash(v); if (!sh || sh.h !== h) out.push({ id, v, h, updated: Math.max(now, sh ? sh.u + 1 : 0), deleted: false }); }
    for (const id of Object.keys(D.sh)) if (!F.has(id) && !id.startsWith('v:')) { const sh = shOf(D, id); if (sh.h !== GONE) out.push({ id, v: null, h: GONE, updated: Math.max(now, sh.u + 1), deleted: true }); }
    return out;
  }

  /* 열쇠 → 자리 */
  async function place(key) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('budger-dev-v1:' + key))).slice(0, 16);
    d[6] = (d[6] & 0x0f) | 0x40; d[8] = (d[8] & 0x3f) | 0x80;
    const h = [...d].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  const fresh = () => ({ on: true, joined: false, cursor: 0, last: 0, sh: {} });

  /* 한 번 맞추기. e: { get, key, rpc, seal, open, dirty, overlap, choose, findDup, defAccs, turnOn, saved }
     get()이 도중에 다른 장부로 바뀌면(복원·지우기) 아무것도 넣지 않고 그만둔다 */
  async function run(e) {
    const S = e.get(), D = S.dev, hh = await place(e.key), same = () => e.get() === S && S.dev === D && D.on;
    let cur = e.overlap ? Math.max(0, D.cursor - 400) : D.cursor; const rows = []; // 두 기기가 같은 순간에 올리면 순번이 뒤늦게 보일 수 있어 열 때 한 번 조금 앞에서부터
    for (;;) {
      const got = (await e.rpc('ggb_pull', { p_hh: hh, p_since: cur })) || []; if (!got.length) break;
      for (const r of got) {
        cur = Math.max(cur, Number(r.seq) || 0); let v = null;
        if (!r.deleted && r.id !== OFF) { try { v = (await e.open(e.key, r.data)).v; } catch { continue; } if (v === undefined) continue; }
        rows.push({ id: r.id, updated: Number(r.updated), deleted: !!r.deleted, v });
      }
    }
    if (!same()) return { stale: true };
    const off = rows.filter((r) => r.id === OFF).pop();
    if (off && !off.deleted && !e.turnOn) return { off: true };
    const first = !D.joined, got = rows.filter((r) => r.id !== OFF);
    if (first && got.some(liveTx)) {
      const only = onlyHere(S, got, e.findDup).fresh.length;
      if (only && e.choose) { const a = await e.choose(only, got.filter(liveTx).length); if (!a) return { cancel: true }; if (!same()) return { stale: true };
        if (a === 'replace') { const ix = {}; for (const id of flat(S).keys()) if (/^(txs|accs|goals|events|loans|recur|wish|asks|sh|m|s):/.test(id)) put(S, id, null, ix); } }
    }
    const n = merge(S, D, got, e); D.cursor = Math.max(D.cursor, cur); D.last = Date.now(); if (e.saved) e.saved(n);
    let sent = 0; const big = [];
    if (e.turnOn && off && !off.deleted) await e.rpc('ggb_push', { p_hh: hh, p_author: AUTHOR, p_rows: [{ id: OFF, kind: 'off', updated: Math.max(Date.now(), off.updated + 1), deleted: true, data: '' }] });
    if (e.dirty || first || n) {
      const d = diff(S, D, Date.now());
      for (let i = 0; i < d.length; i += 100) {
        const part = d.slice(i, i + 100), out = [], ok = [];
        for (const r of part) { const data = r.deleted ? '' : await e.seal(e.key, { v: r.v }); if (data.length > MAX || r.id.length > 80) { big.push(r.id); continue; } out.push({ id: r.id, kind: 'dev', updated: r.updated, deleted: r.deleted, data }); ok.push(r); }
        if (!same()) return { stale: true };
        if (out.length) { await e.rpc('ggb_push', { p_hh: hh, p_author: AUTHOR, p_rows: out }); if (!same()) return { stale: true }; for (const r of ok) setSh(D, r.id, r.h, r.updated); sent += ok.length; if (e.saved) e.saved(0); }
      }
    }
    return { n, sent, first, had: got.length > 0, big: big.length };
  }
  /* 서버에 둔 내 줄을 전부 지우고 '멈춤' 표시를 남긴다(다른 기기가 보고 멈춤) */
  async function wipe(key, rpc) {
    const hh = await place(key);
    await rpc('ggb_wipe', { p_hh: hh, p_author: AUTHOR, p_anon: null });
    await rpc('ggb_push', { p_hh: hh, p_author: AUTHOR, p_rows: [{ id: OFF, kind: 'off', updated: Date.now(), deleted: false, data: '' }] });
  }
  const api = { flat, put, merge, diff, run, wipe, place, fresh, hash, onlyHere };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBDev = api;
})(typeof self !== 'undefined' ? self : this);
