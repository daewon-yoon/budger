package io.github.daewonyoon.budger;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;

/** 결제/입출금 글인지 가린다. 아니면 버린다(저장·전송하지 않음). 모든 앱 알림을 보되 route()로 1차 분류. */
final class Fin {
    private Fin() {}

    // 금액: 12,000원 / 12000원 / 1.2만원
    private static final Pattern AMT = Pattern.compile("[0-9][0-9,]*\\s*원|[0-9.]+\\s*만\\s*원|[₩￦]\\s?[0-9][0-9,]*|(?:USD|EUR|JPY|CNY|GBP|SGD|HKD|AUD|CAD|THB|VND|TWD|PHP|CHF|NZD|MYR|IDR)\\s?\\$?\\s?[0-9][0-9,]*(?:\\.[0-9]+)?|[0-9][0-9,]*(?:\\.[0-9]+)?\\s?(?:USD|EUR|JPY|CNY|GBP|SGD|HKD|AUD|CAD|THB|VND|TWD|PHP|CHF|NZD|MYR|IDR)(?![A-Z])|[¥￥€£]\\s?[0-9][0-9,]*|[0-9][0-9,]*(?:\\.[0-9]+)?\\s?(?:円|엔|달러|유로)"); // 해외 승인은 외화만 옴 (¥·円도)
    // 돈이 움직였다는 말
    private static final Pattern MOVE = Pattern.compile("승인|결제|취소|입금|출금|이체|송금|충전|환전|수수료|사용|일시불|할부|체크|자동이체|납부|환불|보냈|받았");
    // 카드사·은행·간편결제·지역화폐 이름
    private static final Pattern ORG = Pattern.compile(
        "신한|KB|국민|삼성|현대|롯데|하나|우리|BC|비씨|NH|농협|IBK|기업|씨티|SC|제일|카카오|토스|케이뱅크|새마을|신협|우체국|수협|부산|대구|경남|광주|전북|제주|"
        + "네이버페이|페이코|PAYCO|지역화폐|지역사랑|온누리|서울사랑|인천e음|동백전|여민전|온통대전|대전사랑|대구로|탐나는전|코나아이|경기|카드|은행|Web발신|Pay|pay|페이|월렛|Wallet|wallet|[₩￦]");

    /** 알림 읽기 대상: 카드사·은행·간편결제 앱 + 문자 앱(카드·은행 문자 알림). 문자 권한은 쓰지 않는다. */
    static final Set<String> APPS = new HashSet<>(Arrays.asList(
        "com.shcard.smartpay", "com.shinhancard.smartshinhan", "com.kbcard.cxh.appcard", "com.kbcard.kbkookmincard",
        "kr.co.samsungcard.mpocket", "com.hyundaicard.appcard", "com.lcacApp", "com.lottecard.lcap",
        "com.hanaskcard.paycla", "com.hanacard.app", "com.wooricard.smartapp", "com.wooricard.wpay",
        "kvp.jjy.MispAndroid320", "com.bccard.paybook", "nh.smart.nhallonepay", "nh.smart.card",
        "com.ibk.cardapp", "com.citibank.cardapp",
        "com.kbstar.kbbank", "com.shinhan.sbanking", "com.wooribank.smart.npib", "com.hanabank.ebk.channel.android.hananbank",
        "nh.smart.banking", "com.ibk.android.ionebank", "com.kakaobank.channel", "viva.republica.toss", "com.kbankwith.smartbank",
        "com.naverfin.payapp", "com.nhnent.payapp",
        "com.samsung.android.spay", "com.samsung.android.samsungpay.gear", "com.google.android.apps.walletnfcrel",
        "com.hanaskcard.rocomo.potal", "com.hanacard.hanapay", "com.kakaopay.app", "com.lottemembers.android",
        "com.samsung.android.messaging", "com.google.android.apps.messaging", "com.android.mms", "com.lge.message", "com.android.messaging"
    ));

    /** 앱 이름 단서 (점수 가산용) */
    private static final Pattern APP_NAME = Pattern.compile("(?i)카드|card|pay|페이|월렛|wallet|은행|bank|뱅크|뱅킹|지역화폐|지역사랑|온누리|서울사랑|e음|동백전|여민전|온통대전|탐나는전|모니모|monimo|토스|toss|페이북|쏠|SOL|WON|올원|머니");
    static boolean isFinApp(String pkg, String label) {
        if (APPS.contains(pkg)) return true;
        String p = pkg == null ? "" : pkg.toLowerCase();
        if (p.contains("card") || p.contains("pay") || p.contains("wallet") || p.contains("bank") || p.contains("monimo") || p.contains("toss")) return true;
        return label != null && APP_NAME.matcher(label).find();
    }

    /* ── 모든 알림 1차 라우팅 (폰 안 규칙 점수, 네트워크·AI 없음) ──
       PAY = 결제·입출금으로 확실 → 받은편지함, MAYBE = 애매 → 받은편지함 '확인할 거'(자동 반영 안 함), DROP = 즉시 버림(저장 안 함) */
    static final int DROP = 0, MAYBE = 1, PAY = 2;
    private static final Pattern OTP = Pattern.compile("인증\\s?번호|OTP|비밀번호|보안\\s?코드|본인\\s?확인");
    private static final Pattern AD_HARD = Pattern.compile("\\(광고\\)|\\[광고\\]|광고\\)|수신\\s?거부|무료\\s?거부");
    private static final Pattern AD_SOFT = Pattern.compile("이벤트|추첨|당첨|응모|쿠폰\\s?(받|도착|발급)|신청하세요|최대\\s?[0-9]|사은품|프로모션|특가|혜택을?\\s?받|지금\\s?가입|한정");
    /** 예정·청구 안내: 돈이 아직 안 움직임 */
    private static final Pattern BILL = Pattern.compile("예정\\s?금액|결제\\s?예정|이체\\s?예정|출금\\s?예정|결제일(?!시)|청구\\s?금액|명세서|이용대금|납부\\s?기한|고지서|예정이에요|예정입니다|연체|요청했|요청이|한도|충전하세요|남았어요");
    private static final Pattern PHONE = Pattern.compile("^\\s*(\\+82\\s?)?0?1[016789][-\\s]?[0-9]{3,4}[-\\s]?[0-9]{4}\\s*$");
    private static final Pattern STRONG = Pattern.compile("승인|일시불|할부|누적|잔액|승인번호|결제가?\\s?완료|결제되었|출금|입금|보냈어요|받았어요|체크카드|취소\\s?완료|이용\\s?금액|사용\\s?금액");
    private static final Pattern MASK = Pattern.compile("[0-9]\\*+[0-9]|\\*{2,}[0-9]|\\([0-9]{4}\\)|[0-9]{4}\\*{2,}|[가-힣]\\*[가-힣]");
    private static final Pattern TIME = Pattern.compile("[0-9]{1,2}[/.\\-][0-9]{1,2}\\s*\\(?[월화수목금토일]?\\)?\\s*[0-9]{1,2}:[0-9]{2}");
    /** 사람끼리 대화 앱: 보낸 이(제목)가 카드사·은행·페이가 아니면 크게 깎는다 (친구가 "3만원 보냈어"라고 쓴 글) */
    static final Set<String> CHAT = new HashSet<>(Arrays.asList(
        "com.kakao.talk", "jp.naver.line.android", "org.telegram.messenger", "com.facebook.orca", "com.whatsapp",
        "com.instagram.android", "com.discord", "com.Slack", "com.google.android.gm", "com.microsoft.teams",
        "com.nhn.android.band", "com.kakao.agit", "com.samsung.android.email.provider", "com.nhn.android.mail"));

    /** 알림 아래에 붙는 긴 유의사항(◆·※로 시작하는 줄부터). 여기 적힌 '한도'·'이벤트' 같은 말로 진짜 결제를 버리지 않게 뺀다 */
    private static final Pattern NOTE = Pattern.compile("\\n\\s*[◆※][\\s\\S]*$");
    static String body(String x) {
        String b = NOTE.matcher(x).replaceFirst("");
        return AMT.matcher(b).find() && MOVE.matcher(b).find() ? b : x; // 본문에 결제가 없으면 원문 그대로 본다
    }

    static int route(String pkg, String label, String title, String text) {
        String t = title == null ? "" : title, x = text == null ? "" : text;
        if (AD_HARD.matcher(x).find()) return DROP; // 광고 표시·수신거부는 유의사항 자리에 있어도 광고
        x = body(x);
        String s = (t + " " + x).replace('\n', ' ');
        if (s.length() < 6 || s.length() > 800) return DROP;
        if (!AMT.matcher(s).find() || !MOVE.matcher(s).find()) return DROP;
        if (OTP.matcher(s).find() || AD_HARD.matcher(s).find() || BILL.matcher(s).find()) return DROP;
        int sc = 2;
        if (STRONG.matcher(s).find()) sc += 2;
        if (MASK.matcher(s).find()) sc += 2;
        if (TIME.matcher(s).find()) sc += 1;
        boolean orgHead = ORG.matcher(t + " " + (label == null ? "" : label)).find();
        if (orgHead) sc += 2; else if (ORG.matcher(x).find()) sc += 1;
        if (isFinApp(pkg, label)) sc += 2;
        if (CHAT.contains(pkg) && !ORG.matcher(t).find()) sc -= 4;
        if (AD_SOFT.matcher(s).find()) sc -= 3;
        if (PHONE.matcher(t).find()) sc -= 4; // 개인 번호에서 온 문자
        return sc >= 7 ? PAY : sc >= 4 ? MAYBE : DROP;
    }

    static boolean hasAmount(String t) { return t != null && AMT.matcher(t).find(); }

    static boolean isMoney(String t) {
        if (t == null) return false;
        String s = t.replace('\n', ' ');
        if (s.length() < 6 || s.length() > 600) return false;
        return AMT.matcher(s).find() && MOVE.matcher(s).find() && ORG.matcher(s).find();
    }
}
