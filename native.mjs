import {configuredHTML} from './build-site.mjs';
// Generate the platform projects from the pinned npm packages, with the same assets as Pages.
import {existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {buildSync} from 'esbuild';
const read=f=>readFileSync(f,'utf8');
const cap=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor', ...args],{stdio:'inherit'});
const platform=process.argv[2];
if(!['android','ios'].includes(platform))throw Error('Use npm run android or npm run ios');
mkdirSync('www',{recursive:true});
for(const file of ['manifest.json','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png','active.js','active.css','leaflet.js','leaflet.css','leaflet-license.txt'])copyFileSync(file,'www/'+file);
buildSync({stdin:{contents:`
import {registerPlugin,Capacitor} from '@capacitor/core';
import {LocalNotifications} from '@capacitor/local-notifications';
import {Geolocation} from '@capacitor/geolocation';
window.ActiveNative={gps:registerPlugin('BackgroundGeolocation'),platform:Capacitor.getPlatform(),
 async authorize(){
   if(Capacitor.getPlatform()!=='android')return;
   const permission=await Geolocation.requestPermissions({permissions:['location']});
   if(permission.location!=='granted')throw Error('Enable precise location in Settings to record a route.');
   if((await LocalNotifications.requestPermissions()).display!=='granted')
     throw Error('Enable notifications in Settings to show the recording indicator.');
 }};
`,resolveDir:process.cwd()},bundle:true,format:'iife',outfile:'www/bridge.js'});
writeFileSync('www/index.html',configuredHTML().replace('<head>','<head><script src="bridge.js"></script>'));
if(!existsSync(platform))cap('add',platform);
if(platform==='ios'){
 const path='ios/App/App/Info.plist';
 let plist=read(path);
 for(const [key,value] of Object.entries({
  NSLocationWhenInUseUsageDescription:'Active uses your location to draw your walk, run or ride and measure distance.',
  NSLocationAlwaysAndWhenInUseUsageDescription:'Keep recording the route during an activity when the screen is locked. Pause or finish to stop.',
  NSCameraUsageDescription:'Use your camera to scan a meal.',
  NSPhotoLibraryUsageDescription:'Choose a meal photo to scan.'})){
   if(!plist.includes('<key>'+key+'</key>'))plist=plist.replace('<dict>','<dict>\n  <key>'+key+'</key><string>'+value+'</string>');
 }
 if(!plist.includes('<key>UIBackgroundModes</key>'))plist=plist.replace('<dict>','<dict>\n  <key>UIBackgroundModes</key><array><string>location</string></array>');
 writeFileSync(path,plist);
}else{
 for(const dpi of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi']){
  const dir='android/app/src/main/res/mipmap-'+dpi+'/';
  copyFileSync('icon-maskable-512.png',dir+'ic_launcher_foreground.png');
  for(const file of ['ic_launcher.png','ic_launcher_round.png'])copyFileSync('icon-192.png',dir+file);
 }
 const file='android/app/src/main/AndroidManifest.xml';
 let xml=read(file);
 if(!xml.includes('BackgroundGeolocationService'))xml=xml.replace('<manifest ','<manifest xmlns:tools="http://schemas.android.com/tools" ').replace('</application>','<service android:name="com.equimaps.capacitor_background_geolocation.BackgroundGeolocationService" android:exported="false" tools:replace="android:exported"/>\n    </application>');
 writeFileSync(file,xml);
}
cap('sync',platform);
if(platform==='android')await import('./android-active.mjs');
