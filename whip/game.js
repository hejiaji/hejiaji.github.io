import { createDoll } from "./physics.js";
import { drawArena } from "./arena.js";
import { characters } from "./character.js";
import { createStage } from "./levels.js";
import { createDeck, createWave, moveTargets, strike, stepWave, lightningHits, clockBonus } from "./targets.js";
import { lastLevel, rateLevel, worldFor } from "./progress.js";

export const initialRound = {
    score: 0, seconds: 60, bonusSeconds: 0, started: false, timed: false,
    level: 1, cleared: 0, total: 1, hint: "",
    wave: 1, boss: false, bosses: 0, chain: 0, shield: false, doubleSeconds: 0,
    misses: 0, levelScore: 0, won: false,
};
export const timeBonus = { points: 500, seconds: 2, limit: clockBonus.limit };
const step = 1 / 120;

export function createGame(canvas, update, onPause, startTimed, { level = 1, player = characters[0] } = {}) {
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const g = { height: 800, time: 0, level, player, reduceMotion };
    let frame, lastFrame, elapsed, accumulator, nextWave, lastHit, lastBounce, combo;
    let input, paused, audio, nextLevel;
    let deck, doubleUntil, scoreBonus, levelStart;
    let sound = true;

    function tone(start, end, duration, volume = 0.08, delay = 0) {
        if (!sound || !audio) return;
        const now = audio.currentTime + delay;
        const osc = audio.createOscillator(), gain = audio.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(start, now);
        osc.frequency.exponentialRampToValueAtTime(end, now + duration);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain).connect(audio.destination);
        osc.start(now);
        osc.stop(now + duration);
    }

    function enableAudio() {
        if (!sound || !window.AudioContext) return;
        if (!audio) audio = new AudioContext();
        if (audio.state === "suspended") audio.resume();
    }

    function report() {
        const { score, seconds, bonusSeconds, started, timed, level, cleared, total, wave, bosses, boss } = g;
        g.hint = g.stage?.hint() || "";
        update({
            score, seconds, bonusSeconds, started, timed, level, cleared, total, wave, bosses, boss,
            hint: g.hint, title: g.title, world: timed ? g.world : worldFor(level),
            shield: g.shield, doubleSeconds: g.doubleSeconds, chain: g.chain,
            misses: g.misses, levelScore: g.levelScore, won: g.won,
        });
    }

    function spawn() {
        g.targets = createWave(g.wave, g.time, deck);
        g.title = g.targets[0].title;
        g.world = g.targets[0].world;
        // A rebound from the previous wave can score, but can't trigger a new mine.
        g.minesArmed = false;
        g.boss = g.targets.some(t => t.kind === "boss");
        g.cleared = 0;
        g.total = g.targets.reduce((sum, t) => sum + (t.kind === "mine" ? 0 : t.hp), 0);
        moveTargets(g, reduceMotion);
        nextWave = 0;
    }

    function cast(point) {
        enableAudio();
        tone(230, 960, 0.09, 0.06);
        g.lasso = { point, at: g.time, retractAt: g.time + 0.11 };
    }

    function openProp(actor) {
        if (!actor.prop || actor.openedAt !== null) return;
        levelStart ??= g.time;
        actor.openedAt = g.stage.time;
        tone(420, 65, 0.16, 0.13);
        if (actor.prop === "ice") {
            tone(1600, 820, 0.18, 0.1, 0.04);
            tone(1230, 510, 0.21, 0.06, 0.08);
        }
        report();
    }

    function cancel() {
        if (input) {
            if (input.actor && g.lasso) {
                g.lasso.point = { ...g.lasso.point };
                g.lasso.retractAt = Math.max(g.time, g.lasso.at + 0.11);
            }
            input.doll.release();
            if (canvas.hasPointerCapture(input.id)) canvas.releasePointerCapture(input.id);
            input = null;
        }
    }

    function enterLevel(level, swap = false) {
        g.lasso = null;
        g.level = level;
        if (!swap) {
            g.misses = g.levelScore = 0;
            levelStart = null;
        }
        g.started = false;
        g.cleared = 0;
        nextLevel = 0;
        g.stage = createStage(level, g.width, g.bounds.bottom, g.scale, g.player, reduceMotion);
        g.total = g.stage.actors.length;
        report();
    }

    function placePlayer(player) {
        cancel();
        g.player = player;
        if (g.respawn) {
            g.respawn.fade = 0;
            return;
        }
        if (g.timed) g.doll = createDoll(g.width / 2, g.bounds.bottom, g.scale, player.pose);
        else enterLevel(g.level, true);
    }

    function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        const density = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(w * density);
        canvas.height = Math.round(h * density);
        g.width = g.height * w / h;
        ctx.setTransform(canvas.width / g.width, 0, 0, canvas.height / g.height, 0, 0);
        g.scale = Math.min(g.width / 460, 1.16);
        g.bounds = { left: 0, top: 0, right: g.width, bottom: g.height * 0.79 };
        cancel();
        g.lasso = null;
        if (g.timed) placePlayer(g.player);
        else {
            g.stage = createStage(g.level, g.width, g.bounds.bottom, g.scale, g.player, reduceMotion, g.stage);
            g.total = g.stage.actors.length;
        }
        g.bursts = [];
        moveTargets(g, reduceMotion);
    }

    function reset(timed = false) {
        cancel();
        Object.assign(g, initialRound, { level: g.level || 1, timed, stage: null, shake: 0, targets: [], respawn: null });
        nextLevel = 0;
        elapsed = accumulator = combo = doubleUntil = scoreBonus = 0;
        levelStart = null;
        if (timed) deck = createDeck();
        lastHit = lastBounce = -10;
        paused = false;
        resize();
        if (timed) spawn();
        report();
    }

    function cleared(actor, position) {
        if (input?.actor === actor) cancel();
        g.cleared++;
        g.bursts.push({ ...position, age: 0, size: g.scale * 0.8 });
        tone(410, 820, 0.18);
        if (g.cleared === g.total) {
            g.levelScore = rateLevel(g.misses, g.time - (levelStart ?? g.time));
            nextLevel = g.time + 1.05;
            tone(660, 880, 0.18, 0.085, 0.1);
            tone(880, 1320, 0.35, 0.075, 0.23);
        }
        report();
    }

    function missed(actor) {
        if (input?.actor === actor) cancel();
        g.misses++;
        tone(220, 85, 0.21);
    }

    function scoreTarget(t) {
        const mine = t.kind === "mine";
        const boss = t.kind === "boss";
        if (mine && g.shield) {
            g.shield = false;
            g.bursts.push({ x: t.x, y: t.y, effect: "Blocked!", value: 0, age: 0, size: g.scale });
            tone(450, 1200, .24);
            report();
            return;
        }
        const reward = t.kind === "mystery"
            ? ["diamond", "clock", "shield", "crown"][Math.floor(Math.random() * 4)] : t.kind;
        let effect;
        let value;
        if (mine) {
            combo = g.chain = 0;
            value = Math.max(-g.score, t.value);
            cancel();
            g.minesArmed = false;
            g.respawn = { at: g.time + 0.75, fade: reduceMotion ? 0 : 1 };
            if (!reduceMotion) {
                // Let the initial recoil play out as the character disappears.
                const { hip, neck } = g.doll.points;
                const dx = (hip.x + neck.x) / 2 - t.x;
                const dy = (hip.y + neck.y) / 2 - t.y;
                const strength = 540 * g.scale / Math.max(t.radius, Math.hypot(dx, dy));
                g.doll.kick(dx * strength, dy * strength - 230 * g.scale);
            }
            tone(950, 80, 0.08, 0.1);
            tone(155, 32, 0.5, 0.23);
            tone(85, 27, 0.56, 0.13, 0.05);
        } else if (boss) {
            combo = g.chain = 0;
            value = t.hit ? t.value : 100;
            tone(80, 340, 0.2, 0.16);
            if (t.hit) {
                g.bosses++;
                tone(660, 880, 0.18, 0.1, 0.1);
                tone(880, 1320, 0.35, 0.1, 0.23);
            }
        } else {
            g.chain = g.time - lastHit < 1.35 ? g.chain + 1 : 1;
            combo = Math.min(5, g.chain);
            lastHit = g.time;
            const cappedClock = reward === "clock" && g.bonusSeconds >= timeBonus.limit;
            value = (cappedClock ? clockBonus.points : reward === "diamond" ? 500 : t.value) * combo;
            tone(230, 62, 0.13, 0.12);
            tone(420 + combo * 80, 960 + combo * 100, 0.2, 0.095, 0.04);
            if (t.kind === "star") tone(1250, 1850, 0.17, 0.08, 0.12);
        }
        if (value > 0 && g.doubleSeconds) value *= 2;
        if (reward === "shield") {
            g.shield = true;
            effect = "Shield!";
        } else if (reward === "crown") {
            doubleUntil = elapsed + 10;
            g.doubleSeconds = 10;
            effect = "2× points!";
        }
        g.score += value;
        // Keep earned milestones after a mine, even if the score drops below one.
        const milestones = Math.floor(g.score / timeBonus.points);
        const earned = Math.max(scoreBonus, milestones * timeBonus.seconds);
        const extra = earned - scoreBonus + (reward === "clock" ? 5 : 0);
        scoreBonus = earned;
        const bonus = Math.min(timeBonus.limit - g.bonusSeconds, extra);
        if (bonus) {
            g.bonusSeconds += bonus;
            g.seconds += bonus;
            tone(960, 1620, 0.18, 0.07, 0.24);
        }
        g.bursts.push({ x: t.x, y: t.y, value, bonus, combo, effect, mine, reduceMotion, age: 0, size: Math.min(g.scale, 1) });
        if (!reduceMotion) g.shake = mine || (boss && t.hit) ? 12 : 7;
        if (!mine) g.cleared++;
        if (t.kind === "lightning") {
            for (const victim of lightningHits(t, g)) {
                g.bursts.push({ x: t.x, y: t.y, arc: victim, age: 0 });
                g.cleared += victim.hp - 1;
                scoreTarget(victim);
            }
        }
        if (g.cleared === g.total) {
            nextWave = g.time + (boss ? .85 : .55);
            g.targets = [];
        }
        report();
    }

    function advanceTargets() {
        if (g.respawn) {
            // Keep the targets moving, but skip all contacts until the new doll is ready.
            moveTargets(g, reduceMotion);
            if (g.respawn.fade > 0) {
                g.doll.step(step, g.bounds);
                g.respawn.fade = Math.max(0, g.respawn.fade - step / 0.13);
            }
            if (g.time >= g.respawn.at) {
                g.respawn = null;
                placePlayer(g.player);
                tone(440, 880, 0.16);
                tone(880, 1320, 0.2, 0.06, 0.09);
                if (!reduceMotion) {
                    g.bursts.push({ x: g.width / 2, y: g.bounds.bottom, size: g.scale, age: 0, revive: true });
                }
            }
            return;
        }
        stepWave(g, step);
        const impact = g.doll.step(step, g.bounds);
        if (impact && impact.speed > 460 * g.scale && g.time - lastBounce > 0.125) {
            lastBounce = g.time;
            g.bursts.push({ ...impact, age: 0, size: 0.43 * g.scale });
            tone(110, 38, 0.16, 0.11);
        }
        if (nextWave) {
            if (g.time < nextWave) return;
            g.wave++;
            spawn();
            report();
        } else {
            moveTargets(g, reduceMotion);
        }
        for (const t of g.targets) {
            if (!t.hit && strike(t, g)) scoreTarget(t);
            if (nextWave || g.respawn) break;
        }
    }

    function advance() {
        if (g.timed) {
            if (g.started && g.seconds) advanceTargets();
            else moveTargets(g, reduceMotion);
        } else if (nextLevel && g.time >= nextLevel) {
            if (g.level < lastLevel) enterLevel(g.level + 1);
            else {
                g.won = true;
                nextLevel = Infinity;
                paused = true;
                report();
            }
        } else {
            g.stage.advance(step, cleared, missed, cancel);
            if (g.hint !== g.stage.hint()) report();
        }
        g.shake *= 0.88;
        for (const burst of g.bursts) burst.age += step;
        g.bursts = g.bursts.filter(b => b.age < (b.value !== undefined ? 0.85 : 0.45));
    }

    function tick(now) {
        frame = requestAnimationFrame(tick);
        const delta = lastFrame ? (now - lastFrame) / 1000 : 0;
        lastFrame = now;
        if (paused || !g.seconds) return;
        if (g.started && g.timed) {
            elapsed += delta;
            const doubleSeconds = Math.max(0, Math.ceil(doubleUntil - elapsed));
            const remaining = Math.max(0, Math.ceil(initialRound.seconds + g.bonusSeconds - elapsed));
            if (remaining !== g.seconds || doubleSeconds !== g.doubleSeconds) {
                if (remaining !== g.seconds && remaining <= 5) tone(remaining ? 620 : 420, remaining ? 620 : 85, remaining ? 0.08 : 0.72);
                g.doubleSeconds = doubleSeconds;
                g.seconds = remaining;
                if (!remaining) cancel();
                report();
            }
        }
        // Keep contacts stable on slow frames without extending the round timer.
        accumulator += Math.min(delta, 0.08);
        while (accumulator >= step) {
            accumulator -= step;
            g.time += step;
            advance();
        }
        drawArena(ctx, g);
    }

    function start() {
        enableAudio();
        if (g.timed) g.minesArmed = true;
        else levelStart ??= g.time;
        if (!g.started) {
            g.started = true;
            lastFrame = performance.now();
            report();
        }
        tone(140, 850, 0.13, 0.06);
    }

    function position(event) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: (event.clientX - rect.left) * g.width / rect.width,
            y: (event.clientY - rect.top) * g.height / rect.height,
            time: event.timeStamp,
        };
    }

    function blocked(actor, pos) {
        if (!actor || actor.openedAt !== null) return false;
        if (actor.prop === "saucer" && actor.ready) return false;
        if (!["ice", "safe", "saucer"].includes(actor.prop)) return false;
        cast(pos || actor.doll.points.neck);
        const onLock = !pos || Math.hypot(pos.x - actor.x, pos.y - actor.y + 78 * g.scale) <= 35 * g.scale;
        if (actor.prop === "ice" || (actor.prop === "safe" && onLock)) openProp(actor);
        else tone(170, 65, 0.14);
        return true;
    }

    function down(event) {
        if (input || paused || !g.seconds || nextLevel || g.respawn || event.button !== 0) return;
        const pos = position(event);
        const actor = g.stage?.nearest(pos.x, pos.y);
        if (!g.timed && !actor) {
            cast(pos);
            return;
        }
        if (blocked(actor, pos)) return;
        const doll = actor ? actor.doll : g.doll;
        canvas.setPointerCapture(event.pointerId);
        input = { id: event.pointerId, trail: [pos], actor, doll };
        if (actor?.prop === "wall" && actor.openedAt === null) {
            input.wall = true;
            cast(pos);
            g.lasso.retractAt = Infinity;
            return;
        }
        const grip = doll.grab(pos.x, pos.y);
        if (g.timed) start();
        else {
            cast(grip);
            g.lasso.retractAt = Infinity;
        }
    }

    function move(event) {
        if (!input || input.id !== event.pointerId) return;
        if (g.timed) g.minesArmed = true;
        const pos = position(event);
        const { actor, doll, trail } = input;
        if (input.wall) {
            g.lasso.point = pos;
            const dx = Math.abs(pos.x - trail[0].x);
            if (dx >= 72 * g.scale && dx > Math.abs(pos.y - trail[0].y)) openProp(actor);
            return;
        }
        // A tap on a character should leave it standing on its pad.
        if (actor && !input.pulled) {
            const origin = trail[0];
            if (Math.hypot(pos.x - origin.x, pos.y - origin.y) < 28 * g.scale) return;
            input.pulled = true;
            openProp(actor);
            start();
            actor.moving = true;
        }
        doll.pull(pos.x, pos.y);
        trail.push(pos);
        while (trail.length > 2 && pos.time - trail[0].time > 100) trail.shift();
    }

    function up(event) {
        if (!input || input.id !== event.pointerId) return;
        move(event);
        const { doll } = input;
        if (input.actor && !input.pulled) return cancel();
        const first = input.trail[0], end = input.trail[input.trail.length - 1];
        const dt = Math.max(0.025, (end.time - first.time) / 1000);
        let vx = (end.x - first.x) / dt, vy = (end.y - first.y) / dt;
        // A quick tap beyond the character is a short whip stroke towards that point.
        if (Math.hypot(vx, vy) < 70 && dt < 0.16) {
            vx = (end.x - doll.held.x) * 6;
            vy = (end.y - doll.held.y) * 6;
        }
        if (Math.hypot(vx, vy) > 70) {
            doll.release(vx, vy);
            tone(650, 90, 0.12);
        }
        cancel();
    }

    function keys(event) {
        if (paused || !g.seconds || nextLevel || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "Escape" || event.key.toLowerCase() === "p") {
            onPause();
            return;
        }
        const velocities = { ArrowLeft: [-1250, -950], ArrowRight: [1250, -950], ArrowUp: [0, -1370], ArrowDown: [0, 1250] };
        if (!velocities[event.key] || input) return;
        event.preventDefault();
        if (event.repeat || g.respawn) return;
        const [vx, vy] = velocities[event.key];
        if (g.level >= 17 && g.stage?.actors.some(a => a.moving && !a.cleared)) return;
        const actor = g.stage?.actors.find(a => !a.locked && !a.cleared && !a.moving && g.stage.time >= a.retryAt);
        if (!g.timed && !actor) return;
        if (blocked(actor)) return;
        if (actor) {
            cast(actor.doll.points.neck);
            if (actor.prop === "wall" && actor.openedAt === null) {
                if (vx) openProp(actor);
                return;
            }
            openProp(actor);
            actor.moving = true;
        }
        start();
        const doll = actor ? actor.doll : g.doll;
        const { x, y } = doll.points.neck;
        doll.grab(x, y);
        const goal = g.stage?.goal();
        const direction = { ArrowDown: "floor", ArrowLeft: "left", ArrowRight: "right" };
        // Aim at the gate's current position. It may move before the doll arrives.
        const aim = g.stage?.aim?.(actor, event.key);
        if (aim) doll.pull(aim.x, aim.y);
        else if (goal && direction[event.key] === goal.side) doll.pull(goal.x, goal.y);
        else doll.release(vx * g.scale, vy);
    }

    function visibility() {
        if (document.hidden && g.started && g.seconds && !paused) onPause();
    }
    const handlers = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel, lostpointercapture: cancel };
    Object.entries(handlers).forEach(([name, fn]) => canvas.addEventListener(name, fn));
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("keydown", keys);
    document.addEventListener("visibilitychange", visibility);
    reset(startTimed);
    frame = requestAnimationFrame(tick);

    return {
        reset,
        placePlayer,
        pause(value) {
            paused = value;
            lastFrame = 0;
            if (value) cancel();
        },
        setSound(value) {
            sound = value;
            if (value && audio) tone(540, 880, 0.15);
        },
        destroy() {
            cancelAnimationFrame(frame);
            observer.disconnect();
            cancel();
            Object.entries(handlers).forEach(([name, fn]) => canvas.removeEventListener(name, fn));
            window.removeEventListener("keydown", keys);
            document.removeEventListener("visibilitychange", visibility);
            if (audio) audio.close();
        },
    };
}
