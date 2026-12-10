package io.github.daewonyoon.budger;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.text.TextUtils;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.lang.ref.WeakReference;

/** Budger 웹앱을 감싸는 화면. 폰 안 상자의 금융 글을 웹앱에 건네는 다리(BudgerNative)만 연다. */
public class MainActivity extends Activity {
    static final String HOME = "https://daewon-yoon.github.io/budger/";
    static final String HOST = "daewon-yoon.github.io";
    private static WeakReference<MainActivity> live = new WeakReference<>(null);
    private WebView web;
    private volatile String curUrl = HOME;
    private ValueCallback<Uri[]> fileCb;

    /** 새 글이 들어오면, 앱이 떠 있을 때 웹앱에 알린다. */
    static void poke() {
        MainActivity a = live.get();
        if (a != null) a.runOnUiThread(a::notifyWeb);
    }

    private void notifyWeb() {
        if (web != null) web.evaluateJavascript("window.dispatchEvent(new Event('budger-native'))", null);
    }

    private boolean ours() {
        Uri u = Uri.parse(curUrl == null ? "" : curUrl);
        return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith("/budger");
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(Color.parseColor("#0b0b0c"));
        getWindow().setNavigationBarColor(Color.parseColor("#0b0b0c"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0b0b0c"));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " BudgerApp/" + BuildConfigLite.VERSION);
        web.addJavascriptInterface(new Bridge(), "BudgerNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith("/budger")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) { curUrl = url; }
            @Override public void onPageFinished(WebView v, String url) { curUrl = url; notifyWeb(); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            // 내역 파일·캡처 고르기
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try { startActivityForResult(p.createIntent(), 7); } catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        web.loadUrl(startUrl(getIntent()));
        // 설치 직후 한 번: 알림 접근 설정을 바로 연다 (켜고 돌아오면 웹앱이 이어서 지난 내역 가져오기)
        android.content.SharedPreferences sp = getSharedPreferences("budger_app", MODE_PRIVATE);
        if (!notiOn() && !sp.getBoolean("asked", false)) {
            sp.edit().putBoolean("asked", true).apply();
            web.postDelayed(() -> { try { startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); } catch (Exception ignored) {} }, 1200);
        }
    }

    private String startUrl(Intent i) {
        if (i != null && Intent.ACTION_SEND.equals(i.getAction())) {
            String t = i.getStringExtra(Intent.EXTRA_TEXT);
            if (!TextUtils.isEmpty(t)) return HOME + "?src=share&text=" + Uri.encode(t);
        }
        return HOME;
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (i != null && Intent.ACTION_SEND.equals(i.getAction())) web.loadUrl(startUrl(i));
    }

    @Override protected void onResume() { super.onResume(); live = new WeakReference<>(this); notifyWeb(); }
    @Override protected void onPause() { super.onPause(); live = new WeakReference<>(null); }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == 7 && fileCb != null) { fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data)); fileCb = null; return; }
        super.onActivityResult(req, res, data);
    }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    private boolean notiOn() {
        String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        return flat != null && flat.contains(new ComponentName(this, NotiListener.class).flattenToString());
    }

    /** 웹앱(우리 주소일 때만)이 부르는 다리 */
    class Bridge {
        @JavascriptInterface public String drain() { return ours() ? Inbox.drain(MainActivity.this) : "[]"; }
        @JavascriptInterface public String perms() {
            if (!ours()) return "{}";
            try {
                JSONObject o = new JSONObject();
                o.put("noti", notiOn());
                o.put("waiting", Inbox.size(MainActivity.this));
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void openNotiSettings() {
            if (!ours()) return;
            runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); } catch (Exception ignored) {} });
        }
    }
}
