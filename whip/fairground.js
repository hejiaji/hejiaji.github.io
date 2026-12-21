const ink = "#111935";
const cream = "#fff8d6";
const brass = "#ffb526";
const mint = "#5dffcf";

function paint(ctx, d, fill, weight = 0, edge = ink) {
    const path = new Path2D(d);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
    }
    if (weight) {
        ctx.strokeStyle = edge;
        ctx.lineWidth = weight;
        ctx.stroke(path);
    }
}

function shine(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r, r);
    paint(ctx, "M0 -1Q.07 -.08 .8 0Q.07 .08 0 1Q-.07 .08 -.8 0Q-.07 -.08 0 -1Z", "#fff");
    ctx.restore();
}

function kernel(ctx, x, y, size, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(size, size);
    paint(ctx, "M-11 1C-16 -6 -11 -11 -5 -10C-1 -16 8 -13 8 -7C19 -6 15 6 8 6C6 16 -7 15 -7 8Q-16 8 -11 1Z", "#ffdb67", 2.5);
    paint(ctx, "M-10 -1Q-14 -9 -5 -8Q-2 -13 3 -10L6 -5Q11 -6 12 0L8 2Q2 -4 -3 3Z", cream);
    paint(ctx, "M-5 6L-3 1 1 -1 5 2 1 3 0 8Z", "#d47625");
    ctx.restore();
}

function popcorn(ctx, time) {
    // Short rows of kernels leave the sweater and face clear.
    for (let i = 0; i < 6; i++) {
        const y = i === 0 || i === 5 ? -103 : -115;
        kernel(ctx, (i - 2.5) * 24, y + 2 * Math.sin(time * 3 + i), 1.06, i * 2.5);
    }
    for (let i = -3; i <= 3; i++) kernel(ctx, i * 23, -98, 1.22, i * 1.8);
    paint(ctx, "M-82 -91H82L64 -9Q0 8 -64 -9Z", cream, 4);
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * 32, -91);
        ctx.transform(1, 0, -i * 0.087, 1, 0, 0);
        paint(ctx, "M-9 0H9L7 88H-7Z", "#f13342");
        ctx.restore();
    }
    paint(ctx, "M-81 -87H81L76 -67Q0 -53 -76 -67Z M-78 -78L-62 -9 -48 -6 -57 -77Z M78 -78L62 -9 41 -5 49 -76Z", "#99113c44");
    paint(ctx, "M-87 -102Q0 -87 87 -102L85 -86Q0 -68 -85 -86Z M-66 -14Q0 -2 66 -14L64 -5Q0 7 -64 -5Z", "#ea2240", 4);
    paint(ctx, "M-82 -98Q0 -84 81 -98L80 -94Q0 -80 -82 -94Z", "#ff9683");
    paint(ctx, "M0 -83L12 -72 28 -75 30 -59 44 -50 33 -39 34 -23 17 -23 7 -11 -6 -22 -24 -19 -26 -35 -42 -44 -30 -57 -30 -72 -14 -70Z", "#19467c", 3);
    paint(ctx, "M0 -74L8 -56 28 -54 13 -40 17 -21 0 -31 -17 -21 -13 -40 -28 -54 -8 -56Z", brass, 3);
    paint(ctx, "M0 -69L7 -53 22 -52 0 -46 -13 -26 -10 -41 -22 -52 -6 -53Z", "#fff074");
    shine(ctx, 21, -65, 8 + Math.sin(time * 5) * 2);
}

function saucer(ctx, time, ready = true) {
    const signal = ready ? "#47ff83" : "#ff4052";
    // Keep the glass transparent through the middle of the dome.
    paint(ctx, "M-84 -37V-185C-84 -296 84 -296 84 -185V-37Z", signal + "33", 5);
    paint(ctx, "M-81 -48V-190Q-78 -227 -50 -245Q-69 -217 -69 -167V-41Z M81 -45V-185Q79 -238 32 -256Q66 -219 66 -167V-45Z", "#56ffce78");
    paint(ctx, "M-80 -61V-187C-80 -291 80 -291 80 -187V-61", null, 5, signal);
    paint(ctx, "M-70 -189Q-66 -237 -21 -254 M-69 -174V-152 M69 -139V-86", null, 5, "#edfffa");
    const scan = (1 - Math.cos(time * 2.4)) * 71;
    ctx.save();
    ctx.translate(0, -217 + scan);
    paint(ctx, "M-90 0Q0 24 90 0L84 8Q0 31 -84 8Z", signal + "80");
    paint(ctx, "M-77 -6Q-111 0 -78 8Q0 25 78 8Q111 0 77 -6", null, 4, signal);
    ctx.restore();
    paint(ctx, "M-93 -31L-62 -53Q0 -43 62 -53L93 -31 80 -12 44 -1H-44L-80 -12Z", "#472088", 4);
    paint(ctx, "M-92 -31L-72 -48Q0 -32 72 -48L92 -31Q0 -7 -92 -31Z", "#8974f5", 3);
    paint(ctx, "M-76 -40Q-31 -29 29 -35Q0 -25 -84 -34Z", "#d2cfff");
    paint(ctx, "M-85 -26Q0 -4 85 -26L81 -19Q0 3 -81 -19Z", signal);
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * 30, -29 - i * i * 1.65);
        paint(ctx, "M-8 0L-4 -5H6L9 0 4 4H-5Z", signal, 2.4);
        ctx.restore();
    }
    paint(ctx, "M-21 -30A21 21 0 1 0 21 -30A21 21 0 1 0 -21 -30Z", signal, 4);
    paint(ctx, ready ? "M-10 -30L-3 -22L11 -38" : "M-8 -38L8 -22M-8 -22L8 -38", null, 5);
    shine(ctx, -61, -224, 9 + 4 * Math.sin(time * 4));
    shine(ctx, 70, -111, 7 - 2 * Math.sin(time * 4));
}

function safe(ctx, time) {
    paint(ctx, "M-84 -84V-108Q-81 -137 -54 -137H54Q81 -137 84 -108V-84L78 -12 66 -2H-66L-78 -12Z", "#902246", 4.5);
    paint(ctx, "M-79 -88V-110Q-74 -132 -54 -133H54Q75 -130 79 -110V-88Z", "#ec4250");
    paint(ctx, "M-75 -118L-61 -130H62L72 -118Z M-76 -113H23L3 -107H-76Z", "#ff8865");
    paint(ctx, "M-74 -66H74L71 -42H-71Z M-70 -39H70L68 -16H-68Z", "#c93a49");
    paint(ctx, "M-85 -89H85L83 -75H-83Z M-77 -19H77L72 -4H-72Z", brass, 3.5);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        paint(ctx, "M47 -137H63Q80 -131 80 -103L78 -81 74 -13 67 -3H49L57 -81V-105Q58 -132 47 -137Z", brass, 3.5);
        paint(ctx, "M55 -134H61Q77 -126 77 -104H61Q61 -127 55 -134Z M62 -68H71L68 -27H58Z", "#fff070");
        for (const y of [-94, -56, -16]) {
            ctx.save();
            ctx.translate(64 - (y + 94) * 0.065, y);
            paint(ctx, "M-4 0L0 -4 4 0 0 4Z", "#bc6017", 2);
            ctx.restore();
        }
        ctx.restore();
    }
    paint(ctx, "M-19 -88V-103C-19 -130 19 -130 19 -103V-88H9V-104C9 -115 -9 -115 -9 -104V-88Z", "#fcf595", 4);
    paint(ctx, "M-28 -91L-21 -98H21L28 -91V-64L18 -51H-18L-28 -64Z", "#f98a13", 4.5);
    paint(ctx, "M-25 -89L-20 -95H20L25 -89V-68L16 -57H-16L-25 -68Z", "#ffe549");
    paint(ctx, "M-19 -87H19V-67L13 -61H-13L-19 -67Z", "#163b62", 3);
    ctx.shadowColor = mint;
    ctx.shadowBlur = 6 + 3 * Math.sin(time * 5);
    paint(ctx, "M-4 -73A8 8 0 1 1 4 -73L7 -65H-7Z", mint);
    ctx.shadowBlur = 0;
    shine(ctx, 24, -94, 9 + Math.sin(time * 5) * 3);
}

function brick(ctx, tint) {
    paint(ctx, "M-29 -12L-24 -17H24L29 -12V12L24 17H-24L-29 12Z", tint, 3);
    paint(ctx, "M-27 -11L-23 -15H23L27 -11 21 -8H-20L-24 5Z", "#ffb05a");
    paint(ctx, "M-21 -13H-6L-9 -10H-23Z M-2 -13H4L2 -10H-5Z", "#ffe59c");
    paint(ctx, "M27 -9V11L22 15H-23L-27 11 -19 7H19L23 3Z", "#b32a38");
    paint(ctx, "M8 2L14 -4 19 -2 16 2Z M-18 3L-15 0 -12 3Z", "#b32a3877");
}

function wall(ctx, time, opened) {
    const t = Math.max(0, opened);
    ctx.globalAlpha *= Math.min(1, (1 - t) * 3);
    if (!t) paint(ctx, "M-89 -139L-84 -143H84L89 -139V-5L84 -1H-84L-89 -5Z", ink, 2);
    // Alternate the mortar joints using half bricks at each end of odd rows.
    for (let row = 0; row < 4; row++) {
        const stagger = row % 2;
        for (let col = 0; col < 3 + stagger; col++) {
            const half = stagger && (col === 0 || col === 3);
            const x = half ? (col ? 75 : -75) : (col - 1 - stagger * 0.5) * 60;
            const id = row * 4 + col;
            const side = Math.sign(x) || (row ? 1 : -1);
            const vx = x * 2.4 + side * (95 + id * 37 % 145);
            const vy = -205 - id * 79 % 180 - row * 23;
            ctx.save();
            ctx.translate(x + vx * t, -18 - row * 36 + vy * t + 745 * t * t);
            ctx.rotate(side * t * (4 + id % 5));
            ctx.scale((half ? 0.5 : 1) * Math.cos((3 + id % 4) * t), 1);
            brick(ctx, ["#f45129", "#ff722f", "#e73c31"][id % 3]);
            ctx.restore();
        }
    }
    if (t) return;
    ctx.save();
    ctx.translate(0, -72);
    ctx.scale(1 + 0.075 * Math.sin(time * 5), 1);
    paint(ctx, "M-70 0L-39 -25V-10H39V-25L70 0 39 25V10H-39V25Z", "#50efff", 6);
    paint(ctx, "M-62 -1L-43 -16V-6H43V-16L62 -1H-62Z", "#f4ffff");
    ctx.restore();
}

const designs = { popcorn, saucer, safe, wall };

export function drawBooth(ctx, kind, x, y, scale, opened, time, ready) {
    const draw = designs[kind];
    if (!draw || opened >= 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineCap = ctx.lineJoin = "round";
    if (kind === "wall") wall(ctx, time, opened);
    else if (opened <= 0) draw(ctx, time, ready);
    else {
        const t = opened;
        ctx.globalAlpha *= Math.min(1, (1 - t) * 2.6);
        // Split the housing at the middle. Each half tumbles out around its own center.
        const middle = kind === "saucer" ? -123 : -65;
        for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(side * (46 + 260 * t), middle - 225 * t + 685 * t * t);
            ctx.rotate(side * t * 5);
            ctx.translate(-side * 46, -middle);
            ctx.beginPath();
            ctx.rect(0, -282, side * 102, 290);
            ctx.clip();
            draw(ctx, time);
            ctx.restore();
        }
        for (let i = 0; i < 12; i++) {
            const side = i % 2 ? -1 : 1;
            const u = side * (i * 4 + (118 + (i * 67) % 235) * t);
            const v = middle - 36 - (210 + i * 71 % 290) * t + 705 * t * t;
            if (kind === "popcorn") kernel(ctx, u, v, 0.83, i + t * 7);
            else {
                ctx.save();
                ctx.translate(u, v);
                ctx.rotate(i + t * 5);
                ctx.scale(Math.cos(t * (4 + i % 5)), 1);
                if (kind === "safe") {
                    paint(ctx, "M0 -11Q13 -10 10 3Q9 13 -3 10Q-14 7 -10 -5Q-8 -11 0 -11Z", brass, 2.5);
                    paint(ctx, "M0 -7L4 0 0 7 -4 0Z", cream);
                } else paint(ctx, "M-8 -15L9 -6 2 14 -6 6Z", "#a1ffefc9", 2.5, "#126782");
                ctx.restore();
            }
        }
    }
    ctx.restore();
}
