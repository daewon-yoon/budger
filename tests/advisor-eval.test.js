// node tests/advisor-eval.test.js — 기획팀 평가 세트 60개 (정답: specs/eval/oracle.py). 기준: 1등 일치 ≥95%, 평균 후회 ≤50원, p95 <50ms
const A = require('../advisor.js'), C = require('../cards.js'), E = require('./advisor-eval.json');
let ok = 0, reg = 0; const bad = [], ms = [];
for (const c of E.cases) {
  const inp = JSON.parse(JSON.stringify(c.input)); inp.cards = inp.cards.map((x) => ({ ...x, card: C.byId(x.cardId) }));
  const t0 = process.hrtime.bigint(); const r = A.advise(inp); ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
  const b = r.best, e = c.expect;
  const got = { coupon: b.coupon?.id || null, local: b.local?.accId || null, card: b.card?.accId || null, wallet: b.wallet || null };
  const same = got.coupon == e.coupon && got.local == e.local && got.card == e.card && got.wallet == e.wallet;
  if (same || Math.abs(b.score - e.score) <= 1) ok++; else bad.push(`${c.id} got ${JSON.stringify(got)} expect ${[e.coupon, e.local, e.card, e.wallet].join(',')}`);
  reg += Math.max(0, e.save - b.save);
}
ms.sort((a, b) => a - b); const p95 = ms[Math.floor(ms.length * 0.95)], rate = ok / E.cases.length, avg = reg / E.cases.length;
console.log(`match ${ok}/${E.cases.length} · avg regret ${avg.toFixed(1)}원 · p95 ${p95.toFixed(2)}ms`); bad.forEach((x) => console.log(x));
process.exit(rate >= 0.95 && avg <= 50 && p95 < 50 ? 0 : 1);
