const CACHE_NAME = 'pixel-galaxy-defender-v6.1';

const PRECACHE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './css/style.css',
    './js/catalog.js',
    './js/audio.js',
    './js/entities.js',
    './js/engine.js',
    './js/game.js',
    './js/ui.js',
    './js/main.js',
    './assets/icons/apple-touch-icon.png',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    './sprites_src/boss_L5_teal.png',
    './sprites_src/boss_L6_orange.png',
    './sprites_src/boss_L7_purple.png',
    './sprites_src/boss_L8_bluecrystal.png',
    './sprites_src/ship_T_green.png',
    './sprites_src/ship_T_orange.png',
    './sprites_src/ship_T_purple.png',
    './sprites_src/ship_T_teal.png',
    './sprites_src/ship_tesla_crimson.png',
    './sprites_src/ship_omega_nova.png',
    './sprites_src/ship_solar_phoenix.png',
    './sprites_src/ship_frost_valkyrie.png',
    './sprites_src/ship_phantom_eclipse.png',
    './sprites_src/alien_drone.png',
    './sprites_src/alien_wasp.png',
    './sprites_src/alien_mantis.png',
    './sprites_src/alien_elite.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

// Network-first for code/HTML (gets latest updates when online), cache-first for images, full offline fallback
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    const isImage = /\.(png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname);

    if (isImage) {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                if (cached) return cached;
                return fetch(event.request).then((res) => {
                    if (res && res.ok) {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
                    }
                    return res;
                });
            })
        );
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then((res) => {
                if (res && res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
                }
                return res;
            })
            .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
});
