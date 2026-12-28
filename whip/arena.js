const launcherUrl = new URL("./launcher.svg", import.meta.url).href;
import { drawCharacter } from "./character.js";
import { drawPlatform } from "./platform.js";
import { drawLasso } from "./lasso.js";
import { drawProp } from "./props.js";
import { drawGoal } from "./goals.js";
import { drawBooth } from "./fairground.js";
import { drawSpecialTarget, drawWaveEffects, targetLabel } from "./target-art.js";

function image(src) {
    const img = new Image();
    img.src = src;
    return img;
}
const launcher = image(launcherUrl);
const sprites = {
    red: image(new URL("./target.svg", import.meta.url).href),
    star: image(new URL("./star.svg", import.meta.url).href),
    mine: image(new URL("./mine.svg", import.meta.url).href),
    boss: image(new URL("./boss.svg", import.meta.url).href),
};
const tau = 2 * Math.PI;

function shadow(ctx, x, y, width, height, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, height);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, "rgba(14, 9, 43, " + alpha + ")");
    gradient.addColorStop(1, "rgba(30, 18, 50, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

function drawWhip(ctx, from, to, power, time, held) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const bow = Math.min(1, Math.hypot(dx, dy) / 240) * power;
    const sway = Math.sin(time * 3) * 13;
    const curl = Math.abs(dy) > Math.abs(dx) && !held ? bow * (100 + sway) : 0;
    const cord = new Path2D();
    cord.moveTo(from.x, from.y);
    cord.bezierCurveTo(
        from.x + dx * 0.29 - curl * 0.45, from.y + dy * 0.24 - bow * (held ? 38 : 126 + sway),
        from.x + dx * 0.72 + curl * 1.25, from.y + dy * 0.85 + bow * (held ? 52 : 180 - sway),
        to.x, to.y
    );
    ctx.save();
    ctx.lineCap = "round";
    ctx.shadowColor = "#01dcff";
    ctx.shadowBlur = held ? 18 : 11;
    for (const [color, thickness] of [["#1b63c8", 9], ["#24f5ff", 6], ["#edffff", 2.6]]) {
        ctx.lineWidth = thickness * power;
        ctx.strokeStyle = color;
        ctx.stroke(cord);
    }
    ctx.lineWidth = 9 * power;
    ctx.strokeStyle = "#f5ffff";
    ctx.setLineDash([2, 48 * power, 4, 32 * power]);
    ctx.lineDashOffset = -time * (held ? 380 : 92);
    ctx.stroke(cord);
    ctx.setLineDash([]);
    ctx.translate(to.x, to.y);
    ctx.rotate(time * 3.7);
    ctx.fillStyle = "#dcffff";
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
        const r = (i % 2 ? 7 : 14 + 5 * Math.sin(i + time * 8)) * power;
        ctx.lineTo(r * Math.cos(i * tau / 16), r * Math.sin(i * tau / 16));
    }
    ctx.fill();
    ctx.restore();
}

function numberBadge(ctx, t, active) {
    const r = t.radius;
    const size = Math.max(15, r * .48);
    ctx.save();
    ctx.translate(r * .72, -r * .75);
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, tau);
    ctx.fillStyle = active ? "#77ffdd" : "#29365e";
    ctx.fill();
    ctx.strokeStyle = "#0b1834";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = active ? "#ffffff" : "#a1accc";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = active ? "#0b1834" : "#ffffff";
    ctx.font = size * 1.36 + 'px "Whip NS", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(t.number, 0, size * .47);
    ctx.restore();
}

function drawTarget(ctx, t, game) {
    const { time, scale, bounds } = game;
    const boss = t.kind === "boss";
    const mine = t.kind === "mine";
    const warning = mine && time < t.readyAt;
    const sprite = sprites[t.kind];
    shadow(ctx, t.x, bounds.bottom - 17 * scale, t.radius, t.radius * 0.14, 0.28);
    ctx.save();
    ctx.translate(t.x, t.y);
    const active = t.number === game.nextNumber;
    if (t.number && active) {
        const pulse = game.reduceMotion ? 0 : Math.sin(time * 5) * 3;
        ctx.beginPath();
        ctx.arc(0, 0, t.radius * 1.19 + pulse, 0, tau);
        ctx.strokeStyle = "#143255";
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.strokeStyle = "#77ffdd";
        ctx.lineWidth = 4;
        ctx.stroke();
    }
    ctx.save();
    if (t.number && !active) ctx.globalAlpha = .45;
    if (!game.reduceMotion) ctx.rotate(Math.sin(time * 1.7 + t.phase) * 0.05);
    if (warning) {
        const remaining = t.readyAt - time;
        ctx.beginPath();
        ctx.arc(0, 0, t.radius * 1.45, -tau / 4, tau * (remaining - .25));
        ctx.lineCap = "round";
        ctx.strokeStyle = "#101831";
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = "#ffe875";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.globalAlpha = game.reduceMotion ? .5 : .6 + .35 * Math.cos(remaining * tau * 2);
    } else if (time < t.readyAt) ctx.globalAlpha = .65;
    if (!drawSpecialTarget(ctx, t, game) && sprite?.naturalWidth) {
        const s = t.radius / (boss ? 68 : 54);
        if (boss) ctx.drawImage(sprite, -100 * s, -100 * s, 200 * s, 200 * s);
        else ctx.drawImage(sprite, -82 * s, -68 * s, 164 * s, 160 * s);
    }
    ctx.restore();

    if (t.number) {
        numberBadge(ctx, t, active);
        if (!active) {
            ctx.restore();
            return;
        }
    }
    const fontSize = Math.max(19, 23 * scale);
    const label = warning ? "SAFE" : targetLabel(t, game);
    ctx.translate(0, t.radius * (mine ? 1.58 : 1.16) + fontSize * .56);
    ctx.font = fontSize + 'px "Whip NS", sans-serif';
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = fontSize * .29;
    ctx.strokeStyle = "#101831";
    ctx.fillStyle = mine && !warning ? "#ff887d" : t.kind === "red" ? "white" : "#ffe150";
    ctx.strokeText(label, 0, fontSize * .33);
    ctx.fillText(label, 0, fontSize * .33);
    if (boss || t.kind === "frozen") {
        const width = 1.9 * t.radius;
        const segment = width / t.maxHp;
        ctx.translate(-width / 2, fontSize * .75);
        ctx.fillStyle = "#101831";
        ctx.fillRect(-3, -3, width + 6, 16);
        for (let i = 0; i < t.maxHp; i++) {
            ctx.fillStyle = i < t.hp ? "#ff476e" : "#434262";
            ctx.fillRect(i * segment + 1, 0, segment - 2, 10);
            ctx.fillStyle = "#ffffff66";
            ctx.fillRect(i * segment + 1, 0, segment - 2, 3);
        }
    }
    ctx.restore();
}

const blastShape = new Path2D("M-126 -45 L-62 -39 -80 -91 -26 -55 -8 -116 18 -58 79 -99 60 -37 125 -53 81 -9 137 23 67 32 87 83 32 54 13 113 -15 60 -67 95 -55 43 -123 57 -79 12 -135 0 -78 -17 Z");

function mineBlast(ctx, { age, value, reduceMotion }) {
    const fade = Math.min(1, (0.85 - age) * 4);
    if (!reduceMotion) {
        // A fast pressure ring, followed by slower rising smoke and falling sparks.
        const wave = Math.min(1, age / 0.32);
        ctx.globalAlpha = 1 - wave;
        ctx.beginPath();
        ctx.arc(0, 0, 40 + 146 * (1 - (1 - wave) ** 2), 0, tau);
        ctx.strokeStyle = "#fff4bf";
        ctx.lineWidth = 10 - 8 * wave;
        ctx.stroke();
        if (age < 0.76) {
            ctx.globalAlpha = Math.min(0.94, age * 9, (0.76 - age) * 2.4);
            for (let i = 0; i < 9; i++) {
                const a = i * tau / 9;
                const d = 37 + 58 * (1 - Math.exp(-age * 6));
                const r = (24 + i % 3 * 6) * Math.min(1, age * 7);
                const x = d * Math.cos(a), y = d * .74 * Math.sin(a) - age * (40 + i % 4 * 13);
                ctx.beginPath();
                ctx.arc(x, y, r, 0, tau);
                ctx.fillStyle = "#312644";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(x - r * .12, y - r * .2, r * .78, 0, tau);
                ctx.fillStyle = age < .18 ? "#ff9955" : "#685872";
                ctx.fill();
            }
        }
        ctx.globalAlpha = Math.max(0, 1 - age / .64);
        for (let i = 0; i < 16; i++) {
            const a = i * 2.4, v = 220 + i % 5 * 56;
            const vx = Math.cos(a) * v, vy = Math.sin(a) * v - 90;
            ctx.save();
            ctx.translate(vx * age, vy * age + 340 * age * age);
            ctx.rotate(Math.atan2(vy + 680 * age, vx));
            ctx.fillStyle = i % 2 ? "#fff58d" : "#ff8a2c";
            ctx.beginPath();
            ctx.moveTo(-24, 0);
            ctx.lineTo(0, -4);
            ctx.lineTo(6, 0);
            ctx.lineTo(0, 4);
            ctx.fill();
            ctx.restore();
        }
    }

    ctx.save();
    const pop = reduceMotion ? .69 : Math.min(1, .4 + age * 8) * (1 - age * .52);
    ctx.scale(pop, pop);
    ctx.globalAlpha = reduceMotion ? fade : Math.max(0, Math.min(1, (.46 - age) * 5));
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#201633";
    ctx.lineWidth = 10;
    ctx.stroke(blastShape);
    for (const color of ["#ff4926", "#ffae18", "#fff77a"]) {
        ctx.fillStyle = color;
        ctx.fill(blastShape);
        ctx.scale(.76, .76);
    }
    ctx.restore();

    ctx.globalAlpha = fade;
    if (!reduceMotion) ctx.translate(0, -age * 65);
    ctx.rotate(-.12);
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#18132e";
    ctx.font = '46px "Whip NS", sans-serif';
    ctx.strokeText("BOOM!", 0, 0);
    ctx.fillStyle = "#fff9da";
    ctx.fillText("BOOM!", 0, 0);
    const penalty = value ? String(value) : "0 PTS";
    ctx.font = '36px "Whip NS", sans-serif';
    ctx.strokeText(penalty, 0, 37);
    ctx.fillStyle = "#ff807a";
    ctx.fillText(penalty, 0, 37);
}

function drawRevival(ctx, progress) {
    const rise = 1 - (1 - progress) ** 2;
    ctx.globalAlpha = 1 - progress;
    ctx.shadowColor = "#18ecff";
    ctx.shadowBlur = 9;
    ctx.strokeStyle = "#c8ffff";
    ctx.lineWidth = 5 - 3 * progress;
    ctx.beginPath();
    ctx.ellipse(0, 0, 48 + 65 * rise, 9 + 12 * rise, 0, 0, tau);
    ctx.stroke();
    const light = ctx.createLinearGradient(0, 0, 0, -250);
    light.addColorStop(0, "#5dfbff9c");
    light.addColorStop(1, "#5dfbff00");
    ctx.fillStyle = light;
    ctx.fillRect(-59, -250, 118, 250);
    for (let i = 0; i < 12; i++) {
        const x = (i % 2 ? 1 : -1) * (48 + 28 * Math.sin(i * 4) + 18 * rise);
        const y = -22 - (i % 6) * 34 - 80 * rise;
        const r = 7 + 4 * Math.sin(i * 5 + progress * tau);
        ctx.fillStyle = i % 3 ? "#e5ffff" : "#ffef74";
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
            const d = j % 2 ? r * .3 : r;
            ctx.lineTo(x + d * Math.cos(j * tau / 8), y + d * Math.sin(j * tau / 8) * 1.4);
        }
        ctx.fill();
    }
}

function particles(ctx, burst) {
    const { age, x, y, value, combo, size, mine } = burst;
    const progress = Math.min(1, age / 0.45);
    ctx.save();
    if (burst.arc) {
        const dx = burst.arc.x - x, dy = burst.arc.y - y;
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(dy, dx));
        const length = Math.hypot(dx, dy);
        ctx.globalAlpha = 1 - progress;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let i = 1; i < 9; i++) ctx.lineTo(length * i / 9, i % 2 ? 12 : -10);
        ctx.lineTo(length, 0);
        ctx.lineWidth = 11;
        ctx.strokeStyle = "#338cff";
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#baffff";
        ctx.stroke();
        ctx.restore();
        return;
    }
    ctx.translate(x, y);
    ctx.scale(size, size);
    if (mine || burst.revive) {
        if (mine) mineBlast(ctx, burst);
        else drawRevival(ctx, progress);
        ctx.restore();
        return;
    }
    ctx.globalAlpha = 1 - progress;
    ctx.beginPath();
    ctx.arc(0, 0, 18 + progress * 89, 0, tau);
    ctx.strokeStyle = "#fff3bf";
    ctx.lineWidth = (1 - progress) * 7;
    ctx.stroke();
    const colors = ["#fff7e1", "#ffcc33", "#ff6736"];
    for (let i = 0; i < 18; i++) {
        ctx.save();
        ctx.rotate(i * 2.4);
        ctx.translate((30 + 120 * progress) * (0.55 + (i % 5) * 0.15), 0);
        ctx.fillStyle = colors[i % 3];
        ctx.beginPath();
        ctx.moveTo(-17, 0);
        ctx.lineTo(9, -4);
        ctx.lineTo(17, 4);
        ctx.lineTo(1, 5);
        ctx.fill();
        ctx.restore();
    }
    if (value !== undefined) {
        ctx.globalAlpha = Math.min(1, (0.85 - age) * 4);
        ctx.translate(0, -age * 75);
        ctx.rotate(-0.1);
        ctx.font = '44px "Whip NS", sans-serif';
        ctx.textAlign = "center";
        ctx.lineWidth = 7;
        ctx.strokeStyle = "#121831";
        ctx.fillStyle = "#ffe250";
        const label = burst.effect || (value ? "+" + value : "+" + burst.bonus + "s");
        if (!value) {
            ctx.font = '30px "Whip NS", sans-serif';
            ctx.fillStyle = "#71ffcd";
        }
        ctx.strokeText(label, 0, 0);
        ctx.fillText(label, 0, 0);
        if (combo > 1) {
            ctx.fillStyle = "#fff";
            ctx.font = '22px "Whip NS", sans-serif';
            const caption = "×" + combo + " COMBO";
            ctx.strokeText(caption, 0, 26);
            ctx.fillText(caption, 0, 26);
        }
        if (burst.bonus && value) {
            const extra = "+" + burst.bonus + "s";
            const y = combo > 1 ? 61 : 36;
            ctx.font = '34px "Whip NS", sans-serif';
            ctx.fillStyle = "#71ffcd";
            ctx.strokeText(extra, 0, y);
            ctx.fillText(extra, 0, y);
        }
    }
    ctx.restore();
}

function drawExit(ctx, x, y, rotation, scale, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    ctx.translate(4 * Math.sin(time * 4), 0);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const offset of [0, -13]) {
        ctx.beginPath();
        ctx.moveTo(offset - 10, -13);
        ctx.lineTo(offset, 0);
        ctx.lineTo(offset - 10, 13);
        ctx.strokeStyle = "#0a1c42aa";
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.strokeStyle = offset ? "#46edff" : "#fff";
        ctx.lineWidth = 5;
        ctx.stroke();
    }
    ctx.restore();
}

function drawStage(ctx, game) {
    const { stage, scale, width, bounds, time } = game;
    const ground = bounds.bottom;
    const goal = stage.goal();
    stage.draw?.(ctx);
    if (goal) drawGoal(ctx, goal, time, scale);
    else if (game.level === 1 && !game.cleared) {
        drawExit(ctx, 19 * scale, ground * 0.65, Math.PI, scale, time);
        drawExit(ctx, width - 19 * scale, ground * 0.65, 0, scale, time);
        drawExit(ctx, width / 2, ground - 8 * scale, Math.PI / 2, scale, time);
    }
    for (const actor of stage.actors) {
        const active = !actor.moving && !actor.cleared;
        if (active) shadow(ctx, actor.x, ground, 94 * scale, 13 * scale, 0.36);
        if (!actor.collapsed) drawPlatform(ctx, actor.x, actor.y, (actor.prop ? 184 : 154) * scale, time, active);
    }
    for (const actor of stage.actors) {
        const { hip } = actor.doll.points;
        ctx.save();
        if (actor.cleared) {
            const t = actor.exit ? (stage.time - actor.exitTime) / 0.26 : 1;
            if (t >= 1) {
                ctx.restore();
                continue;
            }
            const { dx, dy } = actor.exit;
            ctx.globalAlpha = 1 - t * t;
            if (dx || dy) ctx.translate(dx * t * 340 * scale, dy * t * 340 * scale);
            else {
                ctx.translate(hip.x, ground);
                ctx.scale(1 - t * t, 1 - t * t);
                ctx.translate(-hip.x, -ground);
            }
        }
        drawCharacter(ctx, actor.player, actor.doll.points, scale);
        ctx.restore();
    }
    for (const a of stage.actors) {
        if (!a.prop || a.cleared) continue;
        const age = a.openedAt === null ? -1 : stage.time - a.openedAt;
        if (age >= 1) continue;
        if (a.prop === "ice" || a.prop === "parcel") drawProp(ctx, a.prop, a.x, a.y, scale, age, time);
        else drawBooth(ctx, a.prop, a.x, a.y, scale, age, time, a.ready);
    }

    stage.drawFront?.(ctx);
    const cast = game.lasso;
    const extension = cast ? Math.min(1, (time - cast.at) / 0.085, 1 - (time - cast.retractAt) / 0.18) : 0;
    const lowGoal = goal?.side === "floor" || stage.checkpoint()?.y > ground - 100 * scale;
    drawLasso(ctx, width, game.height, extension > 0 ? cast.point : null, Math.max(0, extension), time, scale, lowGoal);
}

export function drawArena(ctx, game) {
    const { width, height, doll, bounds, targets, time, scale, bursts, shake } = game;
    const ground = bounds.bottom;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(shake * Math.cos(time * 120), shake * Math.sin(time * 157));
    if (!game.stage && targets.length) drawWaveEffects(ctx, game);
    for (const t of targets) if (!t.hit) drawTarget(ctx, t, game);
    if (game.stage) drawStage(ctx, game);
    else {
        const { hip, rightHand } = doll.points;
        const opacity = game.respawn?.fade ?? 1;
        if (opacity > 0) {
            ctx.save();
            ctx.globalAlpha = opacity;
            const altitude = Math.max(0, ground - hip.y + hip.dy);
            shadow(ctx, hip.x, ground + scale, 120 * scale, 18 * scale, 0.83 / (1 + altitude / 185));
            if (game.shield) {
                const { neck } = doll.points;
                ctx.beginPath();
                ctx.arc((neck.x + hip.x) / 2, (neck.y + hip.y) / 2, 131 * scale, 0, tau);
                ctx.fillStyle = "#5bffe326";
                ctx.strokeStyle = "#7effee";
                ctx.lineWidth = 4 * scale;
                ctx.fill();
                ctx.stroke();
            }
            drawCharacter(ctx, game.player, doll.points, scale);
            ctx.restore();
        }
        const gun = Math.min(width * 0.4, height * 0.4);
        const tip = { x: width - gun * 0.825, y: height - gun * 0.64 };
        const rest = game.started
            ? { x: tip.x - gun * 0.39, y: tip.y - gun * 0.21 + 7 * Math.sin(time * 4) }
            : { x: rightHand.x + rightHand.radius * 0.9, y: rightHand.y };
        drawWhip(ctx, tip, doll.held || rest, Math.min(1.18, scale), time, doll.held);
        if (launcher.naturalWidth) ctx.drawImage(launcher, width - gun, height - gun * 0.8, gun, gun * 0.8);
    }
    for (const burst of bursts) particles(ctx, burst);
    ctx.restore();
}
