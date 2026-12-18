/* Head & Neck Basic Sciences has moved to its own address. This replaces the old offline copy:
   it removes the saved files, stops answering for this address and sends open pages to the new one. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(Promise.all([caches.delete("hnbs-offline"), caches.delete("hnbs-fonts")]).then(function () {
    return self.registration.unregister();
  }).then(function () {
    return self.clients.matchAll({ type: "window" });
  }).then(function (cs) {
    cs.forEach(function (c) { try { c.navigate("https://ahmedaminnassarent.github.io/Head-Neck-Basic-Sciences/"); } catch (e) {} });
  }));
});
