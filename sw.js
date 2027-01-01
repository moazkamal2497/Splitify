// Lets Splitify open without an internet connection.
// Online, it always asks for the newest files first, so updates arrive on their own.

const CACHE = 'splitify-v4';
const FILES = ['./', 'receipt.js', 'share.js', 'bills.js', 'backup.js', 'lock.js', 'manifest.webmanifest', 'icon.png', 'icon-512.png'];
const WAIT_MS = 3000; // On a slow connection, use the saved copy after this long

const root = new URL('./', self.location).href;
const savedUrls = FILES.map(file => new URL(file, root).href);

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE)
            .then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(names => Promise.all(names
                .filter(name => name.startsWith('splitify-') && name !== CACHE)
                .map(name => caches.delete(name))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;

    const address = new URL(event.request.url);
    let url = address.origin + address.pathname;
    if (url === root + 'index.html') url = root;
    if (!savedUrls.includes(url)) return;

    const update = fetchAndSave(url);
    event.waitUntil(update.catch(() => {}));
    event.respondWith(newestOrSaved(url, update));
});

async function fetchAndSave(url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const cache = await caches.open(CACHE);
    await cache.put(url, response.clone());
    return response;
}

async function newestOrSaved(url, update) {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(url);
    if (!saved) return update;

    const timeout = new Promise(resolve => setTimeout(resolve, WAIT_MS, saved));
    return Promise.race([update.catch(() => saved), timeout]);
}
