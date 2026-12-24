/* 인식·계산 경우의 수 트리(tests/TREE.md)의 A·B 가지를 하나씩 자동으로 점검한다.
   A = 인식: 문자·알림 글 → 파서(parser.js) → 다듬기(ledger.refine) → 어떤 돈인지(ledger.flowOf)
   B = 계산: 기록 묶음 → 쓴 돈·들어온 돈·기간(ledger.sumRange·periodOf·installCancel)
   실행: node tests/cases.test.js  (줄 머리 ID는 TREE.md의 가지 번호) */
const P = require('../parser.js');
const L = require('../ledger.js');
const C = require('../core.js');
let n = 0, fail = 0;
const ok = (id, cond, info) => { n++; if (!cond) { fail++; console.log('FAIL', id, info === undefined ? '' : JSON.stringify(info).slice(0, 300)); } };
const now = new Date(2026, 11, 21, 12, 0);

// 테스트용 내 계좌(앱 기본값 + 적금 계좌)
const ACCS = [
  { id: 'a_bank', name: '내 월급통장', kind: 'bank', owner: 'me' }, { id: 'a_bank2', name: '토스뱅크 통장', kind: 'bank', owner: 'me' },
  { id: 'a_card', name: '신한 Mr.Life', kind: 'card', owner: 'me' }, { id: 'a_card2', name: '현대카드 M', kind: 'card', owner: 'me' },
  { id: 'a_local', name: '경기지역화폐', kind: 'local', owner: 'me' }, { id: 'a_cash', name: '현금', kind: 'cash', owner: 'me' },
  { id: 'a_sv', name: '신한 청년적금', kind: 'save', owner: 'me', maturity: '2027-01-10', monthly: 500000 },
];
const CTX = { myNames: ['윤대원'], accs: ACCS };
// 앱이 하는 일 그대로: 파서 → (refine) → 기록 모양
function read(raw, opt = {}) {
  const r = P.parseMessages(raw, now, opt);
  return r.map((p) => { const t = { t: p.t, amt: p.amt, date: p.date, merchant: p.merchant, raw: p.raw, cat: '', install: p.install, fx: p.fx, wallet: p.wallet, issuer: p.issuer, appr: p.appr };
    const x = L.refine(t, opt.ctx || CTX); if (x) { t.t = x.t; if (x.cat) t.cat = x.cat; if (x.to !== undefined) t.to = x.to; t.why = x.why; }
    t.flow = L.flowOf(t); return t; });
}
const one = (raw, opt) => read(raw, opt)[0] || null;

/* ───── A 인식 ───── */
// A1 카드 승인(일시불)
{ const t = one('[Web발신]\n신한카드(1234)승인 홍*동 12,500원(일시불)12/09 13:20 스타벅스 누적1,234,000원');
  ok('A1 카드 승인 → 쓴 돈', t && t.t === 'spend' && t.amt === 12500 && t.merchant === '스타벅스' && t.flow === 'spend', t); }
// A2 할부
{ const t = one('[Web발신]\nKB국민카드1234승인\n홍*동님\n1,200,000원 3개월\n12/09 14:00\n삼성전자\n누적2,000,000원');
  ok('A2 할부 승인 → 쓴 돈 + 3개월', t && t.amt === 1200000 && t.install === 3 && t.flow === 'spend', t);
  const parts = C.splitInstallment(1200000, 3, '2026-12-09');
  ok('A2 할부 회차로 펼침(달마다 40만)', parts.map((x) => x.amt).join() === '400000,400000,400000' && parts[2].date === '2027-02-09', parts); }
// A3 승인 취소
{ const t = one('[Web발신]\n신한카드(1234)승인취소 홍*동 12,500원 12/09 15:20 스타벅스');
  ok('A3 승인 취소 → 환불(쓴 돈 −)', t && t.t === 'refund' && t.flow === 'refund' && L.spendVal(t) === -12500, t);
  const orig = { id: 'o', t: 'spend', amt: 12500, date: '2026-12-09', merchant: '스타벅스' };
  ok('A3 취소는 원래 결제와 이어짐', C.findCancelTarget({ ...t }, [orig]) === orig); }
// A4 해외 승인
{ const t = one('[Web발신]\n현대카드 해외승인 홍*동 USD 12.50 12/09 03:20 NETFLIX.COM');
  ok('A4 해외 승인 → 약 원화 + 외화 표시', t && t.fx && t.fx.cur === 'USD' && t.amt === Math.round(12.5 * P.FX.USD) && t.flow === 'spend', t); }
// A5 0원 인증
ok('A5 0원 승인(카드 인증)은 기록 안 함', !one('[Web발신]\n삼성카드 승인 0원 12/09 13:20 GOOGLE'));
// A6 카드사 앱 + 지갑 푸시 → 하나
{ const at = new Date(2026, 11, 12, 14, 45, 40);
  const h = P.parseMessages('[하나Pay]\n(결제) 30,000원\n교보문고 / 신용(일시불) / 12.12 14:45 / 누적이용금액 801,410원', at, { push: true })[0];
  const w = P.parseMessages('[삼성 월렛]\n₩30,000 결제 완료\n교보문고', at, { push: true })[0];
  ok('A6 카드사 앱 + 지갑 알림 = 같은 결제 하나', h && w && C.isDuplicate(w, [h]), { h, w }); }
// A7 결제대행
{ const t = one('[Web발신]\n삼성카드 승인 홍*동 25,000원 일시불 12/09 13:20 NICE정보통신');
  ok('A7 결제대행(NICE)도 쓴 돈(가게는 나중에 물음)', t && t.flow === 'spend' && /NICE/.test(t.merchant), t); }
// A8 지역화폐
{ const pay = one('[Web발신]\n경기지역화폐 결제 12,000원 가맹점: 김밥천국'), ch = one('[Web발신]\n경기지역화폐 50,000원 충전 완료');
  ok('A8 지역화폐 결제 → 쓴 돈', pay && pay.flow === 'spend' && pay.merchant === '김밥천국', pay);
  ok('A8 지역화폐 충전 → 옮긴 돈', ch && ch.t === 'charge' && ch.flow === 'move', ch); }
// A9 페이 충전
{ const t = one('[카카오페이]\n카카오페이머니 100,000원 충전 완료', { push: true });
  ok('A9 페이 머니 충전 → 옮긴 돈', t && t.t === 'xfer' && t.flow === 'move', t); }
// A10~A12 입금
{ const s = one('[Web발신]\n신한 12/20 09:00 입금 3,200,000원 급여 잔액 4,000,000원');
  ok('A10 월급 입금 → 들어온 돈', s && s.t === 'in' && s.flow === 'income' && s.amt === 3200000, s);
  const p = one('[토스]\n홍길동님이 30,000원을 보냈어요', { push: true });
  ok('A11 사람이 보낸 돈 → 들어온 돈', p && p.flow === 'income' && p.merchant === '홍길동', p);
  const i = one('[Web발신]\n신한 12/21 입금 1,234원 예금이자 잔액 1,000원');
  ok('A12 예금 이자 → 들어온 돈(만기 아님)', i && i.flow === 'income', i); }
// A13 적금 만기
{ const t = one('[Web발신]\n신한 12/20 09:00 입금 12,300,000원 적금만기 잔액 13,000,000원');
  ok('A13 적금 만기 입금 → 옮긴 돈(수입 아님)', t && t.cat === 'inmove' && t.flow === 'move' && L.incomeVal(t) === 0, t); }
// A14 내 이름으로 들어옴
{ const t = one('[Web발신]\n[KB]12/19 09:00\n123456**789\n윤대원\n입금\n500,000\n잔액3,500,000');
  ok('A14 내 이름에서 입금 → 옮긴 돈', t && t.flow === 'move', t); }
// A15 공과금 자동납부(가게 이름이 '자동납부'가 아님)
{ const t = one('[Web발신]\n우리 12/20 출금 120,000원 자동납부 한국전력공사 잔액 1,000원');
  ok('A15 자동납부 → 쓴 돈, 가게 = 한국전력공사', t && t.flow === 'spend' && t.merchant === '한국전력공사', t); }
// A16 카드값
{ const a = one('[Web발신]\n국민 12/14 06:00\n123-***-456\n출금 1,234,567원\n신한카드\n잔액 1,000,000원');
  ok('A16 카드값(줄로 온 카드사) → 옮긴 돈, 계좌번호를 가게로 안 읽음', a && a.t === 'xfer' && a.flow === 'move' && a.to === 'a_card' && !/\*/.test(a.merchant), a);
  const b = one('[Web발신]\n[하나]12/14 출금 850,000원 현대카드대금 잔액 120,000원');
  ok('A16 카드대금 → 옮긴 돈(그 카드 빚을 갚음)', b && b.t === 'xfer' && b.to === 'a_card2', b);
  ok('A16 한 문자 안 "신한카드" 줄에서 문자를 나누지 않음', read('[Web발신]\n국민 12/14 06:00\n123-***-456\n출금 1,234,567원\n신한카드\n잔액 1,000,000원').length === 1); }
// A17 적금 자동이체
{ const a = one('[Web발신]\n신한 12/20 10:00 출금 500,000원 자동이체 청년적금 잔액 3,000,000원');
  ok('A17 적금 자동이체 → 적금 계좌로 옮김(모은 돈)', a && a.t === 'xfer' && a.to === 'a_sv' && a.flow === 'move', a);
  const b = one('[Web발신]\n신한 12/20 10:00 출금 300,000원 미래에셋증권 잔액 3,000,000원', { ctx: { myNames: [], accs: ACCS.filter((x) => x.kind !== 'save') } });
  ok('A17 증권 이체(적금 계좌 없음) → 모은 돈, 쓴 돈 아님', b && b.cat === 'save' && b.flow === 'save' && L.spendVal(b) === 0, b); }
// A18 ATM
{ const a = one('[Web발신]\n농협 12/12 18:00 출금 100,000원 ATM출금 잔액 200,000원');
  ok('A18 ATM 인출 → 현금 지갑으로 옮김', a && a.t === 'xfer' && a.to === 'a_cash' && a.flow === 'move', a); }
// A19 내 이름으로 보냄
{ const a = one('[Web발신]\n토스뱅크 12/12 18:00 출금 300,000원 윤대원 잔액 200,000원');
  ok('A19 내 이름으로 보냄 → 내 계좌 간 이체', a && a.t === 'xfer' && a.flow === 'move', a); }
// A20 사람에게 송금
{ const a = one('[토스]\n홍길동님에게 30,000원을 보냈어요', { push: true });
  ok('A20 사람에게 송금 → 쓴 돈', a && a.t === 'out' && a.flow === 'spend' && a.merchant === '홍길동', a); }
// A21 대출 원리금 출금(문자만으론 원금·이자 못 나눔 → 쓴 돈. 대출을 등록하면 원금은 repay로 따로)
{ const a = one('[Web발신]\n국민 12/20 출금 450,000원 대출원리금 잔액 1,000원');
  ok('A21 대출 원리금 출금 → 쓴 돈(대출 등록 전)', a && a.flow === 'spend', a);
  ok('A21 대출 원금 상환(repay) → 쓴 돈 아님', L.flowOf({ t: 'repay', amt: 1 }) === 'repay' && L.spendVal({ t: 'repay', amt: 100 }) === 0); }
// A22 고지서
ok('A22 납부 예정·고지서 → 기록 안 함', !one('[Web발신]\nKT 12월 요금 55,000원 납부 예정 안내'));
// A23 여러 문자 한꺼번에
{ const r = read('[Web발신]\n신한카드(1234)승인 홍*동 12,500원(일시불)12/09 13:20 스타벅스 누적1,234,000원\n[Web발신]\n국민 12/14 06:00\n123-***-456\n출금 1,234,567원\n신한카드\n잔액 1,000,000원\n[Web발신]\n신한 12/20 09:00 입금 3,200,000원 급여 잔액 4,000,000원');
  ok('A23 여러 문자 붙여넣기 → 3건(카드·카드값·월급)', r.length === 3 && r.map((x) => x.flow).join() === 'spend,move,income', r.map((x) => [x.t, x.amt, x.flow])); }
// A26 두 번 결제(같은 가게·같은 금액 2분 안)
ok('A26 2분 안 같은 결제 → 중복 후보', C.isDuplicate({ amt: 12500, date: '2026-12-09', time: '13:21', merchant: '스타벅스' }, [{ amt: 12500, date: '2026-12-09', time: '13:20', merchant: '스타벅스' }]));
// A27 현금으로 쓴 것(직접 적기) = 쓴 돈, ATM 인출과 겹쳐 두 번 세지 않음
{ const tx = [{ t: 'xfer', amt: 100000, date: '2026-12-12', acc: 'a_bank', to: 'a_cash' }, { t: 'spend', amt: 8000, date: '2026-12-12', acc: 'a_cash', cat: 'food' }];
  ok('A27 ATM 10만 + 현금 김밥 8천 → 쓴 돈 8천', L.sumRange(tx, '2026-12-01', '2026-12-31').spent === 8000); }
// A28 할부 전액 취소
{ const g = 'g1', mk = (n, d) => ({ id: 'i' + n, t: 'spend', amt: 400000, date: d, merchant: '삼성전자', appr: '12345678', installment: { gid: g, total: 1200000, months: 3, n } });
  const list = [mk(1, '2026-12-09'), mk(2, '2027-01-09'), mk(3, '2027-02-09')];
  const r = { t: 'refund', amt: 1200000, date: '2026-12-15', merchant: '삼성전자', appr: '12345678' };
  const x = L.installCancel(r, list, C.merSimilar);
  ok('A28 할부 취소 → 낸 회차(1)만 환불, 남은 2회차 지움', x && x.pastSum === 400000 && x.future.length === 2, x && { s: x.pastSum, f: x.future.length });
  ok('A28 부분 취소는 일반 환불', L.installCancel({ ...r, amt: 300000, appr: '' }, list, C.merSimilar) === null);
  // 앱이 하는 대로 적용 후 합계: 12월 0, 1월 0
  for (const f of x.future) f.deleted = true; const after = [...list, { ...r, amt: x.pastSum }];
  ok('A28 취소 뒤 12월·1월 쓴 돈 0', L.sumRange(after, '2026-12-01', '2026-12-31').spent === 0 && L.sumRange(after, '2027-01-01', '2027-01-31').spent === 0); }

/* ───── B 계산 ───── */
// B1 흐름 표
{ const M = [['spend', '', 'spend'], ['out', 'send', 'spend'], ['out', 'loan', 'spend'], ['out', 'save', 'save'], ['spend', 'save', 'save'], ['refund', 'food', 'refund'], ['in', 'salary', 'income'], ['in', 'inmove', 'move'], ['xfer', 'etc', 'move'], ['charge', 'etc', 'move'], ['repay', 'loan', 'repay']];
  for (const [t, cat, want] of M) ok(`B1 ${t}/${cat || '-'} → ${want}`, L.flowOf({ t, cat, amt: 1 }) === want, L.flowOf({ t, cat, amt: 1 }));
  ok('B1 지운 기록은 셈 밖', L.flowOf({ t: 'spend', amt: 1, deleted: true }) === 'none'); }
// B2·B3 한 달 묶음
const MONTH = [
  { t: 'in', cat: 'salary', amt: 3200000, date: '2026-12-01' },
  { t: 'spend', cat: 'food', amt: 12000, date: '2026-12-02' },
  { t: 'spend', cat: 'cafe', amt: 5000, date: '2026-12-02' },
  { t: 'refund', cat: 'cafe', amt: 5000, date: '2026-12-03' },
  { t: 'out', cat: 'send', amt: 30000, date: '2026-12-04' },
  { t: 'out', cat: 'save', amt: 500000, date: '2026-12-05' },
  { t: 'xfer', cat: 'etc', amt: 1234567, date: '2026-12-14', memo: '카드값' },
  { t: 'charge', cat: 'etc', amt: 50000, date: '2026-12-06', bonus: 5000 },
  { t: 'repay', cat: 'loan', amt: 300000, date: '2026-12-10' },
  { t: 'in', cat: 'inmove', amt: 12300000, date: '2026-12-20' },
  { t: 'in', cat: 'inetc', amt: 30000, date: '2026-12-08', backIn: 30000 },
  { t: 'spend', cat: 'food', amt: 120000, date: '2026-12-08', back: { who: 'split', amt: 90000 } },
  { t: 'spend', cat: 'food', amt: 99999, date: '2026-12-08', deleted: true },
  { t: 'spend', cat: 'shop', amt: 400000, date: '2026-12-28' }, // 앞날(할부 회차 같은 예정)
];
const back = (t) => (t.back ? t.back.amt : 0), inBack = (t) => (t.backIn === true ? t.amt : +t.backIn || 0);
{ const r = L.sumRange(MONTH, '2026-12-01', '2026-12-31', { back, inBack, upTo: '2026-12-21' });
  ok('B2 쓴 돈 = 지출+송금−환불−친구 몫 (저축·카드값·충전·원금·지운 것·앞날 뺌)', r.spent === 12000 + 5000 - 5000 + 30000 + (120000 - 90000), r.spent);
  ok('B2 모은 돈·옮긴 돈·갚은 돈 따로', r.saved === 500000 && r.moved === 1234567 + 50000 + 12300000 && r.repaid === 300000, r);
  ok('B3 들어온 돈 = 월급(만기·돌려받은 몫 뺌)', r.income === 3200000, r.income);
  ok('B10 앞날 기록은 upTo 뒤라 안 셈', L.sumRange(MONTH, '2026-12-01', '2026-12-31', { back, upTo: '2026-12-31' }).spent - r.spent === 400000); }
// B4 기간
{ const c = L.periodOf('2026-12-21', null, C.payPeriod);
  ok('B4 월급날 없음 → 달력 달', c.start === '2026-12-01' && c.end === '2026-12-31' && c.cal, c);
  const p = L.periodOf('2026-12-21', { day: 25 }, C.payPeriod);
  ok('B4 월급날 25일 → 11/25~12/23 (12/25 성탄절이라 다음 월급은 12/24)', p.start === '2026-11-25' && p.end === '2026-12-23' && !p.cal, p);
  const w = L.periodOf('2027-01-25', { day: 25, shift: true }, C.payPeriod); // 2027-01-25 월요일
  ok('B4 월급날이 평일이면 그날부터', w.start === '2027-01-25', w);
  const sat = L.periodOf('2026-12-28', { day: 26, shift: true }, C.payPeriod); // 2026-12-26 토 → 12-24(25 성탄절)
  ok('B4 월급날이 주말·공휴일이면 앞 영업일로 당김', sat.start === '2026-12-24', sat);
  const early = L.periodOf('2026-12-23', { day: 25, salary: ['2026-12-23'] }, C.payPeriod);
  ok('B4 월급이 일찍 들어오면 그날부터 새 기간', early.start === '2026-12-23', early); }
// B5 지난달 = 바로 앞 기간
{ const p = L.periodOf('2026-12-21', { day: 25 }, C.payPeriod), pp = L.prevPeriod(p, { day: 25 }, C.payPeriod);
  ok('B5 월급날 기준 지난달 = 10/24~11/24', pp.end === '2026-11-24' && pp.start <= '2026-10-25', pp);
  const c = L.periodOf('2026-12-21', null, C.payPeriod), cp = L.prevPeriod(c, null, C.payPeriod);
  ok('B5 달력 기준 지난달 = 11/1~11/30', cp.start === '2026-11-01' && cp.end === '2026-11-30', cp);
  // 기간 경계 합: 앞 기간 + 이번 기간 = 두 기간 전체(빈틈·겹침 없음)
  const tx = [{ t: 'spend', amt: 1, date: '2026-11-24' }, { t: 'spend', amt: 10, date: '2026-11-25' }, { t: 'spend', amt: 100, date: '2026-12-23' }, { t: 'spend', amt: 1000, date: '2026-12-24' }];
  const a = L.sumRange(tx, pp.start, pp.end).spent, b = L.sumRange(tx, p.start, p.end).spent;
  ok('B5 기간 경계에서 빠지거나 두 번 세는 날 없음', a === 1 && b === 110, { a, b }); }
// B6 남은 돈(앱 monthPlan과 같은 식): 예산 − 쓴 돈 − 갚은 원금 − 나갈 돈 − 저축 목표
{ const r = L.sumRange(MONTH, '2026-12-01', '2026-12-31', { back, upTo: '2026-12-21' });
  const M = 2000000, future = 400000, goal = 300000, left = M - r.spent - r.repaid - future - goal;
  ok('B6 남은 돈에서 저축 이체는 안 빠지고 원금은 빠짐', left === 2000000 - 72000 - 300000 - 400000 - 300000, left); }
// B7 하루 영수증
{ const r = L.sumRange(MONTH, '2026-12-01', '2026-12-31', { back, inBack });
  ok('B7 입금만 있는 날(12/1) → 쓴 돈 0, 들어온 돈 320만', r.byDay['2026-12-01'].spent === 0 && r.byDay['2026-12-01'].income === 3200000, r.byDay['2026-12-01']);
  ok('B7 만기만 들어온 날(12/20) → 들어온 돈 0(옮긴 돈)', r.byDay['2026-12-20'].income === 0);
  ok('B11 환불이 더 큰 날 → 쓴 돈 −', r.byDay['2026-12-03'].spent === -5000); }
// B8 공유 장부(우리 몫): 짝꿍 기록은 우리 몫(forUs)만 더함
{ const mine = [{ t: 'spend', amt: 10000, date: '2026-12-02', forUs: false }, { t: 'spend', amt: 40000, date: '2026-12-02', forUs: true }];
  const partner = [{ t: 'spend', amt: 20000, date: '2026-12-02', forUs: true }, { t: 'spend', amt: 7000, date: '2026-12-02', forUs: false }];
  const pool = [...mine, ...partner.filter((t) => t.forUs)];
  ok('B8 내 장부 = 내 것 + 우리 몫(짝꿍 개인 지출 제외)', L.sumRange(pool, '2026-12-01', '2026-12-31').spent === 70000);
  const st = C.settle([{ amt: 40000, paidByMe: true, cat: 'food' }, { amt: 20000, paidByMe: false, cat: 'food' }], { ratio: 50 });
  ok('B8 정산: 반반이면 짝꿍이 나에게 1만', st.diff === 10000, st); }
// B9 회사 대신 결제 전액 → 쓴 돈 0
ok('B9 회사 몫 전액 → 쓴 돈 0', L.spendVal({ t: 'spend', amt: 59800 }, () => 59800) === 0);
// B12 적금 계좌 만기
{ const a = ACCS.find((x) => x.kind === 'save'), i = L.savingInfo(a, 3000000, '2026-12-21');
  ok('B12 적금 만기 20일 남음 → 곧', i.daysLeft === 20 && i.soon && !i.done, i);
  ok('B12 만기 지남', L.savingInfo(a, 0, '2027-01-11').done); }

/* B13 카드 문자 누적으로 빠진 결제 짚기 */
{ const g = (h, t) => L.cumGap(h.map(([at, amt, r]) => ({ at: '2026-12-' + at, amt, r })), t, '2026-12-01');
  const s = (d, time, amt, o) => ({ t: 'spend', date: '2026-12-' + d, time, amt, issuer: '하나', ...o });
  const A = ['10 10:00', 903000], B = ['12 10:00', 953000];
  ok('B13 누적 하나뿐이면(지난달 것까지 더해 온 누적) 말 안 함', g([['10 10:00', 915000]], [s('10', '10:00', 12000)]) === 0);
  ok('B13 다 적혀 있음', g([A, B], [s('11', '09:00', 20000), s('12', '10:00', 30000)]) === 0);
  ok('B13 사이에 2만 원 빠짐', g([A, B], [s('12', '10:00', 30000)]) === 20000);
  ok('B13 카드사 모르게 손으로 적은 것도 셈', g([A, B], [{ t: 'spend', date: '2026-12-11', time: '', amt: 20000 }, s('12', '10:00', 30000)]) === 0);
  ok('B13 할부는 전체 금액', g([A, ['12 10:00', 1203000]], [s('12', '10:00', 100000, { installment: { n: 1, total: 300000 } })]) === 0);
  ok('B13 누적이 새로 시작', g([A, ['14 10:00', 5000]], [s('14', '10:00', 5000)]) === 0);
  ok('B13 새로 시작한 뒤 빠짐', g([A, ['14 10:00', 5000], ['15 10:00', 18000]], [s('14', '10:00', 5000), s('15', '10:00', 3000)]) === 10000);
  ok('B13 승인 뒤 취소(짝은 지워짐)', g([A, B, ['12 11:00', 903000, 1]], [s('12', '10:00', 50000, { deleted: true })]) === 0);
  ok('B13 두 카드 결제가 섞여도 헛말 없음', g([A, B], [s('11', '09:00', 70000), s('12', '10:00', 50000)]) === 0);
  ok('B13 끝자리 모르는 카드 두 장의 누적이 섞임', g([['10 10:00', 100000], ['11 10:00', 900000], ['12 10:00', 110000]], [s('11', '10:00', 5000), s('12', '10:00', 10000)]) === 0);
  ok('B13 외화는 여유', g([A, B], [s('12', '10:00', 47000, { fx: { cur: 'JPY', amt: 5000 } })]) === 0);
  ok('B13 순서가 뒤섞여 들어와도 같음', g([B, A], [s('12', '10:00', 30000)]) === 20000);
  ok('B13 지난달 문자끼리는 안 셈', L.cumGap([{ at: '2026-11-01 10:00', amt: 1000 }, { at: '2026-11-20 10:00', amt: 90000 }], [], '2026-12-01') === 0); }

/* B14 잔액: 알려 준 잔액이 기준, 모르면 모른다고 */
{ const bank = (o) => ({ id: 'b', kind: 'bank', name: '통장', owner: 'me', ...o }), cards = [{ id: 'c', kind: 'card', owner: 'me' }, { id: 'd', kind: 'card', owner: 'me', dc: 1 }];
  const debit = (a) => !!a.dc, bal = (a, txs, upTo = '2026-12-24') => L.balancesOf([a, ...cards], txs, { upTo, debit }).b;
  const A = bank({ balAmt: 3000000, balAt: '2026-12-20', balT: '14:00', balTs: 1000 }), o = (date, amt, x) => ({ t: 'out', acc: 'b', date, amt, ...x });
  ok('B14 알려 준 뒤의 기록만 뺌', bal(A, [o('2026-12-21', 50000)]) === 2950000);
  ok('B14 지난 석 달 내역을 나중에 가져와도 그대로', bal(A, [o('2026-10-01', 900000, { created: 9999 }), o('2026-12-19', 70000, { created: 9999 })]) === 3000000);
  ok('B14 같은 날은 시각으로 가름', bal(A, [o('2026-12-20', 1000, { time: '13:00', created: 9999 }), o('2026-12-20', 2000, { time: '15:00', created: 9999 })]) === 2998000);
  ok('B14 같은 날 이미 있던 기록은 또 안 뺌', bal(A, [o('2026-12-20', 1000, { time: '18:00', created: 500 })]) === 3000000);
  ok('B14 앞날 예정은 아직 안 뺌', bal(A, [o('2026-12-28', 500000)]) === 3000000);
  ok('B14 알려 준 날보다 앞선 날은 거꾸로', bal(A, [o('2026-12-15', 100000)], '2026-12-10') === 3100000);
  ok('B14 체크카드로 쓴 돈은 통장에서', bal(A, [{ t: 'spend', acc: 'd', date: '2026-12-22', amt: 30000 }, { t: 'spend', acc: 'c', date: '2026-12-22', amt: 70000 }]) === 2970000);
  ok('B14 통장은 기록만으로 잔액을 모름', !L.balKnown(bank(), -500000) && !L.balKnown(bank(), 500000) && L.balKnown(A, 0) && L.balKnown({ kind: 'cash' }, 30000));
  const A2 = { ...A, balAmt: 2900000, balAt: '2026-12-23', balT: '10:00', balTs: 5000, balPrev: { balAmt: 3000000, balAt: '2026-12-20', balT: '14:00', balTs: 1000 } };
  ok('B14 다시 알려 준 잔액이 기록과 다르면 그만큼', L.balGap(A2, [A2, ...cards], [o('2026-12-21', 40000)], { debit }) === -60000);
  ok('B14 빠진 것을 적으면 저절로 맞음', L.balGap(A2, [A2, ...cards], [o('2026-12-21', 40000), o('2026-12-22', 60000, { created: 9999 })], { debit }) === 0);
  ok('B14 다시 알려 준 뒤의 지출은 차이가 아님', L.balGap(A2, [A2, ...cards], [o('2026-12-21', 100000), o('2026-12-24', 80000)], { debit }) === 0); }

/* B15 아직 안 낸 카드값 */
{ const s = (date, amt, x) => ({ t: 'spend', acc: 'c', date, amt, ...x }), due = (t) => L.cardDue(['c'], t, '2026-12-24');
  ok('B15 오래된 카드값은 낸 것으로 봄', due([s('2026-09-10', 900000), s('2026-12-10', 100000)]) === 100000);
  ok('B15 지난달 카드값이 나가면 빠짐', due([s('2026-11-10', 500000), s('2026-12-10', 100000), { t: 'xfer', acc: 'b', to: 'c', date: '2026-12-14', amt: 500000 }]) === 100000);
  ok('B15 어느 카드인지 모르는 카드값도 뺌', due([s('2026-11-10', 500000), { t: 'xfer', acc: 'b', to: '', merchant: '신한카드 대금', date: '2026-12-14', amt: 500000 }]) === 0);
  ok('B15 남은 할부는 낼 돈', due([s('2026-12-10', 100000), s('2027-01-10', 100000)]) === 200000); }

/* B16 월말 예상·기록이 끊긴 달 */
{ ok('B16 첫 일주일은 예상 안 함', L.projectSpend([{ v: 900000, fix: true }], 3, 31) === null);
  ok('B16 월세는 한 번만', L.projectSpend([{ v: 900000, fix: true }, { v: 100000 }], 10, 30, 50000) === 1250000);
  ok('B16 열흘 넘게 비면 끊긴 달', L.hasHole(['2026-11-01', '2026-11-02', '2026-11-20', '2026-11-29'], '2026-11-01', '2026-11-30'));
  ok('B16 며칠 빈 것은 괜찮음', !L.hasHole(['2026-11-03', '2026-11-11', '2026-11-19', '2026-11-26'], '2026-11-01', '2026-11-30')); }

/* B17 지난달 실적: 모르는 것과 못 채운 것은 다름 */
{ const CC = require('../cards.js'), c = CC.CATALOG.find((x) => x.tiers && x.tiers.length && x.prev > 0), s = (date, amt) => ({ t: 'spend', acc: 'c', date, amt, cat: 'food', merchant: '식당' });
  ok('B17 지난달 기록이 없으면 모름', (() => { const m = CC.month(c, 'c', [s('2026-12-10', 10000)], '2026-12'); return m.prevUnknown && m.met === null; })());
  ok('B17 전부터 적히던 카드면 미달', (() => { const m = CC.month(c, 'c', [s('2026-10-10', 10000), s('2026-12-10', 10000)], '2026-12'); return !m.prevUnknown && m.met === false; })()); }

console.log(fail ? `${fail}/${n} FAIL` : `cases all ${n} passed`);
process.exit(fail ? 1 : 0);
