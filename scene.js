/* ————————————————————————————————————————————————
   Saltmere — hero scene
   A misty conifer forest at night, god rays, and a tree of
   blue blossoms that scatters into particles under the cursor.
   Everything here is generated in code: no models, textures,
   images or footage. The only dependency is three.js itself.
   ———————————————————————————————————————————————— */
import * as THREE from 'three';

/* small deterministic random so the tree is the same every load */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ————— procedural textures ————— */

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function backdropTexture() {
  const W = 2048, H = 1280;
  const [c, x] = canvas2d(W, H);
  const rand = mulberry32(21);

  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0.00, '#0a1219');
  sky.addColorStop(0.30, '#12202a');
  sky.addColorStop(0.52, '#101c25');
  sky.addColorStop(0.72, '#0a1219');
  sky.addColorStop(1.00, '#05080b');
  x.fillStyle = sky;
  x.fillRect(0, 0, W, H);

  const haze = x.createRadialGradient(W * 0.20, -H * 0.05, 0, W * 0.20, -H * 0.05, H * 0.9);
  haze.addColorStop(0, 'rgba(186,210,228,0.40)');
  haze.addColorStop(0.35, 'rgba(112,146,170,0.14)');
  haze.addColorStop(1, 'rgba(10,16,22,0)');
  x.fillStyle = haze;
  x.fillRect(0, 0, W, H);

  const fir = (px, baseY, height, width, color) => {
    x.fillStyle = color;
    const tiers = 14;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const y = baseY - height * (0.10 + t * 0.88);
      const w = width * (1 - t * 0.92) * (0.7 + rand() * 0.3);
      const h = height * 0.13;
      x.beginPath();
      x.moveTo(px, y - h);
      x.lineTo(px + w * 0.5, y);
      x.lineTo(px - w * 0.5, y);
      x.closePath();
      x.fill();
      for (let k = 0; k < 2; k++) {
        const sx = px + (rand() - 0.5) * w * 0.9;
        x.beginPath();
        x.moveTo(sx, y - h * 0.15);
        x.lineTo(sx + (rand() - 0.5) * w * 0.8, y + h * (0.5 + rand() * 0.6));
        x.lineTo(sx + (rand() - 0.5) * w * 0.6, y + h * 0.2);
        x.closePath();
        x.fill();
      }
    }
    x.fillRect(px - width * 0.028, baseY - height * 0.14, width * 0.056, height * 0.14);
  };

  const layers = [
    { n: 46, hMin: 0.14, hMax: 0.24, w: 0.055, color: '#1b2833', y: 0.80, haze: 0.42 },
    { n: 40, hMin: 0.20, hMax: 0.34, w: 0.070, color: '#111b24', y: 0.85, haze: 0.26 },
    { n: 30, hMin: 0.28, hMax: 0.50, w: 0.090, color: '#0c151d', y: 0.90, haze: 0.16 },
    { n: 20, hMin: 0.42, hMax: 0.72, w: 0.115, color: '#060b11', y: 0.96, haze: 0.0 }
  ];
  layers.forEach((L) => {
    for (let i = 0; i < L.n; i++) {
      const px = rand() * W;
      const h = H * (L.hMin + rand() * (L.hMax - L.hMin));
      fir(px, H * L.y, h, W * L.w * (0.65 + rand() * 0.7), L.color);
    }
    if (L.haze > 0) {
      const g = x.createLinearGradient(0, H * 0.45, 0, H);
      g.addColorStop(0, 'rgba(150,182,204,0)');
      g.addColorStop(1, 'rgba(150,182,204,' + L.haze * 0.18 + ')');
      x.fillStyle = g;
      x.fillRect(0, H * 0.45, W, H * 0.55);
    }
  });

  for (let i = 0; i < 34; i++) {
    const cx = rand() * W;
    const cy = H * (0.58 + rand() * 0.40);
    const r = 150 + rand() * 420;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(168,196,214,' + (0.03 + rand() * 0.06).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(168,196,214,0)');
    x.fillStyle = g;
    x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  const ridge = x.createLinearGradient(0, H * 0.88, 0, H);
  ridge.addColorStop(0, 'rgba(4,7,10,0)');
  ridge.addColorStop(1, 'rgba(3,5,8,0.95)');
  x.fillStyle = ridge;
  x.fillRect(0, H * 0.88, W, H * 0.12);

  const vig = x.createRadialGradient(W * 0.5, H * 0.46, H * 0.20, W * 0.5, H * 0.5, H * 0.98);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,4,6,0.9)');
  x.fillStyle = vig;
  x.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function glowTexture() {
  const [c, x] = canvas2d(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(200,220,255,0.55)');
  g.addColorStop(0.6, 'rgba(120,160,255,0.14)');
  g.addColorStop(1, 'rgba(60,90,200,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function petalTexture() {
  const S = 256;
  const [c, x] = canvas2d(S, S);
  const rand = mulberry32(5);
  const petal = (cx, cy, r, rot, hue) => {
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    const g = x.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    g.addColorStop(0, hue[0]);
    g.addColorStop(0.55, hue[1]);
    g.addColorStop(1, hue[2]);
    x.fillStyle = g;
    for (let p = 0; p < 5; p++) {
      x.save();
      x.rotate((p / 5) * Math.PI * 2 + rot * 0.2);
      x.beginPath();
      x.ellipse(0, -r * 0.62, r * 0.34, r * 0.66, 0, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
    x.beginPath();
    x.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    x.fillStyle = 'rgba(226,236,255,0.85)';
    x.fill();
    x.restore();
  };
  const hues = [
    ['rgba(196,214,255,0.98)', 'rgba(112,142,232,0.95)', 'rgba(44,60,140,0.0)'],
    ['rgba(168,192,255,0.95)', 'rgba(84,112,206,0.92)', 'rgba(30,44,110,0.0)'],
    ['rgba(214,226,255,0.98)', 'rgba(130,158,240,0.9)', 'rgba(56,74,160,0.0)']
  ];
  for (let i = 0; i < 7; i++) {
    const cx = 40 + rand() * (S - 80);
    const cy = 40 + rand() * (S - 80);
    const r = 26 + rand() * 26;
    petal(cx, cy, r, rand() * 6.28, hues[i % hues.length]);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function mistTexture() {
  const S = 256;
  const [c, x] = canvas2d(S, S);
  const rand = mulberry32(9);
  for (let i = 0; i < 26; i++) {
    const cx = rand() * S, cy = rand() * S, r = 30 + rand() * 90;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(196,216,232,' + (0.05 + rand() * 0.07).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(196,216,232,0)');
    x.fillStyle = g;
    x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  return new THREE.CanvasTexture(c);
}

function streakTexture() {
  const [c, x] = canvas2d(128, 512);
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, 'rgba(214,232,255,0.55)');
  g.addColorStop(0.45, 'rgba(178,206,240,0.16)');
  g.addColorStop(1, 'rgba(150,180,220,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 512);
  // soften the edges across the width
  const side = x.createLinearGradient(0, 0, 128, 0);
  side.addColorStop(0, 'rgba(0,0,0,1)');
  side.addColorStop(0.4, 'rgba(0,0,0,0)');
  side.addColorStop(0.6, 'rgba(0,0,0,0)');
  side.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = side;
  x.fillRect(0, 0, 128, 512);
  return new THREE.CanvasTexture(c);
}

/* ————— the scene ————— */

export function createScene(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.setClearColor(0x05080b, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080f16, 0.030);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  camera.position.set(0.1, 1.78, 7.4);
  camera.lookAt(0.55, 1.62, 0);

  /* backdrop */
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 32),
    new THREE.MeshBasicMaterial({ map: backdropTexture(), depthWrite: false, fog: false })
  );
  backdrop.position.set(0, 3.2, -19);
  scene.add(backdrop);

  /* water */
  const waterUniforms = { uTime: { value: 0 } };
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: false,
      vertexShader: `
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main(){
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p * vec2(1.0, 1.7));
          float pool = smoothstep(1.0, 0.0, r);
          float ripple = sin(r * 30.0 - uTime * 0.55) * 0.5 + 0.5;
          ripple *= smoothstep(0.95, 0.08, r);
          vec3 base = mix(vec3(0.004, 0.007, 0.011), vec3(0.022, 0.036, 0.058), pool * 0.9);
          base += vec3(0.06, 0.10, 0.17) * ripple * 0.16;
          base = mix(vec3(0.010, 0.016, 0.024), base, smoothstep(1.0, 0.35, r));
          gl_FragColor = vec4(base, 1.0);
          #include <colorspace_fragment>
        }
      `
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0;
  scene.add(water);

  /* light */
  scene.add(new THREE.HemisphereLight(0x9fc0d8, 0x0a1219, 0.9));
  scene.add(new THREE.AmbientLight(0x4a637a, 1.0));
  const key = new THREE.DirectionalLight(0xd6e8fb, 2.6);
  key.position.set(-7, 9, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6f9bdd, 1.6);
  rim.position.set(6, 4, -8);
  scene.add(rim);
  const under = new THREE.PointLight(0x88a8e8, 16, 10, 2);
  under.position.set(1.5, 1.5, 1.8);
  scene.add(under);

  /* rock island */
  const rockGeo = new THREE.IcosahedronGeometry(1, 2);
  {
    const pos = rockGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = Math.sin(v.x * 4.3) * Math.cos(v.z * 3.7) * 0.16
        + Math.sin(v.y * 6.1 + v.x * 2.2) * 0.09
        + Math.cos(v.z * 9.4) * 0.04;
      v.multiplyScalar(1 + n);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    rockGeo.computeVertexNormals();
  }
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2c3740, roughness: 0.99, metalness: 0.02, flatShading: true });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x27332f, roughness: 1, metalness: 0, flatShading: true });
  const island = new THREE.Group();
  const rocks = [
    [1.95, 0.00, 0.00, 1.18, 0.46, 0.86, 0.5, rockMat],
    [1.95, 0.06, 0.04, 0.94, 0.50, 0.70, 0.0, mossMat],
    [1.10, -0.08, -0.38, 0.50, 0.30, 0.42, 1.2, rockMat],
    [2.75, -0.04, 0.28, 0.44, 0.28, 0.36, 2.1, rockMat],
    [1.55, -0.06, 0.54, 0.36, 0.24, 0.32, 3.0, rockMat],
    [2.50, 0.00, -0.26, 0.28, 0.20, 0.24, 4.2, rockMat]
  ];
  rocks.forEach(([x, y, z, sx, sy, sz, ry, mat]) => {
    const m = new THREE.Mesh(rockGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(0.1, ry, 0.05);
    island.add(m);
  });
  scene.add(island);

  /* ——— tree ——— */
  const tree = new THREE.Group();
  tree.position.set(1.95, 0.24, 0);
  tree.scale.setScalar(0.74);
  scene.add(tree);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x413b37, roughness: 0.9, metalness: 0.03, flatShading: true });
  const rand = mulberry32(11);
  const clusterPoints = [];
  const up = new THREE.Vector3(0, 1, 0);

  function segment(a, b, r0, r1) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) return;
    const geo = new THREE.CylinderGeometry(r1, r0, len, 6, 1, true);
    const mesh = new THREE.Mesh(geo, barkMat);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(up, dir.normalize());
    tree.add(mesh);
  }

  function grow(start, dir, len, rad, depth) {
    const steps = depth > 1 ? 3 : 2;
    let p = start.clone();
    let d = dir.clone().normalize();
    for (let i = 0; i < steps; i++) {
      const nd = d.clone()
        .add(new THREE.Vector3((rand() - 0.5) * 0.42, (rand() - 0.35) * 0.2, (rand() - 0.5) * 0.42))
        .normalize();
      const e = p.clone().add(nd.clone().multiplyScalar(len / steps));
      segment(p, e, rad * (1 - i / steps * 0.45), rad * (1 - (i + 1) / steps * 0.45));
      if (i === steps - 1 && depth <= 1) clusterPoints.push(e.clone());
      else if (rand() > 0.45) clusterPoints.push(e.clone().add(new THREE.Vector3((rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2)));
      p = e;
      d = nd;
    }
    if (depth <= 0 || rad < 0.012) { clusterPoints.push(p.clone()); return; }
    const kids = depth >= 2 ? 3 : 2;
    for (let i = 0; i < kids; i++) {
      const ang = (i / kids) * Math.PI * 2 + rand() * 1.1;
      const tilt = 0.5 + rand() * 0.55;
      const nd = d.clone().multiplyScalar(Math.cos(tilt))
        .add(new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)).multiplyScalar(Math.sin(tilt)))
        .normalize();
      nd.y += 0.18;
      nd.normalize();
      grow(p, nd, len * (0.6 + rand() * 0.18), rad * 0.6, depth - 1);
    }
  }

  // two stems from the base, like the reel's forked trunk
  grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.10, 1, 0.02), 1.5, 0.135, 3);
  grow(new THREE.Vector3(-0.02, 0.05, 0), new THREE.Vector3(-0.55, 1, -0.2), 1.05, 0.085, 2);
  grow(new THREE.Vector3(0.04, 0.62, 0), new THREE.Vector3(0.75, 0.55, 0.35), 0.8, 0.055, 2);

  /* blossoms */
  const flowerTex = petalTexture();
  const flowerGeo = new THREE.PlaneGeometry(0.34, 0.34);
  const flowerMat = new THREE.MeshStandardMaterial({
    map: flowerTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0.0,
    emissive: 0x161f52,
    emissiveIntensity: 0.18,
    color: 0x8f9fe8,
    alphaTest: 0.02
  });

  const PER_CLUSTER = 6;
  const count = clusterPoints.length * PER_CLUSTER;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, count);
  flowers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flowers.frustumCulled = false;

  const basePos = new Float32Array(count * 3);
  const offset = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const rot = new Float32Array(count * 3);
  const scl = new Float32Array(count);
  const phase = new Float32Array(count);

  const dummy = new THREE.Object3D();
  let n = 0;
  for (const cp of clusterPoints) {
    for (let i = 0; i < PER_CLUSTER; i++) {
      const spread = 0.10 + rand() * 0.46;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const x = cp.x + Math.sin(phi) * Math.cos(theta) * spread;
      const y = cp.y + Math.cos(phi) * spread * 0.85;
      const z = cp.z + Math.sin(phi) * Math.sin(theta) * spread;
      basePos[n * 3] = x; basePos[n * 3 + 1] = y; basePos[n * 3 + 2] = z;
      rot[n * 3] = rand() * 6.28; rot[n * 3 + 1] = rand() * 6.28; rot[n * 3 + 2] = rand() * 6.28;
      scl[n] = 0.45 + rand() * 0.85;
      phase[n] = rand() * 6.28;
      dummy.position.set(x, y, z);
      dummy.rotation.set(rot[n * 3], rot[n * 3 + 1], rot[n * 3 + 2]);
      dummy.scale.setScalar(scl[n]);
      dummy.updateMatrix();
      flowers.setMatrixAt(n, dummy.matrix);
      n++;
    }
  }
  tree.add(flowers);

  /* loose particles around the crown */
  const PCOUNT = 1700;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(PCOUNT * 3);
  const pBase = new Float32Array(PCOUNT * 3);
  const pOff = new Float32Array(PCOUNT * 3);
  const pVel = new Float32Array(PCOUNT * 3);
  const pPhase = new Float32Array(PCOUNT);
  for (let i = 0; i < PCOUNT; i++) {
    const cp = clusterPoints[Math.floor(rand() * clusterPoints.length)];
    const spread = 0.12 + rand() * 0.55;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const x = cp.x + Math.sin(phi) * Math.cos(theta) * spread;
    const y = cp.y + Math.cos(phi) * spread * 0.9;
    const z = cp.z + Math.sin(phi) * Math.sin(theta) * spread;
    pPos[i * 3] = pBase[i * 3] = x;
    pPos[i * 3 + 1] = pBase[i * 3 + 1] = y;
    pPos[i * 3 + 2] = pBase[i * 3 + 2] = z;
    pPhase[i] = rand() * 6.28;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.040,
    map: glowTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0x7f9ce8,
    opacity: 0.45,
    sizeAttenuation: true
  }));
  particles.frustumCulled = false;
  tree.add(particles);

  /* glow pool on the water and mist around the base */
  const pool = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color: 0x5b7bd6, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0.30
  }));
  pool.scale.set(4.6, 2.2, 1);
  pool.position.set(1.95, 0.30, 0.5);
  scene.add(pool);

  const baseMist = [];
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: mistTexture(), color: 0xb9cfe0, transparent: true, depthWrite: false, opacity: 0.16
    }));
    const w = 5 + rand() * 6;
    sp.scale.set(w, w * 0.35, 1);
    sp.position.set(0.4 + rand() * 2.6, 0.12 + rand() * 0.35, -0.6 + rand() * 1.6);
    sp.userData = { x0: sp.position.x, ph: rand() * 6.28, sp: 0.1 + rand() * 0.2 };
    baseMist.push(sp);
    scene.add(sp);
  }

  /* canopy hit sphere */
  const canopyCenter = new THREE.Vector3(0, 2.35, 0);
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitSphere.position.copy(canopyCenter);
  tree.add(hitSphere);

  /* god rays */
  const rayTex = streakTexture();
  const rays = new THREE.Group();
  rays.position.set(0, 0, -5.5);
  scene.add(rays);
  for (let i = 0; i < 8; i++) {
    const w = 0.9 + rand() * 2.2;
    const mat = new THREE.MeshBasicMaterial({
      map: rayTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: (i < 3 ? 0.34 : 0.16) + rand() * 0.18,
      color: 0xcfe2ff,
      fog: false
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, 22), mat);
    mesh.position.set(-8.5 + i * 2.3 + rand() * 1.2, 5.6, -0.2 - rand() * 1.2);
    mesh.rotation.z = 0.42 + (rand() - 0.5) * 0.12;
    rays.add(mesh);
  }

  /* mist */
  const mistTex = mistTexture();
  const mists = [];
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: mistTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.10 + rand() * 0.12,
      color: 0xa9c2d6
    }));
    const sz = 9 + rand() * 11;
    s.scale.set(sz, sz * 0.6, 1);
    s.position.set(-9 + rand() * 18, 0.6 + rand() * 3.6, -6 + rand() * 6);
    s.userData = { speed: 0.06 + rand() * 0.16, x0: s.position.x, phase: rand() * 6.28 };
    mists.push(s);
    scene.add(s);
  }

  /* ——— interaction ——— */
  const pointer = new THREE.Vector2(-2, -2);
  const pointerWorld = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  let hovering = false;
  let burstEnergy = 0;
  const tmpV = new THREE.Vector3();

  function setPointer(nx, ny) {
    pointer.set(nx, ny);
  }

  function pointerOverCanopy() {
    if (pointer.x < -1) return false;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(hitSphere, false);
    if (hits.length) {
      pointerWorld.copy(hits[0].point);
      return true;
    }
    return false;
  }

  /* ——— loop ——— */
  const clock = new THREE.Clock();
  let active = true;
  let raf = 0;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let portrait = false;
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the tree in frame on tall screens
    portrait = w / h < 1;
    camera.fov = portrait ? 56 : 42;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const camTarget = new THREE.Vector3(0.1, 1.78, 7.4);
  const lookTarget = new THREE.Vector3(0.55, 1.62, 0);

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!active) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    waterUniforms.uTime.value = t;

    const wasHover = hovering;
    hovering = pointerOverCanopy();
    if (hovering && !wasHover) burstEnergy = 1;

    // camera parallax
    const px = pointer.x < -1 ? 0 : pointer.x;
    const py = pointer.y < -1 ? 0 : pointer.y;
    const cx = portrait ? 1.05 : 0.1;
    const cz = portrait ? 9.6 : 7.4;
    camTarget.set(cx + px * 0.34, 1.78 + py * 0.14, cz);
    camera.position.lerp(camTarget, 1 - Math.pow(0.001, dt));
    lookTarget.set((portrait ? 1.15 : 0.55) + px * 0.16, 1.62 + py * 0.07, 0);
    camera.lookAt(lookTarget);

    // tree sway
    tree.rotation.z = Math.sin(t * 0.28) * 0.008 + Math.sin(t * 0.7) * 0.003;
    tree.rotation.x = Math.cos(t * 0.23) * 0.006;

    // blossoms: breathing + burst
    const spring = 34;
    const damp = 6.5;
    const burstNow = hovering ? 1 : 0;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const bx = basePos[i3], by = basePos[i3 + 1], bz = basePos[i3 + 2];
      if (burstNow || burstEnergy > 0.001) {
        tmpV.set(bx - pointerWorld.x, by - pointerWorld.y, bz - pointerWorld.z);
        const d = tmpV.length() || 1;
        const prox = Math.max(0, 1 - d / 2.6);
        const force = (burstEnergy * 2.4 + burstNow * 0.9) * prox * prox;
        if (force > 0.0005) {
          tmpV.multiplyScalar(force / d);
          vel[i3] += tmpV.x * dt * 26;
          vel[i3 + 1] += tmpV.y * dt * 26;
          vel[i3 + 2] += tmpV.z * dt * 26;
        }
      }
      // spring back
      vel[i3] += (-spring * offset[i3] - damp * vel[i3]) * dt;
      vel[i3 + 1] += (-spring * offset[i3 + 1] - damp * vel[i3 + 1]) * dt;
      vel[i3 + 2] += (-spring * offset[i3 + 2] - damp * vel[i3 + 2]) * dt;
      offset[i3] += vel[i3] * dt;
      offset[i3 + 1] += vel[i3 + 1] * dt;
      offset[i3 + 2] += vel[i3 + 2] * dt;

      const breathe = reduce ? 0 : Math.sin(t * 0.9 + phase[i]) * 0.012;
      dummy.position.set(bx + offset[i3], by + offset[i3 + 1] + breathe, bz + offset[i3 + 2]);
      dummy.rotation.set(rot[i3] + offset[i3 + 2] * 0.6, rot[i3 + 1] + t * 0.06, rot[i3 + 2] + offset[i3] * 0.6);
      dummy.scale.setScalar(scl[i]);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
    }
    flowers.instanceMatrix.needsUpdate = true;
    burstEnergy = Math.max(0, burstEnergy - dt * 2.2);

    // loose particles
    for (let i = 0; i < PCOUNT; i++) {
      const i3 = i * 3;
      if (burstNow || burstEnergy > 0.001) {
        tmpV.set(pBase[i3] - pointerWorld.x, pBase[i3 + 1] - pointerWorld.y, pBase[i3 + 2] - pointerWorld.z);
        const d = tmpV.length() || 1;
        const prox = Math.max(0, 1 - d / 3.0);
        const force = (burstEnergy * 3.2 + burstNow * 1.3) * prox * prox;
        if (force > 0.0005) {
          tmpV.multiplyScalar(force / d);
          pVel[i3] += tmpV.x * dt * 30;
          pVel[i3 + 1] += tmpV.y * dt * 30;
          pVel[i3 + 2] += tmpV.z * dt * 30;
        }
      }
      pVel[i3] += (-28 * pOff[i3] - 5.4 * pVel[i3]) * dt;
      pVel[i3 + 1] += (-28 * pOff[i3 + 1] - 5.4 * pVel[i3 + 1]) * dt;
      pVel[i3 + 2] += (-28 * pOff[i3 + 2] - 5.4 * pVel[i3 + 2]) * dt;
      pOff[i3] += pVel[i3] * dt;
      pOff[i3 + 1] += pVel[i3 + 1] * dt;
      pOff[i3 + 2] += pVel[i3 + 2] * dt;
      const drift = reduce ? 0 : Math.sin(t * 0.5 + pPhase[i]) * 0.03;
      pPos[i3] = pBase[i3] + pOff[i3] + drift;
      pPos[i3 + 1] = pBase[i3 + 1] + pOff[i3 + 1] + Math.cos(t * 0.42 + pPhase[i]) * 0.025;
      pPos[i3 + 2] = pBase[i3 + 2] + pOff[i3 + 2];
    }
    pGeo.attributes.position.needsUpdate = true;

    // mist drift
    mists.forEach((m, i) => {
      m.position.x = m.userData.x0 + Math.sin(t * m.userData.speed + m.userData.phase) * 2.6;
      m.material.opacity = (0.08 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.2 + i))) * (1 - Math.abs(m.position.x) / 22);
    });

    baseMist.forEach((m) => {
      m.position.x = m.userData.x0 + Math.sin(t * m.userData.sp + m.userData.ph) * 0.7;
      m.material.opacity = 0.11 + 0.07 * (0.5 + 0.5 * Math.sin(t * 0.3 + m.userData.ph));
    });

    // ray shimmer
    rays.children.forEach((r, i) => {
      r.material.opacity = 0.16 + 0.14 * (0.5 + 0.5 * Math.sin(t * 0.24 + i * 1.3));
    });

    under.position.x = Math.sin(t * 0.4) * 0.6;

    renderer.render(scene, camera);
  }
  frame();

  return {
    setActive(v) {
      active = v;
      if (v) clock.getDelta();
    },
    setPointer,
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      renderer.dispose();
    }
  };
}
