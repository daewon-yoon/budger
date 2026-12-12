// node tests/advisor.test.js — 결제 추천 B 엔진 (specs/08 9절 수용 기준 + v2)
const A = require('../advisor.js'), C = require('../cards.js');
let ok = 0, bad = 0; const T = (n, c) => { if (c) ok++; else { bad++; console.log('FAIL', n); } };
const gd = C.byId('kb-goodday'), js = C.byId('woori-jungseok2-super'), ml = C.byId('shinhan-mrlife'), hid = C.byId('bc-kbank-hidden');
const card = (c, o = {}) => ({ accId: 'a_' + c.id, name: c.name, card: c, spent: 0, prevSpent: 700000, met: true, earned: 0, uses: 0, vel: { mean: 20000, sd: 15000 }, nextB: 20000, ...o });
const base = { today: '2026-12-12', daysLeft: 19 };

// 1. 굿데이 57만/60만 + 편의점 3.5만 → 굿데이, "실적 채워져요"
let r = A.advise({ ...base, amt: 35000, place: 'conv', cards: [card(gd, { spent: 570000 }), card(js)] });
T('goodday pick', r.best.card.id === 'kb-goodday'); T('goodday 할인받으면 실적 제외 (검수 카탈로그)', r.best.why.some((w) => w.includes('실적에서 빠져요')) && r.best.card.counted === 0); T('goodday 3500', r.best.save === 3500);
T('alt is other', r.alt && r.alt.card.id === 'woori-jungseok2-super');
// 2. 실적 넘김 확률 가치: 할인 같아도 실적 임박 카드가 이김
const g2 = C.prep({ id: 'g2', name: 'g2', asOf: '2026-12-01', tiers: [{ prev: 300000, cap: 0 }], excludes: [], b: [{ cats: ['conv'], rate: 0.02, label: '2%' }] });
r = A.advise({ ...base, daysLeft: 2, amt: 30000, place: 'conv', cards: [card(js, { uses: 50 }), card(g2, { spent: 280000, vel: { mean: 1000, sd: 500 } })] });
T('perf value wins', r.best.card.id === 'g2' && r.best.perf > 0);
// 3. 할인받은 결제 실적 제외 카드 → counted 0
const g3 = C.prep({ ...JSON.parse(JSON.stringify(gd)), id: 'g3', excludes: ['discounted'] });
r = A.advise({ ...base, amt: 35000, place: 'conv', cards: [card(g3, { spent: 570000 })] });
T('discounted out', r.best.card.counted === 0 && r.best.why.some((w) => w.includes('실적에서 빠져요')));
// month()도 제외를 따름
const txs = [{ acc: 'x', t: 'spend', date: '2026-11-03', amt: 700000, cat: 'shop', merchant: '쿠팡' }, { acc: 'x', t: 'spend', date: '2026-12-03', amt: 10000, cat: 'conv', merchant: 'GS25' }, { acc: 'x', t: 'spend', date: '2026-12-04', amt: 20000, cat: 'groc', merchant: '동네마트' }, { acc: 'x', t: 'spend', date: '2026-12-05', amt: 50000, cat: 'home', merchant: '아파트관리비' }];
const m = C.month({ ...g3, excludes: ['discounted', 'aptfee'] }, 'x', txs, '2026-12'); T('month excludes', m.spent === 20000 && m.out === 60000);
// 4. 180일 지난 카드는 빠지고 이유 한 줄
const old = { ...gd, id: 'old', asOf: '2026-05-01' };
r = A.advise({ ...base, amt: 10000, place: 'conv', cards: [card(old), card(js)] });
T('stale out', r.best.card.id === 'woori-jungseok2-super' && r.excluded.length === 1 && /6달/.test(r.notes[0]));
const mid = { ...gd, id: 'mid', asOf: '2026-08-01' };
r = A.advise({ ...base, amt: 10000, place: 'conv', cards: [card(mid)] }); T('old tag', r.best.tags.includes('오래된 정보') && r.sure <= 2);
// 5. 쿠폰 → 지역화폐 → 카드, 최대 2개
r = A.advise({ ...base, amt: 8500, place: 'conv', cards: [card(gd)], coupons: [{ id: 'k1', name: '통신사 멤버십', cat: 'conv', off: 1000, exp: '2026-12-31' }] });
T('coupon+card', r.best.steps[0].kind === 'coupon' && r.best.steps[1].kind === 'card' && r.best.save === 1000 + 750);
r = A.advise({ ...base, amt: 8500, place: 'conv', cards: [card(gd)], coupons: [{ id: 'k1', name: 'x', cat: 'conv', off: 1000, min: 10000 }] });
T('coupon min excluded', !r.best.coupon);
r = A.advise({ ...base, amt: 8500, place: 'conv', cards: [card(gd)], coupons: [{ id: 'k1', name: 'x', cat: 'conv', off: 1000, exp: '2026-12-01' }] });
T('coupon expired', !r.best.coupon);
r = A.advise({ ...base, amt: 20000, place: 'food', cards: [card(js)], locals: [{ accId: 'L', name: '경기지역화폐', bal: 50000, rate: 10 }] });
T('local wins vs 2%', r.best.local && r.best.save === 1818);
r = A.advise({ ...base, amt: 20000, place: 'food', cards: [card(js)], locals: [{ accId: 'L', name: '경기', bal: 5000, rate: 10 }] });
T('local partial + card', r.best.steps.length === 2 && r.best.steps[0].kind === 'local' && r.best.steps[1].pay === 15000);
r = A.advise({ ...base, amt: 20000, place: 'shop', cards: [card(js)], locals: [{ accId: 'L', name: '경기', bal: 50000, rate: 10 }] });
T('local not online', !r.best.local);
r = A.advise({ ...base, amt: 20000, place: 'conv', cards: [card(js)], locals: [{ accId: 'L', name: '경기', bal: 50000, rate: 10 }], coupons: [{ id: 'k', name: 'c', cat: 'conv', off: 1000 }] });
T('max 2 methods', r.best.steps.length <= 2);
// 6. 공제 차이는 문턱 넘은 뒤에만
const deb = card(js, { debit: true, accId: 'deb', name: '체크' });
r = A.advise({ ...base, amt: 100000, place: 'shop', cards: [card(js), deb], taxOver: false }); T('no ded before', r.best.why.every((w) => !w.includes('공제')));
r = A.advise({ ...base, amt: 100000, place: 'shop', cards: [card(js), deb], taxOver: true }); T('ded after', r.best.why.some((w) => w.includes('공제')));
// 7. 동점이면 자주 쓰는 카드
const j2 = { ...js, id: 'j2' };
r = A.advise({ ...base, amt: 10000, place: 'cafe', cards: [card(js, { uses: 2 }), card(j2, { accId: 'b', uses: 40 })] }); T('tie freq', r.best.card.accId === 'b' && r.both);
// 8. 한도: 남은 한도까지만
r = A.advise({ ...base, amt: 100000, place: 'shop', cards: [card(js, { earned: 99500 })] }); T('cap left', r.best.save === 500 && r.best.why.some((w) => w.includes('한도')));
// 9. 미확인 값 → 카드사 확인 + 확신 1
r = A.advise({ ...base, amt: 10000, place: 'conv', cards: [card(C.byId('hyundai-alphabet-s'))] }); T('unverified', r.best.tags.includes('카드사 확인') && r.sure === 2);
// 10. 지갑 + 카드 (히든카드는 간편결제 6%), 지갑은 0.5배
r = A.advise({ ...base, amt: 10000, place: 'shop', cards: [card(hid), card(js)], wallets: ['카카오페이'] }); T('wallet considered', r.n > 2);
// 11. 금액 없이 → 업종 기본 금액으로 가장 좋은 카드
r = A.advise({ ...base, place: 'cafe', cards: [card(gd), card(js)] }); T('no amt', r.guessedAmt && r.best.card.id === 'kb-goodday');
// 12. 실적 못 채운 카드는 할인 없음
r = A.advise({ ...base, amt: 10000, place: 'conv', cards: [card(gd, { met: false, vel: { mean: 0, sd: 0 } }), card(js)] }); T('met false', r.best.card.id === 'woori-jungseok2-super');
// 13. 결제 뒤 비교: 500원 이상만
let a = A.afterPay({ acc: 'a_woori-jungseok2-super', amt: 12000, cat: 'conv', merchant: 'GS25', date: '2026-12-12', time: '12:00', t: 'spend' }, [card(gd), card(js)], { today: '2026-12-12' });
T('after 960', a && a.more === 960);
a = A.afterPay({ acc: 'a_woori-jungseok2-super', amt: 5000, cat: 'conv', merchant: 'GS25', date: '2026-12-12', t: 'spend' }, [card(gd), card(js)], { today: '2026-12-12' });
T('after <500 silent', a === null);
// 14. 속도: 카드 10장 × 지갑 4 × 쿠폰 5 × 지역화폐 2
const ten = C.CATALOG.map((c) => card(c)); const t0 = Date.now(); let mx = 0;
for (let i = 0; i < 50; i++) { const s = Date.now(); A.advise({ ...base, amt: 23000 + i, place: 'food', cards: ten, wallets: ['카카오페이', '네이버페이', '삼성페이', '토스페이'], coupons: [1, 2, 3, 4, 5].map((k) => ({ id: 'c' + k, name: 'c', cat: 'food', off: k * 300 })), locals: [{ accId: 'L', name: 'L', bal: 9000, rate: 10 }, { accId: 'M', name: 'M', bal: 90000, rate: 7 }] }); mx = Math.max(mx, Date.now() - s); }
T('speed <50ms', mx < 50); console.log('worst ms', mx, 'plans', A.advise({ ...base, amt: 23000, place: 'food', cards: ten, wallets: ['카카오페이', '네이버페이', '삼성페이', '토스페이'], coupons: [1, 2, 3, 4, 5].map((k) => ({ id: 'c' + k, name: 'c', cat: 'food', off: k * 300 })), locals: [{ accId: 'L', name: 'L', bal: 9000, rate: 10 }] }).n);
// 15. 실적 확률
T('pReach', A.pReach(0, null, 0) === 1 && A.pReach(100000, { mean: 10000, sd: 5000 }, 20) > 0.9 && A.pReach(500000, { mean: 1000, sd: 500 }, 5) < 0.01);
console.log(`${ok} ok, ${bad} fail`); process.exit(bad ? 1 : 0);
