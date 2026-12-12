/* 종단간 암호화 공유. 서버(Supabase)는 암호문만 본다.
   가구(household) = { hh: uuid, key: base64url 32바이트 }
   초대 코드 = base64url(hh 16바이트 + key 32바이트) */
(function (root) {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (s) => {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  };
  const hexToBytes = (h) => Uint8Array.from(h.replace(/-/g, '').match(/../g).map((x) => parseInt(x, 16)));
  const bytesToUuid = (b) => {
    const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };

  function newHousehold() {
    const id = crypto.getRandomValues(new Uint8Array(16));
    id[6] = (id[6] & 0x0f) | 0x40; id[8] = (id[8] & 0x3f) | 0x80;
    const key = crypto.getRandomValues(new Uint8Array(32));
    return { hh: bytesToUuid(id), key: b64u(key) };
  }
  function inviteCode(h) {
    const all = new Uint8Array(48);
    all.set(hexToBytes(h.hh), 0);
    all.set(unb64u(h.key), 16);
    return b64u(all);
  }
  function parseInvite(code) {
    const c = String(code || '').trim().replace(/^.*[?&#]join=/, '').replace(/[^A-Za-z0-9_-]/g, '');
    const b = unb64u(c);
    if (b.length !== 48) throw new Error('초대 코드 형식이 맞지 않아요');
    return { hh: bytesToUuid(b.slice(0, 16)), key: b64u(b.slice(16)) };
  }

  const keyCache = new Map();
  async function cryptoKey(k) {
    if (!keyCache.has(k)) keyCache.set(k, crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, ['encrypt', 'decrypt']));
    return keyCache.get(k);
  }
  async function seal(k, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cryptoKey(k), enc.encode(JSON.stringify(obj)));
    return b64u(iv) + '.' + b64u(ct);
  }
  async function open(k, s) {
    const [iv, ct] = s.split('.');
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(iv) }, await cryptoKey(k), unb64u(ct));
    return JSON.parse(dec.decode(pt));
  }

  /* 오프라인 꾸러미: 서버 없이 카톡 등으로 주고받는 암호화 텍스트 */
  async function packBundle(h, author, items) {
    const body = await seal(h.key, { v: 1, author, items, at: Date.now() });
    return 'GGB1.' + h.hh.replace(/-/g, '') + '.' + body;
  }
  async function unpackBundle(h, text) {
    const m = String(text).trim().match(/GGB1\.([0-9a-f]{32})\.([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/);
    if (!m) throw new Error('꾸러미 코드를 찾지 못했어요');
    if (m[1] !== h.hh.replace(/-/g, '')) throw new Error('다른 가계부의 꾸러미예요. 같은 초대 코드로 연결했는지 확인해 주세요');
    return open(h.key, m[2]);
  }

  /* Supabase RPC (security definer 함수만 노출) */
  function cfg() { return root.GGB_CONFIG || {}; }
  function online() { const c = cfg(); return !!(c.supabaseUrl && c.supabaseAnonKey); }
  async function rpc(fn, args) {
    const c = cfg();
    const r = await fetch(`${c.supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: c.supabaseAnonKey, ...(c.supabaseAnonKey.startsWith("eyJ") ? { Authorization: `Bearer ${c.supabaseAnonKey}` } : {}) },
      body: JSON.stringify(args),
    });
    if (!r.ok) throw new Error(`서버 응답 ${r.status}`);
    const txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  }
  // items: [{id, kind, updated, deleted, payload}]
  async function push(h, author, items) {
    if (!items.length) return 0;
    const rows = [];
    for (const it of items) {
      rows.push({ id: it.id, kind: it.kind, updated: it.updated, deleted: !!it.deleted, data: it.deleted ? '' : await seal(h.key, it.payload) });
    }
    for (let i = 0; i < rows.length; i += 200) {
      await rpc('ggb_push', { p_hh: h.hh, p_author: author, p_rows: rows.slice(i, i + 200) });
    }
    return rows.length;
  }
  async function pull(h, since) {
    const rows = (await rpc('ggb_pull', { p_hh: h.hh, p_since: since || 0 })) || [];
    const out = [];
    let max = since || 0;
    for (const r of rows) {
      max = Math.max(max, Number(r.seq) || 0);
      let payload = null;
      if (!r.deleted && r.data) {
        try { payload = await open(h.key, r.data); } catch (e) { continue; }
      }
      out.push({ id: r.id, kind: r.kind, author: r.author, updated: Number(r.updated), deleted: r.deleted, payload });
    }
    return { items: out, cursor: max };
  }

  root.GGBSync = { newHousehold, inviteCode, parseInvite, packBundle, unpackBundle, push, pull, online, seal, open, rpc };
})(typeof self !== 'undefined' ? self : this);
