// Each kit is painted in the character sheet's coordinates before the joints
// are separated. Both characters keep their own name, face and pose.
export const outfits = [
    { name: "Classic" },
    { name: "Turbo", level: 1, wave: 2, cloth: "#dc253c", trim: "#fff8da", leg: "#182b54", badge: "bolt" },
    { name: "Glacier", level: 8, wave: 4, cloth: "#108cdd", trim: "#c2ffff", leg: "#243b89", badge: "snow" },
    { name: "Wildfire", level: 16, wave: 6, cloth: "#482054", trim: "#ff842b", leg: "#302338", badge: "fire" },
    { name: "Star pilot", level: 24, wave: 9, cloth: "#d1ebff", trim: "#0086a9", leg: "#1e3265", badge: "orbit" },
    { name: "Royal guard", level: 32, wave: 12, cloth: "#6630bb", trim: "#ffc745", leg: "#211849", badge: "crown" },
    { name: "Champion", level: 48, wave: 18, cloth: "#ffb010", trim: "#fff789", leg: "#65243e", badge: "star" },
];

export function available(kit, records) {
    return !kit.level || records.cleared >= kit.level || records.targets.wave >= kit.wave;
}

function emblem(ctx, kit, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#0a1934";
    ctx.strokeStyle = kit.trim;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    const patch = new Path2D("M-36 -26 Q0 -40 36 -26 L32 10 Q27 26 0 35 Q-28 26 -32 10Z");
    ctx.fill(patch);
    ctx.stroke(patch);
    ctx.fillStyle = kit.trim;
    const shapes = {
        bolt: "M4-24 -18 5 -2 5 -9 25 20-6 5-6 13-24Z",
        crown: "M-25-13 -10 0 0-19 10 0 25-13 18 13 -18 13Z M-16 16H16V20H-16Z",
        fire: "M-2-24Q24-4 17 14Q0 34-17 12Q-24 1-12-12L-10 2Q3-10-2-24Z",
        star: "M0-23 7-6 24-6 11 5 15 22 0 12 -15 22 -11 5 -24-6 -7-6Z",
    };
    if (kit.badge === "snow") {
        for (let i = 0; i < 6; i++) {
            ctx.rotate(Math.PI / 3);
            ctx.stroke(new Path2D("M0 0V-23M-7-18L0-11 7-18"));
        }
    } else if (kit.badge === "orbit") {
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, 2 * Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 7, -0.55, 0, 2 * Math.PI);
        ctx.strokeStyle = "#fdffe9";
        ctx.stroke();
    } else ctx.fill(new Path2D(shapes[kit.badge]));
    ctx.restore();
}

function uniform(ctx, kit, nolan) {
    const { cloth, trim, leg, badge } = kit;
    const x = nolan ? 1072 : 434;
    const y = nolan ? 341 : 415;
    const hem = nolan ? 610 : 647;
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.clip(new Path2D(nolan
        ? "M733 492 974 251 997 266 1073 339 1133 255 1188 277 1412 510 1367 536 1302 588 1201 540 1184 604Q1064 631 963 604L946 528 839 586 790 538Z"
        : "M179 582 296 422 384 384Q391 419 434 419Q478 418 483 386L561 420 687 584 638 617 542 566 534 646Q437 662 334 646L325 550 228 615Z"));
    const shade = ctx.createLinearGradient(0, y - 60, 0, hem);
    shade.addColorStop(0, trim);
    shade.addColorStop(.25, cloth);
    shade.addColorStop(.72, cloth);
    shade.addColorStop(1, leg);
    ctx.fillStyle = shade;
    ctx.globalAlpha = .8;
    ctx.fillRect(x - 350, y - 118, 700, 450);
    ctx.globalAlpha = 1;
    ctx.fillStyle = trim;
    ctx.fillRect(x - 140, hem - 17, 280, 8);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(x + side * (nolan ? 190 : 165), y + (nolan ? 132 : 106));
        ctx.scale(side, 1);
        ctx.rotate(.79);
        ctx.fillRect(-55, -46, 118, 8);
        if (badge === "bolt") {
            for (let k = 0; k < 10; k++) for (let j = 0; j < 3; j++) {
                ctx.fillStyle = (k + j) % 2 ? "#142039" : trim;
                ctx.fillRect(k * 12 - 60, j * 12 - 27, 12, 12);
            }
        } else if (badge === "fire") {
            ctx.fill(new Path2D("M-55 60V-22L-35 4 -27-51 -4 13 12-27 23 9 44-60 46 18 59-13V60Z"));
        } else {
            ctx.fillRect(-55, -31, 118, 16);
            ctx.fillRect(-55, 24, 118, 10);
            ctx.fillRect(-55, 42, 118, 5);
        }
        ctx.restore();
    }
    // A duplicate stitched name panel keeps lettering legible on dark uniforms.
    const labelY = nolan ? 456 : 543;
    ctx.fillStyle = leg;
    ctx.beginPath();
    ctx.roundRect(x - 101, labelY - 8, 202, 70, 16);
    ctx.fill();
    ctx.fillStyle = "#fff9e9";
    ctx.font = 'bold 56px "Whip NS", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(nolan ? "Nolan" : "Silas", x, labelY + 47, 182);
    if (!nolan) {
        ctx.fillStyle = cloth;
        ctx.fillRect(356, 466, 162, 69);
    }
    ctx.fillStyle = trim;
    ctx.fillRect(x - 80, labelY - 56, 160, 9);
    ctx.fillRect(x - 68, labelY - 40, 136, 5);
    emblem(ctx, kit, x, labelY - 48);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = leg;
    ctx.globalAlpha = .74;
    ctx.fillRect(x - 182, hem + 6, 364, 914 - hem);
    ctx.restore();
}

export function kitSheet(sheet, index) {
    if (!index) return sheet;
    const canvas = document.createElement("canvas");
    canvas.width = sheet.naturalWidth;
    canvas.height = sheet.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(sheet, 0, 0);
    uniform(ctx, outfits[index], false);
    uniform(ctx, outfits[index], true);
    return canvas;
}
