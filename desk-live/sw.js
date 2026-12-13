/* 3G Command app: makes the Command Center installable and opens fast.
   Pages and data always come fresh from the server (orders and money are never served stale).
   Only the app shell files are cached, as a fallback when the phone is offline. */
var C = '3g-command-v2';
var SHELL = ['/desk/', '/desk/manifest.webmanifest', '/desk/app/icon-192.png', '/desk/app/icon-512.png'];
self.addEventListener('install', function(e){ e.waitUntil(caches.open(C).then(function(c){ return c.addAll(SHELL).catch(function(){}); })); self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k !== C; }).map(function(k){ return caches.delete(k); })); })); self.clients.claim(); });
self.addEventListener('fetch', function(e){
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url); if (u.origin !== location.origin || u.pathname.indexOf('/api/') === 0) return; /* never touch API calls */
  e.respondWith((u.pathname.indexOf('/desk/') === 0 ? fetch(r.url, {cache:'no-cache', credentials:'same-origin'}) : fetch(r)).then(function(res){ if (res.ok && u.pathname.indexOf('/desk/') === 0){ var copy = res.clone(); caches.open(C).then(function(c){ c.put(r, copy); }); } return res; })
    .catch(function(){ return caches.match(r).then(function(m){ return m || caches.match('/desk/'); }); }));
});
