package com.equimaps.capacitor_background_geolocation;

import java.util.Locale;

// Mirrors recPoint in index.html. The service keeps measuring when the WebView is asleep.
final class ActivityStats {
    private final long priorMillis;
    private final double speedLimit;
    private long started, lastFix, lastPoint;
    private double lat, lon, metres;
    private int bad;

    ActivityStats(long elapsed, double distance, String type) {
        priorMillis = Math.max(0, elapsed);
        metres = Math.max(0, distance);
        speedLimit = ("walk".equals(type) ? 4.5 : "ride".equals(type) ? 25 : 12) * 1.6;
    }

    void accept(double latitude, double longitude, double accuracy, long stamp) {
        if (!Double.isFinite(latitude) || !Double.isFinite(longitude) || !Double.isFinite(accuracy)
                || Math.abs(latitude)>90 || Math.abs(longitude)>180 || accuracy<0 || accuracy>40
                || stamp<=lastFix) return;
        if (started==0) started=stamp;
        boolean gap=stamp-lastFix>60000;
        lastFix=stamp;
        double y=Math.round(latitude*1e5)/1e5, x=Math.round(longitude*1e5)/1e5;
        if (lastPoint!=0 && !gap) {
            double dx=Math.toRadians(x-lon)*Math.cos(Math.toRadians((y+lat)/2));
            double d=6371000*Math.hypot(dx,Math.toRadians(y-lat));
            if (d<Math.max(4,accuracy*.25)) return;
            if (d*1000/(stamp-lastPoint)>speedLimit) {
                if (++bad<=4) return;
            } else metres+=d;
        }
        bad=0;
        lat=y;
        lon=x;
        lastPoint=stamp;
    }

    long timerOrigin(){return started==0 ? 0 : started-priorMillis;}
    double distance(){return metres;}
    String summary(long now) {
        if (started==0) return "Waiting for GPS…";
        String pace="—";
        if (metres>=50) {
            long sec=Math.round(Math.max(0,now-timerOrigin())/metres);
            pace=String.format(Locale.US,"%d:%02d",sec/60,sec%60);
        }
        return String.format(Locale.US,"%.2f km  ·  Avg pace %s /km",metres/1000,pace);
    }
}
