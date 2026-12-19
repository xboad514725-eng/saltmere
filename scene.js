/* ————————————————————————————————————————————————
   Saltmere — blossom particle layer
   The photographic plate carries the scene; this layer adds the
   glowing blossoms over the tree in the plate and lets them scatter
   away from the cursor and spring back. Nothing here is an image
   asset: the sprites are drawn to canvases at runtime.
   ———————————————————————————————————————————————— */
import * as THREE from 'three';

/* the tree in the plate, as fractions of the image */
const CROWN = { x: 0.655, y: 0.423, rx: 0.112, ry: 0.086 };
const PLATE = { w: 1344, h: 756 };
const posXFrac = () => (window.innerWidth <= 720 ? 0.70 : 0.58); // must match object-position in styles.css
const CROWN_COUNT = 540;
const DRIFT_COUNT = 44;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function glowTexture() {
  const [c, x] = canvas2d(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(226,240,255,.92)');
  g.addColorStop(0.45, 'rgba(150,196,255,.34)');
  g.addColorStop(1, 'rgba(120,170,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function blossomTexture() {
  const S = 128;
  const [c, x] = canvas2d(S, S);
  const rand = mulberry32(19);
  x.translate(S / 2, S / 2);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + rand() * 0.4;
    x.save();
    x.rotate(a);
    const g = x.createRadialGradient(0, -S * 0.19, 1, 0, -S * 0.19, S * 0.24);
    g.addColorStop(0, 'rgba(255,255,255,.98)');
    g.addColorStop(0.55, 'rgba(206,229,255,.72)');
    g.addColorStop(1, 'rgba(150,190,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(0, -S * 0.19, S * 0.115, S * 0.20, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }
  const core = x.createRadialGradient(0, 0, 0, 0, 0, S * 0.16);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(1, 'rgba(210,232,255,0)');
  x.fillStyle = core;
  x.beginPath();
  x.arc(0, 0, S * 0.16, 0, Math.PI * 2);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createScene(canvas) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.setClearAlpha(0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -10, 10);

  const rand = mulberry32(7);
  const N = CROWN_COUNT + DRIFT_COUNT;
  const imgX = new Float32Array(N);
  const imgY = new Float32Array(N);
  const posX = new Float32Array(N);
  const posY = new Float32Array(N);
  const homeX = new Float32Array(N);
  const homeY = new Float32Array(N);
  const velX = new Float32Array(N);
  const velY = new Float32Array(N);
  const phase = new Float32Array(N);
  const bright = new Float32Array(N);

  /* crown: a fan of blossoms around the photographed tree */
  for (let i = 0; i < CROWN_COUNT; i++) {
    const ang = rand() * Math.PI * 2;
    const rr = Math.pow(rand(), 0.55);
    const spread = 0.88 + rand() * 0.34;
    imgX[i] = CROWN.x + Math.cos(ang) * CROWN.rx * rr * spread;
    imgY[i] = CROWN.y + Math.sin(ang) * CROWN.ry * rr * spread * 0.92;
    phase[i] = rand() * Math.PI * 2;
    bright[i] = 0.55 + rand() * 0.45;
  }
  /* a few loose petals drifting over the water */
  for (let i = CROWN_COUNT; i < N; i++) {
    imgX[i] = 0.42 + rand() * 0.44;
    imgY[i] = 0.36 + rand() * 0.4;
    phase[i] = rand() * Math.PI * 2;
    bright[i] = 0.3 + rand() * 0.4;
  }

  const positions = new Float32Array(N * 3);
  const colors = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const halo = new THREE.Points(geo, new THREE.PointsMaterial({
    map: glowTexture(), size: 26, sizeAttenuation: false, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, opacity: 0.22
  }));
  const core = new THREE.Points(geo, new THREE.PointsMaterial({
    map: blossomTexture(), size: 6.5, sizeAttenuation: false, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, opacity: 0.95
  }));
  halo.frustumCulled = false;
  core.frustumCulled = false;
  scene.add(halo, core);

  let W = 1, H = 1, scale = 1, ox = 0, oy = 0;
  let pointerX = -1e5, pointerY = -1e5, pointerOn = false;
  let burst = 0;
  let active = true;
  let raf = 0;
  let last = performance.now();

  function project() {
    const mobile = window.innerWidth <= 720;
    const stageH = mobile ? H * 1.04 : H;
    const stageTop = mobile ? H * 0.06 : 0;
    const s = Math.max(W / PLATE.w, stageH / PLATE.h);
    scale = s;
    ox = (W - PLATE.w * s) * posXFrac();
    oy = stageTop + (stageH - PLATE.h * s) * 0.5;
    for (let i = 0; i < N; i++) {
      homeX[i] = imgX[i] * PLATE.w * s + ox;
      homeY[i] = imgY[i] * PLATE.h * s + oy;
      if (!posX[i]) { posX[i] = homeX[i]; posY[i] = homeY[i]; }
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.left = 0; camera.right = W; camera.top = 0; camera.bottom = H;
    camera.updateProjectionMatrix();
    project();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!active) return;

    burst = Math.max(0, burst - dt * 1.4);
    const t = now / 1000;
    const R = Math.min(W, H) * 0.19;
    const R2 = R * R;

    for (let i = 0; i < N; i++) {
      const isDrift = i >= CROWN_COUNT;
      let hx = homeX[i];
      let hy = homeY[i];

      if (isDrift) {
        const sway = Math.sin(t * 0.5 + phase[i]) * 14;
        hy += ((t * 9 + phase[i] * 40) % (H * 0.4));
        hx += sway;
      }

      if (pointerOn) {
        const dx = posX[i] - pointerX;
        const dy = posY[i] - pointerY;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1;
          const f = 1 - d / R;
          const push = f * f * (260 + burst * 900) * dt;
          velX[i] += (dx / d) * push;
          velY[i] += (dy / d) * push;
        }
      }

      velX[i] += (hx - posX[i]) * 5.4 * dt;
      velY[i] += (hy - posY[i]) * 5.4 * dt;
      const damp = Math.pow(0.0016, dt);
      velX[i] *= damp;
      velY[i] *= damp;
      posX[i] += velX[i] * dt;
      posY[i] += velY[i] * dt;

      const k = i * 3;
      positions[k] = posX[i];
      positions[k + 1] = posY[i];
      positions[k + 2] = 0;

      const twinkle = 0.62 + 0.38 * Math.sin(t * 1.7 + phase[i] * 2.1);
      const b = bright[i] * twinkle * (isDrift ? 0.7 : 1);
      colors[k] = 0.80 * b;
      colors[k + 1] = 0.90 * b;
      colors[k + 2] = 1.0 * b;
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(frame);

  return {
    setPointer(nx, ny) {
      pointerOn = true;
      pointerX = (nx * 0.5 + 0.5) * W;
      pointerY = (-ny * 0.5 + 0.5) * H;
    },
    clearPointer() {
      pointerOn = false;
    },
    poke() {
      burst = 1;
    },
    setActive(v) {
      active = !!v;
    },
    resize
  };
}
