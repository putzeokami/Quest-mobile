package com.vrhome.mobile;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.ContactsContract;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.lang.ref.WeakReference;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** Tela única: mostra a cena 3D em tela cheia e responde aos pedidos dela. */
public class MainActivity extends Activity {
    static final String HOST = "vrhome.local";
    private static final int REQ_CONTACT = 7, REQ_MIC = 8, REQ_STORAGE = 9, REQ_FILE = 10;
    private static WeakReference<MainActivity> ref = new WeakReference<>(null);
    private WebView web;
    private FrameLayout root;
    private SurfaceView screen;
    private ScreenHost shown;
    private PermissionRequest micReq;
    private android.webkit.ValueCallback<Uri[]> files;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        ref = new WeakReference<>(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        Shell.listen();
        build();
    }

    private void build() {
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // só para ler o vídeo que a pessoa escolheu
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(this), "AndroidVR");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new WebChromeClient() {
            // escolher um vídeo do celular para tocar no painel
            @Override public boolean onShowFileChooser(WebView v, android.webkit.ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (files != null) files.onReceiveValue(null);
                files = cb;
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("video/*"), REQ_FILE); }
                catch (Exception e) { files = null; return false; }
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest r) {
                boolean audio = false;
                for (String x : r.getResources()) audio |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x);
                if (!audio || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                else { micReq = r; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC); }
            }
        });
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        screen = null; shown = null;
        setContentView(root);
        immersive();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** Tela cheia: a imagem do app ou do site fica atrás da página, que passa a ser só os botões por cima. */
    void full(ScreenHost s, float x, float y, float w, float h) {
        if (web == null) return;
        if (screen != null && shown != s) { root.removeView(screen); screen = null; shown = null; }
        web.setBackgroundColor(s == null ? Color.BLACK : Color.TRANSPARENT);
        if (s == null) return;
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(Math.round(w * web.getWidth()), Math.round(h * web.getHeight()));
        p.leftMargin = Math.round(x * web.getWidth());
        p.topMargin = Math.round(y * web.getHeight());
        if (screen != null) { screen.setLayoutParams(p); return; }
        shown = s;
        screen = new SurfaceView(this);
        screen.getHolder().setFixedSize(s.w, s.h);
        screen.getHolder().addCallback(new SurfaceHolder.Callback() {
            @Override public void surfaceCreated(SurfaceHolder q) { s.full(q.getSurface()); }
            @Override public void surfaceChanged(SurfaceHolder q, int f, int a, int b) { }
            @Override public void surfaceDestroyed(SurfaceHolder q) { s.full(null); }
        });
        root.addView(screen, 0, p);
    }

    /** Entrega os arquivos do app e os ícones; nada disso passa pela internet. */
    private class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            try {
                if ("/index.html".equals(u.getPath())) return ok("text/html", getAssets().open("index.html"));
                if (u.getPathSegments().size() == 2 && "stream".equals(u.getPathSegments().get(0))) {
                    ScreenHost s = ScreenHost.ALL.get(u.getPathSegments().get(1));
                    if (s != null) return ok("application/octet-stream", s.stream());
                }
                if (u.getPathSegments().size() == 2 && "icon".equals(u.getPathSegments().get(0))) return ok("image/png", new ByteArrayInputStream(icon(u.getPathSegments().get(1))));
            } catch (Exception ignored) { }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }
        private WebResourceResponse ok(String mime, java.io.InputStream in) {
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", mime.startsWith("image") ? "max-age=600" : "no-cache");
            return new WebResourceResponse(mime, mime.startsWith("text") ? "utf-8" : null, 200, "OK", h, in);
        }
        // a ponte Java só pode existir para a página do próprio app: qualquer outro site abre no navegador
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
            return true;
        }
        // se o Android matar o processo de vídeo por falta de memória, a cena volta em vez de ficar preta
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            ScreenHost.closeAll();
            if (web != null) { WebView old = web; web = null; old.destroy(); }
            if (!isFinishing()) build();
            return true;
        }
    }

    private byte[] icon(String pkg) throws Exception {
        Drawable d = getPackageManager().getApplicationIcon(pkg);
        int n = 144;
        Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
        d.setBounds(0, 0, n, n);
        d.draw(new Canvas(b));
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 100, o);
        b.recycle();
        return o.toByteArray();
    }

    static void event(String name, String json) {
        MainActivity a = ref.get();
        if (a == null) return;
        a.runOnUiThread(() -> { if (a.web != null) a.web.evaluateJavascript("window.__vr&&window.__vr['" + name + "']&&window.__vr['" + name + "'](" + json + ")", null); });
    }

    void pickContact() {
        try { startActivityForResult(new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI), REQ_CONTACT); } catch (Exception ignored) { }
    }
    void askMic() { if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC); }
    void askStorage() { requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_STORAGE); }

    @Override public void onRequestPermissionsResult(int q, String[] p, int[] g) {
        if (q == REQ_MIC && micReq != null) {
            if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) micReq.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else micReq.deny();
            micReq = null;
        }
    }

    // o seletor da agenda dá acesso só ao contato escolhido, sem pedir a agenda inteira
    @Override protected void onActivityResult(int q, int r, Intent d) {
        super.onActivityResult(q, r, d);
        if (q == REQ_FILE) { if (files != null) files.onReceiveValue(r == RESULT_OK && d != null && d.getData() != null ? new Uri[]{d.getData()} : null); files = null; return; }
        if (q != REQ_CONTACT || r != RESULT_OK || d == null || d.getData() == null) return;
        String[] cols = {ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER};
        try (Cursor c = getContentResolver().query(d.getData(), cols, null, null, null)) {
            if (c != null && c.moveToFirst()) event("contact", new JSONObject().put("name", c.getString(0)).put("tel", c.getString(1)).toString());
        } catch (Exception ignored) { }
    }

    private void back() { event("back", "null"); }
    @Override public void onBackPressed() { back(); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); immersive(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); immersive(); event("resume", "null"); }
    // só para de desenhar quando some de vez: uma janela por cima, ou um app aberto no painel, não congela a cena
    @Override protected void onStop() { if (web != null) web.onPause(); super.onStop(); }
    @Override protected void onStart() { super.onStart(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { ScreenHost.closeAll(); if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }

    @SuppressWarnings("deprecation") private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
}
