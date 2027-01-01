/* 구글 로그인: 폰·PC·웹이 같은 장부를 보게 해 줄 열쇠를 받아 온다
   - 로그인: Supabase Auth(구글), PKCE. 라이브러리 없이 REST로. 토큰은 기기에 남기지 않는다.
   - 열쇠(32바이트)는 내 구글 드라이브의 앱 전용 숨은 폴더(appDataFolder)에만, 잠긴 기록(암호문)은 Budger 서버에만.
     서버는 열쇠가 없어 못 열고, 구글은 암호문이 없어 못 본다. 맞추기는 devsync.js */
(function (root) {
  const VKEY = 'ggb.authv';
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

  /* ── 로그인 시작: 구글 화면으로 보낸다. 돌아오는 곳은 ?auth=1&code=… ──
     안드로이드 앱(WebView)은 구글이 WebView 로그인을 막으므로 바깥 브라우저로 열고 budger://auth 로 돌아온다 */
  async function start(opts = {}) {
    if (!ready()) throw new Error('서버 설정을 아직 못 받았어요. 잠시 뒤 다시 눌러 주세요');
    // 서버에서 구글 로그인을 아직 안 켰으면 영어 오류 화면으로 보내지 않는다
    const set = await fetch(base() + '/auth/v1/settings', { headers: { apikey: cfg().supabaseAnonKey } }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!set) throw new Error('지금은 서버에 닿지 않아요');
    if (!set.external?.google) throw new Error('구글 로그인을 준비하고 있어요. 조금만 기다려 주세요');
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
    const m = j.user?.user_metadata || {}, g = { email: j.user?.email || m.email || '', name: m.full_name || m.name || '', given: m.given_name || (m.full_name || m.name || '').split(' ')[0] || '' };
    if (why === 'del') return { user: g, providerToken: j.provider_token || '', why, token: j.access_token }; // 계정 지우기: 본인 확인용으로 잠깐만 쥐고 있다가 지우면 끝
    // 로그인은 열쇠를 받으러 다녀오는 것뿐. 그 뒤엔 토큰이 필요 없어서 남기지 않고 서버 쪽도 닫는다
    bye(j.access_token);
    return { user: g, providerToken: j.provider_token || '', why };
  }
  const bye = (tok) => { fetch(base() + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: cfg().supabaseAnonKey, Authorization: 'Bearer ' + tok } }).catch(() => {}); };
  /* ── 로그인 계정(이메일·이름) 지우기: 방금 로그인한 본인 것만. 서버 함수 ggb_account_delete ── */
  async function removeAccount(tok) {
    const r = await fetch(base() + '/rest/v1/rpc/ggb_account_delete', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg().supabaseAnonKey, Authorization: 'Bearer ' + tok }, body: '{}' });
    if (!r.ok) throw new Error('계정을 지우지 못했어요. 지운 것은 없어요');
  }
  /* 드라이브의 열쇠 파일 지우기. 다 지웠으면 true */
  async function dropKey(gTok) {
    if (!gTok) return false;
    try {
      const H = { Authorization: 'Bearer ' + gTok }, l = await fetch('https://www.googleapis.com/drive/v3/files?' + new URLSearchParams({ spaces: 'appDataFolder', q: `name='${KEY_FILE}'`, fields: 'files(id)' }), { headers: H });
      if (!l.ok) return false;
      for (const f of (await l.json()).files || []) { const d = await fetch('https://www.googleapis.com/drive/v3/files/' + f.id, { method: 'DELETE', headers: H }); if (!d.ok && d.status !== 404) return false; }
      return true;
    } catch { return false; }
  }
  /* ── 열쇠: 내 구글 드라이브 앱 전용 폴더 (로그인 직후 구글 토큰이 있을 때만) ── */
  async function driveKey(gTok) {
    if (!gTok) return null;
    const H = { Authorization: 'Bearer ' + gTok };
    const q = new URLSearchParams({ spaces: 'appDataFolder', q: `name='${KEY_FILE}'`, fields: 'files(id)', orderBy: 'createdTime' });
    const list = () => fetch('https://www.googleapis.com/drive/v3/files?' + q, { headers: H }), read = async (id) => { const g = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, { headers: H }); if (!g.ok) throw new Error('구글 드라이브의 열쇠를 읽지 못했어요'); const k = await g.json(); if (!k?.key) throw new Error('구글 드라이브의 열쇠를 읽지 못했어요'); return k.key; };
    const l = await list();
    if (l.status === 403 || l.status === 401) return null; // 드라이브 허락을 안 함
    if (!l.ok) throw new Error('구글 드라이브에 닿지 않아요');
    const f = (await l.json()).files?.[0];
    if (f) return read(f.id); // 있는 열쇠를 못 읽으면 새로 만들지 않는다(기기마다 열쇠가 갈라짐)
    const key = rand(32);
    const boundary = 'bz' + rand(9);
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: KEY_FILE, parents: ['appDataFolder'] })}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify({ v: 1, app: 'Budger', key, at: new Date().toISOString() })}\r\n--${boundary}--`;
    const c = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { ...H, 'Content-Type': 'multipart/related; boundary=' + boundary }, body });
    if (!c.ok) throw new Error('구글 드라이브에 열쇠를 두지 못했어요');
    const mine = (await c.json().catch(() => ({}))).id, l2 = await list(); if (!l2.ok) return key; // 두 기기가 동시에 처음 로그인했으면 먼저 만든 열쇠로 맞춘다
    const f2 = (await l2.json()).files?.[0]; return f2 && f2.id !== mine ? read(f2.id) : key;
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

  root.GGBAuth = { ready, start, finish, driveKey, removeAccount, dropKey, bye, seal, open, DRIVE_SCOPE };
})(typeof self !== 'undefined' ? self : this);
