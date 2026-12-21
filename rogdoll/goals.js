const ink = "#0b1834";

function panel(ctx, d, fill, outline = 0) {
    const path = new Path2D(d);
    ctx.fillStyle = fill;
    ctx.fill(path);
    if (outline) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = outline;
        ctx.stroke(path);
    }
}

// The tips point towards the origin. Mirror the gate for the right exit
// and rotate the arrows for a landing on the roof.
function arrows(ctx, time, color) {
    ctx.save();
    ctx.translate(6 + 2.5 * Math.sin(time * 5), 0);
    for (const fill of ["#fffffb", color]) {
        panel(ctx, "M0 0L13 -17H23L11 0 23 17H13Z", fill, 3.5);
        ctx.translate(18, 0);
    }
    ctx.restore();
}

function gate(ctx, half, time) {
    const glow = ctx.createLinearGradient(0, 0, 62, 0);
    glow.addColorStop(0, "#1affcbdf");
    glow.addColorStop(0.5, "#26ffe44d");
    glow.addColorStop(1, "#16fffd00");
    ctx.fillStyle = glow;
    ctx.fillRect(0, -half, 62, half * 2);

    // Two opposing emitters hold the mouth of the portal open.
    const arc = new Path2D();
    arc.moveTo(23, -half);
    arc.bezierCurveTo(-1, -half * 0.46, -1, half * 0.46, 23, half);
    for (const [width, color] of [[12, "#00cfae"], [7, "#2bffd9"], [3, "#ecffff"]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke(arc);
    }
    for (const sign of [-1, 1]) {
        ctx.save();
        ctx.scale(1, sign);
        ctx.translate(0, half);
        panel(ctx, "M-2 0H33L44 9 36 20H19L12 25H-2Z", "#435881", 4);
        panel(ctx, "M0 3H32L39 9H10Z", "#a4d5ef");
        panel(ctx, "M7 11H39L35 17H17Z", "#243356");
        panel(ctx, "M9 -3H34L39 4H6Z", "#1affbd", 3);
        panel(ctx, "M13 -2H30L32 1H12Z", "#f3ffff");
        panel(ctx, "M20 12H34L31 15H23Z", "#38ffe2");
        ctx.restore();
    }
    arrows(ctx, time, "#20ffbf");
}

function landing(ctx, span, time) {
    ctx.save();
    ctx.scale(span / 160, 1);
    const beam = ctx.createLinearGradient(0, -80, 0, 0);
    beam.addColorStop(0, "#ffdb3000");
    beam.addColorStop(0.78, "#ffb70b5c");
    beam.addColorStop(1, "#fff779bd");
    panel(ctx, "M-79 0L-65 -80H65L79 0Z", beam);
    panel(ctx, "M-78 0L-74 -68 -72 0Z M78 0L74 -68 72 0Z", beam);

    // The lower feet and exposed coils sit behind the sprung deck.
    panel(ctx, "M-72 25L-62 16H62L72 25 67 30H-67Z", "#425783", 4);
    panel(ctx, "M-61 20H61L66 24H-66Z", "#a1c5d9");
    for (const sign of [-1, 1]) {
        ctx.save();
        ctx.scale(sign, 1);
        panel(ctx, "M31 6H53V20H31Z", "#233455", 3);
        panel(ctx, "M28 11L56 6V11L28 16Z M28 18L56 13V18L28 23Z", "#ffd632", 2);
        panel(ctx, "M46 30L52 25H61L55 30Z", "#ffc634");
        ctx.restore();
    }
    panel(ctx, "M-78 -1H78V7L65 13H-65L-78 7Z", "#e67712", 4);
    panel(ctx, "M-78 -1L-63 -9H63L78 -1 65 6H-65Z", "#ffdb33", 3);
    panel(ctx, "M-59 -6H59L67 -1 59 2H-59L-67 -1Z", "#fffbb7");
    panel(ctx, "M-33 5H33L25 13H-25Z", "#263958", 2);
    panel(ctx, "M-24 7H24L20 10H-20Z", "#ffea47");
    ctx.restore();

    ctx.translate(0, -13);
    ctx.rotate(-Math.PI / 2);
    arrows(ctx, time, "#ffcf20");
}

export function drawGoal(ctx, goal, time, scale) {
    ctx.save();
    ctx.translate(goal.x, goal.y);
    ctx.scale(goal.side === "right" ? -scale : scale, scale);
    ctx.lineJoin = "round";
    if (goal.side === "floor") landing(ctx, goal.span / scale, time);
    else gate(ctx, goal.span / (2 * scale), time);
    ctx.restore();
}
