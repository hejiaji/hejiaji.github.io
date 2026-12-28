// Interactive props are drawn in the same coordinate system as their hit areas.
const ink = "#101936", mint = "#38fed3", gold = "#ffdf4a", white = "#fffbe5";
const tau = Math.PI * 2;

function place(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = ctx.lineCap = "round";
}

function paint(ctx, shape, fill, line, edge) {
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(shape);
    }
    if (line) {
        ctx.lineWidth = line;
        ctx.strokeStyle = edge;
        ctx.stroke(shape);
    }
}

function panel(ctx, path, fill, line = 3, edge = ink) {
    paint(ctx, new Path2D(path), fill, line, edge);
}

function circle(ctx, x, y, r, fill, line = 3, edge = ink) {
    const shape = new Path2D();
    shape.arc(x, y, r, 0, tau);
    paint(ctx, shape, fill, line, edge);
}

function arrow(ctx, color) {
    panel(ctx, "M-18 0L0 -19 18 0H8V13H-8V0Z", color);
    panel(ctx, "M-8 -4L0 -13 5 -8", null, 3, "#ffffffb0");
}

export function drawIce(ctx, actor, scale) {
    if (actor.collapsed) return;
    place(ctx, actor.x, actor.y, scale);
    if (actor.prop) ctx.scale(1.16, 1);
    panel(ctx, "M-79 -2H79L70 12 58 10 51 30 43 13 9 11 -3 24 -13 10 -45 11 -58 27 -63 11 -74 9Z", "#64eaff");
    panel(ctx, "M-73 1H73L67 5H-68Z", white, 0);
    panel(ctx, "M-32 8L-22 0H-8L-18 8ZM15 9L25 0H31L21 9Z", "#e7ffff", 0);
    if (actor.crack) {
        ctx.globalAlpha *= actor.crack;
        panel(ctx, "M-29 -5L-24 4 -32 7 -15 13M39 -5L30 4 41 8 33 17", null, 4);
    }
    ctx.restore();
}

export function drawLock(ctx, x, y, scale) {
    place(ctx, x, y, scale);
    circle(ctx, 0, 0, 27, "#392363", 3, white);
    panel(ctx, "M-10 0V-8A10 10 0 0 1 10 -8V0", null, 6, white);
    panel(ctx, "M-16 -4H16V15H-16Z", gold);
    circle(ctx, 0, 5, 4, ink, 0);
    ctx.restore();
}

function portal(ctx, color, time) {
    circle(ctx, 0, 0, 44, "#23124ad9", 7);
    circle(ctx, 0, 0, 43, null, 6, color);
    circle(ctx, 0, 0, 39, null, 2, white);
    ctx.rotate(time * 3);
    for (let i = 0; i < 3; i++) {
        panel(ctx, "M-31 -7Q-10 -52 30 -13Q0 -33 -31 -7", color, 0);
        panel(ctx, "M-6 -43L0 -53 6 -43 0 -36Z", white, 2);
        ctx.rotate(tau / 3);
    }
}

function wheel(ctx, ready, time) {
    const color = ready ? mint : "#ff4467";
    circle(ctx, 0, 0, 48, "#2d1e56cf", 5);
    circle(ctx, 0, 0, 42, null, 9, gold);
    circle(ctx, 0, 0, 30, null, 5, color);
    if (ready) panel(ctx, "M-13 0L-4 10 15 -11", null, 7, mint);
    ctx.rotate(time * 2);
    for (let i = 0; i < 6; i++) {
        panel(ctx, "M-10 -43L0 -55 10 -43 0 -33Z", color);
        if (!ready) panel(ctx, "M-6 -26L6 -26 2 1 -4 3Z", "#af93d1", 2);
        ctx.rotate(tau / 6);
    }
}

export function drawDevice(ctx, d, scale, time, pressed, width, launched = false) {
    const { kind, x, y, ready } = d;
    const bob = 4 * Math.sin(time * 6);
    if (kind === "portal" && launched) {
        place(ctx, d.outX, d.outY, scale * .79);
        portal(ctx, "#39eaff", -time);
        ctx.restore();
        return;
    }
    if (d.range) {
        // Show the whole track so the player can lead a moving launcher.
        place(ctx, d.center, y, scale);
        const end = d.range / scale;
        const track = new Path2D();
        track.moveTo(-end, 48);
        track.lineTo(end, 48);
        paint(ctx, track, null, 12, ink);
        paint(ctx, track, null, 6, "#79aace");
        for (const x of [-end, end]) circle(ctx, x, 48, 7, gold);
        ctx.restore();
    }
    place(ctx, x, y, scale);
    if (kind === "relay") {
        circle(ctx, 0, 0, 46 + bob, "#88fff630", 3, mint);
        circle(ctx, 0, 0, 37, "#153456", 5);
        circle(ctx, 0, 0, 32, "#186495", 3, mint);
        panel(ctx, "M-6 -26H17L4 -6H21L-12 28L-6 6H-21Z", gold, 4);
        panel(ctx, "M-4 -23H10L-2 -7H-11Z", white, 0);
    }
    if (kind === "portal") portal(ctx, "#d478ff", time);
    if (kind === "wheel") wheel(ctx, ready, time);
    if (kind === "flip") {
        circle(ctx, 0, 0, 39, "#583bb9", 4);
        circle(ctx, 0, 0, 33, null, 4, mint);
        ctx.translate(0, bob);
        arrow(ctx, white);
        panel(ctx, "M-8 20H8", null, 4, mint);
    }
    if (kind === "spring") {
        panel(ctx, "M-54 31H54L61 44H-61Z", "#42547f", 4);
        const stretch = launched && time ? Math.sin(Math.min(1, pressed * 4) * Math.PI) * .7 : 0;
        ctx.save();
        ctx.translate(0, -32 * stretch);
        ctx.scale(1, 1 + stretch);
        for (const x of [-35, 35]) {
            place(ctx, x, 0, 1);
            panel(ctx, "M-12 6V32H12V6Z", "#164172");
            panel(ctx, "M-12 17L12 11M-12 27L12 21", null, 5, "#b6eaff");
            ctx.restore();
        }
        ctx.restore();
        ctx.translate(0, -32 * stretch);
        panel(ctx, "M-60 -10H60V4L50 10H-50L-60 4Z", "#cf306b", 4);
        panel(ctx, "M-60 -9L-48 -16H48L60 -9 53 -3H-53Z", "#ff7485");
        if (!launched) {
            ctx.translate(0, -43 + bob);
            ctx.rotate(Math.PI);
            arrow(ctx, gold);
        }
    }
    if (kind === "fan") {
        panel(ctx, "M-19 26H19L32 44H-32Z", "#abc5ed");
        circle(ctx, 0, 0, 38, "#1d3365", 5);
        circle(ctx, 0, 0, 33, null, 3, "#b0e7ff");
        ctx.rotate(time * 7);
        for (let i = 0; i < 4; i++) {
            panel(ctx, "M0 1Q-20 -30 3 -29Q21 -26 0 1Z", mint, 2);
            ctx.rotate(Math.PI / 2);
        }
        circle(ctx, 0, 0, 8, gold);
        ctx.rotate(-time * 7);
        ctx.translate(0, bob);
        panel(ctx, "M-18 -44Q-28 -58 -18 -75M0 -47Q9 -62 0 -82M17 -43Q31 -53 26 -69", null, 4, "#e1ffff");
    }
    if (kind === "cannon") {
        if (x > width / 2) ctx.scale(-1, 1);
        panel(ctx, "M-35 22L7 -36 40 -13 -2 39Z", "#47618e", 5);
        panel(ctx, "M-25 18L9 -27 16 -19 -18 25Z", "#93cdf9", 0);
        panel(ctx, "M-6 -36L5 -50 54 -17 43 -4Z", gold, 4);
        panel(ctx, "M5 -50Q41 -56 54 -17Z", ink);
        circle(ctx, -16, 25, 24, "#a13548", 4);
        circle(ctx, -16, 25, 17, "#ff6548");
        circle(ctx, -16, 25, 8, gold);
    }
    if (kind === "vent") {
        if (ready) {
            ctx.save();
            ctx.translate(0, bob);
            panel(ctx, "M-25 23Q-16 -22 -40 -56Q-25 -71 -12 -38Q-22 -78 0 -85Q17 -87 11 -38Q32 -74 42 -61Q19 -29 25 23Z", "#25bdfa", 3, "#a2f7ff");
            panel(ctx, "M-10 23Q-7 -15 -20 -28Q-3 -18 2 -59Q6 -22 16 -31L11 19Z", "#abfaff", 0);
            circle(ctx, 24, -86, 5, white, 0);
            circle(ctx, -31, -77, 4, white, 0);
            ctx.restore();
        }
        panel(ctx, "M-58 41L-35 12H32L58 41Z", "#874157", 4);
        panel(ctx, "M-45 15L-38 4H38L45 15 34 24H-34Z", ready ? "#61eaff" : "#ff6539");
        panel(ctx, "M-25 14H25", null, 5, white);
    }
    if (kind === "switch") {
        panel(ctx, "M-48 11H48L57 28H-57Z", "#564478", 4);
        panel(ctx, "M-31 -15H31V14H-31Z", pressed ? "#228c89" : "#a42355");
        panel(ctx, "M-34 -17L-26 -27H26L34 -17 26 -9H-26Z", pressed ? mint : "#ff495f");
        panel(ctx, "M-20 -19H9", null, 4, white);
        if (!pressed) {
            ctx.translate(0, -55 + bob);
            ctx.rotate(Math.PI);
            arrow(ctx, gold);
        }
    }
    if (kind === "domino") {
        for (let i = 4; i >= 0; i--) {
            place(ctx, i * 34, 32, 1);
            ctx.rotate(Math.max(0, Math.min(1, pressed * 10 - i * .8)) * 1.38);
            panel(ctx, "M-12 0V-65H12V0Z", i ? "#adcaff" : gold, 4);
            panel(ctx, "M-12 -32H12", null, 2);
            circle(ctx, 0, -48, 4, ink, 0);
            circle(ctx, 0, -16, 4, ink, 0);
            ctx.restore();
        }
        if (!pressed) {
            ctx.translate(0, -57 + bob);
            ctx.rotate(Math.PI);
            arrow(ctx, gold);
        }
    }
    ctx.restore();
}

export function drawHazard(ctx, h, width, ground, scale, time) {
    const { kind, x, y } = h;
    place(ctx, x, y, scale);
    if (kind === "lava") {
        const top = new Path2D();
        top.moveTo(0, 0);
        const w = width / scale, bottom = (ground - y) / scale + 38;
        for (let i = 0; i <= w; i += 30) {
            top.quadraticCurveTo(i + 15, Math.sin(i / 35 + time * 6) * 12, i + 30, 0);
        }
        top.lineTo(w, bottom);
        top.lineTo(0, bottom);
        const fire = ctx.createLinearGradient(0, 0, 0, bottom);
        fire.addColorStop(0, "#ffb10b");
        fire.addColorStop(.25, "#f64521");
        fire.addColorStop(1, "#b90c3e");
        paint(ctx, top, fire, 5, "#ffef68");
        for (let i = 28; i < w; i += 64) {
            const progress = (time * .75 + i * .21) % 1;
            circle(ctx, i, 10 - progress * 43, 2 + progress * 4, "#ffa122", 2, "#fff279");
            circle(ctx, i - 10, 14 + 5 * Math.sin(i + time * 2), 4, "#ffe763", 0);
        }
    }
    if (kind === "rock" || kind === "snow") {
        if (kind === "rock") {
            panel(ctx, "M-21 8L-23 -69 -8 -40 1 -90 18 -41 24 -61 21 4Z", "#ff713b", 3, "#ffad39");
            panel(ctx, "M-28 -10L-11 -30 16 -24 30 -3 20 24 -6 31 -24 14Z", "#80465b", 4);
            panel(ctx, "M-23 -10L-10 -24 11 -19 5 -8 -10 1Z", "#c87c73", 0);
            panel(ctx, "M7 -2L25 -4 18 17 -7 26Z", "#4a304e", 0);
        } else {
            panel(ctx, "M-60 -16H-33M-71 -2H-43M-48 12H-33", null, 5, "#d1ffff");
            circle(ctx, 0, 0, 29, "#7fd2ff", 4);
            circle(ctx, -4, -4, 23, "#f9ffff", 0);
            ctx.rotate(time * 4);
            circle(ctx, 10, -8, 5, "#abe0ff", 0);
            circle(ctx, -14, 5, 4, "#ace9ff", 0);
            circle(ctx, -6, -14, 3, "#cfeaff", 0);
        }
    }
    if (kind === "vortex") {
        circle(ctx, 0, 0, 56, "#b677ff35", 0);
        circle(ctx, 0, 0, 28, "#07021c", 4, "#fc84ff");
        ctx.rotate(-time * 3);
        for (let i = 0; i < 3; i++) {
            panel(ctx, "M-21 -18Q10 -60 57 -5Q15 -43 -21 -18Z", "#fbe3ff", 2, "#ab68ff");
            circle(ctx, -12, -48, 3, "#e3bbff", 0);
            ctx.rotate(tau / 3);
        }
    }
    if (kind === "hammer") {
        const pivotY = -212 / scale;
        ctx.rotate(-h.angle);
        ctx.fillStyle = "#a26851";
        ctx.strokeStyle = ink;
        ctx.lineWidth = 4;
        ctx.fillRect(-8, pivotY, 16, -pivotY);
        ctx.strokeRect(-8, pivotY, 16, -pivotY);
        circle(ctx, 0, pivotY, 13, gold, 4);
        circle(ctx, 0, pivotY, 5, ink, 0);
        panel(ctx, "M-40 -22H40V22H-40Z", "#47558d", 4);
        panel(ctx, "M-43 -27H-26V27H-43Z M26 -27H43V27H26Z", "#ff6843", 4);
        panel(ctx, "M-39 -22H-30V-15H-39Z M30 -22H39V-15H30Z M-24 -18H24V-11H-24Z", white, 0);
        panel(ctx, "M-9 -6L9 12M-9 12L9 -6", null, 5, gold);
    }
    ctx.restore();
}
