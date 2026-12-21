const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

export function createDoll(cx, floorY, scale, pose) {
    const points = {};
    const links = [];
    let held = null;
    let targetX, targetY;
    let resting = true;
    let quietTime = 0;
    let landingX = cx, landingY = floorY;

    for (const [name, rest] of Object.entries(pose)) {
        const dx = rest.x * scale, dy = rest.y * scale;
        const radius = Math.min(rest.radius * scale, -dy);
        points[name] = { x: cx + dx, y: floorY + dy, dx, dy, radius, vx: 0, vy: 0 };
    }

    // A link keeps its rest length. A spacer only prevents two parts from folding into each other.
    function link(a, b, minimum, fold = 0.8) {
        const distance = Math.hypot(a.dx - b.dx, a.dy - b.dy);
        // A spacer must never force a narrow or pre-bent limb out of its drawn pose.
        const length = minimum ? Math.min(minimum * scale, distance * fold) : distance;
        links.push({ a, b, length, spacer: !!minimum });
    }

    const { head, neck, hip } = points;

    for (const side of ["left", "right"]) {
        const shoulder = points[side + "Shoulder"];
        const elbow = points[side + "Elbow"];
        const hand = points[side + "Hand"];
        const socket = points[side + "Hip"];
        const knee = points[side + "Knee"];
        const foot = points[side + "Foot"];
        link(shoulder, elbow);
        link(elbow, hand);
        link(socket, knee);
        link(knee, foot);
        link(shoulder, hand, 30, 0.5);
        link(socket, foot, 38, 0.5);
        link(hip, hand, 37);
        link(hip, elbow, 32);
        link(head, hand, 54);
        link(head, elbow, 50);
        link(neck, knee, 65);
    }
    link(points.leftKnee, points.rightKnee, 28);
    link(points.leftFoot, points.rightFoot, 31);
    const joints = Object.values(points);

    // Fit a rigid torso about its centroid, including off-center drawings.
    const torso = [head, neck, hip, points.leftShoulder, points.rightShoulder, points.leftHip, points.rightHip];
    const centerX = torso.reduce((sum, p) => sum + p.dx, 0) / torso.length;
    const centerY = torso.reduce((sum, p) => sum + p.dy, 0) / torso.length;
    function alignTorso() {
        let x = 0, y = 0, dot = 0, cross = 0;
        for (const p of torso) {
            x += p.x / torso.length;
            y += p.y / torso.length;
            dot += (p.dx - centerX) * p.x + (p.dy - centerY) * p.y;
            cross += (p.dx - centerX) * p.y - (p.dy - centerY) * p.x;
        }
        const angle = Math.atan2(cross, dot);
        const c = Math.cos(angle), s = Math.sin(angle);
        if (torso.includes(held)) {
            x = held.x - (held.dx - centerX) * c + (held.dy - centerY) * s;
            y = held.y - (held.dx - centerX) * s - (held.dy - centerY) * c;
        }
        for (const p of torso) {
            p.x = x + (p.dx - centerX) * c - (p.dy - centerY) * s;
            p.y = y + (p.dx - centerX) * s + (p.dy - centerY) * c;
        }
    }

    function pull(x, y) {
        targetX = x;
        targetY = y;
    }

    function grab(x, y) {
        const distance = p => Math.hypot(p.x - x, p.y - y);
        held = joints.reduce((best, p) => distance(p) < distance(best) ? p : best);
        pull(x, y);
        resting = false;
        quietTime = 0;
        return held;
    }

    function kick(vx, vy) {
        resting = false;
        quietTime = 0;
        for (const p of joints) {
            p.vx += vx;
            p.vy += vy;
        }
    }

    function release(vx, vy) {
        if (!held) return;
        held = null;
        if (vx == null || vy == null) return;
        // Match the swipe velocity even on short drags, preserving some relative joint motion.
        const avgX = joints.reduce((v, p) => v + p.vx, 0) / joints.length;
        const avgY = joints.reduce((v, p) => v + p.vy, 0) / joints.length;
        for (const p of joints) {
            p.vx = vx + (p.vx - avgX) * 0.45;
            p.vy = vy + (p.vy - avgY) * 0.45;
        }
    }

    const restAngle = Math.atan2(neck.dx - hip.dx, hip.dy - neck.dy);
    const reachLeft = Math.max(...joints.map(p => hip.dx - p.dx + p.radius));
    const reachRight = Math.max(...joints.map(p => p.dx - hip.dx + p.radius));

    // Rotate the body upright in a short hop once it has landed. Reusing the last
    // step's starting pose also keeps a partially completed recovery grabbable.
    function standUp(t, left, right, top, bottom) {
        const angle = Math.atan2(neck.prevX - hip.prevX, hip.prevY - neck.prevY) - restAngle;
        const center = clamp(hip.prevX, left + reachLeft, right - reachRight);
        const x = hip.prevX + (center - hip.prevX) * t;
        const y = hip.prevY + (bottom + hip.dy - hip.prevY) * t - 220 * scale * t * (1 - t);
        const c = Math.cos(-angle * t), s = Math.sin(-angle * t);
        const u = Math.cos(angle * (1 - t)), v = Math.sin(angle * (1 - t));
        for (const p of joints) {
            const dx = p.prevX - hip.prevX, dy = p.prevY - hip.prevY;
            const tx = (dx * c - dy * s) * (1 - t) + ((p.dx - hip.dx) * u - (p.dy - hip.dy) * v) * t;
            const ty = (dy * c + dx * s) * (1 - t) + ((p.dy - hip.dy) * u + (p.dx - hip.dx) * v) * t;
            p.x = clamp(x + tx, left + p.radius, right - p.radius);
            p.y = clamp(y + ty, top + p.radius, bottom - p.radius);
            p.vx = p.vy = 0;
        }
        resting = t === 1;
    }

    function step(dt, { left, right, top, bottom }) {
        if (resting) return null;
        if (quietTime >= 0.28) {
            quietTime += dt;
            const t = Math.min(1, (quietTime - 0.28) / 0.34);
            standUp(t * t * (3 - 2 * t), left, right, top, bottom);
            return null;
        }
        let incomingX = 0, incomingY = 0;
        for (const p of joints) {
            p.prevX = p.x;
            p.prevY = p.y;
            p.vy += 1450 * scale * dt;
            if (p === held) {
                p.vx = (targetX - p.x) * 26;
                p.vy = (targetY - p.y) * 26;
            }
            const limit = Math.min(1, 2900 * scale / (Math.hypot(p.vx, p.vy) || 1));
            p.vx *= limit;
            p.vy *= limit;
            incomingX += p.vx;
            incomingY += p.vy;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }

        // Project the joint lengths and wall contacts together, with the grabbed joint pinned.
        for (let i = 0; i < 8; i++) {
            for (const { a, b, length, spacer } of links) {
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const d = Math.hypot(dx, dy);
                if (!d || (spacer && d >= length)) continue;
                const correction = (1 - length / d) * (a === held || b === held ? 1 : 0.5);
                if (a !== held) {
                    a.x += dx * correction;
                    a.y += dy * correction;
                }
                if (b !== held) {
                    b.x -= dx * correction;
                    b.y -= dy * correction;
                }
            }
            alignTorso();
            for (const p of joints) {
                p.x = clamp(p.x, left + p.radius, right - p.radius);
                p.y = clamp(p.y, top + p.radius, bottom - p.radius);
            }
        }

        let hit = null;
        let velocityX = 0, velocityY = 0;
        let normalX, normalY;
        for (const p of joints) {
            const wall = p.x <= left + p.radius ? 1 : p.x >= right - p.radius ? -1 : 0;
            const floor = p.y >= bottom - p.radius;
            const vertical = floor ? -1 : p.y <= top + p.radius ? 1 : 0;
            const speed = Math.max(-p.vx * wall, -p.vy * vertical);
            if (speed > (hit ? hit.speed : 0)) {
                normalX = speed === -p.vx * wall ? wall : 0;
                normalY = normalX ? 0 : vertical;
                hit = { x: p.x - wall * p.radius, y: p.y - vertical * p.radius, speed };
            }
            p.vx = wall && p.vx * wall < 0 ? -p.vx * 0.76 : (p.x - p.prevX) / dt * (floor ? 0.8 : 0.998);
            p.vy = vertical && p.vy * vertical < 0 ? -p.vy * 0.62 : (p.y - p.prevY) / dt * 0.998;
            velocityX += p.vx / joints.length;
            velocityY += p.vy / joints.length;
        }

        if (!held && hit && hit.speed > 360 * scale) {
            // Spread a sharp impact across the body so the whole body bounces.
            const speed = velocityX * normalX + velocityY * normalY;
            const incoming = -(incomingX * normalX + incomingY * normalY) / joints.length;
            const recoil = incoming * 0.45 - speed;
            if (incoming > 200 * scale && recoil > 0) kick(normalX * recoil, normalY * recoil);
        }
        // Small joint vibrations against a wall shouldn't prevent recovery.
        if (held || bottom - hip.y > 145 * scale || Math.hypot(hip.x - landingX, hip.y - landingY) > 22 * scale) {
            landingX = hip.x;
            landingY = hip.y;
            quietTime = 0;
        } else {
            quietTime += dt;
        }
        return hit;
    }

    return { points, grab, pull, release, step, kick, get held() { return held; } };
}
