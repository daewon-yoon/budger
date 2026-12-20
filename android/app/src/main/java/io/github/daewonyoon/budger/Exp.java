package io.github.daewonyoon.budger;

import android.app.AppOpsManager;
import android.app.PendingIntent;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.wifi.ScanResult;
import android.net.wifi.WifiManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;
import java.util.regex.Pattern;

/** 숨은 실험 스위치(직접 받는 APK, 기본 꺼짐): 버저 '센서 층'이 실제 폰에서 될지 재기만 한다. 화면 기능 없음.
 *  남기는 것: 결제 앱 이름(목록 안의 것만)·걸린 시간, 지오펜스 발화 시각·지연, 와이파이 '매장 종류'(이름 원문은 버림). 위치 좌표는 안 남김.
 *  결과는 이 폰 안(최대 300건)에 있다가 '문제 보내기'를 켠 경우에만 잠가서 개발자에게 간다. */
final class Exp {
    private static final String P = "budger_exp";
    private Exp() {}
    /** 결제 앱(목록 밖 앱은 보지도 남기지도 않음) */
    static final String[][] PAY = {
        {"com.samsung.android.spay", "삼성 월렛"}, {"com.samsung.android.samsungpay.gear", "삼성페이(워치)"}, {"com.samsung.android.spaylite", "삼성페이"},
        {"com.kakaopay.app", "카카오페이"}, {"com.kakao.talk", "카카오톡(페이)"}, {"com.naverfin.payapp", "네이버페이"}, {"com.nhn.android.search", "네이버(페이)"},
        {"viva.republica.toss", "토스"}, {"com.ssg.serviceapp.android.egiftcertificate", "SSG페이"}, {"com.lottemembers.android", "엘페이"}, {"kvp.jjy.MispAndroid320", "ISP"},
    };
    static final Pattern SHOP = Pattern.compile("(GS25|GS_?25)|(CU[_ -]|^CU$|CU_)|(7-?ELEVEN|SEVEN|세븐)|(EMART24|이마트24)|(STARBUCKS|스타벅스)|(EDIYA|이디야)|(MEGA|메가커피)|(COMPOSE|컴포즈)|(PAIK|빽다방)|(TWOSOME|투썸)|(OLIVE|올리브영)|(DAISO|다이소)|(HOMEPLUS|홈플러스)|(E-?MART|이마트)|(LOTTEMART|롯데마트)|(MCDONALD|맥도날드)|(BURGERKING|버거킹)|(PARIS|파리바게)|(BASKIN|배스킨)", Pattern.CASE_INSENSITIVE);
    static final String[] SHOP_KIND = {"편의점", "편의점", "편의점", "편의점", "카페", "카페", "카페", "카페", "카페", "카페", "드럭스토어", "생활용품", "마트", "마트", "마트", "패스트푸드", "패스트푸드", "베이커리", "디저트"};

    static boolean on(Context c) { return c.getSharedPreferences(P, Context.MODE_PRIVATE).getBoolean("on", false); }
    static void setOn(Context c, boolean v) { c.getSharedPreferences(P, Context.MODE_PRIVATE).edit().putBoolean("on", v).apply(); if (!v) geoClear(c); }

    static synchronized void log(Context c, JSONObject o) {
        SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
        try { o.put("at", System.currentTimeMillis()); JSONArray a = new JSONArray(sp.getString("ev", "[]")); a.put(o); while (a.length() > 300) a.remove(0); sp.edit().putString("ev", a.toString()).apply(); } catch (Exception ignored) {}
    }
    static String events(Context c) { return c.getSharedPreferences(P, Context.MODE_PRIVATE).getString("ev", "[]"); }
    static void clear(Context c) { c.getSharedPreferences(P, Context.MODE_PRIVATE).edit().putString("ev", "[]").apply(); }

    static boolean usageOn(Context c) {
        try { AppOpsManager ao = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
            return ao.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), c.getPackageName()) == AppOpsManager.MODE_ALLOWED; } catch (Throwable e) { return false; }
    }
    static boolean has(Context c, String p) { return c.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    /** (1) 결제 알림이 왔을 때: 직전 3분 안에 결제 앱이 앞에 나온 시각을 찾아 '앱이 열리고 알림까지' 걸린 시간을 남긴다 */
    static void onPayNoti(Context c, String notiPkg, String label) {
        if (!on(c)) return;
        try {
            JSONObject o = new JSONObject(); o.put("k", "pay"); o.put("noti", label == null ? "" : label);
            if (!usageOn(c)) { o.put("err", "usage-off"); log(c, o); return; }
            UsageStatsManager um = (UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE);
            long now = System.currentTimeMillis();
            UsageEvents ev = um.queryEvents(now - 180_000, now + 1000);
            UsageEvents.Event e = new UsageEvents.Event();
            String app = ""; long ts = 0; int n = 0;
            while (ev.hasNextEvent()) {
                ev.getNextEvent(e);
                if (e.getEventType() != UsageEvents.Event.ACTIVITY_RESUMED) continue;
                for (String[] p : PAY) if (p[0].equals(e.getPackageName())) { app = p[1]; ts = e.getTimeStamp(); n++; }
            }
            o.put("app", app); o.put("hits", n);
            if (ts > 0) o.put("lagMs", now - ts);
            o.put("keyguard", ((android.app.KeyguardManager) c.getSystemService(Context.KEYGUARD_SERVICE)).isKeyguardLocked());
            log(c, o);
        } catch (Throwable t) { try { log(c, new JSONObject().put("k", "pay").put("err", t.getClass().getSimpleName())); } catch (Exception ignored) {} }
    }

    /** (2) 지오펜스: 지금 자리를 단골 한 곳으로(반경 100m, 2분 머무름). 좌표는 등록에만 쓰고 저장하지 않는다 */
    static void geoSet(Context c) {
        try {
            if (!has(c, android.Manifest.permission.ACCESS_FINE_LOCATION)) { log(c, new JSONObject().put("k", "geo").put("err", "fine-off")); return; }
            com.google.android.gms.location.FusedLocationProviderClient fl = com.google.android.gms.location.LocationServices.getFusedLocationProviderClient(c);
            fl.getCurrentLocation(com.google.android.gms.location.Priority.PRIORITY_HIGH_ACCURACY, null).addOnSuccessListener(loc -> {
                try {
                    if (loc == null) { log(c, new JSONObject().put("k", "geo").put("err", "no-loc")); return; }
                    com.google.android.gms.location.Geofence g = new com.google.android.gms.location.Geofence.Builder().setRequestId("regular")
                        .setCircularRegion(loc.getLatitude(), loc.getLongitude(), 100).setExpirationDuration(com.google.android.gms.location.Geofence.NEVER_EXPIRE)
                        .setLoiteringDelay(120_000).setTransitionTypes(com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_ENTER | com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_DWELL | com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_EXIT).build();
                    com.google.android.gms.location.GeofencingRequest rq = new com.google.android.gms.location.GeofencingRequest.Builder().setInitialTrigger(0).addGeofence(g).build();
                    com.google.android.gms.location.LocationServices.getGeofencingClient(c).addGeofences(rq, geoPi(c))
                        .addOnSuccessListener(x -> { try { log(c, new JSONObject().put("k", "geo").put("ev", "set").put("acc", Math.round(loc.getAccuracy())).put("bg", has(c, android.Manifest.permission.ACCESS_BACKGROUND_LOCATION))); } catch (Exception ignored) {} })
                        .addOnFailureListener(x -> { try { log(c, new JSONObject().put("k", "geo").put("err", "add:" + x.getMessage())); } catch (Exception ignored) {} });
                } catch (SecurityException se) { try { log(c, new JSONObject().put("k", "geo").put("err", "sec")); } catch (Exception ignored) {} } catch (Exception e2) { }
            });
        } catch (Throwable t) { try { log(c, new JSONObject().put("k", "geo").put("err", t.getClass().getSimpleName())); } catch (Exception ignored) {} }
    }
    static void geoClear(Context c) { try { com.google.android.gms.location.LocationServices.getGeofencingClient(c).removeGeofences(geoPi(c)); } catch (Throwable ignored) {} }
    static PendingIntent geoPi(Context c) {
        Intent i = new Intent(c, GeoIn.class);
        return PendingIntent.getBroadcast(c, 7, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
    }
    public static class GeoIn extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            try {
                com.google.android.gms.location.GeofencingEvent e = com.google.android.gms.location.GeofencingEvent.fromIntent(i);
                if (e == null || e.hasError()) return;
                int t = e.getGeofenceTransition();
                String ev = t == com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_ENTER ? "enter" : t == com.google.android.gms.location.Geofence.GEOFENCE_TRANSITION_DWELL ? "dwell" : "exit";
                SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
                long now = System.currentTimeMillis();
                JSONObject o = new JSONObject().put("k", "geo").put("ev", ev);
                if ("enter".equals(ev)) sp.edit().putLong("enterAt", now).apply();
                if ("dwell".equals(ev)) { long en = sp.getLong("enterAt", 0); if (en > 0) o.put("afterEnterMs", now - en); }
                android.location.Location l = e.getTriggeringLocation(); if (l != null) o.put("fixAgeMs", now - l.getTime());
                log(c, o);
            } catch (Exception ignored) {}
        }
    }

    /** (3) 와이파이: 지금 보이는 이름에서 매장 종류만 뽑는다. 이름 원문은 저장 안 함 */
    static String wifi(Context c) { return wifi(c, true); }
    /** 지금 보이는 와이파이 공유기(BSSID)를 이 폰만의 소금으로 해시해 신호 센 12개까지, 세기와 함께. 원문 이름·주소는 안 남김 */
    static String wifiHashes(Context c) {
        try {
            if (!has(c, android.Manifest.permission.ACCESS_FINE_LOCATION)) return "[]";
            SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
            String salt = sp.getString("salt", null);
            if (salt == null) { salt = java.util.UUID.randomUUID().toString(); sp.edit().putString("salt", salt).apply(); }
            WifiManager wm = (WifiManager) c.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            List<ScanResult> rs = new java.util.ArrayList<>(wm.getScanResults());
            rs.sort((x, y) -> y.level - x.level);
            long nowUs = android.os.SystemClock.elapsedRealtimeNanos() / 1000;
            JSONArray a = new JSONArray(); java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
            for (ScanResult r : rs) {
                if (a.length() >= 12) break;
                if (r.BSSID == null || nowUs - r.timestamp > 5 * 60_000_000L) continue; // 5분 넘은 스캔은 안 씀
                byte[] h = md.digest((salt + r.BSSID.toLowerCase()).getBytes("UTF-8"));
                StringBuilder sb = new StringBuilder(); for (int i = 0; i < 6; i++) sb.append(String.format("%02x", h[i]));
                a.put(new JSONArray().put(sb.toString()).put(r.level)); // [해시, 신호 세기 dBm] — 지문 = 여러 공유기와 세기의 조합
            }
            return a.toString();
        } catch (Throwable t) { return "[]"; }
    }
    /** 버저 버튼 장소 짐작용: 같은 스캔이지만 실험 기록에 안 남김. 이름 원문은 폰 밖으로 안 나감 */
    static String wifi(Context c, boolean keep) {
        JSONObject o = new JSONObject();
        try {
            o.put("k", "wifi");
            if (!has(c, android.Manifest.permission.ACCESS_FINE_LOCATION)) { o.put("err", "fine-off"); if (keep) log(c, o); return o.toString(); }
            WifiManager wm = (WifiManager) c.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            boolean started = false; try { started = wm.startScan(); } catch (Throwable ignored) {}
            List<ScanResult> rs = wm.getScanResults();
            JSONArray kinds = new JSONArray(); java.util.Set<String> seen = new java.util.HashSet<>();
            long newest = 0;
            for (ScanResult r : rs) {
                String s = r.SSID == null ? "" : r.SSID;
                java.util.regex.Matcher m = SHOP.matcher(s);
                if (m.find()) for (int g = 1; g <= m.groupCount(); g++) if (m.group(g) != null) { String k = SHOP_KIND[g - 1]; if (seen.add(k)) kinds.put(k); break; }
                newest = Math.max(newest, r.timestamp);
            }
            o.put("n", rs.size()); o.put("kinds", kinds); o.put("fresh", started);
            if (newest > 0) o.put("ageMs", (android.os.SystemClock.elapsedRealtimeNanos() / 1000 - newest) / 1000);
        } catch (Throwable t) { try { o.put("err", t.getClass().getSimpleName()); } catch (Exception ignored) {} }
        if (keep) log(c, o); return o.toString();
    }

    static String state(Context c) {
        try {
            JSONObject o = new JSONObject();
            o.put("on", on(c)); o.put("usage", usageOn(c));
            o.put("fine", has(c, android.Manifest.permission.ACCESS_FINE_LOCATION));
            o.put("bg", android.os.Build.VERSION.SDK_INT < 29 || has(c, android.Manifest.permission.ACCESS_BACKGROUND_LOCATION));
            o.put("ev", new JSONArray(events(c)));
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }
}
