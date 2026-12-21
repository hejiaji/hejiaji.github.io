// Keep the original keys so existing players retain their progress and best score.
const key = "toolbox.whipRush.";
export let storageAvailable = true;
export const worldNames = ["Rooftop", "Carnival", "Frozen Kingdom", "Volcano Island", "Outer Space", "Magic Castle"];
export const worldSize = 8;
export const lastLevel = worldNames.length * worldSize;
export const worldFor = level => Math.floor((level - 1) / worldSize);

export function read(name, fallback) {
    let raw;
    try {
        raw = localStorage.getItem(key + name);
    } catch {
        storageAvailable = false;
        return fallback;
    }
    try {
        return JSON.parse(raw) ?? fallback;
    } catch {
        return fallback;
    }
}

export function store(name, value) {
    try {
        localStorage.setItem(key + name, JSON.stringify(value));
    } catch {
        // Playable for this session when device storage is disabled.
        storageAvailable = false;
    }
}

function count(value) {
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export function rateLevel(misses, seconds) {
    const stars = Math.max(1, 3 - misses);
    return stars * 1000 + 10 * Math.max(0, 60 - Math.floor(seconds));
}

export const starsFor = score => Math.floor(score / 1000);

function stageScores() {
    const scores = read("stages", []);
    if (!Array.isArray(scores)) return Array(lastLevel).fill(0);
    return Array.from({ length: lastLevel }, (_, i) => {
        const score = count(scores[i]);
        return score >= 1000 && score <= 3600 ? score : 0;
    });
}

export function loadRecords() {
    // The old endless mode repeated Carnival after level 16. Keep its original
    // high untouched. Only its first 16 stages count toward the new campaign.
    const legacyLevel = count(read("level", 1));
    const stages = stageScores();
    const inherited = Math.min(16, Math.max(0, legacyLevel - 1));
    const data = read("targets", {});
    const targets = {
        best: count(read("best", 0)), wave: count(data.wave),
        chain: count(data.chain), bosses: count(data.bosses),
    };
    return {
        targets, stages, legacyLevel,
        get cleared() { return stages.reduce((n, score, i) => score ? Math.max(n, i + 1) : n, inherited); },
        get next() { return Math.min(this.cleared + 1, lastLevel); },
        get stars() { return stages.reduce((sum, n) => sum + starsFor(n), 0); },
        get score() { return stages.reduce((sum, n) => sum + n, 0); },
        finishLevel(level, score) {
            if (score > stages[level - 1]) {
                // Another open window may have improved a different stage.
                stageScores().forEach((v, i) => { stages[i] = Math.max(stages[i], v); });
                stages[level - 1] = Math.max(score, stages[level - 1]);
                store("stages", stages);
            }
        },
        recordTargets({ started, wave, bosses, chain, score }) {
            if (!started) return;
            if (wave > targets.wave || chain > targets.chain || bosses > targets.bosses) {
                const saved = read("targets", {});
                targets.wave = Math.max(targets.wave, wave, count(saved.wave));
                targets.chain = Math.max(targets.chain, chain, count(saved.chain));
                targets.bosses = Math.max(targets.bosses, bosses, count(saved.bosses));
                store("targets", { wave: targets.wave, chain: targets.chain, bosses: targets.bosses });
            }
            if (score > targets.best) {
                targets.best = Math.max(score, count(read("best", 0)));
                store("best", targets.best);
            }
        },
    };
}
