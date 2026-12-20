package io.github.daewonyoon.budger;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.DashPathEffect;
import android.graphics.Paint;
import android.graphics.RectF;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Locale;

/**
 * 홈 화면 위젯: 장부 첫 화면을 한 장에 빽빽하게.
 * 숫자는 웹앱이 계산해 BudgerNative.widget(json)으로 이 폰 안에만 건넨다(서버로 안 감). 앱이 꺼져 있을 때 들어온 결제 알림은 '새 알림 N건'으로만 센다.
 * 크기를 키우면 줄이 늘어난다: 상태·큰 숫자 → 막대·한 줄 → 날짜별 막대 → 곧 나갈 돈 → 최근 기록 → 많이 쓴 곳.
 */
public class BudgerWidget extends AppWidgetProvider {
    static final String P = "budger_widget", K = "json";
    static final int T1 = 0xfff4f4f5, T2 = 0xffa1a1aa, T3 = 0xff71717a, S2 = 0xff1c1c1f, S3 = 0xff26262a, BG = 0xff0b0b0c, SUN = 0xffffc21a;

    /** 웹앱이 건넨 요약을 저장하고 위젯을 다시 그린다 */
    static void save(Context c, String json) {
        if (json == null || json.length() > 200_000 || !json.startsWith("{")) return;
        c.getSharedPreferences(P, Context.MODE_PRIVATE).edit().putString(K, json).apply();
        refresh(c);
    }

    /** 데이터나 '새 알림' 수가 바뀌면 붙어 있는 위젯 전부 다시 그리기 (위젯이 없으면 아무 일도 안 함) */
    static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new ComponentName(c, BudgerWidget.class));
            for (int id : ids) draw(c, m, id);
        } catch (Exception ignored) {}
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) draw(c, m, id); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { draw(c, m, id); }

    private static void draw(Context c, AppWidgetManager m, int id) {
        Bundle o = m.getAppWidgetOptions(id);
        int w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        int h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        String json = c.getSharedPreferences(P, Context.MODE_PRIVATE).getString(K, null);
        m.updateAppWidget(id, build(c, json, w > 0 ? w : 250, h > 0 ? h : 180, Inbox.size(c), System.currentTimeMillis()));
    }

    /* ───── 그리기 (디버그 빌드의 WidgetShot도 이걸 그대로 씀) ───── */
    static RemoteViews build(Context c, String json, int wDp, int hDp, int pending, long now) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        float dp = c.getResources().getDisplayMetrics().density;
        click(c, v, R.id.w_root, null, 40);
        click(c, v, R.id.w_b_pay, "pay", 41);
        click(c, v, R.id.w_b_add, "add", 42);
        click(c, v, R.id.w_recent, "srch", 44);

        JSONObject d = null;
        try { if (json != null) d = new JSONObject(json); } catch (Exception ignored) {}
        String todayS = new SimpleDateFormat("yyyy-MM-dd", Locale.KOREA).format(new Date(now));

        // 잠금(PIN)을 켰거나 아직 아무것도 못 받았으면: 숫자 없이 한 줄만
        if (d == null || d.optBoolean("locked")) {
            boolean locked = d != null;
            v.setTextViewText(R.id.w_st, pending > 0 ? "● 새 알림 " + pending + "건 · 열면 장부에 적어요" : locked ? "잠금을 켜 둬서 숫자는 숨겼어요" : "Budger를 한 번 열면 여기에 보여요");
            v.setTextColor(R.id.w_st, pending > 0 ? SUN : T2);
            v.setTextViewText(R.id.w_at, "");
            v.setTextViewText(R.id.w_cap, "Budger");
            v.setTextViewText(R.id.w_big, locked ? "잠겨 있어요" : "열어 주세요");
            v.setTextViewTextSize(R.id.w_big, android.util.TypedValue.COMPLEX_UNIT_SP, 22);
            for (int id : new int[]{R.id.w_side, R.id.w_bar, R.id.w_sub, R.id.w_chart, R.id.w_recent, R.id.w_next, R.id.w_cats}) v.setViewVisibility(id, View.GONE);
            v.setViewVisibility(R.id.w_btns, hDp >= 130 && !locked ? View.VISIBLE : View.GONE);
            v.setTextViewText(R.id.w_b_todo, "전체");
            v.setTextColor(R.id.w_b_todo, T1);
            click(c, v, R.id.w_b_todo, "srch", 43);
            return v;
        }

        boolean stale = !todayS.equals(d.optString("today"));
        long at = d.optLong("at");

        // 1. 상태
        JSONObject st = d.optJSONObject("st");
        String stT; int stC = T1;
        if (pending > 0) { stT = "● 새 알림 " + pending + "건 · 열면 장부에 적어요"; stC = SUN; }
        else if (st != null && "todo".equals(st.optString("k"))) { stT = "확인할 거 " + st.optInt("n") + "건" + (st.optString("t").isEmpty() ? "" : " · " + st.optString("t")); stC = SUN; }
        else if (st != null && "ask".equals(st.optString("k"))) stT = "✓ 기록 끝 · 물어볼 게 " + st.optInt("n") + "개";
        else { int a = st == null || stale ? 0 : st.optInt("auto"); stT = "✓ 기록 끝 · " + (a > 0 ? "오늘 알림 " + a + "건 자동" : "오늘은 아직 없어요"); }
        v.setTextViewText(R.id.w_st, stT);
        v.setTextColor(R.id.w_st, stC);
        v.setTextViewText(R.id.w_at, at == 0 ? "" : stale ? new SimpleDateFormat("M/d", Locale.KOREA).format(new Date(at)) + " 기준" : new SimpleDateFormat("HH:mm", Locale.KOREA).format(new Date(at)));

        // 2. 큰 숫자 + 오른쪽 셋
        long big = d.optLong("big");
        boolean over = d.optBoolean("over");
        v.setTextViewText(R.id.w_cap, d.optString("cap", "이번 달") + (d.optBoolean("base") ? " · 석 달 평균 기준" : ""));
        SpannableStringBuilder b = new SpannableStringBuilder();
        if (d.optBoolean("about")) span(b, "약 ", 0.5f, T2);
        b.append(won(big));
        span(b, "원", 0.5f, T2);
        v.setTextViewText(R.id.w_big, b);
        v.setTextColor(R.id.w_big, over ? SUN : T1);
        v.setTextViewTextSize(R.id.w_big, android.util.TypedValue.COMPLEX_UNIT_SP, wDp < 200 ? 24 : 30);
        long today = stale ? 0 : d.optLong("todayS"), week = d.optLong("week"), spent = d.optLong("spent"), lastSame = d.optLong("lastSame");
        v.setTextViewText(R.id.w_s1, "오늘 " + (stale ? "—" : today > 0 ? "−" + won(today) : "0원"));
        v.setTextViewText(R.id.w_s2, "이번 주 " + (week > 0 ? "−" + man(week) : "0원"));
        long diff = spent - lastSame;
        v.setTextViewText(R.id.w_s3, lastSame <= 0 ? "지난달 이맘때 —" : diff == 0 ? "지난달과 같아요" : "지난달보다 " + man(Math.abs(diff)) + (diff > 0 ? " 더" : " 덜"));
        v.setViewVisibility(R.id.w_side, wDp >= 230 ? View.VISIBLE : View.GONE);

        // 3. 막대 + 한 줄
        long M = d.optLong("M"), fut = d.optLong("futureFix");
        int daysLeft = d.optInt("daysLeft"), daysIn = Math.max(1, d.optInt("daysIn", 30));
        int barW = Math.max(40, Math.round((wDp - 32) * dp)), barH = Math.round(8 * dp);
        boolean showBar = hDp >= 165 && M > 0;
        v.setViewVisibility(R.id.w_bar, showBar ? View.VISIBLE : View.GONE);
        if (showBar) v.setImageViewBitmap(R.id.w_bar, bar(barW, barH, spent / (float) M, (daysIn - daysLeft + 1) / (float) daysIn, over));
        ArrayList<String> sub = new ArrayList<>();
        sub.add(M > 0 ? "쓴 돈 " + man(spent) + " / " + man(M) : "쓴 돈 " + man(spent));
        if (fut > 0) sub.add("앞으로 " + man(fut));
        if (daysLeft > 0) sub.add(daysLeft + "일 남음");
        v.setTextViewText(R.id.w_sub, String.join(" · ", sub));
        v.setViewVisibility(R.id.w_sub, hDp >= 165 ? View.VISIBLE : View.GONE);

        // 4. 날짜별 막대
        JSONArray days = d.optJSONArray("days"), futs = d.optJSONArray("fut");
        boolean showChart = hDp >= 215 && days != null && days.length() > 0;
        v.setViewVisibility(R.id.w_chart, showChart ? View.VISIBLE : View.GONE);
        if (showChart) {
            int ti = todayS.startsWith(d.optString("ym", "-")) ? Integer.parseInt(todayS.substring(8)) - 1 : -1;
            v.setImageViewBitmap(R.id.w_chart, chart(barW, Math.round(40 * dp), days, futs, ti, dp));
        }

        // 5. 최근 기록
        JSONArray rec = d.optJSONArray("recent");
        int rows = hDp >= 325 ? 4 : hDp >= 285 ? 2 : 0;
        int[][] R4 = {{R.id.w_r0, R.id.w_r0d, R.id.w_r0m, R.id.w_r0a}, {R.id.w_r1, R.id.w_r1d, R.id.w_r1m, R.id.w_r1a}, {R.id.w_r2, R.id.w_r2d, R.id.w_r2m, R.id.w_r2a}, {R.id.w_r3, R.id.w_r3d, R.id.w_r3m, R.id.w_r3a}};
        int shown = 0;
        for (int i = 0; i < 4; i++) {
            JSONObject r = rec == null ? null : rec.optJSONObject(i);
            if (r == null || i >= rows) { v.setViewVisibility(R4[i][0], View.GONE); continue; }
            shown++;
            v.setViewVisibility(R4[i][0], View.VISIBLE);
            String dd = r.optString("d");
            if (stale && dd.matches("\\d{1,2}:\\d{2}|오늘")) dd = new SimpleDateFormat("M/d", Locale.KOREA).format(new Date(at)); // 어제 받은 '오늘'은 그날 날짜로
            v.setTextViewText(R4[i][1], dd);
            v.setTextViewText(R4[i][2], r.optString("m"));
            long a = r.optLong("a");
            v.setTextViewText(R4[i][3], (a < 0 ? "−" : "+") + won(Math.abs(a)));
            v.setTextColor(R4[i][3], a < 0 ? T1 : T2);
        }
        v.setViewVisibility(R.id.w_recent, shown > 0 ? View.VISIBLE : View.GONE);

        // 6. 곧 나갈 돈 · 세금 날 / 많이 쓴 곳
        ArrayList<String> nx = new ArrayList<>();
        JSONArray next = d.optJSONArray("next");
        if (next != null) for (int i = 0; i < next.length(); i++) {
            JSONObject x = next.optJSONObject(i); if (x == null) continue;
            nx.add(x.optString("d") + " " + x.optString("n") + " " + man(x.optLong("a")));
        }
        JSONObject tax = d.optJSONObject("tax");
        if (tax != null) { int dd = tax.optInt("dd"); nx.add(tax.optString("d") + " " + tax.optString("t").split(" · ")[0] + (dd > 0 ? " D-" + dd : " 오늘")); }
        SpannableStringBuilder nb = new SpannableStringBuilder();
        if (!nx.isEmpty()) { span(nb, "곧  ", 1f, T3); nb.append(String.join(" · ", nx)); }
        v.setTextViewText(R.id.w_next, nb);
        v.setViewVisibility(R.id.w_next, hDp >= 240 && !nx.isEmpty() ? View.VISIBLE : View.GONE);
        ArrayList<String> cs = new ArrayList<>();
        JSONArray cats = d.optJSONArray("cats");
        if (cats != null) for (int i = 0; i < cats.length(); i++) { JSONObject x = cats.optJSONObject(i); if (x != null) cs.add(x.optString("n") + " " + man(x.optLong("v"))); }
        SpannableStringBuilder cb = new SpannableStringBuilder();
        if (!cs.isEmpty()) { span(cb, "많이  ", 1f, T3); cb.append(String.join(" · ", cs)); }
        v.setTextViewText(R.id.w_cats, cb);
        v.setViewVisibility(R.id.w_cats, hDp >= 385 && !cs.isEmpty() ? View.VISIBLE : View.GONE);

        // 7. 버튼: 확인할 거가 있으면 해바라기 '확인 N', 없으면 '전체'(찾기)
        int n = pending > 0 ? 0 : st != null && !"ok".equals(st.optString("k")) ? st.optInt("n") : 0;
        v.setTextViewText(R.id.w_b_todo, n > 0 ? "확인 " + n : "전체");
        v.setTextColor(R.id.w_b_todo, n > 0 ? SUN : T1);
        click(c, v, R.id.w_b_todo, n > 0 ? "todo" : "srch", 43);
        v.setViewVisibility(R.id.w_b_add, wDp >= 200 ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_btns, hDp >= 130 ? View.VISIBLE : View.GONE);
        return v;
    }

    private static void click(Context c, RemoteViews v, int id, String open, int code) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (open != null) i.putExtra("open", open);
        v.setOnClickPendingIntent(id, PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }

    private static void span(SpannableStringBuilder b, String s, float size, int color) {
        int a = b.length(); b.append(s);
        if (size != 1f) b.setSpan(new RelativeSizeSpan(size), a, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        b.setSpan(new ForegroundColorSpan(color), a, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }

    static String won(long n) { return (n < 0 ? "−" : "") + String.format(Locale.KOREA, "%,d", Math.abs(n)); }

    /** 만 단위: 39.6만, 212만, 1.2억, 9,900원 (웹앱 wonMs와 같게) */
    static String man(long n) {
        long a = Math.abs(n); String s = n < 0 ? "−" : "";
        if (a >= 100_000_000L) return s + trim(a / 1e8, a >= 1_000_000_000L ? 0 : 1) + "억";
        if (a >= 10_000L) return s + trim(a / 1e4, a >= 1_000_000L ? 0 : 1) + "만";
        return s + String.format(Locale.KOREA, "%,d", a) + "원";
    }
    private static String trim(double v, int dec) {
        String t = String.format(Locale.US, dec == 0 ? "%.0f" : "%.1f", v);
        return t.endsWith(".0") ? t.substring(0, t.length() - 2) : t;
    }

    /** 쓴 돈 / 생활비 막대. 오늘 위치에 바탕색 틈을 내서 '지금쯤 이만큼'을 보여 줌. 넘으면 해바라기 */
    static Bitmap bar(int w, int h, float ratio, float timeRatio, boolean over) {
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float r = h / 2f;
        p.setColor(S3); cv.drawRoundRect(new RectF(0, 0, w, h), r, r, p);
        float f = Math.max(0, Math.min(1, ratio));
        if (f > 0) { p.setColor(over ? SUN : T1); cv.drawRoundRect(new RectF(0, 0, Math.max(h, w * f), h), r, r, p); }
        float x = Math.max(r, Math.min(w - r, w * Math.max(0, Math.min(1, timeRatio))));
        p.setColor(BG); cv.drawRect(x - Math.max(1.5f, h / 4f), 0, x + Math.max(1.5f, h / 4f), h, p);
        return bm;
    }

    /** 이번 달 날짜별 막대: 지난날 회색, 오늘 해바라기, 앞날 나갈 돈은 점선 상자, 안 쓴 날은 바닥 점 */
    static Bitmap chart(int w, int h, JSONArray days, JSONArray futs, int ti, float dp) {
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        int n = days.length();
        double max = 1;
        for (int i = 0; i < n; i++) { max = Math.max(max, days.optDouble(i, 0)); if (futs != null) max = Math.max(max, futs.optDouble(i, 0)); }
        max = Math.sqrt(max); // 큰 날 하나가 나머지를 눌러 버리지 않게 제곱근 눈금
        float slot = w / (float) n, bw = Math.max(1.5f * dp, slot * 0.62f), rr = Math.min(bw / 2f, 2 * dp);
        float dot = Math.max(1.5f * dp, Math.min(bw, 3 * dp));
        Paint dash = new Paint(Paint.ANTI_ALIAS_FLAG);
        dash.setStyle(Paint.Style.STROKE); dash.setStrokeWidth(Math.max(1f, dp)); dash.setColor(T3);
        dash.setPathEffect(new DashPathEffect(new float[]{2 * dp, 1.5f * dp}, 0));
        for (int i = 0; i < n; i++) {
            float cx = slot * i + slot / 2f, x0 = cx - bw / 2f, x1 = cx + bw / 2f;
            double v = days.optDouble(i, 0), f = futs == null ? 0 : futs.optDouble(i, 0);
            boolean future = ti >= 0 && i > ti;
            if (future && f > 0) {
                float top = (float) (h - Math.max(3 * dp, Math.sqrt(f) / max * (h - 1)));
                cv.drawRoundRect(new RectF(x0 + 0.5f, top + 0.5f, x1 - 0.5f, h - 0.5f), rr, rr, dash);
            } else if (v > 0) {
                float top = (float) (h - Math.max(3 * dp, Math.sqrt(v) / max * h));
                p.setColor(i == ti ? SUN : future ? T3 : T2);
                cv.drawRoundRect(new RectF(x0, top, x1, h), rr, rr, p);
            } else {
                p.setColor(i == ti ? SUN : future ? S2 : S3);
                cv.drawCircle(cx, h - dot / 2f, dot / 2f, p);
            }
        }
        return bm;
    }
}
