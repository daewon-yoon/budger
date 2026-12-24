package io.github.daewonyoon.budger;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** 미리 알림(몸 리듬): 웹앱이 셈한 날짜 목록을 이 폰 안에만 두고, 때가 되면 조용한 말로 알린다. 서버로 보내지 않는다. */
public class Remind extends BroadcastReceiver {
    private static final String P = "remind", FIRE = "io.github.daewonyoon.budger.REMIND";
    private static final long LATE = 12 * 3600_000L; // 폰이 꺼져 있었으면 12시간 안의 것만 늦게라도

    /** items = [{at: 시각(ms), t: 제목, s: 내용}]. 부를 때마다 전부 새것으로 바꾼다. 빈 목록이면 끔 */
    static synchronized void set(Context c, String items) {
        JSONArray a; try { a = new JSONArray(items); } catch (Exception e) { return; }
        JSONArray keep = new JSONArray(); long now = System.currentTimeMillis();
        for (int i = 0; i < a.length() && keep.length() < 12; i++) { JSONObject o = a.optJSONObject(i); if (o != null && o.optLong("at") > now) keep.put(o); }
        store(c, keep); arm(c, keep);
    }

    private static void store(Context c, JSONArray a) { c.getSharedPreferences(P, Context.MODE_PRIVATE).edit().putString("items", a.toString()).apply(); }

    /** 가장 가까운 것 하나만 걸어 둔다. 정확한 시각이 아니어도 되므로 따로 권한이 필요 없는 알람 */
    private static void arm(Context c, JSONArray a) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent pi = PendingIntent.getBroadcast(c, 31, new Intent(c, Remind.class).setAction(FIRE), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        long next = Long.MAX_VALUE;
        for (int i = 0; i < a.length(); i++) next = Math.min(next, a.optJSONObject(i).optLong("at"));
        if (next != Long.MAX_VALUE) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
    }

    /** 알람이 울렸거나, 폰을 다시 켰거나(알람이 지워짐), 앱이 업데이트됐을 때 */
    @Override public void onReceive(Context c, Intent i) {
        String act = i == null ? null : i.getAction();
        if (!FIRE.equals(act) && !Intent.ACTION_BOOT_COMPLETED.equals(act) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(act)) return;
        synchronized (Remind.class) {
            JSONArray a; try { a = new JSONArray(c.getSharedPreferences(P, Context.MODE_PRIVATE).getString("items", "[]")); } catch (Exception e) { return; }
            JSONArray left = new JSONArray(); long now = System.currentTimeMillis();
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.optJSONObject(k); if (o == null) continue;
                long at = o.optLong("at");
                if (at > now + 60_000L) left.put(o); else if (now - at < LATE) post(c, o.optString("t"), o.optString("s"));
            }
            store(c, left); arm(c, left);
        }
    }

    private static void post(Context c, String title, String text) {
        if (Build.VERSION.SDK_INT >= 33 && !Exp.has(c, android.Manifest.permission.POST_NOTIFICATIONS)) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("remind", "미리 알림", NotificationManager.IMPORTANCE_DEFAULT));
        Intent open = new Intent(c, MainActivity.class).putExtra("open", "cycle").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        nm.notify(32, new Notification.Builder(c, "remind").setSmallIcon(R.mipmap.ic_launcher).setContentTitle(title).setContentText(text).setAutoCancel(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentIntent(PendingIntent.getActivity(c, 33, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
    }
}
