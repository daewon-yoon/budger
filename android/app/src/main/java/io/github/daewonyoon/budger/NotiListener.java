package io.github.daewonyoon.budger;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/** 모든 앱 알림을 보되, 폰 안 규칙(Fin.route)으로 결제·입출금만 남기고 나머지는 바로 버린다. */
public class NotiListener extends NotificationListenerService {
    /** 알림을 보낸 앱 이름. 알림에 실려 오는 앱 정보를 먼저 써서 패키지 조회 권한이 필요 없게 한다 */
    private String appLabel(StatusBarNotification sbn) {
        android.content.pm.PackageManager pm = getPackageManager();
        try {
            Notification n = sbn.getNotification();
            android.content.pm.ApplicationInfo ai = n != null ? n.extras.getParcelable("android.appInfo") : null;
            if (ai != null) return pm.getApplicationLabel(ai).toString();
        } catch (Exception ignored) {}
        try { return pm.getApplicationLabel(pm.getApplicationInfo(sbn.getPackageName(), 0)).toString(); }
        catch (Exception e) { return ""; }
    }

    @Override public void onListenerConnected() { Inbox.seen(this, false); }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        String pkg = sbn.getPackageName();
        if (pkg == null || pkg.equals(getPackageName()) || pkg.equals("android") || pkg.startsWith("com.android.systemui")) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0 || (n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;
        Bundle e = n.extras;
        CharSequence title = e.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence big = e.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence text = big != null ? big : e.getCharSequence(Notification.EXTRA_TEXT);
        String tt = title != null ? title.toString() : "", tx = text != null ? text.toString() : "";
        if ((tt + tx).trim().isEmpty()) return;
        // 모든 앱 알림을 폰 안 규칙으로 1차 분류 → 결제 아니면 여기서 버림(저장·전송 없음)
        String label = appLabel(sbn);
        int grade = Fin.route(pkg, label, tt, tx);
        String body = ((tt.isEmpty() ? "" : tt + "\n") + tx).trim();
        Inbox.seen(this, grade != Fin.DROP);
        if (grade == Fin.DROP) {
            // 금액이 있는데 버린 알림만 점검용으로 하루 보관 (이 폰 안, 앱 이름 포함)
            if (Fin.hasAmount(tt + " " + tx)) Inbox.dropped(this, (label != null && !label.isEmpty() ? "[" + label + "]\n" : "") + body, grade);
            return;
        }
        // 앱 이름을 첫 줄에: 카드사를 알아보고(하나Pay → 하나), 지갑(삼성 월렛)은 카드사 모름으로 둔다
        String s = (label != null && !label.isEmpty() ? "[" + label + "]\n" : "") + body;
        Inbox.add(this, s, grade == Fin.PAY ? "noti" : "noti-maybe", System.currentTimeMillis(), Exp.wifiHashes(this));
        Exp.onPayNoti(this, pkg, label); // 결제·애매 둘 다(애매도 실제 결제일 수 있음)
        MainActivity.poke();
    }
}
