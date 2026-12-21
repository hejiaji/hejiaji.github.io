import { worldNames, worldFor, worldSize, lastLevel, starsFor, read, store, storageAvailable } from "./progress.js";
import { outfits, available } from "./outfits.js";
import { previewOutfit, wear } from "./character.js";

const lock = `<svg class="hub-lock" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 10V7a6 6 0 0 1 12 0v3h-3V7a3 3 0 0 0-6 0v3Z" fill="currentColor"/>
    <rect x="3" y="9" width="18" height="14" rx="4" fill="currentColor"/>
    <path d="M12 14v4" stroke="#14254d" stroke-width="3" stroke-linecap="round"/>
</svg>`;

export function stars(n) {
    return "★".repeat(n) + "☆".repeat(3 - n);
}

export function createHub(records, startLevel) {
    const dialog = document.querySelector("#hub");
    const body = dialog.querySelector("#hub-body");
    const saved = read("outfit", 0);
    let equipped = Number.isInteger(saved) && outfits[saved] && available(outfits[saved], records) ? saved : 0;
    let viewing = equipped;
    let detail = false;
    wear(equipped);

    function refresh() {
        document.querySelector("#levels small").textContent = records.cleared === lastLevel
            ? records.stars + " / " + lastLevel * 3 + " stars"
            : records.cleared ? "Level " + records.next + " or start at 1" : "6 worlds · 48 levels";
    }
    refresh();

    function show(title, total, content) {
        dialog.querySelector("#hub-title").textContent = title;
        dialog.querySelector("#hub-total").textContent = total;
        body.innerHTML = content;
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }

    function worldStars(w) {
        return records.stages.slice(w * worldSize, (w + 1) * worldSize)
            .reduce((n, score) => n + starsFor(score), 0);
    }

    function map() {
        detail = false;
        const cards = worldNames.map((name, w) => {
            const first = w * worldSize + 1;
            const locked = first > records.next;
            const current = w === worldFor(records.next) && records.cleared !== lastLevel;
            return `<button class="world-card${current ? " current" : ""}" data-world="${w}">
                <span class="world-badge">${locked ? lock + " Locked" : "★ " + worldStars(w) + " / 24"}</span>
                <span>${name}</span>
                <small>Levels ${first}–${first + worldSize - 1}</small>
            </button>`;
        }).join("");
        const complete = records.cleared === lastLevel;
        const quick = complete ? records.stages.findIndex(n => starsFor(n) < 3) + 1 : records.next;
        const resume = quick > 1
            ? `<button class="wr-action" data-level="${quick}">${complete ? "Replay" : "Continue"} level ${quick} ▸</button>`
            : "";
        show("Level map", "★ " + records.stars + " / " + lastLevel * 3, `
            <div class="world-grid">${cards}</div>
            <div class="level-actions">
                ${resume}
                <button class="wr-action" data-level="1">Start at level 1</button>
            </div>`);
    }

    function world(w) {
        detail = true;
        const start = w * worldSize;
        const buttons = records.stages.slice(start, start + worldSize).map((score, i) => {
            const n = start + i + 1;
            const locked = n > records.next;
            const current = n === records.next && records.cleared < lastLevel;
            const status = locked ? "Locked" : current ? "Play" : score ? score.toLocaleString() : "Cleared";
            return `<button data-level="${n}" ${locked ? "disabled" : ""}
                class="stage-node${current ? " current" : ""}" aria-label="Level ${n} · ${status} · ${starsFor(score)} stars">
                <span>${n}</span>
                <span class="stage-stars">${locked ? lock : stars(starsFor(score))}</span>
                <small>${status}</small>
            </button>`;
        }).join("");
        const tip = start >= records.next ? "Clear level " + start + " to unlock this world."
            : "★★★ No misses　 ★★ One miss　 ★ Finish";
        show(worldNames[w], "★ " + worldStars(w) + " / 24", `
            <div class="stage-grid" data-world="${w}">${buttons}</div>
            <p class="hub-note">${tip}</p>`);
    }

    function recordsPage() {
        const { best, wave, chain, bosses } = records.targets;
        const persistence = storageAvailable ? "Records stay on this device." : "Storage unavailable. New records last only for this session.";
        function panel(w, title, score, rows) {
            return `<section class="record-panel" data-world="${w}">
                <h3>${title}</h3><strong>${score.toLocaleString()}</strong>
                <dl>${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
            </section>`;
        }
        show("Records", "Personal bests", `
            <div class="record-grid">
                ${panel(0, "Levels", records.score, [
                    ["Highest level reached", records.next], ["Levels cleared", records.cleared + " / " + lastLevel],
                    ["Stars earned", records.stars + " / " + lastLevel * 3],
                ])}
                ${panel(4, "Targets", best, [
                    ["Highest wave", wave], ["Longest combo", chain], ["Bosses in one round", bosses],
                ])}
            </div>
            ${records.legacyLevel > 17 ? `<p class="hub-note">Previous endless mode · Level ${records.legacyLevel}</p>` : ""}
            <p class="hub-note">Your Levels score combines your best runs. Earn 1,000 per star and 10 per second saved in the first minute.</p>
            <p class="hub-note">Your Targets record keeps your peak score, even if you hit a bomb later. ${persistence}</p>`);
    }

    function wardrobe(index) {
        viewing = (index + outfits.length) % outfits.length;
        const kit = outfits[viewing];
        const unlocked = available(kit, records);
        const count = outfits.filter(k => available(k, records)).length;
        const choices = outfits.map((k, i) => `<button aria-label="${k.name}" aria-pressed="${i === viewing}"
            data-kit="${i}" style="--fabric:${k.cloth || "#bbc0ce"};--stripe:${k.trim || "#f5f6ff"}">
            ${available(k, records) ? "" : lock}</button>`).join("");
        show("Outfits", count + " / " + outfits.length, `
            <div class="kit-scene">
                <button class="wr-control" data-kit="${viewing - 1}" aria-label="Previous outfit">‹</button>
                <canvas width="900" height="724" aria-label="Silas and Nolan in ${kit.name}"></canvas>
                <button class="wr-control" data-kit="${viewing + 1}" aria-label="Next outfit">›</button>
            </div>
            <h3>${kit.name}</h3>
            <div class="kit-options">${choices}</div>
            ${unlocked
                ? `<button class="wr-action" id="equip" ${equipped === viewing ? "disabled" : ""}>${equipped === viewing ? "✓ Equipped" : "Wear outfit"}</button>`
                : `<p class="hub-note">${lock} Clear level ${kit.level} or reach wave ${kit.wave}</p>`}`);
        previewOutfit(body.querySelector("canvas"), viewing);
    }

    function back() {
        if (detail) map();
        else dialog.close();
    }
    dialog.addEventListener("cancel", event => {
        event.preventDefault();
        back();
    });
    dialog.querySelector("#hub-back").addEventListener("click", back);
    document.querySelector("#levels").addEventListener("click", map);
    document.querySelector("#records").addEventListener("click", recordsPage);
    document.querySelector("#outfits").addEventListener("click", () => wardrobe(equipped));
    body.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button || button.disabled) return;
        const { world: w, level, kit } = button.dataset;
        if (w !== undefined) world(Number(w));
        if (level && Number(level) <= records.next) {
            dialog.close();
            startLevel(Number(level));
        }
        if (kit !== undefined) wardrobe(Number(kit));
        if (button.id === "equip" && available(outfits[viewing], records)) {
            equipped = viewing;
            wear(equipped);
            store("outfit", equipped);
            wardrobe(equipped);
        }
    });
    return { map, refresh };
}
