/* 아이폰 단축어 받은함 (Vercel 함수). 단축어가 'URL 내용 가져오기'로 조용히 POST → 앱이 열리지 않는다.
   - 받은 문자는 그 사람 폰이 만든 공개키(RSA-OAEP)로 바로 잠가 둔다. 열쇠(개인키)는 그 폰 안에만 있다. 우리는 못 읽는다.
   - 앱이 열리면 가져가고, 가져가는 즉시 지운다. 안 가져가도 7일 뒤 지운다.
   - 금융 문자로 보이지 않는 글은 받지 않는다. 길이·개수 상한.
   - Supabase 키는 Vercel 환경변수(SUPABASE_URL, SUPABASE_ANON_KEY)에만. */
const { webcrypto } = require('crypto');
const subtle = webcrypto.subtle;
const ORIGINS = (process.env.AI_ORIGINS || 'https://daewon-yoon.github.io,https://budger-eta.vercel.app,https://mybudger.vercel.app').split(',');
const MONEY = (t) => /[0-9][0-9,]*\s*원|[0-9.]+\s*만\s*원|[₩￦]\s?[0-9]/.test(t) && /승인|결제|취소|입금|출금|이체|송금|충전|사용|일시불|할부|납부|환불|보냈|받았/.test(t);
const b64 = (buf) => Buffer.from(new Uint8Array(buf)).toString('base64');

async function rpc(fn, body) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('nodb');
  const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: key, ...(key.startsWith("eyJ") ? { authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('db ' + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function seal(pubJwk, text) {
  const pub = await subtle.importKey('jwk', pubJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['wrapKey']);
  const k = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text));
  const wk = await subtle.wrapKey('raw', k, pub, { name: 'RSA-OAEP' });
  return { wk: b64(wk), iv: b64(iv), ct: b64(ct) };
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return { text: req.body }; } }
  const chunks = []; for await (const c of req) chunks.push(c);
  const s = Buffer.concat(chunks).toString('utf8'); try { return JSON.parse(s); } catch { return { text: s }; }
}
const okCode = (c) => /^[A-Za-z0-9_-]{16,40}$/.test(String(c || ''));

module.exports = async (req, res) => {
  const o = req.headers.origin; if (o && ORIGINS.includes(o)) res.setHeader('access-control-allow-origin', o);
  res.setHeader('access-control-allow-headers', 'content-type'); res.setHeader('cache-control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const q = req.query || {}; const body = await readBody(req);
  try {
    if (q.op === 'key') { // 폰이 공개키 등록
      if (!okCode(body.code) || body.pub?.kty !== 'RSA' || !body.pub?.n) return res.status(400).json({ error: 'bad' });
      await rpc('ggb_drop_key_set', { p_code: body.code, p_pub: { kty: 'RSA', n: body.pub.n, e: body.pub.e, alg: 'RSA-OAEP-256', ext: true } });
      return res.json({ ok: true });
    }
    if (q.op === 'put') { // 폰이 이미 잠근 것(문제 보내기): 서버는 못 읽고 그대로 둔다
      const ok = (x, n) => typeof x === 'string' && x.length > 0 && x.length <= n && /^[A-Za-z0-9+/=]+$/.test(x);
      if (!okCode(body.code) || !ok(body.wk, 1000) || !ok(body.iv, 40) || !ok(body.ct, 6000)) return res.status(400).json({ error: 'bad' });
      if (!(await rpc('ggb_drop_key_get', { p_code: body.code }))) return res.status(404).json({ error: 'nokey' });
      await rpc('ggb_drop_put', { p_code: body.code, p_wk: body.wk, p_iv: body.iv, p_ct: body.ct });
      return res.json({ ok: true });
    }
    if (q.op === 'take') { // 앱이 가져가고 지움
      if (!okCode(body.code)) return res.status(400).json({ error: 'bad' });
      const rows = await rpc('ggb_drop_take', { p_code: body.code });
      return res.json({ drops: rows || [] });
    }
    // 단축어가 보냄: ?c=코드, 본문은 문자 그대로
    const code = q.c; const text = String(body.text ?? body.input ?? '').slice(0, 8000).trim(); // 캡처 목록(이미지에서 텍스트 추출)은 길다
    if (!okCode(code)) return res.status(400).send('코드가 맞지 않아요');
    if (!text || !MONEY(text)) return res.status(200).send('금융 문자가 아니라 받지 않았어요');
    const pub = await rpc('ggb_drop_key_get', { p_code: code });
    if (!pub) return res.status(404).send('먼저 Budger 앱에서 단축어 연결을 켜 주세요');
    const s = await seal(pub, text);
    await rpc('ggb_drop_put', { p_code: code, p_wk: s.wk, p_iv: s.iv, p_ct: s.ct });
    return res.status(200).send('Budger에 보냈어요');
  } catch (e) {
    return res.status(e.message === 'nodb' ? 503 : 500).send(e.message === 'nodb' ? '받은함 서버 준비 중이에요' : '잠시 뒤 다시 해 주세요');
  }
};
