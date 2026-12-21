const ink = "#131e3b";

function paint(ctx, d, fill, width = 0, stroke = ink) {
    const path = new Path2D(d);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
    }
    if (width) {
        ctx.lineWidth = width;
        ctx.strokeStyle = stroke;
        ctx.stroke(path);
    }
}

function glint(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    paint(ctx, "M0 -1 Q.1 -.1 .75 0 Q.1 .1 0 1 Q-.1 .1 -.75 0 Q-.1 -.1 0 -1Z", "#ffffea");
    ctx.restore();
}

function parcel(ctx, time) {
    // The same vanishing point guides the bevels on the lid and wrapping.
    paint(ctx, "M-84 -102H84L80 -9 61 0H-61L-80 -9Z", "#ae1642", 4);
    paint(ctx, "M-63 -99H63L60 -3H-60Z", "#ec2442");
    paint(ctx, "M-80 -92L-65 -85 -62 -4 -78 -11Z", "#ff573d");
    paint(ctx, "M-57 -81H52L-57 -28Z", "#ff4747");
    paint(ctx, "M-81 -103H81L80 -86 63 -79H-63L-81 -85Z", "#78133770");
    paint(ctx, "M-16 -102H16L14 -2H-14Z", "#ffac16", 3);
    paint(ctx, "M-11 -82H6L5 -5H-10Z", "#ffdf42");
    paint(ctx, "M-9 -72L5 -78V-61L-10 -55Z M-10 -48L5 -54V-48L-10 -42Z", "#fff59c");
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        paint(ctx, "M31 -47L35 -37 46 -36 38 -29 40 -19 31 -24 22 -19 24 -30 17 -36 27 -37Z", "#ffe179");
        glint(ctx, 49, -58, 6);
        glint(ctx, 52, -18, 3);
        ctx.restore();
    }
    paint(ctx, "M-89 -116L-67 -126H67L89 -116V-98L64 -89H-64L-89 -98Z", "#ff7551", 4);
    paint(ctx, "M-87 -114L-64 -106H64L87 -114V-99L63 -91H-63L-87 -99Z", "#ec2643");
    paint(ctx, "M65 -106L87 -114V-99L65 -92Z", "#ad1945");
    paint(ctx, "M-83 -116L-62 -110H62L83 -116 62 -113H-62Z", "#ffc39b");
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        paint(ctx, "M1 -109Q25 -97 34 -72L23 -76 18 -66Q17 -86 1 -94Z", "#ffb123", 3);
        paint(ctx, "M0 -108Q16 -133 38 -127Q52 -121 45 -100Q38 -86 0 -98Z", "#ffdf42", 3.5);
        paint(ctx, "M8 -102Q35 -120 39 -106Q39 -93 8 -102Z", "#db6515", 2.5, "#83341d");
        paint(ctx, "M13 -114Q30 -130 39 -119Q30 -122 13 -114Z", "#fff9bd");
        ctx.restore();
    }
    paint(ctx, "M-10 -114Q0 -119 10 -114L12 -98Q1 -91 -12 -98Z", "#ffb91d", 3);
    paint(ctx, "M-7 -111L5 -112 -6 -101Z", "#fff599");
    glint(ctx, -40, -120, 8 + 3 * Math.sin(time * 4));
}

function ice(ctx, time) {
    paint(ctx, "M-93 -214L-50 -259 34 -267 86 -232 94 -57 73 -7 16 1 -74 -5 -94 -43Z", "#52dfff38", 4.5, "#103664");
    paint(ctx, "M-91 -212L-67 -204 -68 -49 -91 -45Z M-72 -7L-68 -49 16 -21 71 -40 72 -9 16 -1Z", "#11a8fa99");
    paint(ctx, "M-90 -214L-49 -257 33 -264 56 -227 -12 -240 -67 -204Z", "#a2ffffba");
    paint(ctx, "M33 -264L84 -231 91 -58 70 -40 56 -227Z", "#2278dd94");
    paint(ctx, "M-90 -45L-68 -49 -72 -7Z M71 -40L91 -58 72 -10Z M-90 -214L-67 -204 -87 -130Z", "#a1ffffce");
    paint(ctx, "M-67 -148L55 -208 58 -180 -67 -118Z M-67 -108L59 -168 60 -158 -67 -97Z", "#eeffff38");
    paint(ctx, "M-88 -213L-48 -254 31 -261 M-66 -194L-67 -125 M67 -44L71 -14 29 -6", null, 4, "#dcffff");
    paint(ctx, "M-66 -204L-12 -240 56 -227 70 -40 16 -21 -68 -49Z M56 -227L84 -231", null, 2, "#c3ffffce");
    const cracks = "M-92 -134L-52 -116 -61 -94 -26 -84 -17 -62 M-52 -116L-36 -126 -28 -117 M89 -189L59 -169 63 -142 28 -127 M63 -142L75 -128";
    paint(ctx, cracks, null, 4, "#145285");
    paint(ctx, cracks, null, 1.7, "#e2ffff");
    glint(ctx, -48, -254, 11 + 4 * Math.sin(time * 4));
    glint(ctx, 65, -62, 9 - 4 * Math.sin(time * 4));
}

// Fracture along radial seams. Each fragment keeps its part of the illustration.
const rim = [[-108, -282], [-23, -282], [110, -282], [110, -171], [110, -65],
    [110, 8], [23, 8], [-106, 8], [-106, -90], [-108, -197]];
const shards = rim.map(([x, y], i) => {
    const [u, v] = rim[(i + 1) % rim.length];
    return { mask: "M-10 -133L" + x + " " + y + " " + u + " " + v + "Z", cx: (x + u - 10) / 3, cy: (y + v - 133) / 3 };
});
const panels = [
    { mask: "M-100 -141H100V-97L51 -88H38L0 -58 -38 -88H-51L-100 -97Z", cx: 0, cy: -107 },
    { mask: "M-100 -97L-51 -88H-38L0 -58V5H-100Z", cx: -42, cy: -42 },
    { mask: "M100 -97L51 -88H38L0 -58V5H100Z", cx: 42, cy: -42 },
];

export function drawProp(ctx, kind, x, y, scale, opened, time) {
    if (opened >= 1 || (kind !== "parcel" && kind !== "ice")) return;
    const gift = kind === "parcel";
    const draw = gift ? parcel : ice;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = ctx.lineCap = "round";
    if (opened <= 0) draw(ctx, time);
    else {
        const t = opened;
        ctx.globalAlpha *= Math.min(1, (1 - t) * 2);
        const parts = gift ? panels : shards;
        parts.forEach(({ mask, cx, cy }, i) => {
            const vx = cx * 4 + (cx > 0 ? 130 : -130);
            const vy = (cy + (gift ? 85 : 133)) * 2 - 290 - i % 3 * 78;
            const perspective = 1 + (i % 2 ? -0.5 : 0.28) * t;
            ctx.save();
            ctx.translate(cx + vx * t, cy + vy * t + 730 * t * t);
            ctx.rotate((cx > 0 ? 1 : -1) * (4 + i % 4) * t);
            ctx.scale(perspective * Math.cos(t * (i % 3 + 4)), perspective);
            ctx.translate(-cx, -cy);
            const path = new Path2D(mask);
            ctx.clip(path);
            draw(ctx, time);
            ctx.restore();
        });
    }
    ctx.restore();
}
