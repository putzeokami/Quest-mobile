package com.vrhome.mobile;

import android.content.ComponentName;
import android.content.Context;
import android.content.ServiceConnection;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.IBinder;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import rikka.shizuku.Shizuku;

/** Conversa com o Shizuku: estado, pedido de permissão e ligação com o ShellService. */
final class Shell {
    private static volatile IShell service;
    private static CountDownLatch wait;
    private static boolean listening;

    private static final ServiceConnection CONN = new ServiceConnection() {
        @Override public void onServiceConnected(ComponentName n, IBinder b) { if (b != null && b.pingBinder()) service = IShell.Stub.asInterface(b); if (wait != null) wait.countDown(); }
        @Override public void onServiceDisconnected(ComponentName n) { service = null; }
    };

    static synchronized void listen() {
        if (listening) return;
        listening = true;
        Shizuku.addRequestPermissionResultListener((c, r) -> MainActivity.event("shizuku", "null"));
        Shizuku.addBinderReceivedListenerSticky(() -> MainActivity.event("shizuku", "null"));
        Shizuku.addBinderDeadListener(() -> { service = null; MainActivity.event("shizuku", "null"); });
    }
    static String state() {
        if (Build.VERSION.SDK_INT < 29) return "old";
        try { if (!Shizuku.pingBinder() || Shizuku.isPreV11()) return "off"; return Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED ? "ok" : "ask"; } catch (Exception e) { return "off"; }
    }
    static void ask() { try { if ("ask".equals(state())) Shizuku.requestPermission(41); } catch (Exception ignored) { } }

    static IShell now() { IShell s = service; return s != null && s.asBinder().pingBinder() ? s : null; }
    static synchronized IShell get(Context c) throws Exception {
        if (now() != null) return service;
        if (!"ok".equals(state())) return null;
        wait = new CountDownLatch(1);
        Shizuku.UserServiceArgs args = new Shizuku.UserServiceArgs(new ComponentName(c.getPackageName(), ShellService.class.getName())).daemon(false).processNameSuffix("tela").debuggable(false).version(3);
        Shizuku.bindUserService(args, CONN);
        wait.await(12, TimeUnit.SECONDS);
        return now();
    }
}
