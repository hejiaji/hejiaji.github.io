// _scripts/publish-whip.py sets the menu and offline cache version together.
// List any new game files below.
const version = "1.0.0";
const prefix = "whip-ns-";
const cacheName = prefix + version;
const scope = self.registration.scope;
const files = new Set([
    "./", "whip.css", "manifest.webmanifest", "offline.js", "app.js",
    "hub.css", "hub.js", "progress.js", "outfits.js", "obstacles.js", "target-art.js",
    "worlds/frozen.svg", "worlds/volcano.svg", "worlds/space.svg", "worlds/castle.svg",
    "game.js", "audio.js", "arena.js", "character.js", "physics.js", "levels.js", "targets.js",
    "fairground.js", "goals.js", "lasso.js", "platform.js", "props.js",
    "LilitaOne-Regular.ttf", "players.png", "rooftop.jpg", "fair.jpg",
    "flag.svg", "launcher.svg", "target.svg", "star.svg", "mine.svg", "boss.svg",
    "icons/favicon-16.png", "icons/favicon-32.png", "icons/whip-ns-152.png",
    "icons/whip-ns-167.png", "icons/whip-ns-180.png", "icons/whip-ns-192.png",
    "icons/whip-ns-512.png",
].map(path => new URL(path, scope).href));

async function saveGame() {
    const cache = await caches.open(cacheName);
    // addAll is atomic. A failed download leaves the previous release playable.
    await cache.addAll(Array.from(files, url => new Request(url, { cache: "reload" })));
}

self.addEventListener("install", event => {
    event.waitUntil(saveGame());
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
            .map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;
    const url = new URL(event.request.url);
    url.search = "";
    url.hash = "";
    const key = url.href === scope + "index.html" ? scope : url.href;
    if (!files.has(key)) return;
    event.respondWith(caches.match(key, { cacheName, ignoreVary: true })
        .catch(() => undefined)
        .then(cached => cached || fetch(event.request)));
});

self.addEventListener("message", event => {
    // Only a game at the main menu asks a fully installed update to take over.
    if (event.data === "whip:activate") {
        event.waitUntil(self.skipWaiting());
        return;
    }
    if (event.data !== "whip:check") return;
    event.waitUntil((async () => {
        try {
            const cache = await caches.open(cacheName);
            const saved = new Set((await cache.keys()).map(request => request.url));
            // Storage can be reclaimed separately from the worker registration.
            if (Array.from(files).some(url => !saved.has(url))) await saveGame();
            event.source.postMessage({ type: "whip:ready", version });
        } catch {
            event.source.postMessage({ type: "whip:unavailable", version });
        }
    })());
});
