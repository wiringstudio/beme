// ============================================================
// Service Worker Offline-First untuk Be'me
// Catatan: Daftar PRECACHE_URLS akan otomatis diperbarui
// oleh plugin bemePrecachePlugin() di vite.config.js saat `npm run build`.
// ============================================================

const CACHE_NAME = 'beme-offline-v1';

// Daftar awal (diisi lengkap otomatis saat proses build Vite)
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./assets/index-CnPcF0UC.css",
  "./assets/index-DOU40NGg.js",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./icon-maskable.svg",
  "./icon.svg",
  "./manifest.json"
];

// ---- Install: simpan aset penting ke cache lokal ----
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Gunakan Promise.allSettled agar satu file opsional yang belum ada tidak menggagalkan seluruh instalasi SW
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' });
            if (response && response.ok) {
              await cache.put(url, response);
            }
          } catch (err) {
            // Abaikan file opsional jika gagal diunduh
          }
        })
      );
    })
  );
  self.skipWaiting();
});

// ---- Activate: bersihkan cache versi lama & ambil alih kontrol klien ----
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// ---- Message: izinkan pembaruan cepat (SKIP_WAITING) dari aplikasi ----
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ---- Fetch: strategi offline-first yang aman untuk Mode Pesawat ----
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Hanya tangani permintaan GET
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Abaikan skema non-http(s) seperti chrome-extension:// atau blob:
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Untuk navigasi halaman (HTML), utamakan cache dengan fallback jaringan
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
            }
            return response;
          })
          .catch(() => caches.match('./index.html'));
      })
    );
    return;
  }

  // Untuk aset statis (JS, CSS, ikon, manifest): cache-first, lalu simpan jika berhasil diambil dari jaringan
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || Response.error());
    })
  );
});