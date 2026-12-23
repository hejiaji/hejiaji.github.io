// Movement is relative to the last finger position. Neither the initial touch
// nor starting a second drag should teleport the plane under the player's hand.
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const directions = {
    ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
};

export function move(game, index, dx, dy) {
    const p = game.players[index];
    if (!p.hp) return;
    const duo = game.mode === 'duo';
    const u = Math.min(1, 1 / game.aspect);
    const edge = (duo ? .085 : .126) * u;
    const left = duo && index ? .5 + .06 * u : edge;
    const right = duo && !index ? .5 - .06 * u : 1 - edge;
    const x = clamp(p.x + dx, left, right);
    p.bank = clamp((p.bank || 0) + (x - p.x) * 4, -.28, .28);
    p.x = x;
    p.y = clamp(p.y + dy, .47, duo ? .837 : .865);
}

export function controls(canvas, currentGame, join) {
    const pointers = new Map();
    const pressed = new Set();
    function reset() {
        pressed.clear();
        for (const id of pointers.keys()) {
            if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
        }
        pointers.clear();
    }
    function down(event) {
        const game = currentGame();
        if (!game || event.button !== 0) return;
        const box = canvas.getBoundingClientRect();
        const x = event.clientX, y = event.clientY;
        const index = game.mode === 'duo' && x >= box.left + box.width / 2 ? 1 : 0;
        for (const finger of pointers.values()) if (finger.index === index) return;
        event.preventDefault();
        canvas.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, { index, x, y, w: box.width, h: box.height });
        join(index);
    }
    function drag(event) {
        const contact = pointers.get(event.pointerId);
        const game = currentGame();
        if (!contact || !game) return;
        const gain = event.pointerType === 'mouse' ? 1 : 1.22;
        move(game, contact.index, gain * (event.clientX - contact.x) / contact.w,
            gain * (event.clientY - contact.y) / contact.h);
        contact.x = event.clientX;
        contact.y = event.clientY;
    }
    const stop = event => pointers.delete(event.pointerId);
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', drag);
    for (const name of ['pointerup', 'lostpointercapture', 'pointercancel']) canvas.addEventListener(name, stop);
    const assignment = (game, code) => game.mode === 'duo' && code.startsWith('Arrow') ? 1 : 0;
    window.addEventListener('keydown', event => {
        const game = currentGame();
        if (!game || !directions[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        if (event.repeat) return;
        pressed.add(event.code);
        join(assignment(game, event.code));
    });
    window.addEventListener('keyup', event => pressed.delete(event.code));
    function tick(game, dt) {
        for (const p of game.players) p.bank = (p.bank || 0) * Math.exp(-dt * 9);
        for (const code of pressed) {
            const [dx, dy] = directions[code];
            const rate = dt * .85 * Math.min(1, 1 / game.aspect);
            move(game, assignment(game, code), dx * rate, dy * rate * game.aspect);
        }
    }
    return { tick, reset };
}
