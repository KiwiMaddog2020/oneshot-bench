```html
<!DOCTYPE html>
<!--
VOXEL REALM - single-file voxel sandbox. Seed 1337 (override with ?seed=N).

Implemented: chunked procedural terrain (fBm heightmap with large hills, fine bumps and steeper
mountains), 4 biomes (plains, desert, forest, snowy) with biome-tinted grass and leaves, one sea level
with sand beaches, grass/dirt/stone layering, bedrock floor, 3D-noise caves, coal and iron ore, oak,
spruce and cactus generation that is seamless across chunk borders, chunk streaming around the player,
face-culled meshing with directional shading, procedural pixel-art texture atlas, distance fog,
day/night cycle with sun and moon (N skips to dawn), break particles, WebAudio break/place/footstep
sounds with mute (M), pointer-lock look, AABB collision, single-block jumps, fly (double-tap Space or F),
swimming, sprint with FOV kick, sneak with edge guard, hotbar with textured thumbnails, controls panel (H),
pause menu (Esc).

Not implemented yet: ambient soundscape, clouds, stars, animated water, ambient occlusion,
break-crack stages, held-item viewmodel, flowers and grass tufts, ghost placement preview.
-->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Voxel Realm</title>
<style>
:root{--panel:rgba(14,18,26,.82);--ink:#f4f6fa;--accent:#ffd34d}
html,body{margin:0;height:100%;overflow:hidden;background:#87ceeb;color:var(--ink);font-family:system-ui,-apple-system,sans-serif;user-select:none;-webkit-user-select:none}
#c{position:fixed;inset:0;width:100vw;height:100vh;display:block}
#hud{position:fixed;left:12px;top:10px;font:13px/1.45 ui-monospace,Menlo,monospace;text-shadow:1px 1px 2px #000;pointer-events:none;white-space:pre}
#ch{position:fixed;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;pointer-events:none;mix-blend-mode:difference}
#ch::before,#ch::after{content:"";position:absolute;background:#fff}
#ch::before{left:8px;top:0;width:2px;height:18px}
#ch::after{top:8px;left:0;height:2px;width:18px}
#hotbar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:5px;pointer-events:none}
.slot{position:relative;width:50px;height:50px;box-sizing:border-box;background:rgba(0,0,0,.4);border:2px solid rgba(255,255,255,.35);border-radius:4px;display:flex;align-items:center;justify-content:center}
.slot.sel{border-color:#fff;box-shadow:0 0 0 2px var(--accent);transform:translateY(-4px)}
.slot canvas{width:32px;height:32px;image-rendering:pixelated}
.slot i{position:absolute;left:4px;top:2px;font:600 10px ui-monospace,monospace;font-style:normal;text-shadow:1px 1px 0 #000}
#menu{position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:5}
#menu .card{background:var(--panel);border-radius:12px;padding:22px 26px;max-width:min(480px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;cursor:default}
#menu h1{margin:0 0 4px;font-size:26px}
#menu p.sub{margin:0 0 14px;opacity:.85;font-size:14px}
#help{position:fixed;right:12px;top:10px;width:min(340px,calc(100vw - 24px));box-sizing:border-box;padding:12px 14px;background:var(--panel);border-radius:10px;display:none;z-index:4}
#help.show{display:block}
.keys{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;font-size:13px;text-align:left}
.keys b{font-family:ui-monospace,Menlo,monospace;color:var(--accent);white-space:nowrap}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="hud"></div>
<div id="ch"></div>
<div id="hotbar"></div>
<div id="help"><div class="keys" id="hkeys"></div></div>
<div id="menu"><div class="card">
  <h1 id="mtitle">Voxel Realm</h1>
  <p class="sub" id="msub">Click anywhere to play.</p>
  <div class="keys" id="mkeys"></div>
</div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
"use strict";

// ================= CONFIG =================
const SEED = 1337;
const CHUNK = 16, HT = 96, SEA = 30, SNOW_LINE = 62, RD = 5, REACH = 5.5;
const HW = 0.3, PH = 1.8, EYE = 1.62;
const WORLD_SEED = (() => {
  const v = parseInt(new URLSearchParams(location.search).get('seed'), 10);
  return Number.isFinite(v) ? v : SEED;
})();
const S = WORLD_SEED | 0;

// ================= IDS =================
const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, LOG = 5, LEAVES = 6, PLANKS = 7,
      SNOW = 8, CACTUS = 9, BEDROCK = 10, COAL = 11, IRON = 12, COBBLE = 13, WATER = 14;
const PLAINS = 0, DESERT = 1, FOREST = 2, SNOWY = 3;
const BIOME_NAMES = ['Plains', 'Desert', 'Forest', 'Snowy'];
const GRASS_TINT = [[0.56, 0.82, 0.36], [0.9, 0.9, 0.5], [0.40, 0.72, 0.30], [0.9, 0.95, 1.0]];
const LEAF_TINT  = [[0.45, 0.80, 0.30], [0.5, 0.7, 0.3], [0.32, 0.66, 0.26], [0.30, 0.50, 0.38]];
const T = { GRASS_TOP: 0, GRASS_SIDE: 1, DIRT: 2, STONE: 3, SAND: 4, LOG_TOP: 5, LOG_SIDE: 6,
            LEAVES: 7, PLANKS: 8, SNOW: 9, CACTUS_SIDE: 10, CACTUS_TOP: 11, BEDROCK: 12,
            COAL: 13, IRON: 14, COBBLE: 15 };
// per block: tile index for faces [+X, -X, +Y(top), -Y(bottom), +Z, -Z]
const TILES = [];
TILES[AIR] = Array(6).fill(0);
TILES[GRASS] = [T.GRASS_SIDE, T.GRASS_SIDE, T.GRASS_TOP, T.DIRT, T.GRASS_SIDE, T.GRASS_SIDE];
TILES[DIRT] = Array(6).fill(T.DIRT);
TILES[STONE] = Array(6).fill(T.STONE);
TILES[SAND] = Array(6).fill(T.SAND);
TILES[LOG] = [T.LOG_SIDE, T.LOG_SIDE, T.LOG_TOP, T.LOG_TOP, T.LOG_SIDE, T.LOG_SIDE];
TILES[LEAVES] = Array(6).fill(T.LEAVES);
TILES[PLANKS] = Array(6).fill(T.PLANKS);
TILES[SNOW] = [T.SNOW, T.SNOW, T.SNOW, T.DIRT, T.SNOW, T.SNOW];
TILES[CACTUS] = [T.CACTUS_SIDE, T.CACTUS_SIDE, T.CACTUS_TOP, T.CACTUS_TOP, T.CACTUS_SIDE, T.CACTUS_SIDE];
TILES[BEDROCK] = Array(6).fill(T.BEDROCK);
TILES[COAL] = Array(6).fill(T.COAL);
TILES[IRON] = Array(6).fill(T.IRON);
TILES[COBBLE] = Array(6).fill(T.COBBLE);
TILES[WATER] = Array(6).fill(T.SNOW);

const HOTBAR = [GRASS, DIRT, STONE, COBBLE, PLANKS, LOG, SAND, LEAVES, SNOW];
const HOTBAR_NAMES = ['Grass', 'Dirt', 'Stone', 'Cobble', 'Planks', 'Log', 'Sand', 'Leaves', 'Snow'];
const PCOL = [[0,0,0],[0.36,0.6,0.25],[0.52,0.38,0.26],[0.49,0.49,0.49],[0.86,0.8,0.55],[0.43,0.33,0.2],
  [0.3,0.5,0.25],[0.67,0.51,0.31],[0.95,0.97,0.98],[0.24,0.5,0.2],[0.25,0.25,0.25],[0.2,0.2,0.2],
  [0.6,0.5,0.45],[0.45,0.45,0.45],[0.3,0.5,0.9]];

const FACE_DIR = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const FACE_SHADE = [0.8, 0.8, 1.0, 0.5, 0.62, 0.62];
const FACE_CORNERS = [
  [1,0,1, 1,0,0, 1,1,0, 1,1,1],
  [0,0,0, 0,0,1, 0,1,1, 0,1,0],
  [0,1,1, 1,1,1, 1,1,0, 0,1,0],
  [0,0,0, 1,0,0, 1,0,1, 0,0,1],
  [0,0,1, 1,0,1, 1,1,1, 0,1,1],
  [1,0,0, 0,0,0, 0,1,0, 1,1,0]
];
const CU = [0, 1, 1, 0], CV = [0, 0, 1, 1];

const isSolid = b => b !== AIR && b !== WATER;   // -1 (unloaded) counts as solid

// ================= NOISE =================
function hash2(x, y, s) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = t => t * t * (3 - 2 * t);
const lerp = (p, q, t) => p + (q - p) * t;
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = smooth(x - xi), v = smooth(y - yi);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, s, oct) {
  let sum = 0, amp = 1, norm = 0, f = 1;
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(x * f, y * f, s + i * 13);
    norm += amp; amp *= 0.5; f *= 2.03;
  }
  return sum / norm;
}
function vnoise3(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
  const H = (a, b, c) => hash2((a + Math.imul(c, 0x2c1b3c6d)) | 0, b, s);
  const c00 = lerp(H(xi, yi, zi), H(xi + 1, yi, zi), u);
  const c10 = lerp(H(xi, yi + 1, zi), H(xi + 1, yi + 1, zi), u);
  const c01 = lerp(H(xi, yi, zi + 1), H(xi + 1, yi, zi + 1), u);
  const c11 = lerp(H(xi, yi + 1, zi + 1), H(xi + 1, yi + 1, zi + 1), u);
  return lerp(lerp(c00, c10, v), lerp(c01, c11, v), w);
}

// ================= WORLD GENERATION (pure functions of world coords) =================
function heightAt(x, z) {
  const c = fbm(x * 0.0035, z * 0.0035, S + 1, 4);
  const d = fbm(x * 0.045, z * 0.045, S + 2, 3);
  const m = fbm(x * 0.009, z * 0.009, S + 5, 3);
  const mt = Math.max(0, m - 0.52) * 2.2;
  const h = Math.floor(36 + (c - 0.5) * 70 + (d - 0.5) * 7 + mt * mt * 90);
  return Math.max(3, Math.min(HT - 6, h));
}
function colInfo(x, z) {
  const h = heightAt(x, z);
  const t = fbm(x * 0.008, z * 0.008, S + 10, 3);
  const w = fbm(x * 0.008, z * 0.008, S + 11, 3);
  let b = PLAINS;
  if (t < 0.42 || h >= SNOW_LINE + 6) b = SNOWY;
  else if (t > 0.55 && w < 0.5) b = DESERT;
  else if (w > 0.56) b = FOREST;
  return { h, b };
}
function topBlock(b, h) {
  if (h <= SEA + 1) return SAND;
  if (b === DESERT) return SAND;
  if (h >= SNOW_LINE || b === SNOWY) return SNOW;
  return GRASS;
}
function caveAt(x, y, z) {
  return vnoise3(x * 0.055, y * 0.085, z * 0.055, S + 90) > 0.66;
}
function treeAt(x, z) {
  const info = colInfo(x, z), h = info.h, b = info.b;
  if (h < SEA + 2 || h >= SNOW_LINE - 2) return 0;
  const r = hash2(x, z, S + 31);
  if (b === DESERT) return r < 0.012 ? 3 : 0;
  if (b === FOREST) return r < 0.06 ? 1 : 0;
  if (b === PLAINS) return r < 0.005 ? 1 : 0;
  if (b === SNOWY) return r < 0.03 ? 2 : 0;
  return 0;
}
function place(c, wx, wy, wz, b) {
  const lx = wx - c.cx * CHUNK, lz = wz - c.cz * CHUNK;
  if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK || wy < 0 || wy >= HT) return;
  const i = (wy * CHUNK + lz) * CHUNK + lx, cur = c.data[i];
  if (cur === AIR || (cur === LEAVES && b === LOG)) c.data[i] = b;
}
function growOak(c, ax, az, base) {
  const th = 4 + Math.floor(hash2(ax, az, S + 51) * 3);
  for (let k = 0; k < th; k++) place(c, ax, base + k, az, LOG);
  const top = base + th - 1;
  for (let dy = -2; dy <= 1; dy++) {
    const r = dy === 1 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && hash2(ax + dx, az + dz + dy * 7, S + 52) < 0.5) continue;
      place(c, ax + dx, top + dy, az + dz, LEAVES);
    }
  }
  place(c, ax, top + 2, az, LEAVES);
}
function growSpruce(c, ax, az, base) {
  const th = 5 + Math.floor(hash2(ax, az, S + 53) * 3);
  for (let k = 0; k < th; k++) place(c, ax, base + k, az, LOG);
  const top = base + th - 1;
  for (let dy = -4; dy <= 1; dy++) {
    const r = dy === 1 ? 0 : (dy >= -1 ? 1 : 2);
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
      place(c, ax + dx, top + dy, az + dz, LEAVES);
    }
  }
}
function growCactus(c, ax, az, base) {
  const hgt = 2 + Math.floor(hash2(ax, az, S + 54) * 3);
  for (let k = 0; k < hgt; k++) place(c, ax, base + k, az, CACTUS);
}
function genChunk(cx, cz) {
  const c = { cx, cz, data: new Uint8Array(CHUNK * CHUNK * HT), biome: new Uint8Array(CHUNK * CHUNK),
              heights: new Int16Array(CHUNK * CHUNK), mesh: null, water: null };
  const ox = cx * CHUNK, oz = cz * CHUNK;
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const info = colInfo(ox + lx, oz + lz), i = lz * CHUNK + lx;
    c.heights[i] = info.h; c.biome[i] = info.b;
  }
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const i = lz * CHUNK + lx, wx = ox + lx, wz = oz + lz, h = c.heights[i], b = c.biome[i];
    for (let y = 0; y < HT; y++) {
      let t;
      if (y === 0) t = BEDROCK;
      else if (y > h) t = y <= SEA ? WATER : AIR;
      else {
        const depth = h - y;
        if (depth === 0) t = topBlock(b, h);
        else if (depth <= 3) t = (b === DESERT || h <= SEA + 1) ? SAND : DIRT;
        else {
          t = STONE;
          if (y > 1 && caveAt(wx, y, wz)) t = AIR;
          else if (y < 48 && hash2(wx, wz * 31 + y, S + 77) < 0.02) t = COAL;
          else if (y < 28 && hash2(wx * 17 + y, wz, S + 78) < 0.012) t = IRON;
        }
      }
      c.data[(y * CHUNK + lz) * CHUNK + lx] = t;
    }
  }
  for (let az = oz - 3; az < oz + CHUNK + 3; az++) for (let ax = ox - 3; ax < ox + CHUNK + 3; ax++) {
    const k = treeAt(ax, az);
    if (!k) continue;
    const base = colInfo(ax, az).h + 1;
    if (k === 1) growOak(c, ax, az, base);
    else if (k === 2) growSpruce(c, ax, az, base);
    else growCactus(c, ax, az, base);
  }
  return c;
}

// ================= CHUNK STORE =================
const chunks = new Map();
const dirty = new Set();
const queue = [];
let lastCX = null, lastCZ = null;
const ckey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);

function getBlock(x, y, z) {
  if (y < 0) return BEDROCK;
  if (y >= HT) return AIR;
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  const c = chunks.get(ckey(cx, cz));
  if (!c) return -1;
  return c.data[(y * CHUNK + (z - cz * CHUNK)) * CHUNK + (x - cx * CHUNK)];
}
function setBlock(x, y, z, b) {
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  const c = chunks.get(ckey(cx, cz));
  if (!c) return;
  const lx = x - cx * CHUNK, lz = z - cz * CHUNK;
  c.data[(y * CHUNK + lz) * CHUNK + lx] = b;
  dirty.add(c);
  if (lx === 0) markDirty(cx - 1, cz);
  if (lx === CHUNK - 1) markDirty(cx + 1, cz);
  if (lz === 0) markDirty(cx, cz - 1);
  if (lz === CHUNK - 1) markDirty(cx, cz + 1);
}
function markDirty(cx, cz) {
  const c = chunks.get(ckey(cx, cz));
  if (c) dirty.add(c);
}
function loadChunk(cx, cz) {
  chunks.set(ckey(cx, cz), genChunk(cx, cz));
  markDirty(cx, cz);
  markDirty(cx - 1, cz); markDirty(cx + 1, cz); markDirty(cx, cz - 1); markDirty(cx, cz + 1);
}
function unloadChunk(c) {
  if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); }
  if (c.water) { scene.remove(c.water); c.water.geometry.dispose(); }
  chunks.delete(ckey(c.cx, c.cz));
  dirty.delete(c);
  markDirty(c.cx - 1, c.cz); markDirty(c.cx + 1, c.cz); markDirty(c.cx, c.cz - 1); markDirty(c.cx, c.cz + 1);
}
function rescanRing() {
  const pcx = Math.floor(P.x / CHUNK), pcz = Math.floor(P.z / CHUNK);
  lastCX = pcx; lastCZ = pcz;
  queue.length = 0;
  for (let dx = -RD; dx <= RD; dx++) for (let dz = -RD; dz <= RD; dz++) {
    const cx = pcx + dx, cz = pcz + dz;
    if (!chunks.has(ckey(cx, cz))) queue.push([dx * dx + dz * dz, cx, cz]);
  }
  queue.sort((a, b) => a[0] - b[0]);
  for (const c of Array.from(chunks.values())) {
    if (Math.max(Math.abs(c.cx - pcx), Math.abs(c.cz - pcz)) > RD + 2) unloadChunk(c);
  }
}

// ================= MESHING =================
function addFace(B, x, y, z, f, tile, r, g, bl) {
  const k = FACE_CORNERS[f], base = B.p.length / 3;
  const u0 = (tile % 4) / 4, v0 = 1 - (Math.floor(tile / 4) + 1) / 4;
  for (let i = 0; i < 4; i++) {
    B.p.push(x + k[i * 3], y + k[i * 3 + 1], z + k[i * 3 + 2]);
    B.uv.push(u0 + 0.25 * (0.02 + 0.96 * CU[i]), v0 + 0.25 * (0.02 + 0.96 * CV[i]));
    B.col.push(r, g, bl);
  }
  B.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
function geoOf(B) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
  g.setIndex(B.idx);
  g.computeBoundingSphere();
  return g;
}
function buildChunk(c) {
  const O = { p: [], uv: [], col: [], idx: [] }, W = { p: [], uv: [], col: [], idx: [] };
  const d = c.data, ox = c.cx * CHUNK, oz = c.cz * CHUNK;
  for (let y = 0; y < HT; y++) for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const b = d[(y * CHUNK + lz) * CHUNK + lx];
    if (b === AIR) continue;
    const bio = c.biome[lz * CHUNK + lx];
    for (let f = 0; f < 6; f++) {
      const dx = FACE_DIR[f][0], dy = FACE_DIR[f][1], dz = FACE_DIR[f][2];
      const nx = lx + dx, ny = y + dy, nz = lz + dz;
      const nb = (nx >= 0 && nx < CHUNK && nz >= 0 && nz < CHUNK && ny >= 0 && ny < HT)
        ? d[(ny * CHUNK + nz) * CHUNK + nx] : getBlock(ox + nx, ny, oz + nz);
      const s = FACE_SHADE[f];
      if (b === WATER) {
        if (nb !== AIR && nb !== -1) continue;
        addFace(W, lx, y, lz, f, TILES[WATER][f], 0.3 * s, 0.55 * s, 0.95 * s);
        continue;
      }
      if (nb > 0 && nb !== WATER) continue;   // neighbour is opaque (unloaded neighbours do not hide faces)
      let r = 1, g = 1, bl = 1;
      if (b === GRASS && f === 2) { r = GRASS_TINT[bio][0]; g = GRASS_TINT[bio][1]; bl = GRASS_TINT[bio][2]; }
      else if (b === LEAVES) { r = LEAF_TINT[bio][0]; g = LEAF_TINT[bio][1]; bl = LEAF_TINT[bio][2]; }
      addFace(O, lx, y, lz, f, TILES[b][f], r * s, g * s, bl * s);
    }
  }
  if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; }
  if (c.water) { scene.remove(c.water); c.water.geometry.dispose(); c.water = null; }
  if (O.idx.length) {
    c.mesh = new THREE.Mesh(geoOf(O), matOpaque);
    c.mesh.position.set(ox, 0, oz);
    scene.add(c.mesh);
  }
  if (W.idx.length) {
    c.water = new THREE.Mesh(geoOf(W), matWater);
    c.water.position.set(ox, 0, oz);
    c.water.renderOrder = 2;
    scene.add(c.water);
  }
}
function streamWork(t0, budget) {
  while (queue.length && performance.now() - t0 < budget) {
    const [, cx, cz] = queue.shift();
    if (!chunks.has(ckey(cx, cz))) loadChunk(cx, cz);
  }
  for (const c of dirty) {
    if (performance.now() - t0 > budget) break;
    dirty.delete(c);
    if (chunks.has(ckey(c.cx, c.cz))) buildChunk(c);
  }
}

// ================= TEXTURE ATLAS (procedural, 4x4 tiles of 16px) =================
function tile(t, x, y) {
  const r = hash2(x, y, t * 131 + 7);
  const n = 0.86 + 0.28 * r;
  const sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  switch (t) {
    case T.GRASS_TOP: { const v = 0.78 + 0.3 * r; return [v * 255, v * 255, v * 255]; }
    case T.GRASS_SIDE: return (y < 3 || (y === 3 && r < 0.5)) ? sc([96, 158, 58], 0.85 + 0.3 * r) : sc([134, 96, 67], n);
    case T.DIRT: return sc([134, 96, 67], n);
    case T.STONE: return sc([125, 125, 125], 0.85 + 0.25 * r);
    case T.SAND: return sc([220, 205, 140], 0.9 + 0.2 * r);
    case T.LOG_TOP: {
      const d = Math.hypot(x - 7.5, y - 7.5), ring = Math.sin(d * 2.2) * 0.5 + 0.5;
      return sc([160, 123, 78], 0.75 + 0.25 * ring + 0.1 * r);
    }
    case T.LOG_SIDE: { const st = Math.sin(x * 2.6 + r) * 0.5 + 0.5; return sc([110, 84, 50], 0.8 + 0.2 * st + 0.1 * r); }
    case T.LEAVES: { const v = r < 0.1 ? 0.45 : 0.8 + 0.3 * r; return [v * 255, v * 255, v * 255]; }
    case T.PLANKS: {
      const seam = (y % 8 === 0) ? 0.7 : 1, st = (Math.floor(y / 8) % 2 === 0 && x % 8 === 0) ? 0.8 : 1;
      return sc([176, 134, 82], seam * st * (0.9 + 0.2 * r));
    }
    case T.SNOW: return sc([245, 250, 252], 0.95 + 0.05 * r);
    case T.CACTUS_SIDE: return sc([62, 128, 52], (x % 4 === 0 ? 0.75 : 1) * (0.9 + 0.2 * r));
    case T.CACTUS_TOP: return sc([70, 140, 60], 0.9 + 0.2 * r);
    case T.BEDROCK: return sc([70, 70, 70], 0.5 + 0.6 * r);
    case T.COAL: return r > 0.82 ? [30, 30, 30] : sc([125, 125, 125], 0.85 + 0.25 * r);
    case T.IRON: return r > 0.85 ? [216, 170, 140] : sc([125, 125, 125], 0.85 + 0.25 * r);
    case T.COBBLE: return (x % 8 === 0 || y % 8 === 0) ? [80, 80, 80] : sc([118, 118, 118], 0.85 + 0.25 * r);
  }
  return [255, 0, 255];
}
function makeAtlas() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const img = g.createImageData(64, 64);
  for (let t = 0; t < 16; t++) {
    const tx = (t % 4) * 16, ty = Math.floor(t / 4) * 16;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const px = tile(t, x, y), o = ((ty + y) * 64 + (tx + x)) * 4;
      img.data[o] = px[0]; img.data[o + 1] = px[1]; img.data[o + 2] = px[2]; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}

// ================= THREE SETUP =================
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
const scene = new THREE.Scene();
const skyDay = new THREE.Color(0x8ecbf2), skyNight = new THREE.Color(0x0a0f22);
const skyCol = skyDay.clone();
const waterFog = new THREE.Color(0x1e4f8a);
scene.background = skyCol;
scene.fog = new THREE.Fog(skyCol.clone(), 46, 90);
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 400);

const atlasCanvas = makeAtlas();
const atlasTex = new THREE.CanvasTexture(atlasCanvas);
atlasTex.magFilter = THREE.NearestFilter;
atlasTex.minFilter = THREE.NearestFilter;
atlasTex.generateMipmaps = false;
const matOpaque = new THREE.MeshBasicMaterial({ map: atlasTex, vertexColors: true });
const matWater = new THREE.MeshBasicMaterial({ map: atlasTex, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false });

const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false }));
const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, fog: false }));
scene.add(sunMesh, moonMesh);

const hl = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)),
  new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.85 }));
hl.visible = false;
scene.add(hl);

// ================= PLAYER / INPUT STATE =================
const P = { x: 0, y: 0, z: 0 }, V = { x: 0, y: 0, z: 0 };
let yaw = 0, pitch = 0;
let flying = false, inWater = false, onGround = false, sprinting = false;
let sprintLatch = false, lastW = 0, lastSpace = 0;
let locked = false, started = false, mute = false;
let timeFrac = 0.05, fovNow = 70, stepDist = 0;
let target = null;
const keys = {};
const menuEl = document.getElementById('menu');
const helpEl = document.getElementById('help');
const hudEl = document.getElementById('hud');
const mtitle = document.getElementById('mtitle');
const msub = document.getElementById('msub');

// ================= AUDIO (procedural WebAudio) =================
let AC = null, master = null, noiseBuf = null;
function ensureAudio() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain();
      master.gain.value = 0.6;
      master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.4, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { AC = null; }
}
function tone(freq, dur, vol, type) {
  if (!AC || mute) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}
function noiseHit(dur, vol, freq, q) {
  if (!AC || mute) return;
  const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf;
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t, Math.random() * 0.2); s.stop(t + dur);
}
const sfxBreak = () => { noiseHit(0.2, 0.9, 700, 0.8); tone(160, 0.14, 0.35, 'triangle'); };
const sfxPlace = () => { tone(420, 0.07, 0.3, 'triangle'); noiseHit(0.05, 0.3, 2000, 2); };
const sfxStep = () => noiseHit(0.09, 0.22, 350, 0.7);

// ================= PARTICLES =================
const particles = [];
const pGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
function spawnParticles(b, x, y, z) {
  const c = PCOL[b] || [0.5, 0.5, 0.5];
  for (let i = 0; i < 12 && particles.length < 240; i++) {
    const k = () => 0.8 + 0.3 * Math.random();
    const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0] * k(), c[1] * k(), c[2] * k()) }));
    m.position.set(x + (Math.random() - 0.5) * 0.8, y + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.8);
    scene.add(m);
    particles.push({ m, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3 + 1, vz: (Math.random() - 0.5) * 3, life: 0.9 + Math.random() * 0.4 });
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { scene.remove(p.m); p.m.material.dispose(); particles.splice(i, 1); continue; }
    p.vy -= 22 * dt;
    p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
  }
}

// ================= PHYSICS =================
function solidAt(x, y, z) { return isSolid(getBlock(x, y, z)); }
// Moves the player along one axis, resolving against solid blocks. Returns true on contact.
function stepAxis(ax, d) {
  if (d === 0) return false;
  P[ax] += d;
  const x0 = Math.floor(P.x - HW), x1 = Math.floor(P.x + HW - 1e-4);
  const y0 = Math.floor(P.y), y1 = Math.floor(P.y + PH - 1e-4);
  const z0 = Math.floor(P.z - HW), z1 = Math.floor(P.z + HW - 1e-4);
  let hit = null;
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
    if (!solidAt(x, y, z)) continue;
    const v = ax === 'x' ? x : (ax === 'y' ? y : z);
    if (hit === null || (d > 0 ? v < hit : v > hit)) hit = v;
  }
  if (hit === null) return false;
  if (d > 0) P[ax] = hit - (ax === 'y' ? PH : HW) - 1e-4;
  else P[ax] = hit + 1 + (ax === 'y' ? 0 : HW) + 1e-4;
  V[ax] = 0;
  return true;
}
function hasSupport() {
  const by = Math.floor(P.y - 0.01), e = HW - 0.02;
  return solidAt(Math.floor(P.x - e), by, Math.floor(P.z - e)) || solidAt(Math.floor(P.x + e), by, Math.floor(P.z - e)) ||
         solidAt(Math.floor(P.x - e), by, Math.floor(P.z + e)) || solidAt(Math.floor(P.x + e), by, Math.floor(P.z + e));
}
function playerOverlaps(bx, by, bz) {
  return Math.abs(bx + 0.5 - P.x) < 0.5 + HW && Math.abs(bz + 0.5 - P.z) < 0.5 + HW && by < P.y + PH && by + 1 > P.y;
}
function updatePlayer(dt) {
  const ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const iz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  inWater = getBlock(Math.floor(P.x), Math.floor(P.y + 0.9), Math.floor(P.z)) === WATER;
  const sneak = !!keys.ShiftLeft && onGround && !flying;
  sprinting = (keys.ControlLeft || keys.ControlRight || sprintLatch) && iz > 0 && !sneak;
  let speed = sneak ? 1.3 : (sprinting ? 6.4 : 4.4);
  if (inWater) speed *= 0.5;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix;
  const L = Math.hypot(mx, mz);
  if (L > 0) { mx /= L; mz /= L; }
  const k = Math.min(1, dt * 14);
  V.x += (mx * speed - V.x) * k;
  V.z += (mz * speed - V.z) * k;

  if (flying) V.y = (keys.Space ? 9 : 0) - (keys.ShiftLeft ? 9 : 0);
  else if (inWater) V.y = keys.Space ? Math.min(3, V.y + 14 * dt) : Math.max(-1.5, V.y - 4 * dt);
  else {
    if (keys.Space && onGround) { V.y = 9; onGround = false; }   // ~1.27 blocks: one block up, no double jump
    V.y = Math.max(-50, V.y - 32 * dt);
  }

  const ox = P.x;
  stepAxis('x', V.x * dt);
  if (sneak && !hasSupport()) { P.x = ox; V.x = 0; }
  const oz = P.z;
  stepAxis('z', V.z * dt);
  if (sneak && !hasSupport()) { P.z = oz; V.z = 0; }
  const vy = V.y;
  onGround = false;
  if (stepAxis('y', vy * dt) && vy < 0) onGround = true;

  if (onGround && !flying && !inWater) {
    stepDist += Math.hypot(V.x, V.z) * dt;
    if (stepDist > 2.4) { stepDist = 0; sfxStep(); }
  }
}
function toggleFly() { flying = !flying; V.y = 0; }

// ================= RAYCAST (DDA, first solid block) =================
function raycast() {
  const cp = Math.cos(pitch);
  const dx = -Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = -Math.cos(yaw) * cp;
  const ox = camera.position.x, oy = camera.position.y, oz = camera.position.z;
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  const tdz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tmx = dx !== 0 ? (dx > 0 ? (x + 1 - ox) : (ox - x)) * tdx : Infinity;
  let tmy = dy !== 0 ? (dy > 0 ? (y + 1 - oy) : (oy - y)) * tdy : Infinity;
  let tmz = dz !== 0 ? (dz > 0 ? (z + 1 - oz) : (oz - z)) * tdz : Infinity;
  let nx = 0, ny = 0, nz = 0, t = 0;
  while (t <= REACH) {
    const b = getBlock(x, y, z);
    if (b !== AIR && b !== WATER && b !== -1) return { x, y, z, nx, ny, nz };
    if (tmx < tmy && tmx < tmz) { t = tmx; tmx += tdx; x += sx; nx = -sx; ny = 0; nz = 0; }
    else if (tmy < tmz) { t = tmy; tmy += tdy; y += sy; ny = -sy; nx = 0; nz = 0; }
    else { t = tmz; tmz += tdz; z += sz; nz = -sz; nx = 0; ny = 0; }
  }
  return null;
}
function breakTarget() {
  const t = target;
  if (!t) return;
  const b = getBlock(t.x, t.y, t.z);
  if (b <= 0 || b === BEDROCK) return;
  spawnParticles(b, t.x + 0.5, t.y + 0.5, t.z + 0.5);
  setBlock(t.x, t.y, t.z, AIR);
  sfxBreak();
}
function placeTarget() {
  const t = target;
  if (!t) return;
  const x = t.x + t.nx, y = t.y + t.ny, z = t.z + t.nz;
  const b = getBlock(x, y, z);
  if (b !== AIR && b !== WATER) return;
  if (playerOverlaps(x, y, z)) return;
  setBlock(x, y, z, HOTBAR[selSlot]);
  sfxPlace();
}

// ================= SKY / DAY CYCLE / CAMERA =================
function updateSky(dt) {
  timeFrac = (timeFrac + dt / 600) % 1;
  const a = timeFrac * Math.PI * 2, sunH = Math.sin(a);
  const k = Math.min(1, Math.max(0, (sunH + 0.12) / 0.3));
  const light = 0.22 + 0.78 * k;
  skyCol.copy(skyNight).lerp(skyDay, k);
  matOpaque.color.setRGB(light, light, light);
  matWater.color.setRGB(light, light, light);
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  sunMesh.position.set(cx + Math.cos(a) * 300, cy + sunH * 300, cz + 60);
  moonMesh.position.set(cx - Math.cos(a) * 300, cy - sunH * 300, cz - 60);
  sunMesh.visible = sunH > -0.2;
  moonMesh.visible = sunH < 0.2;
  const under = getBlock(Math.floor(cx), Math.floor(cy), Math.floor(cz)) === WATER;
  if (under) { scene.fog.color.copy(waterFog); scene.fog.near = 1; scene.fog.far = 18; }
  else { scene.fog.color.copy(skyCol); scene.fog.near = 46; scene.fog.far = 90; }
}
function updateCamera(dt) {
  camera.position.set(P.x, P.y + EYE, P.z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  const want = sprinting ? 84 : 70;
  fovNow += (want - fovNow) * Math.min(1, dt * 5);
  if (Math.abs(camera.fov - fovNow) > 0.01) { camera.fov = fovNow; camera.updateProjectionMatrix(); }
}

// ================= HOTBAR / OVERLAYS =================
const slotEls = [];
let selSlot = 0;
function buildUI() {
  const hot = document.getElementById('hotbar');
  HOTBAR.forEach((b, i) => {
    const d = document.createElement('div');
    d.className = 'slot';
    const cv = document.createElement('canvas');
    cv.width = cv.height = 16;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    const t = TILES[b][2];
    g.drawImage(atlasCanvas, (t % 4) * 16, Math.floor(t / 4) * 16, 16, 16, 0, 0, 16, 16);
    const n = document.createElement('i');
    n.textContent = String(i + 1);
    d.append(cv, n);
    d.title = HOTBAR_NAMES[i];
    hot.append(d);
    slotEls.push(d);
  });
  const CONTROLS = [
    ['W A S D', 'Move, camera-relative'],
    ['Mouse', 'Look (Esc to pause)'],
    ['Space', 'Jump. Double-tap Space or F to toggle fly'],
    ['Shift', 'Sneak (edge-safe). Descend while flying'],
    ['Ctrl / double-tap W', 'Sprint'],
    ['Left click', 'Break block'],
    ['Right click', 'Place block'],
    ['1-9 / Wheel', 'Select hotbar slot'],
    ['N', 'Skip to dawn'],
    ['M', 'Mute / unmute sound'],
    ['H', 'Show / hide this panel']
  ];
  const html = CONTROLS.map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('');
  document.getElementById('mkeys').innerHTML = html;
  document.getElementById('hkeys').innerHTML = html;
}
function selectSlot(i) {
  selSlot = i;
  slotEls.forEach((el, j) => el.classList.toggle('sel', j === i));
}

// ================= INPUT =================
addEventListener('keydown', e => {
  ensureAudio();
  if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  const now = performance.now();
  if (e.code.startsWith('Digit')) {
    const n = Number(e.code.slice(5));
    if (n >= 1 && n <= 9) selectSlot(n - 1);
  }
  else if (e.code === 'KeyF') toggleFly();
  else if (e.code === 'Space') { if (now - lastSpace < 300) toggleFly(); lastSpace = now; }
  else if (e.code === 'KeyW') { if (now - lastW < 300) sprintLatch = true; lastW = now; }
  else if (e.code === 'KeyH') helpEl.classList.toggle('show');
  else if (e.code === 'KeyN') timeFrac = 0.0;
  else if (e.code === 'KeyM') mute = !mute;
});
addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'KeyW') sprintLatch = false;
});
addEventListener('blur', () => { for (const k in keys) keys[k] = false; sprintLatch = false; });
document.addEventListener('mousedown', e => {
  ensureAudio();
  if (!locked) {
    const r = document.body.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
    return;
  }
  if (e.button === 0) breakTarget();
  else if (e.button === 2) placeTarget();
});
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('mousemove', e => {
  if (!locked) return;
  yaw -= e.movementX * 0.0022;
  pitch -= e.movementY * 0.0022;
  pitch = Math.max(-1.5608, Math.min(1.5608, pitch));
});
addEventListener('wheel', e => {
  e.preventDefault();
  selectSlot((selSlot + (e.deltaY > 0 ? 1 : -1) + HOTBAR.length) % HOTBAR.length);
}, { passive: false });
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === document.body;
  menuEl.style.display = locked ? 'none' : 'flex';
  if (locked) started = true;
  else for (const k in keys) keys[k] = false;
  mtitle.textContent = started ? 'Paused' : 'Voxel Realm';
  msub.textContent = started ? 'Click to resume.' : 'Click anywhere to play.';
});
addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ================= SPAWN =================
function findSpawn() {
  for (let r = 0; r < 300; r++) {
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const info = colInfo(dx, dz);
      if (info.h < SEA + 3 || info.h >= SNOW_LINE - 4) continue;
      let clear = true;
      for (let ax = dx - 3; ax <= dx + 3 && clear; ax++) for (let az = dz - 3; az <= dz + 3 && clear; az++) {
        if (treeAt(ax, az)) clear = false;
      }
      if (clear) return { x: dx, z: dz, h: info.h };
    }
  }
  return { x: 0, z: 0, h: SEA + 1 };
}

// ================= HUD + MAIN LOOP =================
let last = performance.now(), fpsT = 0, fpsN = 0, fps = 60, hudT = 0;
function updateHud() {
  const b = colInfo(Math.floor(P.x), Math.floor(P.z)).b;
  const hr = Math.floor((timeFrac * 24 + 6) % 24);
  const mn = Math.floor(((timeFrac * 24 + 6) % 1) * 60);
  hudEl.textContent =
    `FPS ${fps}\n` +
    `X ${Math.floor(P.x)}  Y ${Math.floor(P.y)}  Z ${Math.floor(P.z)}\n` +
    `Seed ${WORLD_SEED}\n` +
    `Biome ${BIOME_NAMES[b]}${flying ? '  [FLY]' : ''}${sprinting ? '  [SPRINT]' : ''}${inWater ? '  [WATER]' : ''}\n` +
    `Time ${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}${mute ? '  [MUTED]' : ''}`;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const t0 = performance.now();
  if (locked) {
    updatePlayer(dt);
    updateParticles(dt);
  }
  if (Math.floor(P.x / CHUNK) !== lastCX || Math.floor(P.z / CHUNK) !== lastCZ) rescanRing();
  streamWork(t0, 8);
  updateCamera(dt);
  updateSky(locked ? dt : 0);
  target = raycast();
  if (target) { hl.visible = true; hl.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5); }
  else hl.visible = false;
  renderer.render(scene, camera);
  fpsT += dt; fpsN++;
  if (fpsT >= 0.5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  hudT += dt;
  if (hudT >= 0.2) { hudT = 0; updateHud(); }
}

// ================= INIT =================
buildUI();
selectSlot(0);
const spawn = findSpawn();
P.x = spawn.x + 0.5; P.z = spawn.z + 0.5; P.y = spawn.h + 1;
{
  const pcx = Math.floor(P.x / CHUNK), pcz = Math.floor(P.z / CHUNK);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (!chunks.has(ckey(pcx + dx, pcz + dz))) loadChunk(pcx + dx, pcz + dz);
  }
  for (const c of dirty) buildChunk(c);
  dirty.clear();
}
rescanRing();
camera.position.set(P.x, P.y + EYE, P.z);
requestAnimationFrame(frame);
</script>
</body>
</html>
```