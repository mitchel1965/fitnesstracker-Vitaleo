/* VitaLeo – Service Worker v3.20
   Online: immer zuerst die aktuelle Version vom Server (Network-first).
   Offline: gespeicherte Version aus dem Cache – alle Tabs funktionieren. */
var CACHE="flt-v3.20";
var CORE=["./","./index.html","./css/style.css","./js/data.js","./js/app.js","./rechtliches.html","./manifest.webmanifest","./icons/favicon.svg","./icons/icon-192.png","./icons/icon-512.png","./icons/apple-touch-icon.png"];
self.addEventListener("install",function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(CORE)}).catch(function(){}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET")return;
  var u=new URL(r.url);
  if(u.origin!==self.location.origin)return; /* KI, Barcode-API, Fonts: direkt ans Netz */
  e.respondWith(
    fetch(r,{cache:"no-store"}).then(function(res){
      if(res&&res.ok){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(r.mode==="navigate"&&!/\/rechtliches\.html$/.test(u.pathname)?"./index.html":r,cp)})}
      return res;
    }).catch(function(){
      return caches.match(r,{ignoreSearch:true}).then(function(m){
        return m||(r.mode==="navigate"?caches.match("./index.html").then(function(x){return x||caches.match("./")}):Response.error());
      });
    })
  );
});
