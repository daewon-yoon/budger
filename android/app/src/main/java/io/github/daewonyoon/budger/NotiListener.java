package io.github.daewonyoon.budger;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/** 카드사·은행·간편결제 앱 알림만 본다. 금융 글이 아니면 버린다. */
public class NotiListener extends NotificationListenerService {
    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || !Fin.APPS.contains(sbn.getPackageName())) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        Bundle e = n.extras;
        CharSequence title = e.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence big = e.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence text = big != null ? big : e.getCharSequence(Notification.EXTRA_TEXT);
        String s = ((title != null ? title + "\n" : "") + (text != null ? text : "")).trim();
        Inbox.add(this, s, "noti");
        MainActivity.poke();
    }
}
