import { storageAvailable } from "./progress.js";

const badge = document.querySelector("#offline");
const menu = document.querySelector(".wr-menu");
const hub = document.querySelector("#hub");
const service = navigator.serviceWorker;
let registration;
let controller = service?.controller;
let version;
let reloadPending = false;
let reloading = false;

function showStatus(text, ready = false) {
    badge.textContent = version ? text + " · v" + version : text;
    badge.classList.toggle("is-ready", ready);
    badge.hidden = false;
}

function unavailable() {
    showStatus("Offline setup failed · Reopen online");
}

function atMenu() {
    return !document.hidden && !menu.hidden && !hub.open;
}

function applyUpdate() {
    if (reloading || !atMenu() || (!reloadPending && !registration?.waiting)) return;
    // Reloading would lose progress if this device can only save it in memory.
    if (!storageAvailable) {
        showStatus("Update ready · Reopen to apply");
        return;
    }
    showStatus("Updating…");
    if (reloadPending) {
        reloading = true;
        location.reload();
    } else {
        registration.waiting.postMessage("whip:activate");
    }
}

function workerChanged({ target: worker }) {
    if (worker.state === "installed" && registration.active) applyUpdate();
    if (worker.state === "activated") worker.postMessage("whip:check");
    if (worker.state === "redundant" && !registration.active) unavailable();
}

function watchInstall() {
    registration.installing?.addEventListener("statechange", workerChanged);
}

async function prepareOffline() {
    try {
        const scope = new URL("./", import.meta.url).href;
        let current = await service.getRegistration(scope);
        if (current?.scope !== scope || !(current.active || current.installing || current.waiting)) {
            showStatus("Saving for offline play…");
            current = await service.register("./sw.js", { updateViaCache: "none" });
        }
        if (registration !== current) {
            registration = current;
            registration.addEventListener("updatefound", watchInstall);
            watchInstall();
        }
        const { active, waiting, installing } = registration;
        controller ??= active;
        if (active?.state === "activated") active.postMessage("whip:check");
        else active?.addEventListener("statechange", workerChanged);
        applyUpdate();
        if (active && !waiting && !installing && !reloadPending && navigator.onLine) {
            // A failed update must not block an already installed game.
            registration.update().catch(() => {});
        }
    } catch {
        unavailable();
    }
}

function returnedHome() {
    if (atMenu()) prepareOffline();
}

if (service) {
    service.addEventListener("message", event => {
        if (event.source !== registration?.active || reloadPending) return;
        const { type, version: running } = event.data || {};
        if (type !== "whip:ready" && type !== "whip:unavailable") return;
        version = running;
        if (registration.waiting && atMenu()) return;
        if (type === "whip:ready") showStatus("Ready offline", true);
        else unavailable();
    });
    service.addEventListener("controllerchange", () => {
        // Ignore first install. Another tab can activate a new worker mid-round.
        if (controller && service.controller && controller !== service.controller) reloadPending = true;
        controller = service.controller;
        applyUpdate();
    });
    if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) {
        navigator.storage?.persist?.().catch(() => {});
    }
    prepareOffline();
    // Victory can go straight to the map or a replay in the same turn.
    menu.addEventListener("whip:home", () => queueMicrotask(returnedHome));
    hub.addEventListener("close", returnedHome);
    window.addEventListener("online", prepareOffline);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) prepareOffline();
    });
} else {
    showStatus("Online play only");
}
