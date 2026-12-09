const { parseMessages } = require('../parser.js');
const now = new Date(2026, 11, 9, 18, 0);
const cases = [
  ['[Web발신]\n신한카드(1234)승인 홍*동 12,500원(일시불)12/09 13:20 스타벅스강남 누적1,234,000원', {t:'spend',amt:12500,merchant:'스타벅스강남',issuer:'신한',date:'2026-12-09',time:'13:20'}],
  ['[Web발신]\nKB국민카드1234승인\n홍*동\n4,500원 일시불\n12/09 08:31\nGS25역삼점\n누적123,456원', {t:'spend',amt:4500,merchant:'GS25역삼점',issuer:'KB국민'}],
  ['[Web발신]\n현대카드 M 승인\n홍*동\n35,000원 일시불\n12/08 19:02\n쿠팡\n누적1,035,000원', {t:'spend',amt:35000,merchant:'쿠팡',date:'2026-12-08'}],
  ['[Web발신]\n삼성카드 승인취소 1234 12,000원 12/07 12:30 김밥천국', {t:'refund',amt:12000,merchant:'김밥천국'}],
  ['[KB]12/09 09:00\n123456**789\n홍길동\n입금\n2,000,000\n잔액3,500,000', {t:'in',amt:2000000,merchant:'홍길동'}],
  ['신한 12/09 10:11\n110-***-123456\n출금   50,000\n잔액  1,200,000\n 관리비', {t:'out',amt:50000}],
  ['[경기지역화폐] 12,000원 결제 완료 (가맹점: 행복식당) 잔액 38,000원', {t:'spend',amt:12000,merchant:'행복식당',local:true}],
  ['온누리상품권 50,000원 충전 완료. 잔액 70,000원', {t:'charge',amt:50000,local:true}],
  ['김민지님에게 30,000원을 보냈어요', {t:'out',amt:30000,merchant:'김민지'}],
  ['[Web발신]\n롯데카드 승인 홍*동 120,000원 3개월 12/05 20:10 하이마트 누적500,000원', {t:'spend',amt:120000,merchant:'하이마트'}],
  ['[Web발신]\nNH농협카드 승인 홍*동 8,900원 12/31 23:10 CU 누적1원', {t:'spend',amt:8900,date:'2025-12-31'}],
];
let fail = 0;
for (const [txt, exp] of cases) {
  const r = parseMessages(txt, now)[0];
  const bad = !r ? ['null'] : Object.entries(exp).filter(([k, v]) => r[k] !== v).map(([k, v]) => `${k}: got ${JSON.stringify(r[k])} want ${JSON.stringify(v)}`);
  if (bad.length) { fail++; console.log('FAIL', JSON.stringify(txt.slice(0, 40)), bad.join('; ')); }
}
const multi = parseMessages(cases.slice(0, 3).map(c => c[0]).join('\n'), now);
if (multi.length !== 3) { fail++; console.log('FAIL multi split', multi.length); }
const blank = parseMessages('스타벅스 4,500원 결제\n\n[KB]12/09 입금 300,000 엄마', now);
if (blank.length !== 2) { fail++; console.log('FAIL blank split', blank.length); }
console.log(fail ? `${fail} failed` : 'all passed', cases.length + 2);
process.exit(fail ? 1 : 0);
