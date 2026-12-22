// Build a project-local copy so dependency sources stay untouched. Guard all
// integration points against incompatible upstream plugin updates.
import {cpSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
const plugin='@capacitor-community/background-geolocation';
const root='android/active-location';
const dir=root+'/src/main/java/com/equimaps/capacitor_background_geolocation/';
const source='node_modules/'+plugin+'/android';
function patch(file,changes){
 let s=readFileSync(file,'utf8');
 for(const [from,to] of changes){
   if(s.split(from).length!==2)throw Error('Review GPS integration at '+file+' '+from);
   s=s.replace(from,()=>to);
 }
 writeFileSync(file,s);
}
for(const entry of ['build.gradle','src','proguard-rules.pro'])cpSync(source+'/'+entry,root+'/'+entry,{recursive:true});
for(const name of ['ActivityStats.java','ActiveNotification.java'])copyFileSync(name,dir+name);
patch(dir+'BackgroundGeolocation.java',[
 ['.setPriority(Notification.PRIORITY_HIGH)',`.setPriority(Notification.PRIORITY_HIGH)
                    .setVisibility(Notification.VISIBILITY_PUBLIC)
                    .setOnlyAlertOnce(true)`],
 ['call.getFloat("distanceFilter", 0f)',`call.getFloat("distanceFilter", 0f),
                new ActivityStats(call.getData().optLong("elapsedMs",0),
                        call.getData().optDouble("distanceM",0),call.getString("activityType","run"))`]
]);
patch(dir+'BackgroundGeolocationService.java',[
 ['public Notification backgroundNotification;', 'public Notification backgroundNotification; ActiveNotification live;'],
 ['float distanceFilter', 'float distanceFilter, ActivityStats metrics'],
 ['LocationCallback callback = new LocationCallback()',`ActiveNotification live = new ActiveNotification(BackgroundGeolocationService.this,
                    backgroundNotification, NOTIFICATION_ID, metrics);
            LocationCallback callback = new LocationCallback()`],
 ['Location location = locationResult.getLastLocation();','Location location = locationResult.getLastLocation(); live.fix(location);'],
 ['watcher.id = id;', 'watcher.id = id; watcher.live = live;'],
 ['watchers.remove(watcher);','watcher.live.stop(); watchers.remove(watcher);'],
 ['public boolean onUnbind(Intent intent) {','public boolean onUnbind(Intent intent) { stopStats();'],
 ['private void promote(Notification notification) {',`private void stopStats() {
        for (Watcher w : watchers) w.live.stop();
    }

    @Override public void onDestroy() {
        stopStats();
        super.onDestroy();
    }

    private void promote(Notification notification) {`]
]);
patch('android/capacitor.settings.gradle',[
 ["'../node_modules/"+plugin+"/android'","'./active-location'"]
]);
