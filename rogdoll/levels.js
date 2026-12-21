import { createDoll } from "./physics.js";
import { characters } from "./character.js";

const propHints = {
    safe: "Tap the glowing lock",
    ice: "Tap the ice to break it",
    saucer: "Grab on green",
    wall: "Swipe across the bricks",
};

// Each exit is the next goal for the whole stage. Either character can go first.
const stages = [
    { props: [null] },
    { props: ["popcorn"], exits: ["floor"], fair: true },
    { props: [null, "parcel"], exits: ["right", "left"] },
    { props: ["safe"], exits: ["floor"], sweep: true, fair: true },
    { props: ["saucer"], exits: ["left"] },
    { props: ["ice", "popcorn"], exits: ["floor", "right"], fair: true },
    { props: ["wall"], exits: ["right"], sweep: true },
    { props: ["safe", "saucer"], exits: ["left", "floor"], fair: true },
    { props: ["ice"], exits: ["floor"], sweep: true },
    { props: ["popcorn", "safe"], exits: ["right", "left"], sweep: true, fair: true },
    { props: ["saucer", "ice"], exits: ["floor", "floor"], sweep: true },
    { props: ["saucer"], exits: ["left"], sweep: true, fair: true },
    { props: ["safe", "wall"], exits: ["floor", "right"], sweep: true },
    { props: ["wall", "parcel"], exits: ["left", "floor"], sweep: true, fair: true },
    { props: ["saucer", "saucer"], exits: ["right", "left"], sweep: true },
    { props: ["saucer", "safe"], exits: ["floor", "left"], sweep: true, fair: true },
];

export function createStage(level, width, ground, scale, player, reduceMotion, previous) {
    // After the introductory stages, remix the harder pairs with faster routes.
    const layout = stages[level - 1] || stages[8 + (level - 17) % 8];
    const solo = layout.props.length === 1;
    const players = solo ? [player] : characters;
    const actors = players.map((character, i) => ({
        player: character,
        prop: layout.props[i],
        openedAt: previous?.actors[i]?.openedAt ?? null,
        cleared: previous?.actors[i]?.cleared || false,
        moving: false,
        retryAt: 0,
        x: 0, y: 0,
        doll: createDoll(0, 0, scale, character.pose),
    }));
    const bounds = { left: -800, right: width + 800, top: -800, bottom: ground + 800 };
    const speed = Math.min(2.8, 0.74 + level * 0.1);
    let time = previous?.time || 0;
    let count = actors.filter(a => a.cleared).length;
    let retryUntil = 0;

    function goal() {
        const side = layout.exits?.[count];
        if (!side) return null;
        const travel = layout.sweep && !reduceMotion;
        // Offset a solo landing pad so it doesn't just mirror the character above it.
        const offset = solo && side === "floor" ? Math.PI / 2 : count * 2;
        const wave = travel ? Math.sin(time * speed + level + offset) : (count ? 0.78 : -0.78);
        const span = Math.max(92, 196 - level * 6) * scale;
        if (side === "floor") {
            return { side, x: width / 2 + wave * Math.min(width * 0.3, 320), y: ground, span };
        }
        return { side, x: side === "left" ? 0 : width, y: ground - 267 + wave * 95, span };
    }

    function positionPads() {
        for (const [i, actor] of actors.entries()) {
            if (actor.moving || actor.cleared) continue;
            const side = i ? 1 : -1;
            const phase = time * speed + level;
            const travel = level >= 4 && !reduceMotion;
            const sway = travel ? Math.sin(phase) : 0;
            const spread = Math.min(width * 0.22, 274);
            const direction = level % 2 ? side : -side;
            const bob = travel ? Math.sin(phase * 1.3 + i * Math.PI) * 20 : 0;
            actor.x = width / 2 + (solo ? sway * spread : side * spread + sway * spread * 0.085 * direction);
            actor.y = ground - 145 + (!solo && level >= 4 ? direction * 24 : 0) + bob;
            // The saucer opens briefly each cycle. Its light shows when to pull.
            actor.ready = reduceMotion || Math.sin(phase * 1.8 + i * Math.PI) > 0.2;
            for (const p of Object.values(actor.doll.points)) {
                p.x = actor.x + p.dx;
                p.y = actor.y + p.dy;
            }
        }
    }

    function nearest(x, y) {
        let closest, distance = Infinity;
        for (const actor of actors) {
            if (actor.cleared || time < actor.retryAt || actor.doll.held) continue;
            const tall = actor.prop === "ice" || actor.prop === "saucer";
            if (actor.prop && actor.openedAt === null &&
                Math.abs(x - actor.x) <= 94 * scale && y <= actor.y &&
                y >= actor.y - (tall ? 268 : 144) * scale) return actor;
            for (const p of Object.values(actor.doll.points)) {
                const d = Math.hypot(p.x - x, p.y - y) - p.radius;
                if (d < distance) {
                    distance = d;
                    closest = actor;
                }
            }
        }
        return distance < 32 * scale ? closest : null;
    }

    function hint() {
        if (count === actors.length) return "";
        if (!actors.some(a => a.moving && !a.cleared)) {
            if (time < retryUntil) return "Missed! Try again";
            const locked = actors.find(a => !a.cleared && a.openedAt === null && propHints[a.prop]);
            if (locked) return propHints[locked.prop];
        }
        const exit = layout.exits?.[count];
        if (exit === "floor") return "Land on the gold pad";
        return exit ? "Aim for the " + exit + " gate" : "Drag down or off-screen";
    }

    function advance(dt, onClear, onMiss) {
        time += dt;
        positionPads();
        for (const actor of actors) {
            if (!actor.moving || actor.cleared) continue;
            const { doll } = actor;
            const target = goal();
            // Let a held character slide along the roof while the player aims.
            bounds.bottom = doll.held && target ? ground : ground + 800;
            doll.step(dt, bounds);
            const p = doll.held || doll.points.hip;
            const edge = doll.held ? 32 * scale : 0;
            const left = p.x <= edge, right = p.x >= width - edge, up = p.y <= edge;
            const landed = doll.held && target
                ? p.y + p.radius >= ground - 10 * scale
                : Object.values(doll.points).some(j => j.y + j.radius >= ground);
            if (!(left || right || up || landed)) continue;

            const dx = left ? -1 : right ? 1 : 0;
            const dy = up ? -1 : 0;
            const hit = { x: left ? 0 : right ? width : p.x, y: up ? 0 : landed ? ground : p.y };
            if (target) {
                const correct = target.side === "floor"
                    ? landed && Math.abs(p.x - target.x) <= target.span / 2
                    : (target.side === "right" ? right : left) && Math.abs(p.y - target.y) <= target.span / 2;
                if (!correct) {
                    onMiss(actor);
                    actor.moving = false;
                    actor.retryAt = time + 0.22;
                    retryUntil = time + 0.65;
                    actor.doll = createDoll(actor.x, actor.y, scale, actor.player.pose);
                    continue;
                }
            }
            count++;
            doll.release();
            actor.cleared = true;
            actor.exitTime = time;
            actor.exit = { dx, dy };
            onClear(actor, hit);
        }
    }

    positionPads();
    return { actors, nearest, advance, goal, hint, fair: !!layout.fair, get time() { return time; } };
}
