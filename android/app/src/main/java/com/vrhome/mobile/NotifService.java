package com.vrhome.mobile;

import android.app.Notification;
import android.app.PendingIntent;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import org.json.JSONArray;
import org.json.JSONObject;

/** Lê as notificações do Android. Só funciona se a pessoa liberar o acesso nas configurações. */
public class NotifService extends NotificationListenerService {
    static volatile NotifService self;

    @Override public void onListenerConnected() { self = this; MainActivity.event("notif", "null"); }
    @Override public void onListenerDisconnected() { self = null; }
    @Override public void onDestroy() { self = null; super.onDestroy(); }
    @Override public void onNotificationPosted(StatusBarNotification n) { MainActivity.event("notif", "null"); }
    @Override public void onNotificationRemoved(StatusBarNotification n) { MainActivity.event("notif", "null"); }

    static String list() {
        JSONArray out = new JSONArray();
        NotifService s = self;
        if (s == null) return "[]";
        try {
            for (StatusBarNotification n : s.getActiveNotifications()) {
                Notification no = n.getNotification();
                boolean group = (no.flags & Notification.FLAG_GROUP_SUMMARY) != 0;
                if (n.isOngoing() || group || n.getPackageName().equals(s.getPackageName())) continue;
                Bundle e = no.extras;
                CharSequence t = e.getCharSequence(Notification.EXTRA_TITLE), x = e.getCharSequence(Notification.EXTRA_TEXT);
                if (t == null && x == null) continue;
                out.put(new JSONObject().put("key", n.getKey()).put("pkg", n.getPackageName())
                        .put("title", t == null ? "" : t.toString()).put("text", x == null ? "" : x.toString())
                        .put("t", n.getPostTime()));
            }
        } catch (Exception ignored) { }
        return out.toString();
    }

    static void open(String key) {
        NotifService s = self;
        if (s == null) return;
        try {
            for (StatusBarNotification n : s.getActiveNotifications(new String[]{key})) {
                PendingIntent p = n.getNotification().contentIntent;
                if (p != null) p.send();
            }
        } catch (Exception ignored) { }
    }

    static void dismiss(String key) {
        NotifService s = self;
        if (s != null) try { s.cancelNotification(key); } catch (Exception ignored) { }
    }
}
