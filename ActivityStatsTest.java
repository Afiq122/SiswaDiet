package com.equimaps.capacitor_background_geolocation;

// Run with java -ea after compiling alongside ActivityStats.java.
public class ActivityStatsTest {
    public static void main(String[] args) {
        ActivityStats a=new ActivityStats(0,0,"walk");
        long t=1700000000000L;
        a.accept(3,101,85,t-5000);
        assert a.timerOrigin()==0;
        a.accept(3,101,5,t);
        assert a.timerOrigin()==t;
        assert a.summary(t).contains("—");
        a.accept(3.0009,101,5,t+60000);
        assert a.summary(t+60000).equals("0.10 km  ·  Avg pace 10:00 /km") : a.summary(t+60000);
        double d=a.distance();
        assert Math.abs(d-100.0754)<0.001;
        a.accept(4,101,3,t+61000);
        assert d==a.distance();
        a.accept(3.002,101,5,t+126000);
        assert d==a.distance();
        ActivityStats resumed=new ActivityStats(60000,100,"walk");
        resumed.accept(5,100,4,t+300000);
        assert resumed.timerOrigin()==t+240000;
        assert resumed.distance()==100;
        assert resumed.summary(t+300000).contains("10:00 /km");
        assert resumed.summary(t+306000).contains("11:00 /km");
        System.out.println("Distance, accuracy, gaps, resume and pace checks passed.");
    }
}
