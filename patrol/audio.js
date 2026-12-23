// All notes, percussion and effects are synthesized locally.
let context, air, output, band, timer;
let muted = false, current = 'menu';
const lastPlayed = new Map();
const frequency = note => 440 * 2 ** ((note - 69) / 12);

function sound(source, bus, time, length, level) {
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + .007);
    envelope.gain.exponentialRampToValueAtTime(level * .09, time + length * .7);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
    source.connect(envelope).connect(bus);
    source.start(time);
    source.stop(time + length);
}

function tone(time, pitch, length, level, end = pitch, type = 'sine', bus = output) {
    const wave = context.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(pitch, time);
    if (pitch !== end) wave.frequency.exponentialRampToValueAtTime(end, time + length);
    sound(wave, bus, time, length, level);
}

function puff(time, length, level, rate, bus = output) {
    const noise = context.createBufferSource();
    noise.buffer = air;
    noise.playbackRate.value = rate;
    sound(noise, bus, time, length, level);
}

// A short, slightly inharmonic overtone gives the keys a wooden attack.
function pluck(time, note, length, level, bus = output) {
    const hz = frequency(note);
    tone(time, hz, length, level, hz, 'sine', bus);
    tone(time, hz * 3.01, length * .38, level * .17, hz * 3, 'sine', bus);
}

// Each bar picks a bass note and five melody notes. Dots leave room for effects.
const chords = {
    C: [48, 64, 67, 72, 76, 79], F: [41, 65, 69, 72, 77, 81],
    G: [43, 62, 67, 71, 74, 79], A: [45, 64, 69, 72, 76, 81],
    D: [50, 62, 65, 69, 74, 77], E: [52, 64, 68, 71, 76, 80],
};
const themes = {
    menu: [88, 'CFAGCDFC', ['2..34.2.', '..32..1.', '4.3..2..', '1.......']],
    solo: [112, 'CFAGFDGC', ['3.4..23.', '.2.3..1.', '2..54.3.', '2...1...']],
    duo: [124, 'AFCGDAGC', ['1.23..4.', '32.1..2.', '2.43..5.', '4.3...2.']],
    boss: [132, 'ADAEFDAE', ['1.1..32.', '2..3.21.', '3.43..2.', '1..1..2.']],
};

function soundtrack() {
    clearInterval(timer);
    fade(band);
    band = null;
    if (!output || !themes[current]) return;
    const [bpm, sequence, patterns] = themes[current];
    const beat = 30 / bpm;
    band = context.createGain();
    band.connect(output);
    let step = 0, next = context.currentTime + .15;
    function schedule() {
        if (context.state !== 'running') return;
        // Queue on the audio clock. Never replay a backlog after an interruption.
        next = Math.max(next, context.currentTime + .01);
        while (next < context.currentTime + .18) {
            const bar = Math.floor(step / 8);
            const i = step % 8;
            const keys = chords[sequence[bar % sequence.length]];
            const note = patterns[(bar + Math.floor(bar / 8)) % patterns.length][i];
            const t = next + (i % 2 && current === 'solo' ? .027 : 0);
            if (i === 0 || i === 4) {
                const bass = frequency(keys[0] + (i && bar % 2 ? 7 : 0));
                tone(t, bass, beat * 2.6, .068, bass, 'triangle', band);
                if (current !== 'menu') tone(t, 140, .15, .052, 58, 'sine', band);
            }
            if (note !== '.') pluck(t, keys[note], beat * 2.2, .042, band);
            if (i === 2 || i === 6) {
                pluck(t, keys[2] - 12, beat, .028, band);
                if (current !== 'menu') puff(t, .085, .035, 1.8, band);
            }
            step++;
            next += beat;
        }
    }
    schedule();
    timer = setInterval(schedule, 85);
}

const jingles = {
    start: [60, 67, 72, 76], boost: [64, 67, 72, 79], revive: [67, 72, 76, 79, 84],
    win: [67, 72, 76, 79, 76, 79, 84], lose: [69, 67, 64, 60],
};
const cooldown = { shot: .13, hit: .09, pop: .07, star: .065, damage: .2 };

export function play(name) {
    if (!output) return;
    const t = context.currentTime;
    const last = lastPlayed.get(name) ?? -1;
    if (t - last < (cooldown[name] ?? .05)) return;
    lastPlayed.set(name, t);
    const pitch = .93 + Math.random() * .14;
    if (jingles[name]) {
        const spacing = name === 'lose' ? .21 : name === 'win' ? .115 : .069;
        jingles[name].forEach((note, i) => pluck(t + i * spacing, note, .48, .14));
    } else if (name === 'tap') pluck(t, 74, .14, .105);
    else if (name === 'shot') tone(t, 750 * pitch, .09, .036, 260);
    else if (name === 'hit') {
        puff(t, .055, .065, 2);
        tone(t, 360 * pitch, .072, .054, 135);
    } else if (name === 'pop') {
        tone(t, 310 * pitch, .23, .15, 58);
        puff(t, .28, .18, .65);
    } else if (name === 'star') {
        const note = last + .45 > t ? 83 : 79;
        pluck(t, note, .25, .12);
        pluck(t + .054, note + 5, .33, .065);
    } else if (name === 'shield') {
        tone(t, 393, .39, .115, 1050);
        pluck(t + .13, 84, .52, .09);
    } else if (name === 'damage') {
        tone(t, 265, .42, .16, 72, 'triangle');
        puff(t, .4, .22, .42);
    } else if (name === 'special') {
        tone(t, 140, .27, .12, 1120);
        tone(t + .19, 360, .68, .16, 43);
        puff(t + .17, .7, .26, .9);
    } else if (name === 'boss') {
        for (const offset of [0, .29]) tone(t + offset, 156, .44, .17, 98, 'triangle');
    }
}

function fade(node) {
    if (!node) return;
    node.gain.setTargetAtTime(0, context.currentTime, .004);
    setTimeout(() => node.disconnect(), 32);
}

function silence() {
    clearInterval(timer);
    fade(output);
    output = band = null;
    lastPlayed.clear();
}

export function scene(name) {
    if (name === current) return;
    current = name;
    if (name === 'paused') silence();
    if (context && !output) unlock();
    else soundtrack();
}

export function unlock() {
    if (muted || document.hidden) return;
    try {
        if (!context) {
            context = new (window.AudioContext || window.webkitAudioContext)();
            air = context.createBuffer(1, context.sampleRate, context.sampleRate);
            const samples = air.getChannelData(0);
            for (let i = 1; i < samples.length; i++) {
                samples[i] = .75 * samples[i - 1] + .25 * (Math.random() * 2 - 1);
            }
        }
        if (context.state !== 'running') context.resume().catch(() => {});
        if (!output) {
            output = context.createGain();
            output.connect(context.destination);
            soundtrack();
        }
    } catch {
        // Sound is optional on devices that block Web Audio.
        silence();
    }
}

export function mute(value) {
    muted = value;
    if (muted) silence();
    else if (context) unlock();
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence();
    else if (context) unlock();
});
