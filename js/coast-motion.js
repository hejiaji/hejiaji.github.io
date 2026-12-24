import { drawSeaplane } from './floatplane.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// The plane and surf sit outside the illustrated arch and share its clock.
export function coastMotion(hero, paper) {
    const sky = hero.querySelector('#airspace'),
        tide = hero.querySelector('#tideline');
    const air = sky.getContext('2d'),
        sea = tide.getContext('2d');
    const surf = hero.querySelector('.surf');
    const intro = hero.querySelector('.intro');

    const heading = intro.querySelector('h1');
    heading.setAttribute('aria-label', heading.textContent);
    const nameText = heading.firstChild;
    const letters = document.createDocumentFragment();
    for (const [n, ch] of [...nameText.textContent.trim()].entries()) {
        const letter = document.createElement('b');
        letter.style.setProperty('--n', n);
        letter.textContent = ch;
        letters.appendChild(letter);
    }
    letters.append(' ');
    nameText.replaceWith(letters);
    heading
        .querySelector('em')
        .insertAdjacentHTML(
            'beforeend',
            '<svg class="swoosh" viewBox="0 0 172 20" fill="none" aria-hidden="true"><path d="M3 15Q70 -1 167 8Q108 7 42 17" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg>'
        );

    const jumps = [];
    let w, h, stacked, size, waveHeight;
    let t = 0;
    let day = true,
        frozen = false,
        lastPod = -1;

    function fit(canvas, ctx, height) {
        const dpr = Math.min(2, devicePixelRatio);
        canvas.style.height = height + 'px';
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function resize() {
        w = hero.clientWidth;
        stacked = getComputedStyle(paper).position === 'relative';
        const barHeight = document.querySelector('header').offsetHeight;
        const artTop = paper.offsetTop - (stacked ? 0 : paper.clientHeight / 2);
        const textTop = stacked ? 0 : intro.offsetTop - intro.offsetHeight / 2;
        const room = textTop - barHeight;
        const short = hero.offsetHeight < 500;
        size = stacked ? clamp(w / 580, 0.54, 1) : short ? 0.46 : clamp(Math.min(w / 1300, room / 105), 0.5, 1.16);
        const flightY = stacked ? artTop + paper.offsetHeight * 0.22 : barHeight + Math.max(21, room * 0.47);
        sky.style.top = flightY - 100 * size + 'px';
        fit(sky, air, 200 * size);
        waveHeight = surf.offsetHeight;
        h = Math.ceil(225 + waveHeight);
        fit(tide, sea, h);
    }

    function fly() {
        air.clearRect(0, 0, w, 200 * size);
        const path = w + size * 260;
        const x = ((0.2 * path + t * clamp(w / 10, 63, 180)) % path) - 100 * size;
        const yAt = (a) =>
            size *
            (100 +
                Math.sin((a * 9.4) / w + 0.9) * 17 +
                Math.cos((a * 5.5) / w) * 7 +
                (stacked ? 0 : 32 * clamp((a / w) * 4 - 1.8, 0, 1)));
        const angle = Math.atan((yAt(x + 2) - yAt(x - 2)) / 4);
        const tail = x - 47 * size;
        if (tail > 0) {
            const length = Math.min(w * 0.37, 305 * size);
            const line = air.createLinearGradient(tail - length, 0, tail, 0);
            line.addColorStop(0, day ? '#005caa00' : '#ebf6ff00');
            line.addColorStop(1, day ? '#0a609eba' : '#fff3cbbf');
            air.save();
            air.beginPath();
            air.strokeStyle = line;
            air.setLineDash([7 * size, 7 * size]);
            air.lineWidth = Math.max(1.5, 2 * size);
            air.lineCap = 'round';
            for (let i = 0; i <= length; i += 3) air.lineTo(tail - i, yAt(tail - i));
            air.stroke();
            air.restore();
        }
        air.save();
        air.translate(x, yAt(x));
        air.rotate(angle);
        air.scale(size, size);
        drawSeaplane(air, t, day);
        air.restore();
    }

    function dolphin(angle, scale, k) {
        sea.save();
        sea.rotate(angle);
        sea.scale(scale, scale);
        // The tail and flukes stroke independently of the arched back.
        sea.fillStyle = day ? '#103f6b' : '#62c5e1';
        sea.save();
        sea.translate(-29, 3);
        sea.rotate(0.32 * Math.sin(8 * k - 0.7));
        sea.beginPath();
        sea.moveTo(9, -8);
        sea.quadraticCurveTo(-6, 0, -14, 14);
        sea.quadraticCurveTo(-23, 11, -33, 17);
        sea.quadraticCurveTo(-25, 19, -17, 18);
        sea.quadraticCurveTo(-16, 26, -7, 28);
        sea.quadraticCurveTo(-7, 23, -11, 16);
        sea.quadraticCurveTo(-5, 7, 10, 4);
        sea.fill();
        sea.restore();
        sea.beginPath();
        sea.moveTo(-36, 10);
        sea.quadraticCurveTo(-28, -4, -12, -10);
        sea.quadraticCurveTo(-14, -17, -20, -20);
        sea.quadraticCurveTo(-5, -22, 3, -13);
        sea.bezierCurveTo(18, -15, 30, -12, 36, -3);
        sea.bezierCurveTo(38, -1, 50, 0, 48, 4);
        sea.quadraticCurveTo(47, 6, 34, 6);
        sea.quadraticCurveTo(24, 12, 3, 9);
        sea.quadraticCurveTo(-22, 3, -36, 10);
        sea.fill();
        sea.fillStyle = day ? '#7bd9e3' : '#e8f9eb';
        sea.beginPath();
        sea.moveTo(-23, 5);
        sea.quadraticCurveTo(6, 1, 34, 5);
        sea.quadraticCurveTo(22, 11, 4, 9);
        sea.quadraticCurveTo(-11, 5, -23, 5);
        sea.fill();
        sea.fillStyle = day ? '#0a345d' : '#2188b2';
        sea.beginPath();
        sea.moveTo(2, 2);
        sea.quadraticCurveTo(-2, 10, -11, 16);
        sea.quadraticCurveTo(3, 17, 12, 5);
        sea.fill();
        sea.fillStyle = day ? '#fff6d7' : '#113454';
        sea.beginPath();
        sea.arc(28, -2, 1.65, 0, Math.PI * 2);
        sea.fill();
        sea.restore();
    }

    const waveY = (x, n) =>
        h -
        waveHeight +
        11 +
        n * 15 +
        7 * Math.sin(x / (w * 0.065 + 17) + t * (1.45 - 0.17 * n) * (n === 1 ? -1 : 1) + n) +
        4 * Math.sin(x / (w * 0.032 + 11) - 1.68 * t + n * 2.5);

    function wave(layer, colour) {
        sea.beginPath();
        sea.moveTo(0, h);
        for (let x = 0; x < w + 5; x += 4) sea.lineTo(x, waveY(x, layer));
        sea.lineTo(w, h);
        sea.closePath();
        sea.fillStyle = colour;
        sea.fill();
    }

    function splash(cx, age, scale) {
        if (age < 0 || age > 0.68) return;
        sea.fillStyle = day ? '#1896bd' : '#88e8f6';
        sea.globalAlpha = Math.max(0, 1 - age / 0.68);
        for (let i = 0; i < 14; i++) {
            const dx = (i % 2 ? 1 : -1) * (30 + ((i * 17) % 94)) * age * scale;
            const dy = scale * (age * age * 341 - (106 + Math.sin(i * 5) * 42) * age);
            sea.beginPath();
            sea.ellipse(cx + dx, waveY(cx, 1) + dy, 2.4 * scale, 4.3 * scale, dx * 0.016, 0, Math.PI * 2);
            sea.fill();
        }
        sea.globalAlpha = 1;
    }

    function leap(centre, age, scale, dir) {
        const distance = Math.min(w * 0.41, 246 * scale);
        const k = age / 1.36;
        const height = scale * (stacked ? 70 : 90);
        const x = centre + (k - 0.5) * distance * dir;
        const y = h - waveHeight + 54 - 4 * k * (1 - k) * (height + 26);
        if (k >= 0 && k <= 1) {
            sea.save();
            sea.translate(x, y);
            sea.scale(dir, 1);
            dolphin(Math.atan2(4 * (2 * k - 1) * (height + 26), distance), scale, k);
            sea.restore();
        }
        splash(centre - dir * distance * 0.44, age - 0.04, scale);
        splash(centre + dir * distance * 0.44, age - 1.23, scale);
    }

    function jump(x) {
        const scale = clamp(w / 1000, 0.64, 1.04);
        const radius = Math.min(w * 0.22, 128 * scale);
        const centre = clamp(x, radius, w - radius),
            dir = x > w * 0.61 ? -1 : 1;
        jumps.push({ x: centre, born: t - (frozen ? 0.7 : 0), scale, dir });
        if (!frozen) jumps.push({ x: centre - dir * radius * 0.6, born: t + 0.49, scale: scale * 0.72, dir });
        if (jumps.length > 8) jumps.splice(0, jumps.length - 8);
    }

    function water() {
        sea.clearRect(0, 0, w, h);
        const pod = Math.floor((t + 7.5) / 10);
        if (!frozen && pod > lastPod && pod >= 1) {
            if (!jumps.length) jump(w * (stacked ? 0.47 : pod % 2 ? 0.35 : 0.46));
            lastPod = pod;
        }
        wave(0, day ? '#9cdeda' : '#176588');
        wave(1, day ? '#269fbe' : '#0a4c75');
        for (let i = jumps.length - 1; i >= 0; i--) {
            const j = jumps[i],
                age = t - j.born;
            if (age > 2) {
                jumps.splice(i, 1);
                continue;
            }
            leap(j.x, age, j.scale, j.dir);
        }
        wave(2, day ? '#084d80' : '#062c50');
        sea.lineCap = 'round';
        for (let i = 0; i < 25; i++) {
            const x = ((((i * 0.61803) % 1) * (w + 60) + t * 23) % (w + 60)) - 42;
            const layer = i % 2;
            sea.strokeStyle = layer ? '#e2ffffa8' : '#eafffda8';
            sea.lineWidth = 1.5;
            sea.beginPath();
            for (let j = 0; j < 29; j += 2) sea.lineTo(x + j, waveY(x + j, layer) + 4 + 1.8 * Math.sin(t + i));
            sea.stroke();
        }
    }

    surf.addEventListener('click', (event) => {
        jump(event.detail ? event.clientX - hero.getBoundingClientRect().left : w * 0.44);
        water();
    });

    return {
        resize,
        render(time, isDay, paused) {
            if (paused !== frozen) jumps.length = 0;
            t = time;
            day = isDay;
            frozen = paused;
            fly();
            water();
        }
    };
}
