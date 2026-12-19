package io.github.daewonyoon.budger;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.Telephony;
import android.telephony.SmsMessage;

/** 카드·은행 문자 (사용자가 '문자도 읽기'를 켰을 때만). Fin.isMoney를 통과한 문자만 폰 안 상자에 담고, 나머지는 읽고 바로 버린다. */
public class SmsIn extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(i.getAction())) return;
        SmsMessage[] ms = Telephony.Sms.Intents.getMessagesFromIntent(i);
        if (ms == null || ms.length == 0) return;
        StringBuilder b = new StringBuilder();
        for (SmsMessage m : ms) if (m != null && m.getMessageBody() != null) b.append(m.getMessageBody());
        String body = b.toString().trim();
        if (!Fin.isMoney(body)) return;
        Inbox.add(c, body, "sms", ms[0].getTimestampMillis());
        Inbox.seen(c, true);
        MainActivity.poke();
    }

    /** 켤 때 한 번: 지난 92일 받은 문자 중 금융 문자만 가져온다 (최대 600건). 몇 건 담았는지 돌려준다 */
    static int backfill(Context c) {
        int n = 0;
        long from = System.currentTimeMillis() - 92L * 86_400_000L;
        try (Cursor cur = c.getContentResolver().query(Uri.parse("content://sms/inbox"), new String[] { "body", "date" },
                "date > ?", new String[] { String.valueOf(from) }, "date ASC")) {
            if (cur == null) return 0;
            while (cur.moveToNext() && n < 600) {
                String body = cur.getString(0); long at = cur.getLong(1);
                if (body == null || !Fin.isMoney(body)) continue;
                Inbox.add(c, body.trim(), "sms", at); n++;
            }
        } catch (Exception ignored) {}
        return n;
    }
}
