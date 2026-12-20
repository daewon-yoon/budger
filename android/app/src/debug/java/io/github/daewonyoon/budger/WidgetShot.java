package io.github.daewonyoon.budger;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.RemoteViews;
import android.widget.TextView;

/** 디버그 전용: 실제 위젯 그리기(BudgerWidget.build)를 예시 데이터로 여러 크기에 적용해 한 화면에 보여 준다 (tests/emu/run.sh가 캡처) */
public class WidgetShot extends Activity {
    static String sample() {
        StringBuilder h = new StringBuilder();
        for (int i = 0; i < 24; i++) h.append(i == 0 ? "" : ",").append(i >= 11 && i < 14 ? "\"food\"" : i >= 7 && i < 11 ? "\"cafe\"" : i >= 18 && i < 22 ? "\"~conv\"" : "\"\"");
        return "{\"v\":2,\"at\":" + System.currentTimeMillis() + ",\"todo\":2,\"hasCards\":true,"
            + "\"pay\":[{\"p\":\"conv\",\"l\":\"편의점\",\"n\":\"현대카드 M\",\"s\":300,\"w\":\"편의점 5% 할인\"},{\"p\":\"cafe\",\"l\":\"카페\",\"n\":\"신한카드 Deep Dream\",\"s\":650,\"w\":\"커피전문점 10% 할인 · 실적 8만 남음\"},"
            + "{\"p\":\"food\",\"l\":\"식당\",\"n\":\"KB국민 톡톡O\",\"s\":1200,\"w\":\"음식점 10% · 이번 달 한도 1.2만 남음\"},{\"p\":\"groc\",\"l\":\"마트\",\"n\":\"삼성카드 iD ON\",\"s\":2250,\"w\":\"\"},"
            + "{\"p\":\"shop\",\"l\":\"온라인\",\"n\":\"현대카드 M\",\"s\":0,\"w\":\"\"},{\"p\":\"deliv\",\"l\":\"배달\",\"n\":\"신한카드 Deep Dream\",\"s\":1250,\"w\":\"\"},"
            + "{\"p\":\"fuel\",\"l\":\"주유\",\"n\":\"삼성카드 iD ON\",\"s\":3000,\"w\":\"\"},{\"p\":\"health\",\"l\":\"병원·약국\",\"n\":\"아무 카드나\",\"s\":0,\"w\":\"\"}],"
            + "\"hours\":[" + h + "],"
            + "\"unk\":[{\"id\":\"a1\",\"m\":\"NICE*결제대행\",\"a\":23000,\"d\":\"14:05\"},{\"id\":\"a2\",\"m\":\"GS25 역삼점\",\"a\":3200,\"d\":\"12/19\"}],\"unkN\":3,"
            + "\"qc\":[{\"id\":\"food\",\"n\":\"식비\"},{\"id\":\"cafe\",\"n\":\"카페\"},{\"id\":\"groc\",\"n\":\"장보기\"},{\"id\":\"trans\",\"n\":\"교통\"}],"
            + "\"quick\":[{\"m\":\"김밥천국\",\"a\":8000,\"c\":\"food\",\"acc\":\"\"},{\"m\":\"세탁소\",\"a\":6000,\"c\":\"home\",\"acc\":\"\"},{\"m\":\"붕어빵\",\"a\":3000,\"c\":\"food\",\"acc\":\"\"}]}";
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        long now = System.currentTimeMillis();
        java.util.Calendar noon = java.util.Calendar.getInstance(); noon.set(java.util.Calendar.HOUR_OF_DAY, 12);
        String json = sample();
        float dp = getResources().getDisplayMetrics().density;
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding((int) (12 * dp), (int) (28 * dp), (int) (12 * dp), (int) (12 * dp));
        col.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xff3a4656, 0xff1f2a36}));
        int avail = (int) (getResources().getDisplayMetrics().widthPixels / dp) - 24;
        int[][] sizes = {{Math.min(340, avail), 340}, {Math.min(320, avail), 180}, {160, 110}};
        String[] notes = {"4×4 · 점심시간, 방금 빨리 적기", "4×2~3 (기본)", "2×2"};
        String last = "{\"id\":\"wx\",\"m\":\"김밥천국\",\"amt\":8000,\"at\":" + now + "}";
        for (int k = 0; k < sizes.length; k++) {
            int w = sizes[k][0], h = sizes[k][1];
            TextView t = new TextView(this); t.setText(notes[k] + " · " + w + "×" + h + "dp"); t.setTextColor(Color.WHITE); t.setTextSize(11); t.setPadding(0, (int) (8 * dp), 0, (int) (4 * dp));
            RemoteViews rv = BudgerWidget.build(this, json, w, h, 0, noon.getTimeInMillis(), "[]", k == 0 ? last : "{}");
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
