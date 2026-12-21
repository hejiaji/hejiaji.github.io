import { kitSheet } from "./outfits.js";

const playersUrl = new URL("./players.png", import.meta.url).href;

const sheet = new Image();

const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

// All pivots and outlines are in the original 1536 × 1024 sheet. The soles
// share a baseline, but each character has its own stance and limb lengths.
function character(label, portrait, unit, joints, parts) {
    const pose = {};
    for (const [name, [x, y, radius]] of Object.entries(joints)) {
        pose[name] = { x: (x - joints.hip[0]) * unit, y: (y - 1009) * unit, radius };
    }
    const layers = parts.map(([from, to, path]) => ({
        from, to, path, rest: angle(pose[from], pose[to]),
        x: joints[from][0], y: joints[from][1],
    }));
    return { label, portrait, unit, pose, layers };
}

// The curved ends overlap at the elbows and knees so they stay connected
// when a limb folds back. Sleeves sit behind the sweater at the shoulders.
export const characters = [
    character("Silas", "295 105 316 316", 0.265, {
        head: [453, 261, 33], neck: [434, 428, 16], hip: [434, 683, 17],
        leftShoulder: [339, 466, 12], rightShoulder: [528, 466, 12],
        leftElbow: [277, 520, 11], rightElbow: [590, 520, 11],
        leftHand: [183, 628, 11], rightHand: [680, 628, 11],
        leftHip: [381, 684, 15], rightHip: [487, 684, 15],
        leftKnee: [344, 806, 14], rightKnee: [521, 806, 14],
        leftFoot: [311, 956, 14], rightFoot: [552, 956, 14],
    }, [
        ["leftHip", "leftKnee", "M305 639 Q375 600 435 651 L435 733 393 830 Q371 889 277 831 L263 781Z"],
        ["rightHip", "rightKnee", "M434 651 Q495 600 565 640 L600 805 Q578 882 467 845 L433 733Z"],
        ["leftKnee", "leftFoot", "M240 818 L289 789 Q351 720 404 811 L414 1024 H220Z"],
        ["rightKnee", "rightFoot", "M448 830 Q503 722 580 785 L640 841 V1024 H458Z"],
        ["leftShoulder", "leftElbow", "M215 512 L325 400 Q387 420 350 521 L290 574 Q215 580 215 512Z"],
        ["rightShoulder", "rightElbow", "M507 515 Q495 415 551 408 L653 507 Q663 580 582 574Z"],
        ["leftElbow", "leftHand", "M130 591 L254 479 Q341 468 306 562 L240 684 H130Z"],
        ["rightElbow", "rightHand", "M559 562 Q528 477 609 474 L731 580 V680 H623Z"],
        ["neck", "hip", "M306 100 H595 V392 L544 428 Q525 477 532 527 L568 619 546 650 Q492 662 477 702 Q436 765 391 703 L370 657 302 650 334 530 Q351 483 322 425 L306 413Z"],
    ]),
    character("Nolan", "893 -4 332 332", 0.255, {
        head: [1066, 151, 35], neck: [1072, 346, 17], hip: [1072, 650, 17],
        leftShoulder: [955, 392, 13], rightShoulder: [1191, 392, 13],
        leftElbow: [891, 470, 12], rightElbow: [1259, 470, 12],
        leftHand: [798, 591, 12], rightHand: [1358, 591, 12],
        leftHip: [1007, 651, 16], rightHip: [1134, 651, 16],
        leftKnee: [970, 789, 14], rightKnee: [1163, 789, 14],
        leftFoot: [933, 954, 14], rightFoot: [1193, 954, 14],
    }, [
        ["leftHip", "leftKnee", "M930 610 Q1005 562 1070 615 L1071 702 1015 831 Q939 888 897 794Z"],
        ["rightHip", "rightKnee", "M1068 615 Q1149 558 1203 610 L1238 795 Q1200 883 1113 827 L1066 704Z"],
        ["leftKnee", "leftFoot", "M850 815 L921 752 Q993 707 1032 800 L1028 1024 H840Z"],
        ["rightKnee", "rightFoot", "M1091 800 Q1141 699 1217 757 L1295 862 V1024 H1105Z"],
        ["leftShoulder", "leftElbow", "M831 455 L944 327 Q1014 331 979 443 L896 526 Q831 537 831 455Z"],
        ["rightShoulder", "rightElbow", "M1164 441 Q1138 336 1201 330 L1328 449 Q1331 532 1255 528Z"],
        ["leftElbow", "leftHand", "M740 540 L858 428 Q947 406 932 492 L849 650 H740Z"],
        ["rightElbow", "rightHand", "M1224 500 Q1197 409 1288 421 L1415 553 V650 H1300Z"],
        ["neck", "hip", "M915 0 H1218 V324 L1200 346 Q1160 392 1173 446 L1205 587 1182 610 1144 622 Q1069 763 997 626 L934 602 964 487 972 443 Q979 389 948 346 L915 320Z"],
    ]),
];

let outfit = 0;

export function previewOutfit(canvas, index) {
    if (!sheet.naturalWidth) {
        sheet.addEventListener("load", () => previewOutfit(canvas, index), { once: true });
        return;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(kitSheet(sheet, index), 136, 0, 1274, 1024, 0, 0, canvas.width, canvas.height);
}

// Cache just the equipped outfit's joint sprites, even on small devices.
export function wear(index) {
    outfit = index;
    if (!sheet.naturalWidth) return;
    const source = kitSheet(sheet, outfit);
    for (const [i, slot] of document.querySelectorAll(".wr-cast i").entries()) {
        if (!outfit) {
            slot.replaceChildren();
            slot.style.backgroundImage = "";
            continue;
        }
        const width = i ? 672 : 614;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = 1024;
        canvas.getContext("2d").drawImage(source, i ? -743 : -124, 0);
        slot.replaceChildren(canvas);
        slot.style.backgroundImage = "none";
    }
    for (const { layers } of characters) {
        for (const layer of layers) {
            const canvas = document.createElement("canvas");
            const torso = layer.from === "neck";
            layer.pivotY = torso ? 360 : 112;
            canvas.width = 360;
            canvas.height = torso ? 764 : 372;
            const ctx = canvas.getContext("2d");
            ctx.translate(canvas.width / 2 - layer.x, layer.pivotY - layer.y);
            ctx.clip(new Path2D(layer.path));
            ctx.drawImage(source, 0, 0);
            layer.sprite = canvas;
        }
    }
}
sheet.onload = () => wear(outfit);
sheet.src = playersUrl;

export function drawCharacter(ctx, character, points, scale) {
    const size = character.unit * scale;
    for (const layer of character.layers) {
        if (!layer.sprite) continue;
        const a = points[layer.from], b = points[layer.to];
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(angle(a, b) - layer.rest);
        ctx.scale(size, size);
        ctx.drawImage(layer.sprite, -layer.sprite.width / 2, -layer.pivotY);
        ctx.restore();
    }
}
