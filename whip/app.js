import { createGame, initialRound } from "./game.js";
import { characters } from "./character.js";

const key = "toolbox.whipRush.";

function read(name, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key + name)) ?? fallback;
    } catch {
        return fallback;
    }
}

function store(name, value) {
    try {
        localStorage.setItem(key + name, JSON.stringify(value));
    } catch {
        // Private browsing can disable storage. The current session is still playable.
    }
}

const find = selector => document.querySelector(selector);
const paused = find("#paused");
const finished = find("#finished");
const players = find(".wr-players");
const gems = find("#gems");
const play = find("#play");
const menu = find(".wr-menu");
const root = find(".wr-game");
let game;
let player = characters[0];
let round = initialRound;
const savedLevel = read("level", 1);
let resumeLevel = Number.isSafeInteger(savedLevel) && savedLevel > 0 ? savedLevel : 1;
let best = Number(read("best", 0)) || 0;
let sound = read("sound", true);

function updateLevelLabel() {
    find("#levels small").textContent = resumeLevel > 1 ? "Continue at level " + resumeLevel : "Clear each stage";
}
updateLevelLabel();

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
    round = next;
    const { timed, started, seconds, score, level, cleared, total, hint } = round;
    const complete = !timed && cleared === total;
    root.classList.toggle("wr-fair", !!round.fair);
    find(".wr-scoreboard").hidden = !timed;
    find(".wr-level").hidden = timed;
    find(".wr-clear").hidden = !complete;
    players.hidden = complete || (!timed && total !== 1);
    find(".wr-hint").hidden = timed ? started : complete || !hint;
    find("#targets-hint").hidden = !timed;
    find("#level-hint").hidden = timed;

    if (!timed) {
        // Save before the clear animation, even if the player closes the app immediately.
        if (complete && level >= resumeLevel) {
            resumeLevel = level + 1;
            store("level", resumeLevel);
            updateLevelLabel();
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

    if (seconds === 0 && score > best) {
        best = score;
        store("best", best);
    }
    find(".wr-clock").classList.toggle("wr-urgent", seconds <= 10);
    find(".wr-clock span").textContent = seconds === 60 ? "1:00" : "0:" + String(seconds).padStart(2, "0");
    find(".wr-score strong").textContent = score;
    find(".wr-best span").textContent = best;
    const wave = find(".wr-wave");
    const left = total - cleared;
    wave.classList.toggle("wr-boss", round.boss);
    const bossLabel = left ? "Boss · " + left + (left === 1 ? " hit left" : " hits left") : "Boss defeated!";
    const status = round.boss ? bossLabel : "Wave " + round.wave + (left ? " · " + left + " left" : " clear!");
    if (wave.textContent !== status) wave.textContent = status;
    if (seconds === 0 && !finished.open) {
        find(".wr-result").textContent = score;
        find("#wave-result").textContent = "Wave " + round.wave + " · " + round.bosses + (round.bosses === 1 ? " boss defeated" : " bosses defeated");
        find("#best-score").textContent = best;
        finished.showModal();
    }
}

function pause() {
    if (paused.open || finished.open) return;
    game.pause(true);
    find("#instructions").textContent = round.timed
        ? "Reds score 100 and stars score 300. Chain hits for up to 5× points. Mines are safe for one second. After that, only your head or torso can set them off, costing 200 points and your combo. Every third wave, boss hits score 100 and the final hit scores 1,000."
        : "Follow the level hint. A miss returns that character to the platform.";
    paused.showModal();
}

function resume() {
    paused.close();
    game.pause(false);
}

function restart() {
    finished.close();
    game.reset(round.timed);
}

function home() {
    paused.close();
    finished.close();
    game.destroy();
    game = null;
    play.hidden = true;
    root.classList.remove("wr-fair");
    root.classList.add("wr-at-home");
    menu.hidden = false;
}

function choose(timed) {
    menu.hidden = true;
    root.classList.remove("wr-at-home");
    play.hidden = false;
    game = createGame(find(".wr-arena"), render, pause, timed, { level: resumeLevel, player });
    game.setSound(sound);
}

find("#levels").addEventListener("click", () => choose(false));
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
        sound = !sound;
        game.setSound(sound);
        store("sound", sound);
    }
});
