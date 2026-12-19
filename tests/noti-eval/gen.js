/* 알림 평가 세트 생성기: 카드·페이·은행·문자·카톡 알림톡의 흔한 형식(근사) + 헷갈리는 비결제 알림.
   실제 사람 알림이 아니라 형식을 흉내 낸 합성 데이터. 사용자가 보낸 실제 캡처(하나Pay·삼성 월렛)는 그대로 포함.
   결과: tests/noti-eval/set.json  [{pkg,label,title,text,pay,t,amt,merchant}] */
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const MER = ['스타벅스 역삼점', '이마트24', 'GS25', 'CU 강남점', '쿠팡', '배달의민족', '올리브영', '다이소', '교촌치킨', '김밥천국', '롯데마트', '무신사', '카카오T', '맥도날드', '투썸플레이스', 'SK주유소', '홈플러스', '파리바게뜨', '메가MGC커피', '포옹남홍대'];
const NAME = ['홍*동', '김*수', '이*영', '박*진'];
const AMT = () => pick([1500, 3200, 4500, 5900, 8900, 12000, 15800, 23000, 34500, 45000, 58000, 120000, 349000]);
const won = (n) => n.toLocaleString('en-US');
const mm = () => `12/${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}`;
const hm = () => `${String(Math.floor(rnd() * 24)).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`;
const acc = () => pick(['누적', '누적이용금액']) + ' ' + won(100000 + Math.floor(rnd() * 900) * 1000) + '원';
const out = [];
const P = (pkg, label, title, text, t, amt, merchant) => out.push({ pkg, label, title, text, pay: true, t, amt, merchant });
const N = (pkg, label, title, text, kind) => out.push({ pkg, label, title, text, pay: false, kind });
const CARDS = [
  ['kr.co.samsungcard.mpocket', '삼성카드', '삼성카드'], ['com.samsung.monimo', '모니모', '삼성카드'], ['com.shcard.smartpay', '신한SOL페이', '신한카드'],
  ['com.kbcard.cxh.appcard', 'KB Pay', 'KB국민카드'], ['com.hyundaicard.appcard', '현대카드', '현대카드'], ['com.lottecard.lcap', '디지로카', '롯데카드'],
  ['com.wooricard.smartapp', '우리WON카드', '우리카드'], ['nh.smart.nhallonepay', 'NH pay', 'NH농협카드'], ['com.bccard.paybook', '페이북', 'BC카드'],
  ['com.hanaskcard.paycla', '하나Pay', '하나카드'], ['com.ibk.cardapp', 'IBK카드', 'IBK기업은행'],
];
for (let k = 0; k < 14; k++) for (const [pkg, label, org] of CARDS) {
  const a = AMT(), m = pick(MER), n = pick(NAME), d = mm(), h = hm();
  const f = k % 7;
  if (f === 0) P(pkg, label, `${org} 승인`, `${n} ${won(a)}원 일시불 ${d} ${h} ${m} ${acc()}`, 'spend', a, m);
  else if (f === 1) P(pkg, label, `${org}(${Math.floor(rnd() * 9)}*${Math.floor(rnd() * 9)}*)승인`, `${n} ${won(a)}원(일시불)${d} ${h} ${m} ${acc()}`, 'spend', a, m);
  else if (f === 2) P(pkg, label, `(결제) ${won(a)}원`, `${m} / 신용(일시불) / ${d.replace('/', '.')} ${h} / ${acc()}`, 'spend', a, m);
  else if (f === 3) P(pkg, label, `${org} 승인취소`, `${n} ${won(a)}원 ${d} ${h} ${m}`, 'refund', a, m);
  else if (f === 4) P(pkg, label, `${org} 체크카드 승인`, `${n} ${won(a)}원 ${d} ${h} ${m} 잔액 ${won(200000 + a)}원`, 'spend', a, m);
  else if (f === 5) P(pkg, label, `${org} 할부 승인`, `${n} ${won(a * 10)}원 3개월 ${d} ${h} ${m}`, 'spend', a * 10, m);
  else P(pkg, label, `[${org}] 결제 완료`, `${won(a)}원 ${m} ${d} ${h}`, 'spend', a, m);
}
// 간편결제·지갑
for (let k = 0; k < 10; k++) {
  const a = AMT(), m = pick(MER);
  P('com.samsung.android.spay', 'Samsung Wallet', `₩${won(a)} 결제 완료`, m, 'spend', a, m);
  P('viva.republica.toss', '토스', '토스뱅크 체크카드', `${won(a)}원 결제 | ${m}`, 'spend', a, m);
  P('com.kakaopay.app', '카카오페이', '카카오페이', `결제 완료 ${won(a)}원 ${m}`, 'spend', a, m);
  P('com.naverfin.payapp', '네이버페이', '네이버페이 결제 완료', `${m}에서 ${won(a)}원 결제했어요`, 'spend', a, m);
  P('com.nhnent.payapp', 'PAYCO', '페이코 결제', `${m} ${won(a)}원 결제 완료`, 'spend', a, m);
}
// 은행 입출금
const BANKS = [['com.kbstar.kbbank', 'KB스타뱅킹', 'KB국민'], ['com.shinhan.sbanking', '신한 SOL뱅크', '신한'], ['com.kakaobank.channel', '카카오뱅크', '카카오뱅크'], ['viva.republica.toss', '토스', '토스뱅크'], ['com.wooribank.smart.npib', '우리WON뱅킹', '우리']];
for (let k = 0; k < 6; k++) for (const [pkg, label, org] of BANKS) {
  const a = pick([50000, 300000, 1200000, 3000000]), who = pick(['김민수', '회사급여', '이영희', '관리비']), d = mm(), h = hm();
  if (k % 3 === 0) P(pkg, label, '입금', `${pick(NAME)}님 ${d} ${h} 입금 ${won(a)}원 잔액 ${won(a + 450000)}원 ${who}`, 'in', a, who);
  else if (k % 3 === 1) P(pkg, label, `${org} 출금`, `${d} ${h} 출금 ${won(a)}원 ${who} 잔액 ${won(900000)}원`, 'out', a, who);
  else P(pkg, label, `${who}님에게 ${won(a)}원을 보냈어요`, `${org} 잔액 ${won(820000)}원`, 'out', a, who);
}
// 문자(Web발신)·카톡 알림톡
for (let k = 0; k < 20; k++) {
  const a = AMT(), m = pick(MER), [, , org] = pick(CARDS), d = mm(), h = hm();
  P('com.samsung.android.messaging', '메시지', '1588' + (1000 + k), `[Web발신]\n${org}(${1000 + k})승인 ${pick(NAME)} ${won(a)}원(일시불)${d} ${h} ${m} ${acc()}`, 'spend', a, m);
  P('com.kakao.talk', '카카오톡', org, `[${org}] ${pick(NAME)}님 ${won(a)}원 일시불 승인 ${d} ${h} ${m} ${acc()}`, 'spend', a, m);
}
// 지역화폐
for (let k = 0; k < 6; k++) { const a = AMT(), m = pick(MER); P('gov.gyeonggi.money', '경기지역화폐', '[경기지역화폐] 결제', `${won(a)}원 결제 완료 (가맹점: ${m}) 잔액 ${won(38000)}원`, 'spend', a, m); }
// 실제 캡처 (사용자)
P('com.hanaskcard.paycla', '하나Pay', '(결제) 30,000원', '포옹남홍대 / 신용(일시불,7*3*) / 12.12 14:45 / 누적이용금액 801,410원', 'spend', 30000, '포옹남홍대');
P('com.samsung.android.spay', '삼성 월렛', '₩30,000 결제 완료', '포옹남 홍대', 'spend', 30000, '포옹남 홍대');

/* ── 결제 아님 (헷갈리는 것 위주) ── */
for (let k = 0; k < 4; k++) for (const [pkg, label, org] of CARDS) {
  N(pkg, label, `(광고)[${org}] 12월 혜택`, `최대 ${pick([3, 5, 10])}만원 캐시백! 결제하면 자동 응모 무료수신거부 080-000-0000`, 'ad');
  N(pkg, label, `[${org}] 이용대금 안내`, `12월 결제 예정 금액 ${won(AMT() * 10)}원 (결제일 25일)`, 'bill');
  if (k < 2) N(pkg, label, `[${org}] 인증번호`, `인증번호 [${100000 + k}] 결제 ${won(AMT())}원 본인확인`, 'otp');
  if (k < 2) N(pkg, label, `${org} 이벤트`, `${pick(MER)}에서 ${won(10000)}원 이상 결제 시 쿠폰 받기`, 'ad');
}
const FRIENDS = ['엄마', '민수', '등산모임', '회사 동기방', '지영'];
for (let k = 0; k < 25; k++) {
  const f = pick(FRIENDS), a = AMT();
  N('com.kakao.talk', '카카오톡', f, pick([`어제 밥값 ${won(a)}원 송금할게`, `용돈 ${won(a)}원 입금했어~`, `회비 ${won(a)}원 이체 부탁해요`, `나 ${won(a)}원 결제했는데 반띵하자`, `${won(a)}원 보냈어 확인해봐`]), 'chat');
}
for (let k = 0; k < 15; k++) {
  const a = AMT();
  N('com.coupang.mobile', '쿠팡', '배송 시작', `주문하신 상품(${won(a)}원)이 배송을 시작했어요`, 'shop');
  N('com.woowahan.baemin', '배달의민족', '주문 접수', `주문이 접수되었어요 ${won(a)}원`, 'shop');
  N('com.kiwoom.heromts', '영웅문', '체결', `삼성전자 10주 ${won(72000)}원 매수 체결`, 'stock');
  N('com.news', '뉴스', '속보', `${pick(CARDS)[2]}, 연회비 ${won(30000)}원 인상 검토`, 'news');
  N('viva.republica.toss', '토스', '행운퀴즈', `정답 맞히고 ${won(1000)}원 받기 이벤트 지금 참여하세요`, 'ad');
  N('com.kbstar.kbbank', 'KB스타뱅킹', '대출 안내', `최대 ${won(50000000)}원 한도 조회 지금 신청하세요`, 'ad');
}
for (let k = 0; k < 10; k++) {
  N('com.kakaopay.app', '카카오페이', '포인트 적립', `${won(500)}원 적립 예정이에요`, 'point');
  N('com.samsung.android.spay', 'Samsung Wallet', '쿠폰 도착', `${pick(MER)} ${won(3000)}원 할인 쿠폰 도착`, 'ad');
  N('com.shinhan.sbanking', '신한 SOL뱅크', '자동이체 예정', `내일 ${won(550000)}원 자동이체 예정이에요 잔액을 확인하세요`, 'bill');
  N('com.google.android.apps.messaging', '메시지', '010-1234-5678', `택배비 ${won(3000)}원 결제 부탁드려요`, 'chat');
}
// 해외 승인 문자(원화 없이 외화만). 원화는 파서 기준 환율로 '약' 금액
{ const FX = require('../../parser.js').FX;
  for (const [cur, v, m] of [['USD', '110.00', 'EXAMPLE,INC'], ['USD', '2,000.00', 'SAMPLELABS'], ['JPY', '3,500', 'LAWSON'], ['EUR', '25.90', 'CAFE PARIS']]) {
    const n = parseFloat(v.replace(/,/g, ''));
    P('com.samsung.android.messaging', '메시지', '1588-8900', `[Web발신]\n삼성${1000 + Math.floor(rnd() * 8999)}해외승인 ${pick(NAME)}\n${cur} ${v}\n${mm()} ${hm()} ${m}`, 'spend', Math.round(n * FX[cur]), m); } }
require('fs').writeFileSync(__dirname + '/set.json', JSON.stringify(out, null, 0));
console.log('set', out.length, 'pay', out.filter((x) => x.pay).length, 'not', out.filter((x) => !x.pay).length);
