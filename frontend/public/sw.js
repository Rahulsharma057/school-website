// This app has no service worker / PWA features — there is no
// registration code anywhere in src/ that requests this file. The
// browser was still fetching /sw.js because of a STALE service worker
// registration left over from an earlier browser session (service
// workers persist across reloads until explicitly unregistered, and
// the browser periodically re-checks them for updates against this
// exact URL — hence the 404 when the file didn't exist).
//
// This is a standard no-op "kill switch": any browser that still has
// an old registration will install THIS worker, which immediately
// unregisters itself and clears any caches it owns, then never
// controls a page again. New visitors never register a service
// worker at all, since nothing in the app calls
// navigator.serviceWorker.register().
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", async () => {
  try {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  } catch (e) {
    // best-effort cleanup only
  }
  await self.registration.unregister();
  const clientsList = await self.clients.matchAll({ type: "window" });
  clientsList.forEach((client) => client.navigate(client.url));
});
