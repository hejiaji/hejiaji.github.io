import { createGame, initialRound, timeBonus } from "./game.js";
import { characters } from "./character.js";
import { createHub, stars } from "./hub.js";
import { loadRecords, starsFor, read, store } from "./progress.js";
import { available, outfits } from "./outfits.js";

const find = selector => document.querySelector(selector);
const paused = find("#paused");
const finished = find("#finished");
const players = find(".wr-players");
const gems = find("#gems");
const play = find("#play");
const arena = find(".wr-arena");
const menu = find(".wr-menu");
const root = find(".wr-game");
let game;
let player = characters[0];
let round = initialRound;
const victory = find("#victory");
const records = loadRecords();
const hub = createHub(records, level => choose(false, level));
const soundButton = find("#sound");
let sound = read("sound", true) !== false;
let unlocked = 0;

function showSound(state) {
    const labels = { on: "Mute sound", off: "Turn sound on", blocked: "Retry sound", unavailable: "Sound unavailable" };
    soundButton.dataset.state = state;
    soundButton.disabled = state === "unavailable";
    soundButton.setAttribute("aria-pressed", state === "on");
    soundButton.title = labels[state];
    soundButton.setAttribute("aria-description", labels[state]);
}

function toggleSound() {
    if (!game || soundButton.disabled) return;
    sound = !sound || soundButton.dataset.state === "blocked";
    game.setSound(sound);
    store("sound", sound);
}
soundButton.addEventListener("click", toggleSound);

// Safari can ignore the viewport scale limits. Catch gestures even when the
// two fingers land on different controls or on a modal backdrop.
const capture = { capture: true, passive: false };
function preventZoom(event) {
    if (event.cancelable) event.preventDefault();
}
for (const type of ["gesturestart", "gesturechange", "gestureend", "dblclick"]) {
    window.addEventListener(type, preventZoom, capture);
}
window.addEventListener("wheel", event => {
    if (event.ctrlKey) preventZoom(event); // Trackpad pinch
}, capture);

let lastTap;
function handleTouch(event) {
    const ended = event.type === "touchend" ? event.changedTouches : null;
    const fingers = event.touches.length + (ended?.length || 0);
    if (event.target === arena || fingers > 1 || (event.scale && event.scale !== 1)) {
        lastTap = null;
        preventZoom(event);
        return;
    }
    if (event.type === "touchmove") lastTap = null;
    if (!ended) return;
    // Keep native button clicks, including rapid taps on outfit arrows.
    // CSS disables double-tap zoom on controls. Guard other surfaces here too.
    const touch = ended[0];
    if (!touch || event.target.closest?.("button")) {
        lastTap = null;
        return;
    }
    const { clientX: x, clientY: y } = touch;
    if (lastTap && event.timeStamp - lastTap.time < 350 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) {
        preventZoom(event);
    }
    lastTap = { x, y, time: event.timeStamp };
}
for (const type of ["touchstart", "touchmove", "touchend"]) {
    window.addEventListener(type, handleTouch, capture);
}

function outfitCount() {
    return outfits.filter(k => available(k, records)).length;
}

function newOutfit() {
    const count = outfitCount();
    return count > unlocked ? outfits[count - 1].name + " unlocked!" : "";
}

find("#bonus-hint").textContent = `+${timeBonus.seconds}s per ${timeBonus.points} points`;

for (const character of characters) {
    const button = find("#portrait").content.firstElementChild.cloneNode(true);
    button.querySelector("svg").setAttribute("viewBox", character.portrait);
    button.querySelector("span").textContent = character.label;
    button.setAttribute("aria-pressed", character === characters[0]);
    button.addEventListener("click", () => {
        if (button.getAttribute("aria-pressed") === "true") return;
        player = character;
        game.placePlayer(player);
        for (const option of players.children) option.setAttribute("aria-pressed", option === button);
    });
    players.append(button);
}

function render(next) {
    const previous = round;
    round = next;
    const { timed, started, seconds, score, level, cleared, total, hint } = round;
    const complete = !timed && cleared === total;
    root.dataset.world = round.world;
    find(".wr-scoreboard").hidden = !timed;
    find(".wr-level").hidden = timed;
    find(".wr-clear").hidden = !complete;
    players.hidden = complete || (!timed && total !== 1);
    find(".wr-hint").hidden = timed ? started : complete || !hint;
    find("#targets-hint").hidden = !timed;
    find("#level-hint").hidden = timed;

    if (!timed) {
        // Save before the clear animation, even if the player closes the app immediately.
        if (complete && !previous.levelScore) {
            records.finishLevel(level, round.levelScore);
            find("#clear-stars").textContent = stars(starsFor(round.levelScore));
            find("#clear-title").textContent = newOutfit() || "Level clear!";
            find("#clear-result").textContent = round.levelScore.toLocaleString() + " points";
            unlocked = outfitCount();
        }
        if (round.won && !victory.open) {
            find("#victory-stars").textContent = "★ " + records.stars + " / 144";
            find("#victory-score").textContent = records.score.toLocaleString() + " points";
            victory.showModal();
        }
        find("#level-number").textContent = "Level " + level;
        find("#level-hint").textContent = hint || "";
        gems.setAttribute("aria-label", cleared + " of " + total + " cleared");
        gems.replaceChildren();
        for (let i = 0; i < total; i++) {
            const gem = document.createElement("i");
            gem.classList.toggle("wr-lit", i < cleared);
            gems.append(gem);
        }
        return;
    }

    records.recordTargets(round);
    const { best } = records.targets;
    const boosts = [round.shield && "Shield", round.doubleSeconds && "2× " + round.doubleSeconds + "s"].filter(Boolean);
    find("#boosts").hidden = !boosts.length;
    find("#boosts").textContent = boosts.join(" · ");
    find(".wr-clock").classList.toggle("wr-urgent", seconds <= 10);
    find(".wr-clock span").textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    find(".wr-score strong").textContent = score;
    find(".wr-best span").textContent = best;
    const wave = find(".wr-wave");
    const left = total - cleared;
    wave.classList.toggle("wr-boss", round.boss);
    const title = "Wave " + round.wave + " · " + round.title;
    const status = round.nextNumber ? "Wave " + round.wave + " · Hit #" + round.nextNumber + " next" :
        title + (left ? " · " + left + (round.boss ? (left === 1 ? " hit" : " hits") : " left") : " clear!");
    if (wave.textContent !== status) wave.textContent = status;
    if (seconds === 0 && !finished.open) {
        find(".wr-result").textContent = score;
        find("#wave-result").textContent = "Wave " + round.wave + " · " + round.bosses + (round.bosses === 1 ? " boss defeated" : " bosses defeated");
        find("#bonus-result").hidden = !round.bonusSeconds;
        find("#bonus-result").textContent = `Bonus time · +${round.bonusSeconds}s`;
        find("#best-score").textContent = best;
        find("#new-kit").hidden = !newOutfit();
        find("#new-kit").textContent = newOutfit();
        finished.showModal();
    }
}

function pause() {
    if (paused.open || finished.open || victory.open) return;
    game.pause(true);
    find("#instructions").textContent = round.timed
        ? `Hit numbered targets in order. Hit ice twice. Earn ${timeBonus.seconds}s per ${timeBonus.points} points and 5s per clock, up to ${timeBonus.limit}s extra. Chain hits for up to 5× points. Crowns double points for 10s. Lightning clears nearby targets. A shield blocks one bomb. A boss arrives every third wave.`
        : "Drag through a bolt to reveal the exit. For timed exits, wait for the arrows. Each miss costs one star, down to one. Finish quickly for bonus points.";
    paused.showModal();
}

function resume() {
    paused.close();
    game.pause(false);
}

function restart() {
    finished.close();
    unlocked = outfitCount();
    game.reset(round.timed);
}

function home() {
    paused.close();
    finished.close();
    victory.close();
    game.destroy();
    game = null;
    play.hidden = true;
    delete root.dataset.world;
    hub.refresh();
    root.classList.add("wr-at-home");
    menu.hidden = false;
    menu.dispatchEvent(new Event("whip:home"));
}

function choose(timed, level = 1) {
    unlocked = outfitCount();
    const label = timed ? "Restart at wave 1" : "Retry current level";
    find("#restart").setAttribute("aria-label", label);
    find("#restart").title = label;
    menu.hidden = true;
    root.classList.remove("wr-at-home");
    play.hidden = false;
    game = createGame(arena, render, pause, timed, { level, player, onSound: showSound });
    game.setSound(sound);
}

find("#victory-map").addEventListener("click", () => {
    home();
    hub.map();
});
find("#from-start").addEventListener("click", () => {
    home();
    choose(false, 1);
});
find("#victory .wr-switch-mode").addEventListener("click", home);
victory.addEventListener("cancel", event => event.preventDefault());
find("#targets").addEventListener("click", () => choose(true));
find("#home").addEventListener("click", home);
find("#restart").addEventListener("click", restart);
find("#again").addEventListener("click", restart);
find("#close").addEventListener("click", resume);
find("#resume").addEventListener("click", resume);
find("#paused .wr-switch-mode").addEventListener("click", home);
find("#finished .wr-switch-mode").addEventListener("click", home);
finished.addEventListener("cancel", event => event.preventDefault());
paused.addEventListener("cancel", event => {
    event.preventDefault();
    resume();
});

// Handle the dialog shortcut before the game sees the same key and pauses again.
document.addEventListener("keydown", event => {
    if (!game || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (paused.open && (key === "p" || key === "escape")) {
        event.stopPropagation();
        event.preventDefault();
        if (!event.repeat) resume();
    } else if (key === "escape") {
        event.preventDefault();
    } else if (key === "m" && !event.repeat) {
        toggleSound();
    }
});
