package io.github.daewonyoon.budger;
public class FinTest {
  static int fail = 0;
  static void c(int want, String pkg, String label, String title, String text) {
    int g = Fin.route(pkg, label, title, text);
    String n = new String[]{"DROP","MAYBE","PAY"}[g];
    if (g != want) { fail++; System.out.println("FAIL " + n + " want " + want + " :: " + label + " | " + title + " | " + text.replace('\n',' ')); }
    else System.out.println("ok   " + n + " :: " + label);
  }
  public static void main(String[] a) {
    // 결제 (실제: 사용자 스크린샷)
    c(2, "com.hanaskcard.paycla", "하나Pay", "(결제) 30,000원", "스타벅스\n신용(일시불)\n12.12 14:45\n누적 1,234,000원");
    c(2, "com.samsung.android.spay", "Samsung Wallet", "₩30,000 결제 완료", "스타벅스");
    // 결제 (흔한 형식 근사)
    c(2, "com.samsung.monimo", "모니모", "삼성카드 승인", "홍*동 30,000원 일시불 12/12 14:45 스타벅스 누적 512,300원");
    c(2, "com.shinhan.sbanking", "신한 SOL뱅크", "신한카드(1*2*)승인", "홍*동 12,500원(일시불)12/12 12:03 김밥천국 누적1,203,500원");
    c(2, "com.kbcard.cxh.appcard", "KB Pay", "KB국민카드 승인", "1234 홍*동님 45,000원 일시불 12/12 19:20 이마트");
    c(2, "com.hyundaicard.appcard", "현대카드", "현대카드 승인", "홍*동 8,900원 일시불 12/12 08:10 GS25");
    c(2, "com.lottecard.lcap", "롯데카드", "롯데카드 승인 일시불", "23,000원 12/12 13:30 쿠팡");
    c(2, "com.wooricard.smartapp", "우리WON카드", "[우리카드] 승인", "12,000원 일시불 12/12 18:00 올리브영");
    c(2, "nh.smart.nhallonepay", "NH pay", "NH카드 승인", "홍*동 7,000원 체크 12/12 09:00 스타벅스 잔액 320,000원");
    c(2, "com.bccard.paybook", "페이북", "BC카드 승인", "15,000원 일시불 12/12 20:00 배달의민족");
    c(2, "viva.republica.toss", "토스", "토스뱅크 체크카드", "12,000원 결제 | GS25 역삼점");
    c(2, "com.kakaopay.app", "카카오페이", "카카오페이", "결제 완료 5,000원 이디야커피");
    c(2, "com.naverfin.payapp", "네이버페이", "네이버페이 결제", "23,900원 결제가 완료되었어요");
    c(2, "com.kakao.talk", "카카오톡", "신한카드", "[신한카드] 홍*동님 32,000원 일시불 승인 12/12 19:00 교촌치킨 누적 520,000원");
    c(2, "com.google.android.apps.messaging", "메시지", "15447200", "[Web발신]\n신한카드(1234)승인 홍*동 4,500원(일시불)12/12 08:30 스타벅스 누적1,234,500원");
    c(2, "com.kbstar.kbbank", "KB스타뱅킹", "입금", "홍*동님 12/12 10:00 입금 3,000,000원 잔액 3,450,000원 급여");
    // 지역화폐 앱: 카드사 이름이 없어 버려지던 것 (12-26, 합성)
    c(2, "gov.sample.local", "여민전", "여민전", "9,000원 결제 완료\n샘플정육점");
    c(2, "gov.sample.local", "인천e음", "인천e음", "100,000원 충전 완료\n잔액 107,000원");
    c(1, "com.coupang.mobile", "쿠팡", "결제가 완료되었습니다", "주문하신 상품 결제금액 23,000원");
    // 해외승인 문자: 원화 없이 외화만, 가게 이름이 먼저 (앱 28번 아래는 여기서 버렸음)
    c(2, "com.samsung.android.messaging", "메시지", "1588-8100", "SAMPLEYAKINIKU\nJPY 9,120 해외승인 홍*동\n나무 롯데카드 1*2* 일시불\n12/03 22:26");
    // 트래블 카드·외화 지갑 (12-25 실제 형식, 값은 합성). 유의사항의 '한도'·'결제일시'의 '결제일'에 걸려 버려졌음
    c(2, "com.sample.hanamoney", "하나머니", "외화 하나머니가 결제됐어요.", "- 결제금액: JPY 1,500\n- 보유잔액: JPY 80,000\n- 사용처: SAMPLE SHOTEN       GIFU          JPN\n- 결제일시(한국시간): 2026/12/03 15:54\n\n◆ 매입된 금액 간 차액이 발생할 경우 추가출금이 발생되고, 특별한도 신청여부와 관계없이 200만원 초과금액이 출금될 수 있어요.");
    c(2, "com.samsung.android.messaging", "메시지", "1544-0000", "[Web발신]\n알림\nSOL트래블해외승인 12/03 15:17\nJPY 1,200 잔액JPY0 (JP)SAMPLE SHOTEN");
    c(0, "com.sampleshop", "샘플카드", "카드 결제일 안내", "이번 달 결제일은 14일, 결제 금액 300,000원");
    c(0, "com.sampleshop", "샘플페이", "페이 소식", "3,000원 결제하면 적립\n※ 수신거부 080");
    // 버림
    c(0, "com.kakao.talk", "카카오톡", "엄마", "용돈 10만원 입금했어~");
    c(0, "com.kakao.talk", "카카오톡", "민수", "어제 밥값 15,000원 송금할게");
    c(0, "com.hyundaicard.appcard", "현대카드", "(광고)[현대카드] 12월 이벤트", "최대 3만원 캐시백! 지금 신청하세요 수신거부 080");
    c(0, "com.shinhan.sbanking", "신한 SOL뱅크", "인증번호", "[신한은행] 인증번호 123456 결제 30,000원");
    c(0, "com.sampleshop", "샵", "특가 알림", "오늘만 특가 9,900원 결제 시 쿠폰 받기");
    c(0, "com.news", "뉴스", "삼성카드 연회비", "삼성카드, 연회비 3만원 인상 검토");
    c(0, "com.woowahan.baemin", "배달의민족", "주문 접수", "주문이 접수되었어요 18,000원");
    c(0, "com.stock", "증권", "체결", "삼성전자 10주 72,000원 매수 체결");
    System.out.println(fail == 0 ? "ALL OK" : fail + " FAIL"); System.exit(fail);
  }
}
