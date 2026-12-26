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
// 트래블 카드·외화 지갑 (12-25 실제 형식, 값은 합성): 가게는 (JP) 뒤·사용처 줄, 남은 돈과 유의사항은 읽지 않음
{ const at = new Date(2026, 11, 9, 18, 0);
  const hana = '[하나머니]\n외화 하나머니가 결제됐어요.\n- 결제금액: JPY 1,500\n- 보유잔액: JPY 80,000\n- 사용처: SAMPLE SHOTEN       GIFU          JPN\n- 결제일시(한국시간): 2026/12/03 15:54\n- 해외 가맹점 이용수수료 USD 0.67을 아꼈어요!\n\n\n◆ 매입된 금액 간 차액이 발생할 경우 추가출금이 발생되고, 특별한도 신청여부와 관계없이 200만원 초과금액이 출금될 수 있어요.\n\n[추가 출금/환급 예시]\n1. 여행 관련 해외 가맹점(항공, 호텔)';
  const sol = '[메시지]\n1544-0000\n[Web발신]\n알림\nSOL트래블해외승인 12/03 15:17\nJPY 1,200 잔액JPY0 (JP)SAMPLE SHOTEN';
  const sol2 = 'SOL트래블해외승인 12/03 13:32\nJPY 9,000 잔액JPY500\n(JP)SAMPLEYAKINIKU';
  for (const [txt, push, want] of [[hana, true, 'spend:JPY 1500:SAMPLE SHOTEN:하나:2026-12-03 15:54'], [sol, true, 'spend:JPY 1200:SAMPLE SHOTEN:신한:2026-12-03 15:17'], [sol2, false, 'spend:JPY 9000:SAMPLEYAKINIKU:신한:2026-12-03 13:32'], [sol2.replace('해외승인', '해외승인취소'), false, 'refund:JPY 9000:SAMPLEYAKINIKU:신한:2026-12-03 13:32']]) {
    const r = parseMessages(txt, at, push ? { push: true } : {}); const x = r[0];
    const got = r.length === 1 ? `${x.t}:${x.fx && x.fx.cur} ${x.fx && x.fx.amt}:${x.merchant}:${x.issuer}:${x.date} ${x.time}` : `${r.length}건`;
    if (got !== want) { fail++; console.log('FAIL travel card', got, '!=', want); } } }
// 카드 문자([Web발신]) 사이에 머리표 없는 은행 문자가 붙어 와도 하나씩 (12-20 가짜 데이터 테스트)
{ const mix = parseMessages('[Web발신]\n신한카드(1234)승인 홍*동 12,300원(일시불)12/18 13:20 스타벅스강남 누적1,234,000원\n우리 12/01 09:00\n110-***-123456\n출금 650,000\n월세 홍길동\n잔액 1,234,000\n[Web발신]\nKB국민카드1234승인\n홍*동\n17,000원 일시불\n12/17 19:02\n넷플릭스\n누적123,456원\nKB국민 12/25 09:10 123456**789 입금 3,500,000 급여 잔액4,000,000\n하나 12/10 10:00 출금 420,000 현대캐피탈 잔액 2,000,000', now);
  const got = mix.map((r) => `${r.t}:${r.amt}:${r.issuer}`).join(' ');
  if (got !== 'spend:12300:신한 out:650000:우리 spend:17000:KB국민 in:3500000:KB국민 out:420000:하나') { fail++; console.log('FAIL mixed paste', got); } }
// 앱 푸시 알림 (안드로이드가 "[앱 이름]" 줄을 붙여 줌): 카드사 앱·지갑 앱
{ const at = new Date(2026, 11, 12, 14, 45, 40);
  const h = parseMessages('[하나Pay]\n(결제) 30,000원\n포옹남홍대 / 신용(일시불,7*3*) / 12.12 14:45 / 누적이용금액 801,410원', at, { push: true })[0];
  if (!h || h.amt !== 30000 || h.merchant !== '포옹남홍대' || h.issuer !== '하나' || h.time !== '14:45' || h.t !== 'spend') { fail++; console.log('FAIL hana push', JSON.stringify(h)); }
  const w = parseMessages('[삼성 월렛]\n₩30,000 결제 완료\n포옹남 홍대', at, { push: true })[0];
  if (!w || w.amt !== 30000 || w.merchant !== '포옹남 홍대' || !w.wallet || w.issuer || w.time !== '14:45' || w.confidence < 0.8) { fail++; console.log('FAIL wallet push', JSON.stringify(w)); }
  if (!require('../core.js').isDuplicate(w, [h])) { fail++; console.log('FAIL hana+wallet dup'); }
  const bill = parseMessages('[하나Pay]\n지방세입 전자고지\n2026년 자동차세(자동차) 납세 고지서 123,000원', at, { push: true });
  if (bill.length) { fail++; console.log('FAIL bill should skip'); }
}
// 여러 카드사·페이 앱 푸시 (흔한 형식 근사, 실제 문구는 사용자 캡처로 계속 보강)
{ const at = new Date(2026, 11, 12, 15, 0, 0);
  const P = [['모니모', '삼성카드 승인\n홍*동 30,000원 일시불 12/12 14:45 스타벅스 누적 512,300원', 30000, '스타벅스', '삼성'],
    ['KB Pay', 'KB국민카드 승인\n1234 홍*동님 45,000원 일시불 12/12 19:20 이마트', 45000, '이마트', 'KB국민'],
    ['NH pay', 'NH카드 승인\n홍*동 7,000원 체크 12/12 09:00 스타벅스 잔액 320,000원', 7000, '스타벅스', 'NH농협'],
    ['토스', '토스뱅크 체크카드\n12,000원 결제 | GS25 역삼점', 12000, 'GS25 역삼점', null],
    ['카카오페이', '카카오페이\n결제 완료 5,000원 이디야커피', 5000, '이디야커피', null],
    ['카카오톡', '신한카드\n[신한카드] 홍*동님 32,000원 일시불 승인 12/12 19:00 교촌치킨 누적 520,000원', 32000, '교촌치킨', '신한'],
    ['KB스타뱅킹', '입금\n홍*동님 12/12 10:00 입금 3,000,000원 잔액 3,450,000원 급여', 3000000, '급여', 'KB국민']];
  for (const [app, body, amt, mer, iss] of P) { const r = parseMessages(`[${app}]\n${body}`, at, { push: true })[0];
    if (!r || r.amt !== amt || r.merchant !== mer || (iss && r.issuer !== iss)) { fail++; console.log('FAIL push ' + app, JSON.stringify(r)); } }
}
// 해외 승인: 외화 숫자를 원으로 읽지 않고, 기준 환율로 '약' 원화 + fx
{ const F = [['[Web발신]\n삼성1111해외승인 홍*동\nUSD 110.00\n12/04 22:19 EXAMPLE,INC', 'USD', 110, 'EXAMPLE,INC'],
    ['[Web발신]\n삼성2222해외승인 홍*동\nUSD 2,000.00\n12/08 18:41 SAMPLESHOPLABS', 'USD', 2000, 'SAMPLESHOPLABS'],
    ['[Web발신]\n신한카드(3333)해외승인 홍*동 JPY 3,500 12/01 10:00 LAWSON', 'JPY', 3500, 'LAWSON'],
    ['SAMPLEYAKINIKU\nJPY 9,120 해외승인 홍*동\n나무 롯데카드 1*2* 일시불\n12/03 22:26 ', 'JPY', 9120, 'SAMPLEYAKINIKU'], // 가게 먼저·머리표 없음
    ['[Web발신]\n현대카드 해외승인 홍*동 25.90 EUR 12/02 09:10 CAFE PARIS', 'EUR', 25.9, null]];
  for (const [txt, cur, a, mer] of F) { const r = parseMessages(txt, now)[0];
    const want = Math.round(a * require('../parser.js').FX[cur]);
    if (!r || !r.fx || r.fx.cur !== cur || r.fx.amt !== a || r.amt !== want || r.confidence > 0.6 || (mer && r.merchant !== mer)) { fail++; console.log('FAIL fx', cur, JSON.stringify(r)); } }
  const k = parseMessages('[Web발신]\n삼성1111승인 홍*동\n12,000원 일시불\n12/08 18:41 GS25', now)[0];
  if (!k || k.fx || k.amt !== 12000) { fail++; console.log('FAIL krw not fx', JSON.stringify(k)); } }
// 해외 일반 규칙(문구는 가상, 카드사별 규칙이 아니라 어느 문구든 통하는 것만 본다)
{ const at = new Date(2026, 11, 15, 12, 0); const one = (x) => parseMessages(x, at, { push: true })[0];
  const C = [
    // 기호·말로 쓴 엔화
    ['[Web발신]\n신한카드 승인 홍*동 ¥1,280 12/15 10:12 LAWSON', (r) => r.fx && r.fx.cur === 'JPY' && r.fx.amt === 1280 && r.merchant === 'LAWSON'],
    ['[Web발신]\n삼성카드 승인 1,280円 12/15 11:00 FAMILYMART', (r) => r.fx && r.fx.cur === 'JPY' && r.merchant === 'FAMILYMART'],
    // 외화 금액이 가게 이름으로 새지 않음 (· 로 이은 한 줄)
    ['[페이앱]\n외화 결제\nJPY 1,280 결제 · SAMPLE MART · 잔액 JPY 9,404', (r) => r.t === 'spend' && r.merchant === 'SAMPLE MART' && r.fx.amt === 1280],
    ['[페이앱]\n(해외결제) USD 12.50\nSAMPLE CAFE\n체크(1*2*)\n12.15 10:12', (r) => r.merchant === 'SAMPLE CAFE' && r.cardType === 'check'],
    // 충전·환전은 쓴 돈이 아님
    ['[페이앱]\n지갑 충전 완료\n100,000원 → JPY 10,684 충전했어요', (r) => r.t === 'xfer' && r.amt === 100000],
    ['[페이앱]\n환전 완료\nUSD 70.00 (100,000원)', (r) => r.t === 'xfer'],
    ['GS칼텍스 충전소 55,000원 승인 신한카드 12/15 10:00', (r) => r.t === 'spend'],
    // 원화 확정 안내 = 원래 외화 기록 고치기
    ['[카드앱]\n해외이용 원화 확정\nSAMPLE RAMEN JPY 2,360 → 22,210원 (수수료 포함) 청구 예정', (r) => r.fxSettle && r.fxSettle.cur === 'JPY' && r.fxSettle.amt === 2360 && r.amt === 22210 && r.merchant === 'SAMPLE RAMEN'],
  ];
  for (const [x, ok] of C) { const r = one(x); if (!r || !ok(r)) { fail++; console.log('FAIL overseas', x.split('\n')[1], JSON.stringify(r)); } }
}
// 한자·가나 가게 이름(전부 가상): 어느 문구든 이름만 남고, 결제 상태만 적은 줄은 가게가 아님
for (const [x, want] of [['[네이버페이]\n결제 완료\n結び亭에서 1,234 JPY 결제했어요', '結び亭'], ['[네이버페이]\n결제가 완료되었습니다\n結び亭\n1,234 JPY', '結び亭'], ['[네이버페이]\n結び亭 1,234円 결제완료', '結び亭'],
  ['[네이버]\nNpay 결제완료\n結び亭 | 1,234 JPY', '結び亭'], ['[카카오페이]\nサンプル 商店에서 12,300원 결제', 'サンプル 商店'], ['[네이버페이]\n샘플국수 강남점 4,500원 결제완료', '샘플국수 강남점']]) {
  const r = parseMessages(x, new Date(2026, 11, 26, 11, 0), { push: true })[0]; if (!r || r.merchant !== want || !/페이/.test(r.issuer)) { fail++; console.log('FAIL cjk', x.replace(/\n/g, ' / '), r && r.merchant, r && r.issuer); }
}
console.log(fail ? `${fail} failed` : 'all passed', cases.length + 2);
process.exit(fail ? 1 : 0);
