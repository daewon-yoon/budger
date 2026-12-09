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
console.log(fail ? `${fail}/${n} failed` : `all ${n} passed`);
process.exit(fail ? 1 : 0);
