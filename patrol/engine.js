// Positions and velocities are fractions of the board. For a consistent hitbox
// in either orientation, collision distances are fractions of its shorter edge.
const missions = [
    ['arrow', 'sweep', 'columns', 'escort', 'arrow', 'cross', 'gate'],
    ['sweep', 'cross', 'arrow', 'sweep', 'weave', 'columns', 'pincer', 'cross'],
    ['columns', 'gate', 'escort', 'pincer', 'sweep', 'gate', 'weave', 'escort'],
    ['escort', 'weave', 'gate', 'cross', 'armada', 'sweep', 'columns', 'pincer', 'gate'],
    ['pincer', 'cross', 'armada', 'weave', 'columns', 'pincer', 'gate', 'cross', 'armada'],
    ['armada', 'sweep', 'pincer', 'gate', 'weave', 'cross', 'columns', 'armada', 'pincer', 'armada'],
];
export const missionCount = missions.length;
const craft = {
    scout: { size: .128, hp: 1, points: 100 },
    ace: { size: .143, hp: 3, points: 220 },
    tank: { size: .18, hp: 6, points: 400 },
};
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const decay = (n, dt) => Math.max(0, n - dt);
const reviveDelay = 8;
const unitX = g => Math.min(1, 1 / g.aspect);
const unitY = g => Math.min(1, g.aspect);

function event(g, type, position, owner = -1, points = 0, part) {
    g.score += points;
    g.events.push({ type, x: position.x, y: position.y, owner, points, part, kind: position.kind });
}

function near(g, a, b, radius) {
    const x = (a.x - b.x) / unitX(g);
    const y = (a.y - b.y) / unitY(g);
    return x * x + y * y < radius * radius;
}

function drop(g, kind, x, y, owner = -1) {
    // Put rewards from crossing shots within reach of the pilot who scored.
    if (g.mode === 'duo') {
        if (owner === -1) owner = x < .5 ? 0 : 1;
        x = owner ? clamp(x, .56, .9) : clamp(x, .1, .44);
    }
    g.pickups.push({ x: clamp(x, .09, .91), y, kind, owner });
}

export function createGame(mode, level) {
    const duo = mode === 'duo';
    const waves = missions[level - 1].length;
    const interval = 5.1 - .11 * level;
    const players = (duo ? [.29, .71] : [.5]).map(x => ({
        x, y: .76, hp: 3, invuln: 0, shield: 0, boost: 0, flash: 0, revive: 0, fire: 0,
    }));
    const g = {
        mode, level, aspect: duo ? 4 / 3 : .75, time: 0, status: 'playing',
        score: 0, stars: 0, kills: 0, charge: duo ? .25 : 1, progress: 0,
        wave: 1, waves, interval, bossAt: waves * interval + 1.2,
        players, enemies: [], shots: [], bullets: [], pickups: [], boss: null, events: [],
    };
    formation(g);
    for (let i = 0; i < 3; i++) {
        drop(g, 'star', .21 + .08 * i, .43 + .052 * i);
        if (duo) drop(g, 'star', .79 - .08 * i, .43 + .052 * i);
    }
    drop(g, 'shield', duo ? .84 : .71, duo ? .56 : .49);
    if (duo) drop(g, 'shield', .16, .56);
    return g;
}

function enemySize(g, e) {
    e.w = craft[e.kind].size * unitX(g);
    e.h = craft[e.kind].size * unitY(g) / 1.5;
}

// Also covers rotations while the ready or pause overlay has stopped the clock.
export function fitGame(g, aspect) {
    if (!(aspect > 0) || !Number.isFinite(aspect)) return;
    g.aspect = aspect;
    for (const e of g.enemies) enemySize(g, e);
    if (g.boss) positionBoss(g);
}

function spawn(g, kind, x, y, drift = 0, sway = 0) {
    const hp = craft[kind].hp + (g.level >= 4 && kind !== 'scout' ? 1 : 0);
    const e = {
        x, y, startX: x, drift, sway, kind, hp, maxHp: hp,
        speed: .158 + .014 * g.level, tilt: 0, flash: 0,
        fire: .49 + .17 * (g.enemies.length % 4), startY: Math.max(.045, y),
    };
    enemySize(g, e);
    g.enemies.push(e);
}

function formation(g) {
    const pattern = missions[g.level - 1][g.wave - 1];
    const mirror = g.wave % 2 === 0;
    const row = g.wave === 1 ? .19 : -.06;
    const leader = g.level < 3 ? 'scout' : 'ace';
    const add = (x, offset, kind = 'scout', drift = 0, sway = 0) =>
        spawn(g, kind, mirror ? 1 - x : x, row + offset, mirror ? -drift : drift, mirror ? -sway : sway);

    switch (pattern) {
        case 'arrow':
            for (let i = -2; i <= 2; i++) add(.5 + .18 * i, .055 * Math.abs(i), i ? 'scout' : leader, 0, .045);
            break;
        case 'sweep':
            for (let i = 0; i < 5; i++) add(.1 + i * .12, .11 - i * .09, i === 2 ? 'ace' : 'scout', .066);
            break;
        case 'cross':
            for (let i = 0; i < 3; i++) {
                add(.08, .12 - i * .16, i ? 'scout' : 'ace', .17);
                add(.92, .04 - i * .16, i ? 'scout' : 'ace', -.17);
            }
            break;
        case 'columns':
            for (let i = 0; i < 3; i++) {
                add(.29, .13 - i * .16, i === 2 ? 'ace' : 'scout', 0, .085);
                add(.71, .13 - i * .16, i === 2 ? 'ace' : 'scout', 0, -.085);
            }
            break;
        case 'weave':
            for (let i = 0; i < 5; i++) add(.5, .09 - i * .13, i % 2 ? 'scout' : 'ace', 0, .32);
            break;
        case 'escort':
            add(.5, 0, 'tank', 0, .12);
            for (const x of [.23, .77]) {
                add(x, .12, 'scout', 0, .12);
                add(x, -.12, leader, 0, .12);
            }
            break;
        case 'gate':
            for (const x of [.15, .85]) add(x, .08, 'tank');
            for (const x of [.32, .5, .68]) add(x, -.06, 'scout', 0, .065);
            break;
        case 'pincer':
            for (const side of [-1, 1]) {
                for (let i = 0; i < 3; i++) add(.5 + side * .38, .1 - i * .16, i ? 'scout' : 'ace', 0, -side * .28);
            }
            break;
        case 'armada':
            for (const x of [.28, .72]) add(x, .11, 'tank', 0, .07);
            for (let i = 0; i < 5; i++) add(.12 + .19 * i, -.08, i % 2 ? 'scout' : 'ace', 0, -.045);
            break;
        default:
            throw new Error('Unknown formation ' + pattern);
    }

    if (g.wave > 1) {
        const kind = g.wave === g.waves || g.wave % 4 === 0 ? 'heart' : g.wave % 3 === 0 ? 'shield' : 'boost';
        drop(g, kind, mirror ? .31 : .69, .03);
    }
}

function shoot(g, p, owner) {
    const spread = p.boost > 0;
    const muzzle = (g.mode === 'solo' ? .052 : .031) * unitX(g);
    for (const side of [-1, 1]) {
        const x = p.x + side * muzzle;
        const y = p.y - .052 * unitY(g);
        g.shots.push({ x, y, owner, vx: 0, vy: -.94 });
        if (spread) g.shots.push({ x, y, owner, vx: side * .235 * unitX(g), vy: -.91 });
    }
    event(g, 'shoot', p, owner);
    p.fire += spread ? .145 : .19;
}

// Aim once at launch. Side shots diverge predictably so the gap widens on approach.
function volley(g, origin, count, speed, aim) {
    const target = g.players.find(p => p.hp && (p.x < .5) === (origin.x < .5)) ||
        g.players.find(p => p.hp);
    if (!target) return;
    const slope = clamp((target.x - origin.x) / Math.max(.3, target.y - origin.y), -.72, .72);
    for (let i = 0; i < count; i++) {
        const vx = speed * (aim * slope + (i - (count - 1) / 2) * .42 * unitX(g));
        g.bullets.push({ x: origin.x, y: origin.y, vx, vy: speed });
    }
}

function destroy(g, e, owner) {
    e.hp = 0;
    event(g, 'kill', e, owner, craft[e.kind].points);
    g.charge = Math.min(1, g.charge + .035);
    g.kills++;
    const prize = g.kills % 13 === 0 ? 'heart' : 'star';
    drop(g, prize, e.x, e.y, owner);
}

function updateEnemies(g, dt) {
    for (const e of g.enemies) {
        enemySize(g, e);
        e.y += e.speed * dt;
        // Followers start turning at the same point in the formation's path.
        const age = Math.max(0, e.y - e.startY) / e.speed;
        const phase = age * 1.5;
        e.x = clamp(e.startX + age * e.drift + e.sway * Math.sin(phase), .065, .935);
        e.tilt = clamp(-(e.drift + 1.5 * e.sway * Math.cos(phase)) * 1.6, -.4, .4);
        e.flash = decay(e.flash, dt);
        if (e.y > .06) e.fire -= dt;
        if (e.fire <= 0 && e.y > .16 && e.y < .4 && !g.players.some(p => p.hp && near(g, p, e, .185))) {
            const count = e.kind === 'tank' ? 3 : e.kind === 'ace' && g.level > 2 ? 2 : 1;
            volley(g, e, count, .184 + .022 * g.level, e.kind === 'scout' ? .22 : .97);
            e.fire = e.kind === 'scout' ? 5 : 1.22;
        }
    }
}

function positionBoss(g) {
    const b = g.boss;
    b.w = Math.min(.77, .94 * unitX(g));
    b.h = b.w * g.aspect / 3;
    const entry = clamp(b.age / 1.55, 0, 1);
    b.y = .115 + b.h / 2 - (.13 + b.h) * (1 - entry) ** 2 + .014 * Math.sin(b.age * 1.32);
    // In two-player mode the core always stays within range of both center lanes.
    const travel = g.mode === 'duo' ? .05 * unitX(g) : .085;
    b.x = .5 + travel * Math.sin(b.age * (.53 + g.level * .057));
    b.parts.forEach((part, i) => {
        part.x = b.x + (i === 2 ? 0 : i ? .28 : -.28) * b.w;
        part.y = b.y + (i === 2 ? .28 : .10) * b.h;
    });
}

function summonBoss(g) {
    const factor = g.mode === 'duo' ? 1.9 : 1;
    const wing = Math.round((22 + g.level * 2) * factor);
    const core = Math.round((43 + g.level * 5) * factor);
    const parts = [wing, wing, core].map(hp => ({ hp, maxHp: hp, flash: 0 }));
    const hp = 2 * wing + core;
    g.boss = { parts, open: false, hp, maxHp: hp, age: 0, fire: 2.3, round: 0, escorts: 7 };
    positionBoss(g);
    event(g, 'boss', g.boss);
}

function updateBoss(g, dt) {
    const b = g.boss;
    b.age += dt;
    positionBoss(g);
    for (const part of b.parts) part.flash = decay(part.flash, dt);
    b.fire -= dt;
    if (b.fire <= 0) {
        const speed = .22 + g.level * .022;
        if (b.open) {
            const aimed = b.round % 2;
            volley(g, b.parts[2], aimed ? 1 : 5, speed, aimed ? 1 : 0);
        } else {
            for (let i = 0; i < 2; i++) {
                if (!b.parts[i].hp) continue;
                const wide = (b.round + i) % 2;
                volley(g, b.parts[i], wide ? (g.level > 3 ? 3 : 2) : 1, speed, wide ? 0 : 1);
            }
        }
        b.fire = 2.15 - .14 * g.level - (b.open ? .22 : 0);
        b.round++;
    }
    b.escorts -= dt;
    if (b.escorts <= 0) {
        if (g.level > 1) {
            spawn(g, 'scout', .09, .02, .045);
            spawn(g, 'scout', .91, .02, -.045);
        }
        drop(g, 'boost', b.round % 2 ? .45 : .55, .26);
        b.escorts += 8;
    }
}

function hitBoss(g, i, damage, owner) {
    const b = g.boss;
    const part = b.parts[i];
    if (!part.hp || (i === 2 && !b.open)) return;
    const amount = Math.min(part.hp, damage);
    part.hp -= amount;
    b.hp -= amount;
    part.flash = .085;
    event(g, 'hit', part, owner, 10 * amount, i);
    g.charge = Math.min(1, g.charge + .005 * amount);
    if (part.hp > 0) return;
    event(g, 'break', part, owner, 500, i);
    if (i === 2) {
        g.status = 'won';
        g.progress = 1;
        g.bullets.length = 0;
        event(g, 'won', b, owner, 1500 + g.level * 250);
    } else if (!b.parts[0].hp && !b.parts[1].hp) {
        b.open = true;
        b.fire = 1.45;
        g.bullets.length = 0;
        event(g, 'open', b.parts[2], owner);
    }
}

function strike(g, shot) {
    for (const e of g.enemies) {
        if (e.hp && e.y > .11 && Math.abs(e.x - shot.x) <= .5 * e.w && Math.abs(e.y - shot.y) <= .5 * e.h) {
            e.hp--;
            e.flash = .08;
            if (!e.hp) destroy(g, e, shot.owner);
            else event(g, 'hit', shot, shot.owner);
            return true;
        }
    }
    const b = g.boss;
    if (!b || b.age < 1) return false;
    const hit = b.parts.some((part, i) => {
        if (!part.hp || (i === 2 && !b.open)) return false;
        if (Math.abs(shot.x - part.x) > b.w * (i === 2 ? .11 : .095) ||
            Math.abs(shot.y - part.y) > b.h * .26) return false;
        hitBoss(g, i, 1, shot.owner);
        return true;
    });
    // Armor stops shots aimed between the active parts.
    return hit || (Math.abs(shot.x - b.x) < .46 * b.w && Math.abs(shot.y - b.y) < .08 * b.h);
}

function activateSpecial(g) {
    if (g.status !== 'playing' || g.charge < 1) return false;
    event(g, 'special', g.mode === 'solo' ? g.players[0] : { x: .5, y: .76 });
    g.bullets.length = 0;
    for (const e of g.enemies) {
        if (e.hp && e.y > 0 && e.y < 1) destroy(g, e, -1);
    }
    g.enemies = g.enemies.filter(e => e.hp);
    if (g.boss && g.boss.age >= 1) {
        const targets = g.boss.open ? [2] : [0, 1];
        for (const i of targets) hitBoss(g, i, Math.ceil(g.boss.parts[i].maxHp * .24), -1);
    }
    g.charge = 0;
    return true;
}

export { activateSpecial as useSpecial };

function revive(g, i) {
    const p = g.players[i];
    p.hp = 2;
    p.revive = 0;
    p.invuln = 3;
    event(g, 'revive', p, i);
}

function collect(g, item, i) {
    const p = g.players[i];
    if (item.kind === 'star') {
        g.stars++;
        g.charge = Math.min(1, g.charge + .07);
    } else if (item.kind === 'shield') {
        p.shield = 6;
    } else if (item.kind === 'boost') {
        p.boost = 8;
    } else if (g.players[1 - i]?.hp === 0) {
        revive(g, 1 - i);
    } else {
        p.hp = Math.min(3, p.hp + 1);
    }
    event(g, item.kind, item, i, item.kind === 'star' ? 50 : 100);
}

function updatePickup(g, item, dt) {
    item.y += .142 * dt;
    for (let i = 0; i < g.players.length; i++) {
        const p = g.players[i];
        if (g.mode === 'duo' && i !== item.owner) continue;
        if (!p.hp || !near(g, item, p, .145)) continue;
        if (near(g, item, p, .067)) {
            collect(g, item, i);
            return false;
        }
        item.x += (p.x - item.x) * dt * 7;
        item.y += (p.y - item.y) * dt * 7;
        break;
    }
    return item.y < 1.06;
}

function hurt(g, i) {
    const p = g.players[i];
    if (p.invuln > 0) return;
    if (p.shield > 0) {
        event(g, 'block', p, i);
        return;
    }
    p.hp--;
    p.flash = .3;
    p.invuln = 2;
    event(g, 'damage', p, i);
    if (p.hp > 0) return;
    p.boost = 0;
    event(g, 'down', p, i);
    if (g.players.some(other => other.hp)) {
        p.revive = reviveDelay;
        // The surviving pilot can fly over the heart to recover their teammate early.
        drop(g, 'heart', i === 0 ? .86 : .14, .33, 1 - i);
    } else {
        g.status = 'lost';
        event(g, 'lost', p, i);
    }
}

function updatePlayer(g, i, dt) {
    const p = g.players[i];
    p.flash = decay(p.flash, dt);
    if (!p.hp) {
        p.revive = decay(p.revive, dt);
        if (!p.revive) revive(g, i);
        return;
    }
    p.shield = decay(p.shield, dt);
    p.boost = decay(p.boost, dt);
    p.invuln = decay(p.invuln, dt);
    p.fire -= dt;
    if (p.fire <= 0) shoot(g, p, i);
}

function flying(shot, dt) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    return shot.x > -.05 && shot.x < 1.05 && shot.y > -.05 && shot.y < 1.05;
}

export function step(g, dt) {
    if (g.status !== 'playing' || !(dt > 0)) return;
    g.time += dt;
    if (g.wave < g.waves && g.time >= g.interval * g.wave) {
        g.wave++;
        formation(g);
    }
    if (!g.boss && g.time >= g.bossAt) summonBoss(g);
    if (g.boss) updateBoss(g, dt);
    for (let i = 0; i < g.players.length; i++) updatePlayer(g, i, dt);
    updateEnemies(g, dt);
    g.shots = g.shots.filter(shot => flying(shot, dt) && !strike(g, shot));
    if (g.status === 'won') return;
    g.pickups = g.pickups.filter(item => updatePickup(g, item, dt));
    g.charge = Math.min(1, g.charge + dt * .015);
    if (g.mode === 'duo' && g.charge >= 1 &&
        (g.boss?.age >= 1 || g.enemies.some(e => e.hp && e.y > .2))) activateSpecial(g);
    if (g.status === 'won') return;
    g.bullets = g.bullets.filter(bullet => flying(bullet, dt) && !g.players.some((p, i) => {
        if (!p.hp || !near(g, p, bullet, .038)) return false;
        hurt(g, i);
        return true;
    }));
    g.enemies = g.enemies.filter(e => {
        if (!e.hp || e.y > 1.1) return false;
        const i = g.players.findIndex(p => p.hp && near(g, p, e, .024 + craft[e.kind].size * .3));
        if (i < 0) return true;
        hurt(g, i);
        if (g.players[i].shield > 0) destroy(g, e, i);
        return false;
    });
    g.progress = g.boss ? 1 - .25 * g.boss.hp / g.boss.maxHp : .75 * g.time / g.bossAt;
}
