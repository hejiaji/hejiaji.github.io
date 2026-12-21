const launcherUrl = new URL("./launcher.svg", import.meta.url).href;
const targetUrl = new URL("./target.svg", import.meta.url).href;
import { drawCharacter } from "./character.js";
import { drawPlatform } from "./platform.js";
import { drawLasso } from "./lasso.js";
import { drawProp } from "./props.js";
import { drawGoal } from "./goals.js";
import { drawBooth } from "./fairground.js";

function image(src) {
    const img = new Image();
    img.src = src;
    return img;
}
const launcher = image(launcherUrl);
const target = image(targetUrl);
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

function particles(ctx, burst) {
    const { age, x, y, value, combo, size } = burst;
    const progress = Math.min(1, age / 0.45);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.globalAlpha = 1 - progress;
    ctx.beginPath();
    ctx.arc(0, 0, 18 + progress * 89, 0, tau);
    ctx.strokeStyle = "#fff3bf";
    ctx.lineWidth = (1 - progress) * 7;
    ctx.stroke();
    for (let i = 0; i < 18; i++) {
        ctx.save();
        ctx.rotate(i * 2.4);
        ctx.translate((30 + 120 * progress) * (0.55 + (i % 5) * 0.15), 0);
        ctx.fillStyle = ["#fff7e1", "#ffcc33", "#ff6736"][i % 3];
        ctx.beginPath();
        ctx.moveTo(-17, 0);
        ctx.lineTo(9, -4);
        ctx.lineTo(17, 4);
        ctx.lineTo(1, 5);
        ctx.fill();
        ctx.restore();
    }
    if (value) {
        ctx.globalAlpha = Math.min(1, (0.85 - age) * 4);
        ctx.translate(0, -age * 75);
        ctx.rotate(-0.1);
        ctx.font = '44px "Whip NS", sans-serif';
        ctx.textAlign = "center";
        ctx.lineWidth = 7;
        ctx.strokeStyle = "#121831";
        ctx.fillStyle = "#ffe250";
        ctx.strokeText("+" + value, 0, 0);
        ctx.fillText("+" + value, 0, 0);
        if (combo > 1) {
            ctx.fillStyle = "#fff";
            ctx.font = '22px "Whip NS", sans-serif';
            ctx.strokeText("×" + combo + " COMBO", 0, 26);
            ctx.fillText("×" + combo + " COMBO", 0, 26);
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
    const held = stage.actors.find(a => a.doll.held)?.doll.held;
    const goal = stage.goal();
    if (goal) drawGoal(ctx, goal, time, scale);
    else if (held || (!game.started && game.level === 1)) {
        drawExit(ctx, 19 * scale, ground * 0.65, Math.PI, scale, time);
        drawExit(ctx, width - 19 * scale, ground * 0.65, 0, scale, time);
        drawExit(ctx, width / 2, ground - 8 * scale, Math.PI / 2, scale, time);
    }
    for (const actor of stage.actors) {
        const active = !actor.moving && !actor.cleared;
        if (active) shadow(ctx, actor.x, ground, 94 * scale, 13 * scale, 0.36);
        drawPlatform(ctx, actor.x, actor.y, (actor.prop ? 184 : 154) * scale, time, active);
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

    const cast = game.lasso;
    const extension = cast ? Math.min(1, (time - cast.at) / 0.085, 1 - (time - cast.retractAt) / 0.18) : 0;
    drawLasso(ctx, width, game.height, extension > 0 ? cast.point : null, Math.max(0, extension), time, scale, goal?.side === "floor");
}

export function drawArena(ctx, game) {
    const { width, height, doll, bounds, targets, time, scale, bursts, shake } = game;
    const ground = bounds.bottom;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(shake * Math.cos(time * 120), shake * Math.sin(time * 157));
    for (const t of targets) {
        if (t.hit) continue;
        const s = t.radius / 54;
        shadow(ctx, t.x, ground - 17 * scale, t.radius, t.radius * 0.14, 0.28);
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(Math.sin(time * 1.7 + t.phase) * 0.05);
        if (target.naturalWidth) ctx.drawImage(target, -82 * s, -68 * s, 164 * s, 160 * s);
        ctx.restore();
    }
    if (game.stage) drawStage(ctx, game);
    else {
        const { hip, rightHand } = doll.points;
        const altitude = Math.max(0, ground - hip.y + hip.dy);
        shadow(ctx, hip.x, ground + scale, 120 * scale, 18 * scale, 0.83 / (1 + altitude / 185));
        drawCharacter(ctx, game.player, doll.points, scale);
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
