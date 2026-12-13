const assets = [
  "/",
  "index.html",
  "css/style.css",
  "js/app.js",
  "images/logo.png",
  "images/favicon.png",
  "icons/icon-128x128.png",
  "icons/icon-192x192.png",
  "icons/icon-384x384.png",
  "icons/icon-512x512.png",
  "icons/desktop_screenshot.png",
  "icons/mobile_screenshot.png",
  "/fonts/Asimovian/Asimovian-Regular.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-Black.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-Bold.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-ExtraBold.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-ExtraLight.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-Light.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-Medium.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-Regular.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-SemiBold.ttf",
  "/fonts/Roboto_Slab/static/RobotoSlab-Thin.ttf",
  "/fonts/Roboto_Slab/RobotoSlab-VariableFont_wght.ttf",
];

const CACHE_NAME = "cache-v2"

self.addEventListener("install", (installEvt) => {
  installEvt.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log(cache);
        return cache.addAll(assets);
      })
      .then(() => self.skipWaiting())
      .catch((e) => {
        console.log(e);
      })
  );
});

self.addEventListener("activate", function (evt) {
  evt.waitUntil(
    caches
      .keys()
      .then((keyList) => {
        return Promise.all(
          keyList.map((key) => {
            if (key !== CACHE_NAME) {
              console.log("Removed old cache from", key);
              return caches.delete(key);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", function (evt) {
  if (evt.request.method !== "GET" || evt.request.url.includes("/search")) { return; }
  evt.respondWith(
    fetch(evt.request).catch(() => {
      return caches.open(CACHE_NAME).then((cache) => {
        return cache.match(evt.request);
      });
    })
  );
});
