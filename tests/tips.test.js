/* 절세팁 고르기: 데이터가 있을 때만 나오고, 없으면 숨김 (합성 데이터) */
const assert = require('assert');
const T = require('../tips.js');
const ids = (ctx) => T.select({ today: '2026-12-20', couple: false, me: {}, partner: {}, txs: [], family: [], assets: [], ...ctx }).map((t) => t.id);
const tx = (o) => ({ t: 'spend', amt: 10000, date: '2026-12-01', merchant: '', cat: 'etc', ...o });

// 아무 데이터 없음 → 새 팁 거의 없음(12월 고향사랑기부만)
assert.deepStrictEqual(ids({}), ['hometown-donation']);
assert(!ids({ txs: [tx({ merchant: '고향사랑기부' })] }).includes('hometown-donation'));
// 자산
assert(ids({ couple: true, assets: [{ name: '우리 집', value: 10e8, cost: 3e8, kind: 'house' }] }).includes('spouse-house-6eok'));
assert(!ids({ couple: true, assets: [{ name: '우리 집', value: 10e8, kind: 'house' }] }).includes('spouse-house-6eok'));
assert(ids({ assets: [{ name: '미국 주식', value: 1e8, kind: 'stock', overseas: true }] }).includes('overseas-loss-harvest'));
assert(ids({ assets: [{ name: '우리 집', value: 5e8, kind: 'house' }] }).includes('one-house-80pct'));
// 장부
assert(ids({ txs: [tx({ merchant: '월드비전 후원', amt: 6e6, t: 'out' })] }).includes('donation-over-10m'));
assert(ids({ txs: [tx({ merchant: '안경나라' })] }).includes('glasses-postnatal'));
assert(ids({ txs: [tx({ cat: 'health' }), tx({ t: 'in', merchant: '실손 보험금', amt: 50000 })] }).includes('medical-subtract-insurance'));
assert(ids({ couple: true, txs: [tx({ t: 'out', merchant: '월세 302호' })], ptx: [tx({ t: 'out', merchant: '월세 원룸' })] }).includes('dual-rent-credit'));
// 가족
const kid = (by) => ({ rel: 'child', name: '첫째', adult: false, birthYear: by, gifts: [] });
assert(ids({ family: [kid(2021)], txs: [tx({ merchant: '태권도장' })] }).includes('kids-arts-academy'));
assert(ids({ family: [kid(2017)] }).includes('child-credit-age'));
assert(ids({ family: [kid(2022)], txs: [tx({ t: 'in', cat: 'salary', amt: 3e6, merchant: '회사' })] }).includes('childcare-allowance'));
assert(ids({ family: [{ rel: 'parent', name: '엄마' }, { rel: 'sibling', name: '형' }] }).includes('no-double-dependent'));
// 먼저 알리지 않음: 가족 정보를 바꾼 뒤에만, 먼저 알림 대상 아님
assert(!ids({}).includes('late-family-dependent'));
const L = T.select({ today: '2026-12-20', me: {}, partner: {}, txs: [], family: [], assets: [], famChangedAt: '2026-12-01' });
assert(L.some((t) => t.id === 'late-family-dependent'));
assert(!T.firstNotice(L.filter((t) => t.id === 'late-family-dependent'), '2026-12-01'));
// 연말정산 1층 새 팁은 1.15 앞뒤 창에서 먼저 알림
const g = T.select({ today: '2026-12-20', me: {}, partner: {}, txs: [tx({ merchant: '안경나라' })], family: [], assets: [] });
assert.strictEqual(T.firstNotice(g.filter((t) => t.id === 'glasses-postnatal'), '2026-12-20'), null);
const j = T.select({ today: '2027-01-15', me: {}, partner: {}, txs: [tx({ merchant: '안경나라' })], family: [], assets: [] });
assert(T.firstNotice(j.filter((t) => t.id === 'glasses-postnatal'), '2027-01-15'));
// 중소기업 감면: 월급 있으면 묻기 카드(먼저 알림 아님), 중소기업+34세 이하면 내 팁, 아니면·잘 몰라요면 숨김
const pay = [tx({ t: 'in', cat: 'salary', amt: 3e6, merchant: '회사' })];
const sAsk = T.select({ today: '2027-01-15', me: {}, partner: {}, txs: [{ ...pay[0], date: '2026-12-10' }], family: [], assets: [] }).find((t) => t.id === 'sme-worker-exemption');
assert(sAsk && sAsk.ask && !T.firstNotice([sAsk], '2027-01-15'));
assert(!ids({ txs: pay, sme: { co: 'unk' } }).includes('sme-worker-exemption'));
assert(!ids({ txs: pay, sme: { co: 'no' } }).includes('sme-worker-exemption'));
const sOk = T.select({ today: '2027-01-15', me: {}, partner: {}, txs: [], family: [], assets: [], sme: { co: 'sme', young: true } });
assert(T.firstNotice(sOk.filter((t) => t.id === 'sme-worker-exemption'), '2027-01-15'));
console.log('tips ok', T.TIPS.length);
