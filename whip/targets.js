// Normalized slots leave the approach from center clear, even in portrait.
// Special waves use the same slots as their starting positions.
const formations = [
    ["Bullseye", 0, [["red", .19, .46], ["star", .50, .28], ["red", .81, .46]]],
    ["Safe Bet", 5, [["star", .18, .30], ["shield", .50, .29], ["red", .81, .51]]],
    ["Gem Run", 2, [["red", .18, .50], ["diamond", .47, .29], ["star", .82, .32]]],
    ["Ice Break", 2, [["frozen", .19, .31], ["red", .52, .28], ["star", .79, .51]]],
    ["Overtime", 0, [["star", .18, .28], ["clock", .50, .31], ["red", .82, .29]]],
    ["Spark", 4, [["star", .18, .50], ["lightning", .50, .28], ["red", .66, .50], ["red", .83, .27]]],
    ["Updraft", 1, [["balloon", .18, .48], ["red", .50, .28], ["balloon", .82, .33]]],
    ["Lucky Dip", 1, [["red", .19, .51], ["mystery", .44, .29], ["star", .82, .47]]],
    ["Royalty", 5, [["star", .18, .32], ["crown", .52, .28], ["star", .81, .33]]],
    ["Cold Snap", 2, [["frozen", .17, .30], ["shield", .32, .53], ["frozen", .65, .30], ["diamond", .81, .52]]],
    ["High Wire", 1, [["star", .17, .31], ["clock", .39, .29], ["balloon", .63, .37], ["red", .84, .49]]],
    ["Orbit", 4, [["diamond", .18, .30], ["lightning", .38, .51], ["diamond", .67, .30], ["red", .83, .52]]],
    ["Hot Feet", 3, [["star", .18, .46], ["red", .36, .29], ["star", .61, .29], ["mystery", .82, .47]]],
    ["Liftoff", 0, [["balloon", .17, .48], ["balloon", .39, .41], ["balloon", .61, .33], ["balloon", .83, .28]]],
    ["Treasure", 5, [["mystery", .17, .51], ["diamond", .33, .30], ["crown", .66, .30], ["diamond", .83, .51]]],
    ["Avalanche", 2, [["frozen", .18, .49], ["frozen", .35, .28], ["clock", .65, .29], ["frozen", .82, .50]]],
    ["Power Grid", 4, [["red", .19, .49], ["star", .29, .26], ["lightning", .50, .30], ["star", .71, .26], ["red", .81, .49]]],
    ["Jackpot", 1, [["mystery", .16, .28], ["star", .32, .52], ["shield", .50, .28], ["star", .68, .52], ["mystery", .84, .28]]],
];

const specials = [
    ["Gold Rush", 5, [["star", .16, .29], ["star", .33, .51], ["star", .50, .29], ["star", .67, .51], ["star", .84, .29]], "gold"],
    ["Meteor Shower", 3, [["red", .17, .48], ["diamond", .39, .35], ["star", .61, .43], ["red", .83, .28]], "meteor"],
    ["Conveyor Belt", 0, [["red", .18, .41], ["star", .50, .26], ["clock", .82, .41], ["diamond", .50, .56]], "conveyor"],
    ["Pinball", 1, [["star", .18, .47], ["red", .33, .27], ["diamond", .66, .27], ["red", .82, .47]], "pinball"],
    ["Time Attack", 4, [["clock", .18, .28], ["balloon", .40, .39], ["clock", .62, .29], ["star", .83, .50]], "clock"],
    ["Blackout", 4, [["red", .17, .28], ["diamond", .35, .51], ["mystery", .65, .51], ["star", .83, .28]], "blackout"],
];
const bosses = [
    ["Robot", 1, "robot"], ["Octopus", 0, "octopus"], ["Dragon", 3, "dragon"],
    ["Ghost", 5, "ghost"], ["UFO", 4, "ufo"], ["Dino", 2, "dino"],
];
const points = {
    red: 100, star: 300, mine: -200, boss: 1000, diamond: 500, frozen: 150,
    balloon: 200, lightning: 100, clock: 0, mystery: 0, shield: 0, crown: 0,
};
const dodgeTime = .48;
export const clockBonus = { limit: 60, points: 250 };

function shuffle(items) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; --i) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

// Each run starts with the familiar tutorial, then a random introductory
// power-up. Deal six special waves at even intervals, starting at wave 4.
export function createDeck() {
    const starters = shuffle(formations.slice(1, 9));
    // Wave 2 teaches hit order. Save the multi-hit lightning for a free wave.
    const first = starters.findIndex(([, , slots]) => !slots.some(([kind]) => kind === "lightning"));
    const [intro] = starters.splice(first, 1);
    const ordinary = [formations[0], intro, ...shuffle(starters.concat(formations.slice(9)))];
    const order = shuffle(specials);
    for (let i = 0; i < order.length; i++) ordinary.splice(4 * i + 2, 0, order[i]);
    return { ordinary, bosses: shuffle(bosses), mirror: Math.random() < .5 };
}

export function createWave(wave, time = 0, deck = createDeck()) {
    const isBoss = wave % 3 === 0;
    const order = isBoss ? deck.bosses : deck.ordinary;
    const index = isBoss ? wave / 3 - 1 : wave - 1 - Math.floor(wave / 3);
    const [title, world, layout, type] = order[index % order.length];
    const mode = isBoss ? "boss" : type || "classic";
    const bossType = isBoss ? layout : null;
    const mirror = wave > 1 && (Math.floor(index / order.length) % 2 === 1) !== deck.mirror;
    const slots = isBoss ? [["boss", .5, .33]] : layout.slice();
    const crowded = slots.length > 3;
    const path = ["sweep", "orbit", "bounce", "weave"][(wave + Math.floor(index / order.length)) % 4];
    // The edge mines sit opposite the closest target, or below the entire
    // route for moving waves. They never ride a belt or blink out in blackout.
    const count = wave === 1 ? 0 : wave < 5 ? 1 : 2;
    const extremes = [slots[0], slots[slots.length - 1]];
    for (let i = 0; i < count; i++) {
        const [kind, , y] = extremes[i];
        const vertical = mode === "meteor" || kind === "balloon";
        const mineY = vertical ? .685 : mode === "conveyor" || y < .40 ? .64 : .25;
        slots.push(["mine", i ? .89 : .11, mineY]);
    }
    const targets = slots.map(([kind, u, v], i) => {
        const hp = kind === "boss" ? Math.min(5, 2 + wave / 3) : kind === "frozen" ? 2 : 1;
        return {
            kind, title, world, mode, bossType, born: time, index: i, mirror, path, crowded,
            u: mirror ? 1 - u : u, v, phase: i * 1.8,
            value: points[kind], hp, maxHp: hp, hit: false,
            readyAt: kind === "mine" ? time + 1 : 0,
        };
    });
    // Lightning needs free choice of neighbours. Keep its waves free-form.
    if ((wave % 6 === 2 || wave % 12 === 11) && !targets.some(t => t.kind === "lightning")) {
        // First teach a straight sweep, then send the player across and back.
        // Preserve slot indices for motion and leave the mines at the end.
        if (wave > 2) {
            const [far] = targets.splice(layout.length - 1, 1);
            targets.splice(1, 0, far);
        }
        for (let i = 0; i < layout.length; i++) targets[i].number = i + 1;
    }
    return targets;
}

function moveBoss(t, age, time, reduced, wave) {
    const phase = age * (2 + .04 * Math.min(wave, 15));
    let u = t.u, v = t.v;
    t.guarded = (t.bossType === "octopus" && age % 2.9 > 2.1)
        || (t.bossType === "ghost" && age % 2.35 > 1.68);
    if (!reduced) {
        if (t.bossType === "robot") {
            // Slide rapidly between two positions, with a pause at each end.
            u += .076 * Math.sin(1.55 * Math.sin(phase));
            v += .018 * Math.cos(phase * 2);
        } else if (t.bossType === "octopus") {
            u += .052 * Math.sin(phase * .8);
            v += .05 * Math.cos(phase * 1.6);
        } else if (t.bossType === "ufo") {
            u += .096 * Math.sin(phase);
            v += .036 * Math.cos(phase);
        } else if (t.bossType === "dragon") {
            u += .087 * Math.sin(phase);
            v += .055 * Math.cos(phase * 1.6);
        } else if (t.bossType === "dino") {
            // Wind up for a stomp, then land with a thump.
            u += .047 * Math.sin(phase * .85);
            const windup = age % 2.6 - 1.4;
            if (windup > 0 && windup < .6) v -= .056 * Math.sin(windup * Math.PI / .6);
        } else if (t.bossType === "ghost") {
            u += .064 * Math.sin(phase * 1.35);
            v += .036 * Math.sin(phase * 2);
        }
        u = Math.max(.19, Math.min(.81, u));
        if (time < t.readyAt) {
            // Blend from the actual hit point, including any sway on the previous lane.
            const progress = (t.readyAt - time) / dodgeTime;
            u += (t.from - u) * progress * progress * (3 - 2 * progress);
        }
    }
    return { u, v };
}

// Sample by wave age so a new formation always appears in its familiar layout.
// Keep crowded rows together and limit the edges facing the fixed mines.
function targetPath(t, age, wave, width) {
    const intro = Math.min(1, age * 1.5);
    const ease = intro * intro * (3 - 2 * intro);
    const phase = age * (1.65 + .075 * Math.min(wave, 14));
    const side = t.u < .26 ? 1 : t.u > .74 ? -1 : 0;
    const high = t.v < .4;
    const beat = t.crowded ? phase : phase + t.phase;
    let x = Math.sin(beat), y = Math.cos(beat);
    if (t.path === "sweep") {
        x = Math.sin(phase) * (high ? 1 : -1);
        y = .36 * Math.sin(beat * 2);
    } else if (t.path === "bounce") {
        x = .64 * Math.sin(beat);
        y = 1 - 2 * Math.abs(Math.cos(beat));
    } else if (t.path === "weave") {
        y = Math.sin(beat * 2 + t.phase);
    }
    // Shorten the arc instead of clipping it at the edge of the lane.
    const inward = t.crowded ? 0 : side * .024;
    const room = Math.min(t.u + inward, 1 - t.u - inward) - (side ? .14 : .275);
    const horizontal = Math.min(room, t.crowded ? .04 : .067);
    const top = high ? .245 : .416, bottom = high ? .385 : .565;
    const vertical = Math.min(t.crowded ? .043 : .074, t.v - top, bottom - t.v);
    // The opening star stays within reach of a straight throw even on wide screens.
    const sweep = wave === 1 && !side ? Math.min(horizontal, 54 / width) : horizontal;
    return {
        u: t.u + ease * (inward + (t.mirror ? -x : x) * sweep),
        v: t.v + ease * y * vertical,
    };
}

export function moveTargets(game, reduceMotion) {
    const { width, height, time, wave } = game;
    const speed = 1.6 + Math.min(wave, 10) * .19;
    const normalRadius = Math.min(48, width * .081);
    const bossRadius = Math.min(width <= 600 ? 61 : 71, width * .125);
    for (const t of game.targets) {
        const age = time - t.born;
        let u = t.u, v = t.v;
        if (t.kind === "boss") {
            ({ u, v } = moveBoss(t, age, time, reduceMotion, wave));
            t.radius = bossRadius;
        } else if (t.kind === "mine") {
            t.radius = normalRadius * .84 * .75;
        } else {
            t.radius = normalRadius * (t.kind === "red" ? 1 : .84);
            const phase = time * speed * (t.kind === "diamond" ? 2.3 : t.kind === "star" ? 1.55 : 1) + t.phase;
            if (!reduceMotion && t.mode === "conveyor") {
                const angle = age * .82 + t.index * Math.PI / 2;
                u = .50 + (t.mirror ? .32 : -.32) * Math.cos(angle);
                v = .41 - .15 * Math.sin(angle);
            } else if (!reduceMotion && t.mode === "meteor") {
                v = .265 + (t.v - .265 + age * .14) % .225;
                u += .012 * Math.sin(phase);
            } else if (!reduceMotion && t.kind === "balloon") {
                // Escaped balloons re-enter from below, so missing one never locks a wave.
                v = .49 - (.49 - t.v + age * .072) % .225;
                u += .016 * Math.sin(phase);
            } else if (!reduceMotion) {
                ({ u, v } = targetPath(t, age, wave, width));
            }
        }
        // Leave space for the second row of the scoreboard in portrait.
        const x = width * u;
        const y = height * (v + (width <= 600 ? (.56 - v) * .2 : 0));
        t.dx = x - (t.x ?? x);
        t.dy = y - (t.y ?? y);
        t.x = x;
        t.y = y;
    }
}

// Boss powers only shove the ragdoll. They never directly deduct points,
// interrupt a drag, or arm a mine after the player has been reborn.
export function stepWave(game, dt) {
    const t = game.targets[0];
    if (!t || t.hit || t.kind !== "boss") return;
    const { time, scale, doll, bounds } = game;
    const age = time - t.born;
    const hip = doll.points.hip;
    if (t.bossType === "ufo") {
        t.beam = age % 3 > 1.55;
        if (t.beam && !doll.held) {
            const dx = t.x - hip.x, dy = t.y - hip.y;
            const pull = 2010 * dt * scale / Math.max(80, Math.hypot(dx, dy));
            doll.kick(dx * pull, dy * pull);
        }
    } else if (t.bossType === "dino") {
        if (age >= (t.stompAt ?? 2)) {
            t.stompAt = age + 2.6;
            if (!doll.held && hip.y > bounds.bottom * .4) doll.kick(0, -660 * scale);
            if (!game.reduceMotion) game.shake = 9;
        }
    } else if (t.bossType === "dragon") {
        if (age >= (t.fireAt ?? 1.25)) {
            t.fireAt = age + 2.6;
            const distance = Math.max(1, Math.hypot(hip.x - t.x, hip.y - t.y));
            const speed = Math.max(340 * scale, distance * 1.2) / distance;
            t.fire = { x: t.x, y: t.y, vx: (hip.x - t.x) * speed, vy: (hip.y - t.y) * speed };
        }
        const fire = t.fire;
        if (fire) {
            fire.x += fire.vx * dt;
            fire.y += fire.vy * dt;
            if (Math.hypot(hip.x - fire.x, hip.y - fire.y) < 53 * scale) {
                if (!doll.held) doll.kick(Math.sign(fire.vx) * 390 * scale, -460 * scale);
                t.fire = null;
            } else if (age > t.fireAt - 1.15) {
                t.fire = null;
            }
        }
    }
}

export function lightningHits(t, game) {
    const distance = other => Math.hypot(other.x - t.x, other.y - t.y);
    const hits = game.targets.filter(other => other !== t && !other.hit && other.kind !== "mine")
        .sort((a, b) => distance(a) - distance(b)).slice(0, 2);
    for (const target of hits) target.hit = true;
    return hits;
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

export function strike(t, game, active = game.nextNumber) {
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
    else if (t.number && t.number !== active) t.blocked = true;
    else if (mine && (game.time < t.readyAt || !game.minesArmed || !moving)) t.blocked = true;
    if (t.hit || t.guarded || !moving || t.blocked || game.time < t.readyAt) return false;
    t.hp--;
    t.hit = t.hp === 0;
    if (!t.hit) {
        t.blocked = true;
        if (t.kind === "boss") {
            t.from = t.x / game.width;
            t.u = t.u === .5 ? (game.wave % 2 ? .24 : .76) : 1 - t.u;
            t.readyAt = game.time + dodgeTime;
        } else {
            t.readyAt = game.time + .28;
        }
    } else if (t.mode === "pinball" && !mine && !game.doll.held) {
        game.doll.kick((t.u < .5 ? 1 : -1) * 940 * game.scale, -560 * game.scale);
    }
    return true;
}
