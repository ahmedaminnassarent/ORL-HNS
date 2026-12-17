/* ORL-HNS Library: offline copy. Answers every request of this app from the copy saved on the device,
   and goes to the network only for what is not saved yet. The page keeps the copy complete (offline.json). */
var CACHE = "orllib-offline", FONTS = "orllib-fonts", OLD = ["orl-atlas-v1","orllib-v1","orllib-v2","orllib-v3","orllib-v4","orllib-v5","orllib-v6","orllib-v7"];
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(Promise.all(OLD.map(function (k) { return caches.delete(k); })).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var u = new URL(req.url);
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTS).then(function (c) {
      return c.match(req, { ignoreVary: true }).then(function (hit) {
        return hit || fetch(req).then(function (r) { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; });
      });
    }));
    return;
  }
  if (u.origin !== location.origin) return;
  if (u.pathname.indexOf("/basic-sciences/") >= 0) return;   /* the Basic Sciences app keeps its own copy */
  if (u.search.indexOf("offv=") >= 0) return;            /* the page downloading a fresh file: straight to the network */
  var scope = self.registration.scope;
  if (u.href.indexOf(scope) !== 0) return;
  var key = u.origin + u.pathname;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      if (hit) return hit;
      var alt = key.charAt(key.length - 1) === "/" ? c.match(key + "index.html") : Promise.resolve(null);
      return alt.then(function (h2) {
        return h2 || fetch(req).catch(function () {
          return req.mode === "navigate" ? c.match(scope + "index.html").then(function (h3) { return h3 || Response.error(); }) : Response.error();
        });
      });
    });
  }));
});
