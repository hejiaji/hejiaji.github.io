import { createCoast } from './coast.js';

const root = document.documentElement;
const header = document.querySelector('header');
const hero = document.querySelector('.hero');
const menu = document.getElementById('menuBtn');
const theme = document.getElementById('themeBtn');
const motion = document.getElementById('motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coast = createCoast(hero);
let paused = reducedMotion.matches;
let chinese = false;
try { chinese = localStorage.getItem('lang') === 'zh'; } catch { /* Private mode */ }

function save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Keep the choice for this visit. */ }
}

const text = [...document.querySelectorAll('[data-zh]')].map(el => [el, el.textContent]);
const labels = [...document.querySelectorAll('[data-zh-label]')].map(el => [el, el.ariaLabel]);
function updateControls() {
    const day = root.dataset.theme === 'light';
    theme.ariaLabel = chinese ? (day ? '切换到夜晚' : '切换到白天') : (day ? 'Switch to nighttime' : 'Switch to daytime');
    motion.ariaLabel = chinese ? (paused ? '播放动画' : '暂停动画') : (paused ? 'Play animation' : 'Pause animation');
    theme.title = theme.ariaLabel;
    motion.title = motion.ariaLabel;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
}

function translate() {
    root.lang = chinese ? 'zh-CN' : 'en';
    for (const [el, english] of text) el.textContent = chinese ? el.dataset.zh : english;
    for (const [el, english] of labels) el.ariaLabel = chinese ? el.dataset.zhLabel : english;
    for (const action of hero.querySelectorAll('.sky, .surf')) action.title = action.ariaLabel;
    updateControls();
}
translate();
document.getElementById('langBtn').addEventListener('click', () => {
    chinese = !chinese;
    translate();
    save('lang', chinese ? 'zh' : 'en');
});
theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    save('theme', root.dataset.theme);
    updateControls();
    coast.setDay(root.dataset.theme === 'light');
});

function setMenu(open) {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', event => {
    const open = !header.classList.contains('open');
    setMenu(open);
    if (open && event.detail === 0) header.querySelector('nav a').focus();
});
document.addEventListener('click', e => {
    if (!menu.contains(e.target) && !e.target.closest('#langBtn, #themeBtn')) setMenu(false);
});
header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false);
});
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
        setMenu(false);
        menu.focus();
    }
});
matchMedia('(max-width: 825px)').addEventListener('change', () => setMenu(false));

const clock = document.getElementById('clock');
const sydney = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Australia/Sydney', hour: '2-digit', minute: '2-digit', second: '2-digit'
});
document.getElementById('yr').textContent = new Date().getFullYear();
function tick() {
    const local = sydney.format(new Date());
    clock.textContent = paused ? local.slice(0, 5) : local;
}
tick();
setInterval(() => {
    if (!document.hidden && scrollY < hero.offsetHeight) tick();
}, 1000);

const links = [...document.querySelectorAll('nav a')];
const sections = links.map(link => document.querySelector(link.hash));
let selected = -1;
let scheduled = false;
function onScroll() {
    scheduled = false;
    const y = Math.max(0, scrollY);
    const progress = paused ? 0 : Math.min(hero.offsetHeight, y);
    let index = -1;
    sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= innerHeight * .42) index = i;
    });
    if (y + innerHeight >= root.scrollHeight - 2) index = links.length - 1;
    if (selected !== index) {
        links[selected]?.removeAttribute('aria-current');
        links[index]?.setAttribute('aria-current', 'location');
        selected = index;
    }
    header.classList.toggle('pinned', y > 35);
    hero.style.setProperty('--text-drift', progress * .08 + 'px');
}
function scheduleScroll() {
    if (!scheduled) requestAnimationFrame(onScroll);
    scheduled = true;
}
window.addEventListener('scroll', scheduleScroll, { passive:true });
window.addEventListener('resize', scheduleScroll);
const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
        if (isIntersecting) {
            target.classList.remove('waiting');
            reveal.unobserve(target);
        }
    }
});
if (!paused) {
    for (const section of sections) {
        section.classList.add('waiting');
        reveal.observe(section);
    }
}

function syncMotion() {
    root.toggleAttribute('data-paused', paused);
    root.toggleAttribute('data-playing', !paused);
    if (paused) {
        for (const section of sections) section.classList.remove('waiting');
    }
    updateControls();
    tick();
    onScroll();
    coast.setPaused(paused);
}
motion.addEventListener('click', () => {
    paused = !paused;
    syncMotion();
});
reducedMotion.addEventListener('change', e => {
    paused = e.matches;
    syncMotion();
});
syncMotion();

const portrait = document.querySelector('.portrait');
portrait.addEventListener('click', () => {
    portrait.setAttribute('aria-pressed', String(portrait.getAttribute('aria-pressed') !== 'true'));
});

const copy = document.getElementById('copy-email');
const email = document.querySelector('.email a');
const feedback = document.getElementById('feedback');
let reset;
copy.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
        await navigator.clipboard.writeText(email.textContent.trim());
        copy.classList.add('copied');
        feedback.textContent = chinese ? '已复制邮箱地址' : 'Email copied';
    } catch {
        const range = document.createRange();
        range.selectNodeContents(email);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        feedback.textContent = chinese ? '已选中邮箱地址，请手动复制' : 'Email selected for copying';
    }
    reset = setTimeout(() => {
        feedback.textContent = '';
        copy.classList.remove('copied');
    }, 2200);
});
