package com.vrhome.mobile;

import android.app.Presentation;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.view.Display;
import android.view.InputDevice;
import android.view.KeyCharacterMap;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.View;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONObject;

/** Uma tela virtual (site ou app) cuja imagem é enviada, em H.264, para um painel da cena 3D. */
class ScreenHost {
    private static final AtomicInteger SEQ = new AtomicInteger();
    static final Map<String, ScreenHost> ALL = new ConcurrentHashMap<>();

    final String id = "t" + SEQ.incrementAndGet() + "-" + Long.toHexString(System.nanoTime());
    private final MainActivity a;
    private final boolean web;
    final int w, h;
    private final int dpi, fps;
    private final LinkedBlockingQueue<byte[]> queue = new LinkedBlockingQueue<>();
    private final HandlerThread thread = new HandlerThread("tela");
    private MediaCodec enc;
    private Surface surface;
    private byte[] csd = new byte[0];
    private volatile boolean closed, waitKey;
    private VirtualDisplay vd;
    private Page page;
    private volatile int shellDisplay = -1;
    private volatile Surface view; // quando está em tela cheia, a imagem vai direto para cá
    private static class Finger { int key, id; float x, y; }
    private final ArrayList<Finger> fingers = new ArrayList<>();
    private long down;
    private float dx, dy;
    private boolean moved;
    private volatile boolean asked;

    private ScreenHost(MainActivity a, boolean web, int w, int h, int fps) {
        this.a = a; this.web = web; this.w = w; this.h = h; this.fps = fps;
        // mesmo tamanho de letra em qualquer resolução
        dpi = web ? w * 300 / 1536 : Math.min(w, h) * 320 / 864;
    }

    static String open(MainActivity a, String kind, String target, int w, int h, int fps) {
        ScreenHost s = new ScreenHost(a, kind.equals("web"), w, h, fps);
        try { s.encoder(); } catch (Exception e) { s.close(); return ""; }
        ALL.put(s.id, s);
        if (s.web) a.runOnUiThread(() -> s.openWeb(target)); else new Thread(() -> s.openApp(target)).start();
        return s.id;
    }
    static void closeAll() { for (ScreenHost s : ALL.values()) s.close(); }

    // ---------- imagem ----------
    private void encoder() throws Exception {
        thread.start();
        MediaFormat f = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, w, h);
        f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
        f.setInteger(MediaFormat.KEY_BIT_RATE, (int) (w * (long) h * (fps > 30 ? 12 : 8)));
        f.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
        f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 10);
        f.setLong(MediaFormat.KEY_REPEAT_PREVIOUS_FRAME_AFTER, 100_000);
        f.setFloat("max-fps-to-encoder", fps);
        if (Build.VERSION.SDK_INT >= 29) f.setInteger(MediaFormat.KEY_MAX_B_FRAMES, 0);
        enc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC);
        enc.setCallback(new MediaCodec.Callback() {
            @Override public void onInputBufferAvailable(MediaCodec c, int i) { }
            @Override public void onOutputBufferAvailable(MediaCodec c, int i, MediaCodec.BufferInfo b) {
                try {
                    ByteBuffer o = c.getOutputBuffer(i);
                    if (o != null && b.size > 0) {
                        o.position(b.offset); o.limit(b.offset + b.size);
                        if ((b.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0) { csd = new byte[b.size]; o.get(csd); }
                        else push(o, b.size, (b.flags & MediaCodec.BUFFER_FLAG_KEY_FRAME) != 0, b.presentationTimeUs);
                    }
                    c.releaseOutputBuffer(i, false);
                } catch (IllegalStateException ignored) { }
            }
            @Override public void onError(MediaCodec c, MediaCodec.CodecException e) { event("error", "text", "O codificador de vídeo do celular falhou."); }
            @Override public void onOutputFormatChanged(MediaCodec c, MediaFormat m) { }
        }, new Handler(thread.getLooper()));
        enc.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
        surface = enc.createInputSurface();
        enc.start();
    }

    // pacote: tamanho (4), quadro-chave (1), tempo (8), dados
    private void push(ByteBuffer o, int size, boolean key, long ts) {
        if (queue.size() > 90) { queue.clear(); waitKey = true; keyframe(); }
        if (waitKey && !key) return;
        waitKey = false;
        int n = size + (key ? csd.length : 0);
        ByteBuffer p = ByteBuffer.allocate(13 + n);
        p.putInt(n).put((byte) (key ? 1 : 0)).putLong(ts);
        if (key) p.put(csd);
        p.put(o);
        queue.add(p.array());
    }

    void keyframe() {
        try { Bundle b = new Bundle(); b.putInt(MediaCodec.PARAMETER_KEY_REQUEST_SYNC_FRAME, 0); if (enc != null) enc.setParameters(b); } catch (IllegalStateException ignored) { }
    }

    /** Resposta que espera o próximo quadro sem prender as outras leituras da página. */
    InputStream stream() {
        return new InputStream() {
            private byte[] d; private int i;
            private void load() {
                if (d != null) return;
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                try {
                    byte[] f = closed ? null : queue.poll(600, TimeUnit.MILLISECONDS);
                    while (f != null) { o.write(f, 0, f.length); f = queue.poll(); }
                } catch (InterruptedException ignored) { }
                d = o.toByteArray();
            }
            @Override public int available() { load(); return d.length - i; }
            @Override public int read() { load(); return i < d.length ? d[i++] & 255 : -1; }
            @Override public int read(byte[] b, int off, int len) {
                load();
                if (i >= d.length) return -1;
                int n = Math.min(len, d.length - i);
                System.arraycopy(d, i, b, off, n); i += n;
                return n;
            }
        };
    }

    private void event(String type, Object... kv) {
        try {
            JSONObject j = new JSONObject().put("id", id).put("type", type);
            for (int i = 0; i + 1 < kv.length; i += 2) j.put((String) kv[i], kv[i + 1]);
            MainActivity.event("screen", j.toString());
        } catch (Exception ignored) { }
    }

    // ---------- navegador ----------
    private void openWeb(String url) {
        if (closed) return;
        try {
            DisplayManager dm = (DisplayManager) a.getSystemService(Context.DISPLAY_SERVICE);
            vd = dm.createVirtualDisplay("Navegador", w, h, dpi, surface, DisplayManager.VIRTUAL_DISPLAY_FLAG_PRESENTATION | DisplayManager.VIRTUAL_DISPLAY_FLAG_OWN_CONTENT_ONLY);
            page = new Page(a, vd.getDisplay(), url);
            page.show();
        } catch (Exception e) { event("error", "text", "Não consegui abrir o navegador: " + e.getMessage()); }
    }

    private class Page extends Presentation {
        final String first; WebView v; FrameLayout root; View full; WebChromeClient.CustomViewCallback fullCb;
        Page(Context c, Display d, String url) { super(c, d); first = url; }

        @Override protected void onCreate(Bundle b) {
            super.onCreate(b);
            getWindow().setFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED, WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
            getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM);
            root = new FrameLayout(getContext());
            root.setBackgroundColor(Color.WHITE);
            v = new WebView(getContext());
            root.addView(v);
            setContentView(root);
            WebSettings s = v.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setUseWideViewPort(true);
            s.setLoadWithOverviewMode(true);
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            v.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView x, WebResourceRequest r) { return blocked(r.getUrl(), r.hasGesture()); }
                @Override public void onPageStarted(WebView x, String u, Bitmap i) { state(5); }
                @Override public void onPageFinished(WebView x, String u) { state(100); }
                @Override public void doUpdateVisitedHistory(WebView x, String u, boolean r) { state(x.getProgress()); }
                @Override public void onReceivedError(WebView x, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) event("blocked", "text", "A página não abriu. Confira o endereço e a internet."); }
                @Override public boolean onRenderProcessGone(WebView x, RenderProcessGoneDetail d) { event("closed"); a.runOnUiThread(ScreenHost.this::close); return true; }
            });
            v.setWebChromeClient(new WebChromeClient() {
                @Override public void onProgressChanged(WebView x, int p) { state(p); }
                @Override public void onReceivedTitle(WebView x, String t) { state(x.getProgress()); }
                @Override public void onPermissionRequest(PermissionRequest r) { r.deny(); }
                @Override public void onShowCustomView(View f, CustomViewCallback cb) { if (full != null) { cb.onCustomViewHidden(); return; } full = f; fullCb = cb; f.setBackgroundColor(Color.BLACK); root.addView(f, new FrameLayout.LayoutParams(-1, -1)); v.setVisibility(View.INVISIBLE); }
                @Override public void onHideCustomView() { leaveFull(); }
            });
            v.setDownloadListener((u, ua, cd, m, n) -> event("blocked", "text", "O navegador do painel ainda não baixa arquivos."));
            v.requestFocus();
            v.loadUrl(first);
        }
        boolean leaveFull() {
            if (full == null) return false;
            root.removeView(full); full = null; v.setVisibility(View.VISIBLE);
            if (fullCb != null) fullCb.onCustomViewHidden();
            fullCb = null;
            return true;
        }
        void state(int p) { event("page", "url", v.getUrl() == null ? first : v.getUrl(), "title", v.getTitle() == null ? "" : v.getTitle(), "back", v.canGoBack(), "fwd", v.canGoForward(), "progress", p); }
    }

    // o painel só abre páginas da web: links que tentam abrir outro app param aqui
    private boolean blocked(Uri u, boolean gesture) {
        String s = u.getScheme();
        if ("https".equals(s) || "http".equals(s)) return false;
        if (gesture) event("blocked", "text", "O site tentou abrir outro aplicativo.");
        return true;
    }

    private static final String FOCUS = "(function(){var e=document.activeElement;while(e&&e.shadowRoot&&e.shadowRoot.activeElement)e=e.shadowRoot.activeElement;if(!e)return null;var t=(e.type||'').toLowerCase(),n=e.tagName,ok=n==='TEXTAREA'||e.isContentEditable||n==='INPUT'&&!/^(button|submit|checkbox|radio|range|color|file|image|reset|hidden)$/.test(t);if(!ok||e.readOnly||e.disabled)return null;var h=(e.enterKeyHint||'').toLowerCase(),f=e.form;return{pass:t==='password',value:t==='password'||e.isContentEditable?'':String(e.value||'').slice(0,300),label:(e.getAttribute('aria-label')||e.placeholder||'').slice(0,40),enter:n!=='TEXTAREA'&&!e.isContentEditable&&(t==='search'||h==='search'||h==='go'||/^(q|query|search|search_query|p)$/i.test(e.name||'')||!!(f&&(f.getAttribute('role')==='search'||/search|busca/i.test(f.action||''))))};})()";

    // ---------- apps, pelo Shizuku ----------
    private void openApp(String pkg) {
        try {
            Intent i = a.getPackageManager().getLaunchIntentForPackage(pkg);
            ComponentName c = i == null ? null : i.getComponent();
            if (c == null) { event("error", "text", "Este app não tem tela para abrir."); return; }
            IShell s = Shell.get(a);
            if (s == null) { event("error", "text", "O Shizuku não respondeu. Abra o Shizuku e toque em Iniciar."); return; }
            int d = s.createDisplay("Quest Mobile", w, h, dpi, view != null ? view : surface);
            if (closed) { s.release(d); return; }
            shellDisplay = d;
            String out = s.start(c.getPackageName() + "/" + c.getClassName(), d);
            if (out.contains("Error")) event("error", "text", out.contains("Permission") ? "O Android deste celular não deixou abrir este app no painel." : "Este app não abriu no painel.");
        } catch (Exception e) { android.util.Log.w("QuestMobile", "app no painel", e); event("error", "text", "Não deu para abrir no painel (" + e.getMessage() + ")."); }
    }

    // ---------- comandos vindos da cena ----------
    // cada dedo tem uma chave; o Android recebe todos juntos, como em uma tela de verdade
    synchronized void touch(int key, int action, float x, float y) {
        int at = -1;
        for (int i = 0; i < fingers.size(); i++) if (fingers.get(i).key == key) at = i;
        final long t0 = SystemClock.uptimeMillis();
        if (action == MotionEvent.ACTION_DOWN) {
            if (at >= 0) touch(key, MotionEvent.ACTION_UP, fingers.get(at).x, fingers.get(at).y);
            Finger f = new Finger();
            f.key = key; f.x = x; f.y = y;
            for (boolean used = true; used; ) { used = false; for (Finger o : fingers) if (o.id == f.id) used = true; if (used) f.id++; }
            fingers.add(f);
            at = fingers.size() - 1;
            if (at == 0) { down = t0; dx = x; dy = y; moved = false; } else moved = true;
        } else {
            if (at < 0) return;
            fingers.get(at).x = x; fingers.get(at).y = y;
        }
        if (Math.hypot(x - dx, y - dy) > 28) moved = true;
        final int n = fingers.size();
        final int act = action == MotionEvent.ACTION_MOVE ? action : n == 1 ? action : (action == MotionEvent.ACTION_DOWN ? MotionEvent.ACTION_POINTER_DOWN : MotionEvent.ACTION_POINTER_UP) | at << MotionEvent.ACTION_POINTER_INDEX_SHIFT;
        final int[] ids = new int[n];
        final float[] xy = new float[2 * n];
        for (int i = 0; i < n; i++) { ids[i] = fingers.get(i).id; xy[2 * i] = fingers.get(i).x; xy[2 * i + 1] = fingers.get(i).y; }
        if (action == MotionEvent.ACTION_UP) fingers.remove(at);
        final long t = down;
        final boolean tap = act == MotionEvent.ACTION_UP && !moved && t0 - t < 700;
        if (web) a.runOnUiThread(() -> {
            if (page == null || page.v == null) return;
            MotionEvent e = ShellService.fingers(t, act, ids, xy);
            View r = page.getWindow().getDecorView();
            r.dispatchTouchEvent(e);
            e.recycle();
            // depois de um toque, vê se um campo de texto ficou ativo para abrir o teclado da cena
            if (tap) { asked = false; for (int d : new int[]{250, 800}) r.postDelayed(() -> { if (page != null && page.full == null && !asked) page.v.evaluateJavascript(FOCUS, this::focus); }, d); }
        });
        else shell(s -> s.touches(shellDisplay, t, act, ids, xy));
    }
    private void focus(String j) {
        if (j == null || j.equals("null") || asked) return;
        asked = true;
        try { JSONObject o = new JSONObject(j); event("input", "pass", o.optBoolean("pass"), "value", o.optString("value"), "label", o.optString("label"), "enter", o.optBoolean("enter")); } catch (Exception ignored) { }
    }
    void scroll(float x, float y, float d) {
        if (!web) { shell(s -> s.scroll(shellDisplay, x, y, -d / 120f)); return; }
        a.runOnUiThread(() -> {
            if (page == null) return;
            MotionEvent.PointerProperties p = new MotionEvent.PointerProperties();
            MotionEvent.PointerCoords c = new MotionEvent.PointerCoords();
            c.x = x; c.y = y; c.setAxisValue(MotionEvent.AXIS_VSCROLL, -d / 90f);
            long t = SystemClock.uptimeMillis();
            MotionEvent e = MotionEvent.obtain(t, t, MotionEvent.ACTION_SCROLL, 1, new MotionEvent.PointerProperties[]{p}, new MotionEvent.PointerCoords[]{c}, 0, 0, 1, 1, 0, 0, InputDevice.SOURCE_MOUSE, 0);
            page.getWindow().getDecorView().dispatchGenericMotionEvent(e);
            e.recycle();
        });
    }
    void nav(String c, String arg) {
        a.runOnUiThread(() -> {
            if (page == null || page.v == null) return;
            WebView v = page.v;
            switch (c) {
                case "back": if (!page.leaveFull() && v.canGoBack()) v.goBack(); break;
                case "fwd": v.goForward(); break;
                case "reload": v.reload(); break;
                case "go": page.leaveFull(); if (arg.startsWith("https://") || arg.startsWith("http://")) v.loadUrl(arg); break;
            }
        });
    }
    void text(String t, boolean enter) {
        if (!web) { shell(s -> { s.text(shellDisplay, t); if (enter) s.key(shellDisplay, KeyEvent.KEYCODE_ENTER); }); return; }
        a.runOnUiThread(() -> {
            if (page == null) return;
            String q = JSONObject.quote(t);
            page.v.evaluateJavascript("(function(){var e=document.activeElement;while(e&&e.shadowRoot&&e.shadowRoot.activeElement)e=e.shadowRoot.activeElement;if(!e)return false;if(e.select&&!e.isContentEditable)e.select();return document.execCommand('insertText',false," + q + ");})()", r -> {
                if (page == null) return;
                if (!"true".equals(r)) { KeyEvent[] ev = KeyCharacterMap.load(KeyCharacterMap.VIRTUAL_KEYBOARD).getEvents(t.toCharArray()); if (ev != null) for (KeyEvent e : ev) page.v.dispatchKeyEvent(e); }
                if (enter) for (int k = 0; k < 2; k++) page.v.dispatchKeyEvent(new KeyEvent(k, KeyEvent.KEYCODE_ENTER));
            });
        });
    }
    void key(String k) { if (k.equals("back")) { if (web) nav("back", ""); else shell(s -> s.key(shellDisplay, KeyEvent.KEYCODE_BACK)); } }
    void pause(boolean p) {
        if (!web) {
            // o app continua aberto (a música não para), só deixa de gastar com a imagem
            try { Bundle b = new Bundle(); b.putInt(MediaCodec.PARAMETER_KEY_SUSPEND, p ? 1 : 0); if (enc != null) enc.setParameters(b); if (!p) keyframe(); } catch (IllegalStateException ignored) { }
            return;
        }
        a.runOnUiThread(() -> { if (page == null || page.v == null || vd == null) return; if (p) { page.v.onPause(); vd.setSurface(null); } else { vd.setSurface(view != null ? view : surface); page.v.onResume(); keyframe(); } });
    }

    /** Tela cheia: o Android desenha direto na tela do celular, sem codificar vídeo. Com null, volta para o painel. */
    void full(Surface s) {
        view = s;
        if (closed) return;
        if (web) { if (vd != null) vd.setSurface(s != null ? s : surface); }
        else {
            CountDownLatch done = new CountDownLatch(1);
            shell(x -> { try { x.surface(shellDisplay, s != null ? s : surface); } finally { done.countDown(); } });
            // a superfície antiga deixa de existir logo depois daqui
            if (s == null) try { done.await(300, TimeUnit.MILLISECONDS); } catch (InterruptedException ignored) { }
        }
        if (s == null) keyframe();
    }

    private interface Call { void run(IShell s) throws Exception; }
    private Handler io;
    private synchronized void shell(Call c) {
        if (shellDisplay < 0 || closed) return;
        if (io == null) { HandlerThread t = new HandlerThread("toques"); t.start(); io = new Handler(t.getLooper()); }
        io.post(() -> { IShell s = Shell.now(); if (s != null) try { c.run(s); } catch (Exception ignored) { } });
    }

    synchronized void close() {
        if (closed) return;
        closed = true;
        ALL.remove(id);
        final int d = shellDisplay;
        a.runOnUiThread(() -> { if (page != null) { if (page.v != null) { page.v.stopLoading(); page.v.destroy(); } page.dismiss(); page = null; } if (vd != null) vd.release(); });
        new Thread(() -> {
            if (d >= 0) { IShell s = Shell.now(); if (s != null) try { s.release(d); } catch (Exception ignored) { } }
            try { Thread.sleep(250); } catch (InterruptedException ignored) { }
            try { if (enc != null) { enc.stop(); enc.release(); } } catch (IllegalStateException ignored) { }
            if (surface != null) surface.release();
            thread.quitSafely();
            if (io != null) io.getLooper().quitSafely();
        }).start();
    }
}
