package io.github.daewonyoon.budger;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/** 카드사·은행·간편결제 앱 알림만 본다. 금융 글이 아니면 버린다. */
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

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        String pkg = sbn.getPackageName();
        String label = appLabel(sbn);
        if (!Fin.isFinApp(pkg, label)) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        Bundle e = n.extras;
        CharSequence title = e.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence big = e.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence text = big != null ? big : e.getCharSequence(Notification.EXTRA_TEXT);
        String body = ((title != null ? title + "\n" : "") + (text != null ? text : "")).trim();
        if (body.isEmpty()) return;
        // 앱 이름을 첫 줄에: 카드사를 알아보고(하나Pay → 하나), 지갑(삼성 월렛)은 카드사 모름으로 둔다
        String s = (label != null && !label.isEmpty() ? "[" + label + "]\n" : "") + body;
        Inbox.add(this, s, "noti");
        MainActivity.poke();
    }
}
