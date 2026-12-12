const L = require('../notilearn.js'), assert = require('assert');
// 1) 기기 안 파서가 못 읽던 형식 → 사람이 고침 → 틀
const raw1 = '[카카오 T]\n결제 완료\n택시 이용 요금 12,300원이 결제되었어요';
const t1 = L.templateOf(raw1, { amt: 12300, merchant: '', t: 'spend' });
console.log(t1.tpl); assert.ok(L.clean(t1.tpl), 'clean1');
assert.ok(!/12|300/.test(t1.tpl));
const m1 = L.match('[카카오 T]\n결제 완료\n택시 이용 요금 8,700원이 결제되었어요', [t1]);
assert.strictEqual(m1.amt, 8700);
// 2) 가게 자리
const raw2 = '[토스]\n입금 50,000원\n김민수 → 내 토스뱅크 통장';
const t2 = L.templateOf(raw2, { amt: 50000, merchant: '김민수', t: 'in' });
console.log(t2.tpl); assert.ok(L.clean(t2.tpl)); assert.ok(!/김민수|50/.test(t2.tpl));
const m2 = L.match('[토스]\n입금 1,200원\n이영희 → 내 토스뱅크 통장', [t2]);
assert.deepStrictEqual([m2.amt, m2.merchant, m2.t], [1200, '이영희', 'in']);
// 3) 사전에 없는 말·가린 이름·번호는 남지 않음
const raw3 = '[신한SOL페이]\n신한카드(1*2*)승인\n홍*동 4,500원(일시불)12/12 08:30 스타벅스역삼 누적1,234,500원 우리집근처';
const t3 = L.templateOf(raw3, { amt: 4500, merchant: '스타벅스역삼', t: 'spend' });
console.log(t3.tpl); assert.ok(L.clean(t3.tpl)); assert.ok(!/홍|동|스타벅스|우리집|1234/.test(t3.tpl.replace(/⟨.⟩/g, '')));
const m3 = L.match('[신한SOL페이]\n신한카드(3*4*)승인\n김*수 12,000원(일시불)12/13 19:30 교촌치킨 누적1,246,500원 동네', [t3]);
assert.deepStrictEqual([m3.amt, m3.merchant], [12000, '교촌치킨']);
// 4) 가게 이름이 글에 통째로 없으면 안 배움, 금액 없으면 안 배움
assert.strictEqual(L.templateOf('[x]\n스타벅스역삼 4,500원 결제', { amt: 4500, merchant: '스타벅스' }), null);
assert.strictEqual(L.templateOf('[x]\n결제 완료', { amt: 4500, merchant: '' }), null);
// 5) 더러운 틀은 거부 (서버 검사)
assert.ok(!L.clean('[x]\n홍길동 ⟨A⟩ 결제'));
assert.ok(!L.clean('[x]\n결제 ⟨A⟩ 1234'));
assert.ok(!L.clean('[x]\n결제 완료'));
console.log('notilearn ALL OK');
