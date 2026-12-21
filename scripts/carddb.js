#!/usr/bin/env node
/* 카드 혜택 DB 만들기·매달 갱신 (GEMINI_API_KEY 필요, 서버·PC·GitHub Actions에서만 돌림)

   node scripts/carddb.js list   --m 2026-12 [--issuer 신한카드]     카드사별 카드 목록 → data/carddb/list.json
   node scripts/carddb.js build  --m 2026-12 [--limit 50] [--from list|seed]  카드마다 검색→메모→JSON → data/carddb/2026-12.jsonl (이어 하기 됨)
   node scripts/carddb.js update --m 2027-01 --prev 2026-12           지난달 표를 주고 '바뀐 것만' 확인 → 바뀐 카드만 다시 표로
   node scripts/carddb.js events --m 2027-01                          카드사별 이번 달 이벤트(카드마다가 아니라 카드사마다 한 번)
   node scripts/carddb.js pack   --m 2027-01                          → api/_carddb.json (서버가 검색 없이 바로 답함)

   공통: --max-searches N (넘으면 멈춤, 기본 4500 = 무료 5,000회 안), --dry (부르지 않고 할 일만 셈), --conc 4
   비용(2026-12 기준 공개 가격): 토큰은 모델 가격표, 구글 검색은 달 5,000회 무료 뒤 1,000회당 $14 → 검색 횟수가 비용의 대부분.
   그래서: 목록·이벤트는 카드사 단위, 갱신은 '바뀐 것만', 혜택표 JSON은 검색 없는 싼 모델로. */
const fs = require('fs');
const path = require('path');
const { FIND_SYS, CARDINFO_SYS, cleanCard, jsonObj, CATS } = require('../api/badger.js')._card;

const A = Object.fromEntries(process.argv.slice(3).map((a, i, all) => a.startsWith('--') ? [a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true] : null).filter(Boolean));
const CMD = process.argv[2];
const M = A.m || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
const DIR = path.join(__dirname, '..', 'data', 'carddb');
const SEARCH_MODEL = A.model || process.env.CARD_MODEL || 'gemini-4-hydrogen'; // 검색·메모(이벤트를 잘 찾음)
const JSON_MODEL = A['json-model'] || process.env.CARD_JSON_MODEL || 'gemini-3.8-flash'; // 메모→표(검색 없음, 싼 모델로 충분)
const MAX_SEARCH = +(A['max-searches'] || 4500), CONC = +(A.conc || 4);
const ISSUERS = ['신한카드', '삼성카드', '현대카드', 'KB국민카드', '롯데카드', '하나카드', '우리카드', 'NH농협카드', 'BC카드', 'IBK기업은행', '카카오뱅크', '토스뱅크', '케이뱅크', 'iM뱅크', 'BNK부산은행', 'BNK경남은행', '광주은행', '전북은행', '제주은행', 'SC제일은행', '수협은행', '우체국'];
// 1M 토큰당 달러(바뀌면 env로). 검색은 1,000회당
const PRICE = { in: +(process.env.PRICE_IN || 1.5), out: +(process.env.PRICE_OUT || 7.5), search: +(process.env.PRICE_SEARCH || 14), krw: +(process.env.KRW || 1400) };
const use = { in: 0, out: 0, search: 0, calls: 0 };
const cost = () => ((use.in * PRICE.in + use.out * PRICE.out) / 1e6 + (Math.max(0, use.search - 5000 * (A['paid-search'] ? 0 : 1)) * PRICE.search) / 1000) * PRICE.krw;

fs.mkdirSync(DIR, { recursive: true });
const readJsonl = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : []);
const keyOf = (c) => `${c.issuer}|${c.name}`.replace(/\s/g, '');

async function call(system, prompt, { search = false, model = search ? SEARCH_MODEL : JSON_MODEL, max = 6000 } = {}) {
  if (A.dry) return null;
  if (search && use.search >= MAX_SEARCH) throw new Error(`검색 ${use.search}회: --max-searches ${MAX_SEARCH}에 닿아 멈춤`);
  const key = process.env.GEMINI_API_KEY; if (!key) throw new Error('GEMINI_API_KEY 없음');
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(90000), headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }],
          ...(search ? { tools: [{ google_search: {} }, { url_context: {} }] } : {}),
          generationConfig: { maxOutputTokens: max, temperature: 0, thinkingConfig: { thinkingLevel: 'low' } } }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429 || r.status >= 500) { await new Promise((ok) => setTimeout(ok, 5000 * (t + 1))); continue; }
      if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 200)}`);
      const c = j.candidates?.[0] || {}, u = j.usageMetadata || {};
      use.calls++; use.in += u.promptTokenCount || 0; use.out += (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
      use.search += (c.groundingMetadata?.webSearchQueries || []).length;
      const src = [...new Set((c.groundingMetadata?.groundingChunks || []).map((g) => String(g.web?.title || '').toLowerCase()).filter((t) => /\.[a-z]{2,}$/.test(t)))].slice(0, 6);
      return { text: (c.content?.parts || []).map((x) => x.text || '').join(''), src };
    } catch (e) { if (t === 2) throw e; }
  }
  return null;
}
async function pool(items, fn) {
  let i = 0; const out = [];
  await Promise.all(Array.from({ length: CONC }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k).catch((e) => ({ err: String(e.message || e) })); if (out[k]?.err?.includes('max-searches')) i = items.length; } }));
  return out;
}
const log = (s) => console.log(`${s}  [호출 ${use.calls}, 검색 ${use.search}, 약 ${Math.round(cost()).toLocaleString()}원]`);

// 1) 카드사별 목록: 지금 발급 중 + 발급 중단됐지만 아직 쓰는 사람이 많은 카드. 신용·체크 따로, 50장씩 이어서
const LIST_SYS = [
  '너는 한국 카드 상품 목록을 만드는 도구야. 기억으로 답하지 말고 구글 검색으로 카드사 공식 카드 목록 페이지와 카드고릴라·뱅크샐러드 목록을 확인해.',
  '개인 카드만(법인·기업 카드 제외). 같은 상품의 브랜드(VISA/Master)·디자인 차이는 하나로, 혜택이 다른 버전(예: 060·120)은 따로.',
  'JSON 배열 하나만 답해: [{"name":"정식 상품 이름","kind":"credit|check","status":"issuing|stopped","url":"공식 상품 페이지 주소 또는 빈칸"}]',
  '최대 50개. 이미 받은 이름은 빼고 다음 것부터. 더 없으면 [].',
].join('\n');
async function list() {
  const f = path.join(DIR, 'list.json');
  const have = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
  const seen = new Set(have.map(keyOf));
  for (const issuer of A.issuer ? [A.issuer] : ISSUERS) for (const kind of ['신용카드', '체크카드']) {
    for (let page = 0; page < 8; page++) {
      const mine = have.filter((c) => c.issuer === issuer && (kind === '체크카드') === (c.kind === 'check')).map((c) => c.name);
      const r = await call(LIST_SYS, `카드사: ${issuer}\n종류: 개인 ${kind}\n기준: ${M}\n이미 받은 이름: ${mine.join(', ') || '없음'}`, { search: true, max: 8000 });
      const arr = r && (String(r.text).match(/\[[\s\S]*\]/) || [])[0];
      let add = []; try { add = JSON.parse(arr || '[]'); } catch { add = []; }
      add = add.filter((c) => c && c.name).map((c) => ({ issuer, name: String(c.name).slice(0, 50), kind: c.kind === 'check' ? 'check' : 'credit', status: c.status === 'stopped' ? 'stopped' : 'issuing', url: /^https:\/\//.test(c.url || '') ? c.url : '' })).filter((c) => !seen.has(keyOf(c)));
      add.forEach((c) => { seen.add(keyOf(c)); have.push(c); });
      fs.writeFileSync(f, JSON.stringify(have, null, 1));
      log(`${issuer} ${kind} ${page + 1}쪽: +${add.length} (모두 ${have.length})`);
      if (add.length < 10) break;
    }
  }
}

// 2) 처음 만들기: 카드마다 검색→메모(SEARCH_MODEL) → 표(JSON_MODEL, 검색 없음). 이벤트는 events에서 카드사 단위로 따로
const NO_EVENTS = '\n이벤트는 찾지 마(따로 모음). 혜택·실적·한도·제외 항목만.';
async function one(c, memoHint = '') {
  const found = await call(FIND_SYS(M).replace(/ 4\) [^\n]*/, '') + NO_EVENTS, `카드: ${c.issuer} ${c.name}${c.url ? `\n공식 페이지: ${c.url}` : ''}\n기준 달: ${M}${memoHint}`, { search: true });
  if (!found?.text) return { ...c, found: false };
  const j = await call(CARDINFO_SYS(M), `카드: ${c.issuer} ${c.name}\n조사 메모:\n${found.text.slice(0, 12000)}`, { max: 6000 });
  const card = cleanCard(jsonObj(j?.text));
  return { ...card, issuer: c.issuer, name: card.name || c.name, alias: card.name && card.name !== c.name ? [c.name] : undefined, status: c.status, url: c.url || undefined, src: found.src, m: M, events: undefined };
}
async function build() {
  const out = path.join(DIR, `${M}.jsonl`);
  const done = new Set(readJsonl(out).map(keyOf));
  const from = A.from === 'seed' ? readJsonl(path.join(DIR, 'seed.jsonl')) : JSON.parse(fs.readFileSync(path.join(DIR, 'list.json'), 'utf8'));
  const todo = from.filter((c) => !done.has(keyOf(c))).slice(0, +(A.limit || 1e9));
  log(`${M} 만들 카드 ${todo.length}장 (이미 ${done.size}장)`);
  if (A.dry) return console.log(`예상: 검색 약 ${todo.length * 7}회, 호출 ${todo.length * 2}번`);
  await pool(todo, async (c, i) => { const r = await one(c); fs.appendFileSync(out, JSON.stringify(r) + '\n'); if (i % 10 === 0) log(`${i + 1}/${todo.length} ${c.issuer} ${c.name} ${r.found ? '✓' : '✗'}`); return r; });
  log('끝');
}

// 3) 매달 갱신: 지난달 표 요약을 주고 '바뀐 게 있는지'만 묻는다. 바뀐 카드만 다시 표로 → 검색·토큰이 처음의 1/3쯤
const DIFF_SYS = (m) => [
  '너는 한국 카드 혜택 변경을 확인하는 도구야. 기억으로 답하지 말고 구글 검색으로 카드사 공식 상품 페이지·공지(서비스 변경 안내)를 확인해.',
  `아래 지난달 혜택표와 비교해 ${m} 기준으로 바뀐 게 있는지 봐: 혜택 축소·종료·추가, 전월 실적·한도 변경, 발급 중단.`,
  '첫 줄에 CHANGED 또는 SAME 한 단어. CHANGED면 다음 줄부터 바뀐 뒤의 전체 혜택을 조사 메모(출처 주소 포함)로 적어. SAME이면 근거 한 줄만.',
].join('\n');
const brief = (c) => JSON.stringify({ name: c.name, tiers: c.tiers, b: (c.b || []).map((r) => r.label) }).slice(0, 2500);
async function update() {
  const prevM = A.prev; if (!prevM) throw new Error('--prev YYYY-MM 필요');
  const out = path.join(DIR, `${M}.jsonl`), done = new Set(readJsonl(out).map(keyOf));
  const prev = readJsonl(path.join(DIR, `${prevM}.jsonl`)).filter((c) => c.found && !done.has(keyOf(c)));
  log(`${prevM} → ${M} 확인할 카드 ${prev.length}장`);
  if (A.dry) return console.log(`예상: 검색 약 ${prev.length * 3}회 + 바뀐 카드 수×1 호출`);
  let changed = 0;
  await pool(prev, async (c) => {
    const d = await call(DIFF_SYS(M), `카드: ${c.issuer} ${c.name}${c.url ? `\n공식 페이지: ${c.url}` : ''}\n지난달(${prevM}) 표: ${brief(c)}`, { search: true, max: 5000 });
    let r;
    if (d && /^\s*SAME/.test(d.text)) r = { ...c, m: M, checked: M };
    else if (d && /^\s*CHANGED/.test(d.text)) {
      changed++;
      const j = await call(CARDINFO_SYS(M), `카드: ${c.issuer} ${c.name}\n조사 메모:\n${d.text.slice(0, 12000)}`, { max: 6000 });
      const card = cleanCard(jsonObj(j?.text));
      r = card.found ? { ...c, ...card, issuer: c.issuer, src: d.src, m: M, changed: M, events: undefined } : { ...c, m: M, checked: M, doubt: true };
    } else r = { ...c, m: M, doubt: true }; // 답이 이상하면 지난달 표를 두고 표시만
    fs.appendFileSync(out, JSON.stringify(r) + '\n');
  });
  log(`끝: 바뀐 카드 ${changed}장`);
}

// 4) 이벤트: 카드사마다 한 번. 이미 가진 사람이 받는 것만(신규 발급·대출 권유 제외)
const EV_SYS = (m) => [
  '너는 한국 카드사 이벤트를 모으는 도구야. 구글 검색으로 카드사 공식 이벤트 페이지를 확인한 것만 적어.',
  `${m}에 진행 중이고, 그 카드사 카드를 이미 가진 사람이 받을 수 있는 이벤트만. 신규 발급·신규 회원·카드 신청·대출·현금서비스·리볼빙·카드론 이벤트는 빼.`,
  'JSON 배열 하나만: [{"title":"이름","benefit":"받는 것 한 줄","until":"YYYY-MM-DD|null","apply":응모 필요 true|false,"merch":"대상 가맹점 |로 또는 빈칸","cards":"대상 카드 이름 |로, 전체면 빈칸","url":"https 주소"}] 최대 25개.',
].join('\n');
async function events() {
  const f = path.join(DIR, `${M}-events.json`), all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  for (const issuer of A.issuer ? [A.issuer] : ISSUERS.slice(0, 13)) {
    if (all[issuer]) continue;
    const r = await call(EV_SYS(M), `카드사: ${issuer}\n이번 달: ${M}`, { search: true, max: 8000 });
    let arr = []; try { arr = JSON.parse((String(r?.text).match(/\[[\s\S]*\]/) || ['[]'])[0]); } catch { arr = []; }
    all[issuer] = arr.slice(0, 25).flatMap((e) => cleanCard({ found: true, b: [{ cats: ['*'], rate: 0.01 }], events: [e] }).events
      .map((x) => ({ ...x, cards: String(e?.cards || '').slice(0, 200) })));
    fs.writeFileSync(f, JSON.stringify(all, null, 1));
    log(`${issuer} 이벤트 ${all[issuer].length}개`);
  }
}

// 5) 묶기: 서버가 읽는 api/_carddb.json (카드 이벤트는 카드사 이벤트 중 그 카드 대상 또는 전체 대상)
const OK_CATS = new Set([...CATS, 'laundry', '*']);
function check(c) {
  const bad = [];
  const n = (c.tiers || []).length || 1;
  (c.b || []).forEach((r, i) => {
    if (!r.cats?.length || r.cats.some((x) => !OK_CATS.has(x))) bad.push(`b${i} cats`);
    if (!(r.rate > 0 && r.rate <= 1)) bad.push(`b${i} rate`);
    if (r.capByTier && r.capByTier.length !== n) bad.push(`b${i} capByTier ${r.capByTier.length}≠${n}`);
    if (r.shareCapWith && !(c.b || []).some((x) => x.key === r.shareCapWith)) bad.push(`b${i} shareCapWith`);
  });
  return bad;
}
function pack() {
  const cards = readJsonl(path.join(DIR, `${M}.jsonl`)).filter((c) => c.found !== false && (c.b || []).length);
  const evf = path.join(DIR, `${M}-events.json`), ev = fs.existsSync(evf) ? JSON.parse(fs.readFileSync(evf, 'utf8')) : {};
  let bad = 0;
  const out = cards.map((c) => {
    const p = check(c); if (p.length) { bad++; console.log('고칠 것', c.issuer, c.name, p.join(', ')); }
    const mine = (ev[c.issuer] || []).filter((e) => !e.cards || e.cards.split('|').some((x) => x && (c.name.includes(x) || x.includes(c.name.replace(/카드$/, '')))));
    const { m, checked, changed, doubt, status, url, ...rest } = c;
    return { ...rest, events: [...(c.events || []), ...mine].slice(0, 8) };
  });
  fs.writeFileSync(path.join(__dirname, '..', 'api', '_carddb.json'), JSON.stringify({ m: M, n: out.length, cards: out }));
  console.log(`api/_carddb.json: ${M} 카드 ${out.length}장, 고칠 것 ${bad}장`);
}

const run = { list, build, update, events, pack }[CMD];
if (!run) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(1); }
Promise.resolve(run()).then(() => { if (CMD !== 'pack') log('합계'); }).catch((e) => { console.error(e.message || e); log('멈춤'); process.exit(2); });
