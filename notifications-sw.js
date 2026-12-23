// SiswaDiet reminders only. Leave navigation and the map on the network.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let data={};
 try{data=event.data.json()}catch{}
 event.waitUntil(self.registration.showNotification('SiswaDiet',{
  body:data.body||'Open SiswaDiet to check your reminders.',
  icon:new URL('icon-192.png',self.registration.scope).href,
  tag:'sd-'+data.kind,data:{kind:data.kind}
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const scope=self.registration.scope,kind=event.notification.data?.kind||'home';
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const current=clients.find(c=>c.url.startsWith(scope));
  if(current){current.postMessage({reminder:kind});await current.focus();return}
  await self.clients.openWindow(scope+'?reminder='+encodeURIComponent(kind));
 })());
});
