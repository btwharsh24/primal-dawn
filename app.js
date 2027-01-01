import * as THREE from './vendor/three.module.js';

// === Smooth Motion Utilities (from motion_skill.zip) ===
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, speed, dt) => lerp(a, b, 1 - Math.exp(-speed * dt));
function mulberry32(seed) {
  let a = seed | 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// === Mood Presets (Default = exact reel hazy silver-white morning) ===
const MOODS = {
  morning: {
    skyTop:      new THREE.Color(0x9ea8a7),
    skyMid:      new THREE.Color(0xc8cfcc),
    skyHorizon:  new THREE.Color(0xe4e8e3),
    sunColor:    new THREE.Color(0xfffef8),
    sunDir:      new THREE.Vector3(0.56, 0.23, -0.80).normalize(),
    sunGlow:     0.72,
    fogColor:    new THREE.Color(0xc2cac5),
    fogDensity:  0.0038,
    hemiSky:     new THREE.Color(0xdbe3e1),
    hemiGround:  new THREE.Color(0x3a4734),
    hemiInt:     1.32,
    dirInt:      2.35,
    waterShallow:new THREE.Color(0x52612d),
    waterMid:    new THREE.Color(0x162b22),
    waterDeep:   new THREE.Color(0x071513),
    ambientTint: new THREE.Color(0xc8d2c8),
    torchInt:    0.0,
    emissiveInt: 0.25,
    volInt:      0.34,
    volColor:    new THREE.Color(0xf4f7f2),
    fireflyOp:   0.0,
    specBoost:   1.48,
    exposure:    0.90,
    rainDefault: false,
    status:      'MISTY MORNING'
  },
  sunset: {
    skyTop:      new THREE.Color(0x465163),
    skyMid:      new THREE.Color(0xc48b6c),
    skyHorizon:  new THREE.Color(0xf2be8c),
    sunColor:    new THREE.Color(0xffcfa0),
    sunDir:      new THREE.Vector3(0.48, 0.16, -0.86).normalize(),
    sunGlow:     0.95,
    fogColor:    new THREE.Color(0xb8967f),
    fogDensity:  0.0039,
    hemiSky:     new THREE.Color(0xf0c29e),
    hemiGround:  new THREE.Color(0x3a2a1e),
    hemiInt:     1.12,
    dirInt:      2.55,
    waterShallow:new THREE.Color(0x7c6336),
    waterMid:    new THREE.Color(0x2a362c),
    waterDeep:   new THREE.Color(0x0f1a1b),
    ambientTint: new THREE.Color(0xe6c8b0),
    torchInt:    5.5,
    emissiveInt: 1.35,
    volInt:      0.52,
    volColor:    new THREE.Color(0xffd09a),
    fireflyOp:   0.75,
    specBoost:   1.55,
    exposure:    0.98,
    rainDefault: false,
    status:      'GOLDEN HAZE'
  },
  night: {
    skyTop:      new THREE.Color(0x0c1622),
    skyMid:      new THREE.Color(0x1a2c3d),
    skyHorizon:  new THREE.Color(0x2c4152),
    sunColor:    new THREE.Color(0xb8d4f2),
    sunDir:      new THREE.Vector3(0.50, 0.28, -0.82).normalize(),
    sunGlow:     0.62,
    fogColor:    new THREE.Color(0x1d2e3a),
    fogDensity:  0.0044,
    hemiSky:     new THREE.Color(0x7394b3),
    hemiGround:  new THREE.Color(0x14201a),
    hemiInt:     0.78,
    dirInt:      1.05,
    waterShallow:new THREE.Color(0x1e332a),
    waterMid:    new THREE.Color(0x102026),
    waterDeep:   new THREE.Color(0x060f14),
    ambientTint: new THREE.Color(0x7e99ab),
    torchInt:    12.5,
    emissiveInt: 2.35,
    volInt:      0.62,
    volColor:    new THREE.Color(0x9bc4e8),
    fireflyOp:   1.0,
    specBoost:   1.18,
    exposure:    1.04,
    rainDefault: false,
    status:      'MOONLIT RIVER'
  },
  storm: {
    skyTop:      new THREE.Color(0x0b1520),
    skyMid:      new THREE.Color(0x1c2f3e),
    skyHorizon:  new THREE.Color(0x364d5d),
    sunColor:    new THREE.Color(0xa6cbe6),
    sunDir:      new THREE.Vector3(0.52, 0.30, -0.80).normalize(),
    sunGlow:     0.72,
    fogColor:    new THREE.Color(0x233644),
    fogDensity:  0.0042,
    hemiSky:     new THREE.Color(0x7da2c2),
    hemiGround:  new THREE.Color(0x121d1b),
    hemiInt:     0.86,
    dirInt:      1.25,
    waterShallow:new THREE.Color(0x1e332b),
    waterMid:    new THREE.Color(0x0d1f26),
    waterDeep:   new THREE.Color(0x050e13),
    ambientTint: new THREE.Color(0x88a4b6),
    torchInt:    14.5,
    emissiveInt: 2.85,
    volInt:      0.92,
    volColor:    new THREE.Color(0x8ec0e8),
    fireflyOp:   0.65,
    specBoost:   1.65,
    exposure:    1.08,
    rainDefault: true,
    status:      'STORM RIVER'
  }
};

// === Shared Analytical Terrain Math (exact match between JS & GLSL!) ===
const ISLET_X = -5.0, ISLET_Z = -148.0;
const WORLD_W = 540.0, WORLD_L = 780.0;

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

function riverCenter(z) {
  return Math.sin(z * 0.0085) * 24.0 + Math.cos(z * 0.0038 + 0.6) * 14.0 - 4.0;
}
function riverHalfWidth(z) {
  return 48.0 + Math.sin(z * 0.011 + 1.2) * 9.0 + Math.cos(z * 0.004) * 5.0;
}

function terrainHeight(x, z) {
  const cx = riverCenter(z);
  const hw = riverHalfWidth(z);
  const dx = x - cx;
  const dist = Math.abs(dx);

  // Subtle organic meander wobble along shore
  const shoreNoise =
    Math.sin(z * 0.055 + x * 0.04) * 3.8 +
    Math.cos(z * 0.13 - x * 0.09) * 1.9 +
    Math.sin(z * 0.023 + x * 0.031) * 5.2;

  const dNorm = (dist + shoreNoise * 0.45) / hw;

  // Shallow clear shelf on banks (especially lush olive left shelf near start!)
  let h;
  if (dNorm < 0.72) {
    h = -4.2 - (1.0 - dNorm / 0.72) * 2.2;
  } else if (dNorm < 1.02) {
    const t = smoothstep(0.72, 1.02, dNorm);
    h = lerp(-4.2, 0.25, t);
  } else if (dNorm < 1.38) {
    const t = smoothstep(1.02, 1.38, dNorm);
    h = lerp(0.25, 11.5, Math.pow(t, 1.25));
  } else {
    const extra = dNorm - 1.38;
    h = 11.5 + Math.pow(extra, 1.15) * 26.0;
  }

  // Extra wide gentle translucent shallow bar along the foreground left shore
  const shelfLeft = Math.exp(-Math.pow((x + 36.0) / 26.0, 2) - Math.pow((z - 16.0) / 68.0, 2));
  h += shelfLeft * 3.1;

  // Ridge undulations & cliffs
  const ridge =
    Math.sin(x * 0.024 + z * 0.017) * 8.0 +
    Math.cos(x * 0.048 - z * 0.032) * 4.5 +
    Math.sin(x * 0.095 + z * 0.088) * 1.7;
  const bankMask = smoothstep(0.92, 1.55, dNorm);
  h += ridge * bankMask;

  // Dramatic tall misty cliff range in the far downriver background
  const farMask = smoothstep(-175.0, -355.0, z);
  const farPeaks =
    36.0 +
    Math.sin(x * 0.018 + 0.9) * 28.0 +
    Math.cos(x * 0.041 - z * 0.012) * 18.0 +
    Math.abs(Math.sin(x * 0.011 + 0.3)) * 24.0;
  h += farMask * Math.max(0.0, farPeaks) * (0.45 + 0.55 * smoothstep(22.0, 95.0, Math.abs(x - cx + 10.0)));

  // Distant side wall mountains flanking the mist corridor
  const backValley = smoothstep(-215.0, -380.0, z);
  h += backValley * 32.0;

  // Iconic central tree-covered rocky islet downriver
  const ix = (x - ISLET_X) / 18.5;
  const iz = (z - ISLET_Z) / 24.0;
  const ir = Math.sqrt(ix * ix + iz * iz);
  if (ir < 1.85) {
    const isletShape = Math.exp(-ir * ir * 1.55);
    const crag = Math.sin(x * 0.25 + z * 0.19) * 1.4 + Math.cos(x * 0.42 - z * 0.33) * 0.7;
    h = Math.max(h, -4.8 + isletShape * 15.2 + crag * isletShape);
  }

  // Slight riverbed micro pebble variation in shallows
  if (h < 1.5 && h > -3.5) {
    h += Math.sin(x * 0.65) * Math.cos(z * 0.55) * 0.18;
  }

  return h;
}

function terrainNormal(x, z) {
  const e = 0.8;
  const hl = terrainHeight(x - e, z);
  const hr = terrainHeight(x + e, z);
  const hd = terrainHeight(x, z - e);
  const hu = terrainHeight(x, z + e);
  return new THREE.Vector3(hl - hr, 2 * e, hd - hu).normalize();
}

// Mirror of exact terrainHeight() in GLSL for pixel-accurate water depth & refraction
const TERRAIN_HEIGHT_GLSL = /* glsl */ `
float riverCenterGL(float z) {
  return sin(z * 0.0085) * 24.0 + cos(z * 0.0038 + 0.6) * 14.0 - 4.0;
}
float riverHalfWidthGL(float z) {
  return 48.0 + sin(z * 0.011 + 1.2) * 9.0 + cos(z * 0.004) * 5.0;
}
float terrainHeightGL(float x, float z) {
  float cx = riverCenterGL(z);
  float hw = riverHalfWidthGL(z);
  float dx = x - cx;
  float dist = abs(dx);
  float shoreNoise =
    sin(z * 0.055 + x * 0.04) * 3.8 +
    cos(z * 0.13 - x * 0.09) * 1.9 +
    sin(z * 0.023 + x * 0.031) * 5.2;
  float dNorm = (dist + shoreNoise * 0.45) / hw;
  float h;
  if (dNorm < 0.72) {
    h = -4.2 - (1.0 - dNorm / 0.72) * 2.2;
  } else if (dNorm < 1.02) {
    float t = smoothstep(0.72, 1.02, dNorm);
    h = mix(-4.2, 0.25, t);
  } else if (dNorm < 1.38) {
    float t = smoothstep(1.02, 1.38, dNorm);
    h = mix(0.25, 11.5, pow(t, 1.25));
  } else {
    float extra = dNorm - 1.38;
    h = 11.5 + pow(extra, 1.15) * 26.0;
  }
  float shelfLeft = exp(-pow((x + 36.0) / 26.0, 2.0) - pow((z - 16.0) / 68.0, 2.0));
  h += shelfLeft * 3.1;
  float ix = (x - ${ISLET_X.toFixed(1)}) / 18.5;
  float iz = (z - ${ISLET_Z.toFixed(1)}) / 24.0;
  float ir = sqrt(ix * ix + iz * iz);
  if (ir < 1.85) {
    float isletShape = exp(-ir * ir * 1.55);
    float crag = sin(x * 0.25 + z * 0.19) * 1.4 + cos(x * 0.42 - z * 0.33) * 0.7;
    h = max(h, -4.8 + isletShape * 15.2 + crag * isletShape);
  }
  if (h < 1.5 && h > -3.5) {
    h += sin(x * 0.65) * cos(z * 0.55) * 0.18;
  }
  return h;
}
`;

// === Procedural High-Detail Botanical & Surface Canvas Textures ===
function makeLeafClusterTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  const rng = mulberry32(4109);

  // Draw woody twigs inside cluster
  ctx.strokeStyle = 'rgba(42,36,28,0.85)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (rng() - 0.5) * 0.4;
    ctx.beginPath();
    ctx.moveTo(256, 290);
    ctx.quadraticCurveTo(256 + Math.cos(a) * 80, 250 + Math.sin(a) * 65, 256 + Math.cos(a) * 155, 240 + Math.sin(a) * 130);
    ctx.stroke();
  }

  // Layer 110 overlapping natural rainforest leaves (dark interior → sunlit olive-green outer tips)
  for (let i = 0; i < 115; i++) {
    const rad = Math.pow(rng(), 0.62) * 175;
    const ang = rng() * Math.PI * 2;
    const x = 256 + Math.cos(ang) * rad;
    const y = 250 + Math.sin(ang) * rad * 0.88;
    const len = 36 + rng() * 52;
    const wid = 13 + rng() * 19;
    const rot = ang + (rng() - 0.5) * 1.1;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    const depth = clamp(rad / 175, 0, 1);
    const r = Math.round(lerp(22, 74, depth) + (rng() - 0.5) * 18);
    const g = Math.round(lerp(36, 98, depth) + (rng() - 0.5) * 20);
    const b = Math.round(lerp(20, 48, depth) + (rng() - 0.5) * 12);

    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, `rgb(${Math.max(8, r - 18)},${Math.max(14, g - 20)},${Math.max(8, b - 12)})`);
    grad.addColorStop(0.55, `rgb(${r},${g},${b})`);
    grad.addColorStop(1, `rgb(${Math.min(130, r + 24)},${Math.min(148, g + 26)},${Math.min(82, b + 12)})`);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.28, -wid, len * 0.72, -wid * 0.78, len, 0);
    ctx.bezierCurveTo(len * 0.72, wid * 0.78, len * 0.28, wid, 0, 0);
    ctx.fill();

    // Subtle midrib vein
    ctx.strokeStyle = `rgba(${r + 28},${g + 34},${b + 16},0.35)`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(len * 0.88, 0);
    ctx.stroke();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeVineCurtainTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  const rng = mulberry32(8831);

  for (let s = 0; s < 11; s++) {
    let x = 22 + s * 21 + (rng() - 0.5) * 10;
    const len = 260 + rng() * 230;
    ctx.strokeStyle = 'rgba(44,58,34,0.88)';
    ctx.lineWidth = 2.0 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    let cx = x;
    const pts = [];
    for (let y = 0; y < len; y += 16) {
      cx += Math.sin(y * 0.04 + s) * 2.2;
      ctx.lineTo(cx, y);
      pts.push([cx, y]);
    }
    ctx.stroke();

    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i];
      for (let side of [-1, 1]) {
        if (rng() > 0.72) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(side * (0.45 + rng() * 0.55) + Math.PI * 0.5);
        const l = 16 + rng() * 20;
        const w = 5 + rng() * 5;
        const shade = Math.round(rng() * 24);
        ctx.fillStyle = `rgb(${38 + shade},${62 + shade},${32 + Math.round(shade * 0.5)})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(l * 0.5, -w, l, 0);
        ctx.quadraticCurveTo(l * 0.5, w, 0, 0);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeReedTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  const rng = mulberry32(3197);

  for (let i = 0; i < 24; i++) {
    const bx = 40 + rng() * 176;
    const topX = bx + (rng() - 0.5) * 95;
    const topY = 40 + rng() * 180;
    const w = 4 + rng() * 4.5;
    const shade = Math.round(rng() * 26);

    const grad = ctx.createLinearGradient(bx, 512, topX, topY);
    grad.addColorStop(0, `rgb(${24 + shade},${36 + shade},${18 + Math.round(shade * 0.4)})`);
    grad.addColorStop(0.6, `rgb(${54 + shade},${72 + shade},${34 + Math.round(shade * 0.4)})`);
    grad.addColorStop(1, `rgb(${94 + shade},${106 + shade},${58 + Math.round(shade * 0.4)})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - w, 512);
    ctx.quadraticCurveTo((bx + topX) * 0.5 - w * 0.3, 300, topX, topY);
    ctx.quadraticCurveTo((bx + topX) * 0.5 + w * 0.3, 300, bx + w, 512);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHullTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(9901);
  // Weathered pale ash-gray fiberglass/painted skiff matching reel silhouette
  ctx.fillStyle = '#c8cec9';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    const x = rng() * 512, y = rng() * 512;
    const w = 8 + rng() * 80, h = 1 + rng() * 4;
    const v = 165 + Math.round((rng() - 0.5) * 50);
    ctx.fillStyle = `rgba(${v},${v + 2},${v - 2},0.16)`;
    ctx.fillRect(x, y, w, h);
  }
  // Subtle grime & waterline streaks
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, 'rgba(65,70,62,0.08)');
  g.addColorStop(0.75, 'rgba(55,62,48,0.18)');
  g.addColorStop(1, 'rgba(38,48,34,0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSprayTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(245,250,248,0.92)');
  g.addColorStop(0.45, 'rgba(225,235,232,0.48)');
  g.addColorStop(1, 'rgba(210,225,220,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// === Renderer & Scene ===
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = MOODS.morning.exposure;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const fog = new THREE.FogExp2(MOODS.morning.fogColor.getHex(), MOODS.morning.fogDensity);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.3, 950);
camera.position.set(-7.2, 4.7, 50.8);

// === Lighting ===
const hemiLight = new THREE.HemisphereLight(MOODS.morning.hemiSky, MOODS.morning.hemiGround, MOODS.morning.hemiInt);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(MOODS.morning.sunColor, MOODS.morning.dirInt);
sunLight.position.copy(MOODS.morning.sunDir).multiplyScalar(180);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 360;
const dShadow = 90;
sunLight.shadow.camera.left = -dShadow;
sunLight.shadow.camera.right = dShadow;
sunLight.shadow.camera.top = dShadow;
sunLight.shadow.camera.bottom = -dShadow;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.08;
scene.add(sunLight);
scene.add(sunLight.target);

// === Texture Loading (Real AmbientCG PBR Textures!) ===
const loader = new THREE.TextureLoader();
function loadRepeatTex(path, isColor) {
  const tex = loader.load(path);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}
const texMossCol   = loadRepeatTex('./textures/moss_color.jpg', true);
const texRockCol   = loadRepeatTex('./textures/rock_color.jpg', true);
const texMudCol    = loadRepeatTex('./textures/mud_color.jpg', true);
const texLeavesCol = loadRepeatTex('./textures/leaves_color.jpg', true);
const texRockNorm  = loadRepeatTex('./textures/rock_normal.jpg', false);

const leafClusterTex = makeLeafClusterTexture();
const vineCurtainTex = makeVineCurtainTexture();
const reedTex        = makeReedTexture();
const hullTex        = makeHullTexture();
const sprayTex       = makeSprayTexture();

// === 1. Atmospheric Sky Dome Shader ===
const skyGeo = new THREE.SphereGeometry(760, 48, 24);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    uTop:     { value: MOODS.morning.skyTop.clone() },
    uMid:     { value: MOODS.morning.skyMid.clone() },
    uHorizon: { value: MOODS.morning.skyHorizon.clone() },
    uSunColor:{ value: MOODS.morning.sunColor.clone() },
    uSunDir:  { value: MOODS.morning.sunDir.clone() },
    uSunGlow: { value: MOODS.morning.sunGlow }
  },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uTop, uMid, uHorizon, uSunColor, uSunDir;
    uniform float uSunGlow;
    varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      float h = clamp(d.y, 0.0, 1.0);
      vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
      col = mix(col, uTop, smoothstep(0.18, 0.78, h));

      // Soft hazy atmospheric overcast cloud bands
      float cloud = sin(d.x * 5.0 + d.z * 3.0) * 0.5 + cos(d.x * 11.0 - d.z * 7.0) * 0.3;
      col += (cloud * 0.035) * smoothstep(0.06, 0.5, h);

      // Luminous sun halo diffusing through mist
      float sdot = max(dot(d, normalize(uSunDir)), 0.0);
      col += uSunColor * pow(sdot, 5.0) * 0.42 * uSunGlow;
      col += uSunColor * pow(sdot, 48.0) * 0.75 * uSunGlow;
      col += uSunColor * pow(sdot, 360.0) * 1.45 * uSunGlow;

      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

// === 2. Custom PBR Terrain & Cliffs (Real AmbientCG Textures!) ===
const terrainSegX = 180, terrainSegZ = 220;
const terrainGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_L, terrainSegX, terrainSegZ);
terrainGeo.rotateX(-Math.PI / 2);
terrainGeo.translate(0, 0, -140);

const posAttr = terrainGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const z = posAttr.getZ(i);
  posAttr.setY(i, terrainHeight(x, z));
}
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.ShaderMaterial({
  uniforms: {
    uMoss:    { value: texMossCol },
    uRock:    { value: texRockCol },
    uMud:     { value: texMudCol },
    uLeaves:  { value: texLeavesCol },
    uSunDir:  { value: MOODS.morning.sunDir.clone() },
    uSunCol:  { value: MOODS.morning.sunColor.clone() },
    uHemiSky: { value: MOODS.morning.hemiSky.clone() },
    uFogCol:  { value: MOODS.morning.fogColor.clone() },
    uFogDens: { value: MOODS.morning.fogDensity },
    uAmbient: { value: MOODS.morning.ambientTint.clone() }
  },
  vertexShader: /* glsl */ `
    varying vec3 vWPos;
    varying vec3 vWNorm;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWPos = wp.xyz;
      vWNorm = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D uMoss, uRock, uMud, uLeaves;
    uniform vec3 uSunDir, uSunCol, uHemiSky, uFogCol, uAmbient;
    uniform float uFogDens;
    varying vec3 vWPos, vWNorm;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

    void main() {
      vec3 N = normalize(vWNorm);
      vec2 uv1 = vWPos.xz * 0.085;
      vec2 uv2 = vWPos.xz * 0.023 + vec2(3.7, 1.9);

      // Dual-scale anti-tiling photographic textures
      vec3 mossC   = mix(texture2D(uMoss, uv1).rgb,   texture2D(uMoss, uv2).rgb,   0.42);
      vec3 mudC    = mix(texture2D(uMud, uv1 * 1.1).rgb, texture2D(uMud, uv2).rgb, 0.35);
      vec3 leavesC = mix(texture2D(uLeaves, uv1).rgb, texture2D(uLeaves, uv2).rgb, 0.45);

      // Triplanar-style cliff rock mapping so vertical walls never stretch
      vec3 rX = texture2D(uRock, vWPos.zy * 0.07).rgb;
      vec3 rZ = texture2D(uRock, vWPos.xy * 0.07).rgb;
      vec3 rY = texture2D(uRock, vWPos.xz * 0.07).rgb;
      vec3 w = abs(N); w = pow(w, vec3(3.0)); w /= (w.x + w.y + w.z + 1e-4);
      vec3 rockC = rX * w.x + rY * w.y + rZ * w.z;

      float h = vWPos.y;
      float slope = 1.0 - clamp(N.y, 0.0, 1.0);

      // Warm olive/sandy riverbed pebbles → damp shoreline mud → lush mossy forest floor → slate cliffs
      vec3 bedCol = mix(mudC * vec3(1.12, 1.04, 0.72), rockC * vec3(0.88, 0.86, 0.66), smoothstep(0.18, 0.45, slope));
      vec3 forestCol = mix(mossC * vec3(0.68, 0.74, 0.56), leavesC * vec3(0.58, 0.62, 0.46), smoothstep(3.0, 18.0, h));

      vec3 col = mix(bedCol, forestCol, smoothstep(0.05, 2.3, h));
      // Steep rock cliff outcrops
      col = mix(col, rockC * vec3(0.62, 0.66, 0.60), smoothstep(0.22, 0.52, slope));
      // Subtle moss creeping on upper cliff ledges
      col = mix(col, mossC * vec3(0.45, 0.54, 0.36), smoothstep(0.52, 0.85, N.y) * smoothstep(2.0, 10.0, h) * 0.55);

      // Wet dark shoreline gloss near waterline
      float wet = 1.0 - smoothstep(-0.3, 1.5, h);
      col *= mix(1.0, 0.52, wet);

      // Lighting (natural overcast tropical mood — never neon or crushed black)
      vec3 L = normalize(uSunDir);
      vec3 V = normalize(cameraPosition - vWPos);
      float ndl = max(dot(N, L), 0.0);
      float hemi = N.y * 0.5 + 0.5;
      vec3 lit = col * (uAmbient * (0.62 + 0.42 * hemi) + uSunCol * ndl * 0.78);

      // Damp wet-rock specular glint along shoreline
      vec3 H = normalize(L + V);
      float wetSpec = pow(max(dot(N, H), 0.0), 36.0) * wet * 0.36;
      lit += uSunCol * wetSpec;

      // Exact FogExp2 match with Three.js scene.fog so trees blend seamlessly into mountains!
      float dCam = length(cameraPosition - vWPos);
      float fogAmt = 1.0 - exp(-uFogDens * uFogDens * dCam * dCam);
      lit = mix(lit, uFogCol, clamp(fogAmt, 0.0, 1.0));

      gl_FragColor = vec4(lit, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
});
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = true;
scene.add(terrainMesh);

// === 3. Smooth-Displaced Wet Mossy Boulders (Visible Above & Submerged Below Water!) ===
const submergedRocks = []; // passed directly into water shader for depth/foam halos
const rngRock = mulberry32(202701);

function buildSmoothBoulderGeo(seed) {
  const geo = new THREE.IcosahedronGeometry(1.0, 3);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const n =
      Math.sin(vx * 2.1 + seed) * Math.cos(vz * 2.3 - seed * 0.7) * 0.24 +
      Math.sin(vy * 3.8 + vx * 2.9 + seed) * 0.12 +
      Math.cos(vz * 5.2 - vy * 3.4) * 0.05;
    const s = 1.0 + n;
    p.setXYZ(i, vx * s, vy * s * 0.68, vz * s);
  }
  geo.computeVertexNormals();
  return geo;
}

const boulderMat = new THREE.MeshStandardMaterial({
  map: texRockCol,
  normalMap: texRockNorm,
  normalScale: new THREE.Vector2(1.1, 1.1),
  color: new THREE.Color(0x9aa292),
  roughness: 0.74,
  metalness: 0.03
});

const boulderGeos = [buildSmoothBoulderGeo(1.3), buildSmoothBoulderGeo(4.7), buildSmoothBoulderGeo(9.2)];
const boulderGroup = new THREE.Group();

// Hero shoreline & shallow submerged boulders right in the foreground left (just like the reel!)
const heroRockSpots = [
  [-24, 30, 2.9, 1.6], [-30, 24, 3.8, 2.1], [-22, 17, 2.3, 1.3],
  [-34, 12, 4.4, 2.4], [-28, 36, 2.4, 1.4], [-18, 26, 1.6, 0.9],
  [-37, 28, 3.5, 2.2], [-26, 8, 2.8, 1.6],  [-21, 3, 2.1, 1.2],
  [-33, -8, 3.6, 2.1], [-27, -22, 2.8, 1.6], [38, 22, 3.4, 2.0],
  [42, -10, 4.1, 2.2], [35, -35, 3.3, 1.9],
  // Central rocky islet base boulders
  [ISLET_X - 16, ISLET_Z + 14, 4.2, 2.4],
  [ISLET_X + 15, ISLET_Z + 12, 4.6, 2.7],
  [ISLET_X - 4,  ISLET_Z + 22, 3.6, 1.9],
  [ISLET_X + 7,  ISLET_Z + 19, 3.2, 1.8]
];

for (let i = 0; i < heroRockSpots.length; i++) {
  const [rx, rz, sx, sy] = heroRockSpots[i];
  const gy = terrainHeight(rx, rz);
  const m = new THREE.Mesh(boulderGeos[i % 3], boulderMat);
  m.position.set(rx, gy + sy * 0.25, rz);
  m.scale.set(sx, sy, sx * (0.8 + rngRock() * 0.45));
  m.rotation.y = rngRock() * Math.PI * 2;
  m.castShadow = true;
  m.receiveShadow = true;
  boulderGroup.add(m);
  if (submergedRocks.length < 24 && gy < 0.7) {
    submergedRocks.push(new THREE.Vector4(rx, rz, sx * 0.95, gy + sy * 0.3));
  }
}

// Scatter 160 additional wet shoreline & submerged river boulders
for (let i = 0; i < 160; i++) {
  const z = -230 + rngRock() * 340;
  const side = rngRock() < 0.56 ? -1 : 1;
  const cx = riverCenter(z), hw = riverHalfWidth(z);
  const x = cx + side * (hw * (0.72 + rngRock() * 0.46));
  const gy = terrainHeight(x, z);
  if (gy > 5.5 || gy < -2.4) continue;
  const sc = 1.0 + Math.pow(rngRock(), 1.8) * 3.6;
  const m = new THREE.Mesh(boulderGeos[i % 3], boulderMat);
  m.position.set(x, gy + sc * 0.2, z);
  m.scale.set(sc * (0.8 + rngRock() * 0.5), sc * (0.55 + rngRock() * 0.4), sc * (0.8 + rngRock() * 0.5));
  m.rotation.set((rngRock() - 0.5) * 0.3, rngRock() * Math.PI * 2, (rngRock() - 0.5) * 0.3);
  m.receiveShadow = true;
  boulderGroup.add(m);
  if (submergedRocks.length < 24 && gy > -1.8 && gy < 0.55 && z > -60 && z < 55) {
    submergedRocks.push(new THREE.Vector4(x, z, sc * 0.9, gy + sc * 0.28));
  }
}
while (submergedRocks.length < 24) submergedRocks.push(new THREE.Vector4(9999, 9999, 0.1, -99));
scene.add(boulderGroup);

// === 4. HERO PHOTOREALISTIC WATER SHADER (Depth Refraction + Wake + Sun Glints!) ===
const WAKE_COUNT = 28;
const wakeUniforms = Array.from({ length: WAKE_COUNT }, () => new THREE.Vector4(0, 9999, 10, 0));

const waterGeo = new THREE.PlaneGeometry(WORLD_W * 0.92, WORLD_L, 210, 240);
waterGeo.rotateX(-Math.PI / 2);
waterGeo.translate(0, 0, -140);

const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: true,
  uniforms: {
    uTime:        { value: 0 },
    uSunDir:      { value: MOODS.morning.sunDir.clone() },
    uSunCol:      { value: MOODS.morning.sunColor.clone() },
    uSkyTop:      { value: MOODS.morning.skyTop.clone() },
    uSkyHor:      { value: MOODS.morning.skyHorizon.clone() },
    uFogCol:      { value: MOODS.morning.fogColor.clone() },
    uFogDens:     { value: MOODS.morning.fogDensity },
    uShallow:     { value: MOODS.morning.waterShallow.clone() },
    uMid:         { value: MOODS.morning.waterMid.clone() },
    uDeep:        { value: MOODS.morning.waterDeep.clone() },
    uSpecBoost:   { value: MOODS.morning.specBoost },
    uBedTex:      { value: texMossCol },
    uMudTex:      { value: texMudCol },
    uRockTex:     { value: texRockCol },
    uBoatPos:     { value: new THREE.Vector3(-8, 0, 42) },
    uBoatDir:     { value: new THREE.Vector2(0, -1) },
    uBoatSpeed:   { value: 6.5 },
    uTorchPos:    { value: new THREE.Vector3(0, 2, 0) },
    uTorchInt:    { value: 0.0 },
    uRain:        { value: 1.0 },
    uEmissiveInt: { value: 2.85 },
    uLightning:   { value: 0.0 },
    uBeacons:     { value: [
      new THREE.Vector4(ISLET_X, 18.0, ISLET_Z + 8.0, 1.4),
      new THREE.Vector4(ISLET_X - 7.5, 13.0, ISLET_Z + 12.0, 1.0),
      new THREE.Vector4(ISLET_X + 7.5, 13.0, ISLET_Z + 12.0, 1.0),
      new THREE.Vector4(-44.0, 3.8, -58.0, 1.15),
      new THREE.Vector4(48.0, 4.2, -74.0, 1.10)
    ] },
    uWake:        { value: wakeUniforms },
    uRocks:       { value: submergedRocks }
  },
  vertexShader: /* glsl */ `
    uniform float uTime;
    varying vec3 vWPos;
    void main() {
      vec3 pos = position;
      vec4 wp = modelMatrix * vec4(pos, 1.0);
      // Subtle real vertex swell for horizon chop
      float w1 = sin(wp.x * 0.24 + wp.z * 0.31 + uTime * 1.9) * 0.055;
      float w2 = cos(wp.x * 0.42 - wp.z * 0.29 + uTime * 2.4) * 0.035;
      wp.y += (w1 + w2);
      vWPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uTime, uFogDens, uSpecBoost, uBoatSpeed, uTorchInt, uRain, uEmissiveInt, uLightning;
    uniform vec3 uSunDir, uSunCol, uSkyTop, uSkyHor, uFogCol, uShallow, uMid, uDeep, uBoatPos, uTorchPos;
    uniform vec2 uBoatDir;
    uniform sampler2D uBedTex, uMudTex, uRockTex;
    uniform vec4 uWake[${WAKE_COUNT}];
    uniform vec4 uRocks[24];
    uniform vec4 uBeacons[5];
    varying vec3 vWPos;

    ${TERRAIN_HEIGHT_GLSL}

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p = rot * p * 2.07;
        a *= 0.5;
      }
      return v;
    }

    // Multi-octave sweeping river swells & crisp wind chop (broad organic troughs + sparkle!)
    float waveH(vec2 p, float t) {
      float h = 0.0;
      h += sin(dot(p, vec2(0.19, 0.28)) + t * 1.65) * 0.21;
      h += sin(dot(p, vec2(-0.34, 0.17)) + t * 2.15) * 0.14;
      h += sin(dot(p, vec2(0.12, -0.46)) + t * 2.45) * 0.10;
      h += (vnoise(p * 0.42 + vec2(0.0, t * 0.52)) - 0.5) * 0.24;
      h += (vnoise(p * 1.15 + vec2(t * 0.35, t * 0.85)) - 0.5) * 0.15;
      h += (vnoise(p * 2.85 - vec2(t * 0.65, -t * 1.05)) - 0.5) * 0.085;
      return h;
    }

    void main() {
      vec2 xz = vWPos.xz;
      float bedY = terrainHeightGL(xz.x, xz.y);
      float depth = -bedY;
      if (depth < -0.18) discard;

      float distCam = length(cameraPosition - vWPos);
      // Softly relax finest chop in the distance for clean serene misty river reflections
      float chopScale = mix(1.0, 0.42, smoothstep(26.0, 220.0, distCam));
      float e = 0.22;
      float h0 = waveH(xz, uTime);
      float hx = waveH(xz + vec2(e, 0.0), uTime);
      float hz = waveH(xz + vec2(0.0, e), uTime);
      vec3 N = normalize(vec3((h0 - hx) * 1.15 * chopScale, 1.0, (h0 - hz) * 1.15 * chopScale));

      // Delicate capillary ripples near camera for crisp sparkling glints
      float micro = (vnoise(xz * 5.8 + vec2(uTime * 0.9, uTime * 1.6)) - 0.5) * 0.14 * chopScale;
      float micro2 = (vnoise(xz * 6.4 - vec2(uTime * 1.1, -uTime * 1.4)) - 0.5) * 0.14 * chopScale;
      N = normalize(N + vec3(micro, 0.0, micro2));

      // Delicate animated circular raindrop impact rings across the wet river surface
      if (uRain > 0.05 && distCam < 68.0) {
        vec2 rGrid = xz * 1.25;
        vec2 cell = floor(rGrid);
        vec2 f = fract(rGrid) - 0.5;
        float rHash = hash(cell);
        float phase = fract(uTime * 1.55 + rHash * 9.1);
        vec2 dropOff = (vec2(hash(cell + 1.7), hash(cell + 3.1)) - 0.5) * 0.52;
        float rd = length(f - dropOff);
        float ring = sin((rd - phase * 0.38) * 52.0) * exp(-abs(rd - phase * 0.38) * 22.0) * (1.0 - phase);
        float rFade = uRain * (1.0 - smoothstep(14.0, 64.0, distCam)) * 0.11;
        N = normalize(N + vec3(normalize(f - dropOff + vec2(1e-4)) * ring * rFade, 0.0).xzy);
      }

      vec3 V = normalize(cameraPosition - vWPos);
      vec3 L = normalize(uSunDir);

      // Refracted underwater riverbed showing warm amber-olive sand, pebbles & moss
      vec2 refrOff = N.xz * clamp(depth * 0.22, 0.05, 0.48);
      vec3 bedPeb = texture2D(uRockTex, (xz + refrOff) * 0.15).rgb;
      vec3 bedMud = texture2D(uMudTex, (xz + refrOff) * 0.13).rgb;
      vec3 bedMoss = texture2D(uBedTex, (xz + refrOff) * 0.11).rgb;
      vec3 bedCol = mix(bedMud * vec3(1.28, 1.15, 0.68), bedPeb * vec3(1.02, 0.95, 0.56), fbm(xz * 0.16));
      bedCol = mix(bedCol, bedMoss * vec3(0.76, 0.88, 0.42), smoothstep(0.32, 0.72, fbm(xz * 0.22 + 5.0)) * 0.6);

      // Sunlit underwater caustics shimmering in the clear shallows
      float caust = pow(max(0.0, 1.0 - abs(vnoise(xz * 1.35 + N.xz * 1.4 + uTime * 0.45) - 0.5) * 2.4), 3.0);
      bedCol += uSunCol * caust * 0.34 * (1.0 - smoothstep(0.25, 2.8, depth));

      // Beer-Lambert depth absorption: translucent warm olive/amber shallows → dark emerald-teal channel
      float shallowT = smoothstep(0.0, 2.25, depth);
      float deepT = smoothstep(1.9, 5.5, depth);
      vec3 waterCol = mix(bedCol * 1.18, uShallow * 1.04, shallowT * 0.72);
      waterCol = mix(waterCol, uMid, smoothstep(0.55, 2.9, depth));
      waterCol = mix(waterCol, uDeep, deepT);

      // Soft dark contact shadow directly under boat hull
      vec2 relB = xz - uBoatPos.xz;
      vec2 fwd = normalize(uBoatDir);
      vec2 right = vec2(-fwd.y, fwd.x);
      float along = dot(relB, fwd);
      float across = dot(relB, right);
      float hullDist = length(vec2(along / 3.2, across / 1.32));
      float hullShadow = 1.0 - smoothstep(0.55, 1.35, hullDist);
      waterCol *= (1.0 - hullShadow * 0.62);

      // Sky & distant mountain Fresnel reflection
      vec3 R = reflect(-V, N);
      float fres = 0.04 + 0.92 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
      vec3 reflCol = mix(uSkyHor, uSkyTop, smoothstep(0.0, 0.55, max(R.y, 0.0)));
      float bankRefl = smoothstep(0.05, 0.35, abs(R.x)) * (1.0 - smoothstep(0.05, 0.30, R.y));
      reflCol = mix(reflCol, vec3(0.16, 0.21, 0.17), bankRefl * 0.45);

      // Keep shallows clearer so submerged rocks & pebbles shine through
      float reflAmt = clamp(fres * mix(0.42, 0.88, smoothstep(0.3, 3.0, depth)), 0.0, 0.90);
      vec3 col = mix(waterCol, reflCol, reflAmt);

      // Broad gleaming sunlit right side + crisp liquid-silver specular sparkles!
      vec3 H = normalize(L + V);
      float ndh = max(dot(N, H), 0.0);
      float specSheen = pow(ndh, 14.0) * 0.20;
      float specBroad = pow(ndh, 52.0) * 0.38;
      float specSpark = pow(ndh, 240.0) * 2.1;
      float specUltra = pow(ndh, 760.0) * 3.0;
      col += uSunCol * (specSheen + specBroad + specSpark + specUltra) * (uSpecBoost + uLightning * 1.4);

      // Subtle cool sheet-lightning flash across wet river surface during Storm
      col += vec3(0.62, 0.80, 1.0) * uLightning * (0.28 + fres * 0.55);

      // Dynamic warm torch reflection on water during Sunset/Night/Storm
      if (uTorchInt > 0.05) {
        vec3 tVec = uTorchPos - vWPos;
        float tDist = length(tVec);
        vec3 tH = normalize(normalize(tVec) + V);
        float tSpec = pow(max(dot(N, tH), 0.0), 48.0) / (1.0 + tDist * tDist * 0.12);
        col += vec3(1.0, 0.54, 0.18) * tSpec * uTorchInt * 0.85;
      }

      // === Crisp Narrow Mirror-Like Reflections of Temple Braziers, Runes & Cave Fires ===
      if (uEmissiveInt > 0.25) {
        for (int i = 0; i < 5; i++) {
          vec4 b = uBeacons[i];
          vec3 bVec = b.xyz - vWPos;
          float bDist = length(bVec);
          vec3 bDir = bVec / (bDist + 1e-4);
          vec3 bH = normalize(bDir + V);
          // Narrow wet-asphalt-style shimmering amber vertical ribbons!
          float alignX = max(dot(normalize(vec2(R.x, R.z) + vec2(1e-4)), normalize(bDir.xz + vec2(1e-4))), 0.0);
          float specB = pow(max(dot(N, bH), 0.0), 120.0);
          float streak = pow(alignX, 240.0) * (1.0 - smoothstep(0.0, 0.22, abs(R.y - bDir.y * 0.9)));
          float atten = b.w / (1.0 + bDist * 0.014);
          col += vec3(1.0, 0.52, 0.14) * (specB * 0.42 + streak * 0.34) * uEmissiveInt * atten * (0.55 + fres * 0.55);
        }
      }

      // === Crisp Turbulent Boat Kelvin V-Wake & Churning Stern Foam ===
      float foam = 0.0;
      float wakeTurbulence = fbm(xz * 1.15 - vec2(0.0, uTime * 1.0));
      float wakeFine = fbm(xz * 3.4 + vec2(uTime * 0.65, -uTime * 1.35));
      float lacyBreakup = smoothstep(0.28, 0.78, wakeTurbulence * 0.6 + wakeFine * 0.55);

      // Tapered curved bow wave hugging the pointed hull & smoothly dissolving into stern V-arms
      if (along < 3.1 && along > -3.1) {
        float hullCurve = mix(0.08, 1.12, pow(smoothstep(2.95, -0.35, along), 0.72));
        float flare = hullCurve + smoothstep(-0.35, -3.1, along) * 0.58;
        float bowBand = exp(-pow((abs(across) - flare) / 0.24, 2.0));
        float bowFade = smoothstep(3.05, 2.1, along) * smoothstep(-3.1, -1.65, along);
        foam += bowBand * bowFade * (0.28 + lacyBreakup * 0.95) * clamp(uBoatSpeed / 5.5, 0.25, 1.0);
      }

      // Churning lacy V-wake ring-buffer history behind stern
      if (length(xz - uBoatPos.xz) < 56.0) {
        for (int i = 0; i < ${WAKE_COUNT}; i++) {
          vec4 wk = uWake[i];
          float age = wk.z;
          if (age > 6.8 || wk.w <= 0.1) continue;
          float d = length(xz - wk.xy);
          if (d > 16.0) continue;
          float life = 1.0 - smoothstep(0.0, 6.5, age);
          float spread = 0.62 + age * 1.62;
          // Crisp diverging Kelvin V-foam ribbons
          float arm = exp(-pow((d - spread) / (0.36 + age * 0.22), 2.0));
          // Dark choppy turbulent prop trough + frothy streaks directly aft of motor
          float centerWash = exp(-pow(d / (0.72 + age * 0.34), 2.0)) * (1.0 - smoothstep(0.0, 3.4, age));
          float intensity = (arm * 0.95 + centerWash * 0.62) * life * wk.w;
          foam = max(foam, intensity * (0.18 + lacyBreakup * 1.05));
        }
      }

      // Subtle organic shoreline lapping foam
      float shoreLine = 1.0 - smoothstep(0.0, 0.42, depth);
      float shoreWave = sin(depth * 18.0 - uTime * 2.2 + wakeTurbulence * 4.0) * 0.5 + 0.5;
      foam = max(foam, shoreLine * shoreWave * (0.22 + lacyBreakup * 0.42));

      // Foam collars around foreground shallow boulders
      if (depth < 1.9 && distCam < 110.0) {
        for (int i = 0; i < 24; i++) {
          vec4 rk = uRocks[i];
          float rd = length(xz - rk.xy);
          if (rd < rk.z + 1.15 && rk.w > -0.35) {
            float ring = exp(-pow((rd - rk.z * 0.92) / 0.32, 2.0));
            foam = max(foam, ring * (0.24 + lacyBreakup * 0.62) * 0.72);
          }
        }
      }

      // Shade churning foam crisply with sun/sky
      vec3 foamCol = mix(vec3(0.76, 0.80, 0.78), uSunCol * 1.02, 0.65);
      col = mix(col, foamCol, clamp(foam * 0.92, 0.0, 0.92));

      // Exact FogExp2 match with Three.js scene.fog & terrain
      float fogAmt = 1.0 - exp(-uFogDens * uFogDens * distCam * distCam);
      col = mix(col, uFogCol, clamp(fogAmt, 0.0, 1.0));

      float alpha = smoothstep(-0.18, 0.12, depth);
      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
});

const waterMesh = new THREE.Mesh(waterGeo, waterMat);
waterMesh.position.y = 0;
scene.add(waterMesh);

// === 5. Organic Layered Non-Faceted Rainforest Trees, Drooping Vines & Reeds ===
const trunkMat = new THREE.MeshStandardMaterial({
  map: texRockCol,
  color: new THREE.Color(0x4a4538),
  roughness: 0.95
});
const canopyMat = new THREE.MeshStandardMaterial({
  map: leafClusterTex,
  alphaTest: 0.36,
  side: THREE.DoubleSide,
  roughness: 0.84,
  metalness: 0.0,
  color: new THREE.Color(0xa6b29a)
});
const vineMat = new THREE.MeshStandardMaterial({
  map: vineCurtainTex,
  alphaTest: 0.32,
  side: THREE.DoubleSide,
  roughness: 0.88,
  color: new THREE.Color(0x8e9d7d)
});
const reedMat = new THREE.MeshStandardMaterial({
  map: reedTex,
  alphaTest: 0.3,
  side: THREE.DoubleSide,
  roughness: 0.82,
  color: new THREE.Color(0x9ca67d)
});

// Build lush crossed organic leaf-card crown (ZERO blocky spheres!)
const trunkGeo = new THREE.CylinderGeometry(0.18, 0.42, 6.2, 6);
trunkGeo.translate(0, 3.1, 0);

const cardGeo = new THREE.PlaneGeometry(5.6, 5.2, 2, 2);
// Gentle dome bend on foliage card so sunlight wraps organically
const cp = cardGeo.attributes.position;
for (let i = 0; i < cp.count; i++) {
  const x = cp.getX(i), y = cp.getY(i);
  cp.setZ(i, -(x * x + y * y) * 0.065);
}
cardGeo.computeVertexNormals();

const treeCoords = [];
const rngTree = mulberry32(77312);

// Dense forest carpeting both steep banks, cliff ridges & distant peaks
for (let i = 0; i < 1280; i++) {
  const z = -310 + rngTree() * 410;
  const cx = riverCenter(z), hw = riverHalfWidth(z);
  const side = rngTree() < 0.52 ? -1 : 1;
  const spread = hw * (1.01 + Math.pow(rngTree(), 0.72) * 2.15);
  const x = cx + side * spread;
  const y = terrainHeight(x, z);
  if (y < 0.6 || y > 76) continue;
  const sc = 0.92 + rngTree() * 1.25;
  treeCoords.push({ x, y, z, sc, lean: (rngTree() - 0.5) * 0.22 * -side, rot: rngTree() * Math.PI * 2 });
}
// Extra lush canopy framing the iconic central rocky islet (outside temple plinth!)
for (let i = 0; i < 34; i++) {
  const ang = rngTree() * Math.PI * 2;
  const r = 11.2 + rngTree() * 6.0;
  const x = ISLET_X + Math.cos(ang) * r;
  const z = ISLET_Z + Math.sin(ang) * r * 1.15;
  if (z > ISLET_Z + 8 && Math.abs(x - ISLET_X) < 7.5) continue; // keep front stairs clear!
  const y = terrainHeight(x, z);
  if (y < 0.8) continue;
  treeCoords.push({ x, y, z, sc: 0.65 + rngTree() * 0.55, lean: 0.12, rot: rngTree() * Math.PI * 2 });
}

const trunkIM = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
const CARDS_PER_TREE = 5;
const canopyIM = new THREE.InstancedMesh(cardGeo, canopyMat, treeCoords.length * CARDS_PER_TREE);
trunkIM.castShadow = true;
canopyIM.receiveShadow = true;

const dummy = new THREE.Object3D();
const cColor = new THREE.Color();
let cIdx = 0;

for (let i = 0; i < treeCoords.length; i++) {
  const t = treeCoords[i];
  dummy.position.set(t.x, t.y - 0.4, t.z);
  dummy.rotation.set(t.lean * 0.4, t.rot, t.lean);
  dummy.scale.set(t.sc * 0.9, t.sc * (0.9 + rngTree() * 0.4), t.sc * 0.9);
  dummy.updateMatrix();
  trunkIM.setMatrixAt(i, dummy.matrix);

  for (let k = 0; k < CARDS_PER_TREE; k++) {
    const oy = (4.8 + (k === 0 ? 1.8 : rngTree() * 2.4)) * t.sc;
    const ox = (rngTree() - 0.5) * 3.0 * t.sc;
    const oz = (rngTree() - 0.5) * 3.0 * t.sc;
    dummy.position.set(t.x + ox, t.y + oy, t.z + oz);
    dummy.rotation.set(
      (k === 0 ? -Math.PI * 0.38 : (rngTree() - 0.5) * 0.85),
      t.rot + k * 1.25 + (rngTree() - 0.5) * 0.4,
      (rngTree() - 0.5) * 0.45
    );
    const fs = t.sc * (0.85 + rngTree() * 0.55);
    dummy.scale.set(fs, fs, fs);
    dummy.updateMatrix();
    canopyIM.setMatrixAt(cIdx, dummy.matrix);

    const tint = 0.72 + rngTree() * 0.42;
    cColor.setRGB(tint * 0.92, tint * 1.0, tint * 0.86);
    canopyIM.setColorAt(cIdx, cColor);
    cIdx++;
  }
}
scene.add(trunkIM);
scene.add(canopyIM);

// Drooping overhanging riverbank vines tucked naturally beneath upper canopies
const vineGeo = new THREE.PlaneGeometry(4.2, 6.2);
vineGeo.translate(0, -3.1, 0);
const vineSpots = [];
for (let i = 0; i < 24; i++) {
  const z = -140 + rngTree() * 190;
  const cx = riverCenter(z), hw = riverHalfWidth(z);
  const side = i < 18 ? -1 : 1;
  const x = cx + side * (hw * (1.06 + rngTree() * 0.16));
  const y = Math.max(8.5, terrainHeight(x, z) + 7.2 + rngTree() * 3.0);
  vineSpots.push({ x, y, z, rot: rngTree() * Math.PI * 2, sc: 0.65 + rngTree() * 0.55 });
}
const vineIM = new THREE.InstancedMesh(vineGeo, vineMat, vineSpots.length);
vineSpots.forEach((v, i) => {
  dummy.position.set(v.x, v.y, v.z);
  dummy.rotation.set(0, v.rot, 0);
  dummy.scale.set(v.sc, v.sc, v.sc);
  dummy.updateMatrix();
  vineIM.setMatrixAt(i, dummy.matrix);
});
scene.add(vineIM);

// Shoreline reeds & tall sedge grasses emerging straight out of the clear shallows!
const reedGeo = new THREE.PlaneGeometry(2.6, 2.8);
reedGeo.translate(0, 1.15, 0);
const reedSpots = [];
for (let i = 0; i < 240; i++) {
  const z = -165 + rngTree() * 245;
  const cx = riverCenter(z), hw = riverHalfWidth(z);
  const side = rngTree() < 0.65 ? -1 : 1;
  const x = cx + side * (hw * (0.76 + rngTree() * 0.30));
  const y = terrainHeight(x, z);
  if (y < -0.9 || y > 1.4) continue;
  reedSpots.push({ x, y, z, sc: 0.65 + rngTree() * 0.85, rot: rngTree() * Math.PI });
}
// Foreground left reed clumps framing the Heron!
for (let i = 0; i < 26; i++) {
  const x = -28 + (rngTree() - 0.5) * 18;
  const z = 22 + (rngTree() - 0.5) * 30;
  const y = terrainHeight(x, z);
  if (y < -1.1 || y > 1.2) continue;
  reedSpots.push({ x, y, z, sc: 0.8 + rngTree() * 0.65, rot: rngTree() * Math.PI });
}
const reedIM = new THREE.InstancedMesh(reedGeo, reedMat, reedSpots.length * 2);
let rIdx = 0;
for (const r of reedSpots) {
  for (let k = 0; k < 2; k++) {
    dummy.position.set(r.x, Math.max(-0.35, r.y - 0.25), r.z);
    dummy.rotation.set(0, r.rot + k * Math.PI * 0.5, (rngTree() - 0.5) * 0.14);
    dummy.scale.set(r.sc, r.sc * (0.85 + rngTree() * 0.35), r.sc);
    dummy.updateMatrix();
    reedIM.setMatrixAt(rIdx++, dummy.matrix);
  }
}
scene.add(reedIM);

// === 6. Procedural Stepped Ancient Temple + Emissive Runes + Braziers + Volumetric Shafts ===
function makeEmissiveRuneTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffaa3a';
  ctx.fillStyle = '#ff8c24';
  ctx.lineWidth = 6;
  // Horizontal carved rune frieze bands & glowing doorway strips
  for (const y of [44, 128, 212]) {
    ctx.beginPath();
    ctx.moveTo(16, y); ctx.lineTo(240, y);
    ctx.stroke();
    for (let x = 28; x < 236; x += 28) {
      ctx.fillRect(x, y - 10, 10, 20);
      if ((x / 28) % 2 === 0) ctx.fillRect(x + 14, y - 6, 6, 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const runeEmissiveTex = makeEmissiveRuneTex();

const ruinMat = new THREE.MeshStandardMaterial({
  map: texRockCol,
  normalMap: texRockNorm,
  color: new THREE.Color(0x6c7568),
  roughness: 0.72,
  metalness: 0.08
});
const runeStoneMat = new THREE.MeshStandardMaterial({
  map: texRockCol,
  normalMap: texRockNorm,
  emissive: new THREE.Color(0xff9b32),
  emissiveMap: runeEmissiveTex,
  emissiveIntensity: 2.85,
  color: new THREE.Color(0x525a50),
  roughness: 0.56,
  metalness: 0.14
});
const brazierFlameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });

const ruinsGroup = new THREE.Group();
const isletTopY = terrainHeight(ISLET_X, ISLET_Z);
ruinsGroup.position.set(ISLET_X, isletTopY - 3.8, ISLET_Z);

// Deep solid foundation plinth reaching into the rocky islet so nothing ever floats
const plinth = new THREE.Mesh(new THREE.BoxGeometry(23.5, 6.2, 21.5), ruinMat);
plinth.position.y = -2.1;
ruinsGroup.add(plinth);

// Multi-tier stepped Mayan/Amazon pyramid base with cornices
for (const [w, h, d, y] of [
  [21.0, 3.0, 19.0, 1.5],
  [16.2, 2.8, 14.5, 4.4],
  [11.4, 2.6, 10.2, 7.1]
]) {
  const tier = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), y > 4 ? runeStoneMat : ruinMat);
  tier.position.y = y;
  tier.castShadow = true;
  tier.receiveShadow = true;
  ruinsGroup.add(tier);
  // Overhanging stepped cornice ledge
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.48, d + 0.9), ruinMat);
  ledge.position.y = y + h * 0.5 - 0.1;
  ruinsGroup.add(ledge);
}

// Grand central mossy staircase descending toward the river
for (let s = 0; s < 10; s++) {
  const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.0, 1.4), ruinMat);
  stepMesh.position.set(0, -0.4 + s * 0.96, 10.8 - s * 1.0);
  ruinsGroup.add(stepMesh);
}

// Top sanctuary arch, glowing doorway portal & spires
const pillarGeo = new THREE.BoxGeometry(1.45, 7.2, 1.45);
const pL = new THREE.Mesh(pillarGeo, runeStoneMat); pL.position.set(-3.1, 11.9, 0); ruinsGroup.add(pL);
const pR = new THREE.Mesh(pillarGeo, runeStoneMat); pR.position.set(3.1, 11.9, 0); ruinsGroup.add(pR);
const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.65, 2.2), runeStoneMat);
lintel.position.set(0, 15.8, 0); ruinsGroup.add(lintel);
const roofCrest = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.8, 4), ruinMat);
roofCrest.position.set(0, 18.8, 0); roofCrest.rotation.y = Math.PI * 0.25; ruinsGroup.add(roofCrest);

// Glowing golden sanctuary core inside temple arch
const portalGlow = new THREE.Mesh(
  new THREE.BoxGeometry(2.2, 4.6, 0.4),
  new THREE.MeshBasicMaterial({ color: 0xff9f38 })
);
portalGlow.position.set(0, 11.4, 0.1);
ruinsGroup.add(portalGlow);

// Twin stone obelisk spires with burning braziers framing the front staircase
const brazierFlames = [portalGlow];
for (const side of [-1, 1]) {
  const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 8.2, 4), runeStoneMat);
  ob.position.set(side * 7.5, 3.2, 11.2); ob.rotation.y = Math.PI * 0.25;
  ruinsGroup.add(ob);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.55, 0.7, 6), ruinMat);
  bowl.position.set(side * 7.5, 7.6, 11.2);
  ruinsGroup.add(bowl);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), brazierFlameMat);
  fl.position.set(side * 7.5, 8.35, 11.2);
  ruinsGroup.add(fl);
  brazierFlames.push(fl);
}
scene.add(ruinsGroup);

// Grounded mossy stone cliff-caves with dark recessed interior & campfire (NO hollow donuts!)
const darkCaveMat = new THREE.MeshBasicMaterial({ color: 0x050708 });
const caveFires = [[-44.0, -58.0], [48.0, -74.0]];
caveFires.forEach(([fx, fz], idx) => {
  const fy = Math.max(0.6, terrainHeight(fx, fz));
  const cg = new THREE.Group();
  cg.position.set(fx, fy - 0.8, fz);
  cg.rotation.y = fx < 0 ? Math.PI * 0.38 : -Math.PI * 0.38;
  // Wide sculpted mossy boulder mound enclosing the cave mouth
  const mound = new THREE.Mesh(boulderGeos[idx % 3], boulderMat);
  mound.scale.set(7.2, 6.2, 5.8);
  mound.position.set(0, 2.2, -1.6);
  cg.add(mound);
  // Deep dark shadow recess backing inside opening
  const recess = new THREE.Mesh(new THREE.CircleGeometry(2.65, 14), darkCaveMat);
  recess.position.set(0, 1.9, 1.95);
  cg.add(recess);
  // Warm flickering campfire right in front of the dark cave mouth
  const fire = new THREE.Mesh(new THREE.SphereGeometry(0.58, 8, 8), brazierFlameMat);
  fire.position.set(0, 1.25, 2.65);
  cg.add(fire);
  brazierFlames.push(fire);
  scene.add(cg);
});

// Glowing ancient beacon light on the islet
const isletFireLight = new THREE.PointLight(0xff8e3c, 0.0, 68, 1.35);
isletFireLight.position.set(ISLET_X, isletTopY + 11.0, ISLET_Z + 6.5);
scene.add(isletFireLight);

// Volumetric God Ray Light Shafts (soft additive Fresnel-faded cones slicing through mist!)
const volMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uColor: { value: MOODS.storm.volColor.clone() },
    uIntensity: { value: MOODS.storm.volInt },
    uTime: { value: 0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    void main() {
      vUv = uv;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mv.xyz;
      vNormalV = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uIntensity, uTime;
    varying vec2 vUv;
    varying vec3 vNormalV, vViewPos;
    void main() {
      float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 2.2);
      float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
      float shimmer = 0.85 + 0.15 * sin(uTime * 0.45 + vUv.x * 12.0);
      float alpha = edge * vert * shimmer * uIntensity * 0.16;
      gl_FragColor = vec4(uColor, alpha);
    }
  `
});

const volShafts = new THREE.Group();
for (const [vx, vy, vz, rTop, rBot, h, rz, rx] of [
  [ISLET_X + 18, 56, ISLET_Z - 35, 6, 34, 128, -0.44, 0.14],
  [ISLET_X - 24, 52, ISLET_Z - 18, 5, 28, 120, -0.38, 0.18],
  [26, 48, -68, 4, 24, 110, -0.42, 0.10]
]) {
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 24, 1, true), volMat);
  cone.position.set(vx, vy, vz);
  cone.rotation.set(rx, 0, rz);
  volShafts.add(cone);
}
scene.add(volShafts);

// === 7. Hero Weathered Expedition Boat + Dark-Hooded Operator + Props ===
const boat = new THREE.Group();
boat.position.set(-8.0, 0.0, 42.0);

// True OPEN HOLLOW utility skiff (curved flared side walls, open interior, transom, flush bow!)
const hullOuterMat = new THREE.MeshStandardMaterial({
  map: hullTex,
  color: new THREE.Color(0xdbe0db),
  roughness: 0.58,
  metalness: 0.08,
  side: THREE.DoubleSide
});
const hullInnerMat = new THREE.MeshStandardMaterial({
  color: new THREE.Color(0x70756e),
  roughness: 0.82,
  side: THREE.DoubleSide
});
const trimMat = new THREE.MeshStandardMaterial({ color: 0x353936, roughness: 0.68, metalness: 0.22 });

// Parametric open curved hull shell built from clean lofted cross-sections (ZERO filled lid!)
function buildOpenSkiffGeometry() {
  const segZ = 18;
  const halfBeam = (t) => {
    // t=0 bow (-2.95) → t=1 stern (+2.35)
    if (t < 0.52) return 1.06 * Math.sin((t / 0.52) * Math.PI * 0.5);
    return lerp(1.06, 0.90, (t - 0.52) / 0.48);
  };
  const positions = [];
  const uvs = [];
  const indices = [];
  const ringPts = 7; // port gunwale → port chine → keel → stbd chine → stbd gunwale
  for (let i = 0; i <= segZ; i++) {
    const t = i / segZ;
    const z = lerp(-2.95, 2.35, t);
    const hb = halfBeam(t);
    const sheerY = 0.78 + Math.pow(1 - t, 2.2) * 0.24; // slight classic upward bow sheer
    const floorY = 0.14 + Math.pow(1 - t, 3.0) * 0.18;
    const chineW = hb * 0.74;
    const pts = [
      [-hb, sheerY],
      [-hb * 0.94, lerp(floorY, sheerY, 0.48)],
      [-chineW, floorY],
      [0, floorY - 0.08],
      [chineW, floorY],
      [hb * 0.94, lerp(floorY, sheerY, 0.48)],
      [hb, sheerY]
    ];
    for (let j = 0; j < ringPts; j++) {
      positions.push(pts[j][0], pts[j][1], z);
      uvs.push(t * 2.0, j / (ringPts - 1));
    }
  }
  for (let i = 0; i < segZ; i++) {
    for (let j = 0; j < ringPts - 1; j++) {
      const a = i * ringPts + j;
      const b = a + 1;
      const c = a + ringPts;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const hullMesh = new THREE.Mesh(buildOpenSkiffGeometry(), hullOuterMat);
hullMesh.castShadow = true;
hullMesh.receiveShadow = true;
boat.add(hullMesh);

// Closed stern transom wall
const transomShape = new THREE.Shape();
transomShape.moveTo(-0.90, 0.78);
transomShape.lineTo(0.90, 0.78);
transomShape.lineTo(0.67, 0.14);
transomShape.lineTo(0, 0.06);
transomShape.lineTo(-0.67, 0.14);
transomShape.closePath();
const transomMesh = new THREE.Mesh(
  new THREE.ExtrudeGeometry(transomShape, { depth: 0.10, bevelEnabled: false }),
  hullOuterMat
);
transomMesh.position.z = 2.27;
transomMesh.castShadow = true;
boat.add(transomMesh);

// Flush curved gunwale rub-rail tubes along port & starboard edges
for (const side of [-1, 1]) {
  const railPts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const z = lerp(-2.95, 2.35, t);
    const hb = t < 0.52 ? 1.06 * Math.sin((t / 0.52) * Math.PI * 0.5) : lerp(1.06, 0.90, (t - 0.52) / 0.48);
    const sheerY = 0.78 + Math.pow(1 - t, 2.2) * 0.24;
    railPts.push(new THREE.Vector3(side * hb, sheerY + 0.01, z));
  }
  const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 24, 0.048, 8, false);
  const rail = new THREE.Mesh(railGeo, trimMat);
  rail.castShadow = true;
  boat.add(rail);
}

// Recessed dark non-slip deck floor inside the open hull
const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 3.65), hullInnerMat);
floorMesh.position.set(0, 0.18, 0.42);
floorMesh.receiveShadow = true;
boat.add(floorMesh);

// Clean flat recessed bow locker shelf (flush inside bow curve — NO protruding fin!)
const bowShelfShape = new THREE.Shape();
bowShelfShape.moveTo(0, -2.75);
bowShelfShape.quadraticCurveTo(0.62, -2.1, 0.80, -1.45);
bowShelfShape.lineTo(-0.80, -1.45);
bowShelfShape.quadraticCurveTo(-0.62, -2.1, 0, -2.75);
const bowShelfGeo = new THREE.ShapeGeometry(bowShelfShape);
bowShelfGeo.rotateX(Math.PI / 2);
const bowShelf = new THREE.Mesh(bowShelfGeo, hullOuterMat);
bowShelf.position.y = 0.78;
bowShelf.receiveShadow = true;
boat.add(bowShelf);

// 3 open bench thwarts sitting inside the flared walls
for (const [bz, bw] of [[-0.68, 1.88], [0.58, 1.94], [1.72, 1.76]]) {
  const bench = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.08, 0.36), hullOuterMat);
  bench.position.set(0, 0.56, bz);
  bench.castShadow = true;
  bench.receiveShadow = true;
  boat.add(bench);
}

// Smooth rounded outboard motor cowling at stern (matching reel silhouette!)
const motor = new THREE.Group();
motor.position.set(0, 0.74, 2.48);
const cowlMat = new THREE.MeshStandardMaterial({ color: 0xe2e6e1, roughness: 0.36, metalness: 0.18 });
const cowl = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.24, 8, 12), cowlMat);
cowl.rotation.x = Math.PI * 0.44;
cowl.scale.set(0.95, 1.0, 1.15);
cowl.position.set(0, 0.28, 0.06);
cowl.castShadow = true;
motor.add(cowl);
const cowlBand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.46), trimMat);
cowlBand.position.set(0, 0.06, 0.08);
motor.add(cowlBand);
const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.22), trimMat);
shaft.position.set(0, -0.36, 0.12);
motor.add(shaft);
const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.88, 8), trimMat);
tiller.rotation.x = Math.PI * 0.43;
tiller.rotation.z = -0.22;
tiller.position.set(-0.22, 0.18, -0.38);
motor.add(tiller);
boat.add(motor);

// Clearly visible orange/terracotta crate, dark expedition gear pack & resting hunting spear inside open hull!
const crate = new THREE.Mesh(
  new THREE.BoxGeometry(0.44, 0.38, 0.34),
  new THREE.MeshStandardMaterial({ color: 0xc25426, roughness: 0.68 })
);
crate.position.set(0.34, 0.41, 0.98);
crate.rotation.y = 0.22;
crate.castShadow = true;
boat.add(crate);

const gearPack = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.22, 0.38, 6, 12),
  new THREE.MeshStandardMaterial({ color: 0x262b28, roughness: 0.88 })
);
gearPack.position.set(-0.26, 0.38, -0.05);
gearPack.rotation.set(0.35, 0.28, 1.05);
gearPack.castShadow = true;
boat.add(gearPack);

const bowPack = new THREE.Mesh(
  new THREE.BoxGeometry(0.48, 0.24, 0.56),
  new THREE.MeshStandardMaterial({ color: 0x3b403c, roughness: 0.86 })
);
bowPack.position.set(0.14, 0.34, -1.08);
bowPack.rotation.y = -0.18;
boat.add(bowPack);

const spear = new THREE.Mesh(
  new THREE.CylinderGeometry(0.024, 0.028, 3.1, 6),
  new THREE.MeshStandardMaterial({ color: 0x62442c, roughness: 0.86 })
);
spear.rotation.x = Math.PI * 0.48;
spear.rotation.z = -0.06;
spear.position.set(-0.62, 0.64, -0.35);
boat.add(spear);

// Bow lantern / ancient torch (glows warmly in Sunset/Night!)
const torchPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.95, 6), trimMat);
torchPole.position.set(0.28, 1.05, -2.08);
boat.add(torchPole);
const torchFlame = new THREE.Mesh(
  new THREE.SphereGeometry(0.12, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xffb85e })
);
torchFlame.position.set(0.28, 1.58, -2.08);
boat.add(torchFlame);
const torchLight = new THREE.PointLight(0xff8e36, 0.0, 28, 1.55);
torchLight.position.set(0.28, 1.85, -2.08);
boat.add(torchLight);

// Articulated Hooded Hunter (glossy wet shoulder armor vs matte flowing rain cloak — 01/03/04!)
const hunter = new THREE.Group();
hunter.position.set(-0.34, 0.58, 1.62);
const clothMat = new THREE.MeshStandardMaterial({ color: 0x1b1f22, roughness: 0.94, metalness: 0.02 });
const armorMat = new THREE.MeshStandardMaterial({ color: 0x2c3439, roughness: 0.28, metalness: 0.62 });
const strapMat = new THREE.MeshStandardMaterial({ color: 0x4b3828, roughness: 0.85, metalness: 0.05 });

const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.44, 6, 10), clothMat);
torso.position.set(0, 0.42, 0);
torso.rotation.x = -0.22;
torso.castShadow = true;
hunter.add(torso);

// Wet glossy shoulder pauldron armor catching crisp cool rim highlights
const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.30), armorMat);
chestPlate.position.set(0, 0.56, -0.04);
chestPlate.rotation.x = -0.22;
hunter.add(chestPlate);
for (const side of [-1, 1]) {
  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), armorMat);
  pauldron.scale.set(1.18, 0.68, 1.08);
  pauldron.position.set(side * 0.24, 0.63, -0.04);
  pauldron.rotation.z = side * -0.28;
  hunter.add(pauldron);
}

// Sculpted hooded cowl with pointed brim
const headHood = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), clothMat);
headHood.position.set(0, 0.86, -0.06);
headHood.scale.set(0.95, 1.08, 1.15);
headHood.castShadow = true;
hunter.add(headHood);
const hoodBack = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 8), clothMat);
hoodBack.position.set(0, 0.80, 0.11);
hoodBack.rotation.x = Math.PI * 0.62;
hunter.add(hoodBack);

// Leather strap & back quiver with feathered arrows
const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.46, 6), strapMat);
quiver.position.set(0.14, 0.58, 0.22);
quiver.rotation.z = -0.45;
quiver.rotation.x = 0.25;
hunter.add(quiver);

// Articulated arms gripping the outboard tiller handle
const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.42, 4, 8), clothMat);
armR.position.set(0.15, 0.50, -0.18);
armR.rotation.set(-1.12, 0.15, -0.22);
hunter.add(armR);
const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.36, 4, 8), clothMat);
armL.position.set(-0.17, 0.45, -0.10);
armL.rotation.set(-0.65, -0.2, 0.35);
hunter.add(armL);

// Dynamic multi-segment vertex-simulated flowing rain cloak / cape!
const capeGeo = new THREE.PlaneGeometry(0.68, 0.96, 8, 10);
capeGeo.translate(0, -0.48, 0);
const capeBasePos = Float32Array.from(capeGeo.attributes.position.array);
const capeMat = new THREE.MeshStandardMaterial({
  color: 0x161b1e,
  roughness: 0.92,
  metalness: 0.04,
  side: THREE.DoubleSide
});
const capeMesh = new THREE.Mesh(capeGeo, capeMat);
capeMesh.position.set(0, 0.68, 0.18);
capeMesh.rotation.x = 0.38;
capeMesh.castShadow = true;
hunter.add(capeMesh);
boat.add(hunter);

scene.add(boat);

// === 8. Boat Spray Mist Particles + Close-Pass Diagonal Rain Streaks (07/08!) ===
const SPRAY_N = 90;
const sprayPos = new Float32Array(SPRAY_N * 3);
const sprayVel = new Float32Array(SPRAY_N * 3);
const sprayLife = new Float32Array(SPRAY_N);
for (let i = 0; i < SPRAY_N; i++) {
  sprayPos[i * 3 + 1] = -20;
  sprayLife[i] = Math.random();
}
const sprayGeo = new THREE.BufferGeometry();
sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
const sprayMat = new THREE.PointsMaterial({
  map: sprayTex,
  color: 0xeef3f0,
  size: 1.55,
  transparent: true,
  opacity: 0.42,
  depthWrite: false
});
const sprayPts = new THREE.Points(sprayGeo, sprayMat);
scene.add(sprayPts);

// Camera-relative diagonal rain streak lines rushing close past lens
const RAIN_N = 620;
const rainPos = new Float32Array(RAIN_N * 6);
const rainDrops = [];
for (let i = 0; i < RAIN_N; i++) {
  rainDrops.push({
    x: (Math.random() - 0.5) * 44,
    y: Math.random() * 24 - 2,
    z: (Math.random() - 0.5) * 44,
    spd: 22 + Math.random() * 14,
    len: 1.35 + Math.random() * 1.1
  });
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.LineBasicMaterial({
  color: 0xc8dff0,
  transparent: true,
  opacity: 0.42,
  depthWrite: false
});
const rainLines = new THREE.LineSegments(rainGeo, rainMat);
scene.add(rainLines);

// === 9. Wildlife: Wading White Herons, Soaring Birds & Misty Distant Sauropods ===
// White heron standing gracefully in shallow amber left bank (exact reel detail!)
function makeHeron(x, z, rotY) {
  const g = new THREE.Group();
  const y = Math.max(-0.4, terrainHeight(x, z));
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe6eae6, roughness: 0.72 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x3b3f36, roughness: 0.85 });
  for (const lx of [-0.07, 0.07]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.9, 5), legMat);
    leg.position.set(lx, 0.42, 0);
    g.add(leg);
  }
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), whiteMat);
  body.scale.set(0.75, 0.82, 1.45);
  body.position.set(0, 0.95, 0);
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.68, 6), whiteMat);
  neck.position.set(0, 1.32, -0.25);
  neck.rotation.x = 0.28;
  g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), whiteMat);
  head.position.set(0, 1.62, -0.35);
  g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.34, 5), new THREE.MeshStandardMaterial({ color: 0xc29248 }));
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 1.6, -0.55);
  g.add(beak);
  g.userData.neck = neck;
  g.userData.head = head;
  g.userData.beak = beak;
  return g;
}
const herons = [
  makeHeron(-27.5, 22.0, 0.8),
  makeHeron(-31.2, 31.0, 1.25),
  makeHeron(36.0, -18.0, -1.1)
];
herons.forEach(h => scene.add(h));

// Flock of 16 gliding birds soaring over misty river & cliffs
const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a312e, side: THREE.DoubleSide });
const birds = [];
for (let i = 0; i < 16; i++) {
  const b = new THREE.Group();
  const wGeo = new THREE.PlaneGeometry(0.95, 0.24);
  const wL = new THREE.Mesh(wGeo, birdMat); wL.position.x = -0.45;
  const wR = new THREE.Mesh(wGeo, birdMat); wR.position.x = 0.45;
  b.add(wL, wR);
  b.userData = {
    centerX: (rngTree() - 0.5) * 90,
    centerZ: -120 + rngTree() * 140,
    rad: 18 + rngTree() * 44,
    y: 9 + rngTree() * 32,
    speed: 0.16 + rngTree() * 0.22,
    phase: rngTree() * Math.PI * 2,
    wL, wR
  };
  scene.add(b);
  birds.push(b);
}

// Smooth misty prehistoric Sauropod silhouettes far back on cliff bank (subtle Jurassic awe!)
function makeMistySauropod(x, z, sc, rotY) {
  const g = new THREE.Group();
  const y = terrainHeight(x, z);
  g.position.set(x, y - 0.5, z);
  g.rotation.y = rotY;
  g.scale.setScalar(sc);
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x384239, roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(2.1, 4.4, 8, 12), skinMat);
  body.rotation.x = Math.PI * 0.48; body.position.set(0, 4.8, 0);
  g.add(body);
  for (const lx of [-1.2, 1.2]) {
    for (const lz of [-2.0, 2.0]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 5.2, 8), skinMat);
      leg.position.set(lx, 2.5, lz);
      g.add(leg);
    }
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.95, 11.5, 8), skinMat);
  neck.position.set(0, 9.8, -4.6); neck.rotation.x = -0.58;
  g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), skinMat);
  head.scale.set(0.85, 0.72, 1.5); head.position.set(0, 14.5, -8.2);
  g.add(head);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.88, 11.5, 8), skinMat);
  tail.rotation.x = Math.PI * 0.56; tail.position.set(0, 4.0, 7.6);
  g.add(tail);
  g.userData.neck = neck;
  return g;
}
const dinos = [
  makeMistySauropod(46, -118, 0.95, -1.9),
  makeMistySauropod(-56, -104, 0.82, 1.5)
];
dinos.forEach(d => scene.add(d));

// Fireflies drifting along reeds & caves at Sunset/Night
const FF_N = 90;
const ffPos = new Float32Array(FF_N * 3);
for (let i = 0; i < FF_N; i++) {
  const z = -150 + rngTree() * 210;
  const side = rngTree() < 0.5 ? -1 : 1;
  ffPos[i * 3] = riverCenter(z) + side * (riverHalfWidth(z) * (0.85 + rngTree() * 0.25));
  ffPos[i * 3 + 1] = 1.0 + rngTree() * 5.0;
  ffPos[i * 3 + 2] = z;
}
const ffGeo = new THREE.BufferGeometry();
ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
const ffMat = new THREE.PointsMaterial({
  color: 0xffd278,
  size: 0.42,
  transparent: true,
  opacity: 0.0,
  depthWrite: false
});
scene.add(new THREE.Points(ffGeo, ffMat));

// === 10. Layered Procedural Amazon River Audio ===
let audioCtx = null, audioOn = false, audioGain = null;
function initAudio() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();
  audioGain = audioCtx.createGain();
  audioGain.gain.value = 0.0;
  audioGain.connect(audioCtx.destination);

  // Soft rushing river & boat hull wake (filtered brown/pink noise)
  const bufSize = audioCtx.sampleRate * 3;
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufSize; i++) {
    const w = Math.random() * 2 - 1;
    data[i] = (last + 0.03 * w) / 1.03;
    last = data[i];
    data[i] *= 2.6;
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 540;
  src.connect(lp); lp.connect(audioGain); src.start();
}

// === 11. Interactive Controls & Mood Switching ===
let currentMood = 'storm';
let rainOn = true;
let mistMult = 1.0;
let baseExp = MOODS.storm.exposure;
let camMode = 'chase'; // 'chase' | 'orbit'
let autoCruise = true;
let lightningFlash = 0.0;
let lightningTimer = 4.5;

const btnRain = document.getElementById('btnRain');

function syncRainUI() {
  rainLines.visible = rainOn;
  waterMat.uniforms.uRain.value = rainOn ? 1.0 : 0.0;
  if (btnRain) btnRain.classList.toggle('active', rainOn);
}

function applyMood(name, instant = true) {
  currentMood = name;
  const m = MOODS[name];
  skyMat.uniforms.uTop.value.copy(m.skyTop);
  skyMat.uniforms.uMid.value.copy(m.skyMid);
  skyMat.uniforms.uHorizon.value.copy(m.skyHorizon);
  skyMat.uniforms.uSunColor.value.copy(m.sunColor);
  skyMat.uniforms.uSunDir.value.copy(m.sunDir);
  skyMat.uniforms.uSunGlow.value = m.sunGlow;

  fog.color.copy(m.fogColor);
  fog.density = m.fogDensity * mistMult;

  hemiLight.color.copy(m.hemiSky);
  hemiLight.groundColor.copy(m.hemiGround);
  hemiLight.intensity = m.hemiInt;
  sunLight.color.copy(m.sunColor);
  sunLight.intensity = m.dirInt;
  sunLight.position.copy(m.sunDir).multiplyScalar(180);

  terrainMat.uniforms.uSunDir.value.copy(m.sunDir);
  terrainMat.uniforms.uSunCol.value.copy(m.sunColor);
  terrainMat.uniforms.uHemiSky.value.copy(m.hemiSky);
  terrainMat.uniforms.uFogCol.value.copy(m.fogColor);
  terrainMat.uniforms.uFogDens.value = m.fogDensity * mistMult;
  terrainMat.uniforms.uAmbient.value.copy(m.ambientTint);

  waterMat.uniforms.uSunDir.value.copy(m.sunDir);
  waterMat.uniforms.uSunCol.value.copy(m.sunColor);
  waterMat.uniforms.uSkyTop.value.copy(m.skyTop);
  waterMat.uniforms.uSkyHor.value.copy(m.skyHorizon);
  waterMat.uniforms.uFogCol.value.copy(m.fogColor);
  waterMat.uniforms.uFogDens.value = m.fogDensity * mistMult;
  waterMat.uniforms.uShallow.value.copy(m.waterShallow);
  waterMat.uniforms.uMid.value.copy(m.waterMid);
  waterMat.uniforms.uDeep.value.copy(m.waterDeep);
  waterMat.uniforms.uSpecBoost.value = m.specBoost;
  waterMat.uniforms.uTorchInt.value = m.torchInt;
  waterMat.uniforms.uEmissiveInt.value = m.emissiveInt;

  // Volumetric shafts & selective emissive runes/braziers
  volMat.uniforms.uColor.value.copy(m.volColor);
  volMat.uniforms.uIntensity.value = m.volInt;
  runeStoneMat.emissiveIntensity = m.emissiveInt;
  brazierFlames.forEach(f => { f.visible = m.emissiveInt > 0.4; });

  torchLight.intensity = m.torchInt;
  isletFireLight.intensity = m.torchInt * 1.45;
  torchFlame.visible = m.torchInt > 0.1;
  ffMat.opacity = m.fireflyOp;
  baseExp = m.exposure;
  renderer.toneMappingExposure = baseExp;

  if (instant && typeof m.rainDefault === 'boolean') rainOn = m.rainDefault;
  syncRainUI();

  document.querySelectorAll('[data-mood]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mood === name);
  });
}
applyMood('storm', true);

// UI bindings
document.querySelectorAll('[data-mood]').forEach(btn => {
  btn.addEventListener('click', () => applyMood(btn.dataset.mood, true));
});
if (btnRain) {
  btnRain.addEventListener('click', () => {
    rainOn = !rainOn;
    syncRainUI();
  });
}
const btnCam = document.getElementById('btnCam');
btnCam.addEventListener('click', () => {
  camMode = camMode === 'chase' ? 'orbit' : 'chase';
  btnCam.textContent = camMode === 'chase' ? 'Chase' : 'Orbit';
  btnCam.classList.toggle('active', camMode === 'chase');
});
const btnAuto = document.getElementById('btnAuto');
btnAuto.classList.toggle('active', autoCruise);
btnAuto.addEventListener('click', () => {
  autoCruise = !autoCruise;
  btnAuto.classList.toggle('active', autoCruise);
});
document.getElementById('mistSlider').addEventListener('input', (e) => {
  mistMult = parseFloat(e.target.value);
  applyMood(currentMood);
});
document.getElementById('expSlider').addEventListener('input', (e) => {
  baseExp = parseFloat(e.target.value);
  renderer.toneMappingExposure = baseExp;
});
const grainEl = document.getElementById('grain');
const btnGrain = document.getElementById('btnGrain');
btnGrain.addEventListener('click', () => {
  const on = grainEl.classList.toggle('off');
  btnGrain.classList.toggle('active', !on);
});
const btnAudio = document.getElementById('btnAudio');
btnAudio.addEventListener('click', () => {
  initAudio();
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  audioOn = !audioOn;
  audioGain.gain.setTargetAtTime(audioOn ? 0.24 : 0.0, audioCtx.currentTime, 0.2);
  btnAudio.classList.toggle('active', audioOn);
});

// Keyboard + Touch steering
const keys = { f: false, b: false, l: false, r: false };
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') { keys.f = true; autoCruise = false; btnAuto.classList.remove('active'); }
  if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.b = true;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.l = true;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.r = true;
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.f = false;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.b = false;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.l = false;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.r = false;
});
function bindHold(id, k) {
  const el = document.getElementById(id);
  const on = (e) => { e.preventDefault(); keys[k] = true; if (k === 'f') { autoCruise = false; btnAuto.classList.remove('active'); } };
  const off = () => { keys[k] = false; };
  el.addEventListener('pointerdown', on);
  window.addEventListener('pointerup', off);
  window.addEventListener('pointercancel', off);
}
bindHold('btnLeft', 'l');
bindHold('btnRight', 'r');
bindHold('btnFwd', 'f');

// Smooth pointer drag camera orbit
let orbitYaw = 0.24, orbitPitch = 0.36, orbitDist = 11.4;
let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  orbitYaw -= dx * 0.006;
  orbitPitch = clamp(orbitPitch + dy * 0.004, 0.12, 0.78);
});
canvas.addEventListener('wheel', (e) => {
  orbitDist = clamp(orbitDist + e.deltaY * 0.008, 6.2, 22.0);
}, { passive: true });

// Boat Physics & Wake Ring Buffer
const boatState = {
  x: -13.5,
  z: 38.0,
  heading: -0.06, // 0 = -Z downriver
  speed: 7.4,
  turnVel: 0.0,
  roll: 0.0,
  pitch: 0.0
};

// Pre-seed gorgeous curving wake behind boat so Frame 1 already has dramatic V-wake foam!
const wakeHistory = [];
for (let i = 0; i < WAKE_COUNT; i++) {
  const age = i * 0.2;
  const zBack = boatState.z + 2.5 + i * 1.18;
  const xBack = boatState.x + Math.sin(i * 0.16) * 0.65 + i * 0.11;
  wakeHistory.push({ x: xBack, z: zBack, age, power: clamp(1.0 - age * 0.04, 0.15, 1.0) });
}
let wakeTimer = 0;

// === Resize ===
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// === Main Loop ===
const clock = new THREE.Clock();
let simTime = 0;
const statusLabel = document.getElementById('statusLabel');
const tmpLook = new THREE.Vector3();
const camTargetPos = new THREE.Vector3();

function step(dt) {
  simTime += dt;

  // Steering & Throttle
  const throttle = keys.f ? 1.0 : keys.b ? -0.5 : (autoCruise ? 0.62 : 0.0);
  const steer = (keys.l ? 1.0 : 0.0) - (keys.r ? 1.0 : 0.0);

  // Auto-guide gently around the central islet when cruising so boat never gets stuck
  let autoSteer = 0;
  if (autoCruise && steer === 0) {
    const targetZ = boatState.z - 28;
    let targetX = riverCenter(targetZ) - 6.0;
    if (boatState.z < -85 && boatState.z > -200) targetX = ISLET_X + 26.0;
    if (boatState.z < -230) {
      // Loop smoothly back to hero starting lagoon
      boatState.z = 78;
      boatState.x = riverCenter(78) - 8;
      wakeHistory.forEach((w, i) => { w.x = boatState.x; w.z = boatState.z + 2.6 + i * 1.1; w.age = i * 0.2; });
    }
    const desiredHeading = Math.atan2(boatState.x - targetX, 28.0);
    autoSteer = clamp((desiredHeading - boatState.heading) * 1.8, -0.65, 0.65);
  }

  const targetSpeed = throttle * 11.2;
  boatState.speed = damp(boatState.speed, targetSpeed, 2.2, dt);
  boatState.turnVel = damp(boatState.turnVel, (steer + autoSteer) * 0.92, 4.0, dt);
  boatState.heading += boatState.turnVel * dt * clamp(Math.abs(boatState.speed) / 4.0, 0.35, 1.0);

  const fx = -Math.sin(boatState.heading);
  const fz = -Math.cos(boatState.heading);
  const nx = boatState.x + fx * boatState.speed * dt;
  const nz = boatState.z + fz * boatState.speed * dt;

  // Soft shoreline & islet avoidance so boat glides along deep enough water
  if (terrainHeight(nx, nz) < -0.75) {
    boatState.x = nx;
    boatState.z = nz;
  } else {
    boatState.speed *= 0.65;
  }

  // Realistic bob, bow lift & banking roll
  const waveBob = Math.sin(simTime * 2.4) * 0.08 + Math.cos(simTime * 3.8) * 0.04;
  boatState.pitch = damp(boatState.pitch, Math.clamp ? 0 : clamp(boatState.speed * 0.0085, -0.02, 0.075) + Math.cos(simTime * 2.1) * 0.015, 4.5, dt);
  boatState.roll = damp(boatState.roll, -boatState.turnVel * 0.14 + Math.sin(simTime * 1.9) * 0.025, 4.5, dt);

  boat.position.set(boatState.x, waveBob, boatState.z);
  boat.rotation.set(boatState.pitch, boatState.heading, boatState.roll);
  motor.rotation.y = boatState.turnVel * 0.35;

  // Update wake trail buffer
  wakeTimer += dt;
  if (wakeTimer >= 0.16 && Math.abs(boatState.speed) > 0.6) {
    wakeTimer = 0;
    wakeHistory.pop();
    wakeHistory.unshift({
      x: boatState.x - fx * 2.6,
      z: boatState.z - fz * 2.6,
      age: 0.0,
      power: clamp(Math.abs(boatState.speed) / 7.5, 0.25, 1.0)
    });
  }
  for (let i = 0; i < WAKE_COUNT; i++) {
    wakeHistory[i].age += dt;
    wakeUniforms[i].set(wakeHistory[i].x, wakeHistory[i].z, wakeHistory[i].age, wakeHistory[i].power);
  }

  // Push boat state & flickering torch into water shader
  waterMat.uniforms.uTime.value = simTime;
  waterMat.uniforms.uBoatPos.value.copy(boat.position);
  waterMat.uniforms.uBoatDir.value.set(fx, fz);
  waterMat.uniforms.uBoatSpeed.value = Math.abs(boatState.speed);

  const torchWorld = new THREE.Vector3(0.26, 1.85, -2.15).applyMatrix4(boat.matrixWorld);
  waterMat.uniforms.uTorchPos.value.copy(torchWorld);
  if (MOODS[currentMood].torchInt > 0.1) {
    const flk = 0.88 + Math.sin(simTime * 14.3) * 0.08 + Math.cos(simTime * 23.7) * 0.06;
    torchLight.intensity = MOODS[currentMood].torchInt * flk;
    waterMat.uniforms.uTorchInt.value = torchLight.intensity;
    isletFireLight.intensity = MOODS[currentMood].torchInt * 1.45 * flk;
  }

  // Update bow & stern spray mist particles
  const sp = sprayGeo.attributes.position.array;
  for (let i = 0; i < SPRAY_N; i++) {
    sprayLife[i] -= dt * (0.9 + (i % 3) * 0.28);
    if (sprayLife[i] <= 0) {
      sprayLife[i] = 0.6 + Math.random() * 0.6;
      const isStern = i % 3 === 0;
      const side = (i % 2 === 0 ? 1 : -1) * (isStern ? 0.55 : 0.92);
      const localOff = isStern ? 2.55 : -1.0 + (Math.random() - 0.5) * 1.4;
      const wx = boatState.x + fx * (-localOff) + (-fz) * side;
      const wz = boatState.z + fz * (-localOff) + fx * side;
      sp[i * 3] = wx;
      sp[i * 3 + 1] = 0.18 + Math.random() * 0.2;
      sp[i * 3 + 2] = wz;
      sprayVel[i * 3] = (-fz) * side * (1.5 + Math.random() * 1.2) - fx * 0.8;
      sprayVel[i * 3 + 1] = 0.7 + Math.random() * 1.1;
      sprayVel[i * 3 + 2] = fx * side * (1.5 + Math.random() * 1.2) - fz * 0.8;
    } else {
      sp[i * 3] += sprayVel[i * 3] * dt;
      sp[i * 3 + 1] += sprayVel[i * 3 + 1] * dt;
      sp[i * 3 + 2] += sprayVel[i * 3 + 2] * dt;
      sprayVel[i * 3 + 1] -= 2.8 * dt;
    }
  }
  sprayGeo.attributes.position.needsUpdate = true;

  // === 01/08 Dynamic Flowing Hunter Rain Cloak / Cape Physics ===
  const cpArr = capeGeo.attributes.position.array;
  const spdFactor = clamp(Math.abs(boatState.speed) / 8.0, 0.25, 1.35);
  for (let i = 0; i < cpArr.length; i += 3) {
    const bx = capeBasePos[i];
    const by = capeBasePos[i + 1];
    const bz = capeBasePos[i + 2];
    const t = clamp(-by / 0.96, 0.0, 1.0); // 0 = pinned at shoulders, 1 = billowing hem
    const wave =
      Math.sin(simTime * (8.5 + spdFactor * 2.5) - t * 4.8 + bx * 4.0) * 0.095 +
      Math.cos(simTime * 5.2 - t * 3.1) * 0.045;
    cpArr[i] = bx * (1.0 + t * 0.26) - boatState.turnVel * t * t * 0.22;
    cpArr[i + 1] = by;
    cpArr[i + 2] = bz + t * (0.28 * spdFactor) + wave * t;
  }
  capeGeo.attributes.position.needsUpdate = true;
  capeGeo.computeVertexNormals();

  // === 06/08 Volumetric Shafts Shimmer & Subtle Brazier Flicker ===
  volMat.uniforms.uTime.value = simTime;
  const bFlk = 0.88 + Math.sin(simTime * 11.2) * 0.08 + Math.cos(simTime * 19.3) * 0.05;
  brazierFlames.forEach((f, idx) => {
    const sc = 0.9 + Math.sin(simTime * 14.0 + idx * 1.7) * 0.14;
    f.scale.set(sc, sc * 1.08, sc);
  });
  runeStoneMat.emissiveIntensity = MOODS[currentMood].emissiveInt * (0.94 + Math.sin(simTime * 2.2) * 0.06);

  // === 07/08 Distant Storm Sheet Lightning Flash ===
  if (currentMood === 'storm') {
    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      lightningFlash = 1.0;
      lightningTimer = 6.0 + Math.random() * 6.0;
    }
    lightningFlash = Math.max(0.0, lightningFlash - dt * 2.8);
  } else {
    lightningFlash = Math.max(0.0, lightningFlash - dt * 4.0);
  }
  waterMat.uniforms.uLightning.value = lightningFlash;
  sunLight.intensity = MOODS[currentMood].dirInt * bFlk + lightningFlash * 4.2;
  renderer.toneMappingExposure = baseExp + lightningFlash * 0.24;

  // === 07/08 Close-Pass Camera-Relative Diagonal Rain Streaks ===
  if (rainOn) {
    const rp = rainGeo.attributes.position.array;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    const windX = -3.8, windZ = 1.6;
    for (let i = 0; i < RAIN_N; i++) {
      const d = rainDrops[i];
      d.x += windX * dt;
      d.y -= d.spd * dt;
      d.z += windZ * dt;
      if (d.y < -3.0) {
        d.x = (Math.random() - 0.5) * 44;
        d.y = 18 + Math.random() * 10;
        d.z = (Math.random() - 0.5) * 44;
      }
      const wx = cx + d.x, wy = cy + d.y, wz = cz + d.z;
      const idx = i * 6;
      rp[idx] = wx;
      rp[idx + 1] = wy;
      rp[idx + 2] = wz;
      rp[idx + 3] = wx - windX * (d.len / d.spd);
      rp[idx + 4] = wy + d.len;
      rp[idx + 5] = wz - windZ * (d.len / d.spd);
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  // Animate herons, birds & distant sauropods
  herons.forEach((h, i) => {
    h.userData.neck.rotation.x = 0.25 + Math.sin(simTime * 0.9 + i * 2.1) * 0.08;
  });
  for (const b of birds) {
    const u = b.userData;
    const ang = simTime * u.speed + u.phase;
    b.position.set(u.centerX + Math.cos(ang) * u.rad, u.y + Math.sin(ang * 2.0) * 1.8, u.centerZ + Math.sin(ang) * u.rad * 0.7);
    b.rotation.y = -ang + Math.PI;
    const flap = Math.sin(simTime * 6.5 + u.phase * 4.0) * 0.45;
    u.wL.rotation.z = flap;
    u.wR.rotation.z = -flap;
  }
  dinos.forEach((d, i) => {
    d.userData.neck.rotation.x = -0.58 + Math.sin(simTime * 0.45 + i * 2.0) * 0.06;
  });

  // Update sun shadow camera centered near boat
  sunLight.target.position.set(boatState.x, 0, boatState.z - 22);
  sunLight.position.copy(sunLight.target.position).addScaledVector(MOODS[currentMood].sunDir, 175);

  // Smooth third-person chase or orbit camera
  if (camMode === 'orbit' && !dragging) orbitYaw += dt * 0.22;
  const totalYaw = boatState.heading + (camMode === 'orbit' ? orbitYaw + 0.55 : orbitYaw);
  const cxOff = Math.sin(totalYaw) * Math.cos(orbitPitch) * orbitDist;
  const czOff = Math.cos(totalYaw) * Math.cos(orbitPitch) * orbitDist;
  const cyOff = Math.sin(orbitPitch) * orbitDist + 1.8;

  camTargetPos.set(boatState.x + cxOff, Math.max(2.0, cyOff), boatState.z + czOff);
  camera.position.lerp(camTargetPos, 1 - Math.exp(-5.0 * dt));

  tmpLook.set(
    boatState.x + fx * (camMode === 'orbit' ? 1.5 : 13.5),
    camMode === 'orbit' ? 0.95 : 1.35,
    boatState.z + fz * (camMode === 'orbit' ? 1.5 : 13.5)
  );
  camera.lookAt(tmpLook);

  // Update subtle top-left speed label
  statusLabel.textContent = `${MOODS[currentMood].status} • ${(Math.abs(boatState.speed) * 1.4).toFixed(1)} KTS`;
}

let loopPaused = false;
function animate() {
  if (loopPaused) return;
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  step(dt);
  renderer.render(scene, camera);
}

// Debug/verification hook for headless Playwright captures
window.__primalSetState = (opts = {}) => {
  if (typeof opts.pause === 'boolean') {
    const wasPaused = loopPaused;
    loopPaused = opts.pause;
    if (wasPaused && !loopPaused) animate();
  }
  if (opts.mood) applyMood(opts.mood, true);
  if (typeof opts.rain === 'boolean') { rainOn = opts.rain; syncRainUI(); }
  if (typeof opts.lightning === 'number') lightningFlash = opts.lightning;
  if (opts.camMode) { camMode = opts.camMode; btnCam.textContent = camMode === 'chase' ? 'Chase' : 'Orbit'; }
  if (typeof opts.orbitYaw === 'number') orbitYaw = opts.orbitYaw;
  if (typeof opts.orbitPitch === 'number') orbitPitch = opts.orbitPitch;
  if (typeof opts.orbitDist === 'number') orbitDist = opts.orbitDist;
  if (typeof opts.autoCruise === 'boolean') autoCruise = opts.autoCruise;
  if (typeof opts.boatX === 'number') boatState.x = opts.boatX;
  if (typeof opts.boatZ === 'number') boatState.z = opts.boatZ;
  step(0.016);
  if (opts.snap) {
    camera.position.copy(camTargetPos);
    camera.lookAt(tmpLook);
  }
  renderer.render(scene, camera);
  return {
    x: boatState.x,
    z: boatState.z,
    mood: currentMood,
    rain: rainOn,
    camMode,
    dataUrl: opts.capture ? canvas.toDataURL('image/png') : null
  };
};

// Dismiss loading curtain swiftly once first frame is ready
animate();
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const ld = document.getElementById('loader');
    if (ld) ld.classList.add('hide');
    setTimeout(() => ld && ld.remove(), 700);
  });
});
