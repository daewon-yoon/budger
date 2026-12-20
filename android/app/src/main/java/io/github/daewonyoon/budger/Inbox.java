package io.github.daewonyoon.budger;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/** 폰 안 임시 상자: 걸러진 금융 글만 잠깐 담았다가 웹앱이 가져가면 비운다. 최대 300건, 같은 글은 10분 안에 한 번만. */
final class Inbox {
    private static final String P = "budger_inbox", K = "items";
    private Inbox() {}

    static void add(Context c, String text, String src) { add(c, text, src, System.currentTimeMillis(), null); }
    static void add(Context c, String text, String src, long at) { add(c, text, src, at, null); }

    /** wf: 결제 순간 보이던 와이파이(기기별 소금으로 가린 해시, 이름·주소 원문 아님) — 폰 안 장소 학습용 */
    static synchronized void add(Context c, String text, String src, long at, String wf) {
        if (src.startsWith("noti") ? text == null : !Fin.isMoney(text)) return;
        SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
        try {
            JSONArray a = new JSONArray(sp.getString(K, "[]"));
            long now = at;
            String key = text.replaceAll("\\s+", "");
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                if (o.optString("text").replaceAll("\\s+", "").equals(key) && Math.abs(now - o.optLong("at")) < 600_000) return;
            }
            JSONObject o = new JSONObject();
            o.put("text", text); o.put("src", src); o.put("at", now);
            if (wf != null && wf.startsWith("{")) { JSONObject fp = new JSONObject(wf); o.put("fp", fp); if (fp.has("wf")) o.put("wf", fp.getJSONArray("wf")); }
            else if (wf != null && wf.length() > 2) o.put("wf", new JSONArray(wf));
            a.put(o);
            while (a.length() > 1000) a.remove(0);
            sp.edit().putString(K, a.toString()).apply();
        } catch (Exception ignored) {}
        BudgerWidget.refresh(c); // 위젯 '새 알림 N건'
    }

    static synchronized String drain(Context c) {
        SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
        String v = sp.getString(K, "[]");
        sp.edit().putString(K, "[]").apply();
        if (v.length() > 2) BudgerWidget.refresh(c);
        return v;
    }

    static int size(Context c) {
        try { return new JSONArray(c.getSharedPreferences(P, Context.MODE_PRIVATE).getString(K, "[]")).length(); }
        catch (Exception e) { return 0; }
    }

    /* ── 알림 점검: 금액은 있는데 결제로 안 본 알림만 이 폰에 하루, 최대 20건. 설정 › 알림 점검에서 보고 '결제예요'로 넣을 수 있다 ── */
    private static final String D = "budger_drops";
    static synchronized void dropped(Context c, String text, int grade) {
        SharedPreferences sp = c.getSharedPreferences(D, Context.MODE_PRIVATE);
        try {
            long now = System.currentTimeMillis();
            JSONArray a = new JSONArray(sp.getString("items", "[]")), b = new JSONArray();
            for (int i = 0; i < a.length(); i++) { JSONObject o = a.getJSONObject(i); if (now - o.optLong("at") < 86_400_000L) b.put(o); }
            JSONObject o = new JSONObject(); o.put("text", text); o.put("at", now); o.put("g", grade); b.put(o);
            while (b.length() > 20) b.remove(0);
            sp.edit().putString("items", b.toString()).apply();
        } catch (Exception ignored) {}
    }
    static synchronized String drops(Context c) {
        SharedPreferences sp = c.getSharedPreferences(D, Context.MODE_PRIVATE);
        try {
            long now = System.currentTimeMillis();
            JSONArray a = new JSONArray(sp.getString("items", "[]")), b = new JSONArray();
            for (int i = 0; i < a.length(); i++) { JSONObject o = a.getJSONObject(i); if (now - o.optLong("at") < 86_400_000L) b.put(o); }
            return b.toString();
        } catch (Exception e) { return "[]"; }
    }
    static void clearDrops(Context c) { c.getSharedPreferences(D, Context.MODE_PRIVATE).edit().clear().apply(); }
    /** 알림 읽기가 살아 있는지: 마지막으로 알림을 본 시각, 마지막 결제 알림 시각 */
    static void seen(Context c, boolean pay) {
        SharedPreferences.Editor e = c.getSharedPreferences(D, Context.MODE_PRIVATE).edit();
        long now = System.currentTimeMillis(); e.putLong("seen", now); if (pay) e.putLong("pay", now); e.apply();
    }
    static long seenAt(Context c, String k) { return c.getSharedPreferences(D, Context.MODE_PRIVATE).getLong(k, 0); }
}
