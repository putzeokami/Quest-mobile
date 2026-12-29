package com.vrhome.mobile;

import android.app.ActivityManager;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.StatFs;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import java.io.File;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Funções do Android que a cena 3D pode chamar (window.AndroidVR). */
public class Bridge {
    private final MainActivity a;
    private final Map<String, Pending> pend = new HashMap<>();
    private int seq;

    private static class Pending { Uri uri; OutputStream out; }

    Bridge(MainActivity a) { this.a = a; }

    private void start(final Intent i) {
        a.runOnUiThread(() -> {
            try { a.startActivity(i); }
            catch (Exception e) { android.widget.Toast.makeText(a, "Nenhum app do celular abre isso", android.widget.Toast.LENGTH_SHORT).show(); }
        });
    }

    // ---------- aplicativos instalados ----------
    @JavascriptInterface public String getApps() {
        JSONArray out = new JSONArray();
        PackageManager pm = a.getPackageManager();
        Intent q = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> l = pm.queryIntentActivities(q, 0);
        Set<String> seen = new HashSet<>();
        for (ResolveInfo r : l) {
            String p = r.activityInfo.packageName;
            if (p.equals(a.getPackageName()) || !seen.add(p)) continue;
            try {
                ApplicationInfo ai = r.activityInfo.applicationInfo;
                out.put(new JSONObject().put("pkg", p).put("label", r.loadLabel(pm).toString())
                        .put("game", ai.category == ApplicationInfo.CATEGORY_GAME || (ai.flags & ApplicationInfo.FLAG_IS_GAME) != 0)
                        .put("social", ai.category == ApplicationInfo.CATEGORY_SOCIAL)
                        .put("time", pm.getPackageInfo(p, 0).firstInstallTime));
            } catch (Exception ignored) { }
        }
        return out.toString();
    }

    @JavascriptInterface public boolean launch(String p) {
        Intent i = a.getPackageManager().getLaunchIntentForPackage(p);
        if (i == null) return false;
        start(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        return true;
    }
    @JavascriptInterface public void appInfo(String p) { start(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + p))); }
    // o próprio Android pede a confirmação antes de remover
    @JavascriptInterface public void uninstall(String p) { start(new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + p))); }

    // ---------- telas dentro dos painéis ----------
    private ScreenHost sc(String id) { return id == null ? null : ScreenHost.ALL.get(id); }
    @JavascriptInterface public String screenOpen(String kind, String target, int w, int h, int fps) {
        if (w < 320 || h < 320 || w > 2048 || h > 2048) return "";
        if (kind.equals("web") && !target.startsWith("https://") && !target.startsWith("http://")) return "";
        return ScreenHost.open(a, kind, target, w, h, Math.max(15, Math.min(60, fps)));
    }
    @JavascriptInterface public void screenClose(String id) { ScreenHost s = sc(id); if (s != null) s.close(); }
    @JavascriptInterface public void screenPause(String id, boolean p) { ScreenHost s = sc(id); if (s != null) s.pause(p); }
    @JavascriptInterface public void screenKeyframe(String id) { ScreenHost s = sc(id); if (s != null) s.keyframe(); }
    @JavascriptInterface public void screenTouch(String id, int finger, int act, float x, float y) { ScreenHost s = sc(id); if (s != null) s.touch(finger, act, x, y); }
    @JavascriptInterface public boolean screenFull(String id, boolean on, float x, float y, float w, float h) {
        ScreenHost s = sc(id);
        if (on && s == null) return false;
        a.runOnUiThread(() -> a.full(on ? s : null, x, y, w, h));
        return true;
    }
    @JavascriptInterface public void screenScroll(String id, float x, float y, float d) { ScreenHost s = sc(id); if (s != null) s.scroll(x, y, d); }
    @JavascriptInterface public void screenNav(String id, String c, String arg) { ScreenHost s = sc(id); if (s != null) s.nav(c, arg); }
    @JavascriptInterface public void screenText(String id, String t, boolean enter) { ScreenHost s = sc(id); if (s != null) s.text(t, enter); }
    @JavascriptInterface public void screenKey(String id, String k) { ScreenHost s = sc(id); if (s != null) s.key(k); }
    @JavascriptInterface public String shizuku() { return Shell.state(); }
    @JavascriptInterface public void shizukuAsk() { a.runOnUiThread(Shell::ask); }

    // ---------- links que a pessoa escolheu abrir fora ----------
    @JavascriptInterface public void openUrl(String u) {
        Uri uri = Uri.parse(u);
        String s = uri.getScheme() == null ? "" : uri.getScheme();
        if (s.equals("tel")) { start(new Intent(Intent.ACTION_DIAL, uri)); return; }
        if (!s.equals("https") && !s.equals("http") && !s.equals("market")) return;
        final Intent i = new Intent(Intent.ACTION_VIEW, uri);
        if (s.equals("market")) {
            a.runOnUiThread(() -> {
                try { a.startActivity(i); }
                catch (Exception e) { start(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/" + u.substring("market://".length())))); }
            });
        } else start(i);
    }

    // ---------- estado do aparelho ----------
    @JavascriptInterface public String battery() {
        try {
            Intent b = a.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (b == null) return "";
            int lv = b.getIntExtra(BatteryManager.EXTRA_LEVEL, 0), sc = Math.max(1, b.getIntExtra(BatteryManager.EXTRA_SCALE, 100));
            return new JSONObject().put("level", lv * 100 / sc).put("charging", b.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0).toString();
        } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public boolean wifiOn() {
        ConnectivityManager c = (ConnectivityManager) a.getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkCapabilities n = c.getNetworkCapabilities(c.getActiveNetwork());
        return n != null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }
    @JavascriptInterface public String sysInfo() {
        try {
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
            ((ActivityManager) a.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(m);
            StatFs f = new StatFs(Environment.getDataDirectory().getPath());
            return new JSONObject().put("model", Build.MANUFACTURER + " " + Build.MODEL).put("android", Build.VERSION.RELEASE)
                    .put("ramTotal", m.totalMem).put("ramFree", m.availMem).put("diskTotal", f.getTotalBytes()).put("diskFree", f.getAvailableBytes()).toString();
        } catch (Exception e) { return "{}"; }
    }

    // ---------- notificações ----------
    @JavascriptInterface public boolean notifAccess() {
        String s = Settings.Secure.getString(a.getContentResolver(), "enabled_notification_listeners");
        return s != null && s.contains(new ComponentName(a, NotifService.class).flattenToString());
    }
    @JavascriptInterface public void openNotifAccess() { start(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); }
    @JavascriptInterface public String notifications() { return NotifService.list(); }
    @JavascriptInterface public void openNotif(String k) { a.runOnUiThread(() -> NotifService.open(k)); }
    @JavascriptInterface public void dismissNotif(String k) { NotifService.dismiss(k); }

    // ---------- volume e brilho ----------
    private AudioManager am() { return (AudioManager) a.getSystemService(Context.AUDIO_SERVICE); }
    @JavascriptInterface public float getVolume() { return am().getStreamVolume(AudioManager.STREAM_MUSIC) / (float) am().getStreamMaxVolume(AudioManager.STREAM_MUSIC); }
    @JavascriptInterface public void setVolume(float v) { try { am().setStreamVolume(AudioManager.STREAM_MUSIC, Math.round(v * am().getStreamMaxVolume(AudioManager.STREAM_MUSIC)), 0); } catch (SecurityException ignored) { } }
    private volatile float bright = -1;
    @JavascriptInterface public float getBrightness() {
        if (bright >= 0) return bright;
        return Math.min(1f, Settings.System.getInt(a.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, 128) / 255f);
    }
    // muda o brilho só enquanto o Quest Mobile está aberto; não mexe no ajuste do sistema
    @JavascriptInterface public void setBrightness(float v) {
        bright = v;
        a.runOnUiThread(() -> { WindowManager.LayoutParams p = a.getWindow().getAttributes(); p.screenBrightness = Math.max(.02f, v); a.getWindow().setAttributes(p); });
    }

    @JavascriptInterface public void openSettings(String k) {
        String act;
        switch (k) {
            case "wifi": act = Settings.ACTION_WIFI_SETTINGS; break;
            case "bluetooth": act = Settings.ACTION_BLUETOOTH_SETTINGS; break;
            case "display": act = Settings.ACTION_DISPLAY_SETTINGS; break;
            case "home": act = Settings.ACTION_HOME_SETTINGS; break;
            case "app": appInfo(a.getPackageName()); return;
            default: act = Settings.ACTION_SETTINGS;
        }
        start(new Intent(act));
    }
    // espelhamento de tela do próprio Android (TV, Chromecast)
    @JavascriptInterface public void openCast() {
        a.runOnUiThread(() -> { try { a.startActivity(new Intent(Settings.ACTION_CAST_SETTINGS)); } catch (Exception e) { start(new Intent(Settings.ACTION_SETTINGS)); } });
    }
    @JavascriptInterface public void pickContact() { a.runOnUiThread(a::pickContact); }
    @JavascriptInterface public void askMic() { a.runOnUiThread(a::askMic); }
    @JavascriptInterface public void exit() { a.runOnUiThread(a::finishAndRemoveTask); }
    @JavascriptInterface public void vibrate(int ms) {
        Vibrator v = (Vibrator) a.getSystemService(Context.VIBRATOR_SERVICE);
        if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createOneShot(Math.max(1, Math.min(ms, 200)), VibrationEffect.DEFAULT_AMPLITUDE));
    }

    // ---------- fotos e vídeos na galeria ----------
    @JavascriptInterface public synchronized String mediaBegin(String name, String mime) {
        try {
            boolean video = mime.startsWith("video/");
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            if (Build.VERSION.SDK_INT >= 29) {
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, (video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Quest Mobile");
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            } else {
                if (a.checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) { a.runOnUiThread(a::askStorage); return ""; }
                File d = new File(Environment.getExternalStoragePublicDirectory(video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES), "Quest Mobile");
                d.mkdirs();
                v.put(MediaStore.MediaColumns.DATA, new File(d, name).getPath());
            }
            Pending p = new Pending();
            ContentResolver r = a.getContentResolver();
            p.uri = r.insert(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (p.uri == null) return "";
            p.out = r.openOutputStream(p.uri);
            if (p.out == null) { r.delete(p.uri, null, null); return ""; }
            String id = "m" + (++seq);
            pend.put(id, p);
            return id;
        } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public synchronized boolean mediaChunk(String id, String b64) {
        Pending p = pend.get(id);
        if (p == null) return false;
        try { p.out.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { return false; }
    }
    @JavascriptInterface public synchronized String mediaEnd(String id, boolean ok) {
        Pending p = pend.remove(id);
        if (p == null) return "";
        try {
            p.out.close();
            // apaga só o arquivo incompleto que esta mesma gravação criou
            if (!ok) { a.getContentResolver().delete(p.uri, null, null); return ""; }
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                a.getContentResolver().update(p.uri, v, null, null);
            }
            return p.uri.toString();
        } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public void shareMedia(String uri, String mime) {
        Uri u = Uri.parse(uri);
        if (!"content".equals(u.getScheme()) || !MediaStore.AUTHORITY.equals(u.getAuthority())) return;
        start(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Compartilhar"));
    }
    @JavascriptInterface public void shareText(String t) {
        start(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), "Compartilhar"));
    }
}
