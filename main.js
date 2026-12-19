/* ————————————————————————————————————————————————
   Saltmere — page behaviour
   Change the brand in one line below; everything on the page
   that carries the name reads it from here.
   ———————————————————————————————————————————————— */
import { createScene } from './scene.js';

const BRAND = 'Saltmere';
const TAGLINE = 'Field research, made readable.';

/* ——— brand, from the constant ——— */
document.querySelectorAll('[data-brand]').forEach((el) => { el.textContent = BRAND; });
document.title = `${BRAND} — a closer look at the coast`;
document.querySelectorAll('meta[name="description"]').forEach((m) => {
  m.setAttribute('content', `${BRAND}: tides, first blooms and the water between them. ${TAGLINE}`);
});

/* ——— hero: plate, scrubbed clip, blossom particles ——— */
const heroTrack = document.getElementById('heroTrack');
const film = document.getElementById('film');

/* pull the clip in as a blob so seeking works wherever the page is hosted */
if (film && film.dataset.src) {
  fetch(film.dataset.src)
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
    .then((blob) => {
      film.src = URL.createObjectURL(blob);
      film.addEventListener('loadeddata', () => { film.classList.add('is-ready'); scrub(); }, { once: true });
      film.load();
    })
    .catch(() => { /* the poster stays */ });
}

let scrubbing = false;
function scrub() {
  scrubbing = false;
  if (!heroTrack) return;
  const rect = heroTrack.getBoundingClientRect();
  const span = Math.max(1, rect.height - window.innerHeight);
  const p = Math.min(1, Math.max(0, -rect.top / span));
  if (film && film.duration && isFinite(film.duration)) {
    const t = Math.min(film.duration - 0.05, Math.max(0, p * film.duration));
    if (Math.abs(film.currentTime - t) > 0.03) {
      try { film.currentTime = t; } catch (e) {}
    }
  }
  if (heroTrack) heroTrack.style.setProperty('--p', p.toFixed(3));
}
window.addEventListener('scroll', () => {
  if (scrubbing) return;
  scrubbing = true;
  requestAnimationFrame(scrub);
}, { passive: true });
window.addEventListener('resize', scrub);

const canvas = document.getElementById('scene');
const scene = createScene(canvas);
if (!scene) document.body.classList.add('no-scene');

if (scene) {
  const hero = document.querySelector('.hero');
  const heroVisible = () => hero.getBoundingClientRect().bottom > 80;

  let queued = false;
  let lastX = 0, lastY = 0;
  window.addEventListener('pointermove', (e) => {
    lastX = e.clientX; lastY = e.clientY;
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (lastX < r.left || lastX > r.right || lastY < r.top || lastY > r.bottom) {
        scene.clearPointer();
        return;
      }
      scene.setPointer(((lastX - r.left) / r.width) * 2 - 1, -(((lastY - r.top) / r.height) * 2 - 1));
    });
  }, { passive: true });

  window.addEventListener('pointerdown', () => scene.poke(), { passive: true });
  window.addEventListener('pointerleave', () => scene.clearPointer());

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      scene.setActive(heroVisible());
    });
  }, { passive: true });
}

scrub();

/* ——— nav ——— */
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 32);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

/* ——— reveal on scroll ——— */
const items = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.04 });
  items.forEach((el) => io.observe(el));
} else {
  items.forEach((el) => el.classList.add('is-in'));
}

/* ——— tidal gauge ticks in the hero card ——— */
(function gauge() {
  const svg = document.getElementById('gauge');
  if (!svg) return;
  const cx = 60, cy = 30, r0 = 12, r1 = 27;
  let d = '';
  for (let i = 0; i <= 26; i++) {
    const a = Math.PI + (i / 26) * Math.PI;
    const long = i % 4 === 0;
    const x1 = cx + Math.cos(a) * r0;
    const y1 = cy + Math.sin(a) * r0;
    const x2 = cx + Math.cos(a) * (long ? r1 : r1 - 5);
    const y2 = cy + Math.sin(a) * (long ? r1 : r1 - 5);
    d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  svg.innerHTML = `<path d="${d}" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>`;
})();

/* ——— contour map, drawn from a noise field ——— */
(function terrain() {
  const svg = document.getElementById('terrain');
  if (!svg) return;

  const W = 520, H = 420, GX = 78, GY = 62;
  const rnd = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const grid = [];
  for (let i = 0; i < 24; i++) grid.push(rnd());

  const noise = (x, y) => {
    const sample = (gx, gy) => {
      const i = ((gx * 7 + gy * 13) % 24 + 24) % 24;
      return grid[i];
    };
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (t) => t * t * (3 - 2 * t);
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let o = 0; o < 3; o++) {
      const px = x * freq, py = y * freq;
      const gx = Math.floor(px), gy = Math.floor(py);
      const tx = smooth(px - gx), ty = smooth(py - gy);
      const v = lerp(
        lerp(sample(gx, gy), sample(gx + 1, gy), tx),
        lerp(sample(gx, gy + 1), sample(gx + 1, gy + 1), tx),
        ty
      );
      sum += v * amp; norm += amp; amp *= 0.5; freq *= 2.1;
    }
    return sum / norm;
  };

  const edgeAt = (ny) => 0.36 + 0.09 * Math.sin(ny * 5.4 + 0.8) + 0.045 * Math.sin(ny * 12.1) - 0.05 * Math.cos(ny * 3.1);
  const coast = (nx, ny) => edgeAt(ny) - nx;
  const field = (nx, ny) => {
    const inside = coast(nx, ny);
    const ridge = noise(nx * 2.6, ny * 2.6);
    return inside > 0 ? inside * 0.9 + ridge * 0.5 : inside * 1.4;
  };

  const xs = (i) => (i / GX) * W;
  const ys = (j) => (j / GY) * H;

  let paths = '';
  const LEVELS = 16;
  for (let l = 0; l < LEVELS; l++) {
    const t = 0.02 + (l / LEVELS) * 0.46;
    let d = '';
    for (let i = 0; i < GX; i++) {
      for (let j = 0; j < GY; j++) {
        const x0 = i / GX, x1 = (i + 1) / GX;
        const y0 = j / GY, y1 = (j + 1) / GY;
        const a = field(x0, y0), b = field(x1, y0), c = field(x1, y1), e = field(x0, y1);
        const idx = (a > t ? 8 : 0) | (b > t ? 4 : 0) | (c > t ? 2 : 0) | (e > t ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const ix = (u, v, va, vb) => u + (v - u) * ((t - va) / (vb - va));
        const pTop = [ix(xs(i), xs(i + 1), a, b), ys(j)];
        const pRight = [xs(i + 1), ix(ys(j), ys(j + 1), b, c)];
        const pBottom = [ix(xs(i), xs(i + 1), e, c), ys(j + 1)];
        const pLeft = [xs(i), ix(ys(j), ys(j + 1), a, e)];
        const seg = (p, q) => { d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`; };
        switch (idx) {
          case 1: case 14: seg(pLeft, pBottom); break;
          case 2: case 13: seg(pBottom, pRight); break;
          case 3: case 12: seg(pLeft, pRight); break;
          case 4: case 11: seg(pTop, pRight); break;
          case 6: case 9: seg(pTop, pBottom); break;
          case 7: case 8: seg(pLeft, pTop); break;
          case 5: seg(pLeft, pTop); seg(pBottom, pRight); break;
          case 10: seg(pTop, pRight); seg(pLeft, pBottom); break;
        }
      }
    }
    const alpha = 0.26 + (1 - l / LEVELS) * 0.44;
    const w = l % 5 === 0 ? 1.1 : 0.65;
    paths += `<path d="${d}" fill="none" stroke="rgba(158,192,255,${alpha.toFixed(2)})" stroke-width="${w}" stroke-linecap="round"/>`;
  }

  // land polygon: the coast edge sampled down the frame
  let landD = 'M0 0';
  for (let j = 0; j <= GY * 2; j++) {
    const ny = j / (GY * 2);
    landD += `L${(edgeAt(ny) * W).toFixed(1)} ${(ny * H).toFixed(1)}`;
  }
  landD += `L0 ${H}Z`;

  svg.innerHTML = `
    <defs>
      <radialGradient id="mapglow" cx="24%" cy="20%" r="86%">
        <stop offset="0%" stop-color="#33488f" stop-opacity=".9"/>
        <stop offset="58%" stop-color="#16224a" stop-opacity=".55"/>
        <stop offset="100%" stop-color="#080d18" stop-opacity=".25"/>
      </radialGradient>
      <linearGradient id="landg" x1="0" y1="0" x2="0.45" y2="1">
        <stop offset="0%" stop-color="#6678c4" stop-opacity=".95"/>
        <stop offset="55%" stop-color="#3b4a90" stop-opacity=".92"/>
        <stop offset="100%" stop-color="#1a2450" stop-opacity=".88"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#mapglow)"/>
    <path d="${landD}" fill="url(#landg)" opacity=".72"/>
    <path d="${landD}" fill="none" stroke="rgba(178,206,255,.4)" stroke-width="1.2"/>
    <g>${paths}</g>
    <g stroke="rgba(158,192,255,.14)" stroke-width=".6">
      <path d="M0 ${H * 0.5}h${W}M${W * 0.5} 0v${H}"/>
    </g>
  `;
})();
