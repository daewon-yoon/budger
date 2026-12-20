package io.github.daewonyoon.budger;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.HashSet;
import java.util.Locale;

/**
 * 홈 화면 위젯 (사용자 12-20: 쓴 돈·내역은 앱에서, 위젯은 '뭘로 결제' · 분류 · 빨리 적기).
 * 1) 지금 시간대에 보통 가는 곳의 답 + 8곳 표(곳마다 가장 나은 카드) → 누르면 그 곳으로 결제 추천
 * 2) 분류할 거: 칩을 누르면 앱을 안 열고 바로 분류(이 폰 안 줄에 두었다가 앱이 열릴 때 반영)
 * 3) 빨리 적기: 손으로 자주 적던 가게·금액 한 번에, 되돌리기
 * 숫자는 웹앱이 계산해 BudgerNative.widget(json)으로 이 폰 안에만 건넨다(서버로 안 감). 크기를 키우면 줄이 늘어난다.
 */
public class BudgerWidget extends AppWidgetProvider {
    static final String P = "budger_widget", K = "json", Q = "queue", DONE = "done", LAST = "last";
    static final String A_CAT = "io.github.daewonyoon.budger.W_CAT", A_ADD = "io.github.daewonyoon.budger.W_ADD", A_UNDO = "io.github.daewonyoon.budger.W_UNDO";
    static final int T1 = 0xfff4f4f5;
    static final long LAST_SHOW = 10 * 60_000L;

    /** 웹앱이 건넨 요약을 저장하고 다시 그린다 */
    static void save(Context c, String json) {
        if (json == null || json.length() > 200_000 || !json.startsWith("{")) return;
        c.getSharedPreferences(P, Context.MODE_PRIVATE).edit().putString(K, json).apply();
        refresh(c);
    }

    /** 위젯에서 누른 것(분류·빨리 적기·되돌리기)을 웹앱에 넘기고 비운다 */
    static synchronized String take(Context c) {
        SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
        String q = sp.getString(Q, "{}");
        sp.edit().putString(Q, "{}").putString(DONE, "[]").commit();
        return q;
    }

    static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            for (int id : m.getAppWidgetIds(new ComponentName(c, BudgerWidget.class))) draw(c, m, id);
        } catch (Exception ignored) {}
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) draw(c, m, id); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { draw(c, m, id); }

    /** 위젯 칩: 앱을 열지 않고 이 폰 안 줄에 담는다 */
    @Override public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (A_CAT.equals(a) || A_ADD.equals(a) || A_UNDO.equals(a)) {
            synchronized (BudgerWidget.class) {
                SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
                try {
                    JSONObject q = new JSONObject(sp.getString(Q, "{}"));
                    SharedPreferences.Editor e = sp.edit();
                    if (A_CAT.equals(a)) {
                        String id = i.getStringExtra("id"), cat = i.getStringExtra("cat");
                        if (id == null || cat == null) return;
                        arr(q, "cats").put(new JSONObject().put("id", id).put("cat", cat));
                        JSONArray done = new JSONArray(sp.getString(DONE, "[]")); done.put(id); e.putString(DONE, done.toString());
                    } else if (A_ADD.equals(a)) {
                        long amt = i.getLongExtra("amt", 0); if (amt <= 0) return;
                        long now = System.currentTimeMillis();
                        String id = "w" + Long.toString(now, 36) + Integer.toString((int) (Math.random() * 1e6), 36);
                        JSONObject x = new JSONObject().put("id", id).put("m", i.getStringExtra("m")).put("amt", amt).put("cat", i.getStringExtra("cat")).put("acc", i.getStringExtra("acc")).put("at", now);
                        arr(q, "adds").put(x);
                        e.putString(LAST, x.toString());
                    } else {
                        JSONObject last = new JSONObject(sp.getString(LAST, "{}"));
                        String id = last.optString("id"); if (id.isEmpty()) return;
                        JSONArray adds = arr(q, "adds"), keep = new JSONArray(); boolean inQ = false;
                        for (int k = 0; k < adds.length(); k++) { JSONObject x = adds.getJSONObject(k); if (id.equals(x.optString("id"))) inQ = true; else keep.put(x); }
                        q.put("adds", keep);
                        if (!inQ) arr(q, "undos").put(id); // 앱이 이미 가져갔으면 지우라고 남김
                        e.putString(LAST, "{}");
                    }
                    e.putString(Q, q.toString()).commit();
                } catch (Exception ignored) {}
            }
            refresh(c);
            MainActivity.poke(); // 앱이 떠 있으면 바로 가져가게
            return;
        }
        super.onReceive(c, i);
    }

    private static JSONArray arr(JSONObject o, String k) throws Exception { if (!o.has(k)) o.put(k, new JSONArray()); return o.getJSONArray(k); }

    private static void draw(Context c, AppWidgetManager m, int id) {
        Bundle o = m.getAppWidgetOptions(id);
        int w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        int h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
        m.updateAppWidget(id, build(c, sp.getString(K, null), w > 0 ? w : 250, h > 0 ? h : 180, Inbox.size(c), System.currentTimeMillis(), sp.getString(DONE, "[]"), sp.getString(LAST, "{}")));
    }

    /* ───── 그리기 (디버그 빌드의 WidgetShot도 이걸 그대로 씀) ───── */
    static final int[] G = {R.id.w_g0, R.id.w_g1, R.id.w_g2, R.id.w_g3, R.id.w_g4, R.id.w_g5, R.id.w_g6, R.id.w_g7};
    static final int[] GL = {R.id.w_g0l, R.id.w_g1l, R.id.w_g2l, R.id.w_g3l, R.id.w_g4l, R.id.w_g5l, R.id.w_g6l, R.id.w_g7l};
    static final int[] GN = {R.id.w_g0n, R.id.w_g1n, R.id.w_g2n, R.id.w_g3n, R.id.w_g4n, R.id.w_g5n, R.id.w_g6n, R.id.w_g7n};
    static final int[] CC = {R.id.w_c0, R.id.w_c1, R.id.w_c2, R.id.w_c3};
    static final int[] QQ = {R.id.w_q0, R.id.w_q1, R.id.w_q2};

    static RemoteViews build(Context c, String json, int wDp, int hDp, int pending, long now, String doneJson, String lastJson) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        open(c, v, R.id.w_root, null, 40);
        open(c, v, R.id.w_qadd, "add", 41);
        JSONObject d = null;
        try { if (json != null) d = new JSONObject(json); } catch (Exception ignored) {}

        // 잠금(PIN)이거나 아직 못 받았으면 한 줄만
        if (d == null || d.optBoolean("locked") || d.optInt("v") < 2) {
            boolean locked = d != null && d.optBoolean("locked");
            v.setTextViewText(R.id.w_ctx, "Budger");
            badge(c, v, pending, 0);
            v.setTextViewText(R.id.w_hname, locked ? "잠겨 있어요" : "열어 주세요");
            v.setTextViewText(R.id.w_hwhy, locked ? "잠금을 켜 둬서 숨겼어요" : "Budger를 한 번 열면 여기에 보여요");
            v.setViewVisibility(R.id.w_hsave, View.GONE);
            for (int id : new int[]{R.id.w_gr0, R.id.w_gr1, R.id.w_cat, R.id.w_add, R.id.w_last}) v.setViewVisibility(id, View.GONE);
            return v;
        }
        badge(c, v, pending, d.optInt("todo"));

        // 높이에 맞춰 넣을 칸: 머리+답 다음, 표 1줄 → 분류 → 빨리 적기 → 표 2줄 순
        int left = hDp - 24 - 20 - 56; // 여백·머리·답의 실제 높이(에뮬레이터 캡처로 맞춤)
        JSONArray pay = d.optJSONArray("pay");
        boolean cards = d.optBoolean("hasCards") && pay != null && pay.length() > 0;

        // 1. 지금의 답
        Calendar cal = Calendar.getInstance(); cal.setTimeInMillis(now);
        int hr = cal.get(Calendar.HOUR_OF_DAY);
        JSONArray hours = d.optJSONArray("hours");
        String hp = hours == null ? "" : hours.optString(hr, "");
        boolean sure = !hp.isEmpty() && !hp.startsWith("~");
        String place = hp.replace("~", "");
        JSONObject hero = null;
        if (cards) {
            for (int i = 0; i < pay.length(); i++) { JSONObject x = pay.optJSONObject(i); if (x != null && x.optString("p").equals(place)) hero = x; }
            if (hero == null) { // 시간대 짐작이 없으면 가장 많이 아끼는 곳
                for (int i = 0; i < pay.length(); i++) { JSONObject x = pay.optJSONObject(i); if (x != null && (hero == null || x.optLong("s") > hero.optLong("s"))) hero = x; }
                sure = false;
            }
        }
        if (hero != null) {
            String when = hr < 6 ? "새벽" : hr < 11 ? "아침" : hr < 14 ? "점심시간" : hr < 18 ? "오후" : hr < 22 ? "저녁" : "밤";
            v.setTextViewText(R.id.w_ctx, sure ? "뭘로 결제? · " + when + "엔 보통 " + hero.optString("l") : "뭘로 결제? · " + hero.optString("l") + "면");
            v.setTextViewText(R.id.w_hname, hero.optString("n"));
            String why = hero.optString("w");
            v.setTextViewText(R.id.w_hwhy, why.isEmpty() ? hero.optString("l") + "에선 이 카드가 가장 나아요" : why);
            long s = hero.optLong("s");
            v.setTextViewText(R.id.w_hsave, s > 0 ? "−" + won(s) : "");
            v.setViewVisibility(R.id.w_hsave, s > 0 && wDp >= 220 ? View.VISIBLE : View.GONE); // 좁으면 카드 이름이 먼저
            v.setTextViewTextSize(R.id.w_hname, android.util.TypedValue.COMPLEX_UNIT_SP, wDp >= 220 ? 22 : 17);
            if (wDp < 220) v.setTextViewText(R.id.w_ctx, hero.optString("l") + (s > 0 ? " · −" + won(s) : ""));
            open(c, v, R.id.w_hero, "pay." + hero.optString("p"), 42);
        } else {
            v.setTextViewText(R.id.w_ctx, "뭘로 결제?");
            v.setTextViewText(R.id.w_hname, "카드를 알려 주세요");
            v.setTextViewText(R.id.w_hwhy, "카드 앞면 사진 한 장이면 곳마다 골라 드려요");
            v.setViewVisibility(R.id.w_hsave, View.GONE);
            open(c, v, R.id.w_hero, "pay", 42);
        }

        // 곳마다 가장 나은 카드
        int nPay = cards ? Math.min(8, pay.length()) : 0;
        boolean row0 = nPay > 0 && wDp >= 200 && left >= 46;
        if (row0) left -= 46;
        for (int i = 0; i < 8; i++) {
            JSONObject x = i < nPay ? pay.optJSONObject(i) : null;
            if (x == null) { v.setViewVisibility(G[i], View.INVISIBLE); continue; }
            v.setViewVisibility(G[i], View.VISIBLE);
            v.setTextViewText(GL[i], x.optString("l") + (x.optLong("s") > 0 ? " −" + won(x.optLong("s")) : ""));
            v.setTextViewText(GN[i], shortName(x.optString("n")));
            boolean on = hero != null && x.optString("p").equals(hero.optString("p"));
            v.setInt(G[i], "setBackgroundResource", on ? R.drawable.w_cell_on : R.drawable.w_cell);
            open(c, v, G[i], "pay." + x.optString("p"), 50 + i);
        }
        v.setViewVisibility(R.id.w_gr0, row0 ? View.VISIBLE : View.GONE);

        // 2. 분류할 거 (위젯에서 답한 건 앱이 가져갈 때까지 건너뜀)
        HashSet<String> done = new HashSet<>();
        try { JSONArray a = new JSONArray(doneJson == null ? "[]" : doneJson); for (int i = 0; i < a.length(); i++) done.add(a.optString(i)); } catch (Exception ignored) {}
        JSONArray unk = d.optJSONArray("unk"), qc = d.optJSONArray("qc");
        JSONObject cur = null; int remain = Math.max(0, d.optInt("unkN") - done.size());
        if (unk != null) for (int i = 0; i < unk.length(); i++) { JSONObject x = unk.optJSONObject(i); if (x != null && !done.contains(x.optString("id"))) { cur = x; break; } }
        boolean showCat = cur != null && qc != null && qc.length() > 0 && left >= 62;
        if (showCat) {
            left -= 62;
            v.setTextViewText(R.id.w_ccap, "분류 " + Math.max(1, remain));
            v.setTextViewText(R.id.w_cm, cur.optString("m") + " · " + won(cur.optLong("a")) + "원 · " + cur.optString("d"));
            open(c, v, R.id.w_crow, "tx." + cur.optString("id"), 45);
            open(c, v, R.id.w_cmore, "tx." + cur.optString("id"), 46);
            int nc = wDp >= 250 ? 4 : wDp >= 200 ? 3 : 2;
            for (int i = 0; i < 4; i++) {
                JSONObject q = i < nc ? qc.optJSONObject(i) : null;
                if (q == null) { v.setViewVisibility(CC[i], View.GONE); continue; }
                v.setViewVisibility(CC[i], View.VISIBLE);
                v.setTextViewText(CC[i], q.optString("n"));
                Intent it = new Intent(c, BudgerWidget.class).setAction(A_CAT).putExtra("id", cur.optString("id")).putExtra("cat", q.optString("id"));
                v.setOnClickPendingIntent(CC[i], PendingIntent.getBroadcast(c, 60 + i, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            }
        }
        v.setViewVisibility(R.id.w_cat, showCat ? View.VISIBLE : View.GONE);

        // 3. 빨리 적기 + 방금 적은 것
        JSONArray quick = d.optJSONArray("quick");
        boolean showAdd = left >= 44;
        if (showAdd) {
            left -= 44;
            int nq = wDp >= 300 ? 3 : wDp >= 230 ? 2 : wDp >= 170 ? 1 : 0;
            int shown = 0;
            for (int i = 0; i < 3; i++) {
                JSONObject q = quick != null && i < nq ? quick.optJSONObject(i) : null;
                if (q == null) { v.setViewVisibility(QQ[i], View.GONE); continue; }
                shown++;
                v.setViewVisibility(QQ[i], View.VISIBLE);
                v.setTextViewText(QQ[i], q.optString("m") + " " + won(q.optLong("a")));
                Intent it = new Intent(c, BudgerWidget.class).setAction(A_ADD).putExtra("m", q.optString("m")).putExtra("amt", q.optLong("a")).putExtra("cat", q.optString("c")).putExtra("acc", q.optString("acc"));
                v.setOnClickPendingIntent(QQ[i], PendingIntent.getBroadcast(c, 70 + i, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            }
            if (shown == 0) { // 자주 적던 게 없으면 한 칸 전체를 '직접 적기'로
                v.setViewVisibility(R.id.w_q0, View.VISIBLE);
                v.setTextViewText(R.id.w_q0, "＋ 직접 적기");
                v.setInt(R.id.w_q0, "setBackgroundResource", R.drawable.w_pill_on);
                v.setTextColor(R.id.w_q0, 0xff0b0b0c);
                open(c, v, R.id.w_q0, "add", 43);
                v.setViewVisibility(R.id.w_qadd, View.GONE);
            }
        }
        v.setViewVisibility(R.id.w_add, showAdd ? View.VISIBLE : View.GONE);
        JSONObject last = null;
        try { last = new JSONObject(lastJson == null ? "{}" : lastJson); } catch (Exception ignored) {}
        boolean showLast = showAdd && last != null && !last.optString("id").isEmpty() && now - last.optLong("at") < LAST_SHOW;
        if (showLast) {
            android.text.SpannableStringBuilder b = new android.text.SpannableStringBuilder("✓ " + last.optString("m") + " " + won(last.optLong("amt")) + "원 적었어요  ");
            int s0 = b.length(); b.append("되돌리기");
            b.setSpan(new android.text.style.ForegroundColorSpan(T1), s0, b.length(), 0);
            b.setSpan(new android.text.style.UnderlineSpan(), s0, b.length(), 0);
            v.setTextViewText(R.id.w_last, b);
            v.setOnClickPendingIntent(R.id.w_last, PendingIntent.getBroadcast(c, 80, new Intent(c, BudgerWidget.class).setAction(A_UNDO), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            left -= 20;
        }
        v.setViewVisibility(R.id.w_last, showLast ? View.VISIBLE : View.GONE);

        // 남은 높이로 표 2줄째
        v.setViewVisibility(R.id.w_gr1, row0 && nPay > 4 && left >= 40 ? View.VISIBLE : View.GONE);
        return v;
    }

    /** 오른쪽 위: 앱이 꺼진 동안 들어온 알림 수, 아니면 확인할 거 수 */
    private static void badge(Context c, RemoteViews v, int pending, int todo) {
        if (pending > 0) { v.setTextViewText(R.id.w_badge, "새 알림 " + pending); open(c, v, R.id.w_badge, null, 47); }
        else if (todo > 0) { v.setTextViewText(R.id.w_badge, "확인 " + todo); open(c, v, R.id.w_badge, "todo", 48); }
        v.setViewVisibility(R.id.w_badge, pending > 0 || todo > 0 ? View.VISIBLE : View.GONE);
    }

    private static void open(Context c, RemoteViews v, int id, String what, int code) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (what != null) i.putExtra("open", what);
        v.setOnClickPendingIntent(id, PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }

    /** 칸이 좁으니 카드 이름은 '카드'·괄호를 빼고 짧게 */
    static String shortName(String n) {
        String s = n.replaceAll("\\(.*?\\)", "").replace("카드", " ").replaceAll("\\s+", " ").trim();
        return s.isEmpty() ? n : s;
    }

    static String won(long n) { return (n < 0 ? "−" : "") + String.format(Locale.KOREA, "%,d", Math.abs(n)); }
}
