/* 구글 로그인 + 새 폰 이어 쓰기(암호화 백업)
   - 로그인: Supabase Auth(구글), PKCE. 라이브러리 없이 REST로.
   - 열쇠와 자물쇠를 나눠 둔다: 백업을 여는 열쇠(32바이트)는 내 구글 드라이브의 앱 전용 숨은 폴더(appDataFolder)에,
     잠긴 백업(암호문)은 Budger 서버(Supabase)에. 서버는 열쇠가 없어 못 열고, 구글은 암호문이 없어 못 본다.
   - 세션(토큰)은 기록(S)과 따로 localStorage 'ggb.auth'에 둔다(백업·내보내기에 섞이지 않게). */
(function (root) {
  const SKEY = 'ggb.auth', VKEY = 'ggb.authv';
  const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
  const KEY_FILE = 'budger-key.json';
  const enc = new TextEncoder();
  const cfg = () => root.GGB_CONFIG || {};
  const base = () => (cfg().supabaseUrl || '').replace(/\/$/, '');
  const ready = () => !!(cfg().supabaseUrl && cfg().supabaseAnonKey);

  /* ── base64url (큰 버퍼도 안전하게: 조각으로) ── */
  function b64u(buf) {
    const b = new Uint8Array(buf); let s = '';
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    const bin = atob(s), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  const rand = (n) => b64u(crypto.getRandomValues(new Uint8Array(n)));

  /* ── 세션 ── */
  function session() { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch { return null; } }
  function setSession(s) { if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); }
  function user() {
    const s = session(); if (!s?.user) return null;
    const m = s.user.user_metadata || {};
    return { id: s.user.id, email: s.user.email || m.email || '', name: m.full_name || m.name || '', given: m.given_name || (m.full_name || m.name || '').split(' ')[0] || '', avatar: m.avatar_url || m.picture || '' };
  }
  const signedIn = () => !!session()?.refresh_token;

  /* ── 로그인 시작: 구글 화면으로 보낸다. 돌아오는 곳은 ?auth=1&code=… ──
     안드로이드 앱(WebView)은 구글이 WebView 로그인을 막으므로 바깥 브라우저로 열고 budger://auth 로 돌아온다 */
  async function start(opts = {}) {
    if (!ready()) throw new Error('서버 설정을 아직 못 받았어요. 잠시 뒤 다시 눌러 주세요');
    const verifier = rand(48);
    const challenge = b64u(await crypto.subtle.digest('SHA-256', enc.encode(verifier)));
    const nat = root.BudgerNative;
    const inApp = !!(nat && typeof nat.authScheme === 'function' && nat.authScheme());
    const back = inApp ? 'budger://auth' : location.origin + location.pathname + '?auth=1';
    sessionStorage.setItem(VKEY, verifier); localStorage.setItem(VKEY, verifier); // 앱은 바깥 브라우저 다녀오는 동안 sessionStorage가 비어 있을 수 있어 둘 다
    localStorage.setItem(VKEY + '.why', opts.why || '');
    const q = new URLSearchParams({ provider: 'google', redirect_to: back, scopes: DRIVE_SCOPE, code_challenge: challenge, code_challenge_method: 's256' });
    // 이미 허락한 사람도 계정을 고를 수 있게, 드라이브 허락은 처음 한 번만 다시 묻게
    q.set('prompt', 'select_account');
    const url = base() + '/auth/v1/authorize?' + q.toString();
    if (inApp && typeof nat.openExternal === 'function') nat.openExternal(url); else location.href = url;
  }
  /* 돌아온 주소에서 code를 꺼내 세션으로 바꾼다. 결과: { user, providerToken, why } */
  async function finish(code) {
    const verifier = sessionStorage.getItem(VKEY) || localStorage.getItem(VKEY);
    const why = localStorage.getItem(VKEY + '.why') || '';
    sessionStorage.removeItem(VKEY); localStorage.removeItem(VKEY); localStorage.removeItem(VKEY + '.why');
    if (!verifier) throw new Error('로그인을 시작한 화면이 아니에요. 다시 눌러 주세요');
    const r = await fetch(base() + '/auth/v1/token?grant_type=pkce', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg().supabaseAnonKey },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error(j.error_description || j.msg || '로그인하지 못했어요');
    setSession({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: j.user });
    return { user: user(), providerToken: j.provider_token || '', why };
  }
  async function token() {
    const s = session(); if (!s?.refresh_token) throw new Error('로그인이 필요해요');
    if (s.expires_at - Date.now() > 60e3) return s.access_token;
    const r = await fetch(base() + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg().supabaseAnonKey },
      body: JSON.stringify({ refresh_token: s.refresh_token }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 400 || r.status === 401) { setSession(null); throw new Error('로그인이 풀렸어요. 다시 로그인해 주세요'); }
    if (!r.ok || !j.access_token) throw new Error('지금은 서버에 닿지 않아요');
    setSession({ ...s, access_token: j.access_token, refresh_token: j.refresh_token || s.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: j.user || s.user });
    return j.access_token;
  }
  async function signOut() {
    const s = session(); setSession(null);
    if (s?.access_token) fetch(base() + '/auth/v1/logout', { method: 'POST', headers: { apikey: cfg().supabaseAnonKey, Authorization: 'Bearer ' + s.access_token } }).catch(() => {});
  }
  async function rpc(fn, args) {
    const t = await token();
    const r = await fetch(base() + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg().supabaseAnonKey, Authorization: 'Bearer ' + t },
      body: JSON.stringify(args || {}),
    });
    if (!r.ok) throw new Error('서버 응답 ' + r.status);
    const txt = await r.text(); return txt ? JSON.parse(txt) : null;
  }

  /* ── 열쇠: 내 구글 드라이브 앱 전용 폴더 (로그인 직후 구글 토큰이 있을 때만) ── */
  async function driveKey(gTok) {
    if (!gTok) return null;
    const H = { Authorization: 'Bearer ' + gTok };
    const q = new URLSearchParams({ spaces: 'appDataFolder', q: `name='${KEY_FILE}'`, fields: 'files(id)' });
    const l = await fetch('https://www.googleapis.com/drive/v3/files?' + q, { headers: H });
    if (l.status === 403 || l.status === 401) return null; // 드라이브 허락을 안 함
    if (!l.ok) throw new Error('구글 드라이브에 닿지 않아요');
    const f = (await l.json()).files?.[0];
    if (f) {
      const g = await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`, { headers: H });
      if (!g.ok) throw new Error('구글 드라이브의 열쇠를 읽지 못했어요');
      const k = await g.json(); if (k?.key) return k.key;
    }
    const key = rand(32);
    const boundary = 'bz' + rand(9);
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: KEY_FILE, parents: ['appDataFolder'] })}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify({ v: 1, app: 'Budger', key, at: new Date().toISOString() })}\r\n--${boundary}--`;
    const c = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { ...H, 'Content-Type': 'multipart/related; boundary=' + boundary }, body });
    if (!c.ok) throw new Error('구글 드라이브에 열쇠를 두지 못했어요');
    return key;
  }

  /* ── 잠그기·열기: JSON → gzip → AES-GCM ── */
  async function gz(bytes, dir) {
    if (typeof CompressionStream === 'undefined') return null;
    const s = new Blob([bytes]).stream().pipeThrough(dir === 'in' ? new CompressionStream('gzip') : new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  const aes = (k, use) => crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, [use]);
  async function seal(key, obj) {
    const raw = enc.encode(JSON.stringify(obj));
    const z = await gz(raw, 'in');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key, 'encrypt'), z || raw);
    return (z ? 'BV1z.' : 'BV1.') + b64u(iv) + '.' + b64u(ct);
  }
  async function open(key, s) {
    const [tag, iv, ct] = String(s).split('.');
    const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(iv) }, await aes(key, 'decrypt'), unb64u(ct)));
    const raw = tag === 'BV1z' ? await gz(pt, 'out') : pt;
    return JSON.parse(new TextDecoder().decode(raw));
  }

  /* ── 백업 자리 (서버, 내 계정만) ── */
  async function vaultMeta() { const r = await rpc('ggb_vault_meta'); return (Array.isArray(r) ? r[0] : r) || null; }
  async function vaultPut(key, dev, obj, force) { return rpc('ggb_vault_put', { p_dev: dev, p_data: await seal(key, obj), p_force: !!force }); }
  async function vaultGet(key) {
    const r = await rpc('ggb_vault_get'); const row = Array.isArray(r) ? r[0] : r;
    if (!row?.data) return null;
    return { dev: row.dev, updated: row.updated, state: await open(key, row.data) };
  }
  const vaultDel = () => rpc('ggb_vault_del');

  root.GGBAuth = { ready, start, finish, token, signOut, signedIn, user, session, rpc, driveKey, seal, open, vaultMeta, vaultPut, vaultGet, vaultDel, DRIVE_SCOPE };
})(typeof self !== 'undefined' ? self : this);
