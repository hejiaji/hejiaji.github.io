// The origin sits in the middle of the deck, at the soles of the character.
export function drawPlatform(ctx, x, y, width, time, active) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / 200, width / 200);
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#09172f";
    const light = active ? "#44faff" : "#425b78";
    const trim = active ? "#e6faff" : "#70839f";
    function panel(outline, color, stroke = 0) {
        const path = new Path2D(outline);
        ctx.fillStyle = color;
        ctx.fill(path);
        if (stroke) {
            ctx.lineWidth = stroke;
            ctx.stroke(path);
        }
    }

    for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 61, 21);
        if (active) {
            ctx.save();
            ctx.scale(1, 1 + 0.11 * Math.sin(time * 11 + side));
            const glow = ctx.createRadialGradient(0, 7, 1, 0, 7, 22);
            glow.addColorStop(0, "#abffff");
            glow.addColorStop(0.45, "#18faff9e");
            glow.addColorStop(1, "#00adff00");
            ctx.fillStyle = glow;
            ctx.fillRect(-22, -15, 44, 44);
            panel("M-11 3H11L7 14 4 12 0 24 -4 12 -7 14Z", light);
            panel("M-7 4H7L0 16Z", "#f2ffff");
            ctx.restore();
        }
        panel("M-20 -6H20L12 6H-12Z", "#334e73", 3);
        panel("M-12 1H12L10 5H-10Z", light);
        ctx.restore();
    }

    // Recessed energy strip between the deck and the lower armor.
    panel("M-98 1H98V12L82 21H36L29 24H-29L-36 21H-82L-98 12Z", "#233755", 4);
    panel("M-95 8H95L80 17H-80Z", "#081427");
    panel("M-81 10H81L74 15H-74Z", light);
    if (active) panel("M-74 10H74L70 12H-70Z", "#f4ffff");
    panel("M-34 7H34L24 21H-24Z", "#4d7199", 2);
    panel("M-24 11H24L19 18H-19Z", "#12233c");
    panel("M-13 12H13L10 16H-10Z", light);

    // Broad beveled top with polished end caps.
    panel("M-76 -9H76L98 1 85 8H-85L-98 1Z", trim, 3.5);
    panel("M-68 -6H68L81 1 74 5H-74L-81 1Z", active ? "#7098c7" : "#3b506d");
    panel("M-66 -6H66L73 -2H-73Z", active ? "#4a6e9d" : "#314562");
    panel("M-86 -2L-78 -6H-72L-83 1Z M86 -2L78 -6H72L83 1Z", active ? "#ffab22" : "#495877");
    panel("M-74 3H74V6H-74Z", light);
    if (active) {
        ctx.fillStyle = "#14254899";
        ctx.beginPath();
        ctx.ellipse(0, 0, 54, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
