package com.vrhome.toque;
import android.app.Activity; import android.content.Context; import android.graphics.*; import android.os.Bundle; import android.util.Log; import android.view.*;
/** Jogo de mentira: mostra e registra cada dedo. Esquerda anda, direita gira a câmera. */
public class Main extends Activity {
    @Override protected void onCreate(Bundle b) { super.onCreate(b); setContentView(new V(this)); }
    static class V extends View {
        final Paint p = new Paint(1); MotionEvent last; int max; float px = .5f, py = .5f, cam; long t0; int frames; float jx, jy; int jid = -1, cid = -1; float jsx, jsy, cx;
        V(Context c) { super(c); }
        @Override public boolean onTouchEvent(MotionEvent e) {
            if (last != null) last.recycle(); last = MotionEvent.obtain(e); max = Math.max(max, e.getPointerCount());
            int i = e.getActionIndex(), a = e.getActionMasked(), id = e.getPointerId(i);
            if (a == 0 || a == 5) { if (e.getX(i) < getWidth() * .4f && jid < 0) { jid = id; jsx = e.getX(i); jsy = e.getY(i); } else if (cid < 0) { cid = id; cx = e.getX(i); } }
            if (a == 2) for (int k = 0; k < e.getPointerCount(); k++) { if (e.getPointerId(k) == jid) { jx = (e.getX(k) - jsx) / getHeight(); jy = (e.getY(k) - jsy) / getHeight(); } if (e.getPointerId(k) == cid) { cam += e.getX(k) - cx; cx = e.getX(k); } }
            if (a == 1 || a == 6 || a == 3) { if (id == jid) { jid = -1; jx = jy = 0; } if (id == cid) cid = -1; }
            if (a != 2) { StringBuilder s = new StringBuilder("a=" + a + " i=" + i + " n=" + e.getPointerCount()); for (int k = 0; k < e.getPointerCount(); k++) s.append(String.format(java.util.Locale.US, " #%d(%.3f,%.3f)", e.getPointerId(k), e.getX(k) / getWidth(), e.getY(k) / getHeight())); Log.i("TOQUE", s.toString()); }
            return true;
        }
        @Override protected void onDraw(Canvas c) {
            int w = getWidth(), h = getHeight(); px += jx * .06f; py += jy * .06f; px = Math.max(0, Math.min(1, px)); py = Math.max(.45f, Math.min(1, py));
            c.drawColor(0xff8cc8f0); p.setColor(0xff3f8f4f); c.drawRect(0, h * .45f, w, h, p); p.setColor(0xff2c6b3a); for (int i = -20; i < 40; i++) { float x = i * w / 10f + cam % (w / 10f); c.drawRect(x, h * .45f, x + 8, h, p); }
            p.setColor(0xffe04040); c.drawCircle(px * w, py * h, h * .05f, p); p.setColor(0x66ffffff); c.drawCircle(.14f * w, .70f * h, .15f * h, p); c.drawCircle(.937f * w, .873f * h, .06f * h, p);
            p.setColor(0xffffd040); if (last != null && last.getActionMasked() != 1) for (int k = 0; k < last.getPointerCount(); k++) c.drawCircle(last.getX(k), last.getY(k), h * .035f, p);
            p.setColor(-1); p.setTextSize(h * .06f); c.drawText("tela " + w + "x" + h + "  max dedos " + max + "  cam " + Math.round(cam) + "  px " + Math.round(px * 100) + "," + Math.round(py * 100), w * .2f, h * .1f, p);
            if (t0 == 0) t0 = System.nanoTime(); if (++frames % 120 == 0) { long t = System.nanoTime(); Log.i("TOQUE", "fps " + Math.round(120e9 / (t - t0)) + " cam=" + Math.round(cam) + " px=" + Math.round(px * 100) + "," + Math.round(py * 100)); t0 = t; }
            invalidate();
        }
    }
}
