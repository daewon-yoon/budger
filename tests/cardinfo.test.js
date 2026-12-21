/* 카드 혜택 자동 채우기: 서버 정리(cleanCard)와 카드 이름 → 찾을 이름(cards.query/findByName) */
const assert = require('assert');
const clean = require('../api/badger.js')._cleanCard;
const CC = require('../cards.js');
// 모델 답을 엄격하게 다듬는다
const c = clean({ found: true, issuer: '삼성카드', name: 'taptap O', asOf: '2026-12-01', tiers: [{ prev: 700000, cap: 30000 }, { prev: '300000', cap: 20000 }],
  excludes: ['giftcard', 'evil'], b: [
    { cats: ['cafe'], merch: '스타벅스|커피(빈)', rate: 50, label: '스타벅스 50%' },
    { cats: ['food'], fixed: 3000, minAmt: 10000, label: '식당 3천 원' },
    { cats: ['nope'], rate: 0.1 }, { cats: ['*'], rate: 0 }],
  events: [{ title: '신규 발급 캐시백', benefit: '10만 원' }, { title: '연말 배달 할인', benefit: '5천 원', until: '2026-12-31', apply: true, url: 'javascript:alert(1)' }] });
assert.strictEqual(c.found, true);
assert.deepStrictEqual(c.tiers.map((t) => t.prev), [300000, 700000]);
assert.deepStrictEqual(c.excludes, ['giftcard']);
assert.strictEqual(c.b.length, 2);
assert.strictEqual(c.b[0].rate, 0.5);
assert.ok(new RegExp(c.b[0].merch).test('커피(빈) 강남점'), '가게 이름의 괄호는 글자 그대로');
assert.deepStrictEqual([c.b[1].rate, c.b[1].perTxCap, c.b[1].minAmt], [1, 3000, 10000]);
assert.strictEqual(c.events.length, 1, '신규 발급 행사는 뺌');
assert.strictEqual(c.events[0].url, '', 'https 아닌 주소는 버림');
assert.deepStrictEqual(clean({ found: false }), { found: false });
assert.strictEqual(clean({ found: true, b: [] }).found, false);
// 정리된 표는 혜택 계산기에 그대로 들어간다
const card = CC.prep({ id: 'auto_x', issuer: c.issuer, name: c.name, tiers: c.tiers, excludes: c.excludes, b: c.b });
const d = CC.discount(card, { amt: 20000, cat: 'food', merchant: '김밥집', date: '2026-12-10', time: '12:00' }, { prevSpent: 400000 });
assert.strictEqual(d.disc, 3000, '정액 할인 3천 원');
// 카드 이름 → 찾을 이름
assert.deepStrictEqual(CC.query('신한 Mr.Life'), { issuer: '신한카드', name: 'Mr.Life' });
assert.deepStrictEqual(CC.query('KB국민 굿데이'), { issuer: 'KB국민카드', name: '굿데이' });
assert.strictEqual(CC.query('하나카드'), null, '카드사만 있으면 사진 필요');
assert.strictEqual(CC.query('내 신용카드'), null);
assert.strictEqual(CC.findByName('신한 Mr.Life'), 'shinhan-mrlife');
assert.strictEqual(CC.findByName('우리 카드의정석'), null, '비슷하기만 한 상품은 안 고름');
console.log('cardinfo ok');
// 실제 측정에서 나온 실수: 해외 혜택이 국내 결제에도 붙음, 업종 말을 가게 이름으로 씀
const o2 = clean({ found: true, b: [{ cats: ['*'], rate: 0.02, merch: '해외 온|오프라인 가맹점', label: '해외 결제 2%' },
  { cats: ['shop', 'trans', 'food'], rate: 0.1, merch: '옥션|쿠팡|택시|식당|카페', label: 'Night 10%' }, { cats: ['trans'], rate: 0.1, merch: '택시', label: '택시 10%' }] });
assert.strictEqual(o2.b[0].overseas, true); assert.ok(!o2.b[0].merch);
assert.strictEqual(o2.b[1].merch, '옥션|쿠팡', '업종 말은 가게 이름에서 뺌');
assert.ok(!o2.b[2].merch, '업종 말만이면 merch 지움');
const c2 = CC.prep({ id: 'x', issuer: '', name: '', tiers: [{ prev: 0, cap: 0 }], b: o2.b.slice(0, 1) });
assert.strictEqual(CC.discount(c2, { amt: 10000, cat: 'food', merchant: '김밥집', date: '2026-12-10' }, { prevSpent: 0 }).disc, 0, '국내 결제엔 해외 혜택 없음');
assert.strictEqual(CC.discount(c2, { amt: 10000, cat: 'food', merchant: 'NYC DELI', date: '2026-12-10', fx: { cur: 'USD', amt: 7 } }, { prevSpent: 0 }).disc, 200);
console.log('cardinfo 측정 실수 ok');
// 리터당 60원을 결제 한 번에 60원으로 적은 경우 → 휘발유 1,700원 기준 비율로
const o3 = clean({ found: true, b: [{ cats: ['trans'], rate: 1, perTxCap: 60, label: '주유 리터당 60원' }, { cats: ['trans'], fixed: 60, label: '주말 주유 리터당 60원' }] });
assert.deepStrictEqual(o3.b.map((r) => [r.rate, r.perTxCap]), [[0.035, undefined], [0.035, undefined]]);
console.log('cardinfo 리터당 ok');
// 미리 만든 카드 DB(api/_carddb.json): 이름 찾기와 할인 계산이 모든 카드에서 돈다
const { dbFind } = require('../api/badger.js')._card;
const DB = require('../api/_carddb.json');
assert.ok(DB.m && DB.cards.length > 0);
assert.strictEqual(dbFind('삼성카드', 'taptap O').name, '삼성카드 taptap O');
assert.strictEqual(dbFind('토스뱅크', '체크카드').name, '토스뱅크 체크카드');
assert.ok(!/할인형/.test(dbFind('현대카드', 'ZERO Edition3(포인트형)')?.name || '')); // 할인형과 헷갈리지 않기
assert.strictEqual(dbFind('하나카드', '원더카드'), null); // FREE·LIVING 중 모르면 검색으로
for (const card of DB.cards) {
  const prep = CC.prep ? CC.prep({ ...card, id: 'db' }) : { ...card, id: 'db' };
  for (const tx of [{ amt: 10000, cat: 'cafe', mer: '스타벅스' }, { amt: 30000, cat: 'groc', mer: '이마트' }, { amt: 50000, cat: 'shop', mer: '쿠팡', online: true }, { amt: 20000, cat: 'food', mer: 'X', fx: { cur: 'USD' } }]) {
    const r = CC.discount(prep, tx, { prevSpent: 600000 });
    assert.ok(r && Number.isFinite(r.disc) && r.disc >= 0 && r.disc <= tx.amt, card.name);
  }
}
console.log(`cardinfo DB ${DB.m} ${DB.cards.length}장 ok`);
