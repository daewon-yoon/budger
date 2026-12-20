package io.github.daewonyoon.budger;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

/** 가게 지문 + 단골 지오펜스 (숨은 실험 스위치를 켠 직접 받는 APK만).
 *  결제 알림 순간의 단서(와이파이·기지국·위치)를 이 폰 안에만 남기고, 웹 쪽이 정한 단골 가게(최대 20곳)에 지오펜스를 건다.
 *  머무르면 조용한 알림으로 "여기선 ○○", 그 뒤 10분 안에 결제 앱이 열리면 한 번 더 알린다.
 *  좌표·지문은 폰 밖으로 안 나간다. 실험 기록(Exp.log)엔 발화·지연 같은 숫자만. */
final class Shop {
    private static final String P = "budger_shop";
    private Shop() {}

    /** 결제 순간 단서 묶음: wf(와이파이 해시·세기)는 위치 권한만 있으면, 기지국·위치는 실험 스위치를 켠 경우만 */
    static String clues(Context c) {
        JSONObject o = new JSONObject();
        try {
            o.put("wf", new JSONArray(Exp.wifiHashes(c)));
            if (Exp.on(c) && Exp.has(c, android.Manifest.permission.ACCESS_FINE_LOCATION)) {
                o.put("cell", cells(c));
                Location l = lastLoc(c);
                if (l != null && System.currentTimeMillis() - l.getTime() < 10 * 60_000L)
                    o.put("loc", new JSONArray().put(l.getLatitude()).put(l.getLongitude()).put(Math.round(l.getAccuracy())));
            }
        } catch (Throwable ignored) {}
        return o.toString();
    }

    static JSONArray cells(Context c) {
        JSONArray a = new JSONArray();
        if (Build.VERSION.SDK_INT < 30) return a;
        try {
            android.telephony.TelephonyManager tm = (android.telephony.TelephonyManager) c.getSystemService(Context.TELEPHONY_SERVICE);
            java.util.List<android.telephony.CellInfo> cs = tm.getAllCellInfo(); if (cs == null) return a;
            String salt = c.getSharedPreferences("budger_exp", Context.MODE_PRIVATE).getString("salt", "s");
            java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
            for (android.telephony.CellInfo ci : cs) {
                if (a.length() >= 6) break;
                String id = ci.getCellIdentity().toString().replaceAll("mAlpha\\w*=[^ ]*", "");
                byte[] h = md.digest((salt + id).getBytes("UTF-8"));
                StringBuilder sb = new StringBuilder(); for (int i = 0; i < 6; i++) sb.append(String.format("%02x", h[i]));
                a.put(new JSONArray().put(sb.toString()).put(ci.getCellSignalStrength().getDbm()));
            }
        } catch (Throwable ignored) {}
        return a;
    }

    static Location lastLoc(Context c) {
        try {
            LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
            Location best = null;
            for (String p : lm.getProviders(true)) { Location l = lm.getLastKnownLocation(p); if (l != null && (best == null || l.getTime() > best.getTime())) best = l; }
            return best;
        } catch (SecurityException e) { return null; }
    }

    /** 웹이 고른 단골: [{id,name,lat,lng,r,tip}] → 지오펜스(머무름 60초). 빈 배열이면 모두 해제 */
    static void setFences(Context c, String json) {
        try {
            JSONArray in = new JSONArray(json == null ? "[]" : json);
            c.getSharedPreferences(P, Context.MODE_PRIVATE).edit().putString("fences", in.toString()).apply();
            com.google.android.gms.location.GeofencingClient gc = com.google.android.gms.location.LocationServices.getGeofencingClient(c);
            gc.removeGeofences(pi(c));
            if (!Exp.on(c) || in.length() == 0 || !Exp.has(c, android.Manifest.permission.ACCESS_FINE_LOCATION)) return;
            com.google.android.gms.location.GeofencingRequest.Builder rb = new com.google.android.gms.location.GeofencingRequest.Builder().setInitialTrigger(0);
            int n = 0;
            for (int i = 0; i < in.length() && n < 20; i++) {
                JSONObject f = in.getJSONObject(i);
                rb.addGeofence(new com.google.android.gms.location.Geofence.Builder().setRequestId("s:" + f.getString("id"))
                    .setCircularRegion(f.getDouble("lat"), f.getDouble("lng"), (float) f.optDouble("r", 80))
                    .setExpirationDuration(com.google.android.gms.location.Geofence.NEVER_EXPIRE).setLoiteringDelay(60_000)
                    .setTransitionTypes(com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_ENTER | com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_DWELL).build());
                n++;
            }
            final int cnt = n;
            gc.addGeofences(rb.build(), pi(c))
                .addOnSuccessListener(x -> { try { Exp.log(c, new JSONObject().put("k", "fence").put("ev", "set").put("n", cnt)); } catch (Exception ignored) {} })
                .addOnFailureListener(x -> { try { Exp.log(c, new JSONObject().put("k", "fence").put("err", "add:" + x.getClass().getSimpleName())); } catch (Exception ignored) {} });
        } catch (SecurityException se) { try { Exp.log(c, new JSONObject().put("k", "fence").put("err", "sec")); } catch (Exception ignored) {} }
        catch (Throwable t) { try { Exp.log(c, new JSONObject().put("k", "fence").put("err", t.getClass().getSimpleName())); } catch (Exception ignored) {} }
    }
    static PendingIntent pi(Context c) {
        return PendingIntent.getBroadcast(c, 8, new Intent(c, In.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
    }
    static JSONObject fence(Context c, String id) {
        try { JSONArray a = new JSONArray(c.getSharedPreferences(P, Context.MODE_PRIVATE).getString("fences", "[]"));
            for (int i = 0; i < a.length(); i++) if (("s:" + a.getJSONObject(i).getString("id")).equals(id)) return a.getJSONObject(i); } catch (Exception ignored) {}
        return null;
    }

    static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("shop", "단골 가게 추천", NotificationManager.IMPORTANCE_LOW));
        nm.createNotificationChannel(new NotificationChannel("shopnow", "결제 앱 열릴 때", NotificationManager.IMPORTANCE_HIGH));
        nm.createNotificationChannel(new NotificationChannel("watch", "결제 앱 지켜보는 중", NotificationManager.IMPORTANCE_MIN));
    }
    static PendingIntent openPay(Context c) {
        Intent i = new Intent(c, MainActivity.class).putExtra("open", "pay").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 9, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    static void post(Context c, String ch, int id, String title, String text) {
        if (Build.VERSION.SDK_INT >= 33 && !Exp.has(c, android.Manifest.permission.POST_NOTIFICATIONS)) return;
        channels(c);
        Notification n = new Notification.Builder(c, ch).setSmallIcon(R.mipmap.ic_launcher).setContentTitle(title).setContentText(text)
            .setAutoCancel(true).setContentIntent(openPay(c)).setTimeoutAfter(15 * 60_000L).build();
        c.getSystemService(NotificationManager.class).notify(id, n);
    }

    /** 단골에 들어오고 머무름 */
    public static class In extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            try {
                if (!Exp.on(c)) return;
                com.google.android.gms.location.GeofencingEvent e = com.google.android.gms.location.GeofencingEvent.fromIntent(i);
                if (e == null || e.hasError() || e.getTriggeringGeofences() == null || e.getTriggeringGeofences().isEmpty()) return;
                int t = e.getGeofenceTransition();
                String rid = e.getTriggeringGeofences().get(0).getRequestId();
                SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
                long now = System.currentTimeMillis();
                if (t == com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_ENTER) {
                    sp.edit().putLong("enter:" + rid, now).apply();
                    Exp.log(c, new JSONObject().put("k", "fence").put("ev", "enter")); return;
                }
                if (t != com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_DWELL) return;
                JSONObject f = fence(c, rid); if (f == null) return;
                long en = sp.getLong("enter:" + rid, 0), last = sp.getLong("told:" + rid, 0);
                JSONObject o = new JSONObject().put("k", "fence").put("ev", "dwell"); if (en > 0) o.put("afterEnterMs", now - en);
                if (now - last < 3 * 3600_000L) { o.put("quiet", true); Exp.log(c, o); return; } // 같은 곳은 3시간에 한 번
                sp.edit().putLong("told:" + rid, now).apply();
                String tip = f.optString("tip", "");
                if (!tip.isEmpty()) post(c, "shop", 31, f.optString("name", "단골 가게"), tip);
                o.put("told", !tip.isEmpty()); Exp.log(c, o);
                if (Exp.usageOn(c) && !tip.isEmpty()) {
                    Intent s = new Intent(c, Watch.class).putExtra("rid", rid).putExtra("name", f.optString("name", "")).putExtra("tip", tip).putExtra("dwellAt", now);
                    if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(s); else c.startService(s);
                }
            } catch (Exception ignored) {}
        }
    }

    /** 머무른 뒤 10분 동안만 결제 앱이 앞에 나오는지 2초마다 본다 (사용 정보 접근을 켠 경우만) */
    public static class Watch extends Service {
        private final Handler h = new Handler(Looper.getMainLooper());
        private long start, dwellAt; private String name, tip; private boolean done;
        @Override public IBinder onBind(Intent i) { return null; }
        @Override public int onStartCommand(Intent i, int flags, int id) {
            channels(this);
            Notification n = new Notification.Builder(this, "watch").setSmallIcon(R.mipmap.ic_launcher).setContentTitle("단골 가게 근처").setContentText("10분 동안 결제 앱이 열리면 알려 드려요").build();
            try {
                if (Build.VERSION.SDK_INT >= 34) startForeground(32, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
                else startForeground(32, n);
            } catch (Throwable t) { stopSelf(); return START_NOT_STICKY; }
            start = System.currentTimeMillis();
            name = i == null ? "" : i.getStringExtra("name"); tip = i == null ? "" : i.getStringExtra("tip"); dwellAt = i == null ? start : i.getLongExtra("dwellAt", start);
            done = false; h.removeCallbacksAndMessages(null); h.post(tick);
            return START_NOT_STICKY;
        }
        private final Runnable tick = new Runnable() { @Override public void run() {
            if (done) return;
            long now = System.currentTimeMillis();
            if (now - start > 10 * 60_000L) { finish("noapp", -1); return; }
            try {
                UsageStatsManager um = (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
                UsageEvents ue = um.queryEvents(now - 4000, now); UsageEvents.Event e = new UsageEvents.Event();
                while (ue.hasNextEvent()) { ue.getNextEvent(e);
                    if (e.getEventType() != UsageEvents.Event.ACTIVITY_RESUMED) continue;
                    for (String[] p : Exp.PAY) if (p[0].equals(e.getPackageName())) {
                        post(Watch.this, "shopnow", 33, (name == null || name.isEmpty() ? "" : name + " · ") + "지금 결제해요?", tip);
                        finish("app", now - dwellAt); return; }
                }
            } catch (Throwable ignored) {}
            h.postDelayed(this, 2000);
        } };
        private void finish(String ev, long lag) {
            done = true; h.removeCallbacksAndMessages(null);
            try { JSONObject o = new JSONObject().put("k", "fence").put("ev", ev); if (lag >= 0) o.put("lagMs", lag); Exp.log(this, o); } catch (Exception ignored) {}
            if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
            stopSelf();
        }
        @Override public void onDestroy() { done = true; h.removeCallbacksAndMessages(null); super.onDestroy(); }
    }
}
