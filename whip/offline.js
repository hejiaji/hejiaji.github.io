const badge = document.querySelector("#offline");
const service = navigator.serviceWorker;

function showStatus(text, ready = false) {
    badge.textContent = text;
    badge.classList.toggle("is-ready", ready);
    badge.hidden = false;
}

function unavailable() {
    showStatus("Offline setup failed · Reopen online");
}

async function prepareOffline() {
    try {
        const scope = new URL("./", import.meta.url).href;
        let registration = await service.getRegistration(scope);
        if (registration?.scope !== scope || !registration.active) {
            showStatus("Saving for offline play…");
            registration = await service.register("./sw.js", { updateViaCache: "none" });
        } else if (navigator.onLine) {
            // A failed update must not block an already installed game.
            registration.update().catch(() => {});
        }

        const worker = registration.active || registration.installing || registration.waiting;
        function check() {
            if (worker.state === "activated" || worker.state === "redundant") {
                worker.removeEventListener("statechange", check);
                if (worker.state === "activated") worker.postMessage("whip:check");
                else unavailable();
            }
        }
        worker.addEventListener("statechange", check);
        check();
    } catch {
        unavailable();
    }
}

if (service) {
    service.addEventListener("message", event => {
        if (event.data === "whip:ready") showStatus("Ready offline", true);
        if (event.data === "whip:unavailable") unavailable();
    });
    if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) {
        navigator.storage?.persist?.().catch(() => {});
    }
    prepareOffline();
    window.addEventListener("online", prepareOffline);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) prepareOffline();
    });
} else {
    showStatus("Online play only");
}
