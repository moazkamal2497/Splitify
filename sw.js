// Opens Splitify at once, even without an internet connection.
// Each version keeps all of its files together, so old and new ones never mix. Browsers check this file whenever
// Splitify opens, so change the number below with every update: the new version is then fetched in the background.

const CACHE = 'splitify-v6';
const SCRIPTS = ['fees', 'receipt', 'share', 'groups', 'bills', 'backup', 'lock'].map(name => `js/${name}.js`);
const FILES = ['./', ...SCRIPTS, 'manifest.webmanifest', 'icon.png', 'icon-512.png'];

const root = new URL('./', self.location).href;
const savedUrls = FILES.map(file => new URL(file, root).href);

self.addEventListener('install', event => {
    event.waitUntil(saveFiles().then(() => self.skipWaiting()));
});

async function saveFiles() {
    const cache = await caches.open(CACHE);
    await Promise.all(savedUrls.map(async url => {
        // A new address for every version, so nothing on the way can answer with an old copy
        const response = await fetch(`${url}?${CACHE}`, { cache: 'reload' });
        if (!response.ok) throw new Error(`${url} answered ${response.status}`);
        await cache.put(url, response);
    }));
}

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
    if (savedUrls.includes(url)) event.respondWith(savedOrOnline(url));
});

async function savedOrOnline(url) {
    const cache = await caches.open(CACHE);
    return (await cache.match(url)) || fetch(url);
}
