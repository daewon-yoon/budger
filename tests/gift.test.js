const G = require('../gift.js');
const assert = require('assert');
const kid = (n) => ({ rel: 'child', name: '자녀' + n, adult: true });
const sp = (n) => ({ rel: 'childSpouse', name: '배우자' + n, adult: true });
const s1 = G.tax(4e8 - G.deduction('child', true));
assert.strictEqual(s1.tax, 60000000, 'single ' + s1.tax);
const people = [kid(1), kid(2), kid(3), kid(4), sp(1), sp(2), sp(3), sp(4)];
const r = G.splitCompare(4e8, people);
assert.strictEqual(r.single.tax, 60000000);
assert.strictEqual(r.splitTax, 16000000, 'split ' + r.splitTax + JSON.stringify(r.rows));
const g = G.tax(1e8 - G.deduction('grandchild', true), { grandchild: true });
assert.strictEqual(g.tax, 6500000, 'gc ' + g.tax);
const rem = G.remaining({ rel: 'child', adult: true, gifts: [{ date: '2020-03-01', amount: 3e7 }] }, '2026-12-12');
assert.deepStrictEqual([rem.left, rem.nextOpen], [2e7, '2030-03-01']);
assert.strictEqual(G.deadline('2026-12-12'), '2027-03-31');
assert.ok(G.loanSafe(2e8).ok && !G.loanSafe(3e8).ok);
console.log('gift ALL OK', r.rows.map(x=>x.amount).join(','));
const Tp = require('../tips.js');
const fam = [{ rel: 'child', name: '첫째', adult: true, gifts: [{ date: '2020-03-01', amount: 3e7 }] }, { rel: 'childSpouse', name: '사위', adult: true }];
const sel = Tp.select({ today: '2026-12-12', txs: [
  { t: 'out', amt: 5e5, date: '2026-12-01', merchant: '편의점', accName: '첫째 통장' },
  { t: 'xfer', amt: 3e7, date: '2026-12-10', merchant: '', memo: '증여' }], family: fam });
const ids = sel.map((t) => t.id);
for (const id of ['split-in-laws', 'ten-year-cycle', 'no-take-back', 'file-on-time']) assert.ok(ids.includes(id), id + ' ' + ids);
assert.ok(/2030\.03\.01/.test(sel.find((t) => t.id === 'ten-year-cycle').mine));
assert.ok(/2027\.03\.31/.test(sel.find((t) => t.id === 'file-on-time').mine));
assert.ok(!Tp.select({ today: '2026-12-12', txs: [], family: [] }).some((t) => t.id === 'split-in-laws'));
console.log('tips family OK');
