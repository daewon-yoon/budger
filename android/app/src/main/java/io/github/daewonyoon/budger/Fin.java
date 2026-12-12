package io.github.daewonyoon.budger;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;

/** 카드·은행 결제/입출금 글인지 가린다. 아니면 버린다(저장·전송하지 않음). */
final class Fin {
    private Fin() {}

    // 금액: 12,000원 / 12000원 / 1.2만원
    private static final Pattern AMT = Pattern.compile("[0-9][0-9,]*\\s*원|[0-9.]+\\s*만\\s*원|[₩￦]\\s?[0-9][0-9,]*");
    // 돈이 움직였다는 말
    private static final Pattern MOVE = Pattern.compile("승인|결제|취소|입금|출금|이체|송금|충전|사용|일시불|할부|체크|자동이체|납부|환불");
    // 카드사·은행·간편결제·지역화폐 이름
    private static final Pattern ORG = Pattern.compile(
        "신한|KB|국민|삼성|현대|롯데|하나|우리|BC|비씨|NH|농협|IBK|기업|씨티|SC|제일|카카오|토스|케이뱅크|새마을|신협|우체국|수협|부산|대구|경남|광주|전북|제주|"
        + "네이버페이|페이코|PAYCO|지역화폐|온누리|서울사랑|인천e음|동백전|경기|카드|은행|Web발신|Pay|pay|페이|월렛|Wallet|wallet|[₩￦]");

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

    /** 목록에 없는 앱이라도 이름이 카드·은행·페이·월렛이면 본다 (글은 isMoney로 한 번 더 거름) */
    private static final Pattern APP_NAME = Pattern.compile("(?i)카드|card|pay|페이|월렛|wallet|은행|bank|뱅크|뱅킹|지역화폐");
    static boolean isFinApp(String pkg, String label) {
        if (APPS.contains(pkg)) return true;
        String p = pkg == null ? "" : pkg.toLowerCase();
        if (p.contains("card") || p.contains("pay") || p.contains("wallet") || p.contains("bank")) return true;
        return label != null && APP_NAME.matcher(label).find();
    }

    static boolean isMoney(String t) {
        if (t == null) return false;
        String s = t.replace('\n', ' ');
        if (s.length() < 6 || s.length() > 600) return false;
        return AMT.matcher(s).find() && MOVE.matcher(s).find() && ORG.matcher(s).find();
    }
}
