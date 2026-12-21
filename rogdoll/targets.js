// Coordinates are fractions of the arena. Each pair of formations leads to a boss.
const formations = [
    [["red", .18, .42], ["star", .50, .28], ["red", .82, .30], ["mine", .75, .53]],
    [["star", .17, .30], ["red", .47, .47], ["red", .83, .42], ["mine", .60, .28]],
    [["red", .16, .31], ["red", .22, .54], ["star", .54, .29], ["red", .84, .47], ["mine", .53, .52]],
    [["star", .16, .48], ["red", .41, .29], ["star", .83, .30], ["mine", .64, .5], ["mine", .15, .28]],
    [["star", .19, .29], ["red", .47, .53], ["red", .82, .3], ["star", .83, .53], ["mine", .52, .29]],
    [["red", .16, .33], ["star", .40, .52], ["red", .68, .29], ["star", .85, .53], ["mine", .13, .55], ["mine", .42, .29]],
];
const points = { red: 100, star: 300, mine: -200, boss: 1000 };
const dodgeTime = .48;

export function createWave(wave) {
    const boss = wave % 3 === 0;
    const index = wave - 1 - Math.floor(wave / 3);
    const pattern = boss
        ? [["boss", .5, .33], ["mine", .35, .59], ["mine", .65, .59]]
        : formations[index % formations.length];
    const mirror = Math.floor(index / formations.length) % 2;
    return pattern.map(([kind, u, v], i) => ({
        kind, u: mirror ? 1 - u : u, v, phase: i * 1.8,
        value: points[kind], hp: kind === "boss" ? Math.min(5, 2 + wave / 3) : 1,
        hit: false, readyAt: 0,
    }));
}

export function moveTargets(game, reduceMotion) {
    const { width, height, time, wave } = game;
    const speed = 1.6 + Math.min(wave, 10) * .19;
    const drift = reduceMotion ? 0 : Math.min(wave * .008, .033);
    const normalRadius = Math.min(48, width * .081);
    const bossRadius = Math.min(width <= 600 ? 61 : 71, width * .125);
    for (const t of game.targets) {
        const boss = t.kind === "boss";
        const star = t.kind === "star";
        t.radius = boss ? bossRadius : normalRadius * (t.kind === "red" ? 1 : .84);
        const phase = time * speed * (star ? 1.55 : 1) + t.phase;
        let u = t.u;
        if (boss && time < t.readyAt && !reduceMotion) {
            const progress = (t.readyAt - time) / dodgeTime;
            u += (t.from - u) * progress * progress * (3 - 2 * progress);
        }
        t.x = width * (u + drift * (boss ? .45 : 1) * Math.sin(phase * .7));
        // Leave space for the second row of the scoreboard in portrait.
        const offset = width <= 600 ? (.56 - t.v) * .2 : 0;
        t.y = height * (t.v + offset + drift * (boss ? .4 : .72) * Math.cos(phase));
    }
}

export function strike(t, game) {
    // Only one hit per contact, even if several limbs cross the same target.
    let contact = false, moving = false;
    for (const p of Object.values(game.doll.points)) {
        if (Math.hypot(p.x - t.x, p.y - t.y) >= t.radius + p.radius) continue;
        contact = true;
        if (Math.hypot(p.vx, p.vy) > 35 * game.scale) moving = true;
    }
    if (!contact) t.blocked = false;
    else if (t.kind === "mine" && (!game.minesArmed || !moving)) t.blocked = true;
    if (!moving || t.blocked || game.time < t.readyAt) return false;
    t.hp--;
    t.hit = t.hp === 0;
    if (!t.hit) {
        t.blocked = true;
        t.from = t.x / game.width;
        t.u = t.u === .5 ? (game.wave % 2 ? .19 : .81) : 1 - t.u;
        t.readyAt = game.time + dodgeTime;
    }
    return true;
}
