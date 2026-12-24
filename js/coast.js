import { coastMotion } from './coast-motion.js';

const tau = Math.PI * 2;

// Vector sails and gulls travel in the screenprint's own coordinates.
export function createCoast(hero) {
    const paper = hero.querySelector('.print');
    const canvas = paper.querySelector('#regatta');
    const ctx = canvas.getContext('2d');
    const motion = coastMotion(hero, paper);
    const fleet = [];
    let time = 0;
    let last = 0;
    let frame;
    let visible = false;
    let paused = true;
    let day = document.documentElement.dataset.theme !== 'dark';
    let boats = 0;
    const inks = ['#ffc536', '#b5eeea', '#f38a31', '#f8ebbd'];

    function boat(x, y, scale, tint) {
        ctx.save();
        ctx.translate(x, y + 5.3 * Math.sin(time * 2.8 + scale * 12));
        ctx.scale(scale, scale);
        ctx.strokeStyle = '#fff8df';
        ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
            const travel = (time * 1.1 + i * 0.25) % 1;
            ctx.globalAlpha = 0.9 - travel * 0.8;
            ctx.lineWidth = 3.5 * (1 - travel * 0.7);
            const px = -23 - 132 * travel;
            ctx.beginPath();
            ctx.moveTo(px, travel * 18 + Math.cos(time * 4 + i) * 4);
            ctx.quadraticCurveTo(px + 12, travel * 9 - 4, px + 26, travel * 10);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.rotate(0.085 * Math.sin(time * 2.2 + x * 0.004));
        ctx.fillStyle = '#123056';
        ctx.beginPath();
        ctx.moveTo(-48, -7);
        ctx.lineTo(52, -11);
        ctx.lineTo(39, 4);
        ctx.lineTo(-37, 4);
        ctx.fill();
        ctx.fillStyle = '#f8ecd0';
        ctx.fillRect(-41, -10, 78, 3);
        ctx.fillStyle = '#193a5f';
        ctx.fillRect(-2, -108, 2.5, 100);
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.moveTo(-3, -108);
        ctx.lineTo(-24, -103 + 2 * Math.sin(time * 5));
        ctx.lineTo(-3, -99);
        ctx.fill();
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath();
        ctx.moveTo(-6, -98);
        ctx.quadraticCurveTo(-36, -55, -38, -17);
        ctx.lineTo(-6, -14);
        ctx.fill();
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.moveTo(3, -85);
        ctx.lineTo(44, -16);
        ctx.quadraticCurveTo(23, -19, 3, -14);
        ctx.fill();
        ctx.restore();
        for (let i = 0; i < 6; i++) {
            const w = scale * (84 - 12 * i);
            ctx.globalAlpha = 0.54 - i * 0.08;
            ctx.fillStyle = i % 2 ? tint : '#ffecc5';
            ctx.fillRect(x - w / 2 + 5 * Math.sin(time * 3 + i), y + scale * (8 + 6 * i), w, scale * 2.7);
        }
        ctx.globalAlpha = 1;
    }

    function gull(x, y, s, n) {
        const wing = Math.sin(time * 4 + n);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.rotate(Math.sin(time + n) * 0.18);
        ctx.beginPath();
        ctx.moveTo(-31, -16 * wing);
        ctx.quadraticCurveTo(-14, -12, 0, 0);
        ctx.quadraticCurveTo(14, -12, 31, -16 * wing);
        ctx.quadraticCurveTo(12, -7, 0, 6);
        ctx.quadraticCurveTo(-10, -7, -31, -11 * wing);
        ctx.fillStyle = day ? '#123459' : '#061f40';
        ctx.fill();
        ctx.restore();
    }

    function skyDetails() {
        if (day) {
            ctx.save();
            ctx.translate(525, 260);
            ctx.rotate(time * 0.105);
            ctx.fillStyle = '#ffdc68';
            for (let i = 0; i < 24; i++) {
                const length = (i % 2 ? 18 : 39) + 8 * Math.sin(time * 2.4 + i * 0.85);
                ctx.beginPath();
                ctx.moveTo(-4, -180);
                ctx.lineTo(0, -180 - length);
                ctx.lineTo(4, -180);
                ctx.fill();
                ctx.rotate(tau / 24);
            }
            ctx.restore();
        } else {
            const streak = (time + 1) % 5;
            if (streak < 1.6) {
                ctx.save();
                ctx.translate(925 - 392 * streak, 43 + 177 * streak);
                const fade = ctx.createLinearGradient(0, 0, 108, -48);
                fade.addColorStop(0, '#fff6bf');
                fade.addColorStop(1, '#fbffd600');
                ctx.fillStyle = fade;
                ctx.beginPath();
                ctx.moveTo(0, -3);
                ctx.lineTo(108, -48);
                ctx.lineTo(0, 4);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, tau);
                ctx.fill();
                ctx.restore();
            }
        }
        ctx.fillStyle = day ? '#fff5d9dc' : '#98bdd48a';
        for (let i = 0; i < 3; i++) {
            const x = ((time * (18 + 10 * i) + i * 567 + 40) % 1550) - 250;
            const y = [286, 180, 348][i];
            ctx.beginPath();
            ctx.moveTo(x - 148, y + 5);
            ctx.quadraticCurveTo(x - 45, y + 1, x + 18, y - 5);
            ctx.quadraticCurveTo(x + 63, y - 12, x + 159, y + 3);
            ctx.quadraticCurveTo(x + 55, y + 1, x - 23, y + 6);
            ctx.fill();
        }
    }

    function wake(item) {
        const age = time - item.born;
        if (age > 1.1) return;
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.strokeStyle = '#fff9e9';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - age / 1.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 60 + 105 * age, 7 + 26 * age, 0, 0, tau);
        ctx.stroke();
        ctx.fillStyle = '#fffaf1';
        if (age < 0.64)
            for (let i = 0; i < 17; i++) {
                const a = ((i * 113) % 210) + 65;
                ctx.beginPath();
                ctx.arc((i % 2 ? 1 : -1) * (18 + age * a), age * (440 * age - a), 4, 0, tau);
                ctx.fill();
            }
        ctx.restore();
    }

    function paint() {
        ctx.clearRect(0, 0, 1000, 1250);
        motion.render(time, day, paused);
        if (!day) {
            const shade = ctx.createLinearGradient(0, 0, 0, 1250);
            shade.addColorStop(0, '#072457c7');
            shade.addColorStop(0.55, '#12305e40');
            shade.addColorStop(1, '#002d5770');
            ctx.fillStyle = shade;
            ctx.fillRect(0, 0, 1000, 1250);
            ctx.fillStyle = '#fff1c6';
            ctx.beginPath();
            ctx.arc(525, 260, 165, 0, tau);
            ctx.fill();
            for (let i = 0; i < 53; i++) {
                const x = (i * 137) % 1000,
                    y = (i * 281) % 400;
                if (Math.hypot(x - 525, y - 260) < 171) continue;
                ctx.globalAlpha = 0.6 + 0.33 * Math.cos(time * 1.8 + i);
                ctx.fillRect(x, y, 4, 4);
            }
            ctx.globalAlpha = 1;
        }
        skyDetails();
        for (let i = 0; i < 36; i++) {
            const x = 35 + 930 * ((i * 0.634) % 1),
                y = 855 + ((i * 47) % 319);
            ctx.fillStyle = '#fff9d9';
            ctx.globalAlpha = 0.18 + 0.54 * (0.5 + 0.5 * Math.sin(time * 2.1 + i)) ** 4;
            ctx.fillRect(x + 32 * Math.sin(time * 1.55 + i), y, 10 + ((i * 31) % 63), 3.2);
            if (i % 4 === 0) {
                ctx.save();
                ctx.translate(x, y);
                const s = 5 + 9 * Math.cos(time * 3 + i);
                ctx.beginPath();
                ctx.moveTo(0, -s);
                ctx.lineTo(3, -2);
                ctx.lineTo(s, 0);
                ctx.lineTo(3, 2);
                ctx.lineTo(0, s);
                ctx.lineTo(-3, 2);
                ctx.lineTo(-s, 0);
                ctx.lineTo(-3, -2);
                ctx.fill();
                ctx.restore();
            }
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < 4; i++) {
            const x = ((time * 98 + 498) % 1450) - 300 + 91 * i;
            gull(x, 296 + [33, -14, 15, -38][i] + 29 * Math.sin(time * 1.15 + i), [0.89, 1.2, 0.81, 0.68][i], i);
        }
        boat(((time * 58 + 291) % 1180) - 85, 915, 0.81, '#fdf0d2');
        boat(((time * 77 + 670) % 1180) - 85, 995, 1.37, '#ffbc2d');
        for (let i = fleet.length - 1; i >= 0; i--) {
            const item = fleet[i],
                x = item.x + (time - item.born) * 104;
            if (x > 1140) {
                fleet.splice(i, 1);
                continue;
            }
            if (!paused) wake(item);
            boat(x, item.y, item.size, item.tint);
        }
    }

    function update(now) {
        // Keep the shared clock near 30 fps and skip catch-up jumps after a long frame.
        if (now - last >= 32) {
            time += Math.min(0.07, (now - last) / 1000);
            last = now;
            paint();
        }
        frame = requestAnimationFrame(update);
    }

    function sync() {
        cancelAnimationFrame(frame);
        paint();
        if (!paused && visible && !document.hidden) {
            last = performance.now();
            frame = requestAnimationFrame(update);
        }
    }

    function resize() {
        motion.resize();
        // Size the backing store from the poster so it can't amplify its own dimensions.
        canvas.width = Math.ceil(paper.clientWidth * Math.min(devicePixelRatio, 2));
        canvas.height = Math.ceil(canvas.width * 1250 / 1000);
        ctx.setTransform(canvas.width / 1000, 0, 0, canvas.height / 1250, 0, 0);
        paint();
    }

    resize();
    const sizes = new ResizeObserver(resize);
    for (const element of [paper, hero, hero.querySelector('.intro')]) sizes.observe(element);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
    }).observe(hero);
    document.addEventListener('visibilitychange', sync);

    paper.querySelector('.sky').addEventListener('click', (e) => {
        const rect = paper.getBoundingClientRect();
        const x = e.detail ? (e.clientX - rect.left) / rect.width : 0.24;
        fleet.push({
            x: (x > 0.82 ? 0.24 : Math.max(0.16, Math.min(0.68, x))) * 1000,
            y: 1060 - (boats % 4) * 53,
            born: time,
            size: 1.1 - (boats % 4) * 0.1,
            tint: inks[boats % 4]
        });
        if (fleet.length > 5) fleet.shift();
        boats++;
        paint();
    });

    return {
        setPaused(value) {
            paused = value;
            sync();
        },
        setDay(value) {
            day = value;
            paint();
        }
    };
}
