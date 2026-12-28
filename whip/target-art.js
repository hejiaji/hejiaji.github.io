import { clockBonus } from "./targets.js";

// The classic targets use the existing sprites. New targets share their
// dark outline and highlights and scale from the same collision radii.
const ink = "#101831";
const white = "#fffdf2";
const paths = new Map();
const labels = { clock: "+5s", shield: "SHIELD", crown: "2×", mystery: "?", lightning: "ZAP" };

export function targetLabel(t, game) {
    if (t.guarded) return "WAIT";
    if (t.kind === "boss" && t.hp > 1) return "+100";
    if (t.kind === "clock" && game.bonusSeconds >= clockBonus.limit) return "+" + clockBonus.points;
    return labels[t.kind] ?? (t.value > 0 ? "+" : "") + t.value;
}

function paint(ctx, d, fill, stroke = ink, weight = 5) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
    }
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = weight;
        ctx.stroke(path);
    }
}

function oval(ctx, x, y, rx, ry, fill, border, weight = 5) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }
    if (border) {
        ctx.strokeStyle = border;
        ctx.lineWidth = weight;
        ctx.stroke();
    }
}

function gradient(ctx, top, bottom) {
    const g = ctx.createLinearGradient(0, -45, 0, 45);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
}

function pair(ctx, draw) {
    draw();
    ctx.save();
    ctx.scale(-1, 1);
    draw();
    ctx.restore();
}

function diamond(ctx) {
    paint(ctx, "M-55 -13L-32 -42H32L55 -13L0 48Z", "#40e7fc");
    paint(ctx, "M-52 -13L-21 -13L0 44ZM0 -40L-21 -13H21Z", "#259df7", null);
    paint(ctx, "M0 44L21 -13H52Z", "#4c5cec", null);
    paint(ctx, "M-20 -13H20L0 44Z", "#87fdff", null);
    paint(ctx, "M-53 -13H53M-32 -40L-20 -13L0 -40L20 -13L32 -40M-20 -13L0 45L20 -13", null, "#1461a4", 2.7);
    paint(ctx, "M-39 -22L-29 -34H-14M-9 -5L-4 13", null, white, 5);
}

function clock(ctx) {
    paint(ctx, "M-11 -57H11V-41H-11ZM23 -34L36 -47L46 -37L34 -26Z", "#ffa632");
    oval(ctx, 0, 4, 46, 46, "#19d7bd", ink);
    oval(ctx, 0, 4, 34, 34, white, "#186c86", 4);
    paint(ctx, "M0 -24V-20M-28 4H-24M28 4H24M0 32V28", null, "#078991", 4);
    paint(ctx, "M0 -16V4L16 12", null, ink, 7);
    oval(ctx, 0, 4, 5, 5, "#ff6257");
}

function shield(ctx) {
    paint(ctx, "M0 -51Q21 -38 45 -36C45 6 39 30 0 52C-39 30 -45 6 -45 -36Q-21 -38 0 -51Z", "#6effdb");
    paint(ctx, "M0 -39L34 -27Q34 17 0 39Q-34 17 -34 -27Z", gradient(ctx, "#369eff", "#434adf"), "#0962ac", 3);
    paint(ctx, "M0 -38L-33 -26Q-33 17 0 37Z", "#5de5ff", null);
    paint(ctx, "M-17 -2L-4 11L20 -15", null, "#104587", 14);
    paint(ctx, "M-17 -2L-4 11L20 -15", null, white, 9);
}

function lightning(ctx) {
    oval(ctx, 0, 0, 44, 44, gradient(ctx, "#9a6bfc", "#4c22b7"), ink);
    paint(ctx, "M0 -54H37L9 -10H36L-26 55L-11 10H-37Z", gradient(ctx, "#fffc87", "#ff9a0e"));
    paint(ctx, "M-20 -2L5 -44H20", null, white, 5);
}

function frozen(ctx, t) {
    paint(ctx, "M-34 -46H34L46 -33V34L33 46H-34L-46 34V-33Z", gradient(ctx, "#bcfcff", "#28afee"));
    paint(ctx, "M-41 32L-24 13H25L42 32L32 42H-32Z", "#1897e4", null);
    paint(ctx, "M-39 6V-29L-29 -39H9M25 38H31L38 31V19", null, white, 6);
    if (t.hp === 1) {
        paint(ctx, "M16 -45L-4 -12L12 -6L-11 7L-6 22L-23 45M-10 7L-29 0L-46 14M10 -5L30 3L45 -9", null, ink, 5);
    } else {
        for (let i = 0; i < 6; i++) {
            paint(ctx, "M0 0V-27M-9 -19L0 -11L9 -19", null, "#2465bc", 6);
            ctx.rotate(Math.PI / 3);
        }
        oval(ctx, 0, 0, 6, 6, white);
    }
}

function balloon(ctx) {
    paint(ctx, "M0 31Q15 42 -3 52", null, ink, 4);
    paint(ctx, "M0 20L-9 38L10 36Z", "#fd547d", ink, 4);
    paint(ctx, "M0 29C-21 29 -39 4 -39 -16C-39 -65 39 -65 39 -16C39 4 21 29 0 29Z", gradient(ctx, "#ff96d4", "#ee166b"));
    paint(ctx, "M-25 -13Q-26 -27 -12 -34", null, white, 8);
    oval(ctx, -21, 0, 3, 4, white);
}

function mystery(ctx) {
    paint(ctx, "M-45 -31L-33 -44H34L45 -31V32L34 45H-34L-45 32Z", gradient(ctx, "#f192ff", "#7530db"));
    for (const y of [-30, 30]) pair(ctx, () => oval(ctx, 30, y, 4, 4, "#ffe485"));
    paint(ctx, "M-16 -12C-16 -35 19 -31 17 -14C16 -2 0 -4 0 8", null, "#53257f", 16);
    paint(ctx, "M-16 -14C-16 -37 19 -33 17 -16C16 -4 0 -6 0 6", null, white, 11);
    oval(ctx, 0, 24, 7, 7, white, "#53257f", 3);
}

function crown(ctx) {
    paint(ctx, "M-50 -25L-21 -6L0 -42L21 -6L50 -25L37 38H-37Z", gradient(ctx, "#fff895", "#ff9419"));
    for (const x of [-48, 0, 48]) oval(ctx, x, x ? -27 : -43, 8, 8, "#ffd651", ink, 4);
    paint(ctx, "M-36 24H36", null, ink, 4);
    paint(ctx, "M0 -9L11 4L0 17L-11 4Z", "#fa3872", "#b12d5b", 3);
    pair(ctx, () => oval(ctx, 26, 8, 5, 5, "#23caff", ink, 2));
}

function eyes(ctx, x, y) {
    pair(ctx, () => {
        oval(ctx, x, y, 10, 13, ink);
        oval(ctx, x - 2, y - 5, 3.5, 4, white);
    });
}

function octopus(ctx, t) {
    const coral = gradient(ctx, "#ff9d83", "#e93676");
    pair(ctx, () => {
        paint(ctx, "M29 6C71 44 63 -21 84 -5C105 11 67 72 28 38C57 79 9 80 4 31Z", coral);
        oval(ctx, 74, 15, 5, 5, "#ffd7b9");
        oval(ctx, 62, 28, 4, 4, "#ffd7b9");
    });
    oval(ctx, 0, -8, 58, 56, coral, ink);
    eyes(ctx, 22, -10);
    oval(ctx, 0, 10, 13, 12, "#ffb899", ink, 4);
    oval(ctx, 0, 10, 5, 5, ink);
    paint(ctx, "M-36 -38Q-27 -49 -9 -51", null, "#ffe5d4", 7);
    if (t.guarded) {
        pair(ctx, () => {
            paint(ctx, "M-41 35Q0 13 42 -32", null, ink, 30);
            paint(ctx, "M-41 35Q0 13 42 -32", null, "#ff705b", 21);
            oval(ctx, 34, -24, 5, 5, white);
        });
    }
}

function dragon(ctx) {
    pair(ctx, () => {
        paint(ctx, "M35 -15Q61 -49 94 -36L80 -11L87 3Q66 -1 52 27Z", "#ff713d");
        paint(ctx, "M54 -18L77 -29M58 -8L73 -11", null, "#a63546", 4);
        paint(ctx, "M21 -35Q49 -45 52 -68Q67 -40 45 -21Z", "#ffd664");
    });
    oval(ctx, 0, -1, 56, 55, gradient(ctx, "#ffbb53", "#f2422e"), ink);
    eyes(ctx, 23, -10);
    paint(ctx, "M-11 -48L0 -69L11 -48M-41 -34L-15 -27M41 -34L15 -27", "#fff59c");
    oval(ctx, 0, 37, 33, 20, "#9b2942", ink);
    pair(ctx, () => paint(ctx, "M13 26L20 46L28 25Z", white, ink, 3));
    oval(ctx, 0, 17, 41, 18, "#ffcd63", ink, 4);
    pair(ctx, () => oval(ctx, 13, 15, 4, 5, ink));
}

function ghost(ctx, t) {
    if (t.guarded) ctx.globalAlpha *= .35;
    paint(ctx, "M-59 50V-6C-59 -82 59 -82 59 -6V50Q45 25 30 50T0 50T-30 50T-59 50Z", gradient(ctx, white, "#ab89ff"));
    eyes(ctx, 22, -9);
    oval(ctx, 0, 14, 9, 12, "#7039ac", ink, 4);
    pair(ctx, () => oval(ctx, 39, 10, 9, 4, "#ff91b8"));
    paint(ctx, "M-44 -23Q-38 -37 -21 -43", null, white, 8);
}

function ufo(ctx, t) {
    oval(ctx, 0, -10, 52, 54, gradient(ctx, "#66f3ff", "#2773ca"), ink);
    paint(ctx, "M0 -23V-47", null, ink);
    oval(ctx, 0, -45, 6, 6, "#ffc955", ink, 3);
    oval(ctx, 0, -2, 35, 32, "#a4ed44", ink, 4);
    eyes(ctx, 15, -6);
    paint(ctx, "M-38 -29Q-35 -39 -24 -45", null, white, 6);
    oval(ctx, 0, 35, 40, 22, t.beam ? "#83ffd9" : "#6047bd", ink);
    oval(ctx, 0, 23, 82, 25, gradient(ctx, "#b4def4", "#676bd6"), ink);
    for (const x of [-58, -31, 0, 31, 58]) oval(ctx, x, 29 - Math.abs(x) * .12, 8, 6, t.beam ? "#8affee" : "#ffe778", ink, 3);
}

function dino(ctx) {
    pair(ctx, () => {
        paint(ctx, "M14 -28L31 -62L47 -33L68 -37L56 -5L77 9L42 30Z", "#ffc943");
        oval(ctx, 38, 49, 25, 17, "#74c642", ink);
    });
    oval(ctx, 0, -7, 55, 53, gradient(ctx, "#beee4a", "#48b553"), ink);
    eyes(ctx, 22, -14);
    oval(ctx, 0, 26, 53, 27, "#fff9ab", ink);
    paint(ctx, "M-32 26Q0 45 32 26", null, ink, 4);
    pair(ctx, () => {
        oval(ctx, 11, 13, 4, 5, "#73973d");
        paint(ctx, "M12 34L19 43L25 30Z", white, ink, 3);
    });
}

const icons = { diamond, clock, shield, lightning, frozen, balloon, mystery, crown, octopus, ghost, dragon, ufo, dino };

export function drawSpecialTarget(ctx, t, game) {
    if (t.mode === "blackout" && t.kind !== "mine" && !game.reduceMotion) {
        const pulse = Math.cos((game.time - t.born) * 2.6 + t.phase);
        ctx.globalAlpha *= .3 + .7 * Math.max(0, pulse);
    }
    const boss = t.kind === "boss";
    const draw = icons[boss ? t.bossType : t.kind];
    if (!draw) return false;
    const size = t.radius / (boss ? 68 : 54);
    ctx.scale(size, size);
    ctx.lineCap = ctx.lineJoin = "round";
    draw(ctx, t);
    return true;
}

function bossEffects(ctx, game, t, age) {
    if (t.beam) {
        const floor = game.bounds.bottom;
        const beam = ctx.createLinearGradient(0, t.y, 0, floor);
        beam.addColorStop(0, "#85ffeabd");
        beam.addColorStop(1, "#79ffca20");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(t.x - t.radius * .4, t.y);
        ctx.lineTo(t.x + t.radius * .4, t.y);
        ctx.lineTo(t.x + t.radius * 2, floor);
        ctx.lineTo(t.x - t.radius * 2, floor);
        ctx.fill();
        oval(ctx, t.x, floor, t.radius * 2, t.radius * .25, "#79ffca48", "#abffe2", 3);
    } else if (t.fire) {
        const { x, y, vx, vy } = t.fire;
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(vy, vx));
        ctx.scale(game.scale, game.scale);
        paint(ctx, "M-58 0L-23 -4L-31 -18C43 -32 43 32 -31 18L-23 5Z", "#ff6b2c", ink, 4);
        oval(ctx, 3, 0, 13, 13, "#ffeb62");
        oval(ctx, 8, -4, 5, 4, white);
    } else if (t.stompAt && !game.reduceMotion) {
        const progress = (age + 2.6 - t.stompAt) / .6;
        if (progress > 1) return;
        ctx.globalAlpha = 1 - progress;
        oval(ctx, t.x, game.bounds.bottom, t.radius * (1 + 6 * progress), t.radius * .4, null, "#fff59c", 10);
    }
}

export function drawWaveEffects(ctx, game) {
    const { width, height, targets, time, reduceMotion } = game;
    const t = targets[0];
    if (!t || (t.mode === "classic" && reduceMotion)) return;
    const age = time - t.born;
    ctx.save();
    if (t.mode === "boss") {
        bossEffects(ctx, game, t, age);
    } else if (t.mode === "blackout") {
        ctx.fillStyle = "#060e38bb";
        ctx.fillRect(0, 0, width, height);
    } else if (t.mode === "conveyor") {
        const portrait = width <= 600;
        const y = (portrait ? .44 : .41) * height;
        const ry = (portrait ? .12 : .15) * height;
        oval(ctx, width / 2, y, width * .32, ry, null, "#132356a0", 18);
        ctx.setLineDash([6, 18]);
        if (!reduceMotion) ctx.lineDashOffset = age * (t.mirror ? 1 : -1) * 130;
        oval(ctx, width / 2, y, width * .32, ry, null, "#86e8ffbb", 11);
    } else {
        for (const item of targets) {
            if (item.hit || item.kind === "mine") continue;
            if (t.mode === "classic" && (item.kind === "balloon" || (item.number && item.number !== game.nextNumber))) continue;
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.scale(item.radius / 54, item.radius / 54);
            if (t.mode === "classic") {
                // Small speed lines follow the actual movement and fade at each turn.
                const speed = Math.hypot(item.dx, item.dy) / item.radius;
                ctx.globalAlpha *= Math.min(.7, speed * 20);
                ctx.rotate(Math.atan2(item.dy, item.dx));
                paint(ctx, "M-35 -21L-85 -16L-35 -13ZM-35 -5L-109 0L-35 5ZM-35 13L-76 17L-35 21Z", white, "#14244370", 2);
            } else if (t.mode === "meteor") {
                paint(ctx, "M-39 -21L-26 -102L-11 -77L1 -145L13 -90L34 -115L40 -15Z", "#ff905eb0", null);
                paint(ctx, "M-24 -25L-12 -74L-4 -50L15 -93L25 -20Z", "#ffec87", null);
            } else if (t.mode === "pinball") {
                oval(ctx, 0, 0, 65, 65, "#331465ad", ink, 6);
                oval(ctx, 0, 0, 60, 60, null, "#fc8bde", 7);
            } else if (t.mode === "clock") {
                ctx.setLineDash([4, 14]);
                if (!reduceMotion) ctx.lineDashOffset = -age * 55;
                oval(ctx, 0, 0, 60, 60, null, "#fffbd0bc", 8);
            } else if (t.mode === "gold") {
                if (!reduceMotion) ctx.rotate(age * .96 + item.phase);
                pair(ctx, () => paint(ctx, "M47 -32L50 -42L60 -45L50 -48L47 -58L44 -48L34 -45L44 -42Z", white, "#ffbe32", 2));
            }
            ctx.restore();
        }
    }
    ctx.restore();
}
