// Keep the center and the direct paths from the starting position to targets clear.
// Put mines below high targets and above low ones, out near the edges.
const upperLeft = ["mine", .12, .27], upperRight = ["mine", .88, .27];
const lowerLeft = ["mine", .12, .56], lowerRight = ["mine", .88, .56];
const formations = [
    { targets: [["red", .19, .46], ["star", .50, .28], ["red", .81, .46]], mines: [upperLeft, upperRight] },
    { targets: [["star", .17, .30], ["red", .47, .47], ["red", .83, .30]], mines: [lowerLeft, lowerRight] },
    { targets: [["red", .16, .31], ["red", .34, .53], ["star", .54, .29], ["red", .81, .48]], mines: [upperRight, lowerLeft] },
    { targets: [["star", .18, .49], ["red", .41, .29], ["star", .83, .30]], mines: [upperLeft, lowerRight] },
    { targets: [["star", .19, .29], ["red", .44, .51], ["red", .82, .3], ["star", .66, .50]], mines: [lowerLeft, lowerRight] },
    { targets: [["red", .16, .33], ["star", .40, .52], ["red", .68, .29], ["star", .82, .51]], mines: [lowerLeft, upperRight] },
];
const bossFormation = { targets: [["boss", .5, .33]], mines: [lowerRight, lowerLeft] };
const points = { red: 100, star: 300, mine: -200, boss: 1000 };
const dodgeTime = .48;

export function createWave(wave, time = 0) {
    const index = wave - 1 - Math.floor(wave / 3);
    const { targets, mines } = wave % 3 === 0 ? bossFormation : formations[index % formations.length];
    const mineCount = wave === 1 ? 0 : wave < 5 ? 1 : 2;
    const mirror = Math.floor(index / formations.length) % 2;
    return targets.concat(mines.slice(0, mineCount)).map(([kind, u, v], i) => ({
        kind, u: mirror ? 1 - u : u, v, phase: i * 1.8,
        value: points[kind], hp: kind === "boss" ? Math.min(5, 2 + wave / 3) : 1,
        hit: false, readyAt: kind === "mine" ? time + 1 : 0,
    }));
}

export function moveTargets(game, reduceMotion) {
    const { width, height, time, wave } = game;
    const speed = 1.6 + Math.min(wave, 10) * .19;
    const drift = reduceMotion ? 0 : Math.min(wave * .008, .033);
    const normalRadius = Math.min(48, width * .081);
    const bossRadius = Math.min(width <= 600 ? 61 : 71, width * .125);
    for (const t of game.targets) {
        // Leave space for the second row of the scoreboard in portrait.
        const offset = width <= 600 ? (.56 - t.v) * .2 : 0;
        if (t.kind === "mine") {
            t.radius = normalRadius * .84 * .75;
            t.x = width * t.u;
            t.y = height * (t.v + offset);
            continue;
        }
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
        t.y = height * (t.v + offset + drift * (boss ? .4 : .72) * Math.cos(phase));
    }
}

// Test the nearest point on the moving torso so the middle of the shirt
// counts even when the neck and hips are both outside the mine.
function torsoPoint(t, { neck, hip }) {
    const dx = hip.x - neck.x, dy = hip.y - neck.y;
    const projection = ((t.x - neck.x) * dx + (t.y - neck.y) * dy) / (dx * dx + dy * dy || 1);
    const f = Math.max(0, Math.min(1, projection));
    return {
        x: neck.x + dx * f, y: neck.y + dy * f,
        vx: neck.vx + (hip.vx - neck.vx) * f, vy: neck.vy + (hip.vy - neck.vy) * f,
        radius: Math.max(neck.radius, hip.radius),
    };
}

export function strike(t, game) {
    // Only one hit per contact, even if several limbs cross the same target.
    const mine = t.kind === "mine";
    const points = game.doll.points;
    const joints = mine ? [points.head, torsoPoint(t, points)] : Object.values(points);
    let contact = false, moving = false;
    for (const p of joints) {
        if (Math.hypot(p.x - t.x, p.y - t.y) >= t.radius + p.radius) continue;
        contact = true;
        if (Math.hypot(p.vx, p.vy) > 35 * game.scale) moving = true;
    }
    // A safe overlap stays safe until the body leaves and comes back.
    if (!contact) t.blocked = false;
    else if (mine && (game.time < t.readyAt || !game.minesArmed || !moving)) t.blocked = true;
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
