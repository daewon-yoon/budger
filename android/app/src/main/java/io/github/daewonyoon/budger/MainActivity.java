package io.github.daewonyoon.budger;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.text.TextUtils;
import android.webkit.GeolocationPermissions;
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
    static final String HOME = "https://mybudger.vercel.app/";
    static final String HOST = "mybudger.vercel.app";
    private static WeakReference<MainActivity> live = new WeakReference<>(null);
    private WebView web;
    private volatile String curUrl = HOME;
    private ValueCallback<Uri[]> fileCb;
    private Uri camUri;
    private GeolocationPermissions.Callback geoCb;
    private String geoOrigin;

    /** 새 글이 들어오면, 앱이 떠 있을 때 웹앱에 알린다. */
    static void poke() {
        MainActivity a = live.get();
        if (a != null) a.runOnUiThread(a::notifyWeb);
    }

    private void notifyWeb() {
        if (web != null) web.evaluateJavascript("window.dispatchEvent(new Event('budger-native'))", null);
    }

    /** 그림 하나를 base64로(15MB까지). 못 읽으면 빈 글 */
    private String readB64(Uri u) {
        try (java.io.InputStream in = getContentResolver().openInputStream(u)) {
            if (in == null) return "";
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[65536]; int n; long tot = 0;
            while ((n = in.read(buf)) > 0) { bo.write(buf, 0, n); tot += n; if (tot > 15_000_000) return ""; }
            return android.util.Base64.encodeToString(bo.toByteArray(), android.util.Base64.NO_WRAP);
        } catch (Exception e) { return ""; }
    }

    private boolean ours() {
        Uri u = Uri.parse(curUrl == null ? "" : curUrl);
        return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null;
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(Color.parseColor("#0b0b0c"));
        getWindow().setNavigationBarColor(Color.parseColor("#0b0b0c"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0b0b0c"));
        // 안드로이드 15+ 는 화면을 상태 표시줄·내비게이션 바 밑까지 늘린다: 그 높이(와 키보드)만큼 안쪽 여백을 준다
        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0b0b0c"));
        root.addView(web);
        setContentView(root);
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, ins) -> {
                android.graphics.Insets sb = ins.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.ime() | android.view.WindowInsets.Type.displayCutout());
                v.setPadding(sb.left, sb.top, sb.right, sb.bottom);
                return android.view.WindowInsets.CONSUMED;
            });
        }
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // 디버그 빌드만: 에뮬레이터 점검용
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setGeolocationEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        String av = BuildConfigLite.VERSION; try { av = String.valueOf(getPackageManager().getPackageInfo(getPackageName(), 0).getLongVersionCode()); } catch (Exception ignored) {}
        String src = "other"; try { String ip = getPackageManager().getInstallerPackageName(getPackageName()); if ("com.android.vending".equals(ip)) src = "play"; } catch (Exception ignored) {}
        s.setUserAgentString(s.getUserAgentString() + " BudgerApp/" + av + " BudgerSrc/" + src);
        web.addJavascriptInterface(new Bridge(), "BudgerNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost()) && u.getPath() != null) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) { curUrl = url; }
            @Override public void onPageFinished(WebView v, String url) { curUrl = url; notifyWeb(); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            // 근처 가게: 사용자가 버튼을 눌렀을 때만 웹앱이 묻는다. 우리 주소에만 허락, 기억하지 않음
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                Uri o = Uri.parse(origin);
                if (!HOST.equals(o.getHost())) { cb.invoke(origin, false, false); return; }
                if (checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    cb.invoke(origin, true, false); return;
                }
                geoCb = cb; geoOrigin = origin;
                requestPermissions(new String[]{android.Manifest.permission.ACCESS_COARSE_LOCATION}, 8);
            }
            // 내역 파일·캡처 고르기
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                // capture 속성(카드 앞면 찍기)이면 바로 카메라. 사진은 앱 안 임시 폴더에만 (사진첩에 안 남김)
                if (p.isCaptureEnabled()) {
                    try {
                        java.io.File dir = new java.io.File(getCacheDir(), "shots"); dir.mkdirs();
                        java.io.File[] old = dir.listFiles(); if (old != null) for (java.io.File f : old) f.delete();
                        java.io.File f = new java.io.File(dir, "cam-" + System.currentTimeMillis() + ".jpg");
                        camUri = androidx.core.content.FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                        Intent c = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
                        c.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, camUri);
                        c.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivityForResult(c, 9);
                        return true;
                    } catch (Exception e) { camUri = null; /* 카메라 앱이 없으면 사진첩으로 */ }
                }
                // 사진첩·파일 고르기. 여러 장(캡처 여러 장)도 받는다. p.createIntent()는 여러 장 결과를 못 읽어서 직접 만든다
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                String[] acc = p.getAcceptTypes();
                String type = acc != null && acc.length > 0 && acc[0] != null && !acc[0].isEmpty() && !acc[0].startsWith(".") ? acc[0] : "*/*";
                i.setType(type);
                if (acc != null && acc.length > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, acc);
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(Intent.createChooser(i, null), 7); } catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        web.loadUrl(startUrl(getIntent()));
        // 설치 직후 한 번: 무엇을 읽는지 먼저 알리고, 동의하면 알림 접근 설정을 연다 (켜고 돌아오면 웹앱이 이어서 가져오기)
        android.content.SharedPreferences sp = getSharedPreferences("budger_app", MODE_PRIVATE);
        if (!notiOn() && !sp.getBoolean("asked", false)) {
            sp.edit().putBoolean("asked", true).apply();
            web.postDelayed(this::askNoti, 1200);
        }
    }

    /** 이 빌드에 문자 권한이 들어 있나 (Play용 빌드는 없음) */
    private boolean smsDeclared() {
        try {
            String[] ps = getPackageManager().getPackageInfo(getPackageName(), android.content.pm.PackageManager.GET_PERMISSIONS).requestedPermissions;
            if (ps != null) for (String s : ps) if (android.Manifest.permission.READ_SMS.equals(s)) return true;
        } catch (Exception ignored) {}
        return false;
    }

    private boolean smsOn() {
        return checkSelfPermission(android.Manifest.permission.READ_SMS) == android.content.pm.PackageManager.PERMISSION_GRANTED
            && checkSelfPermission(android.Manifest.permission.RECEIVE_SMS) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }

    /** '문자도 읽기': 무엇을 읽는지 먼저 알리고 동의하면 권한을 묻는다 (Play 정책: 눈에 띄는 고지) */
    private void askSms() {
        if (isFinishing()) return;
        if (smsOn()) { backfillSms(); return; }
        new android.app.AlertDialog.Builder(this)
            .setTitle("카드·은행 문자도 읽기")
            .setMessage("Budger가 받은 문자 중 카드 승인·입출금 문자만 골라 장부에 적어요.\n\n"
                + "• 켜면 지난 3달 치 카드·은행 문자를 한 번 가져와요.\n"
                + "• 금액과 승인·입출금 말이 함께 있는 문자만 남기고, 다른 문자는 읽고 바로 버려요. 저장하거나 보내지 않아요.\n"
                + "• 남긴 문자는 이 폰 안에서만 장부로 옮겨요.\n\n"
                + "설정에서 언제든 끌 수 있어요.")
            .setPositiveButton("동의하고 켜기", (d, w) -> requestPermissions(new String[]{ android.Manifest.permission.READ_SMS, android.Manifest.permission.RECEIVE_SMS }, 10))
            .setNegativeButton("나중에", null)
            .show();
    }

    private void backfillSms() {
        new Thread(() -> { int n = SmsIn.backfill(this); runOnUiThread(() -> { notifyWeb(); android.widget.Toast.makeText(this, n > 0 ? "지난 문자 " + n + "건을 가져왔어요" : "가져올 카드·은행 문자가 없어요", android.widget.Toast.LENGTH_SHORT).show(); }); }).start();
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == 10) { if (smsOn()) backfillSms(); return; }
        if (code == 21) { if (Exp.has(this, android.Manifest.permission.ACCESS_FINE_LOCATION) && android.os.Build.VERSION.SDK_INT >= 29 && !Exp.has(this, android.Manifest.permission.ACCESS_BACKGROUND_LOCATION)) requestPermissions(new String[]{android.Manifest.permission.ACCESS_BACKGROUND_LOCATION}, 22); return; }
        if (code == 22) return;
        if (code == 23) { web.evaluateJavascript("window.__budgerLoc && window.__budgerLoc()", null); return; }
        if (code == 8 && geoCb != null) {
            boolean ok = res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED;
            geoCb.invoke(geoOrigin, ok, false);
            geoCb = null; geoOrigin = null;
        }
    }

    /** 알림 접근을 켜기 전에 보여 주는 안내 (Play 정책: 눈에 띄는 고지와 동의) */
    private void askNoti() {
        if (isFinishing() || notiOn()) return;
        new android.app.AlertDialog.Builder(this)
            .setTitle("결제 알림으로 자동 기록")
            .setMessage("Budger가 카드·은행 결제 알림을 읽어 장부에 자동으로 적어요.\n\n"
                + "• 카드사·은행·간편결제 앱 알림과 카드·은행 문자 알림만 봐요.\n"
                + "• 그중 금액과 결제·입출금 말이 함께 있는 글만 남기고, 다른 알림은 바로 버려요.\n"
                + "• 남긴 글은 이 폰 안에만 두고, 장부에 옮기면 지워요. 가게 이름을 분류할 때만 숫자를 가린 이름 조각을 서버로 보내고, 서버는 저장하지 않아요.\n\n"
                + "다음 화면에서 Budger를 켜 주세요. 설정에서 언제든 끌 수 있어요.")
            .setPositiveButton("동의하고 켜기", (d, w) -> openNoti())
            .setNegativeButton("나중에", null)
            .show();
    }

    private void openNoti() {
        try { startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); } catch (Exception ignored) {}
    }

    /** 다른 앱(갤러리·카드 앱)에서 캡처를 공유로 보내면: 이 폰 안에 받아 두고 웹이 하나씩 읽어 간다(밖으로 안 보냄) */
    private static final java.util.ArrayList<Uri> shared = new java.util.ArrayList<>();
    private boolean takeImages(Intent i) {
        if (i == null || i.getType() == null || !i.getType().startsWith("image/")) return false;
        java.util.ArrayList<Uri> got = new java.util.ArrayList<>();
        try {
            if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) { java.util.ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (l != null) got.addAll(l); }
            else if (Intent.ACTION_SEND.equals(i.getAction())) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) got.add(u); }
        } catch (Exception ignored) {}
        if (got.isEmpty()) return false;
        synchronized (shared) { shared.clear(); for (Uri u : got) if (shared.size() < 20) shared.add(u); }
        return true;
    }
    private static boolean isShare(Intent i) { return i != null && (Intent.ACTION_SEND.equals(i.getAction()) || Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())); }

    /** 구글 로그인에서 돌아옴: budger://auth?code=… (구글은 WebView 로그인을 막아서 바깥 브라우저로 다녀온다) */
    private static String authBack(Intent i) {
        if (i == null || !Intent.ACTION_VIEW.equals(i.getAction()) || i.getData() == null) return null;
        Uri d = i.getData();
        if (!"budger".equals(d.getScheme()) || !"auth".equals(d.getHost())) return null;
        String code = d.getQueryParameter("code"), err = d.getQueryParameter("error_description");
        if (!TextUtils.isEmpty(code)) return HOME + "?auth=1&code=" + Uri.encode(code);
        return HOME + "?auth=1&error_description=" + Uri.encode(TextUtils.isEmpty(err) ? "로그인을 마치지 못했어요" : err);
    }

    private String startUrl(Intent i) {
        String ab = authBack(i); if (ab != null) return ab;
        if (isShare(i) && takeImages(i)) return HOME + "?src=shareimg&n=" + shared.size();
        if (i != null && Intent.ACTION_SEND.equals(i.getAction())) {
            CharSequence cs = i.getCharSequenceExtra(Intent.EXTRA_TEXT); String t = cs == null ? null : cs.toString();
            if (!TextUtils.isEmpty(t)) return HOME + "?src=share&text=" + Uri.encode(t);
        }
        String o = openOf(i);
        if (o != null) return HOME + "?open=" + o;
        String v = viewOf(i);
        return v != null ? v : HOME;
    }

    /** 다른 앱이 버저 주소(https, 우리 호스트만)를 이 앱으로 열면 그 주소, 아니면 null */
    private static String viewOf(Intent i) {
        Uri u = i != null && Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : null;
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) ? u.toString() : null;
    }

    /** 위젯·바로가기에서 바로 열 화면: pay(버저 결제 추천, pay.cafe = 그 곳으로) · add(적기) · todo(확인할 거) · srch(전체 기록) · cycle(몸 리듬) · tx.<id>(그 기록) */
    private static String openOf(Intent i) {
        String o = i == null ? null : i.getStringExtra("open");
        return o != null && o.matches("pay|add|todo|srch|cycle|(pay|tx)\\.[A-Za-z0-9_-]{1,64}") ? o : null;
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (isShare(i) || authBack(i) != null) web.loadUrl(startUrl(i));
        else if (viewOf(i) != null) web.loadUrl(viewOf(i));
        else if (openOf(i) != null) web.evaluateJavascript("window.__budgerOpen && window.__budgerOpen('" + openOf(i) + "')", null);
    }

    @Override protected void onResume() { super.onResume(); live = new WeakReference<>(this); notifyWeb(); }
    @Override protected void onPause() { super.onPause(); live = new WeakReference<>(null); }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == 7 && fileCb != null) {
            Uri[] out = null;
            if (res == RESULT_OK && data != null) {
                if (data.getClipData() != null) { int n = data.getClipData().getItemCount(); out = new Uri[n]; for (int k = 0; k < n; k++) out[k] = data.getClipData().getItemAt(k).getUri(); }
                else if (data.getData() != null) out = new Uri[] { data.getData() };
            }
            fileCb.onReceiveValue(out); fileCb = null; return;
        }
        if (req == 9 && fileCb != null) {
            fileCb.onReceiveValue(res == RESULT_OK && camUri != null ? new Uri[] { camUri } : null); fileCb = null; camUri = null; return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    private boolean notiOn() {
        String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        return flat != null && flat.contains(new ComponentName(this, NotiListener.class).flattenToString());
    }

    /** 웹앱(우리 주소일 때만)이 부르는 다리 */
    private void ocrDone(String id, String json) {
        final String js = "window.__budgerOcr && window.__budgerOcr('" + id + "', " + (json == null ? "null" : JSONObject.quote(json)) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    class Bridge {
        /** 이 앱이 budger://auth 로 구글 로그인 돌아오기를 받을 수 있는지 (옛 빌드엔 없음) */
        @JavascriptInterface public boolean authScheme() { return ours(); }
        /** 구글 로그인 주소만 바깥 브라우저로 연다 */
        @JavascriptInterface public void openExternal(String url) {
            if (!ours() || url == null) return;
            Uri u = Uri.parse(url);
            if (!"https".equals(u.getScheme()) || u.getHost() == null || u.getPath() == null || !u.getHost().endsWith(".supabase.co") || !u.getPath().startsWith("/auth/v1/authorize")) return;
            runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {} });
        }
        /** 홈 화면 위젯에 보일 요약(이 폰 안에만 저장) */
        @JavascriptInterface public void widget(String json) { if (ours()) BudgerWidget.save(MainActivity.this, json); }
        /** 위젯에서 누른 분류·빨리 적기·되돌리기 (가져가면 비움) */
        @JavascriptInterface public String widgetTake() { return ours() ? BudgerWidget.take(MainActivity.this) : "{}"; }
        /** 미리 알림(몸 리듬) 날짜 목록. 이 폰 안에만 */
        @JavascriptInterface public void remind(String json) { if (ours()) Remind.set(MainActivity.this, json); }
        @JavascriptInterface public String drain() { return ours() ? Inbox.drain(MainActivity.this) : "[]"; }
        @JavascriptInterface public String perms() {
            if (!ours()) return "{}";
            try {
                JSONObject o = new JSONObject();
                o.put("noti", notiOn());
                o.put("sms", smsOn());
                o.put("smsOk", smsDeclared());
                o.put("waiting", Inbox.size(MainActivity.this));
                o.put("seen", Inbox.seenAt(MainActivity.this, "seen"));
                o.put("pay", Inbox.seenAt(MainActivity.this, "pay"));
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }
        /** 캡처 글자 읽기: 폰 안 ML Kit(한국어+영어). 사진은 폰 밖으로 안 나간다. 끝나면 window.__budgerOcr(id, json) */
        @JavascriptInterface public void ocr(String id, String b64) {
            if (!ours()) return;
            final String sid = id == null ? "" : id.replaceAll("[^A-Za-z0-9_-]", "");
            try {
                byte[] bytes = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
                android.graphics.Bitmap bmp = android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bmp == null) { ocrDone(sid, null); return; }
                com.google.mlkit.vision.common.InputImage img = com.google.mlkit.vision.common.InputImage.fromBitmap(bmp, 0);
                com.google.mlkit.vision.text.TextRecognizer rec = com.google.mlkit.vision.text.TextRecognition.getClient(
                    new com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions.Builder().build());
                rec.process(img)
                    .addOnSuccessListener(text -> {
                        try {
                            org.json.JSONArray arr = new org.json.JSONArray();
                            for (com.google.mlkit.vision.text.Text.TextBlock b : text.getTextBlocks())
                                for (com.google.mlkit.vision.text.Text.Line l : b.getLines()) {
                                    android.graphics.Rect r = l.getBoundingBox(); if (r == null) continue;
                                    JSONObject o = new JSONObject();
                                    o.put("text", l.getText()); o.put("x0", r.left); o.put("y0", r.top); o.put("x1", r.right); o.put("y1", r.bottom);
                                    arr.put(o);
                                }
                            JSONObject res = new JSONObject(); res.put("lines", arr);
                            ocrDone(sid, res.toString());
                        } catch (Exception e) { ocrDone(sid, null); }
                        rec.close();
                    })
                    .addOnFailureListener(e -> { ocrDone(sid, null); rec.close(); });
            } catch (Throwable e) { ocrDone(sid, null); }
        }
        @JavascriptInterface public int sharedCount() { if (!ours()) return 0; synchronized (shared) { return shared.size(); } }
        /** k번째 공유 캡처를 base64로(한 번 읽으면 목록에서 뺄 수 있게 clearShared) */
        @JavascriptInterface public String sharedImage(int k) {
            if (!ours()) return "";
            Uri u; synchronized (shared) { if (k < 0 || k >= shared.size()) return ""; u = shared.get(k); }
            return readB64(u);
        }
        @JavascriptInterface public void clearShared() { if (ours()) synchronized (shared) { shared.clear(); } }
        /** 입력줄 '넣기'를 누른 그때만: 복사해 둔 글이나 그림 하나. {"text":…} · {"img":base64} · {}(비었거나 비밀번호처럼 민감 표시된 것) */
        @JavascriptInterface public String clip() {
            if (!ours()) return "{}";
            try {
                android.content.ClipboardManager cm = getSystemService(android.content.ClipboardManager.class);
                android.content.ClipDescription d = cm == null ? null : cm.getPrimaryClipDescription();
                if (d == null) return "{}";
                boolean img = d.hasMimeType("image/*");
                if (!img && !d.hasMimeType("text/*")) return "{}";
                if (d.getExtras() != null && d.getExtras().getBoolean("android.content.extra.IS_SENSITIVE")) return "{}";
                android.content.ClipData c = cm.getPrimaryClip();
                if (c == null || c.getItemCount() == 0) return "{}";
                if (img && c.getItemAt(0).getUri() != null) { String b = readB64(c.getItemAt(0).getUri()); return b.isEmpty() ? "{}" : new JSONObject().put("img", b).toString(); }
                CharSequence t = c.getItemAt(0).getText();
                return t == null || t.length() > 20000 ? "{}" : new JSONObject().put("text", t.toString()).toString();
            } catch (Exception e) { return "{}"; }
        }
        /** 내보내기: 웹뷰는 blob 내려받기를 못 하니, 앱 임시 폴더에 쓰고 폰의 '공유'로 넘긴다 (파일·드라이브·메일에 저장) */
        @JavascriptInterface public void saveFile(String name, String mime, String body) {
            if (!ours()) return;
            try {
                String safe = (name == null ? "budger.csv" : name).replaceAll("[^A-Za-z0-9._-]", "_");
                java.io.File dir = new java.io.File(getCacheDir(), "out"); dir.mkdirs();
                java.io.File f = new java.io.File(dir, safe);
                try (java.io.FileOutputStream o = new java.io.FileOutputStream(f)) { o.write(body.getBytes(java.nio.charset.StandardCharsets.UTF_8)); }
                Uri u = androidx.core.content.FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent s = new Intent(Intent.ACTION_SEND);
                s.setType(mime == null ? "text/csv" : mime);
                s.putExtra(Intent.EXTRA_STREAM, u);
                s.putExtra(Intent.EXTRA_TITLE, safe);
                s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> { try { startActivity(Intent.createChooser(s, "내보내기")); } catch (Exception ignored) {} });
            } catch (Exception ignored) {}
        }
        @JavascriptInterface public void askSms() { if (ours()) runOnUiThread(MainActivity.this::askSms); }
        @JavascriptInterface public String drops() { return ours() ? Inbox.drops(MainActivity.this) : "[]"; }
        @JavascriptInterface public void clearDrops() { if (ours()) Inbox.clearDrops(MainActivity.this); }
        /* 숨은 실험 스위치(버저 센서 층이 될지 재기). 직접 받는 APK에서만 권한이 있다 */
        @JavascriptInterface public String expState() { return ours() ? Exp.state(MainActivity.this) : "{}"; }
        @JavascriptInterface public void expOn(boolean v) { if (ours()) Exp.setOn(MainActivity.this, v); }
        @JavascriptInterface public void expClear() { if (ours()) Exp.clear(MainActivity.this); }
        @JavascriptInterface public String expWifi() { return ours() && Exp.on(MainActivity.this) ? Exp.wifi(MainActivity.this) : "{}"; }
        @JavascriptInterface public void expGeo() { if (ours() && Exp.on(MainActivity.this)) runOnUiThread(() -> Exp.geoSet(MainActivity.this)); }
        @JavascriptInterface public void expAskUsage() { if (ours()) runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)); } catch (Exception ignored) {} }); }
        @JavascriptInterface public void expAskLoc() {
            if (!ours()) return;
            runOnUiThread(() -> {
                if (!Exp.has(MainActivity.this, android.Manifest.permission.ACCESS_FINE_LOCATION)) requestPermissions(new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION}, 21);
                else if (android.os.Build.VERSION.SDK_INT >= 29 && !Exp.has(MainActivity.this, android.Manifest.permission.ACCESS_BACKGROUND_LOCATION)) requestPermissions(new String[]{android.Manifest.permission.ACCESS_BACKGROUND_LOCATION}, 22);
            });
        }
        /** 버저 버튼 장소 짐작: 지금 보이는 와이파이에서 매장 종류만(편의점·카페…). 실험 스위치와 무관, 위치 권한 있을 때만 */
        /** 가게 지문(실험): 지금 단서 묶음, 단골 지오펜스 걸기, 알림 허용 묻기 */
        @JavascriptInterface public String shopClues() { return ours() ? Shop.clues(MainActivity.this) : "{}"; }
        @JavascriptInterface public void shopFences(String json) { if (ours()) runOnUiThread(() -> Shop.setFences(MainActivity.this, json)); }
        @JavascriptInterface public void askNotiPost() { if (ours() && android.os.Build.VERSION.SDK_INT >= 33) runOnUiThread(() -> requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 24)); }
        @JavascriptInterface public boolean notiPostOn() { return android.os.Build.VERSION.SDK_INT < 33 || Exp.has(MainActivity.this, android.Manifest.permission.POST_NOTIFICATIONS); }
        @JavascriptInterface public String wifiNow() { return ours() ? Exp.wifiHashes(MainActivity.this) : "[]"; }
        @JavascriptInterface public String wifiPlace() { return ours() ? Exp.wifi(MainActivity.this, false) : "{}"; }
        @JavascriptInterface public void askFineLoc() {
            if (!ours()) return;
            runOnUiThread(() -> { if (!Exp.has(MainActivity.this, android.Manifest.permission.ACCESS_FINE_LOCATION)) requestPermissions(new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION}, 23); });
        }
        /** 버저 버튼 '낼게요': 고른 결제 앱 열기(목록에 있는 결제 앱만) */
        @JavascriptInterface public boolean openPay(String pkg) {
            if (!ours() || pkg == null) return false;
            boolean okPkg = false; for (String[] p : Exp.PAY) if (p[0].equals(pkg)) okPkg = true;
            if (!okPkg) return false;
            Intent i = getPackageManager().getLaunchIntentForPackage(pkg);
            if (i == null) return false;
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { startActivity(i); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public String payApps() {
            org.json.JSONArray a = new org.json.JSONArray();
            for (String[] p : Exp.PAY) if (getPackageManager().getLaunchIntentForPackage(p[0]) != null) a.put(p[0]);
            return a.toString();
        }
        @JavascriptInterface public void openNotiSettings() {
            if (!ours()) return;
            runOnUiThread(MainActivity.this::askNoti);
        }
    }
}
