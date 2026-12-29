package com.vrhome.mobile;

import android.annotation.SuppressLint;
import android.content.AttributionSource;
import android.content.Context;
import android.content.ContextWrapper;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.os.Build;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.InputEvent;
import android.view.KeyCharacterMap;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.Surface;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Processo separado, iniciado pelo Shizuku com a permissão do adb. Cria uma tela virtual,
 * abre o app escolhido nela e repassa os toques. Só existe enquanto o Quest Mobile está aberto.
 */
@SuppressLint({"PrivateApi", "DiscouragedPrivateApi", "BlockedPrivateApi", "SoonBlockedPrivateApi"})
public class ShellService extends IShell.Stub {
    private static final String SHELL = "com.android.shell";
    private final Map<Integer, VirtualDisplay> screens = new ConcurrentHashMap<>();
    private Context ctx;
    private Object input;
    private Method inject, setDisplay;

    public ShellService() { this(null); }
    public ShellService(Context base) { ctx = base; }

    // o Android confere se o pacote bate com o usuário do processo, que aqui é o "shell"
    private static class ShellContext extends ContextWrapper {
        ShellContext(Context c) { super(c); }
        @Override public String getPackageName() { return SHELL; }
        @Override public String getOpPackageName() { return SHELL; }
        @Override public Context getApplicationContext() { return this; }
        @Override public AttributionSource getAttributionSource() {
            return new AttributionSource.Builder(android.os.Process.myUid()).setPackageName(SHELL).build();
        }
    }

    private Context context() throws Exception {
        if (ctx instanceof ShellContext) return ctx;
        Context b = ctx;
        if (b == null) {
            Class<?> at = Class.forName("android.app.ActivityThread");
            Object t = at.getMethod("currentActivityThread").invoke(null);
            if (t == null) t = at.getMethod("systemMain").invoke(null);
            b = (Context) at.getMethod("getSystemContext").invoke(t);
        }
        return ctx = new ShellContext(b);
    }

    @Override public int createDisplay(String name, int w, int h, int dpi, Surface s) {
        try {
            // pública + só conteúdo próprio + toque + fecha os apps ao sair
            int f = 1 | (1 << 3) | (1 << 6) | (1 << 8);
            if (Build.VERSION.SDK_INT >= 33) f |= (1 << 10) | (1 << 11) | (1 << 12) | (1 << 13);
            if (Build.VERSION.SDK_INT >= 34) f |= (1 << 14) | (1 << 15);
            Constructor<DisplayManager> c = DisplayManager.class.getDeclaredConstructor(Context.class);
            c.setAccessible(true);
            DisplayManager dm = c.newInstance(context());
            VirtualDisplay d;
            try { d = dm.createVirtualDisplay(name, w, h, dpi, s, f); }
            catch (SecurityException e) { d = dm.createVirtualDisplay(name, w, h, dpi, s, 1 | (1 << 3) | (1 << 6) | (1 << 8)); }
            if (d == null) return -1;
            int id = d.getDisplay().getDisplayId();
            screens.put(id, d);
            return id;
        } catch (Throwable e) {
            Throwable r = e.getCause() != null ? e.getCause() : e;
            throw new IllegalStateException(r.getClass().getSimpleName() + ": " + r.getMessage());
        }
    }

    @Override public String start(String component, int display) {
        if (!component.matches("[\\w.]+/[\\w.$]+") || !screens.containsKey(display)) return "Error: destino inválido";
        try {
            Process p = new ProcessBuilder("am", "start", "--display", String.valueOf(display), "-a", "android.intent.action.MAIN",
                    "-c", "android.intent.category.LAUNCHER", "-f", "0x10200000", "-n", component).redirectErrorStream(true).start();
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            InputStream i = p.getInputStream();
            byte[] b = new byte[1024];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            p.waitFor();
            return o.toString();
        } catch (Exception e) { return "Error: " + e.getMessage(); }
    }

    private synchronized void send(InputEvent e, int display) {
        try {
            if (inject == null) {
                Class<?> c;
                try { c = Class.forName("android.hardware.input.InputManagerGlobal"); c.getMethod("injectInputEvent", InputEvent.class, int.class); }
                catch (ReflectiveOperationException x) { c = Class.forName("android.hardware.input.InputManager"); }
                input = c.getMethod("getInstance").invoke(null);
                inject = c.getMethod("injectInputEvent", InputEvent.class, int.class);
                setDisplay = InputEvent.class.getMethod("setDisplayId", int.class);
            }
            setDisplay.invoke(e, display);
            inject.invoke(input, e, 0);
        } catch (Exception x) { android.util.Log.w("QuestMobile", "toque", x); }
    }

    private static MotionEvent motion(long down, int action, float x, float y, int source, float scroll) {
        MotionEvent.PointerProperties p = new MotionEvent.PointerProperties();
        p.id = 0;
        p.toolType = MotionEvent.TOOL_TYPE_FINGER;
        MotionEvent.PointerCoords c = new MotionEvent.PointerCoords();
        c.x = x; c.y = y; c.size = 1;
        c.pressure = 1;
        if (scroll != 0) c.setAxisValue(MotionEvent.AXIS_VSCROLL, scroll);
        return MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, 1, new MotionEvent.PointerProperties[]{p}, new MotionEvent.PointerCoords[]{c}, 0, 0, 1, 1, 0, 0, source, 0);
    }

    // vários dedos no mesmo gesto: ids[i] é o dedo que está em xy[2i], xy[2i+1]
    @Override public void touches(int display, long down, int action, int[] ids, float[] xy) {
        if (screens.containsKey(display)) send(fingers(down, action, ids, xy), display);
    }
    static MotionEvent fingers(long down, int action, int[] ids, float[] xy) {
        int n = ids.length;
        MotionEvent.PointerProperties[] p = new MotionEvent.PointerProperties[n];
        MotionEvent.PointerCoords[] c = new MotionEvent.PointerCoords[n];
        for (int i = 0; i < n; i++) {
            p[i] = new MotionEvent.PointerProperties(); p[i].id = ids[i]; p[i].toolType = MotionEvent.TOOL_TYPE_FINGER;
            c[i] = new MotionEvent.PointerCoords(); c[i].x = xy[2 * i]; c[i].y = xy[2 * i + 1]; c[i].size = 1; c[i].pressure = 1;
        }
        return MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, n, p, c, 0, 0, 1, 1, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0);
    }
    // troca para onde a imagem do app vai: painel da cena ou tela cheia
    @Override public void surface(int display, Surface s) {
        VirtualDisplay d = screens.get(display);
        if (d != null) d.setSurface(s);
    }
    @Override public void scroll(int display, float x, float y, float d) {
        if (screens.containsKey(display)) send(motion(SystemClock.uptimeMillis(), MotionEvent.ACTION_SCROLL, x, y, InputDevice.SOURCE_MOUSE, d), display);
    }
    @Override public void key(int display, int code) {
        if (!screens.containsKey(display)) return;
        long t = SystemClock.uptimeMillis();
        for (int a = 0; a < 2; a++) send(new KeyEvent(t, t, a, code, 0, 0, KeyCharacterMap.VIRTUAL_KEYBOARD, 0, 0, InputDevice.SOURCE_KEYBOARD), display);
    }
    @Override public boolean text(int display, String s) {
        if (!screens.containsKey(display)) return false;
        KeyCharacterMap m = KeyCharacterMap.load(KeyCharacterMap.VIRTUAL_KEYBOARD);
        boolean all = true;
        for (char c : s.toCharArray()) {
            KeyEvent[] ev = m.getEvents(new char[]{c});
            // letras com acento não existem no teclado virtual do Android: vai a letra base
            if (ev == null) { all = false; ev = m.getEvents(new char[]{java.text.Normalizer.normalize(String.valueOf(c), java.text.Normalizer.Form.NFD).charAt(0)}); }
            if (ev != null) for (KeyEvent e : ev) send(e, display);
        }
        return all;
    }
    @Override public void release(int display) {
        VirtualDisplay d = screens.remove(display);
        if (d != null) d.release();
    }
    @Override public void destroy() {
        for (VirtualDisplay d : screens.values()) d.release();
        System.exit(0);
    }

    /** Só para teste pelo adb: abre um app numa tela virtual e grava a imagem. */
    public static void main(String[] a) throws Exception {
        android.os.Looper.prepareMainLooper();
        ShellService s = new ShellService();
        android.media.ImageReader r = android.media.ImageReader.newInstance(1280, 720, 1, 3);
        int id = s.createDisplay("teste", 1280, 720, 240, r.getSurface());
        System.out.println("tela " + id + " " + s.start(a[0], id));
        for (int k = 0; k < 3; k++) {
            Thread.sleep(5000);
            android.media.Image i = r.acquireLatestImage();
            System.out.println("imagem " + (i != null));
            if (i != null) {
                android.media.Image.Plane p = i.getPlanes()[0];
                android.graphics.Bitmap b = android.graphics.Bitmap.createBitmap(p.getRowStride() / p.getPixelStride(), 720, android.graphics.Bitmap.Config.ARGB_8888);
                b.copyPixelsFromBuffer(p.getBuffer());
                try (java.io.FileOutputStream f = new java.io.FileOutputStream(a[1] + k + ".png")) { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 90, f); }
                i.close();
            }
            long t = SystemClock.uptimeMillis();
            float x = Float.parseFloat(a[2]), y = Float.parseFloat(a[3]);
            s.touch(id, t, 0, x, y); Thread.sleep(60); s.touch(id, t, 1, x, y);
        }
        s.destroy();
    }
}
