const ink = "#101731";
const tau = Math.PI * 2;

// Sample the two edges of the braid along the centerline. The rope narrows
// into the distance, so the strands get closer together towards the tip.
function braid(ctx, point, start, end, count) {
    const left = [], right = [];
    const seams = new Path2D(), glints = new Path2D();
    let length = 0, prev = point(0);
    for (let i = 0; i <= count; i++) {
        const t = i / count, radius = start + (end - start) * t;
        const [x, y] = point(t);
        const [nx, ny] = point(Math.min(1, t + 1 / count));
        const angle = Math.atan2(ny - prev[1], nx - prev[0]);
        const c = Math.cos(angle) * radius, s = Math.sin(angle) * radius;
        left.push([x - s, y + c]);
        right.push([x + s, y - c]);
        length += Math.hypot(x - prev[0], y - prev[1]);
        if (length >= radius * 1.48) {
            seams.moveTo(x - s - 0.6 * c, y + c - 0.6 * s);
            seams.quadraticCurveTo(x - 0.7 * c, y - 0.7 * s, x + s + 0.6 * c, y - c + 0.6 * s);
            glints.moveTo(x - 0.5 * s, y + 0.5 * c);
            glints.lineTo(x + 0.35 * s + 0.4 * c, y - 0.35 * c + 0.4 * s);
            length = 0;
        }
        prev = [x, y];
    }
    const band = new Path2D();
    for (const p of left) band.lineTo(...p);
    for (const p of right.reverse()) band.lineTo(...p);
    band.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = ink;
    ctx.stroke(band);
    ctx.fillStyle = "#d9722b";
    ctx.fill(band);
    ctx.save();
    ctx.clip(band);
    const ridge = new Path2D();
    for (const p of left) ridge.lineTo(...p);
    ctx.lineWidth = start * 1.35;
    ctx.strokeStyle = "#ffa848";
    ctx.stroke(ridge);
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = "#78301f";
    ctx.stroke(seams);
    ctx.strokeStyle = "#ffe891";
    ctx.stroke(glints);
    ctx.restore();
}

function grip(ctx) {
    function paint(d, color, stroke = 0) {
        const path = new Path2D(d);
        ctx.fillStyle = color;
        ctx.fill(path);
        if (stroke) {
            ctx.strokeStyle = ink;
            ctx.lineWidth = stroke;
            ctx.stroke(path);
        }
    }
    // Wrapped leather, flared in perspective.
    paint("M-16 0H16L31 150H-31Z", "#482537", 5);
    for (let y = 20; y < 136; y += 19) {
        const w = 16 + y / 10;
        ctx.save();
        ctx.translate(0, y);
        ctx.scale(w / 20, 1);
        paint("M-20 0Q-6 6 20 15L22 31Q-6 26 -22 16Z", "#ae4629", 2.6);
        paint("M-17 3L6 13 5 25 -18 15Z", "#e37432");
        paint("M-15 6L-8 9 -9 16 -16 12Z", "#ffb558");
        ctx.restore();
    }
    // Brass ferrule, blue enamel and a lightning badge.
    paint("M-16 -11Q0 -18 16 -11L22 9 20 33Q0 41 -20 33L-22 9Z", "#d47216", 5);
    paint("M-16 -10Q-4 -15 11 -11L16 2 -20 3Z", "#ffcd37");
    paint("M-13 -8L-6 -11 -7 3 -16 3Z M-17 26L-9 27 -8 34 -17 31Z", "#fff6a9");
    paint("M-22 3Q0 -3 22 3L23 25Q0 31 -23 25Z", "#164364", 3);
    paint("M-19 6Q0 2 18 6L19 12Q0 9 -19 12Z", "#23e7e0");
    paint("M-16 7L-10 6 -10 10 -16 11Z", "#efffff");
    paint("M-4 -3H10L3 11H11L-8 32 -4 18H-12Z", "#ffdc36", 3);
    paint("M-3 0H5L-2 8Z", "#fffbe1");
}

export function drawLasso(ctx, width, height, target, extension, time, scale, floorGoal) {
    const k = target ? Math.max(0, Math.min(1, extension)) : 0;
    const size = Math.min(scale, 1.1);
    const x = width / 2 + Math.min(width * 0.23, 320) + 4 * Math.sin(time * 2.4);
    // Keep the coil below the landing pad as it crosses the right side.
    const y = height - size * (62 + (floorGoal ? 0 : 17 * (1 - k)) + 4 * Math.cos(time * 2.8));
    const dx = target ? (target.x - x) / size : 0;
    const dy = target ? (target.y - y) / size : 0;
    const aim = Math.atan2(dx, Math.max(55, -dy)) * 0.62;
    const tilt = (-0.29 + Math.sin(time * 2.2) * 0.03) * (1 - k) + aim * k;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (k > 0) {
        const reach = Math.hypot(dx, dy);
        const bow = Math.min(110, reach * 0.38) * Math.sin(k * Math.PI);
        const lead = Math.min(110, reach * 0.24) * k;
        const curve = t => [
            dx * k * t + bow * Math.sin(t * tau) * (1 - t),
            dy * k * t - lead * 2.5 * t * (1 - t) - bow * Math.sin(Math.PI * t),
        ];
        braid(ctx, curve, 9, 3, Math.min(200, Math.ceil(reach * k / 4) + 24));
        if (k > 0.85) {
            const r = Math.min(20, (target.radius || 10) / size + 3);
            ctx.save();
            ctx.translate(dx * k, dy * k);
            ctx.rotate(aim);
            ctx.globalAlpha *= (k - 0.85) / 0.15;
            braid(ctx, t => [r * Math.sin(t * tau), r * 0.6 * Math.cos(t * tau)], 3.6, 2.8, 36);
            ctx.restore();
        }
    }
    ctx.rotate(tilt);
    if (k < 0.76) {
        ctx.save();
        const coil = (1 - k / 0.76) * (floorGoal ? 0.5 : 1);
        ctx.scale(coil, coil);
        for (const offset of [18, 0]) {
            braid(ctx, t => [
                Math.sin(t * Math.PI) * (offset + 29 - 52 * Math.cos(t * Math.PI)),
                -137 * Math.sin(t * Math.PI) + 23 * t,
            ], 9, 7, 80);
        }
        ctx.restore();
    }
    grip(ctx);
    ctx.restore();
}
