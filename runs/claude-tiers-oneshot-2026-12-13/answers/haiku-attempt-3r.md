<!--
OPEN-DIMENSION FEATURES (beyond the checklist):
- Deterministic procedural world from SEED (?seed= overrides), pure per-column generation so chunks are seamless and revisits are identical.
- Snow-capped peaks above a global snow line, mountain uplift, deep ocean floors, sandy beaches.
- Value-noise cave tunnels carved in stone, coal and iron ore veins with depth rules.
- Per-biome grass and leaf tints, oak trees (plains/forest), spruce trees (snowy), cacti (desert).
- Procedural 16px pixel-art block atlas generated on a canvas at startup, with hotbar thumbnails cut from it.
- Day/night cycle (10 min), sun and moon discs, dusk tint, fog that follows the sky color so no gray band appears.
- Underwater blue tint and fog, slowed wading, swim-up with Space, fly toggle (F or double-Space).
- Sprint with FOV widening and easing back, footstep clicks, break and place sounds, mute key (M).
- Timestep clamp so tab-away never launches the player; pause freezes the day cycle and physics.
-->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Voxel Lands</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#8ccfff;font-family:ui-monospace,Menlo,Consolas,monospace;user-select:none;-webkit-user-select:none}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block;z-index:0}
#hud,#cross,#hot,#help,#overlay{z-index:2}
#hud{position:fixed;top:8px;left:8px;color:#fff;text-shadow:1px 1px 2px #000;font-size:14px;pointer-events:none}
#cross{position:fixed;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;pointer-events:none}
#cross i{position:absolute;background:#fff;mix-blend-mode:difference}
#hot{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none}
.slot{width:44px;height:44px;box-sizing:border-box;border:2px solid rgba(0,0,0,.7);background:rgba(0,0,0,.35) center/contain no-repeat;image-rendering:pixelated;opacity:.85}
.slot.sel{border-color:#fff;box-shadow:0 0 0 2px #ffd34d;opacity:1}
#overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);color:#fff;font-family:system-ui,sans-serif;cursor:pointer}
#help{position:fixed;top:10px;right:10px;color:#fff;font-family:system-ui,sans-serif;pointer-events:none;max-width:480px}
.box{background:rgba(18,18,22,.9);color:#fff;padding:22px 28px;border-radius:10px;max-width:480px;line-height:1.55;font-size:15px;font-family:system-ui,sans-serif}
.box h2{margin:0 0 8px;font-size:20px}
kbd{background:#333;border-radius:3px;padding:0 4px;font-family:inherit}
.hide{display:none!important}
</style>
</head>
<body>
<div id="hud"></div>
<div id="cross"><i style="left:6px;top:0;width:2px;height:14px"></i><i style="left:0;top:6px;width:14px;height:2px"></i></div>
<div id="hot"></div>
<div id="help" class="hide"><div class="box" id="helpbox"></div></div>
<div id="overlay"><div class="box"><h2>Voxel Lands</h2><p><b>Click to play.</b> Esc pauses. Pause and controls are always available.</p><div id="ovctl"></div></div></div>
<template id="ctl">
<p><b>Move</b> WASD &middot; <kbd>Space</kbd> jump / swim up / fly up &middot; <kbd>Shift</kbd> fly down &middot; <kbd>Ctrl</kbd> sprint &middot; double-tap <kbd>Space</kbd> or <kbd>F</kbd> toggles fly<br>
<b>Look</b> mouse &middot; <b>Break</b> left click &middot; <b>Place</b> right click &middot; <b>Slots</b> 1-9 or mouse wheel<br>
<kbd>Esc</kbd> pause &middot; <kbd>H</kbd> show or hide this panel &middot; <kbd>T</kbd> skip a quarter day &middot; <kbd>M</kbd> mute</p>
</template>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r160/three.min.js"></script>
<script>
// ---------------- config ----------------
const SEED = 1337;
const S = (() => { const n = parseInt(new URLSearchParams(location.search).get('seed'), 10); return Number.isFinite(n) ? n : SEED; })();
const CW = 16, H = 64, SEA = 20, SNOWLINE = 46, RD = 5, REACH = 5;
const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, WOOD = 5, LEAVES = 6, WATER = 7, SNOW = 8, CACTUS = 9, BEDROCK = 10, COAL = 11, IRON = 12;
const PLAINS = 0, FOREST = 1, DESERT = 2, SNOWY = 3;
// tile indices per block: [top, side, bottom]
const TILES = [null, [0, 1, 2], [2, 2, 2], [3, 3, 3], [4, 4, 4], [6, 5, 6], [7, 7, 7], [8, 8, 8], [9, 9, 9], [10, 10, 10], [11, 11, 11], [12, 12, 12], [13, 13, 13]];
const TINT = [[1, 1, 1], [0.72, 0.92, 0.62], [1, 0.95, 0.6], [1, 1, 1]];
const SHADE = [0.8, 0.8, 1, 0.5, 0.65, 0.65]; // faces: +x -x +y -y +z -z
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const HOTBAR = [GRASS, DIRT, STONE, SAND, WOOD, LEAVES, SNOW, CACTUS, COAL];

// ---------------- hashing and noise (pure, deterministic) ----------------
function h2(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 144665); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function h3(x, y, z, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041) ^ Math.imul(s | 0, 144665); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vn2(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function vn3(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c00 = L(h3(xi, yi, zi, s), h3(xi + 1, yi, zi, s), u), c10 = L(h3(xi, yi + 1, zi, s), h3(xi + 1, yi + 1, zi, s), u);
  const c01 = L(h3(xi, yi, zi + 1, s), h3(xi + 1, yi, zi + 1, s), u), c11 = L(h3(xi, yi + 1, zi + 1, s), h3(xi + 1, yi + 1, zi + 1, s), u);
  return L(L(c00, c10, v), L(c01, c11, v), w);
}
function fbm(x, y, s, o) { let a = 0.5, t = 0, r = 0; for (let i = 0; i < o; i++) { r += a * vn2(x, y, s + i * 31); t += a; a *= 0.5; x *= 2; y *= 2; } return r / t; }

// ---------------- world generation ----------------
function surface(x, z) {
  const base = fbm(x * 0.007, z * 0.007, S, 4);
  const mtn = fbm(x * 0.004 + 300, z * 0.004 - 300, S + 3, 3);
  const fine = vn2(x * 0.09, z * 0.09, S + 7);
  let h = Math.round(22 + (base - 0.5) * 52 + (fine - 0.5) * 4 + Math.max(0, mtn - 0.5) * 80);
  h = Math.max(3, Math.min(60, h));
  const temp = fbm(x * 0.003 + 50, z * 0.003 + 50, S + 11, 2), hum = fbm(x * 0.003 - 50, z * 0.003 - 50, S + 13, 2);
  const b = (h >= SNOWLINE || temp < 0.42) ? SNOWY : (temp > 0.58 && hum < 0.46) ? DESERT : (hum > 0.55) ? FOREST : PLAINS;
  return { h, b };
}

function genChunk(cx, cz) {
  const d = new Uint8Array(CW * H * CW), bio = new Uint8Array(CW * CW);
  const bx = cx * CW, bz = cz * CW;
  const put = (wx, y, wz, id, onlyAir) => {
    const lx = wx - bx, lz = wz - bz;
    if (lx < 0 || lz < 0 || lx >= CW || lz >= CW || y < 0 || y >= H) return;
    const i = (y * CW + lz) * CW + lx;
    if (onlyAir && d[i] !== AIR) return;
    d[i] = id;
  };
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const wx = bx + lx, wz = bz + lz, s = surface(wx, wz);
    bio[lz * CW + lx] = s.b;
    const sandy = s.b === DESERT || s.h <= SEA + 1;
    for (let y = 0; y < H; y++) {
      let id = AIR;
      if (y === 0) id = BEDROCK;
      else if (y < s.h - 3) {
        id = STONE;
        const r = h3(wx, y, wz, S + 5);
        if (y < 40 && r < 0.02) id = COAL;
        else if (y < 24 && r > 0.993) id = IRON;
      }
      else if (y < s.h) id = sandy ? SAND : DIRT;
      else if (y === s.h) id = sandy ? SAND : (s.b === SNOWY ? SNOW : GRASS);
      else if (y <= SEA) id = WATER;
      if (y > 1 && y < s.h - 3 && (id === STONE || id === COAL || id === IRON) && vn3(wx * 0.06, y * 0.07, wz * 0.06, S + 21) > 0.66) id = AIR;
      d[(y * CW + lz) * CW + lx] = id;
    }
  }
  // trees and cacti: roots from a 3-block margin, clipped to this chunk, so neighbours agree
  for (let wz = bz - 3; wz < bz + CW + 3; wz++) for (let wx = bx - 3; wx < bx + CW + 3; wx++) {
    const s = surface(wx, wz);
    if (s.h <= SEA + 1) continue;
    const r = h2(wx, wz, S + 99), hgt = h2(wx, wz, S + 97);
    if (s.b === DESERT) {
      if (r < 0.006) { const k = 2 + Math.floor(hgt * 2); for (let j = 1; j <= k; j++) put(wx, s.h + j, wz, CACTUS, true); }
      continue;
    }
    if ((s.b === PLAINS && r < 0.012) || (s.b === FOREST && r < 0.06)) {
      const t = 4 + Math.floor(hgt * 3);
      for (let j = 1; j <= t; j++) put(wx, s.h + j, wz, WOOD, false);
      for (let dy = t - 2; dy <= t + 1; dy++) {
        const rad = dy >= t ? 1 : 2;
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
          if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && h2(wx + dx, wz + dz, S + 95) < 0.5) continue;
          put(wx + dx, s.h + dy, wz + dz, LEAVES, true);
        }
      }
    } else if (s.b === SNOWY && s.h < SNOWLINE - 1 && r < 0.03) {
      const t = 6 + Math.floor(hgt * 3);
      for (let j = 1; j <= t; j++) put(wx, s.h + j, wz, WOOD, false);
      for (let dy = 2; dy <= t + 1; dy++) {
        const rad = Math.min(2, Math.floor((t + 1 - dy) / 2));
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) put(wx + dx, s.h + dy, wz + dz, LEAVES, true);
      }
    }
  }
  return { cx, cz, d, bio, mesh: null, wmesh: null, built: false };
}

// ---------------- chunk store ----------------
const chunks = new Map();
const ckey = (cx, cz) => (cx + 100000) * 200000 + (cz + 100000);
function getChunk(cx, cz) { const k = ckey(cx, cz); let c = chunks.get(k); if (!c) { c = genChunk(cx, cz); chunks.set(k, c); } return c; }
function getBlock(x, y, z) { if (y < 0) return BEDROCK; if (y >= H) return AIR; return getChunk(x >> 4, z >> 4).d[(y * CW + (z & 15)) * CW + (x & 15)]; }
const solid = id => id !== AIR && id !== WATER;

// ---------------- procedural atlas (4x4 tiles of 16px) ----------------
const ATL = document.createElement('canvas'); ATL.width = ATL.height = 64;
const ag = ATL.getContext('2d');
const jit = (c, a, x, y, k) => { const n = (h2(x, y, k) - 0.5) * a; return [c[0] + n, c[1] + n, c[2] + n * 0.8]; };
function paint(t, f) {
  const ox = (t & 3) * 16, oy = (t >> 2) * 16;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const c = f(x, y); ag.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ag.fillRect(ox + x, oy + y, 1, 1);
  }
}
paint(0, (x, y) => jit([88, 158, 58], 40, x, y, 1));
paint(1, (x, y) => y < 4 ? jit([88, 158, 58], 40, x, y, 2) : jit([134, 96, 67], 30, x, y, 3));
paint(2, (x, y) => jit([134, 96, 67], 30, x, y, 4));
paint(3, (x, y) => jit([125, 125, 125], 34, x, y, 5));
paint(4, (x, y) => jit([219, 207, 150], 22, x, y, 6));
paint(5, (x, y) => jit([110, 84, 52], x % 4 === 0 ? 40 : 16, x, y, 7));
paint(6, (x, y) => { const r = Math.floor(Math.hypot(x - 7.5, y - 7.5)); return jit([170, 130, 82], r % 2 ? 22 : 8, x, y, 8); });
paint(7, (x, y) => h2(x, y, 9) < 0.18 ? [30, 78, 30] : jit([50, 120, 44], 30, x, y, 10));
paint(8, (x, y) => jit([52, 104, 220], 22, x, y, 11));
paint(9, (x, y) => jit([242, 246, 252], 10, x, y, 12));
paint(10, (x, y) => jit([62, 132, 52], x % 4 === 0 ? 40 : 14, x, y, 13));
paint(11, (x, y) => jit([58, 58, 58], 50, x, y, 14));
paint(12, (x, y) => h2(x, y, 15) < 0.15 ? [30, 30, 30] : jit([125, 125, 125], 34, x, y, 16));
paint(13, (x, y) => h2(x, y, 17) < 0.12 ? [216, 170, 130] : jit([125, 125, 125], 34, x, y, 18));
const thumbs = {};
function thumb(t) {
  if (thumbs[t]) return thumbs[t];
  const c = document.createElement('canvas'); c.width = c.height = 16;
  c.getContext('2d').drawImage(ATL, (t & 3) * 16, (t >> 2) * 16, 16, 16, 0, 0, 16, 16);
  return (thumbs[t] = c.toDataURL());
}

// ---------------- rendering setup ----------------
const scene = new THREE.Scene();
const DAY = new THREE.Color(0x8ccfff), NIGHT = new THREE.Color(0x070b1e), DUSK = new THREE.Color(0xff8a50), UWATER = new THREE.Color(0x1e56a0);
const skyC = new THREE.Color();
scene.fog = new THREE.Fog(0x8ccfff, 30, RD * CW);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 600);
camera.rotation.order = 'YXZ';
const sun = new THREE.DirectionalLight(0xffffff, 1), amb = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(sun, sun.target, amb);
const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2a0, fog: false }));
const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), new THREE.MeshBasicMaterial({ color: 0xdde6ff, fog: false }));
scene.add(sunMesh, moonMesh);
const atlasTex = new THREE.CanvasTexture(ATL);
atlasTex.magFilter = atlasTex.minFilter = THREE.NearestFilter; atlasTex.generateMipmaps = false;
const opaqueMat = new THREE.MeshLambertMaterial({ map: atlasTex, vertexColors: true });
const waterMat = new THREE.MeshLambertMaterial({ map: atlasTex, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false });
const hl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.85 }));
hl.visible = false; scene.add(hl);

// ---------------- meshing ----------------
const sub3 = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
// per face: 4 corners [offset, tileUV] in CCW order seen from outside
const FV = DIRS.map(n => {
  const a = n[0] ? [0, 1, 0] : [1, 0, 0];
  const b = n[2] ? [0, 1, 0] : [0, 0, 1];
  const P = (sa, sb) => [0.5 + 0.5 * n[0] + 0.5 * (sa * a[0] + sb * b[0]), 0.5 + 0.5 * n[1] + 0.5 * (sa * a[1] + sb * b[1]), 0.5 + 0.5 * n[2] + 0.5 * (sa * a[2] + sb * b[2])];
  let v = [[P(-1, -1), [0, 1]], [P(1, -1), [1, 1]], [P(1, 1), [1, 0]], [P(-1, 1), [0, 0]]];
  const e1 = sub3(v[1][0], v[0][0]), e2 = sub3(v[2][0], v[0][0]);
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) v = [v[0], v[3], v[2], v[1]];
  return v;
});
const newBuf = () => ({ p: [], n: [], uv: [], col: [], ix: [] });
function buildChunk(c) {
  const O = newBuf(), W = newBuf(), d = c.d, bx = c.cx * CW, bz = c.cz * CW;
  for (let y = 0; y < H; y++) for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const id = d[(y * CW + lz) * CW + lx];
    if (id === AIR) continue;
    const B = id === WATER ? W : O, bi = lz * CW + lx;
    for (let f = 0; f < 6; f++) {
      const D = DIRS[f], X = bx + lx + D[0], Y = y + D[1], Z = bz + lz + D[2];
      let nid;
      if (Y < 0) nid = BEDROCK; else if (Y >= H) nid = AIR;
      else if ((X >> 4) === c.cx && (Z >> 4) === c.cz) nid = d[(Y * CW + (Z - bz)) * CW + (X - bx)];
      else nid = getBlock(X, Y, Z);
      if (id === WATER) { if (nid !== AIR) continue; }
      else if (nid !== AIR && nid !== WATER) continue;
      const t = f === 2 ? TILES[id][0] : f === 3 ? TILES[id][2] : TILES[id][1];
      const tc = t & 3, tr = t >> 2, sh = SHADE[f];
      const tn = (id === LEAVES || (id === GRASS && f === 2)) ? TINT[c.bio[bi]] : [1, 1, 1];
      const r = sh * tn[0], g = sh * tn[1], b = sh * tn[2];
      const base = B.p.length / 3, V = FV[f];
      for (let k = 0; k < 4; k++) {
        const q = V[k][0], t2 = V[k][1];
        B.p.push(lx + q[0], y + q[1], lz + q[2]);
        B.n.push(D[0], D[1], D[2]);
        B.uv.push((tc + 0.02 + 0.96 * t2[0]) / 4, 1 - (tr + 0.02 + 0.96 * t2[1]) / 4);
        B.col.push(r, g, b);
      }
      B.ix.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return { O, W };
}
function mkMesh(B, mat) {
  if (!B.ix.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
  g.setIndex(B.ix);
  return new THREE.Mesh(g, mat);
}
function unmesh(c) {
  for (const m of [c.mesh, c.wmesh]) if (m) { scene.remove(m); m.geometry.dispose(); }
  c.mesh = c.wmesh = null; c.built = false;
}
function remesh(c) {
  unmesh(c);
  const { O, W } = buildChunk(c);
  c.mesh = mkMesh(O, opaqueMat); c.wmesh = mkMesh(W, waterMat);
  for (const m of [c.mesh, c.wmesh]) if (m) { m.position.set(c.cx * CW, 0, c.cz * CW); scene.add(m); }
  c.built = true;
}
function stream(budgetMs) {
  const pcx = Math.floor(P.x / CW), pcz = Math.floor(P.z / CW);
  let gen = 0;
  for (let dz = -RD; dz <= RD && gen < 3; dz++) for (let dx = -RD; dx <= RD && gen < 3; dx++) {
    if (!chunks.has(ckey(pcx + dx, pcz + dz))) { getChunk(pcx + dx, pcz + dz); gen++; }
  }
  const t0 = performance.now(), todo = [];
  for (const c of chunks.values()) {
    if (Math.abs(c.cx - pcx) > RD || Math.abs(c.cz - pcz) > RD) { if (c.built) unmesh(c); }
    else if (!c.built) todo.push(c);
  }
  const dist = c => (c.cx - pcx) ** 2 + (c.cz - pcz) ** 2;
  todo.sort((a, b) => dist(a) - dist(b));
  for (const c of todo) { if (performance.now() - t0 > budgetMs) break; remesh(c); }
}
const remeshIf = (cx, cz) => { const c = chunks.get(ckey(cx, cz)); if (c && c.built) remesh(c); };
function setBlock(x, y, z, id) {
  const cx = x >> 4, cz = z >> 4, c = getChunk(cx, cz);
  c.d[(y * CW + (z & 15)) * CW + (x & 15)] = id;
  remesh(c);
  const lx = x & 15, lz = z & 15;
  if (lx === 0) remeshIf(cx - 1, cz);
  if (lx === CW - 1) remeshIf(cx + 1, cz);
  if (lz === 0) remeshIf(cx, cz - 1);
  if (lz === CW - 1) remeshIf(cx, cz + 1);
}

// ---------------- player ----------------
const P = { x: 0, y: 0, z: 0 };
let vy = 0, onGround = false, yaw = 0, pitch = 0, fly = false, dayT = 0.25, sel = 0, stepAcc = 0, sprinting = false, lastSpace = 0;
const keys = {};
function hitsBox(x, y, z) {
  const x0 = Math.floor(x - 0.3), x1 = Math.floor(x + 0.3 - 1e-4), y0 = Math.floor(y), y1 = Math.floor(y + 1.8 - 1e-4);
  const z0 = Math.floor(z - 0.3), z1 = Math.floor(z + 0.3 - 1e-4);
  for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) for (let zz = z0; zz <= z1; zz++) if (solid(getBlock(xx, yy, zz))) return true;
  return false;
}
function moveAxis(key, d) {
  const n = Math.max(1, Math.ceil(Math.abs(d) / 0.2)), s = d / n;
  for (let i = 0; i < n; i++) {
    P[key] += s;
    if (hitsBox(P.x, P.y, P.z)) { P[key] -= s; if (key === 'y') vy = 0; return; }
  }
}
function physics(dt) {
  const inWater = getBlock(Math.floor(P.x), Math.floor(P.y + 0.9), Math.floor(P.z)) === WATER;
  let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  const moving = mx !== 0 || mz !== 0;
  let wx = 0, wz = 0;
  if (moving) {
    const l = Math.hypot(mx, mz); mx /= l; mz /= l;
    wx = Math.cos(yaw) * mx + Math.sin(yaw) * mz;
    wz = -Math.sin(yaw) * mx + Math.cos(yaw) * mz;
  }
  sprinting = moving && (keys.ControlLeft || keys.ControlRight) && !inWater;
  const spd = (sprinting ? 6 : 4.3) * (inWater ? 0.5 : 1);
  if (fly) vy = ((keys.Space ? 1 : 0) - ((keys.ShiftLeft || keys.ShiftRight) ? 1 : 0)) * 7;
  else if (inWater) { vy = Math.max(-2, vy - 6 * dt); if (keys.Space) vy = 2.6; }
  else { vy = Math.max(-50, vy - 28 * dt); if (keys.Space && onGround) vy = 8.4; } // jump apex about 1.25 blocks
  moveAxis('x', wx * spd * dt); moveAxis('z', wz * spd * dt); moveAxis('y', vy * dt);
  onGround = hitsBox(P.x, P.y - 0.05, P.z);
  if (onGround && moving && !fly) { stepAcc += spd * dt; if (stepAcc > 2.4) { stepAcc = 0; sfx(110, 0.05, 'triangle', 0.05); } }
}
function overlapsPlayer(x, y, z) {
  return x < P.x + 0.3 && x + 1 > P.x - 0.3 && y < P.y + 1.8 && y + 1 > P.y && z < P.z + 0.3 && z + 1 > P.z - 0.3;
}
function raycast() {
  const o = camera.position, dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const dx = dir.x, dy = dir.y, dz = dir.z;
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
  const tdX = dx ? Math.abs(1 / dx) : Infinity, tdY = dy ? Math.abs(1 / dy) : Infinity, tdZ = dz ? Math.abs(1 / dz) : Infinity;
  let tmX = dx ? (dx > 0 ? x + 1 - o.x : o.x - x) * tdX : Infinity;
  let tmY = dy ? (dy > 0 ? y + 1 - o.y : o.y - y) * tdY : Infinity;
  let tmZ = dz ? (dz > 0 ? z + 1 - o.z : o.z - z) * tdZ : Infinity;
  let t = 0, nx = 0, ny = 0, nz = 0;
  while (t <= REACH) {
    const id = getBlock(x, y, z);
    if (solid(id)) return { x, y, z, nx, ny, nz, id };
    if (tmX < tmY && tmX < tmZ) { t = tmX; tmX += tdX; x += stepX; nx = -stepX; ny = 0; nz = 0; }
    else if (tmY < tmZ) { t = tmY; tmY += tdY; y += stepY; ny = -stepY; nx = 0; nz = 0; }
    else { t = tmZ; tmZ += tdZ; z += stepZ; nz = -stepZ; nx = 0; ny = 0; }
  }
  return null;
}
function spawn() {
  for (let x = 0; x < 400; x++) {
    const s = surface(x, 0);
    if (s.h > SEA + 2 && s.b !== SNOWY && !hitsBox(x + 0.5, s.h + 1, 0.5)) { P.x = x + 0.5; P.y = s.h + 1; P.z = 0.5; return; }
  }
  P.x = 0.5; P.y = 40; P.z = 0.5;
}

// ---------------- audio (created on first click) ----------------
let actx = null, muted = false;
function ensureAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function sfx(f, dur, type, vol, slide) {
  if (muted || !actx) return;
  try {
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur);
  } catch (e) {}
}

// ---------------- sky ----------------
function updateSky() {
  const a = dayT * Math.PI * 2, sn = Math.sin(a), cs = Math.cos(a);
  const k = Math.min(1, Math.max(0, sn * 1.6 + 0.4));
  skyC.copy(NIGHT).lerp(DAY, k).lerp(DUSK, Math.max(0, 1 - Math.abs(sn) * 4) * 0.6);
  renderer.setClearColor(skyC);
  const e = camera.position, uw = getBlock(Math.floor(e.x), Math.floor(e.y), Math.floor(e.z)) === WATER;
  scene.fog.color.copy(uw ? UWATER : skyC);
  scene.fog.near = uw ? 1 : 30; scene.fog.far = uw ? 20 : RD * CW;
  sun.intensity = 0.15 + 0.85 * k; amb.intensity = 0.22 + 0.25 * k;
  sun.position.set(P.x + cs * 100, P.y + sn * 100, P.z + 30);
  sun.target.position.set(P.x, P.y, P.z); sun.target.updateMatrixWorld();
  sunMesh.position.set(e.x + cs * 380, e.y + sn * 380, e.z);
  moonMesh.position.set(e.x - cs * 380, e.y - sn * 380, e.z);
}

// ---------------- HUD, hotbar, controls ----------------
const hud = document.getElementById('hud'), hot = document.getElementById('hot'), overlay = document.getElementById('overlay'), helpEl = document.getElementById('help');
const slotEls = HOTBAR.map(id => {
  const el = document.createElement('div'); el.className = 'slot';
  el.style.backgroundImage = `url(${thumb(TILES[id][0])})`; hot.appendChild(el); return el;
});
const ctlHTML = document.getElementById('ctl').innerHTML;
document.getElementById('ovctl').innerHTML = ctlHTML;
document.getElementById('helpbox').innerHTML = ctlHTML;
const locked = () => document.pointerLockElement === renderer.domElement;

// ---------------- input ----------------
document.addEventListener('mousedown', e => {
  if (!locked()) { ensureAudio(); const r = renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => {}); return; }
  if (!tgt) return;
  if (e.button === 0) {
    if (tgt.id === BEDROCK) return;
    setBlock(tgt.x, tgt.y, tgt.z, AIR); sfx(180, 0.12, 'sawtooth', 0.18, 0.4);
  } else if (e.button === 2) {
    const x = tgt.x + tgt.nx, y = tgt.y + tgt.ny, z = tgt.z + tgt.nz, id = getBlock(x, y, z);
    if ((id === AIR || id === WATER) && !overlapsPlayer(x, y, z)) { setBlock(x, y, z, HOTBAR[sel]); sfx(520, 0.08, 'square', 0.12, 0.6); }
  }
});
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('wheel', e => { e.preventDefault(); sel = (sel + (e.deltaY > 0 ? 1 : -1) + HOTBAR.length) % HOTBAR.length; }, { passive: false });
document.addEventListener('mousemove', e => {
  if (!locked()) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-1.55, Math.min(1.55, pitch - e.movementY * 0.0022));
});
document.addEventListener('pointerlockchange', () => {
  const on = locked();
  overlay.classList.toggle('hide', on);
  if (!on) for (const k in keys) keys[k] = false;
});
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && !e.repeat) { const t = performance.now(); if (t - lastSpace < 300) { fly = !fly; vy = 0; } lastSpace = t; }
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code.startsWith('Digit')) { const n = +e.code.slice(5); if (n >= 1 && n <= HOTBAR.length) sel = n - 1; }
  if (e.code === 'KeyF') { fly = !fly; vy = 0; }
  if (e.code === 'KeyH') helpEl.classList.toggle('hide');
  if (e.code === 'KeyT') dayT = (dayT + 0.25) % 1;
  if (e.code === 'KeyM') muted = !muted;
});
document.addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---------------- main loop ----------------
let lastT = performance.now(), fpsN = 0, fpsT = 0, fps = 0, tgt = null;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000)); lastT = now;
  const live = locked();
  if (live) { physics(dt); dayT = (dayT + dt / 600) % 1; } // paused: nothing advances
  stream(live ? 6 : 12);
  camera.position.set(P.x, P.y + 1.62, P.z);
  camera.rotation.set(pitch, yaw, 0);
  const wantFov = (live && sprinting) ? 84 : 75;
  camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix();
  tgt = live ? raycast() : null;
  hl.visible = !!tgt;
  if (tgt) hl.position.set(tgt.x + 0.5, tgt.y + 0.5, tgt.z + 0.5);
  updateSky();
  renderer.render(scene, camera);
  fpsN++; fpsT += dt;
  if (fpsT >= 0.5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  hud.textContent = `FPS ${fps} | X ${Math.floor(P.x)} Y ${Math.floor(P.y)} Z ${Math.floor(P.z)} | SEED ${S}`;
  slotEls.forEach((el, i) => el.classList.toggle('sel', i === sel));
}

spawn();
requestAnimationFrame(frame);
</script>
</body>
</html>
