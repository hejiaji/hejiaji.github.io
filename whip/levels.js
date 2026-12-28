import { createDoll } from "./physics.js";
import { drawDevice, drawHazard, drawIce, drawLock } from "./obstacles.js";
import { characters } from "./character.js";

const propHints = {
    safe: "Tap the glowing lock",
    ice: "Tap the ice to break it",
    saucer: "Grab on green",
    wall: "Swipe across the bricks",
};

// Exits and launch devices apply in sequence. Only switch puzzles require a specific character.
const stages = [
    { props: [null] },
    { props: ["popcorn"], exits: ["floor"], sweep: true },
    { props: [null, "parcel"], exits: ["right", "left"], sweep: true },
    { props: ["safe"], exits: ["floor"], sweep: true },
    { props: ["saucer"], exits: ["left"], devices: ["relay"] },
    { props: ["ice", "popcorn"], exits: ["floor", "right"], shutter: 1 },
    { props: ["wall"], exits: ["right"], sweep: true },
    { props: ["safe", "saucer"], exits: ["left", "floor"], devices: [null, "relay"], sweep: true },
    { props: ["ice"], exits: ["floor"], shutter: 0 },
    { props: ["popcorn", "safe"], exits: ["right", "left"], sweep: true },
    { props: ["saucer", "ice"], exits: ["floor", "floor"], sweep: true },
    { props: ["saucer"], exits: ["left"], sweep: true, shutter: 0 },
    { props: ["safe", "wall"], exits: ["floor", "right"], sweep: true },
    { props: ["wall", "parcel"], exits: ["left", "floor"], sweep: true, devices: ["relay"] },
    { props: ["saucer", "saucer"], exits: ["right", "left"], sweep: true, shutter: 1 },
    { props: ["saucer", "safe"], exits: ["floor", "left"], sweep: true, devices: [null, "relay"], shutter: 0 },
    // Frozen Kingdom
    { props: [null], exits: ["right"], slick: true, sweep: true, shutter: 0 },
    { props: [null], exits: ["left"], devices: ["spring"] },
    { props: [null], exits: ["floor"], hazard: "snow", devices: ["relay"] },
    { props: ["ice"], exits: ["floor"], fragile: true, sweep: true, shutter: 0 },
    { props: [null], exits: ["right"], devices: ["fan"], slick: true },
    { props: ["ice", null], exits: ["floor", "left"], slick: true, hazard: "snow", sweep: true, devices: [null, "relay"] },
    { props: [null], exits: ["left"], devices: ["spring"], fragile: true, sweep: true },
    { props: ["ice", null], exits: ["right", "left"], devices: ["spring", "fan"], fragile: true, hazard: "snow" },
    // Volcano Island
    { props: [null], exits: ["right"], hazard: "lava", sweep: true, shutter: 0 },
    { props: [null], exits: ["left"], devices: ["vent"] },
    { props: ["parcel"], exits: ["floor"], sweep: true, hazard: "rock", devices: ["relay"] },
    { props: [null], exits: ["right"], devices: ["cannon"], sweep: true },
    { props: ["wall", null], exits: ["left", "right"], hazard: "lava", sweep: true },
    { props: [null], exits: ["right"], devices: ["vent"], hazard: "rock" },
    { props: ["safe"], exits: ["left"], devices: ["fan"], hazard: "lava" },
    { props: ["wall", "parcel"], exits: ["left", "right"], devices: ["cannon", "vent"], hazard: "rock", sweep: true },
    // Outer Space
    { props: [null], exits: ["left"], sweep: true, devices: ["relay"], shutter: 0 },
    { props: [null], exits: ["right"], devices: ["portal"] },
    { props: [null], exits: ["floor"], hazard: "vortex", sweep: true, shutter: 0 },
    { props: [null], exits: ["sky"], devices: ["flip"] },
    { props: ["saucer", null], exits: ["right", "left"], hazard: "vortex", sweep: true, devices: [null, "relay"] },
    { props: [null], exits: ["left"], devices: ["portal"], hazard: "vortex", sweep: true },
    { props: ["ice", null], exits: ["sky", "floor"], devices: ["flip", "portal"] },
    { props: ["saucer", "safe"], exits: ["floor", "sky"], devices: ["portal", "flip"], hazard: "vortex" },
    // Magic Castle
    { props: [null], exits: ["floor"], devices: ["domino"] },
    { props: [null, null], exits: ["switch", "right"], devices: ["switch"], sweep: true, shutter: 1 },
    { props: [null], exits: ["left"], hazard: "hammer", sweep: true, devices: ["relay"] },
    { props: [null], exits: ["right"], devices: ["wheel"] },
    { props: [null, "wall"], exits: ["left", "floor"], devices: ["spring", "domino"], hazard: "hammer" },
    { props: [null, "ice"], exits: ["switch", "left"], devices: ["switch", "cannon"], sweep: true },
    { props: [null, null], exits: ["right", "floor"], devices: ["wheel", "portal"], hazard: "hammer" },
    { props: ["safe", "wall"], exits: ["switch", "right"], devices: ["switch", "wheel"], hazard: "hammer", sweep: true },
];

const directions = {
    spring: "Drag onto the spring", vent: "Ride the geyser when blue",
    fan: "Fly into the fan", cannon: "Drop into the cannon",
    portal: "Enter the purple portal", flip: "Touch the gravity switch",
    domino: "Knock over the first domino", wheel: "Enter the ring on green",
    switch: "Silas to the red switch", relay: "Drag through the bolt to open the exit",
};

const warnings = {
    snow: "Dodge snow", lava: "Stay above lava", rock: "Dodge rocks",
    vortex: "Avoid the core", hammer: "Dodge hammer",
};
const impacts = {
    lava: "Wait for the lava to drop", snow: "Snowball! Try again", rock: "Watch for falling rocks",
    vortex: "Steer clear of the core", hammer: "Wait for the hammer",
};
const arcs = { spring: 200, cannon: 155, fan: 110, vent: 180 };

export function createStage(level, width, ground, scale, player, reduceMotion, previous) {
    const layout = stages[level - 1];
    const space = level >= 33 && level <= 40;
    const cooperative = layout.exits?.[0] === "switch";
    const solo = layout.props.length === 1;
    const players = solo ? [player] : characters;
    const actors = players.map((character, i) => ({
        player: character,
        prop: layout.props[i],
        openedAt: previous?.actors[i]?.openedAt ?? null,
        cleared: previous?.actors[i]?.cleared || false,
        moving: false, flight: null, keyboard: false,
        locked: cooperative && i === 1 && !previous?.actors[0].cleared,
        retryAt: 0,
        x: 0, y: 0,
        doll: createDoll(0, 0, scale, character.pose),
    }));
    const bounds = { left: -800, right: width + 800, top: -800, bottom: ground + 800 };
    const room = (level - 1) % 8;
    const speed = level <= 16 ? 0.74 + level * 0.1 : 1.15 + room * .16;
    let pressed = previous?.pressed ?? null;
    let retryMessage;
    let time = previous?.time || 0;
    let count = actors.filter(a => a.cleared).length;
    let retryUntil = 0;

    // Launchers still need a destination for the flight, even while the player
    // should see only the launcher.
    function exitGoal() {
        const side = layout.exits?.[count];
        if (!side || side === "switch" || side === "sky") return null;
        const travel = layout.sweep && !reduceMotion;
        // Offset a solo landing pad so it doesn't just mirror the character above it.
        const offset = solo && side === "floor" ? Math.PI / 2 : count * 2;
        const phase = time * speed + level + offset;
        // Alternate steady sweeps with a short dwell at each end of the run.
        const wave = layout.devices?.[count] === "domino" ? .86 :
            !travel ? (count ? .78 : -.78) :
            (level + count) % 3 === 1 ? Math.tanh(1.65 * Math.sin(phase * .8)) : Math.sin(phase);
        const span = (level <= 16 ? 196 - level * 6 : 147 - room * 6) * scale;
        const target = { side, span, ready: true };
        if (layout.shutter === count && !reduceMotion) {
            const cycle = (time / (level < 17 ? 3 : 2.45)) % 1;
            const closed = .42;
            target.ready = cycle >= closed;
            // Fraction of the current state left, for the dial on the shutter.
            target.remaining = target.ready ? (1 - cycle) / (1 - closed) : 1 - cycle / closed;
        }
        if (side === "floor") {
            return { ...target, x: width / 2 + wave * Math.min(width * 0.3, 320), y: ground };
        }
        return { ...target, x: side === "left" ? 0 : width, y: layout.hazard === "lava" ? ground - 330 + wave * 72 : ground - 267 + wave * 95 };
    }

    function checkpoint(index = count) {
        const kind = layout.devices?.[index];
        if (!kind) return null;
        const side = layout.exits[index] === "left" ? 1 : -1;
        const offset = side * Math.min(width * .29, 400);
        const x = width / 2 + offset;
        const y = ground - 64 * scale;
        const ready = reduceMotion || Math.sin(time * speed * 1.4) > -.15;
        const phase = time * speed + index * Math.PI;
        const drift = reduceMotion ? 0 : Math.sin(phase);
        const lift = reduceMotion ? 0 : Math.sin(phase * 1.3) * 53 * scale;
        if (kind === "relay") {
            const lane = solo ? x : width / 2;
            return { kind, x: lane + drift * Math.min(width * .08, 110), y: ground - 360 + lift, ready: true };
        }
        if (kind === "switch") return { kind, x: width / 2, y, ready: true };
        if (kind === "domino") return { kind, x, y, ready: true };
        if (kind === "flip") return { kind, x: solo ? x : width / 2, y: ground - 380 + lift, ready: true };
        if (kind === "wheel") return { kind, x: solo ? x : width / 2, y: ground - (solo ? 333 : 380) + lift, ready };
        if (kind === "portal") {
            return { kind, x: solo ? x : width / 2, y: ground - 380 + lift, outX: width / 2 - offset, outY: ground - 415, ready: true };
        }
        const center = width / 2 + side * Math.min(width * .17, 235);
        const range = reduceMotion ? 0 : Math.min(width * .17, 215);
        return { kind, x: center + range * drift, y, center, range, ready: kind !== "vent" || ready };
    }

    function nextDevice() {
        return pressed === null ? checkpoint() : null;
    }

    function blocker() {
        let first;
        for (const actor of actors) {
            if (actor.cleared || actor.locked) continue;
            if (actor.moving || actor.openedAt !== null || !propHints[actor.prop]) return null;
            first ??= actor;
        }
        return first;
    }

    function goal() {
        return nextDevice() || blocker() ? null : exitGoal();
    }

    function hazard() {
        const kind = layout.hazard;
        if (!kind || count === actors.length) return null;
        const t = reduceMotion ? 0 : time;
        const dx = width * (layout.exits[count] === "right" ? 1 : -1);
        if (kind === "lava") {
            return { kind, x: 0, y: ground - (96 + 100 * Math.sin(t * 1.65 - 1.35)) * scale };
        }
        if (kind === "hammer") {
            const pivot = reduceMotion ? width * (level === 43 ? .94 : count ? .21 : .64) : width / 2 + dx * .18;
            const angle = Math.sin(t * 2.4) * Math.min(1.08, width / 680);
            return { kind, x: pivot + 212 * Math.sin(angle), y: (reduceMotion ? 40 : 130) + 212 * Math.cos(angle), angle, pivot, radius: 34 * scale };
        }
        if (kind === "vortex") {
            return { kind, x: width / 2 + dx * (.14 + .13 * Math.cos(t * 1.25)), y: reduceMotion ? 153 : ground - 215 + 85 * Math.sin(t * 2.4), radius: 29 * scale };
        }
        const rock = kind === "rock";
        const phase = (t * .47 + .58) % 1;
        const x = rock ? width / 2 + width * .31 * Math.cos(Math.floor(t * .47 + .58) * 2.35 + 2.8) : width * phase;
        const y = rock ? 120 + phase ** 2 * 568 : ground - 124 - Math.abs(Math.sin(phase * Math.PI * 3)) * 126;
        return { kind, x, y, radius: 29 * scale };
    }

    function positionPads() {
        for (const [i, actor] of actors.entries()) {
            if (actor.moving || actor.cleared) continue;
            const side = i ? 1 : -1;
            const phase = time * speed + level;
            const travel = level >= 4 && !reduceMotion;
            const sway = travel ? Math.sin(phase * (layout.slick ? 1.5 : 1)) : 0;
            const spread = Math.min(width * 0.22, 274);
            const direction = level % 2 ? side : -side;
            const bob = travel ? Math.sin(phase * 1.3 + i * Math.PI) * 20 : 0;
            const drift = layout.slick ? .94 : level > 16 || layout.devices ? .36 : 1;
            actor.x = width / 2 + (solo ? sway * spread * drift : side * spread + sway * spread * 0.085 * direction);
            actor.y = ground - 145 + (!solo && level >= 4 ? direction * 24 : 0) + bob;
            if (layout.fragile && !reduceMotion) {
                // The rink cracks, drops, then rises again. Grabbing stops the drop.
                const cycle = (time + i * 2) % 4;
                actor.collapsed = cycle > 2.55;
                actor.crack = Math.min(1, Math.max(0, (cycle - 1.15) / 1.4));
                if (actor.collapsed) {
                    const fall = cycle - 2.55;
                    actor.y += 124 * Math.min(1, (fall * 2) ** 2, (1.45 - fall) * 2);
                }
            }
            actor.ready = reduceMotion || Math.sin(phase * 1.8 + i * Math.PI) > 0.2;
            // Free skaters slide across the platform as well as moving with it.
            const slide = layout.slick && travel && !actor.prop ? 36 * scale * Math.cos(phase * 2) : 0;
            for (const p of Object.values(actor.doll.points)) {
                p.x = actor.x + slide + p.dx;
                p.y = actor.y + p.dy;
            }
        }
    }


    function nearest(x, y) {
        if (actors.some(a => a.moving && !a.cleared)) return null;
        let closest, distance = Infinity;
        for (const actor of actors) {
            if (actor.locked || actor.cleared || time < actor.retryAt || actor.doll.held) continue;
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
            if (time < retryUntil) return retryMessage;
            const locked = blocker();
            if (locked?.prop === "saucer" && locked.ready) return "Green! Grab now";
            if (locked) return propHints[locked.prop];
        }
        const device = nextDevice();
        if (device && actors.some(a => a.flight && !a.cleared)) return device.kind === "flip" ? "Gravity reversed!" : "Lift off!";
        if (device?.kind === "spring" && device.range) return "Drag onto the moving spring";
        if (device) return directions[device.kind];
        const exit = layout.exits?.[count];
        if (layout.shutter === count && !reduceMotion) {
            const name = exit === "floor" ? "pad" : exit + " gate";
            if (!exitGoal().ready) return "Wait for the " + name + " to open";
            return exit === "floor" ? "Land on the pad now!" : "Aim for the " + name + " now!";
        }
        if (level > 16) {
            const warning = warnings[layout.hazard] || (space && "Low gravity") ||
                (layout.slick && "Slippery ice") || (layout.fragile && "Cracking ice");
            if (warning) return warning + " · " + (exit === "floor" ? "gold pad" : exit + " gate");
        }
        if (exit === "floor") return "Land on the gold pad";
        return exit ? "Aim for the " + exit + " gate" : "Drag down or off-screen";
    }

    function aim(actor, key) {
        const device = nextDevice();
        const target = goal();
        const direction = { ArrowLeft: "left", ArrowRight: "right", ArrowDown: "floor" };
        // On the first grab from a saucer the player has only seen the green
        // light. Accept any arrow, just as for launchers with a hidden exit.
        const justOpened = actor.prop === "saucer" && actor.openedAt === time;
        if (!device && (!target || (!justOpened && direction[key] !== target.side))) return null;
        actor.keyboard = true;
        return device || target;
    }

    function launch(actor, device, cancel) {
        cancel?.();
        const { doll } = actor;
        const hip = doll.points.hip;
        const { kind, outX, outY } = device;
        if (kind === "portal") {
            const dx = outX - hip.x, dy = outY - hip.y;
            for (const p of Object.values(doll.points)) {
                p.x += dx;
                p.y += dy;
            }
        }
        // Guide the hip through the launcher. The limbs remain free to swing.
        doll.grab(hip.x, hip.y);
        const target = exitGoal();
        const distance = target ? Math.hypot(target.x - hip.x, target.y - hip.y) : hip.y;
        const duration = Math.max(kind === "portal" ? .32 : .58, distance / (2100 * scale));
        actor.flight = { kind, device, at: time, x: hip.x, y: hip.y, duration };
    }

    function fly(actor, dt, target) {
        const { flight, doll } = actor;
        const { kind, x, y, at, duration } = flight;
        const exit = target || { x, y: 0, side: "sky" };
        const u = Math.min(1, (time - at) / duration);
        const arc = arcs[kind] || 0;
        if (kind === "flip") doll.kick(0, -2900 * scale * dt);
        const easeX = kind === "vent" || kind === "fan" ? u * u : u;
        const easeY = kind === "flip" ? u * u : u;
        doll.pull(x + (exit.x - x) * easeX, y + (exit.y - y) * easeY - arc * 4 * u * (1 - u));
        doll.step(dt, bounds);
        if (u === 1 && Math.hypot(doll.held.x - exit.x, doll.held.y - exit.y) < 28 * scale) return exit;
    }

    function danger(actor, p, h, dt) {
        if (!h) return false;
        if (h.kind === "lava") return p.y > h.y;
        const dx = h.x - p.x, dy = h.y - p.y;
        const d = Math.hypot(dx, dy);
        if (h.kind === "vortex" && d < 172 * scale) {
            const pull = 2500 * scale * dt / Math.max(1, d);
            actor.doll.kick(dx * pull, dy * pull);
        }
        // A fixed hazard must never block the only keyboard route.
        return !(reduceMotion && actor.keyboard) && d < h.radius + 6 * scale;
    }

    function advance(dt, onClear, onMiss, cancel, onRelay) {
        time += dt;
        positionPads();
        function miss(actor, message) {
            onMiss(actor);
            actor.moving = actor.keyboard = false;
            actor.retryAt = time + 0.22;
            retryUntil = time + 0.65;
            retryMessage = message;
            actor.doll = createDoll(actor.x, actor.y, scale, actor.player.pose);
        }
        function clear(actor, hit) {
            count++;
            pressed = null;
            actor.doll.release();
            actor.cleared = true;
            actor.exitTime = time;
            actor.exit = { dx: hit.x === 0 ? -1 : hit.x === width ? 1 : 0, dy: hit.y === 0 ? -1 : 0 };
            if (cooperative) actors[1].locked = false;
            onClear(actor, hit);
        }

        for (const actor of actors) {
            if (!actor.moving || actor.cleared) continue;
            const { doll } = actor;
            bounds.bottom = ground + 800;
            if (actor.flight) {
                const exit = fly(actor, dt, exitGoal());
                if (exit) clear(actor, exit);
                continue;
            }
            const device = nextDevice();
            const target = device ? null : exitGoal();
            if (space) doll.kick(0, -1110 * scale * dt);
            if (actor.keyboard) {
                const point = device || target;
                // Line up before crossing the edge, including after a low domino.
                const held = doll.held;
                const wait = target && !target.ready;
                const margin = 80 * scale;
                if (target?.side === "floor" && (wait || Math.abs(held.x - point.x) > target.span / 2)) {
                    doll.pull(point.x, ground - margin);
                } else if (target && target.side !== "floor" && (wait || Math.abs(held.y - point.y) > target.span / 2)) {
                    doll.pull(point.x === 0 ? margin : width - margin, point.y);
                } else doll.pull(point.x, point.y);
            }
            if (doll.held && (target || device)) bounds.bottom = ground;
            doll.step(dt, bounds);
            const p = doll.held || doll.points.hip;
            const h = hazard();
            if (danger(actor, p, h, dt)) {
                miss(actor, impacts[h.kind]);
                continue;
            }
            if (device && Math.hypot(p.x - device.x, p.y - device.y) < 48 * scale) {
                if (!device.ready) {
                    miss(actor, device.kind === "wheel" ? "Wait for green" : "Wait for the blue jet");
                    continue;
                }
                if (device.kind === "switch") clear(actor, device);
                else if (device.kind === "domino" || device.kind === "relay") {
                    pressed = time;
                    if (device.kind === "relay") onRelay?.(device);
                } else launch(actor, device, cancel);
                continue;
            }
            const edge = doll.held ? 32 * scale : 0;
            const left = p.x <= edge, right = p.x >= width - edge, up = p.y <= edge;
            const landed = doll.held && (target || device)
                ? p.y + p.radius >= ground - 10 * scale
                : Object.values(doll.points).some(j => j.y + j.radius >= ground);
            if (!(left || right || up || landed)) continue;

            if (device) {
                miss(actor, directions[device.kind]);
                continue;
            }
            if (target) {
                if (!target.ready) {
                    miss(actor, "The exit was closed!");
                    continue;
                }
                const correct = target.side === "floor"
                    ? landed && Math.abs(p.x - target.x) <= target.span / 2
                    : (target.side === "right" ? right : left) && Math.abs(p.y - target.y) <= target.span / 2;
                if (!correct) {
                    miss(actor, "Missed! Try again");
                    continue;
                }
                if (layout.devices?.[count] === "domino" && time - pressed < .42 && doll.held) continue;
            }
            clear(actor, { x: left ? 0 : right ? width : p.x, y: up ? 0 : landed ? ground : p.y });
        }
    }

    function draw(ctx) {
        const h = hazard();
        if (h) drawHazard(ctx, h, width, ground, scale, reduceMotion ? 0 : time);
        const flight = actors.find(a => a.flight && !a.cleared)?.flight;
        if (flight) {
            // Leave the launcher at the point of contact during lift-off.
            drawDevice(ctx, flight.device, scale, reduceMotion ? 0 : time, time - flight.at, width, true);
        }
    }

    function drawFront(ctx) {
        for (const actor of actors) {
            if (actor.cleared || actor.moving) continue;
            if (layout.fragile || layout.slick) drawIce(ctx, actor, scale);
            if (actor.locked) drawLock(ctx, actor.x, actor.y - 90 * scale, scale);
        }
        const t = reduceMotion ? 0 : time;
        const device = checkpoint();
        if (device && !blocker() && !actors.some(a => a.flight && !a.cleared) &&
            (device.kind !== "relay" || pressed === null)) {
            drawDevice(ctx, device, scale, t, pressed === null ? 0 : time - pressed, width);
        }
        if (cooperative && count) drawDevice(ctx, checkpoint(0), scale, t, 1, width);
    }

    positionPads();
    return {
        actors, nearest, advance, goal, hint, aim, draw, drawFront, checkpoint: nextDevice,
        get time() { return time; }, get pressed() { return pressed; },
    };
}
