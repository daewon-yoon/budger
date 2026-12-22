#!/usr/bin/env node
/* 카드고릴라 상세 페이지에서 읽은 줄(cardgorilla-partial.jsonl)을 카드 DB 모양으로 바꿔 data/carddb/<달>.jsonl에 합친다.
   - 손으로 검수한 카드(from 없음)는 그대로 두고, 같은 카드(카드사+이름 정규화가 같음)면 카드고릴라 줄은 버린다.
   - 이전에 합친 카드고릴라 줄(from:'cg')은 지우고 새로 넣는다(몇 번 돌려도 같은 결과).
   - 버림: 카드 없음·오류·법인·발급 중단, 비율 모르는 혜택(check), 혜택이 하나도 안 남은 카드.
   - 상세 페이지엔 통합 월 한도가 거의 없다 → tiers cap null(확인 필요). 한도는 매달 Gemini 갱신(보유·인기 카드)에서 채운다.
   쓰기: node scripts/cardgorilla.js --in /mnt/project-files/gagyebu/dev/carddb/cardgorilla-partial.jsonl --m 2026-12 */
const fs = require('fs'), path = require('path');
const { cleanCard, cardNorm, issuerNorm } = require('../api/badger.js')._card;
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const IN = arg('in'), M = arg('m', new Date().toISOString().slice(0, 7));
const OUT = path.join(__dirname, '..', 'data', 'carddb', `${M}.jsonl`);
const read = (f) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);

const ISSUER = { 'BC': 'BC카드', 'BC 바로카드': 'BC카드', 'KB국민카드': 'KB국민카드', '국민카드': 'KB국민카드', 'NH농협카드': 'NH농협카드', '농협카드': 'NH농협카드', 'BC카드': 'BC카드', '비씨카드': 'BC카드', 'IBK기업은행': 'IBK기업은행' };
// 읽기 도우미가 앱 목록 밖 이름(mart·travel 등)을 쓴 적이 있어 앱 업종으로 옮김(모르는 이름은 cleanCard가 버림)
function catMap(c, label) {
  const l = label || '';
  if (c === 'mart') return 'groc';
  if (c === 'med') return 'health';
  if (c === 'culture') return 'fun';
  if (c === 'travel') return /호텔|숙박|리조트|여행사|투어|면세/.test(l) ? 'fun' : 'trans';
  if (c === 'life') return /미용|헤어|뷰티|네일/.test(l) ? 'beauty' : /세탁/.test(l) ? 'laundry' : /배달/.test(l) ? 'deliv' : 'home';
  return c;
}
const key = (issuer, name) => issuerNorm(issuer) + '|' + cardNorm(name);

function convert(o) {
  if (!o || o.none || o.err || o.corp || o.stopped || !o.name || !o.issuer || o.check) return null;
  const prev = Number.isFinite(+o.prev) && +o.prev > 0 ? Math.round(+o.prev) : 0;
  const b = (o.b || []).filter((r) => !r.check && +r.rate > 0).filter((r) => {
    const all = (r.cats || []).includes('*') && !r.merch && !r.overseas;
    if (+r.rate >= 1 && !(+r.perTxCap > 0)) return false; // 정액인데 회당 금액을 모름 → 100% 할인처럼 보이면 안 됨
    if (all && +r.rate >= 1) return false; // 어디서나 정액(리필·바우처 등) → 결제 추천을 흐림
    if (all && +r.rate > 0.02) return false; // '최대 5%' 같은 조건부 비율을 모든 곳에 주면 과장
    return true;
  }).map((r) => {
    const x = { ...r };
    delete x.check;
    if (Array.isArray(r.cats)) x.cats = [...new Set(r.cats.map((c) => catMap(c, r.label)))];
    // 해외만 받는 혜택인지는 글로 다시 판단(읽을 때 '국내외'·'스타벅스'에도 overseas가 붙은 적 있음)
    if (/국내\s*[외·\/,]\s*(해외)?|국내외/.test(r.label || '') || !/해외|직구|일본|외화/.test(r.label || '')) delete x.overseas;
    if (+r.cap > 0) x.capByTier = [Math.round(+r.cap)];
    if (prev && !(+r.minPrev > 0)) x.minPrev = prev;
    return x;
  });
  const c = cleanCard({ issuer: ISSUER[o.issuer] || o.issuer, name: o.name, kind: o.kind, asOf: M, tiers: [{ prev, cap: null }], b });
  if (!c.found) return null;
  c.b.forEach((r) => { if (/국내\s*[외·\/,]|국내외/.test(r.label)) delete r.overseas; }); // cleanCard는 '해외'만 보고 붙임
  const { found, events, ...rest } = c;
  return { found: true, m: M, ...rest, events: [], src: ['card-gorilla.com'], url: `https://www.card-gorilla.com/card/detail/${o.id}`, from: 'cg', cg: o.id };
}

const db = fs.existsSync(OUT) ? read(OUT) : [];
const hand = db.filter((c) => c.from !== 'cg');
const seen = new Set(hand.flatMap((c) => [c.name, ...(c.alias || [])].map((n) => key(c.issuer, n))));
let skip = { dup: 0, drop: 0 }; const add = [];
for (const o of read(IN)) {
  const c = convert(o); if (!c) { skip.drop++; continue; }
  const k = key(c.issuer, c.name); if (seen.has(k)) { skip.dup++; continue; }
  seen.add(k); add.push(c);
}
fs.writeFileSync(OUT, [...hand, ...add].map((c) => JSON.stringify(c)).join('\n') + '\n');
console.log(`${path.relative(process.cwd(), OUT)}: 검수 ${hand.length}장 + 카드고릴라 ${add.length}장 (같은 카드 ${skip.dup}, 버림 ${skip.drop})`);
