package io.github.daewonyoon.budger;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.RemoteViews;
import android.widget.TextView;

/** 디버그 전용: 실제 위젯 그리기(BudgerWidget.build)를 예시 숫자로 여러 크기에 적용해 한 화면에 보여 준다 */
public class WidgetShot extends Activity {
    static final String SAMPLE = "{\"v\":1,\"at\":%d,\"today\":\"%s\",\"ym\":\"%s\",\"mo\":12,\"about\":false,"
        + "\"st\":{\"k\":\"todo\",\"n\":2,\"t\":\"두 번 결제된 것 같아요\"},\"cap\":\"12월 남은 돈\",\"big\":1284000,\"over\":false,\"base\":false,"
        + "\"M\":2200000,\"spent\":876400,\"futureFix\":230000,\"daysLeft\":12,\"daysIn\":31,\"todayS\":32400,\"week\":182000,\"lastSame\":917000,\"first\":0,"
        + "\"days\":[42000,8000,0,61000,12500,93000,0,23000,5600,0,152000,8800,31000,0,0,48000,6200,19000,77000,32400,0,0,0,0,0,0,0,0,0,0,0],"
        + "\"fut\":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,17000,0,0,0,0,0,120000],"
        + "\"cats\":[{\"n\":\"식비\",\"v\":321000},{\"n\":\"카페\",\"v\":84000},{\"n\":\"교통\",\"v\":51000}],"
        + "\"recent\":[{\"d\":\"14:05\",\"m\":\"스타벅스 역삼점\",\"a\":-5600},{\"d\":\"12:10\",\"m\":\"김밥천국\",\"a\":-8000},{\"d\":\"어제\",\"m\":\"GS25\",\"a\":-3200},{\"d\":\"12/18\",\"m\":\"월급\",\"a\":3200000}],"
        + "\"next\":[{\"d\":\"12/25\",\"dd\":5,\"n\":\"넷플릭스\",\"a\":17000},{\"d\":\"12/31\",\"dd\":11,\"n\":\"전세대출\",\"a\":120000}],"
        + "\"tax\":{\"d\":\"1/15\",\"dd\":26,\"t\":\"연말정산 간소화 · 미리보기\"}}";

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        long now = System.currentTimeMillis();
        String T = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.KOREA).format(new java.util.Date(now));
        String json = String.format(java.util.Locale.US, SAMPLE, now, T, T.substring(0, 7));
        float dp = getResources().getDisplayMetrics().density;
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding((int) (12 * dp), (int) (28 * dp), (int) (12 * dp), (int) (12 * dp));
        col.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xff3a4656, 0xff1f2a36}));
        // 화면 폭에 맞춰(에뮬레이터 폭이 좁을 수 있음). 세로로 넘치면 점검이 아래로 밀어 두 번째 캡처
        int avail = (int) (getResources().getDisplayMetrics().widthPixels / dp) - 24;
        int[][] sizes = {{Math.min(340, avail), 370}, {Math.min(320, avail), 180}, {160, 110}};
        String[] notes = {"4×4 이상", "4×2~3 (기본)", "2×2"};
        LinearLayout row = null;
        for (int k = 0; k < sizes.length; k++) {
            int w = sizes[k][0], h = sizes[k][1];
            TextView t = new TextView(this); t.setText(notes[k] + " · " + w + "×" + h + "dp"); t.setTextColor(Color.WHITE); t.setTextSize(11); t.setPadding(0, (int) (8 * dp), 0, (int) (4 * dp));
            RemoteViews rv = BudgerWidget.build(this, k == 2 ? json.replace("\"k\":\"todo\",\"n\":2", "\"k\":\"ok\",\"auto\":3") : json, w, h, 0, now);
            View v = rv.apply(this, col);
            col.addView(t);
            col.addView(v, new LinearLayout.LayoutParams((int) (w * dp), (int) (h * dp)));
        }
        android.widget.ScrollView sv = new android.widget.ScrollView(this);
        sv.setBackground(col.getBackground());
        sv.addView(col);
        setContentView(sv);
    }
}
