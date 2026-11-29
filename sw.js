// Offline cache: serve from cache at once, refresh it in the background (new version shows on next launch).
const CACHE = "patent-pzss-v3";
const SHELL = ["./", "index.html", "questions.json", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const ours = url.origin === location.origin;
  const fonts = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!ours && !fonts) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = ours && req.mode === "navigate" ? "index.html" : req;
    const hit = await c.match(key, {ignoreSearch: ours});
    const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(key, r.clone()); return r; }).catch(() => hit);
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  }));
});
