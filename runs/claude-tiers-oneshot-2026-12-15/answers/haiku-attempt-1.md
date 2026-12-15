```html
<!doctype html>
<!--
OPEN DIMENSION (features beyond the checklist):
- Procedural 16px pixel atlas (grass/dirt/stone/sand/wood/leaves/water/bedrock/snow/cactus/coal/iron), painted at startup from SEED.
- Per-vertex ambient occlusion on all block faces, plus biome-tinted grass tops and leaves.
- Biome-driven palettes: plains (flatter), desert (sand, cacti), forest (oak), snowy (taller, spruce, snow line at y=64).
- Caves carved by 3D value noise; coal and iron ore in deep stone.
- Fog that matches the sky color, so the horizon has no gray band.
- Sprint FOV ease, sneak with edge guard, water swim and sink, submerged blue tint.
- Hold-to-mine with a visible per-block delay, flight toggle (F or double-tap Space).
- WebAudio break and place sounds (M to mute), synthesized on the first click.
- Chunks stream around the player with a per-frame build budget and are generated purely from coordinates, so terrain is identical on return.
-->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Voxel sandbox</title>
<style>
  html,body{margin:0;height:100%;overflow:hidden;background:#9ccfff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;user-select:none;-webkit-user-select:none}
  #c{position:fixed;inset:0;width:100%;height:100%;display:block}
  #cross{position:fixed;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;pointer-events:none}
  #cross::before,#cross::after{content:"";position:absolute;background:#fff;mix-blend-mode:difference}
  #cross::before{left:9px;top:0;width:2px;height:20px}
  #cross::after{top:9px;left:0;width:20px;height:2px}
  #hud{position:fixed;left:12px;top:10px;color:#fff;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;text-shadow:0 1px 2px #000;pointer-events:none;white-space:pre}
  #under{position:fixed;inset:0;background:rgba(20,90,200,.38);opacity:0;pointer-events:none;transition:opacity .2s}
  #hotbar{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:5px;background:rgba(12,16,22,.72);border-radius:10px}
  .slot{position:relative;width:46px;height:46px;box-sizing:border-box;border:2px solid rgba(255,255,255,.22);border-radius:6px;background:rgba(0,0,0,.25)}
  .slot.sel{border-color:#ffd34d;transform:translateY(-4px)}
  .slot canvas{position:absolute;left:1px;top:1px;width:40px;height:40px}
  .slot b{position:absolute;right:3px;bottom:0;font:10px ui-monospace,monospace;color:#fff;text-shadow:0 1px 2px #000}
  #overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,12,18,.55);color:#fff;cursor:pointer}
  #overlay.hide{display:none}
  #overlay .card{background:rgba(12,16,22,.88);padding:22px 26px;border-radius:14px;max-width:min(520px,calc(100vw - 32px));line-height:1.7;box-sizing:border-box}
  #overlay h1{margin:0 0 6px;font-size:22px}
  #overlay kbd{display:inline-block;min-width:20px;padding:0 6px;border-radius:4px;background:#2a3340;border:1px solid #556;font:12px ui-monospace,monospace;text-align:center}
  #overlay .go{margin-top:12px;color:#ffd34d;font-weight:600}
  @media (max-width:520px){#hud{font-size:11px}.slot{width:36px;height:36px}.slot canvas{width:32px;height:32px}}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="under"></div>
<div id="cross"></div>
<div id="hud"></div>
<div id="hotbar"></div>
<div id="overlay">
  <div class="card">
    <h1>Voxel sandbox</h1>
    <div>World seed <kbd id="seedLabel"></kbd></div>
    <p>
      <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move &middot; mouse to look &middot; <kbd>Space</kbd> jump (double-tap to fly)<br>
      <kbd>Shift</kbd> sneak &middot; <kbd>Ctrl</kbd> or double-tap <kbd>W</kbd> sprint &middot; <kbd>F</kbd> fly toggle<br>
      Left click breaks (hold to keep mining) &middot; Right click places<br>
      <kbd>1</kbd>-<kbd>9</kbd> or scroll wheel selects block &middot; <kbd>M</kbd> mute sound<br>
      <kbd>H</kbd> reopen these controls &middot; <kbd>Esc</kbd> pause
    </p>
    <div class="go">Click to play</div>
  </div>
</div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
'use strict';

// Top-of-file generation constant. All terrain, biome, tree and ore output derives from it.
const SEED = 1337;
const WORLD_SEED = (function () {
  try {
    const v = parseInt(new URLSearchParams(location.search).get('seed'), 10);
    return Number.isFinite(v) ? v : SEED;
  } catch (e) { return SEED; }
})();

const CW = 16, CH = 96, SEA = 30, RENDER_R = 6, REACH = 5;
const HW = 0.3, PH = 1.8, EYE = 1.62, EYE_SNEAK = 1.2;
const GRAVITY = 28;
const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, WOOD = 5, LEAVES = 6, WATER = 7,
      BEDROCK = 8, SNOW = 9, CACTUS = 10, COAL = 11, IRON = 12;
const PLAINS = 0, DESERT = 1, FOREST = 2, SNOWY = 3;
const BIOME_NAMES = ['Plains', 'Desert', 'Forest', 'Snowy'];
const GRASS_TINT = [[0.95, 1.0, 0.5], [1, 1, 1], [0.6, 1.0, 0.5], [1, 1, 1]];
const LEAF_TINT = [[1, 1, 1], [1, 1, 1], [0.75, 1.0, 0.7], [0.6, 0.8, 0.72]];
const WHITE = [1, 1, 1];
const AO_B = [0.5, 0.66, 0.82, 1];
const BLOCKS = [
  null,
  { name: 'Grass', top: 0, side: 1, bot: 2 },
  { name: 'Dirt', top: 2, side: 2, bot: 2 },
  { name: 'Stone', top: 3, side: 3, bot: 3 },
  { name: 'Sand', top: 4, side: 4, bot: 4 },
  { name: 'Wood', top: 6, side: 5, bot: 6 },
  { name: 'Leaves', top: 7, side: 7, bot: 7 },
  { name: 'Water', top: 8, side: 8, bot: 8, liquid: true },
  { name: 'Bedrock', top: 9, side: 9, bot: 9 },
  { name: 'Snow', top: 10, side: 10, bot: 10 },
  { name: 'Cactus', top: 12, side: 11, bot: 12 },
  { name: 'Coal ore', top: 13, side: 13, bot: 13 },
  { name: 'Iron ore', top: 14, side: 14, bot: 14 }
];
const HOTBAR = [GRASS, DIRT, STONE, SAND, WOOD, LEAVES, SNOW, COAL, IRON];

// ---------- Procedural pixel atlas ----------
const TS = 16, COLS = 8;
const atlas = document.createElement('canvas');
atlas.width = atlas.height = TS * COLS;
const actx = atlas.getContext('2d');
function prng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const cl = v => Math.max(0, Math.min(255, v)) | 0;
const noisy = (c, a) => (x, y, R) => {
  const n = (R() - 0.5) * a;
  return [cl(c[0] + n), cl(c[1] + n * 0.9), cl(c[2] + n * 0.7)];
};
function paint(idx, fn) {
  const ox = (idx % COLS) * TS, oy = Math.floor(idx / COLS) * TS;
  const R = prng(WORLD_SEED * 97 + idx * 131 + 7);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const c = fn(x, y, R);
    actx.fillStyle = 'rgb(' + cl(c[0]) + ',' + cl(c[1]) + ',' + cl(c[2]) + ')';
    actx.fillRect(ox + x, oy + y, 1, 1);
  }
}
paint(0, noisy([96, 166, 58], 46));                       // grass top
paint(1, (x, y, R) => (y < 3 || (y === 3 && (x % 3 === 0 || R() < 0.3)))
  ? noisy([96, 166, 58], 40)(x, y, R) : noisy([134, 94, 58], 30)(x, y, R)); // grass side
paint(2, noisy([134, 94, 58], 30));                       // dirt
paint(3, (x, y, R) => R() < 0.08 ? [78, 78, 80] : noisy([128, 128, 128], 34)(x, y, R)); // stone
paint(4, noisy([222, 206, 146], 20));                     // sand
paint(5, (x, y, R) => noisy(x % 4 === 0 ? [84, 60, 36] : [112, 82, 48], 14)(x, y, R)); // wood side
paint(6, (x, y, R) => {                                   // wood top rings
  const d = Math.hypot(x - 7.5, y - 7.5);
  return noisy(Math.floor(d) % 2 ? [196, 156, 96] : [160, 118, 70], 12)(x, y, R);
});
paint(7, (x, y, R) => R() < 0.14 ? [30, 78, 26] : noisy([58, 128, 44], 50)(x, y, R)); // leaves
paint(8, noisy([50, 104, 214], 16));                      // water
paint(9, noisy([58, 58, 62], 80));                        // bedrock
paint(10, noisy([240, 245, 250], 12));                    // snow
paint(11, (x, y, R) => noisy(x % 4 === 2 ? [44, 118, 58] : [70, 150, 74], 14)(x, y, R)); // cactus side
paint(12, noisy([74, 150, 80], 22));                      // cactus top
paint(13, (x, y, R) => R() < 0.12 ? [28, 28, 32] : noisy([128, 128, 128], 34)(x, y, R)); // coal
paint(14, (x, y, R) => R() < 0.08 ? [214, 150, 110] : noisy([128, 128, 128], 34)(x, y, R)); // iron

// ---------- Three.js setup ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
const SKY = new THREE.Color(0x9ccfff);
const scene = new THREE.Scene();
scene.background = SKY;
scene.fog = new THREE.Fog(SKY, 46, RENDER_R * CW - 4);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 600);
camera.rotation.order = 'YXZ';
const atlasTex = new THREE.CanvasTexture(atlas);
atlasTex.magFilter = THREE.NearestFilter;
atlasTex.minFilter = THREE.NearestFilter;
atlasTex.generateMipmaps = false;
const opaqueMat = new THREE.MeshBasicMaterial({ map: atlasTex, vertexColors: true, side: THREE.DoubleSide });
const waterMat = new THREE.MeshBasicMaterial({ map: atlasTex, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide });
const outline = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
  new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.8 }));
outline.visible = false;
scene.add(outline);

// ---------- Deterministic noise (pure functions of coordinates and WORLD_SEED) ----------
function hash2(x, z, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function hash3(x, y, z, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 1103515245) + Math.imul(z, 668265263) + Math.imul(s, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise2(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm2(x, z, s) { return (vnoise2(x, z, s) + 0.5 * vnoise2(x * 2, z * 2, s + 101)) / 1.5; }
function vnoise3(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  const h = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, s);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v),
           L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

// ---------- World generation ----------
function biomeAt(x, z) {
  const t = fbm2(x / 150, z / 150, WORLD_SEED + 71) * 2 - 1;
  const w = fbm2(x / 150 + 91, z / 150 - 37, WORLD_SEED + 97) * 2 - 1;
  if (t < -0.18) return SNOWY;
  if (t > 0.18 && w < 0) return DESERT;
  if (w > 0.05) return FOREST;
  return PLAINS;
}
function terrainH(x, z, b) {
  const big = vnoise2(x / 120, z / 120, WORLD_SEED + 11) * 2 - 1;
  const mid = vnoise2(x / 36, z / 36, WORLD_SEED + 23) * 2 - 1;
  const fine = vnoise2(x / 9, z / 9, WORLD_SEED + 37) * 2 - 1;
  const amp = b === SNOWY ? 1.25 : (b === FOREST ? 1 : 0.55);
  let h = SEA + 2 + (big * 26 + mid * 8) * amp + fine * 1.4;
  if (big > 0.3) h += (big - 0.3) * 45 * (b === SNOWY ? 1.3 : 1);
  return Math.max(4, Math.min(CH - 8, Math.floor(h)));
}
function surfaceBlock(b, h) {
  if (h <= SEA + 2) return SAND;
  if (h >= 64 && b !== DESERT) return SNOW;
  if (b === DESERT) return SAND;
  if (b === SNOWY) return SNOW;
  return GRASS;
}
function featureAt(ox, oz) {
  const r = hash2(ox, oz, WORLD_SEED + 7);
  if (r > 0.04) return null;
  const b = biomeAt(ox, oz), h = terrainH(ox, oz, b);
  if (h <= SEA + 2 || h > 76) return null;
  const r2 = hash2(ox, oz, WORLD_SEED + 9);
  if (b === DESERT) return r < 0.012 && h < 64 ? { kind: 'cactus', x: ox, z: oz, h, th: 2 + Math.floor(r2 * 3) } : null;
  if (b === FOREST && r < 0.04) return { kind: 'oak', x: ox, z: oz, h, th: 4 + Math.floor(r2 * 3) };
  if (b === PLAINS && r < 0.006) return { kind: 'oak', x: ox, z: oz, h, th: 4 + Math.floor(r2 * 3) };
  if (b === SNOWY && r < 0.02) return { kind: 'spruce', x: ox, z: oz, h, th: 5 + Math.floor(r2 * 3) };
  return null;
}
function genChunk(cx, cz) {
  const data = new Uint8Array(CW * CH * CW);
  const biome = new Uint8Array(CW * CW);
  const x0 = cx * CW, z0 = cz * CW;
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, z = z0 + lz;
    const b = biomeAt(x, z), h = terrainH(x, z, b);
    biome[lz * CW + lx] = b;
    for (let y = 0; y < CH; y++) {
      let id;
      if (y === 0) id = BEDROCK;
      else if (y > h) id = y <= SEA ? WATER : AIR;
      else if (y > 1 && y < h - 2 && y < 50 && vnoise3(x / 11, y / 8, z / 11, WORLD_SEED + 3) > 0.7) id = AIR;
      else if (y === h) id = surfaceBlock(b, h);
      else if (y >= h - 3) id = (b === DESERT || h <= SEA + 2) ? SAND : DIRT;
      else {
        id = STONE;
        if (y < 40) {
          const r = hash3(x, y, z, WORLD_SEED + 5);
          if (r < 0.012) id = COAL;
          else if (y < 22 && r < 0.018) id = IRON;
        }
      }
      data[(y * CW + lz) * CW + lx] = id;
    }
  }
  // Trees and cacti: origins within 3 blocks of the chunk are evaluated identically by every chunk.
  const feats = [];
  for (let ox = x0 - 3; ox < x0 + CW + 3; ox++) for (let oz = z0 - 3; oz < z0 + CW + 3; oz++) {
    const f = featureAt(ox, oz);
    if (f) feats.push(f);
  }
  const setL = (x, y, z, id, onlyAir) => {
    const lx = x - x0, lz = z - z0;
    if (lx < 0 || lx >= CW || lz < 0 || lz >= CW || y < 0 || y >= CH) return;
    const i = (y * CW + lz) * CW + lx;
    if (!onlyAir || data[i] === AIR) data[i] = id;
  };
  for (const f of feats) {
    for (let dy = 1; dy <= f.th; dy++) setL(f.x, f.h + dy, f.z, f.kind === 'cactus' ? CACTUS : WOOD, false);
  }
  for (const f of feats) {
    if (f.kind === 'cactus') continue;
    if (f.kind === 'oak') {
      for (let dy = f.th - 2; dy <= f.th + 1; dy++) {
        const r = dy >= f.th ? 1 : 2;
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && dy < f.th) continue;
          setL(f.x + dx, f.h + dy, f.z + dz, LEAVES, true);
        }
      }
    } else {
      for (let ly = 0; ly < f.th; ly++) {
        const r = 1 + Math.min(1, Math.floor((f.th - 1 - ly) / 2));
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          setL(f.x + dx, f.h + 2 + ly, f.z + dz, LEAVES, true);
        }
      }
    }
  }
  return { data, biome };
}

// ---------- Chunk store and block access ----------
const chunks = new Map();
const chunkKey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
function getChunk(cx, cz) {
  const k = chunkKey(cx, cz);
  let c = chunks.get(k);
  if (!c) {
    const g = genChunk(cx, cz);
    c = { cx, cz, data: g.data, biome: g.biome, mesh: null, wmesh: null, built: false };
    chunks.set(k, c);
  }
  return c;
}
function getBlock(x, y, z) {
  if (y < 0) return BEDROCK;
  if (y >= CH) return AIR;
  const cx = Math.floor(x / CW), cz = Math.floor(z / CW);
  return getChunk(cx, cz).data[(y * CW + (z - cz * CW)) * CW + (x - cx * CW)];
}
const dirty = new Set();
function markDirty(c) { if (c.built) dirty.add(c); }
function setBlock(x, y, z, id) {
  if (y < 0 || y >= CH) return;
  const cx = Math.floor(x / CW), cz = Math.floor(z / CW), lx = x - cx * CW, lz = z - cz * CW;
  const c = getChunk(cx, cz);
  c.data[(y * CW + lz) * CW + lx] = id;
  markDirty(c);
  if (lx === 0) markDirty(getChunk(cx - 1, cz));
  if (lx === CW - 1) markDirty(getChunk(cx + 1, cz));
  if (lz === 0) markDirty(getChunk(cx, cz - 1));
  if (lz === CW - 1) markDirty(getChunk(cx, cz + 1));
}
const isSolid = id => id !== AIR && !BLOCKS[id].liquid;
const solidAt = (x, y, z) => (isSolid(getBlock(x, y, z)) ? 1 : 0);

// ---------- Meshing ----------
function tintFor(id, bio, a, s) {
  if (id === GRASS && a === 1 && s > 0) return GRASS_TINT[bio];
  if (id === LEAVES) return LEAF_TINT[bio];
  return WHITE;
}
function emitQuad(buf, x, y, z, a, s, tile, shade, tint) {
  const t1 = (a + 1) % 3, t2 = (a + 2) % 3;
  const center = [x + 0.5, y + 0.5, z + 0.5];
  center[a] += s * 0.5;
  const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const col = tile % COLS, row = Math.floor(tile / COLS);
  const u0 = col / COLS, u1 = (col + 1) / COLS, v0 = 1 - (row + 1) / COLS, v1 = 1 - row / COLS;
  const ao = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const o = [x, y, z];
    o[a] += s;
    const q1 = o.slice(), q2 = o.slice(), q3 = o.slice();
    q1[t1] += K[k][0];
    q2[t2] += K[k][1];
    q3[t1] += K[k][0];
    q3[t2] += K[k][1];
    const s1 = solidAt(q1[0], q1[1], q1[2]), s2 = solidAt(q2[0], q2[1], q2[2]), s3 = solidAt(q3[0], q3[1], q3[2]);
    ao[k] = (s1 && s2) ? 0 : 3 - (s1 + s2 + s3);
  }
  const base = buf.p.length / 3;
  for (let k = 0; k < 4; k++) {
    const v = center.slice();
    v[t1] += K[k][0] * 0.5;
    v[t2] += K[k][1] * 0.5;
    buf.p.push(v[0], v[1], v[2]);
    buf.uv.push(k === 1 || k === 2 ? u1 : u0, k >= 2 ? v1 : v0);
    const br = AO_B[ao[k]] * shade;
    buf.c.push(br * tint[0], br * tint[1], br * tint[2]);
  }
  if (ao[0] + ao[2] > ao[1] + ao[3]) buf.i.push(base, base + 1, base + 3, base + 1, base + 2, base + 3);
  else buf.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
function toGeom(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
  g.setIndex(b.i);
  g.computeBoundingSphere();
  return g;
}
function unloadChunk(c) {
  if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; }
  if (c.wmesh) { scene.remove(c.wmesh); c.wmesh.geometry.dispose(); c.wmesh = null; }
  c.built = false;
}
function buildChunk(c) {
  unloadChunk(c);
  const op = { p: [], uv: [], c: [], i: [] }, wt = { p: [], uv: [], c: [], i: [] };
  const x0 = c.cx * CW, z0 = c.cz * CW;
  for (let y = 0; y < CH; y++) for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const id = c.data[(y * CW + lz) * CW + lx];
    if (id === AIR) continue;
    const def = BLOCKS[id], x = x0 + lx, z = z0 + lz, bio = c.biome[lz * CW + lx];
    for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) {
      const nid = getBlock(x + (a === 0 ? s : 0), y + (a === 1 ? s : 0), z + (a === 2 ? s : 0));
      if (def.liquid ? nid !== AIR : (nid !== AIR && !BLOCKS[nid].liquid)) continue;
      const tile = a === 1 ? (s > 0 ? def.top : def.bot) : def.side;
      const shade = a === 1 ? (s > 0 ? 1 : 0.5) : (a === 0 ? 0.8 : 0.66);
      emitQuad(def.liquid ? wt : op, x, y, z, a, s, tile, shade, tintFor(id, bio, a, s));
    }
  }
  if (op.i.length) { c.mesh = new THREE.Mesh(toGeom(op), opaqueMat); scene.add(c.mesh); }
  if (wt.i.length) { c.wmesh = new THREE.Mesh(toGeom(wt), waterMat); scene.add(c.wmesh); }
  c.built = true;
}
function flushDirty() {
  for (const c of dirty) if (c.built) buildChunk(c);
  dirty.clear();
}
let loadQueue = [], lastCX = NaN, lastCZ = NaN;
function streamChunks(budget) {
  const pcx = Math.floor(px / CW), pcz = Math.floor(pz / CW);
  if (pcx !== lastCX || pcz !== lastCZ) {
    lastCX = pcx; lastCZ = pcz;
    for (const c of chunks.values()) {
      if (c.built && (Math.abs(c.cx - pcx) > RENDER_R + 2 || Math.abs(c.cz - pcz) > RENDER_R + 2)) unloadChunk(c);
    }
    loadQueue = [];
    for (let dz = -RENDER_R; dz <= RENDER_R; dz++) for (let dx = -RENDER_R; dx <= RENDER_R; dx++) {
      const c = chunks.get(chunkKey(pcx + dx, pcz + dz));
      if (!c || !c.built) loadQueue.push([dx * dx + dz * dz, pcx + dx, pcz + dz]);
    }
    loadQueue.sort((a, b) => a[0] - b[0]);
  }
  while (loadQueue.length && budget > 0) {
    const item = loadQueue.shift();
    const c = getChunk(item[1], item[2]);
    if (!c.built) { buildChunk(c); budget--; }
  }
  if (dirty.size) flushDirty();
}

// ---------- Audio (WebAudio, created on first click) ----------
let AC = null, noiseBuf = null, muted = false;
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const len = Math.floor(AC.sampleRate * 0.3);
    noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  } catch (e) { AC = null; }
}
function tone(f, dur, type, vol, slide) {
  if (!AC || muted) return;
  const t = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g);
  g.connect(AC.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noiseHit(vol) {
  if (!AC || muted || !noiseBuf) return;
  const src = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  src.buffer = noiseBuf;
  f.type = 'lowpass';
  f.frequency.value = 1100;
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(AC.destination);
  src.start();
}
function sfxBreak() { noiseHit(0.5); tone(150, 0.14, 'square', 0.08, 60); }
function sfxPlace() { tone(560, 0.06, 'triangle', 0.22, 300); }

// ---------- Player ----------
let px = 0, py = 60, pz = 0, vy = 0, yaw = 0, pitch = -0.25;
let fly = false, onGround = false, inWater = false, sneakNow = false, sprintingNow = false;
let eyeCur = EYE, fovCur = 75;
let locked = false, sel = 0, target = null, holdBreak = false, lastBreak = 0;
let sprintLatch = false, lastW = 0, lastSpace = 0;
let keys = Object.create(null);

function collides(x, y, z) {
  const x0 = Math.floor(x - HW + 1e-3), x1 = Math.floor(x + HW - 1e-3);
  const y0 = Math.floor(y + 1e-3), y1 = Math.floor(y + PH - 1e-3);
  const z0 = Math.floor(z - HW + 1e-3), z1 = Math.floor(z + HW - 1e-3);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) {
    if (isSolid(getBlock(i, j, k))) return true;
  }
  return false;
}
function moveAxis(axis, d, guard) {
  if (d === 0) return;
  const n = Math.max(1, Math.ceil(Math.abs(d) / 0.2)), step = d / n;
  for (let i = 0; i < n; i++) {
    const nx = px + (axis === 0 ? step : 0);
    const ny = py + (axis === 1 ? step : 0);
    const nz = pz + (axis === 2 ? step : 0);
    if (collides(nx, ny, nz)) { if (axis === 1) vy = 0; return; }
    if (guard && axis !== 1 && !collides(nx, ny - 0.05, nz)) return; // sneak edge guard
    px = nx; py = ny; pz = nz;
  }
}
function boxOverlapsPlayer(x, y, z) {
  return x < px + HW && x + 1 > px - HW && y < py + PH && y + 1 > py && z < pz + HW && z + 1 > pz - HW;
}
function update(dt) {
  const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const str = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const down = !!(keys.ShiftLeft || keys.ShiftRight);
  inWater = getBlock(Math.floor(px), Math.floor(py + 0.4), Math.floor(pz)) === WATER;
  sneakNow = !fly && down;
  sprintingNow = fwd > 0 && !sneakNow && !inWater && !!(keys.ControlLeft || keys.ControlRight || sprintLatch);
  let speed = sneakNow ? 1.3 : (sprintingNow ? 6.2 : 4.3);
  if (fly) speed = sprintingNow ? 16 : 10;
  if (inWater) speed *= 0.55;
  let wx = -Math.sin(yaw) * fwd + Math.cos(yaw) * str;
  let wz = -Math.cos(yaw) * fwd - Math.sin(yaw) * str;
  const len = Math.hypot(wx, wz);
  if (len > 0) { wx = wx / len * speed; wz = wz / len * speed; }

  onGround = !fly && collides(px, py - 0.05, pz);
  if (fly) vy = ((keys.Space ? 1 : 0) - (down ? 1 : 0)) * 8;
  else if (inWater) vy = keys.Space ? 3 : Math.max(vy - 6 * dt, -1.8);
  else {
    vy = Math.max(vy - GRAVITY * dt, -50);
    if (keys.Space && onGround) { vy = 8.4; onGround = false; } // apex ~1.25 blocks: mounts one block
  }
  const guard = sneakNow && onGround;
  moveAxis(0, wx * dt, guard);
  moveAxis(2, wz * dt, guard);
  moveAxis(1, vy * dt, false);
  if (holdBreak && performance.now() - lastBreak > 260) { lastBreak = performance.now(); doBreak(); }
}

// ---------- Targeting and interaction ----------
function forwardVec() {
  return [-Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.cos(yaw)];
}
function raycast(ox, oy, oz, dx, dy, dz, maxT) {
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  const tdz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tx = dx !== 0 ? (dx > 0 ? x + 1 - ox : ox - x) * tdx : Infinity;
  let ty = dy !== 0 ? (dy > 0 ? y + 1 - oy : oy - y) * tdy : Infinity;
  let tz = dz !== 0 ? (dz > 0 ? z + 1 - oz : oz - z) * tdz : Infinity;
  let t = 0, nx = 0, ny = 0, nz = 0;
  while (t <= maxT) {
    const id = getBlock(x, y, z);
    if (isSolid(id)) return { x, y, z, nx, ny, nz, id };
    if (tx < ty && tx < tz) { t = tx; tx += tdx; x += sx; nx = -sx; ny = 0; nz = 0; }
    else if (ty < tz) { t = ty; ty += tdy; y += sy; ny = -sy; nx = 0; nz = 0; }
    else { t = tz; tz += tdz; z += sz; nz = -sz; nx = 0; ny = 0; }
  }
  return null;
}
function updateTarget() {
  const f = forwardVec();
  target = raycast(px, py + eyeCur, pz, f[0], f[1], f[2], REACH);
  outline.visible = !!target;
  if (target) outline.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
}
function doBreak() {
  if (!target) return;
  if (getBlock(target.x, target.y, target.z) === BEDROCK) return;
  setBlock(target.x, target.y, target.z, AIR);
  sfxBreak();
  flushDirty();
  updateTarget();
}
function doPlace() {
  if (!target || (target.nx === 0 && target.ny === 0 && target.nz === 0)) return;
  const x = target.x + target.nx, y = target.y + target.ny, z = target.z + target.nz;
  if (y < 0 || y >= CH) return;
  const cur = getBlock(x, y, z);
  if (cur !== AIR && !BLOCKS[cur].liquid) return;
  if (boxOverlapsPlayer(x, y, z)) return;
  setBlock(x, y, z, HOTBAR[sel]);
  sfxPlace();
  flushDirty();
  updateTarget();
}

// ---------- Spawn ----------
function clearArea(x, z) {
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (featureAt(x + dx, z + dz)) return false;
  return true;
}
function findSpawn() {
  for (let r = 0; r < 800; r += 3) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + 0.3;
    const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
    const b = biomeAt(x, z), h = terrainH(x, z, b);
    if (b !== SNOWY && h > SEA + 3 && h < 64 && clearArea(x, z)) return { x, z, h };
  }
  return { x: 0, z: 0, h: CH - 10 };
}
{
  const sp = findSpawn();
  px = sp.x + 0.5; py = sp.h + 1; pz = sp.z + 0.5;
}

// ---------- UI ----------
const hud = document.getElementById('hud');
const under = document.getElementById('under');
const overlay = document.getElementById('overlay');
document.getElementById('seedLabel').textContent = String(WORLD_SEED);
const hotbarEl = document.getElementById('hotbar');
const slotEls = HOTBAR.map((id, i) => {
  const d = document.createElement('div');
  d.className = 'slot';
  const cv = document.createElement('canvas');
  cv.width = 40; cv.height = 40;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const t = BLOCKS[id].top;
  g.drawImage(atlas, (t % COLS) * TS, Math.floor(t / COLS) * TS, TS, TS, 0, 0, 40, 40);
  const lab = document.createElement('b');
  lab.textContent = String(i + 1);
  d.appendChild(cv);
  d.appendChild(lab);
  hotbarEl.appendChild(d);
  return d;
});
function refreshHotbar() { slotEls.forEach((el, i) => el.classList.toggle('sel', i === sel)); }
function updateHud() {
  const fx = Math.floor(px), fy = Math.floor(py), fz = Math.floor(pz);
  hud.textContent =
    'FPS ' + fpsShown + '\n' +
    'XYZ ' + fx + ' ' + fy + ' ' + fz + '\n' +
    'Biome ' + BIOME_NAMES[biomeAt(fx, fz)] + '\n' +
    'Seed ' + WORLD_SEED + (fly ? '  FLY' : '') + '\n' +
    'Holding ' + BLOCKS[HOTBAR[sel]].name;
}
function lockPointer() {
  ensureAudio();
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
overlay.addEventListener('click', lockPointer);
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  overlay.classList.toggle('hide', locked);
  if (!locked) { keys = Object.create(null); holdBreak = false; sprintLatch = false; }
});
document.addEventListener('pointerlockerror', () => {});
document.addEventListener('mousemove', e => {
  if (!locked) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-1.5608, Math.min(1.5608, pitch - e.movementY * 0.0022));
});
document.addEventListener('mousedown', e => {
  if (!locked) return;
  if (e.button === 0) { holdBreak = true; lastBreak = performance.now(); doBreak(); }
  else if (e.button === 2) doPlace();
});
document.addEventListener('mouseup', e => { if (e.button === 0) holdBreak = false; });
document.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('wheel', e => {
  e.preventDefault();
  if (e.deltaY === 0) return;
  sel = (sel + (e.deltaY > 0 ? 1 : -1) + HOTBAR.length) % HOTBAR.length;
  refreshHotbar();
}, { passive: false });
window.addEventListener('keydown', e => {
  const c = e.code;
  if (c === 'Space' || c === 'Tab' || c.indexOf('Arrow') === 0) e.preventDefault();
  keys[c] = true;
  if (e.repeat) return;
  const now = performance.now();
  if (c === 'KeyW') { if (now - lastW < 300) sprintLatch = true; lastW = now; }
  if (c === 'Space') {
    if (now - lastSpace < 300) { fly = !fly; vy = 0; lastSpace = 0; }
    else lastSpace = now;
  }
  if (c === 'KeyF') { fly = !fly; vy = 0; }
  if (c === 'KeyM') muted = !muted;
  if (c === 'KeyH' && locked) document.exitPointerLock();
  if (/^Digit[1-9]$/.test(c)) { sel = +c.slice(5) - 1; refreshHotbar(); }
});
window.addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'KeyW') sprintLatch = false;
});
window.addEventListener('blur', () => { keys = Object.create(null); holdBreak = false; });
window.addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});
refreshHotbar();

// ---------- Main loop ----------
let lastT = performance.now(), fpsFrames = 0, fpsTime = 0, fpsShown = 60, hudTimer = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  fpsFrames++; fpsTime += dt;
  if (fpsTime >= 0.5) { fpsShown = Math.round(fpsFrames / fpsTime); fpsFrames = 0; fpsTime = 0; }

  if (locked) update(dt);
  streamChunks(3);

  eyeCur += ((sneakNow ? EYE_SNEAK : EYE) - eyeCur) * Math.min(1, dt * 10);
  camera.position.set(px, py + eyeCur, pz);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');

  fovCur += ((sprintingNow ? 86 : 75) - fovCur) * Math.min(1, dt * 6);
  if (Math.abs(camera.fov - fovCur) > 0.01) { camera.fov = fovCur; camera.updateProjectionMatrix(); }

  updateTarget();
  const eyeIn = getBlock(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)) === WATER;
  under.style.opacity = eyeIn ? '1' : '0';
  renderer.render(scene, camera);

  hudTimer -= dt;
  if (hudTimer <= 0) { hudTimer = 0.2; updateHud(); }
}
streamChunks(24);
requestAnimationFrame(frame);
</script>
</body>
</html>
```
