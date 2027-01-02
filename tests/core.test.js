const C = require('../core.js');
let fail = 0, n = 0;
const eq = (name, got, want) => { n++; const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) { fail++; console.log('FAIL', name, 'got', g, 'want', w); } };
// S2 반복
eq('매월 25일, 25일 이후 첫 실행에 1건', C.dueDates({ freq: 'm', day: 25 }, '2026-11-25', '2026-12-26'), ['2026-12-25']);
eq('같은 날 다시 열어도 0건', C.dueDates({ freq: 'm', day: 25 }, '2026-12-25', '2026-12-26'), []);
eq('25일 전에는 0건', C.dueDates({ freq: 'm', day: 25 }, '2026-11-25', '2026-12-24'), []);
eq('1/31 시작 → 2월 말일', C.dueDates({ freq: 'm', day: 31 }, '2027-01-31', '2027-03-01'), ['2027-02-28']);
eq('윤년 2/29', C.dueDates({ freq: 'm', day: 31 }, '2028-01-31', '2028-03-01'), ['2028-02-29']);
eq('3월은 다시 31일', C.dueDates({ freq: 'm', day: 31 }, '2027-02-28', '2027-03-31'), ['2027-03-31']);
eq('매주 월요일', C.dueDates({ freq: 'w', dow: 1 }, '2026-12-01', '2026-12-15'), ['2026-12-07', '2026-12-14']);
eq('매년', C.dueDates({ freq: 'y', md: '02-29' }, '2026-02-28', '2027-03-01'), ['2027-02-28']);
// 할부
const ins = C.splitInstallment(1200000, 12, '2026-01-31');
eq('12개월 120만 → 10만씩', ins.map((x) => x.amt), Array(12).fill(100000));
eq('할부 2월 말일', ins[1].date, '2026-02-28');
eq('끝전 첫 회차', C.splitInstallment(100000, 3, '2026-12-09').map((x) => x.amt), [33334, 33333, 33333]);
// 중복
const conf = [{ amt: 12500, date: '2026-12-09', time: '13:20', merchant: '스타벅스 강남' }];
eq('±2분 중복', C.isDuplicate({ amt: 12500, date: '2026-12-09', time: '13:22', merchant: '스타벅스강남' }, conf), true);
eq('3분 차이는 아님', C.isDuplicate({ amt: 12500, date: '2026-12-09', time: '13:23', merchant: '스타벅스강남' }, conf), false);
eq('가게 다르면 아님', C.isDuplicate({ amt: 12500, date: '2026-12-09', time: '13:20', merchant: 'GS25' }, conf), false);
// S4 정산
const s = C.settle([{ amt: 1000000, paidByMe: true, cat: 'food' }], { ratio: 70 });
eq('7:3, A가 100만 전부 → B가 A에게 30만', s.diff, 300000);
const s2 = C.settle([{ amt: 1000000, paidByMe: true, cat: 'food' }], { ratio: 70, settled: 300000 });
eq('정산 후 0', s2.diff, 0);
eq('카테고리별 비율', C.settle([{ amt: 100000, paidByMe: true, cat: 'home' }, { amt: 100000, paidByMe: false, cat: 'food' }], { ratio: 50, catRatio: { home: 60 } }).diff, 40000 - 50000);
eq('소득 비례', C.incomeRatio(400, 600), 40);
// 레이더
const tx = (date, amt) => ({ t: 'spend', merchant: '넷플릭스', amt, date, cat: 'subs' });
eq('3개월 연속 감지', C.radar([tx('2026-10-12', 17000), tx('2026-11-12', 17000), tx('2026-12-12', 17500)], '2026-12-13').length, 1);
eq('지난 3개월 연속(이번 달 전)', C.radar([tx('2026-09-12', 17000), tx('2026-10-12', 17000), tx('2026-11-12', 17000)], '2026-12-03').length, 1);
eq('2개월은 아님', C.radar([tx('2026-11-12', 17000), tx('2026-12-12', 17000)], '2026-12-13').length, 0);
eq('금액 차이 크면 아님', C.radar([tx('2026-10-12', 17000), tx('2026-11-12', 25000), tx('2026-12-12', 17000)], '2026-12-13').length, 0);
// S5 지역화폐
const acc = { id: 'L', init: 0, monthLimit: 300000 };
const w = C.wallet(acc, [{ t: 'charge', to: 'L', acc: 'B', amt: 500000, bonus: 50000, date: '2026-12-01' }], '2026-12-09');
eq('50만 충전 → 잔액 55만', w.bal, 550000);
eq('아낀 돈 5만', w.yearSaved, 50000);
eq('월 한도 초과 경고', w.overMonth, true);
eq('다음 달 충전액 0', C.wallet(acc, [{ t: 'charge', to: 'L', amt: 500000, bonus: 50000, date: '2026-12-01' }], '2027-01-01').monthCharge, 0);
eq('사용 불가 업종', C.LOCAL_BLOCKED.test('이마트 성수점'), true);

// 오소리 자연어 파서
const NL = (q) => C.parseNL(q, { today: '2026-12-09', accs: [{ id: 'c', name: '내 신용카드', kind: 'card' }] }).map((r) => [r.t, r.amt, r.merchant, r.date, r.payKind, r.forUs ? r.split : 0]);
eq('점심 12000 카드', NL('점심 12000 카드'), [['spend', 12000, '점심', '2026-12-09', 'card', 0]]);
eq('어제 5만4천 지역화폐', NL('어제 마트 5만4천 지역화폐'), [['spend', 54000, '마트', '2026-12-08', 'local', 0]]);
eq('한테 보냄 = 송금', NL('와이프한테 30만 보냄'), [['out', 300000, '와이프', '2026-12-09', 'bank', 0]]);
eq('여러 건 + 반반', NL('커피 4500, 택시 8200, 저녁 3만 반반').map((x) => [x[1], x[5]]), [[4500, 0], [8200, 0], [30000, 2]]);
eq('쉼표 금액 3,000', NL('5일 다이소 3,000원'), [['spend', 3000, '다이소', '2026-12-05', '', 0]]);
eq('1.2만', NL('1.2만 치킨')[0][1], 12000);
eq('만오천원', NL('만오천원 영화 현금')[0].slice(1, 3), [15000, '영화']);
eq('N명이서', NL('3명이서 고기 12만')[0].slice(1), [120000, '고기', '2026-12-09', '', 3]);
eq('월급 들어옴', NL('월급 350만 들어옴')[0].slice(0, 3), ['in', 3500000, '월급']);
eq('지난주 금요일', NL('지난주 금요일 주유 7만')[0][3], '2026-12-04');
eq('오징어의 오는 숫자 아님', NL('오징어 9000')[0].slice(1, 3), [9000, '오징어']);
{ // 처음 쓰는 사람 평가(27-01-02): 잘못 적히던 말
  const n = (q) => C.parseNL(q, { today: '2027-01-02' }).map((r) => [r.t, r.amt, r.merchant, r.date, r.split || 0, r.repeat ? `${r.repeat.freq}${r.repeat.day ?? r.repeat.dow}${r.paid ? '!' : ''}` : ''].join('|')).join(' / '), T = '2027-01-02';
  for (const [q, want] of [
    ['커피 4500 편의점 2300', `spend|4500|커피|${T}|0| / spend|2300|편의점|${T}|0|`], ['4500 커피 2300 편의점', `spend|4500|커피|${T}|0| / spend|2300|편의점|${T}|0|`], ['GS25 5,200 이마트24 3000', `spend|5200|GS25|${T}|0| / spend|3000|이마트24|${T}|0|`],
    ['우유 2개 3000 빵 3개 4500', `spend|3000|우유 2개|${T}|0| / spend|4500|빵 3개|${T}|0|`], ['엄마 50만 아빠 30만 보냄', `out|500000|엄마|${T}|0| / out|300000|아빠|${T}|0|`],
    ['커피 4500 할인 500', `spend|4500|커피 할인 500|${T}|0|`], ['커피 4500 -500 할인', `spend|4000|커피|${T}|0|`], ['-3000 할인', `refund|3000|할인|${T}|0|`], ['-4500 커피', `spend|4500|커피|${T}|0|`], ['할인마트 3000', `spend|3000|할인마트|${T}|0|`], ['캐시백 3000', `refund|3000|캐시백|${T}|0|`],
    ['넷플릭스 17000 매달 5일', `spend|17000|넷플릭스|${T}|0|m5`], ['넷플릭스 17000 매달', `spend|17000|넷플릭스|${T}|0|m2!`], ['월세 50만 매달 말일', `spend|500000|월세|${T}|0|m31`], ['요가 3만 매주 월요일', `spend|30000|요가|${T}|0|w1`],
    ['모레 치과 5만원', 'spend|50000|치과|2027-01-04|0|'], ['다음 주 금요일 회식 3만', 'spend|30000|회식|2027-01-08|0|'], ['1월 20일 치과 5만원', 'spend|50000|치과|2027-01-20|0|'], ['12월 20일 치과 5만원', 'spend|50000|치과|2026-12-20|0|'], ['내일의커피 4500', `spend|4500|내일의커피|${T}|0|`], ['모레퍼시픽 30000', `spend|30000|모레퍼시픽|${T}|0|`],
    ['영화 15,000 나눠냄 둘이서', `spend|15000|영화|${T}|2|`], ['고기 90000 4명 나눠 냄', `spend|90000|고기|${T}|4|`], ['둘이서 영화 15000', `spend|15000|둘이서 영화|${T}|0|`], ['노트북 120만 12개월 할부', `spend|1200000|노트북 12개월 할부|${T}|0|`],
  ]) eq('말 ' + q, n(q), want);
}
eq('금액 없음', C.parseNL('카페', { today: '2026-12-09' })[0].ok, false);
// 세무 (2026 귀속 규칙)
const X = require('../tax.js');
const TA = [{ id: 'c', name: '신용', kind: 'card' }, { id: 'd', name: '체크카드', kind: 'card' }];
const U = X.usage([{ t: 'spend', date: '2026-03-01', acc: 'c', amt: 12000000 }, { t: 'spend', date: '2026-04-01', acc: 'd', amt: 3000000 }, { t: 'spend', date: '2026-04-02', acc: 'c', amt: 50000, merchant: '티머니' }], TA, 2026);
eq('문턱은 신용카드부터 채움, 초과분 공제', X.estimate(U, 50000000).deduction, 770000);
eq('신용카드 → 체크 차이 한 줄', X.diffLine({ t: 'spend', amt: 12000 }, TA[0], { year: 2026 }), '체크카드였으면 공제 +1,800원 · 문턱 넘은 뒤 기준');
eq('규칙 연도 다르면 숨김', X.diffLine({ t: 'spend', amt: 12000 }, TA[0], { year: 2027 }), '');
// 대출
eq('원리금균등 3억 4.1% 360개월 = 표준 공식', C.loanPayment(3e8, 4.1, 360), Math.round(3e8 * (0.041 / 12) / (1 - Math.pow(1 + 0.041 / 12, -360))));
const LS = C.loanSchedule({ bal: 3e8, rate: 4.1, months: 360, method: 'annuity' });
eq('상환표 360회, 마지막 잔액 0', [LS.length, LS[359].bal], [360, 0]);
eq('원금 합계 = 대출 원금', LS.reduce((a, r) => a + r.prin, 0), 3e8);
eq('원금균등 첫 달', C.loanSchedule({ bal: 1.2e7, rate: 6, months: 12, method: 'equal' })[0], { n: 1, date: '', int: 60000, prin: 1000000, pay: 1060000, bal: 11000000 });
eq('만기일시: 이자만 내다 마지막에 원금', C.loanSchedule({ bal: 1e7, rate: 6, months: 3, method: 'bullet' }).map((r) => r.pay), [50000, 50000, 10050000]);
eq('DSR: 1년 원리금 / 총급여', C.dsrOf([{ bal: 1.2e7, rate: 0, months: 24, method: 'equal' }], 6e7), { pay: 6000000, total: 12000000, pct: 10 });
eq('DSR: 만기 앞둔 만기일시는 이자만', C.dsrOf([{ bal: 1e8, rate: 6, months: 8, method: 'bullet' }], 4e7).pct, 10);
eq('DSR: 1년 안에 끝나는 대출은 남은 달만', C.loanYear({ bal: 3e6, rate: 0, months: 3, method: 'equal' }), 3000000);
eq('DSR: 소득을 모르면 숫자 없음', C.dsrOf([{ bal: 1e8, rate: 4, months: 360, method: 'annuity' }], 0).pct, null);
eq('중도상환 기간 단축이 월 납입 감소보다 이자 절감 큼', (() => { const L = { bal: 3e8, rate: 4.1, months: 360, method: 'annuity' }; return C.loanPrepay(L, 3e7, 'term').saved > C.loanPrepay(L, 3e7, 'pay').saved; })(), true);
eq('대출 문장', C.parseLoan('주담대 3억 4.1% 30년'), { kind: 'mortgage', bal: 3e8, rate: 4.1, months: 360, method: 'annuity' });
eq('2천만', C.parseAmount('2천만').amt, 2e7);
eq('3천5백만', C.parseAmount('3천5백만').amt, 35e6);
// 기록 완결성
{ const base = { today: '2026-12-10' };
  eq('다 들어오면 0건', C.completenessCheck({ ...base, txs: [] }).missing, 0);
  eq('받은편지함 1건', C.completenessCheck({ ...base, txs: [{ id: 'a', status: 'inbox', amt: 1000, merchant: 'x', date: '2026-12-10' }] }).items[0].kind, 'inbox');
  const r = { id: 'r1', rule: { freq: 'm', day: 5 }, last: '2026-11-05', tpl: { merchant: '넷플릭스', amt: 17000 } };
  eq('고정비 날짜 지났는데 기록 없음', C.completenessCheck({ ...base, txs: [], recur: [r] }).items.map((i) => [i.kind, i.date]), [['recur', '2026-12-05']]);
  eq('기록 있으면 누락 아님', C.completenessCheck({ ...base, txs: [{ recurId: 'r1', date: '2026-12-05', status: 'confirmed', t: 'spend', amt: 17000 }], recur: [r] }).missing, 0);
  const days = ['02', '03', '04', '05', '06', '07'].map((d) => ({ t: 'spend', status: 'confirmed', date: '2026-12-' + d, amt: 5000 }));
  eq('평소 쓰는데 어제 0건 → 묻기', C.completenessCheck({ ...base, txs: days }).items.map((i) => i.kind), ['quiet']);
  eq('맞아요 하면 그날 완결', C.completenessCheck({ ...base, txs: days, quietOk: { '2026-12-09': true } }).missing, 0);
  eq('잔액 차이 1만 원 이상', C.completenessCheck({ ...base, txs: [], accs: [{ id: 'b', name: '통장', realBal: 88000 }], bal: { b: 100000 } }).items[0].amt, -12000);
}
// 월급일
eq('12/25 성탄절 → 24일(목)', C.paydayFor('2026-12', 25), '2026-12-24');
eq('2027-01-25 월요일 그대로', C.paydayFor('2027-01', 25), '2027-01-25');
eq('토요일 → 금요일', C.paydayFor('2026-07', 25), '2026-07-24');
eq('추석 연휴(9/25) → 9/23', C.paydayFor('2026-09', 25), '2026-09-23');
eq('끄면 그대로', C.paydayFor('2026-12', 25, false), '2026-12-25');
eq('주기: 12/10 → 11/25~12/23', C.payPeriod('2026-12-10', 25), { start: '2026-11-25', end: '2026-12-23', next: '2026-12-24' });
eq('주기: 월급날 당일부터 새 달', C.payPeriod('2026-12-24', 25).start, '2026-12-24');
eq('실제 월급이 먼저 들어오면 그날부터', C.payPeriod('2026-12-22', 25, true, ['2026-12-22']).start, '2026-12-22');
// 달별 카테고리 통계
{
  const cur = [{ key: 'food', v: 300000 }, { key: 'food', v: 20000 }, { key: 'cafe', v: 50000 }, { key: 'home', v: 500000 }, { key: 'shop', v: 120000 }, { key: 'trans', v: 60000 }, { key: 'fun', v: 30000 }, { key: 'etc', v: 10000 }, { key: 'shop', v: -20000 }, { key: 'gift', v: 5000 }, { key: 'gift', v: -5000 }];
  const prev = [{ key: 'food', v: 280000 }, { key: 'home', v: 500000 }, { key: 'shop', v: 150000 }];
  const r = C.catMonth(cur, prev);
  eq('큰 순서, 환불 빼고, 0원은 빠짐', r.rows.map((x) => x.key), ['home', 'food', 'shop', 'trans', 'cafe', 'fun', 'etc']);
  eq('합계', r.total, 1070000);
  eq('지난달 합계', r.prevTotal, 930000);
  eq('큰 5개 + 기타(작은 것 + 원래 기타)', r.slices.map((x) => x.key), ['home', 'food', 'shop', 'trans', 'cafe', 'etc']);
  eq('기타에 묶인 카테고리', r.slices[5].keys, ['etc', 'fun']);
  eq('기타 금액', r.slices[5].v, 40000);
  eq('증감', r.rows.find((x) => x.key === 'food').d, 40000);
  eq('새로 쓴 카테고리는 전부 증가', r.rows.find((x) => x.key === 'trans').pv, 0);
  eq('비율', r.rows[0].pct, 47);
  eq('한 줄: 제일 많이 늘어난 곳', C.catComment(r), { kind: 'up', key: 'trans', d: 60000 });
  const few = C.catMonth([{ key: 'food', v: 10000 }, { key: 'etc', v: 5000 }, { key: 'cafe', v: 7000 }], []);
  eq('5개 이하면 그대로, 기타는 끝', few.slices.map((x) => x.key), ['food', 'cafe', 'etc']);
  eq('지난달 없으면 제일 많이 쓴 곳', C.catComment(few), { kind: 'top', key: 'food', pct: 45 });
  const less = C.catMonth([{ key: 'food', v: 100000 }], [{ key: 'food', v: 105000 }, { key: 'shop', v: 50000 }]);
  eq('덜 쓴 달', C.catComment(less), { kind: 'down', d: 55000 });
  eq('기록 없으면 한 줄 없음', C.catComment(C.catMonth([], [])), null);
  eq('정확히 5개+기타 없이 6개면 다섯+기타', C.catMonth(['a', 'b', 'c', 'd', 'e', 'f'].map((k, i) => ({ key: k, v: 100 - i })), []).slices.map((x) => x.keys.length), [1, 1, 1, 1, 1, 1]);
  eq('말로 읽는 금액', [32400, 30000, 8000, 5400, 99600, 125000000].map(C.wonSay), ['3만 2천 원', '3만 원', '8천 원', '5,400원', '10만 원', '1억 2,500만 원']);
}
// 중복 v2: 승인번호·자정·종류·비슷한 가게, 취소 잇기
{
  const L = [{ t: 'spend', amt: 12500, date: '2026-12-09', time: '23:59', merchant: '스타벅스코리아 강남R점', appr: '12345678' }];
  eq('승인번호 같으면 중복(가게 이름 달라도)', C.isDuplicate({ t: 'spend', amt: 12500, date: '2026-12-10', time: '00:05', merchant: 'STARBUCKS', appr: '12345678' }, L), true);
  eq('승인번호 다르면 같은 시각·금액이어도 다른 결제', C.isDuplicate({ t: 'spend', amt: 12500, date: '2026-12-09', time: '23:59', merchant: '스타벅스코리아 강남R점', appr: '99999999' }, L), false);
  eq('자정 넘김 ±2분', C.isDuplicate({ t: 'spend', amt: 12500, date: '2026-12-10', time: '00:00', merchant: '스타벅스강남' }, L), true);
  eq('체크카드 승인 + 은행 출금 알림은 하나', C.isDuplicate({ t: 'out', amt: 12500, date: '2026-12-09', time: '23:59', merchant: '체크카드' }, L), true);
  eq('취소는 결제와 중복 아님', C.isDuplicate({ t: 'refund', amt: 12500, date: '2026-12-09', time: '23:59', merchant: '스타벅스코리아 강남R점' }, L), false);
  eq('취소 → 원래 결제 찾기(승인번호)', C.findCancelTarget({ t: 'refund', amt: 12500, date: '2026-12-11', appr: '12345678' }, L) === L[0], true);
  eq('취소 → 원래 결제 찾기(금액·가게)', C.findCancelTarget({ t: 'refund', amt: 12500, date: '2026-12-11', merchant: '스타벅스강남R' }, L) === L[0], true);
  eq('다른 금액 취소는 못 찾음', C.findCancelTarget({ t: 'refund', amt: 5000, date: '2026-12-11', merchant: '스타벅스' }, L), null);
}
{ // 가게 이름에 든 숫자는 금액이 아니다
  const nl = (q) => { const r = C.parseNL(q, { today: '2026-12-24' })[0]; return `${r.merchant} ${r.amt}`; };
  for (const [q, w] of [['GS25 5,200원', 'GS25 5200'], ['gs25 5200', 'gs25 5200'], ['이마트24 12,000', '이마트24 12000'], ['29CM 30,000', '29CM 30000'], ['점심12000', '점심 12000'], ['커피 2잔 9000', '커피 2잔 9000'], ['택시 3만 5000원', '택시 35000'], ['껌 90원', '껌 90'],
    ['김밥천국 4,500', '김밥천국 4500'], ['만두 5000', '만두 5000'], ['백반 9000', '백반 9000'], ['삼천리자전거 30만원', '삼천리자전거 300000'], ['이마트 만오천', '이마트 15000'], ['붕어빵 천원어치', '붕어빵 1000'], ['택시 만 오천원', '택시 15000'], ['이천쌀밥 12,000', '이천쌀밥 12000']]) eq(`금액 ${q}`, nl(q), w);
  eq('가게 이름만 있으면 금액 없음', C.parseAmount('GS25 얼마 썼어'), null);
}
{ // 가게 이름 × 금액 쓰는 법: 이름 속 낱말(우리·카드·오늘·수입…)과 숫자를 뜻으로 읽지 않고, 고치기·지우기도 그 기록 하나로 좁혀진다
  const M = ['GS25', 'CU', '이마트24', '11번가', '29CM', '만두집', '천안호두', '백다방', '김밥천국', '일품칼국수', '이디야', '오징어나라', '사천짜장', '팔공산', '육전식당', '스타벅스역삼', '우리분식', '같이가게', '현금박치기', '카드나라', '월급날', '오늘의집', '일요일식당', '환불원정대', '충전소', '송금카페', '7번가피자', '맘스터치', '만화카페', '백화점', '수입상가', '반반치킨', '국민은행'];
  const A = [['4,500', 4500], ['4500원', 4500], ['1.2만', 12000], ['1만2천', 12000], ['1만 2천원', 12000], ['만오천원', 15000], ['120만', 1200000], ['오천원', 5000], ['900원', 900]], today = '2026-12-24';
  const cats = [{ id: 'food', name: '식비' }], txs = M.map((m, i) => ({ id: 't' + i, date: today, merchant: m, amt: 1000 + i, cat: 'etc', created: i })), miss = [];
  M.forEach((m, i) => {
    for (const [a, v] of A) { const r = C.parseNL(`${m} ${a}`, { today }); if (r.length !== 1 || r[0].amt !== v || r[0].t !== 'spend' || r[0].date !== today || r[0].merchant.replace(/\s/g, '') !== m) miss.push(`${m} ${a}`);
      for (const q of [`${m} ${a}`, `어제 ${m} ${a}`, `${m} ${a} 취소`, `방금 ${m} ${a}`]) if (C.parseEdit(q, { today, txs, cats })) miss.push(`샘: ${q}`); }
    for (const q of [`${m} 6천원으로 고쳐줘`, `${m} 식비로 바꿔줘`, `${m} 이름을 새가게로 바꿔줘`, `${m} 지워줘`]) { const e = C.parseEdit(q, { today, txs, cats }); if (!e || e.why || e.ids.join() !== 't' + i) miss.push(q); }
  });
  eq('가게 이름 33곳 × 쓰는 법', miss.join(' / '), '');
}
{ // 버저에게 말로 고치기: 고치라는 말만 고치기로, 적는 말은 null
  const T = (id, date, merchant, amt, cat, created) => ({ id, date, merchant, amt, cat, created, time: '12:00' });
  const txs = [T('g1', '2026-12-24', 'GS25', 5200, 'conv', 9), T('s1', '2026-12-23', '스타벅스역삼', 12500, 'cafe', 5), T('s2', '2026-12-20', '스타벅스강남', 4500, 'cafe', 3), T('e1', '2026-12-22', '이마트24', 3000, 'conv', 4), T('k1', '2026-12-21', '김밥천국', 4500, 'food', 2)];
  const cats = [['food', '식비'], ['cafe', '카페'], ['conv', '편의점'], ['home', '주거·공과금']].map(([id, name]) => ({ id, name })), accs = [{ id: 'a_card', name: '내 신용카드' }, { id: 'a_cash', name: '현금' }];
  const ed = (q, x = {}) => { const r = C.parseEdit(q, { today: '2026-12-24', txs, cats, accs, ...x }); return r ? [r.op, r.field, r.value, r.ids.join(), r.why].join('|') : null; };
  for (const [q, w] of [
    ['GS25 5,200원 아니고 5,500원이야', 'set|amt|5500|g1|'], ['GS25 6,000원으로 고쳐줘', 'set|amt|6000|g1|'], ['김밥천국 4,500원을 5만4천원으로 바꿔 주세요', 'set|amt|54000|k1|'],
    ['GS25 카테고리 식비로 바꿔줘', 'set|cat|food|g1|'], ['김밥 공과금으로 바꿔줘', 'set|cat|home|k1|'], ['편의점 말고 식비야', 'set|cat|food|g1,e1|'],
    ['GS25 이름 씨유로 바꿔줘', 'set|merchant|씨유|g1|'], ['GS25 말고 씨유야', 'set|merchant|씨유|g1|'], ['GS25 어제로 바꿔줘', 'set|date|2026-12-23|g1|'], ['김밥 12월 20일로 옮겨줘', 'set|date|2026-12-20|k1|'],
    ['GS25 우리 돈으로 바꿔줘', 'set|forUs|true|g1|'], ['GS25 현금으로 바꿔줘', 'set|acc|a_cash|g1|'],
    ['방금 거 5,500원이야', 'set|amt|5500|g1|'], ['방금 거 지워줘', 'del|||g1|'], ['어제 스타벅스 지워줘', 'del|||s1|'], ['스타벅스 지워줘', 'del|||s1,s2|'], ['스타벅스 12500원 취소해줘', 'del|||s1|'], ['22일 이마트24 빼줘', 'del|||e1|'],
    ['예산 200만원으로 바꿔줘', 'set|amt|2000000||none'], ['마카롱 지워줘', 'del||||none'], ['삭제해줘', 'del||||which'], ['GS25 고쳐줘', 'set|||g1|what'],
    ['점심 김밥 4,500', null], ['환불 3,000원', null], ['스타벅스 12500 취소', null], ['커피 말고 차 4,500', null], ['방금 스타벅스 4,500원', null], ['에어컨 수리 30000', null], ['카테고리 어떻게 바꿔?', null], ['카드 바꿨어', null],
  ]) eq(`고치기 ${q}`, ed(q), w);
  eq('방금 말한 기록이 후보에 있으면 그것', ed('스타벅스 6000원으로 바꿔줘', { lastId: 's2' }), 'set|amt|6000|s2|');
  eq('이어서 "아니 …"', ed('아니 5,500원으로 바꿔줘', { lastId: 'k1' }), 'set|amt|5500|k1|');
}
{ // 챙길 날
  const on = (y) => C.krDays(y).map((d) => d.on.slice(5) + d.name).join(' ');
  eq('챙길 날 2027', on(2027), '01-01새해 02-07설날 05-08어버이날 09-15추석 12-25크리스마스');
  eq('설날·추석 표가 없는 해는 비움', on(2050), '01-01새해 05-08어버이날 12-25크리스마스');
  const f = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'UTC', month: 'numeric', day: 'numeric' }), lunar = (d) => { const p = f.formatToParts(new Date(d + 'T00:00:00Z')), g = (k) => p.find((x) => x.type === k).value; return g('month') + '.' + g('day'); };
  eq('설날은 음력 1.1, 추석은 8.15', [...Array(11)].every((_, i) => { const d = C.krDays(2026 + i); return lunar(d[1].on) === '1.1' && lunar(d[3].on) === '8.15'; }), true);
}
{ // 달력 농도
  const L = C.dayLevels, mk = (a) => Object.fromEntries(a.map((v, i) => ['d' + i, v]));
  const r = L(mk([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
  eq('달력 농도: 많이 쓸수록 진하게', Object.values(r).join(''), '1111112224');
  eq('달력 농도: 제일 많이 쓴 하루 다음 며칠은 3', Object.values(L(mk([...Array(20)].map((_, i) => i + 1)))).slice(-4).join(''), '2234');
  eq('달력 농도: 가장 많이 쓴 날은 4, 가장 적은 날은 1', [r.d9, r.d0].join(), '4,1');
  eq('달력 농도: 모두 같으면 튀는 날 없음', [...new Set(Object.values(L(mk([5, 5, 5, 5, 5, 5]))))].join(), '1');
  eq('달력 농도: 쓴 날이 적으면 견주지 않음', Object.values(L(mk([1, 100, 3]))).join(), '1,1,1');
  eq('달력 농도: 안 쓴 날·환불만 있는 날은 없음', Object.keys(L({ a: 0, b: -500, c: 10 })).join(), 'c');
}
{ // 쓴 돈 묻기: 언제 + 남은 낱말(가게). 2027-01-02는 토요일
  const A = (q, skip) => { const r = C.parseAsk(q, '2027-01-02', skip); return [r.kind === 'span' ? `${r.label} ${r.start}~${r.end}` : r.kind, r.words.join(',')].join('|'); };
  for (const [q, w] of [
    ['이번 달 얼마 썼어?', 'this|'], ['얼마나 썼지', 'this|'], ['나 이번 달 총 얼마 썼어', 'this|'], ['지난달 얼마 썼어?', 'last|'],
    ['쿠팡에서 얼마 썼어?', 'this|쿠팡'], ['넷플릭스 얼마야?', 'this|넷플릭스'], ['지난달 에버랜드에서 얼마 썼어', 'last|에버랜드'],
    ['오늘 얼마 썼어?', '오늘 2027-01-02~2027-01-02|'], ['어제 스타벅스 얼마 썼어', '어제 2027-01-01~2027-01-01|스타벅스'], ['엊그제 얼마 썼지', '그저께 2026-12-31~2026-12-31|'],
    ['이번 주 얼마 썼어', '이번 주 2026-12-28~2027-01-02|'], ['지난주에 얼마 썼어', '지난주 2026-12-21~2026-12-27|'],
    ['12월에 얼마 썼어', '2026년 12월 2026-12-01~2026-12-31|'], ['1월 얼마 썼어', '1월 2027-01-01~2027-01-31|'], ['작년 3월 얼마', '2026년 3월 2026-03-01~2026-03-31|'],
    ['12월 24일 얼마 썼어', '2026년 12월 24일 2026-12-24~2026-12-24|'], ['올해 배민 얼마 썼어', '올해 2027-01-01~2027-01-02|배민'], ['작년에 얼마 썼어', '지난해 2026-01-01~2026-12-31|'],
  ]) eq(`묻기 ${q}`, A(q), w);
  eq('짝꿍 이름은 가게가 아님', A('지영이 얼마 썼어', ['지영']), 'this|');
}
console.log(fail ? `${fail}/${n} failed` : `all ${n} passed`);
process.exit(fail ? 1 : 0);
