/* 계좌·카드 연결 (CODEF, Vercel 함수).
   - 키는 Vercel 환경변수에만: CODEF_CLIENT_ID, CODEF_CLIENT_SECRET, CODEF_PUBLIC_KEY, CODEF_MODE(sandbox|demo|api).
   - 은행·카드 홈페이지 아이디·비밀번호는 연결 한 번에만 쓰고 저장하지 않는다(받자마자 RSA로 잠가 CODEF에만 보냄).
   - 돌려주는 연결 번호(connectedId)는 사용자 폰에만 저장된다. 서버(우리)는 아무것도 저장하지 않는다.
   - 계좌번호는 거래 조회 때만 CODEF↔함수 사이에서 쓰고 앱으로 보내지 않는다. */
const crypto = require('crypto');
const BASE = { sandbox: 'https://sandbox.codef.io', demo: 'https://development.codef.io', api: 'https://api.codef.io' }[process.env.CODEF_MODE || 'demo'] || 'https://development.codef.io';
const ORIGINS = (process.env.AI_ORIGINS || 'https://daewon-yoon.github.io,https://budger-eta.vercel.app,https://mybudger.vercel.app').split(',');
let tok = { v: '', exp: 0 };

async function token() {
  if (tok.v && Date.now() < tok.exp) return tok.v;
  const basic = Buffer.from(`${process.env.CODEF_CLIENT_ID}:${process.env.CODEF_CLIENT_SECRET}`).toString('base64');
  const r = await fetch('https://oauth.codef.io/oauth/token?grant_type=client_credentials&scope=read', { method: 'POST', headers: { authorization: `Basic ${basic}`, 'content-type': 'application/x-www-form-urlencoded' } });
  const j = await r.json();
  tok = { v: j.access_token, exp: Date.now() + 6 * 864e5 }; // 일주일 유효, 하루 여유
  return tok.v;
}
async function call(path, body) {
  const r = await fetch(BASE + path, { method: 'POST', headers: { authorization: `Bearer ${await token()}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const txt = await r.text();
  let j; try { j = JSON.parse(decodeURIComponent(txt.replace(/\+/g, ' '))); } catch { j = { result: { code: 'PARSE', message: '응답을 읽지 못했어요' } }; }
  return j;
}
function rsa(pw) {
  const k = String(process.env.CODEF_PUBLIC_KEY || '').replace(/\s+/g, '');
  const pem = `-----BEGIN PUBLIC KEY-----\n${k.match(/.{1,64}/g).join('\n')}\n-----END PUBLIC KEY-----`;
  return crypto.publicEncrypt({ key: pem, padding: crypto.constants.RSA_PKCS1_PADDING }, Buffer.from(pw)).toString('base64');
}
const ok = (j) => j?.result?.code === 'CF-00000';
const err = (j) => ({ error: j?.result?.code || 'ERR', message: j?.result?.message || '연결하지 못했어요' });
const d8 = (s) => String(s || '').replace(/\D/g, '').slice(0, 8);
const ymd = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
const hm = (s) => (s && s.length >= 4 ? `${s.slice(0, 2)}:${s.slice(2, 4)}` : '');
const arr = (x) => (Array.isArray(x) ? x : x ? [x] : []);

async function fetchCard(org, cid, start, end) {
  const j = await call('/v1/kr/card/p/account/approval-list', { organization: org, connectedId: cid, startDate: start, endDate: end, orderBy: '0', inquiryType: '1', memberStoreInfoType: '1' });
  if (!ok(j)) return { ...err(j), records: [] };
  return {
    records: arr(j.data).map((x) => {
      const cancel = x.resCancelYN && x.resCancelYN !== '0';
      return { date: ymd(x.resUsedDate), time: hm(x.resUsedTime), t: cancel ? 'refund' : 'spend', amt: Math.abs(+String(x.resUsedAmount || '0').replace(/\D/g, '')), merchant: String(x.resMemberStoreName || '').slice(0, 40), appr: String(x.resApprovalNo || '').replace(/\D/g, '').slice(0, 12), memo: x.resInstallmentMonth && +x.resInstallmentMonth > 1 ? `${+x.resInstallmentMonth}개월 할부` : '' };
    }).filter((x) => x.amt),
  };
}
async function fetchBank(org, cid, start, end) {
  const L = await call('/v1/kr/bank/p/account/account-list', { organization: org, connectedId: cid });
  if (!ok(L)) return { ...err(L), records: [] };
  const accts = arr(L.data?.resDepositTrust).map((a) => a.resAccount).filter(Boolean).slice(0, 5);
  const records = [];
  for (const account of accts) {
    const j = await call('/v1/kr/bank/p/account/transaction-list', { organization: org, connectedId: cid, account, startDate: start, endDate: end, orderBy: '0', inquiryType: '1' });
    if (!ok(j)) continue;
    for (const x of arr(j.data?.resTrHistoryList)) {
      const out = +String(x.resAccountOut || '0').replace(/\D/g, ''), inn = +String(x.resAccountIn || '0').replace(/\D/g, '');
      const desc = [x.resAccountDesc3, x.resAccountDesc2, x.resAccountDesc1].filter(Boolean).join(' ').trim();
      records.push({ date: ymd(x.resAccountTrDate), time: hm(x.resAccountTrTime), t: inn > 0 ? 'in' : /카드|결제대금/.test(desc) ? 'xfer' : /이체|송금/.test(desc) ? 'out' : 'spend', amt: inn > 0 ? inn : out, merchant: (x.resAccountDesc3 || x.resAccountDesc2 || desc).slice(0, 40), memo: '' });
    }
  }
  return { records: records.filter((x) => x.amt) };
}

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  const o = req.headers.origin; if (o && ORIGINS.includes(o)) { res.setHeader('access-control-allow-origin', o); res.setHeader('access-control-allow-headers', 'content-type'); res.setHeader('vary', 'origin'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.CODEF_CLIENT_ID || !process.env.CODEF_PUBLIC_KEY) return res.status(200).json({ error: 'off', message: '아직 연결 서비스가 준비되지 않았어요' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const kind = b?.kind === 'bank' ? 'bank' : 'card';
  const org = String(b?.org || '').replace(/\D/g, '').slice(0, 4);
  try {
    if (b.op === 'connect') {
      if (!org || !b.id || !b.pw) return res.status(400).json({ error: 'bad', message: '기관·아이디·비밀번호가 필요해요' });
      const acct = { countryCode: 'KR', businessType: kind === 'bank' ? 'BK' : 'CD', clientType: 'P', organization: org, loginType: '1', id: String(b.id).slice(0, 64), password: rsa(String(b.pw).slice(0, 64)) };
      const j = b.connectedId ? await call('/v1/account/add', { connectedId: String(b.connectedId).slice(0, 64), accountList: [acct] }) : await call('/v1/account/create', { accountList: [acct] });
      const cid = j?.data?.connectedId || (ok(j) ? b.connectedId : '');
      const fail = arr(j?.data?.errorList)[0];
      if (!cid || fail) return res.status(200).json({ error: fail?.code || j?.result?.code, message: fail?.message || j?.result?.message || '연결하지 못했어요' });
      return res.status(200).json({ connectedId: cid });
    }
    if (b.op === 'fetch') {
      const cid = String(b.connectedId || '').slice(0, 64); if (!cid || !org) return res.status(400).json({ error: 'bad' });
      const end = d8(b.end) || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
      const start = d8(b.start) || end;
      const r = kind === 'bank' ? await fetchBank(org, cid, start, end) : await fetchCard(org, cid, start, end);
      return res.status(200).json(r);
    }
    if (b.op === 'disconnect') {
      const j = await call('/v1/account/delete', { connectedId: String(b.connectedId || '').slice(0, 64), accountList: [{ countryCode: 'KR', businessType: kind === 'bank' ? 'BK' : 'CD', clientType: 'P', organization: org, loginType: '1' }] });
      return res.status(200).json(ok(j) ? { ok: true } : err(j));
    }
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    return res.status(200).json({ error: 'ERR', message: '연결 서비스에 닿지 않아요' });
  }
};
