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
  /* Pages, their text bundles and scripts: the newest copy while online, so a page never meets text from another
     version halfway through an update; the saved copy when offline or when the network is slow. */
  if (req.mode === "navigate" || /(\.html|\.json|\.js|\/)$/.test(u.pathname)) {
    e.respondWith(fresh(req, u, key, scope));
    return;
  }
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

function fresh(req, u, key, scope) {
  return caches.open(CACHE).then(function (c) {
    var saved = function () {
      return c.match(key).then(function (hit) {
        if (hit || key.charAt(key.length - 1) !== "/") return hit;
        return c.match(key + "index.html");
      });
    };
    var net = fetch(u.href, { cache: "no-cache", credentials: "same-origin" }).then(function (r) {
      if (!r || !r.ok) return null;
      if (r.redirected) r = new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
      var copy = r.clone();
      c.put(key, copy.clone()).catch(function () {});
      if (key.charAt(key.length - 1) === "/") c.put(key + "index.html", copy).catch(function () {});
      return r;
    }).catch(function () { return null; });
    var slow = new Promise(function (res) { setTimeout(function () { res("slow"); }, 4000); });
    return Promise.race([net, slow]).then(function (r) {
      if (r && r !== "slow") return r;
      return saved().then(function (hit) {
        if (hit) return hit;
        return net.then(function (r2) {
          if (r2) return r2;
          if (req.mode === "navigate") return c.match(scope + "index.html").then(function (h3) { return h3 || Response.error(); });
          return fetch(req).catch(function () { return Response.error(); });
        });
      });
    });
  });
}
