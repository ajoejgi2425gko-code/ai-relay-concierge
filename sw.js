"use strict";
// Cache names include this app's scope. Never delete another GitHub Pages app's cache.
const PREFIX = "ai-relay-pwa:" + encodeURIComponent(self.registration.scope) + ":";
const CACHE = PREFIX + "v6-meeting-guide1-full1-read2-safe3";
const ASSETS = [
  "./meeting.jpg",
  "./host.png",
  "./index.html",
  "./style.css",
  "./app.js",
  "./core.mjs",
  "./pwa.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
];
const URLS = new Set(ASSETS.map((p) => new URL(p, self.registration.scope).href));
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([...URLS].map((url) => new Request(url, { cache: "reload" })))),
  );
  // An updated worker waits for open app windows to close, preserving live meetings.
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
const scope = self.registration.scope;
const assets = URLS;
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = "";
  // The directory and index.html share one offline copy.
  const key = url.href === scope ? new URL("index.html", scope).href : url.href;
  if (!assets.has(key)) return;
  event.respondWith(
    (async () => {
      let response;
      try {
        response = await fetch(request, { cache: "no-cache" });
      } catch {
        return (await caches.match(key, { cacheName: CACHE })) || Response.error();
      }
      if (response.status === 200 && !response.redirected) {
        const copy = response.clone();
        event.waitUntil(
          caches
            .open(CACHE)
            .then((cache) => cache.put(key, copy))
            .catch(() => {}),
        );
      }
      return response;
    })(),
  );
});
