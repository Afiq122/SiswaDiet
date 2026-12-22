package com.equimaps.capacitor_background_geolocation;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.location.Location;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

// Reuse the foreground service's notification and its existing tap intent.
final class ActiveNotification {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Context context;
    private final Notification original;
    private final ActivityStats stats;
    private final int id;
    private final Runnable refresh=this::publish;
    private boolean stopped;
    private long lastPublished;
    private String previous;

    ActiveNotification(Context context, Notification original, int id, ActivityStats stats) {
        this.context=context;
        this.original=original;
        this.id=id;
        this.stats=stats;
    }

    void fix(Location p) {
        if (stopped || original==null || p==null || !p.hasAccuracy()) return;
        stats.accept(p.getLatitude(),p.getLongitude(),p.getAccuracy(),p.getTime());
        if (stats.timerOrigin()!=0 && (previous==null || SystemClock.elapsedRealtime()-lastPublished>=2000)) publish();
    }

    private void publish() {
        if (stopped) return;
        main.removeCallbacks(refresh);
        main.postDelayed(refresh,5000);
        String summary=stats.summary(System.currentTimeMillis());
        if (summary.equals(previous)) return;
        Notification.Builder b=Notification.Builder.recoverBuilder(context,original.clone())
            .setCategory(Notification.CATEGORY_WORKOUT)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOnlyAlertOnce(true).setOngoing(true)
            .setWhen(stats.timerOrigin()).setShowWhen(true).setUsesChronometer(true)
            .setContentText(summary);
        if (Build.VERSION.SDK_INT>=31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        try {
            context.getSystemService(NotificationManager.class).notify(id,b.build());
            lastPublished=SystemClock.elapsedRealtime();
            previous=summary;
        } catch (SecurityException denied) {
            stop();
        }
    }

    void stop(){
        stopped=true;
        main.removeCallbacks(refresh);
    }
}
