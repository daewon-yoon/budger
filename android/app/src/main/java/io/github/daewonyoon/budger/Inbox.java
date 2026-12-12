package io.github.daewonyoon.budger;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/** 폰 안 임시 상자: 걸러진 금융 글만 잠깐 담았다가 웹앱이 가져가면 비운다. 최대 300건, 같은 글은 10분 안에 한 번만. */
final class Inbox {
    private static final String P = "budger_inbox", K = "items";
    private Inbox() {}

    static synchronized void add(Context c, String text, String src) {
        if (src.startsWith("noti") ? text == null : !Fin.isMoney(text)) return;
        SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
        try {
            JSONArray a = new JSONArray(sp.getString(K, "[]"));
            long now = System.currentTimeMillis();
            String key = text.replaceAll("\\s+", "");
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                if (o.optString("text").replaceAll("\\s+", "").equals(key) && now - o.optLong("at") < 600_000) return;
            }
            JSONObject o = new JSONObject();
            o.put("text", text); o.put("src", src); o.put("at", now);
            a.put(o);
            while (a.length() > 300) a.remove(0);
            sp.edit().putString(K, a.toString()).apply();
        } catch (Exception ignored) {}
    }

    static synchronized String drain(Context c) {
        SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
        String v = sp.getString(K, "[]");
        sp.edit().putString(K, "[]").apply();
        return v;
    }

    static int size(Context c) {
        try { return new JSONArray(c.getSharedPreferences(P, Context.MODE_PRIVATE).getString(K, "[]")).length(); }
        catch (Exception e) { return 0; }
    }
}
