// =====================================================================
// Copyright (c) 2026 Nuri Oğulcan Yüksel. Tüm hakları saklıdır / All rights reserved.
// İzinsiz kopyalanamaz, kullanılamaz, dağıtılamaz. Ayrıntılar: LICENSE
// =====================================================================
// Rinascita service worker: uygulama dosyalarını önbelleğe alır, böylece
// uygulama ana ekrandan hızlı açılır ve internetsiz de arayüz görünür.
// Kodu güncellediğinde SURUM değerini VE index.html ile aşağıdaki ?v= sayılarını birlikte artır;
// yoksa tarayıcı yeni sayfayı eski kodlarla karıştırabilir.
const SURUM = "rinascita-v19";
const UYGULAMA_DOSYALARI = [
  "./", "./index.html", "./style.css?v=19", "./app.js?v=19", "./data.js?v=19", "./diller.js?v=19", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"
];
const KUTUPHANELER = [
  "https://cdn.jsdelivr.net/npm/barcode-detector@2.2.5/dist/iife/pure.js",
  "https://cdn.jsdelivr.net/npm/zxing-wasm@1.2.7/dist/reader/zxing_reader.wasm",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SURUM).then(async (c) => {
    // cache: "reload" → tarayıcının HTTP önbelleğini atla; yoksa yeni sürüm eski dosyalarla kurulabiliyor
    await c.addAll(UYGULAMA_DOSYALARI.map(u => new Request(u, { cache: "reload" })));
    // Kütüphaneler alınamazsa kurulum yine de tamamlansın
    await Promise.all(KUTUPHANELER.map(u => c.add(u).catch(() => {})));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SURUM).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const istek = e.request;
  if (istek.method !== "GET") return; // Overpass POST istekleri doğrudan ağa gider
  const url = new URL(istek.url);
  // Ürün verisi ve harita karoları her zaman güncel olmalı: önbelleğe alma
  if (url.hostname.includes("openfoodfacts.org") || url.hostname.includes("tile.openstreetmap.org")) return;

  e.respondWith(
    caches.match(istek).then(onbellekte => {
      const agdan = fetch(istek).then(yanit => {
        if (yanit && yanit.ok && (url.origin === location.origin || url.hostname === "unpkg.com" || url.hostname === "cdn.jsdelivr.net")) {
          const kopya = yanit.clone();
          caches.open(SURUM).then(c => c.put(istek, kopya));
        }
        return yanit;
      }).catch(() => onbellekte);
      return onbellekte || agdan; // önce önbellek, arkada güncelle
    })
  );
});
