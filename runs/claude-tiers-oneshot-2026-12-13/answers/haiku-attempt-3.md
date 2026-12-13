```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Voxel Realm</title>
<!--
OPEN DIMENSION (implemented):
- Procedural 16x16 pixel atlas: grass with green fringe, wood rings, leaf holes, coal and iron speckles. Hotbar shows textured thumbnails.
- Four biomes (plains, forest, desert, snowy) with grass tints, a snow line at y=44, oak and spruce trees, cacti only in deserts.
- Trees and cacti are derived from world coordinates, so they stay seamless across chunk borders.
- Sprint via Shift or double-tap W; FOV widens while sprinting and eases back. Fly via F or double-tap Space.
- Swimming: slowed movement, slow sink, Space rises.
- Procedural break and place sounds (WebAudio, started on first click).
- Timestep clamped, so tabbing away never launches or drops the player. Physics pauses while the pointer is unlocked.
- Controls overlay reopened with H. HUD shows FPS, integer coordinates, seed and biome.
Not implemented: caves, rivers, day/night cycle, clouds, particles, held-click mining.
-->
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#8ccbff;font-family:system-ui,sans-serif;user-select:none}
canvas{display:block;width:100vw;height:100vh}
#hud{position:fixed;left:10px;top:8px;color:#fff;font:13px/1.4 monospace;text-shadow:1px 1px 2px #000;pointer-events:none;white-space:pre}
#cross{position:fixed;left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;pointer-events:none}
#cross:before,#cross:after{content:"";position:absolute;background:#fff;mix-blend-mode:difference}
#cross:before{left:7px;top:0;width:2px;height:16px}
#cross:after{top:7px;left:0;width:16px;height:2px}
#hotbar{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none}
.slot{width:50px;height:50px;box-sizing:border-box;border:2px solid rgba(255,255,255,.35);background-color:rgba(0,0,0,.4);background-size:cover;image-rendering:pixelated;position:relative}
.slot.sel{border-color:#fff;box-shadow:0 0 8px #fff;transform:translateY(-6px)}
.slot b{position:absolute;left:3px;top:1px;color:#fff;font:11px monospace;text-shadow:1px 1px 1px #000}
#menu{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,14,24,.72);color:#fff;cursor:pointer}
#menu.hide{display:none}
.card{max-width:min(520px,calc(100vw - 32px));padding:24px;background:rgba(20,28,40,.92);border-radius:10px;box-sizing:border-box}
.card h1{margin:0 0 6px;font-size:24px}
.card p{margin:4px 0 14px;opacity:.8}
.card table{width:100%;font-size:14px;border-collapse:collapse}
.card td{padding:3px 0}
.card td:first-child{width:40%;font-family:monospace;color:#9fd3ff}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="hud"></div>
<div id="hotbar"></div>
<div id="menu"><div class="card">
<h1>Voxel Realm</h1>
<p>Click anywhere to play. Esc pauses. H reopens this list.</p>
<table>
<tr><td>W A S D</td><td>move (camera-relative)</td></tr>
<tr><td>Space</td><td>jump, swim up, fly up (double-tap Space: toggle fly)</td></tr>
<tr><td>Shift</td><td>sprint (or double-tap W)</td></tr>
<tr><td>Ctrl</td><td>fly down</td></tr>
<tr><td>F</td><td>toggle fly</td></tr>
<tr><td>Left click</td><td>break block</td></tr>
<tr><td>Right click</td><td>place block</td></tr>
<tr><td>1-8 / wheel</td><td>select block type</td></tr>
<tr><td>H</td><td>show or hide this list</td></tr>
</table>
</div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js"></script>
<script>
'use strict';
const SEED = 1337;
const WORLD_SEED = (parseInt(new URLSearchParams(location.search).get('seed'), 10) || SEED) | 0;
const CS = 16, H = 72, SEA = 20, SNOW_LINE = 44, R = 5, UNLOAD = R + 3;
const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, WOOD = 5, LEAVES = 6, WATER = 7, SNOW = 8, BEDROCK = 9, PLANKS = 10, CACTUS = 11, COAL = 12, IRON = 13;
const NAMES = ['', 'Grass', 'Dirt', 'Stone', 'Sand', 'Wood', 'Leaves', 'Water', 'Snow', 'Bedrock', 'Planks', 'Cactus', 'Coal ore', 'Iron ore'];
const HOTBAR = [GRASS, DIRT, STONE, SAND, WOOD, PLANKS, LEAVES, SNOW];
const PLAINS = 0, DESERT = 1, FOREST = 2, SNOWY = 3;
const BIOME_NAMES = ['Plains', 'Desert', 'Forest', 'Snowy'];
const ATLAS_N = 16;
// tile indices per block id: [top, bottom, side]
const TILES = { 1: [0, 2, 1], 2: [2, 2, 2], 3: [3, 3, 3], 4: [4, 4, 4], 5: [6, 6, 5], 6: [7, 7, 7], 7: [8, 8, 8], 8: [9, 9, 9], 9: [10, 10, 10], 10: [11, 11, 11], 11: [13, 13, 12], 12: [14, 14, 14], 13: [15, 15, 15] };

/* ---------- deterministic noise ---------- */
function hash(x, y, z, s) {
  let h = Math.imul((x | 0) ^ Math.imul(s | 0, 0x27d4eb2d), 0x9e3779b1);
  h = Math.imul(h ^ (y | 0), 0x85ebca77);
  h = Math.imul(h ^ (z | 0), 0xc2b2ae3d);
  h ^= WORLD_SEED;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, 0, zi, s), b = hash(xi + 1, 0, zi, s), c = hash(xi, 0, zi + 1, s), d = hash(xi + 1, 0, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, oct, s) {
  let sum = 0, amp = 0.5, norm = 0, f = 1;
  for (let i = 0; i < oct; i++) { sum += vnoise(x * f, z * f, s + i * 17) * amp; norm += amp; amp *= 0.5; f *= 2; }
  return sum / norm;
}

/* ---------- world generation (pure functions of x,z) ---------- */
function biomeAt(x, z) {
  const t = fbm(x * 0.011 + 300, z * 0.011 - 120, 3, 5);
  const m = fbm(x * 0.011 - 410, z * 0.011 + 260, 3, 9);
  if (t < 0.40) return SNOWY;
  if (t > 0.60 && m < 0.5) return DESERT;
  if (m > 0.55) return FOREST;
  return PLAINS;
}
function heightAt(x, z) {
  const b = biomeAt(x, z);
  const cont = fbm(x * 0.006, z * 0.006, 4, 1) - 0.45;
  const ridge = vnoise(x * 0.035, z * 0.035, 2) - 0.5;
  const bump = vnoise(x * 0.13, z * 0.13, 3) - 0.5;
  const k = b === SNOWY ? 1.15 : b === FOREST ? 1 : b === PLAINS ? 0.6 : 0.45;
  const h = 20 + (cont * 70 + ridge * 6) * k + bump * 2.5;
  return Math.max(3, Math.min(H - 14, Math.floor(h)));
}
function treeAt(rx, rz) {
  if (hash(rx, 0, rz, 21) > 0.05) return null;
  const h = heightAt(rx, rz), b = biomeAt(rx, rz);
  if (h <= SEA + 2 || h > SNOW_LINE - 4) return null;
  const r = hash(rx, 0, rz, 21), hs = hash(rx, 0, rz, 23);
  const out = [];
  if (b === DESERT) {
    if (r > 0.012) return null;
    const ch = 2 + Math.floor(hs * 3);
    for (let i = 0; i < ch; i++) out.push({ x: rx, y: h + i, z: rz, t: CACTUS, leaf: false });
    return out;
  }
  if (b === PLAINS && r > 0.005) return null;
  if (b === FOREST && r > 0.05) return null;
  if (b === SNOWY && r > 0.02) return null;
  if (b === SNOWY) {
    const th = 6 + Math.floor(hs * 3);
    for (let i = 0; i < th; i++) out.push({ x: rx, y: h + i, z: rz, t: WOOD, leaf: false });
    for (let y = h + 2; y <= h + th; y++) {
      const rr = Math.min(2, Math.floor((h + th - y + 1) / 2));
      for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
        if (rr === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
        out.push({ x: rx + dx, y, z: rz + dz, t: LEAVES, leaf: true });
      }
    }
    return out;
  }
  const th = 4 + Math.floor(hs * 3);
  for (let i = 0; i < th; i++) out.push({ x: rx, y: h + i, z: rz, t: WOOD, leaf: false });
  const cy = h + th - 1;
  for (let dy = -2; dy <= 1; dy++) {
    const rr = dy === 1 ? 1 : 2;
    for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
      if (rr === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
      if (dx === 0 && dz === 0 && dy <= 0) continue;
      out.push({ x: rx + dx, y: cy + dy, z: rz + dz, t: LEAVES, leaf: true });
    }
  }
  return out;
}
function placeTrees(c) {
  const ox = c.cx * CS, oz = c.cz * CS;
  for (let rx = ox - 3; rx < ox + CS + 3; rx++) for (let rz = oz - 3; rz < oz + CS + 3; rz++) {
    const list = treeAt(rx, rz);
    if (!list) continue;
    for (const p of list) {
      const lx = p.x - ox, lz = p.z - oz;
      if (lx < 0 || lx >= CS || lz < 0 || lz >= CS || p.y < 0 || p.y >= H) continue;
      const i = (p.y * CS + lz) * CS + lx;
      if (p.leaf) { if (c.data[i] === AIR) c.data[i] = LEAVES; }
      else c.data[i] = p.t;
    }
  }
}
function genChunk(cx, cz) {
  const data = new Uint8Array(CS * H * CS), biome = new Uint8Array(CS * CS);
  const ox = cx * CS, oz = cz * CS;
  for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
    const wx = ox + lx, wz = oz + lz;
    const b = biomeAt(wx, wz), h = heightAt(wx, wz);
    biome[lz * CS + lx] = b;
    for (let y = 0; y < H; y++) {
      let t;
      if (y === 0) t = BEDROCK;
      else if (y < h - 4) {
        t = STONE;
        if (y < 30 && hash(wx, y, wz, 11) < 0.012) t = COAL;
        else if (y < 16 && hash(wx, y, wz, 12) < 0.006) t = IRON;
      }
      else if (y < h - 1) t = (b === DESERT || h <= SEA + 2) ? SAND : DIRT;
      else if (y === h - 1) {
        if (h <= SEA + 2 || b === DESERT) t = SAND;
        else if (b === SNOWY || h - 1 >= SNOW_LINE) t = SNOW;
        else t = GRASS;
      }
      else t = y < SEA ? WATER : AIR;
      data[(y * CS + lz) * CS + lx] = t;
    }
  }
  const c = { cx, cz, data, biome, mesh: null, water: null, dirty: true };
  placeTrees(c);
  return c;
}

/* ---------- chunk store ---------- */
const chunks = new Map();
const ck = (cx, cz) => ((cx & 0xffff) << 16) | (cz & 0xffff);
function getBlock(x, y, z) {
  if (y < 0) return BEDROCK;
  if (y >= H) return AIR;
  const cx = Math.floor(x / CS), cz = Math.floor(z / CS);
  const c = chunks.get(ck(cx, cz));
  if (!c) return STONE;
  return c.data[(y * CS + (z - cz * CS)) * CS + (x - cx * CS)];
}
function mark(cx, cz) { const c = chunks.get(ck(cx, cz)); if (c) c.dirty = true; }
function setBlock(x, y, z, b) {
  const cx = Math.floor(x / CS), cz = Math.floor(z / CS), c = chunks.get(ck(cx, cz));
  if (!c) return;
  const lx = x - cx * CS, lz = z - cz * CS;
  c.data[(y * CS + lz) * CS + lx] = b;
  c.dirty = true;
  if (lx === 0) mark(cx - 1, cz);
  if (lx === CS - 1) mark(cx + 1, cz);
  if (lz === 0) mark(cx, cz - 1);
  if (lz === CS - 1) mark(cx, cz + 1);
}

/* ---------- procedural atlas ---------- */
const BASE = [[0,0,0],[92,156,58],[134,96,60],[126,126,126],[222,210,150],[112,82,48],[150,116,72],[50,120,40],[60,110,230],[242,246,250],[58,58,58],[172,130,80],[52,132,60],[64,142,72],[126,126,126],[126,126,126]];
const AMP = [0,40,36,38,18,20,0,36,14,8,50,14,20,14,20,20];
function tilePixel(t, x, y) {
  const n = hash(x, y, t, 7) - 0.5;
  let c = BASE[t], a = AMP[t] * n, m = 1;
  if (t === 1) c = (y < 4 || (y === 4 && n > 0)) ? BASE[1] : BASE[2];
  if (t === 5 && x % 4 === 0) m = 0.8;
  if (t === 6) c = Math.floor(Math.hypot(x - 7.5, y - 7.5)) % 2 ? [120, 88, 50] : [150, 116, 72];
  if (t === 7 && n > 0.3) { c = [30, 80, 28]; a = 0; }
  if (t === 11 && y % 4 === 0) m = 0.8;
  if (t === 12 && x % 4 === 0) m = 0.75;
  if (t === 13 && hash(x, y, t, 9) < 0.25) m = 0.82;
  if (t === 14 && hash(x, y, t, 9) < 0.14) { c = [30, 30, 30]; a = 0; }
  if (t === 15 && hash(x, y, t, 9) < 0.10) { c = [216, 170, 130]; a = 0; }
  return [0, 1, 2].map(i => Math.max(0, Math.min(255, Math.round((c[i] + a) * m))));
}
const atlasCv = document.createElement('canvas');
atlasCv.width = ATLAS_N * 16; atlasCv.height = 16;
{
  const actx = atlasCv.getContext('2d');
  const img = actx.createImageData(ATLAS_N * 16, 16);
  for (let t = 0; t < ATLAS_N; t++) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const p = tilePixel(t, x, y), o = (y * ATLAS_N * 16 + t * 16 + x) * 4;
    img.data[o] = p[0]; img.data[o + 1] = p[1]; img.data[o + 2] = p[2]; img.data[o + 3] = 255;
  }
  actx.putImageData(img, 0, 0);
}
function thumb(block) {
  const t = TILES[block][0];
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16;
  cv.getContext('2d').drawImage(atlasCv, t * 16, 0, 16, 16, 0, 0, 16, 16);
  return cv.toDataURL();
}

/* ---------- three.js setup ---------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
const SKY = 0x8ccbff;
const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 56, 104);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 400);
const atlas = new THREE.CanvasTexture(atlasCv);
atlas.magFilter = THREE.NearestFilter; atlas.minFilter = THREE.NearestFilter; atlas.generateMipmaps = false;
const opaqueMat = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, side: THREE.DoubleSide });
const waterMat = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.68, depthWrite: false });
const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000 }));
outline.visible = false; scene.add(outline);
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});

/* ---------- meshing ---------- */
const FACES = [
  { n: [1, 0, 0], s: 0.8, c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], s: 0.8, c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { n: [0, 1, 0], s: 1.0, c: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { n: [0, -1, 0], s: 0.5, c: [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]] },
  { n: [0, 0, 1], s: 0.7, c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
  { n: [0, 0, -1], s: 0.7, c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] },
];
const UVS = [[0, 0], [1, 0], [1, 1], [0, 1]];
function buildMesh(c) {
  const O = { p: [], u: [], k: [], i: [] }, W = { p: [], u: [], k: [], i: [] };
  const ox = c.cx * CS, oz = c.cz * CS;
  for (let y = 0; y < H; y++) for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
    const b = c.data[(y * CS + lz) * CS + lx];
    if (b === AIR) continue;
    const wx = ox + lx, wz = oz + lz, water = b === WATER, out = water ? W : O;
    const biome = c.biome[lz * CS + lx];
    for (const f of FACES) {
      const nb = getBlock(wx + f.n[0], y + f.n[1], wz + f.n[2]);
      if (water ? nb !== AIR : (nb !== AIR && nb !== WATER)) continue;
      const tiles = TILES[b];
      const tile = f.n[1] === 1 ? tiles[0] : f.n[1] === -1 ? tiles[1] : tiles[2];
      let tr = 1, tg = 1, tb = 1;
      if (b === GRASS && f.n[1] === 1) { if (biome === FOREST) { tr = 0.78; tg = 0.95; tb = 0.7; } else { tr = 1.08; tg = 1.05; tb = 0.86; } }
      else if (b === LEAVES && biome === FOREST) { tr = 0.8; tg = 0.95; tb = 0.75; }
      const sh = f.s, base = out.p.length / 3;
      for (let k = 0; k < 4; k++) {
        const cc = f.c[k];
        const py = water && cc[1] === 1 ? y + 0.85 : y + cc[1];
        out.p.push(lx + cc[0], py, lz + cc[2]);
        out.u.push((tile + UVS[k][0]) / ATLAS_N, UVS[k][1]);
        out.k.push(sh * tr, sh * tg, sh * tb);
      }
      out.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return [O, W];
}
function makeMesh(d, mat) {
  if (!d.p.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(d.k, 3));
  g.setIndex(d.i);
  return new THREE.Mesh(g, mat);
}
function unloadMesh(c) {
  if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; }
  if (c.water) { scene.remove(c.water); c.water.geometry.dispose(); c.water = null; }
}
function rebuild(c) {
  unloadMesh(c);
  const [O, W] = buildMesh(c);
  c.mesh = makeMesh(O, opaqueMat);
  c.water = makeMesh(W, waterMat);
  if (c.mesh) { c.mesh.position.set(c.cx * CS, 0, c.cz * CS); scene.add(c.mesh); }
  if (c.water) { c.water.position.set(c.cx * CS, 0, c.cz * CS); scene.add(c.water); }
  c.dirty = false;
}
function meshBudget(n) {
  let done = 0;
  for (const c of chunks.values()) {
    if (c.dirty) { rebuild(c); if (++done >= n) break; }
  }
}

/* ---------- streaming ---------- */
const offs = [];
for (let dx = -R - 1; dx <= R + 1; dx++) for (let dz = -R - 1; dz <= R + 1; dz++)
  if (dx * dx + dz * dz <= (R + 0.5) * (R + 0.5)) offs.push([dx, dz]);
offs.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]));
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
let pcx = 0, pcz = 0;
function streamChunks() {
  pcx = Math.floor(P.x / CS); pcz = Math.floor(P.z / CS);
  let gen = 0;
  for (const [dx, dz] of offs) {
    const cx = pcx + dx, cz = pcz + dz, k = ck(cx, cz);
    if (chunks.has(k)) continue;
    const near = Math.abs(dx) <= 1 && Math.abs(dz) <= 1;
    if (!near && gen >= 2) continue;
    chunks.set(k, genChunk(cx, cz));
    gen++;
    for (const [ox, oz] of NB) mark(cx + ox, cz + oz);
  }
  for (const [k, c] of chunks) {
    if (Math.abs(c.cx - pcx) > UNLOAD || Math.abs(c.cz - pcz) > UNLOAD) {
      unloadMesh(c);
      chunks.delete(k);
      for (const [ox, oz] of NB) mark(c.cx + ox, c.cz + oz);
    }
  }
}

/* ---------- player ---------- */
const P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, onGround: false, fly: false, sprinting: false, sprintLatch: false, lastW: -9999, lastSpace: -9999 };
const HW = 0.3, PH = 1.8, EYE = 1.62, GRAV = 32, JUMP = Math.sqrt(2 * GRAV * 1.25);
const K = {};
let locked = false;
let sel = 0;
const slots = [];
function setSel(i) {
  sel = (i + HOTBAR.length) % HOTBAR.length;
  slots.forEach((s, j) => s.classList.toggle('sel', j === sel));
}
{
  const hot = document.getElementById('hotbar');
  HOTBAR.forEach((b, i) => {
    const d = document.createElement('div');
    d.className = 'slot';
    d.style.backgroundImage = 'url(' + thumb(b) + ')';
    d.innerHTML = '<b>' + (i + 1) + '</b>';
    hot.appendChild(d);
    slots.push(d);
  });
  setSel(0);
}

function solid(b) { return b !== AIR && b !== WATER; }
function collides(x, y, z) {
  const x0 = Math.floor(x - HW + 1e-4), x1 = Math.floor(x + HW - 1e-4);
  const y0 = Math.floor(y + 1e-4), y1 = Math.floor(y + PH - 1e-4);
  const z0 = Math.floor(z - HW + 1e-4), z1 = Math.floor(z + HW - 1e-4);
  for (let bx = x0; bx <= x1; bx++) for (let by = y0; by <= y1; by++) for (let bz = z0; bz <= z1; bz++)
    if (solid(getBlock(bx, by, bz))) return true;
  return false;
}
function moveAxis(ax, d) {
  const n = Math.max(1, Math.ceil(Math.abs(d) / 0.05)), s = d / n;
  for (let i = 0; i < n; i++) {
    let x = P.x, y = P.y, z = P.z;
    if (ax === 0) x += s; else if (ax === 1) y += s; else z += s;
    if (collides(x, y, z)) return false;
    P.x = x; P.y = y; P.z = z;
  }
  return true;
}
function findSpawn() {
  for (let r = 0; r < 300; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const h = heightAt(dx, dz);
    if (h < SEA + 3 || h > SNOW_LINE - 6) continue;
    let clear = true;
    for (let i = -2; i <= 2 && clear; i++) for (let j = -2; j <= 2; j++) if (treeAt(dx + i, dz + j)) { clear = false; break; }
    if (clear) return { x: dx + 0.5, y: h, z: dz + 0.5 };
  }
  return { x: 0.5, y: 40, z: 0.5 };
}
function updatePlayer(dt) {
  const fwd = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), side = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0);
  const inWater = getBlock(Math.floor(P.x), Math.floor(P.y + 1.0), Math.floor(P.z)) === WATER;
  const shift = K.ShiftLeft || K.ShiftRight;
  P.sprinting = fwd > 0 && (shift || P.sprintLatch) && !inWater;
  const len = Math.hypot(fwd, side) || 1;
  const f = fwd / len, s = side / len;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  let speed = P.sprinting ? 6.2 : 4.3;
  if (P.fly) speed = P.sprinting ? 16 : 10;
  else if (inWater) speed *= 0.5;
  P.vx = (fx * f + rx * s) * speed;
  P.vz = (fz * f + rz * s) * speed;
  if (P.fly) {
    P.vy = ((K.Space ? 1 : 0) - ((K.ControlLeft || K.ControlRight) ? 1 : 0)) * 9;
  } else if (inWater) {
    P.vy = K.Space ? 3 : Math.max(P.vy - 10 * dt, -1.6);
  } else {
    P.vy = Math.max(P.vy - GRAV * dt, -50);
    if (K.Space && P.onGround) P.vy = JUMP;
  }
  if (!moveAxis(0, P.vx * dt)) P.vx = 0;
  if (!moveAxis(2, P.vz * dt)) P.vz = 0;
  if (!moveAxis(1, P.vy * dt)) {
    if (P.vy < 0) P.y = Math.round(P.y);
    P.vy = 0;
  }
  P.onGround = collides(P.x, P.y - 0.03, P.z);
  if (P.y < -5) { const sp = findSpawn(); P.x = sp.x; P.y = sp.y; P.z = sp.z; P.vy = 0; }
}

/* ---------- raycast (Amanatides-Woo DDA) ---------- */
function raycast(ox, oy, oz, dx, dy, dz, maxT) {
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy), ddz = Math.abs(1 / dz);
  let tx = dx > 0 ? (x + 1 - ox) * ddx : dx < 0 ? (ox - x) * ddx : Infinity;
  let ty = dy > 0 ? (y + 1 - oy) * ddy : dy < 0 ? (oy - y) * ddy : Infinity;
  let tz = dz > 0 ? (z + 1 - oz) * ddz : dz < 0 ? (oz - z) * ddz : Infinity;
  let nx = 0, ny = 0, nz = 0, t = 0;
  while (t <= maxT) {
    const b = getBlock(x, y, z);
    if (b !== AIR && b !== WATER) return { x, y, z, nx, ny, nz, b };
    if (tx < ty && tx < tz) { t = tx; tx += ddx; x += sx; nx = -sx; ny = 0; nz = 0; }
    else if (ty < tz) { t = ty; ty += ddy; y += sy; nx = 0; ny = -sy; nz = 0; }
    else { t = tz; tz += ddz; z += sz; nx = 0; ny = 0; nz = -sz; }
  }
  return null;
}
let target = null;
function updateTarget() {
  const cp = Math.cos(P.pitch);
  target = raycast(P.x, P.y + EYE, P.z, -Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp, 5);
  if (target) { outline.visible = true; outline.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5); }
  else outline.visible = false;
}

/* ---------- audio ---------- */
let actx = null, noiseBuf = null;
function ensureAudio() {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = actx.createBuffer(1, Math.floor(actx.sampleRate * 0.12), actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    actx.resume();
  } catch (e) { actx = null; }
}
function tone(f0, f1, dur, type, vol) {
  const t = actx.currentTime;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(actx.destination);
  o.start(t); o.stop(t + dur);
}
function sfx(kind) {
  if (!actx) return;
  try {
    if (kind === 'break') {
      const s = actx.createBufferSource(); s.buffer = noiseBuf;
      const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900;
      const g = actx.createGain(); g.gain.value = 0.6;
      s.connect(f).connect(g).connect(actx.destination); s.start();
    } else tone(440, 220, 0.08, 'square', 0.12);
  } catch (e) { /* audio is optional */ }
}

/* ---------- actions ---------- */
function breakBlock() {
  if (!target || target.b === BEDROCK) return;
  setBlock(target.x, target.y, target.z, AIR);
  sfx('break');
}
function placeBlock() {
  if (!target) return;
  const x = target.x + target.nx, y = target.y + target.ny, z = target.z + target.nz;
  const b = getBlock(x, y, z);
  if (b !== AIR && b !== WATER) return;
  if (x + 1 > P.x - HW && x < P.x + HW && y + 1 > P.y && y < P.y + PH && z + 1 > P.z - HW && z < P.z + HW) return;
  setBlock(x, y, z, HOTBAR[sel]);
  sfx('place');
}

/* ---------- input and pointer lock ---------- */
const menu = document.getElementById('menu');
function lockPointer() {
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* retry on next click */ }
}
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  menu.classList.toggle('hide', locked);
  if (!locked) for (const k in K) K[k] = false;
});
menu.addEventListener('mousedown', () => { ensureAudio(); lockPointer(); });
document.addEventListener('mousemove', e => {
  if (!locked) return;
  P.yaw -= e.movementX * 0.0022;
  P.pitch -= e.movementY * 0.0022;
  const lim = Math.PI / 2 - 0.01;
  P.pitch = Math.max(-lim, Math.min(lim, P.pitch));
});
window.addEventListener('mousedown', e => {
  ensureAudio();
  if (!locked) return;
  if (e.button === 0) breakBlock();
  else if (e.button === 2) placeBlock();
});
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  K[e.code] = true;
  const now = performance.now();
  if (!e.repeat) {
    if (e.code === 'KeyW') { if (now - P.lastW < 300) P.sprintLatch = true; P.lastW = now; }
    if (e.code === 'Space') { if (now - P.lastSpace < 300) { P.fly = !P.fly; P.vy = 0; } P.lastSpace = now; }
    if (e.code === 'KeyF') { P.fly = !P.fly; P.vy = 0; }
    if (e.code === 'KeyH') { if (locked) document.exitPointerLock(); else lockPointer(); }
  }
  const d = /^Digit([1-8])$/.exec(e.code);
  if (d) setSel(+d[1] - 1);
});
window.addEventListener('keyup', e => {
  K[e.code] = false;
  if (e.code === 'KeyW') P.sprintLatch = false;
});
window.addEventListener('blur', () => { for (const k in K) K[k] = false; });
window.addEventListener('wheel', e => { e.preventDefault(); setSel(sel + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });

/* ---------- camera and HUD ---------- */
let camFov = 72;
function updateCamera(dt) {
  const target2 = P.sprinting ? 84 : 72;
  camFov += (target2 - camFov) * Math.min(1, dt * 5);
  camera.fov = camFov;
  camera.updateProjectionMatrix();
  camera.position.set(P.x, P.y + EYE, P.z);
  camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
}
const hud = document.getElementById('hud');
let frames = 0, fpsT = 0;
function updateHud(dt) {
  frames++; fpsT += dt;
  if (fpsT >= 0.5) {
    const fps = Math.round(frames / fpsT);
    frames = 0; fpsT = 0;
    hud.textContent = 'FPS ' + fps +
      '\nXYZ ' + Math.floor(P.x) + ' ' + Math.floor(P.y) + ' ' + Math.floor(P.z) +
      '\nSeed ' + WORLD_SEED + '   Biome ' + BIOME_NAMES[biomeAt(P.x, P.z)] +
      '\nHolding ' + NAMES[HOTBAR[sel]] + (P.fly ? ' [fly]' : '');
  }
}
const crossEl = document.createElement('div');
crossEl.id = 'cross';
document.body.appendChild(crossEl);

/* ---------- start ---------- */
{
  const sp = findSpawn();
  P.x = sp.x; P.y = sp.y; P.z = sp.z;
  streamChunks();
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  streamChunks();
  if (locked) updatePlayer(dt);
  meshBudget(2);
  updateTarget();
  updateCamera(dt);
  renderer.render(scene, camera);
  updateHud(dt);
}
requestAnimationFrame(frame);
</script>
</body>
</html>
```
