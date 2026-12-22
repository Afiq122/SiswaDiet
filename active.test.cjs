// Isolated integration test. No real accounts, coordinates or network access.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
async function check(browser,native){
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:native?3:1});
 page.setDefaultTimeout(5000);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 const html=fs.readFileSync('index.html','utf8')
   .replace(/^import\{.*firebasejs.*$/gm,'')
   .replace('const CFG_OK=', 'const initializeApp=()=>{},getAuth=()=>{},getFirestore=()=>{},onAuthStateChanged=()=>{};const CFG_OK=')
   .replace(/if\(CFG_OK\)onAuthStateChanged[\s\S]*?<\/script>/,`
   S=freshS();S.P={...SAMPLE};V='app';tab='active';R();
   window.rec=()=>REC;window.records=acts;
   </script>`);
 await page.route('**/*',r=>{
  const url=new URL(r.request().url());
  if(url.hostname==='test.invalid'){
   if(url.pathname==='/')return r.fulfill({body:html,contentType:'text/html'});
   if(/^\/(active|leaflet)\.(css|js)$/.test(url.pathname))return r.fulfill({path:url.pathname.slice(1)});
  }
  if(url.hostname==='tile.openstreetmap.org')return r.fulfill({path:'icon-192.png'});
  return r.abort();
 });
 await page.addInitScript(native=>{
  window.options=[];window.calls=[];window.stops=[];
  if(native)window.ActiveNative={authorize:async()=>{},gps:{
   addWatcher:async(o,cb)=>{options.push(o);if(!o.backgroundMessage)throw Error('Missing background mode');return String(calls.push(cb))},
   removeWatcher:async({id})=>stops.push(id)}};
  else{
   navigator.geolocation.watchPosition=cb=>calls.push(cb);
   navigator.geolocation.clearWatch=id=>stops.push(id);
  }
  window.point=(x,t,accuracy=6)=>{
    const coords={latitude:3.07,longitude:x,accuracy,time:t};
    calls.at(-1)(native?coords:{coords,timestamp:t});
  };
 },native);
 await page.goto('https://test.invalid/');
 const click=a=>page.locator('[data-a="x-'+a+'"]').first().click();
 await page.locator('[data-a="x-type"][data-v="walk"]').click();
 await click('start');
 await page.evaluate(()=>{
  const t=Date.now()-30000;
  point(101.5,t-1000,80);point(101.5,t);point(101.5001,t+8000);point(102,t+9000);
 });
 await page.locator('active-route .leaflet-tile').first().waitFor({state:'attached'});
 assert.equal(await page.evaluate(()=>rec().segs[0].length),2);
 const tile=await page.locator('active-route .leaflet-tile').first().evaluate(e=>[e.style.width,+new URL(e.src).pathname.split('/')[1]]);
 assert.deepEqual(tile,native?['128px',18]:['256px',17]);
 assert.ok(await page.evaluate(()=>rec().d>10&&rec().d<12));
 await page.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));
 });
 assert.equal(await page.evaluate(()=>rec().on),native);
 await page.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:false});
  document.dispatchEvent(new Event('visibilitychange'));
  point(101.5002,Date.now()-9000);
 });
 assert.equal(await page.evaluate(()=>rec().segs.length),native?1:2);
 await click('pause');
 await click('resume');
 if(native)assert.equal(await page.evaluate(()=>options.at(-1).activityType==='walk'&&options.at(-1).elapsedMs>0&&options.at(-1).distanceM===rec().d),true);
 await page.evaluate(()=>{point(101.51,Date.now()-8100);point(101.5101,Date.now())});
 assert.ok(await page.evaluate(()=>rec().d<40&&rec().d>20));
 await click('finish');await click('saverec');
 assert.equal(await page.evaluate(()=>records()[0].r.length),2);
 assert.equal(await page.evaluate(()=>calls.length===stops.length),true);
 await click('act');
 await page.locator('#past-route .leaflet-tile').first().waitFor({state:'attached'});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=390),true);
 assert.deepEqual(errors,[]);
 console.log(native?'native bridge mock passed':'browser mock passed');
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
 try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
