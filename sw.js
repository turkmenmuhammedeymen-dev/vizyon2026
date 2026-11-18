/* AETHRION service worker: ağ öncelikli; ağ yoksa çevrimdışı sayfa. API/Parse istekleri asla önbelleğe alınmaz. */
'use strict';
var VERSION = 'aethrion-v20261118';
var SHELL = ['/offline.html', '/manifest.webmanifest', '/icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(function () { return caches.match('/offline.html'); }));
    return;
  }
  if (/\.(?:png|svg|ico|webp|woff2?)$/i.test(url.pathname)) {
    e.respondWith(caches.open(VERSION).then(function (c) { return fetch(req).then(function (r) { if (r.ok) c.put(req, r.clone()); return r; }).catch(function () { return c.match(req).then(function (m) { return m || Response.error(); }); }); }));
  }
});
