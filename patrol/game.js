import { createGame, fitGame, missionCount, step, useSpecial as blast } from './engine.js';
import { controls, move } from './controls.js';
import { createScene, paintModes } from './art.js';
import * as sound from './audio.js';

const $ = selector => document.querySelector(selector);
const home = $('#hangar'), sky = $('#sky'), canvas = $('#board'), panel = $('#panel');
const pilots = [$('.nolan'), $('.saiya')], hearts = $('.scorebox .lives');
const score = $('#score'), bolt = $('#bolt'), bossbar = $('#bossbar'), hints = $('#hints');
const message = $('#callout'), mission = $('.mission span');
const names = ['Nolan', 'Saiya'];
const storage = 'ns-sky-patrol.1';
const titles = { solo: 'Solo Patrol', duo: 'Twin Jets' };
const space = { name: 'Outer Space', sky: 'galaxy', stops: ['Saturn', 'Earth', 'Mars', 'Black Hole'] };
const skies = {
    solo: { name: 'Tropical Islands', sky: 'islands' },
    duo: { name: 'Night Islands', sky: 'night' },
};
const worldFor = (mode, level) => level <= space.stops.length ? space : skies[mode];
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const button = (action, symbol, label, style = '') =>
    '<button class="' + style + '" data-action="' + action + '">' + icon(symbol) + label + '</button>';
const pad = n => String(n).padStart(6, '0');
function loadProgress() {
    try {
        const saved = JSON.parse(localStorage.getItem(storage));
        if (saved?.solo?.best && saved?.duo?.best) return saved;
    } catch { /* Storage can be disabled in private tabs. */ }
    const book = () => ({ level: 1, unlocked: 1, best: {} });
    return { solo: book(), duo: book(), muted: false };
}
const log = loadProgress();
function save() {
    try { localStorage.setItem(storage, JSON.stringify(log)); } catch { /* Retain in memory. */ }
}

let game, renderer, state = 'menu', lastTime, endTime = 0, frameId, currentPanel;
const joined = new Set();
const art = {};
const loadArt = key => {
    const image = new Image();
    image.src = 'assets/' + key + '.png';
    art[key] = image;
    return image.decode();
};
const planesLoaded = loadArt('planes').then(() => paintModes(art.planes));
const loaded = Promise.all([planesLoaded, loadArt('pilots'), loadArt('galaxy'), loadArt('planets')])
    .then(() => true, () => false);

function audioUI() {
    for (const button of document.querySelectorAll('.sound')) {
        button.setAttribute('aria-label', log.muted ? 'Turn on sound' : 'Mute sound');
        button.innerHTML = icon(log.muted ? 'mute' : 'speaker');
    }
}
sound.mute(log.muted);
audioUI();
function notify(text) {
    message.classList.remove('flash');
    message.textContent = text;
    if (text) {
        void message.offsetWidth;
        message.classList.add('flash');
    }
}

function dialog(kind, title, content) {
    input.reset();
    currentPanel = kind;
    if (game) sound.scene('paused');
    panel.innerHTML = (kind === 'result' ? '' :
        '<button class="x" aria-label="Close" data-action="close">' + icon('close') + '</button>') +
        '<h2 id="heading">' + title + '</h2>' + content;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    audioUI();
}
function dismiss() {
    if (panel.open) panel.close();
    currentPanel = null;
    lastTime = undefined;
    if (state === 'playing') sound.scene(game.boss ? 'boss' : game.mode);
}
function exit() {
    cancelAnimationFrame(frameId);
    input.reset();
    state = 'menu';
    dismiss();
    game = renderer = null;
    sky.hidden = true;
    home.hidden = false;
    sound.scene('menu');
}
function guide() {
    dialog('guide', 'How to play',
        '<div class="instructions">' + icon('swipe') + '<div><h3>Solo Patrol</h3><p>Drag anywhere to steer. Your plane fires on its own. Lift to stop.</p></div></div>' +
        '<div class="instructions">' + icon('pair') + '<div><h3>Twin Jets</h3><p>Play side by side. Nolan drags on the left, Saiya on the right. Both touch to start.</p></div></div>' +
        '<div class="instructions">' + icon('zap') + '<div><h3>Lightning blast</h3><p>Stars charge your blast. Tap the bolt in solo play. Twin Jets fires it automatically.</p></div></div>' +
        '<div class="instructions">' + icon('heart') + '<div><h3>Help your partner</h3><p>Pick up a heart to bring your partner back. Dodge pink shots and aim for the boss’s glowing engines.</p></div></div>' +
        '<p class="keys">Keyboard · WASD for Nolan, arrows for Saiya. Space fires the solo blast.</p>' +
        button('close', 'play', 'Got it!', 'primary'));
}
function pause() {
    if (!game || panel.open || state === 'ending') return;
    const wave = game.boss ? 'Boss' : 'Wave ' + game.wave + ' of ' + game.waves;
    const world = worldFor(game.mode, game.level);
    const place = world.stops?.[game.level - 1] || world.name;
    dialog('pause', 'Paused', '<p>' + place + ' · Mission ' + game.level + ' · ' + wave + '</p>' +
        '<div class="record">' + icon('star') + 'Best ' + pad(log[game.mode].best[game.level] || 0) + '</div>' +
        button('close', 'play', 'Resume', 'primary') +
        '<div id="actions">' + button('home', 'home', 'Home') + button('missions', 'map', 'Missions') +
        button('sound', 'speaker', '', 'sound') + '</div>');
}
let fromPause = false;
function missions() {
    fromPause = currentPanel === 'pause';
    const data = log[game.mode];
    let list = '<div class="flight-log">';
    let previous;
    for (let i = 1; i <= missionCount; i++) {
        const world = worldFor(game.mode, i);
        if (world !== previous) {
            list += '<h3>World ' + (previous ? 2 : 1) + ' · ' + world.name + '</h3>';
            previous = world;
        }
        const locked = i > data.unlocked;
        const destination = world.stops?.[i - 1];
        list += '<button class="' + world.sky + '" data-action="mission" data-level="' + i + '" aria-current="' + (game.level === i) + '"' +
            (locked ? ' disabled' : '') + '><b>' + i + '</b>' +
            (destination ? '<span>' + destination + '</span>' : '') + '<small>' +
            (locked ? icon('lock') + 'Locked' : icon('star') + pad(data.best[i] || 0)) + '</small></button>';
    }
    dialog('missions', titles[game.mode], '<p>Choose a mission</p>' +
        list + '</div><div id="actions">' + button('home', 'home', 'Home') + button('close', 'play', 'Back') + '</div>');
}
function result() {
    const data = log[game.mode], win = game.status === 'won', last = game.level === missionCount;
    const title = win ? last ? 'Sky champions!' : 'Mission complete!' : 'Try again!';
    dialog('result', title,
        '<div class="stats">' + icon('star') + game.stars + ' stars · ' + game.kills + ' drones</div>' +
        '<div class="score-big">' + pad(game.score) + '</div><p>Best ' + pad(data.best[game.level]) + '</p>' +
        (win && !last ? button('next', 'play', 'Mission ' + (game.level + 1), 'primary') :
            button('again', 'retry', win ? 'Fly again' : 'Retry mission', 'primary')) +
        '<div id="actions">' + button('home', 'home', 'Home') + button('missions', 'map', 'Missions') +
        (win && !last ? button('again', 'retry', 'Replay') : '') + '</div>');
}
function finish() {
    state = 'ending';
    input.reset();
    const data = log[game.mode];
    if (game.status === 'won') {
        data.level = Math.min(game.level + 1, missionCount);
        data.unlocked = Math.max(data.unlocked, data.level);
    }
    data.best[game.level] = Math.max(game.score, data.best[game.level] || 0);
    save();
    endTime = .95;
    notify('');
    sound.scene('paused');
    sound.play(game.status === 'won' ? 'win' : 'lose');
}

const input = controls(canvas, () => !panel.open && (state === 'ready' || state === 'playing') ? game : null, i => {
    sound.unlock();
    if (state !== 'ready') return;
    if (!joined.has(i)) {
        joined.add(i);
        if (game.mode === 'duo') {
            hints.children[i].textContent = names[i] + ' ready!';
            hints.children[i].classList.add('joined');
            sound.play('tap');
        }
    }
    if (joined.size < game.players.length) return;
    state = 'playing';
    hints.hidden = true;
    lastTime = undefined;
    sound.scene(game.mode);
    sound.play('start');
});

function resize() {
    if (!game) return;
    input.reset();
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2, 1920 / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    fitGame(game, width / height);
    game.players.forEach((p, i) => move(game, i, 0, 0));
    renderer.draw(game, game.time, 0, state === 'ready');
}

async function begin(mode, level) {
    if (state === 'loading') return;
    cancelAnimationFrame(frameId);
    input.reset();
    state = 'loading';
    dismiss();
    const loading = $('#loading');
    const timer = setTimeout(() => { loading.hidden = false; }, 170);
    const world = worldFor(mode, level);
    const success = await loaded && (art[world.sky]?.naturalWidth ||
        await loadArt(world.sky).then(() => true, () => false));
    clearTimeout(timer);
    loading.hidden = true;
    if (!success) {
        exit();
        dialog('error', 'Couldn’t load the planes', '<p>Check your connection and try again.</p>' +
            button('reload', 'retry', 'Reload game', 'primary'));
        return;
    }
    const duo = mode === 'duo';
    game = createGame(mode, level);
    renderer = createScene(canvas, art, duo, world.sky);
    log[mode].level = level;
    save();
    joined.clear();
    home.hidden = true;
    sky.hidden = false;
    sky.className = mode;
    sky.setAttribute('aria-label', titles[mode]);
    hints.hidden = false;
    hints.innerHTML = (duo ? ['Drag left side', 'Drag right side'] : ['Drag to fly']).map(label =>
        '<div class="hint">' + icon('swipe') + label + '</div>').join('');
    mission.innerHTML = '<small>' + world.name + '</small>Mission ' + level;
    notify('');
    sound.scene(mode);
    state = 'ready';
    resize();
    hud();
    frameId = requestAnimationFrame(tick);
}

function lives(el, hp) {
    if (el.dataset.hp === String(hp)) return;
    el.dataset.hp = hp;
    el.setAttribute('aria-label', hp + ' lives');
    el.innerHTML = Array.from({ length: 3 }, (_, i) =>
        '<svg class="' + (i >= hp ? 'empty' : '') + '"><use href="#heart"/></svg>').join('');
}
function hud() {
    const duo = game.mode === 'duo';
    if (score.textContent !== pad(game.score)) score.textContent = pad(game.score);
    if (!duo) {
        lives(hearts, game.players[0].hp);
        bolt.style.setProperty('--charged', Math.round(100 * game.charge) + '%');
        bolt.disabled = game.charge < 1 || state === 'ending';
    }
    pilots.forEach((pilot, i) => {
        const p = game.players[duo ? i : 0];
        const near = p.y > .725 && Math.abs(p.x - i) < .24 * Math.min(1, 1 / game.aspect);
        pilot.classList.toggle('dim', duo && near && p.hp > 0);
        pilot.classList.toggle('out', !p.hp);
        const name = pilot.querySelector('.name');
        const label = p.revive ? Math.ceil(p.revive) + 's' : names[i].toUpperCase();
        if (name.textContent !== label) name.textContent = label;
        if (duo) lives(pilot.querySelector('.lives'), p.hp);
    });
    bossbar.hidden = !game.boss;
    sky.classList.toggle('boss', !!game.boss);
    if (game.boss) bossbar.firstElementChild.style.transform = 'scaleX(' + game.boss.hp / game.boss.maxHp + ')';
}

const effects = { shoot: 'shot', hit: 'hit', kill: 'pop', break: 'pop', star: 'star', boost: 'boost', damage: 'damage',
    shield: 'shield', heart: 'revive', block: 'shield', special: 'special', revive: 'revive', boss: 'boss' };
function react() {
    for (const event of game.events) {
        renderer.burst(event);
        if (event.type === 'boss') {
            sound.scene('boss');
            notify('Aim for the engines!');
        }
        if (event.type === 'open') notify('Hit the crystal!');
        if (event.type === 'special') notify(game.mode === 'duo' ? 'Team blast!' : 'Lightning!');
        if (event.type === 'revive') notify(names[event.owner] + ' is back!');
        if (event.type === 'down' && game.status !== 'lost') notify('Catch a heart to rescue ' + names[event.owner] + '!');
        if (effects[event.type]) sound.play(effects[event.type]);
        if (['shield', 'boost', 'heart', 'star', 'revive'].includes(event.type)) {
            const pilot = pilots[event.owner];
            pilot.classList.remove('cheer');
            void pilot.offsetWidth;
            pilot.classList.add('cheer');
        }
    }
    game.events.length = 0;
}

function tick(now) {
    const dt = Math.min(.075, (now - (lastTime ?? now)) / 1000);
    lastTime = now;
    if (!panel.open) {
        if (state === 'playing') {
            for (let remaining = dt; remaining > 0; remaining -= 1 / 60) {
                const delta = Math.min(remaining, 1 / 60);
                input.tick(game, delta);
                step(game, delta);
            }
            react();
            if (game.status !== 'playing') finish();
            hud();
        }
        renderer.draw(game, now / 1000, dt, state === 'ready');
        if (state === 'ending' && (endTime -= dt) <= 0) result();
    }
    frameId = requestAnimationFrame(tick);
}

function special() {
    if (game?.mode !== 'solo' || panel.open) return;
    if (state === 'ready') {
        hints.hidden = true;
        state = 'playing';
        lastTime = undefined;
    }
    if (state === 'playing') blast(game);
}
function closePanel() {
    if (currentPanel === 'result') return exit();
    if (currentPanel === 'missions' && state === 'ending') return result();
    const returnToPause = currentPanel === 'missions' && fromPause;
    dismiss();
    if (returnToPause) pause();
}
panel.addEventListener('cancel', event => { event.preventDefault(); closePanel(); });
// A second finger can tap the blast while the first is still steering.
// A multi-touch gesture may never produce an ordinary click.
bolt.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || bolt.disabled) return;
    event.preventDefault();
    sound.unlock();
    special();
});
document.addEventListener('click', event => {
    const target = event.target.closest('button[data-action]');
    if (!target || target.disabled) return;
    sound.unlock();
    const action = target.dataset.action;
    if (action !== 'sound' && action !== 'special') sound.play('tap');
    switch (action) {
        case 'sound':
            log.muted = !log.muted;
            sound.mute(log.muted);
            sound.unlock();
            sound.play('tap');
            audioUI();
            save();
            break;
        case 'guide': guide(); break;
        case 'solo': case 'duo': begin(action, log[action].level); break;
        case 'pause': pause(); break;
        case 'home': exit(); break;
        case 'close': closePanel(); break;
        case 'missions': missions(); break;
        case 'mission': begin(game.mode, Number(target.dataset.level)); break;
        case 'again': begin(game.mode, game.level); break;
        case 'next': begin(game.mode, game.level + 1); break;
        case 'special': special(); break;
        case 'reload': window.location.reload(); break;
        default: break;
    }
});
window.addEventListener('keydown', event => {
    if (panel.open || !game || event.repeat) return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
        event.preventDefault();
        pause();
    }
    if (event.code === 'Space' && !event.target.closest('button')) {
        event.preventDefault();
        special();
    }
});
window.addEventListener('resize', resize);
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('pagehide', pause);
function blockZoom(event) {
    if (event.touches && event.touches.length < 2) return;
    if (event.type === 'wheel' && !event.ctrlKey) return;
    if (event.cancelable) event.preventDefault();
}
for (const name of ['gesturestart', 'gesturechange', 'gestureend', 'touchstart', 'touchmove', 'dblclick', 'wheel']) {
    document.addEventListener(name, blockZoom, { passive: false, capture: true });
}
