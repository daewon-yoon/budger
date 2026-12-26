/* 페이머니·지역화폐(12-26): 카드가 아니라 충전해 둔 돈. 충전은 옮긴 돈, 결제만 쓴 돈. 알림 문구는 흔한 형식의 합성 */
const L = require('../ledger.js'), P = require('../parser.js'), C = require('../core.js');
let n = 0, fail = 0; const ok = (name, v, info) => { n++; if (!v) { fail++; console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info)); } };
const one = (s) => P.parseMessages(s, new Date('2026-12-26T14:00'), { push: true })[0] || {};
// 이름 가르기
for (const [s, k, nm] of [['네이버페이 머니', 'pay', '네이버페이 머니'], ['카카오페이머니', 'pay', '카카오페이머니'], ['토스페이머니', 'pay', '토스페이머니'], ['삼성월렛머니', 'pay', '삼성월렛머니'], ['경기지역화폐', 'local', '경기지역화폐'], ['온누리상품권', 'local', '온누리상품권'], ['수원페이', 'local', '수원페이'], ['광주상생카드', 'local', '광주상생카드']]) ok(s, (L.stored(s) || {}).kind === k && L.stored(s).name === nm, L.stored(s));
for (const s of ['네이버페이 머니카드', '네이버페이 머니 하나 체크카드', '네이버페이', '네이버페이 카드', '토스뱅크 체크카드', '하나머니', '티머니', '신한카드', '']) ok('카드·모름: ' + s, L.stored(s) === null, L.stored(s));
// 알림 읽기
let r = one('[네이버페이]\n결제완료\nGS25 샘플점 3,500원 네이버페이 머니'); ok('네이버 머니 결제', r.t === 'spend' && r.money && r.merchant === 'GS25 샘플점', r);
r = one('[카카오페이]\n카카오페이머니 4,500원 결제\n샘플커피 잔액 5,500원'); ok('카카오 머니 결제', r.t === 'spend' && r.amt === 4500 && r.money && r.merchant === '샘플커피', r);
r = one('[네이버페이]\n머니 자동충전 10,000원'); ok('자동충전 = 옮긴 돈', r.t === 'xfer' && r.money && r.merchant === '네이버페이 머니 충전', r);
r = one('[네이버페이]\n샘플영 12,000원 결제 (신한카드)'); ok('페이로 냈지만 카드에서', r.issuer === '신한' && !r.money && r.payVia === '네이버페이', r);
r = one('[카카오페이]\n샘플커피에서 4,500원을 결제했어요'); ok('머니인지 카드인지 모름', !r.money && r.payVia && r.merchant === '샘플커피', r);
r = one('[토스]\nSK샘플충전소 50,000원 결제'); ok('충전소는 충전 아님', r.t === 'spend' && !r.money, r);
r = one('[경기지역화폐]\n100,000원 충전 완료 (인센티브 7,000원)'); ok('지역화폐 충전 + 인센티브', r.t === 'charge' && r.amt === 100000 && r.bonus === 7000, r);
r = one('[경기지역화폐]\n충전 완료 107,000원 (인센티브 7,000원 포함)'); ok('인센티브 포함 총액', r.amt === 100000 && r.bonus === 7000, r);
r = one('[경기지역화폐]\n결제 완료 9,000원 샘플정육점 캐시백 900원 적립'); ok('캐시백은 가게 이름이 아님', r.t === 'spend' && r.amt === 9000 && r.merchant === '샘플정육점', r);
r = one('[수원페이]\n9,000원 결제 완료\n샘플정육점'); ok('시 이름 지역화폐', r.local && r.issuer === '수원페이', r);
// 통장 출금 ↔ 충전
ok('받는 곳이 페이 그 자체', L.topupTo('네이버페이')?.key === 'naver' && L.topupTo('내 통장() → 카카오페이')?.key === 'kakao' && L.topupTo('코나아이')?.kind === 'local');
ok('가게가 붙으면 결제', L.topupTo('네이버페이_샘플상점') === null && L.topupTo('카카오페이 샘플커피') === null && L.topupTo('샘플식당') === null);
const accs = [{ id: 'b', kind: 'bank', name: '국민' }, { id: 'n', kind: 'pay', name: '네이버페이 머니' }, { id: 'l', kind: 'local', name: '경기지역화폐' }];
const t = (id, o) => ({ id, t: 'out', acc: 'b', to: '', date: '2026-12-26', time: '13:40', merchant: '네이버페이', amt: 10000, ...o });
ok('만 원 단위 출금 = 충전', JSON.stringify(L.topups([t('1')], accs)) === JSON.stringify([{ id: '1', to: 'n', t: 'xfer' }]), L.topups([t('1')], accs));
ok('페이머니 계좌가 없으면 그대로', !L.topups([t('1')], [accs[0]]).length);
ok('짝 없는 3,500원 출금은 그대로', !L.topups([t('1', { amt: 3500 })], accs).length);
ok('같은 금액 결제가 있으면 충전', L.topups([t('1', { amt: 3500 }), t('2', { t: 'spend', acc: 'n', amt: 3500, merchant: '샘플', time: '13:41' })], accs)[0]?.to === 'n');
r = L.topups([t('1', { amt: 2500 }), t('2', { t: 'spend', acc: 'n', amt: 4500, merchant: '샘플', time: '13:41' })], accs); ok('부족한 만큼만 빠져도 충전', r[0]?.to === 'n' && !r[0].pay, r);
r = L.topups([t('1', { amt: 7000 }), t('2', { t: 'spend', acc: 'n', amt: 4500, time: '13:41' })], accs); ok('결제보다 크게, 만 원 단위가 아니게 충전돼도', r[0]?.to === 'n', r);
r = L.topups([t('1'), t('2', { t: 'spend', acc: 'c', payVia: '네이버페이', amt: 5100, time: '13:41' })], [accs[0]]); ok('계좌가 없어도 큰 충전 + 결제', r[0]?.pay === '2' && r[0].name === '네이버페이 머니', r);
{ const T = [t('1', { t: 'xfer', to: 'n' }), t('2', { t: 'spend', acc: 'n', amt: 5100 })], b = L.balancesOf(accs, T); ok('쓴 돈은 결제만, 나머지는 페이머니 잔액', T.reduce((a, x) => a + L.spendVal(x), 0) === 5100 && b.n === 4900, b); }
ok('한참 뒤 결제와는 안 맞춤', !L.topups([t('1', { amt: 2500 }), t('2', { t: 'spend', acc: 'n', amt: 4500, time: '15:41' })], accs).length);
r = L.topups([t('1', { amt: 2500 }), t('2', { t: 'spend', acc: 'c', payVia: '네이버페이', amt: 4500, time: '13:41' })], [accs[0]]); ok('머니인지 몰랐던 결제도 출금을 보고 앎', r[0]?.pay === '2' && r[0].name === '네이버페이 머니', r);
ok('카드로 낸 게 확인된 결제와는 안 맞춤', !L.topups([t('1', { amt: 2500 }), t('2', { t: 'spend', acc: 'c', payVia: '네이버페이', payCard: true, amt: 4500, time: '13:41' })], accs).length);
ok('다른 페이 결제와는 안 맞춤', !L.topups([t('1', { amt: 2500 }), t('2', { t: 'spend', acc: 'c', payVia: '카카오페이', amt: 4500, time: '13:41' })], accs).length);
ok('충전 알림과 통장 출금은 한 번만', L.topups([t('1'), t('2', { t: 'xfer', to: 'n', flowWhy: 'charged', time: '13:41' })], accs)[0]?.del === '2');
ok('거꾸로 와도', L.topups([t('1', { t: 'xfer', to: 'n', flowWhy: 'topup' }), t('2', { t: 'xfer', to: 'n', flowWhy: 'charged' })], accs)[0]?.del === '2');
ok('충전 두 번은 두 번', (() => { const x = L.topups([t('1'), t('3', { time: '13:42' }), t('2', { t: 'xfer', to: 'n', flowWhy: 'charged' })], accs); return x.filter((y) => y.del).length === 1 && x.filter((y) => y.to).length === 1; })());
ok('지역화폐', L.topups([t('1', { merchant: '코나아이', amt: 55000 })], accs)[0]?.t === 'charge');
ok('손으로 고친 것은 안 건드림', !L.topups([t('1', { catEdited: true })], accs).length);
// 말로
const nl = (s) => C.parseNL(s, { today: '2026-12-26', accs: [] })[0];
r = nl('네이버페이 머니로 커피 3500'); ok('말로 적기', r.payKind === 'pay' && r.amt === 3500 && r.merchant === '커피', r);
r = nl('커피 3500 QR결제'); ok('QR결제는 가게 아님', r.merchant === '커피', r);
// 통로별 혜택
const A = require('../advisor.js'), rail = (k, nm) => ({ accId: k, name: nm, card: A.railCard(k, nm), spent: 0, prevSpent: 0, met: true, used: {}, cnt: {}, total: 0, debit: true, uses: 0, vel: 0, nextB: 0 });
const go = (place, cards) => A.advise({ today: '2026-12-26', place, amt: 10000, cards, locals: [], coupons: [], wallets: [] }).best;
ok('비율을 모르는 통로는 안 넣음', !A.railCard('naver', 'x') && !A.railCard('toss', 'x'));
r = go('conv', [rail('samsung', '삼성월렛머니'), rail('kakao', '카카오페이머니')]); ok('편의점은 카카오페이 굿딜', r.head === '카카오페이머니' && r.save === 300 && r.tags.includes('되는 가게인지 확인'), r);
r = go('mart', [rail('samsung', '삼성월렛머니'), rail('kakao', '카카오페이머니')]); ok('그 밖엔 삼성월렛머니 0.5% 적립', r.head === '삼성월렛머니' && r.save === 50 && /50원 적립/.test(r.steps[0].line), r);
ok('여섯 달 넘게 지난 정보는 뺌', !A.advise({ today: '2027-07-01', place: 'conv', amt: 10000, cards: [rail('kakao', 'x')], locals: [], coupons: [], wallets: [] }).best?.card);
console.log(fail ? `${fail}/${n} FAIL` : `stored all ${n} passed`); process.exit(fail ? 1 : 0);
