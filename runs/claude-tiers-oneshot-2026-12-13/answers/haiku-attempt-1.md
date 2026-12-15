```html
<!doctype html>
<!--
OPEN DIMENSION (features beyond the checklist, all in this one file):
- Procedural 16-tile pixel atlas painted at boot from SEED (grass, dirt, stone, sand, log, leaves, water, snow, cactus, coal, iron, bedrock, planks).
- Per-vertex ambient occlusion with quad-diagonal flipping, orientation shading, biome grass and leaf tints.
- Snow line at a fixed altitude, deep oceans, sand beaches, sheet-intersection caves, coal shallow and iron deep.
- Oak trees in forest and plains, spruce in snowy biomes, cacti on desert sand only. Trees are rooted deterministically so they cross chunk seams cleanly.
- 10-minute day/night cycle with sun, moon, stars, drifting clouds, sky-dome gradient, dusk tint, fog matched to the horizon, underwater tint.
- Procedural WebAudio: break, place and footstep sounds plus an ambient drone. M mutes. Audio starts on the first click.
- Break particles in the broken block's color. Hotbar with textured thumbnails. Held-block viewmodel that swaps with the selection.
- Sprint FOV widening, edge-guarded sneak, swimming, fly mode, double-tap W sprint, held-mining cadence.
- Controls panel (H) and pause overlay (Esc or P). HUD shows FPS, integer coordinates, seed, biome and time.
-->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Voxel realm</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#0b1220;font-family:system-ui,-apple-system,sans-serif;user-select:none;-webkit-user-select:none}
canvas{display:block;width:100vw;height:100vh}
#hud{position:fixed;left:12px;top:10px;color:#fff;font:13px/1.45 ui-monospace,Menlo,monospace;text-shadow:1px 1px 0 #000;pointer-events:none;white-space:pre}
#cross{position:fixed;left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;pointer-events:none}
#cross i{position:absolute;background:#fff;mix-blend-mode:difference}
#cross i:nth-child(1){left:7px;top:0;width:2px;height:16px}
#cross i:nth-child(2){top:7px;left:0;width:16px;height:2px}
#hotbar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:5px;pointer-events:none}
.slot{position:relative;width:44px;height:44px;box-sizing:border-box;border:2px solid rgba(255,255,255,.35);border-radius:5px;background-color:rgba(0,0,0,.45);background-size:400% 400%;image-rendering:pixelated;transition:transform .08s}
.slot.sel{border-color:#fff;transform:translateY(-6px);box-shadow:0 0 0 2px rgba(255,255,255,.35)}
.slot b{position:absolute;left:3px;top:1px;font:600 10px ui-monospace,monospace;color:#fff;text-shadow:0 0 3px #000}
#pause{position:fixed;inset:0;background:rgba(8,12,20,.6);display:flex;align-items:center;justify-content:center;cursor:pointer;color:#fff}
#pause .box{background:rgba(0,0,0,.55);padding:22px 28px;border-radius:12px;max-width:560px;line-height:1.7}
#pause h1{margin:0 0 6px;font-size:24px}
#help{position:fixed;right:12px;top:10px;background:rgba(0,0,0,.6);color:#fff;padding:12px 14px;border-radius:10px;font:12px/1.7 system-ui,sans-serif;max-width:320px;pointer-events:none}
kbd{background:#2b2f38;border:1px solid #6a7080;border-bottom-width:2px;border-radius:4px;padding:0 5px;font:12px ui-monospace,monospace;color:#fff}
.hidden{display:none!important}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="cross"><i></i><i></i></div>
<div id="hud"></div>
<div id="hotbar"></div>
<div id="help" class="hidden"></div>
<div id="pause"><div class="box"><h1>Voxel realm</h1><div id="ptext">Click to play.</div><div id="keys" style="margin-top:12px"></div></div></div>
<script type="module">
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";

/* ---------- constants ---------- */
const SEED = 1337;
const WORLD_SEED = (() => { const q = parseInt(new URLSearchParams(location.search).get('seed'), 10); return Number.isFinite(q) ? q : SEED; })();
const S = WORLD_SEED;
const CS = 16, CH = 64, SEA = 22, SNOW = 42, RD = 6;
const HW = 0.3, PH = 1.8, EYE = 1.62, REACH = 5.5, WATER_TOP = 0.86;
const B = { AIR:0, GRASS:1, DIRT:2, STONE:3, SAND:4, LOG:5, LEAVES:6, WATER:7, SNOW:8, CACTUS:9, BEDROCK:10, COAL:11, IRON:12, PLANKS:13 };
const BN = ['Air','Grass','Dirt','Stone','Sand','Log','Leaves','Water','Snow','Cactus','Bedrock','Coal ore','Iron ore','Planks'];
const BIO = { PLAINS:0, DESERT:1, FOREST:2, SNOWY:3 };
const BIO_NAME = ['Plains','Desert','Forest','Snowy'];
const HOTBAR = [B.GRASS, B.DIRT, B.STONE, B.SAND, B.LOG, B.LEAVES, B.PLANKS, B.COAL, B.SNOW];
const TILE_COL = [
  [92,164,70],[120,96,62],[134,96,62],[126,126,126],[222,206,150],[104,78,46],[164,128,76],[46,112,40],
  [46,96,210],[246,249,253],[62,132,52],[74,144,62],[126,126,126],[126,126,126],[38,38,40],[178,136,82]
];
const FACE_V = [
  [[1,0,1],[1,0,0],[1,1,0],[1,1,1]],
  [[0,0,0],[0,0,1],[0,1,1],[0,1,0]],
  [[0,1,1],[1,1,1],[1,1,0],[0,1,0]],
  [[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
  [[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
  [[1,0,0],[0,0,0],[0,1,0],[1,1,0]]
];
const DIRS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const FACE_SHADE = [0.8,0.8,1,0.5,0.65,0.65];
const AO_LIGHT = [0.42,0.6,0.8,1];
const GRASS_TINT = [[1.0,1.12,0.8],[1.25,1.05,0.7],[0.8,1.05,0.72],[1.0,1.08,0.95]];
const LEAF_TINT = [[0.95,1.1,0.7],[1,1,1],[0.72,1.0,0.6],[0.75,0.92,0.78]];
const KEYS_HTML = '<kbd>W A S D</kbd> move &middot; <kbd>Mouse</kbd> look &middot; <kbd>Space</kbd> jump / swim up &middot; <kbd>Shift</kbd> sneak (lower, edge-safe) &middot; <kbd>Q</kbd> or double-tap <kbd>W</kbd> sprint &middot; <kbd>F</kbd> or double-tap <kbd>Space</kbd> fly (Shift descends) &middot; <kbd>Left click</kbd> break (hold to mine) &middot; <kbd>Right click</kbd> place &middot; <kbd>1</kbd>-<kbd>9</kbd> or wheel select &middot; <kbd>Esc</kbd> or <kbd>P</kbd> pause &middot; <kbd>H</kbd> this panel &middot; <kbd>M</kbd> mute';

/* ---------- noise (all seeded from S) ---------- */
function hash(x,z,s){ let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1)^Math.imul(s|0,0x9e3779b1); h=Math.imul(h^(h>>>15),0x85ebca6b); h=Math.imul(h^(h>>>13),0xc2b2ae35); h^=h>>>16; return (h>>>0)/4294967296; }
function hash3(x,y,z,s){ return hash(x+Math.imul(y|0,0x1b873593), z, s); }
const LERP=(a,b,t)=>a+(b-a)*t;
const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
function vnoise(x,z,s){ const xi=Math.floor(x), zi=Math.floor(z), u=sm(0,1,x-xi), v=sm(0,1,z-zi);
  return LERP(LERP(hash(xi,zi,s),hash(xi+1,zi,s),u), LERP(hash(xi,zi+1,s),hash(xi+1,zi+1,s),u), v); }
function vnoise3(x,y,z,s){ const xi=Math.floor(x), yi=Math.floor(y), zi=Math.floor(z);
  const u=sm(0,1,x-xi), v=sm(0,1,y-yi), w=sm(0,1,z-zi); const h=(a,b,c)=>hash3(a,b,c,s);
  const x00=LERP(h(xi,yi,zi),h(xi+1,yi,zi),u), x10=LERP(h(xi,yi+1,zi),h(xi+1,yi+1,zi),u);
  const x01=LERP(h(xi,yi,zi+1),h(xi+1,yi,zi+1),u), x11=LERP(h(xi,yi+1,zi+1),h(xi+1,yi+1,zi+1),u);
  return LERP(LERP(x00,x10,v), LERP(x01,x11,v), w); }
function fbm(x,z,o,s){ let a=1,f=1,sum=0,n=0; for(let i=0;i<o;i++){ sum+=a*vnoise(x*f,z*f,s+i*101); n+=a; a*=0.5; f*=2; } return sum/n; }
function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

/* ---------- terrain ---------- */
function column(x,z){
  const t=fbm(x/150,z/150,2,S+10), hu=fbm(x/150,z/150,2,S+20);
  const cont=fbm(x/190,z/190,3,S+1), hills=fbm(x/44,z/44,4,S+2), bump=vnoise(x/7,z/7,S+3), mt=fbm(x/80,z/80,3,S+4);
  const cold=sm(0.5,0.38,t), dry=sm(0.56,0.68,t)*sm(0.56,0.4,hu), forest=sm(0.5,0.62,hu);
  let bio=BIO.PLAINS;
  if(dry>0.5) bio=BIO.DESERT; else if(cold>0.5) bio=BIO.SNOWY; else if(forest>0.5) bio=BIO.FOREST;
  let h=19+(cont-0.5)*22+(hills-0.5)*(10+20*cold+10*forest)*(1-0.55*dry)+(bump-0.5)*2+Math.max(0,mt-0.48)*(60+60*cold);
  h=Math.max(4,Math.min(54,Math.round(h)));
  return {h,bio};
}
function isCave(x,y,z,h){
  if(y<2||h-y<4) return false;
  const a=vnoise3(x/13,y/9,z/13,S+50)-0.5, b=vnoise3(x/13,y/9,z/13,S+51)-0.5;
  return Math.abs(a)<0.04 && Math.abs(b)<0.04;
}
function genChunk(cx,cz){
  const data=new Uint8Array(CS*CH*CS), bio=new Uint8Array(CS*CS);
  const x0=cx*CS, z0=cz*CS, M=3, W=CS+2*M;
  const hh=new Int32Array(W*W), bb=new Uint8Array(W*W);
  for(let i=0;i<W;i++)for(let j=0;j<W;j++){ const c=column(x0-M+i,z0-M+j); hh[i*W+j]=c.h; bb[i*W+j]=c.bio; }
  for(let lx=0;lx<CS;lx++)for(let lz=0;lz<CS;lz++){
    const x=x0+lx, z=z0+lz, k=(lx+M)*W+lz+M, h=hh[k], bi=bb[k];
    bio[lz*CS+lx]=bi;
    const desert=bi===BIO.DESERT, beach=h<=SEA+2;
    const top=(desert||beach)?B.SAND:(h>=SNOW?B.SNOW:B.GRASS);
    const sub=(desert||beach)?B.SAND:B.DIRT;
    for(let y=0;y<CH;y++){
      let b=B.AIR;
      if(y===0) b=B.BEDROCK;
      else if(y<=h){
        const d=h-y;
        b = d===0?top : d<=3?sub : B.STONE;
        if(b===B.STONE){
          if(isCave(x,y,z,h)) b=B.AIR;
          else if(y>=20 && hash3(x,y,z,S+61)<0.02) b=B.COAL;
          else if(y<20 && hash3(x,y,z,S+62)<0.012) b=B.IRON;
        }
      } else if(y<=SEA) b=B.WATER;
      data[(y*CS+lz)*CS+lx]=b;
    }
  }
  const put=(lx,y,lz,b,force)=>{ if(lx<0||lx>=CS||lz<0||lz>=CS||y<0||y>=CH) return; const i=(y*CS+lz)*CS+lx; if(force||data[i]===B.AIR) data[i]=b; };
  for(let i=0;i<W;i++)for(let j=0;j<W;j++){
    const rx=x0-M+i, rz=z0-M+j, h=hh[i*W+j], bi=bb[i*W+j];
    if(h<=SEA+1 || h>=SNOW-3) continue;
    if(Math.abs(rx)<7 && Math.abs(rz)<7) continue;
    const lx=rx-x0, lz=rz-z0;
    if(bi===BIO.DESERT){
      if(hash(rx,rz,S+80)<0.01){ const n=2+Math.floor(hash(rx,rz,S+81)*3); for(let y=1;y<=n;y++) put(lx,h+y,lz,B.CACTUS,true); }
      continue;
    }
    const p = bi===BIO.FOREST?0.045:bi===BIO.SNOWY?0.022:0.006;
    if(hash(rx,rz,S+70)>=p) continue;
    const trunk=4+Math.floor(hash(rx,rz,S+71)*3), spruce=bi===BIO.SNOWY;
    for(let y=1;y<=trunk;y++) put(lx,h+y,lz,B.LOG,true);
    if(spruce){
      for(let k=2;k<=trunk+1;k++){
        const r = k>=trunk+1 ? 0 : k>=trunk-1 ? 1 : 2;
        for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
          if(r===2 && Math.abs(dx)===2 && Math.abs(dz)===2) continue;
          put(lx+dx,h+k,lz+dz,B.LEAVES,false);
        }
      }
    } else {
      for(let k=trunk-2;k<=trunk+1;k++){
        const r = k>=trunk ? 1 : 2;
        for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
          if(Math.abs(dx)===r && Math.abs(dz)===r && (r===2 || k===trunk+1)) continue;
          put(lx+dx,h+k,lz+dz,B.LEAVES,false);
        }
      }
    }
  }
  return {data,bio};
}

/* ---------- world storage ---------- */
const chunks=new Map();
const ckey=(cx,cz)=>(cx+32768)*65536+(cz+32768);
function getChunk(cx,cz){
  const k=ckey(cx,cz); let c=chunks.get(k);
  if(!c){ const g=genChunk(cx,cz); c={cx,cz,data:g.data,bio:g.bio,mesh:null,wmesh:null,dirty:true,mod:false}; chunks.set(k,c); }
  return c;
}
function getBlock(x,y,z){
  if(y<0||y>=CH) return 0;
  const cx=Math.floor(x/CS), cz=Math.floor(z/CS);
  return getChunk(cx,cz).data[(y*CS+(z-cz*CS))*CS+(x-cx*CS)];
}
function markDirty(cx,cz){ const c=chunks.get(ckey(cx,cz)); if(c) c.dirty=true; }
function setBlock(x,y,z,b){
  if(y<0||y>=CH) return;
  const cx=Math.floor(x/CS), cz=Math.floor(z/CS), lx=x-cx*CS, lz=z-cz*CS;
  const c=getChunk(cx,cz);
  c.data[(y*CS+lz)*CS+lx]=b; c.mod=true; c.dirty=true;
  if(lx===0) markDirty(cx-1,cz); if(lx===CS-1) markDirty(cx+1,cz);
  if(lz===0) markDirty(cx,cz-1); if(lz===CS-1) markDirty(cx,cz+1);
}
const solid=(x,y,z)=>{ const b=getBlock(x,y,z); return b!==0 && b!==B.WATER; };

/* ---------- atlas ---------- */
function buildAtlas(){
  const cv=document.createElement('canvas'); cv.width=cv.height=64;
  const g=cv.getContext('2d'), im=g.createImageData(64,64), d=im.data, R=mulberry(S+7);
  for(let t=0;t<16;t++){
    const ox=(t&3)*16, oy=(t>>2)*16;
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const r=R(); let c=TILE_COL[t], k=0.84+0.32*r;
      switch(t){
        case 1: if(y<4){ c=TILE_COL[0]; k=0.9+0.2*r; } break;
        case 3: if(r<0.05) k=0.6; break;
        case 5: k=(x%4===0)?0.7+0.1*r:0.92; break;
        case 6: k=((x+y)%6===0)?0.75:0.95+0.1*r; break;
        case 7: if(r<0.2){ c=[24,62,22]; k=0.8; } break;
        case 8: k=0.9+0.12*r+(((x+2*y)%7===0)?0.14:0); break;
        case 10: k=(x%4===0)?0.78:0.96+0.08*r; break;
        case 12: if(r<0.22){ c=[24,24,26]; k=1; } break;
        case 13: if(r<0.18){ c=[220,168,128]; k=1; } break;
        case 14: k=0.45+0.7*r; break;
        case 15: k=(y%4===0)?0.72:0.94+0.12*r; break;
      }
      const i=((oy+y)*64+(ox+x))*4;
      d[i]=c[0]*k; d[i+1]=c[1]*k; d[i+2]=c[2]*k; d[i+3]=255;
    }
  }
  g.putImageData(im,0,0);
  const tex=new THREE.CanvasTexture(cv);
  tex.magFilter=THREE.NearestFilter; tex.minFilter=THREE.NearestFilter; tex.generateMipmaps=false;
  tex.colorSpace=THREE.SRGBColorSpace;
  return {cv,tex};
}
const {cv:atlasCv, tex:atlas}=buildAtlas();
function tileFor(b,f){
  switch(b){
    case B.GRASS: return f===2?0:f===3?2:1;
    case B.DIRT: return 2;
    case B.STONE: return 3;
    case B.SAND: return 4;
    case B.LOG: return (f===2||f===3)?6:5;
    case B.LEAVES: return 7;
    case B.WATER: return 8;
    case B.SNOW: return 9;
    case B.CACTUS: return (f===2||f===3)?11:10;
    case B.BEDROCK: return 14;
    case B.COAL: return 12;
    case B.IRON: return 13;
    case B.PLANKS: return 15;
  }
  return 3;
}
function tileUV(t){ const c=t&3, r=t>>2; return [(c*16+0.05)/64,(c*16+15.95)/64,1-(r*16+15.95)/64,1-(r*16+0.05)/64]; }

/* ---------- renderer / scene ---------- */
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.setSize(innerWidth,innerHeight,false);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,0.05,520);
camera.rotation.order='YXZ';
scene.fog=new THREE.Fog(0x9fd6ff,28,105);
scene.add(camera);
addEventListener('resize',()=>{ renderer.setSize(innerWidth,innerHeight,false); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); });

const opaqueMat=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true});
const waterMat=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true,transparent:true,opacity:0.7,depthWrite:false,side:THREE.DoubleSide});

/* sky dome, stars, sun, moon, clouds */
const skyGeo=new THREE.SphereGeometry(400,24,12);
const skyCol=new Float32Array(skyGeo.attributes.position.count*3);
skyGeo.setAttribute('color',new THREE.BufferAttribute(skyCol,3));
const sky=new THREE.Mesh(skyGeo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));
sky.renderOrder=-1; scene.add(sky);
const starGeo=new THREE.BufferGeometry(), starPos=[], SR=mulberry(S+99);
for(let i=0;i<900;i++){ const phi=SR()*Math.PI*0.48+0.02, th=SR()*Math.PI*2; starPos.push(Math.cos(th)*Math.cos(phi)*380, Math.sin(phi)*380, Math.sin(th)*Math.cos(phi)*380); }
starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));
scene.add(stars);
function discTex(c0,c1){ const cv=document.createElement('canvas'); cv.width=cv.height=128; const g=cv.getContext('2d'); const gr=g.createRadialGradient(64,64,4,64,64,64); gr.addColorStop(0,c0); gr.addColorStop(0.5,c1); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); return new THREE.CanvasTexture(cv); }
const sunMat=new THREE.MeshBasicMaterial({map:discTex('#fffbe0','#ffe79a'),transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide});
const moonMat=new THREE.MeshBasicMaterial({map:discTex('#ffffff','#cfe0ff'),transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide});
const sunMesh=new THREE.Mesh(new THREE.PlaneGeometry(90,90),sunMat), moonMesh=new THREE.Mesh(new THREE.PlaneGeometry(64,64),moonMat);
scene.add(sunMesh,moonMesh);
const CLOUD_SIZE=1200, CLOUD_TILE=96;
const cvc=document.createElement('canvas'); cvc.width=cvc.height=128;
{ const cg=cvc.getContext('2d'), CR=mulberry(S+5);
  for(let i=0;i<40;i++){ const x=CR()*128, y=CR()*128, r=8+CR()*16;
    for(const ox of [-128,0,128]) for(const oy of [-128,0,128]){
      const gr=cg.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);
      gr.addColorStop(0,'rgba(255,255,255,0.9)'); gr.addColorStop(1,'rgba(255,255,255,0)');
      cg.fillStyle=gr; cg.beginPath(); cg.arc(x+ox,y+oy,r,0,Math.PI*2); cg.fill(); } } }
const cloudTex=new THREE.CanvasTexture(cvc);
cloudTex.wrapS=cloudTex.wrapT=THREE.RepeatWrapping;
cloudTex.repeat.set(CLOUD_SIZE/CLOUD_TILE,CLOUD_SIZE/CLOUD_TILE);
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(CLOUD_SIZE,CLOUD_SIZE),new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide}));
clouds.rotation.x=-Math.PI/2; scene.add(clouds);

/* highlight, hand, particles */
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004,1.004,1.004)),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.9}));
hl.visible=false; scene.add(hl);
const handMats={};
function handMat(b){
  if(handMats[b]) return handMats[b];
  const t=tileFor(b,1), tex=atlas.clone();
  tex.repeat.set(0.25,0.25); tex.offset.set((t&3)/4, 1-((t>>2)+1)/4); tex.needsUpdate=true;
  return (handMats[b]=new THREE.MeshBasicMaterial({map:tex}));
}
const hand=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.26,0.26),handMat(HOTBAR[0]));
hand.position.set(0.42,-0.38,-0.7); camera.add(hand);
const parts=[], pGeo=new THREE.BoxGeometry(0.13,0.13,0.13), pMats={};
function burst(b,x,y,z){
  const col=TILE_COL[tileFor(b,2)];
  let m=pMats[b]; if(!m) m=pMats[b]=new THREE.MeshBasicMaterial({color:new THREE.Color(col[0]/255,col[1]/255,col[2]/255)});
  for(let i=0;i<14;i++){
    const mesh=new THREE.Mesh(pGeo,m);
    mesh.position.set(x+0.5+(Math.random()-0.5)*0.8, y+0.5+(Math.random()-0.5)*0.8, z+0.5+(Math.random()-0.5)*0.8);
    scene.add(mesh);
    parts.push({mesh,vx:(Math.random()-0.5)*3,vy:1+Math.random()*3,vz:(Math.random()-0.5)*3,life:0.9+Math.random()*0.5});
  }
}
function updateParticles(dt){
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i]; p.life-=dt; p.vy-=18*dt;
    p.mesh.position.x+=p.vx*dt; p.mesh.position.y+=p.vy*dt; p.mesh.position.z+=p.vz*dt;
    p.mesh.rotation.x+=dt*4; p.mesh.rotation.y+=dt*3;
    p.mesh.scale.setScalar(Math.max(0.2,Math.min(1,p.life*2)));
    if(p.life<=0){ scene.remove(p.mesh); parts.splice(i,1); }
  }
}

/* ---------- meshing ---------- */
function newBuf(){ return {p:[],u:[],c:[],i:[]}; }
function makeGeo(a){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(a.u,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));
  g.setIndex(a.i);
  return g;
}
function tintFor(b,bio){ return b===B.GRASS?GRASS_TINT[bio]:b===B.LEAVES?LEAF_TINT[bio]:[1,1,1]; }
function buildMesh(c){
  const O=newBuf(), W=newBuf();
  const bx=c.cx*CS, bz=c.cz*CS;
  for(let y=0;y<CH;y++)for(let lz=0;lz<CS;lz++)for(let lx=0;lx<CS;lx++){
    const b=c.data[(y*CS+lz)*CS+lx]; if(!b) continue;
    const x=bx+lx, z=bz+lz, isW=b===B.WATER, out=isW?W:O, bio=c.bio[lz*CS+lx];
    for(let f=0;f<6;f++){
      const nx=DIRS[f][0], ny=DIRS[f][1], nz=DIRS[f][2];
      const nb=getBlock(x+nx,y+ny,z+nz);
      if(isW ? nb!==0 : (nb!==0 && nb!==B.WATER)) continue;
      const ax=f>>1, t1=(ax+1)%3, t2=(ax+2)%3;
      const uv=tileUV(tileFor(b,f)), tint=tintFor(b,bio);
      const ao=[3,3,3,3];
      if(!isW){
        for(let v=0;v<4;v++){
          const q=FACE_V[f][v];
          const ea=[0,0,0], eb=[0,0,0];
          ea[t1]=q[t1]?1:-1; eb[t2]=q[t2]?1:-1;
          const px=x+nx, py=y+ny, pz=z+nz;
          const s1=solid(px+ea[0],py+ea[1],pz+ea[2]);
          const s2=solid(px+eb[0],py+eb[1],pz+eb[2]);
          const sc=solid(px+ea[0]+eb[0],py+ea[1]+eb[1],pz+ea[2]+eb[2]);
          ao[v]=(s1&&s2)?0:3-((s1?1:0)+(s2?1:0)+(sc?1:0));
        }
      }
      const base=out.p.length/3;
      for(let v=0;v<4;v++){
        const q=FACE_V[f][v];
        const uu=ax===0?q[2]:q[0];
        const vv=ax===1?q[2]:q[1];
        const top=isW && q[1]===1;
        out.p.push(x+q[0], y+(top?WATER_TOP:q[1]), z+q[2]);
        out.u.push(uv[0]+(uv[1]-uv[0])*uu, uv[2]+(uv[3]-uv[2])*vv);
        const sh=FACE_SHADE[f]*(isW?1:AO_LIGHT[ao[v]]);
        out.c.push(tint[0]*sh, tint[1]*sh, tint[2]*sh);
      }
      if(ao[0]+ao[2]>ao[1]+ao[3]) out.i.push(base+1,base+2,base+3, base+1,base+3,base);
      else out.i.push(base,base+1,base+2, base,base+2,base+3);
    }
  }
  if(c.mesh){ scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh=null; }
  if(c.wmesh){ scene.remove(c.wmesh); c.wmesh.geometry.dispose(); c.wmesh=null; }
  if(O.i.length){ c.mesh=new THREE.Mesh(makeGeo(O),opaqueMat); scene.add(c.mesh); }
  if(W.i.length){ c.wmesh=new THREE.Mesh(makeGeo(W),waterMat); c.wmesh.renderOrder=2; scene.add(c.wmesh); }
  c.dirty=false;
}

/* ---------- streaming ---------- */
const offs=[];
for(let dx=-RD;dx<=RD;dx++)for(let dz=-RD;dz<=RD;dz++) if(dx*dx+dz*dz<=RD*RD+1) offs.push([dx,dz]);
offs.sort((a,b)=>(a[0]*a[0]+a[1]*a[1])-(b[0]*b[0]+b[1]*b[1]));
let pcx=0, pcz=0, frameNo=0;
function stream(budgetMs){
  const t0=performance.now();
  for(const [dx,dz] of offs){
    if(performance.now()-t0>budgetMs) break;
    const c=getChunk(pcx+dx,pcz+dz);
    if(c.dirty) buildMesh(c);
  }
}
function unloadFar(){
  const lim=(RD+2)*(RD+2);
  for(const [k,c] of chunks){
    const dx=c.cx-pcx, dz=c.cz-pcz;
    if(dx*dx+dz*dz<=lim) continue;
    if(c.mesh){ scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh=null; }
    if(c.wmesh){ scene.remove(c.wmesh); c.wmesh.geometry.dispose(); c.wmesh=null; }
    if(c.mod) c.dirty=true; else chunks.delete(k);
  }
}

/* ---------- audio ---------- */
let actx=null, master=null, muted=false;
function audioInit(){
  if(actx){ if(actx.state==='suspended') actx.resume(); return; }
  try{
    actx=new (window.AudioContext||window.webkitAudioContext)();
    master=actx.createGain(); master.gain.value=muted?0:0.5; master.connect(actx.destination);
    const o1=actx.createOscillator(), o2=actx.createOscillator(), g=actx.createGain(), lfo=actx.createOscillator(), lg=actx.createGain();
    o1.type='sine'; o1.frequency.value=55; o2.type='triangle'; o2.frequency.value=82.4;
    g.gain.value=0.035; lfo.frequency.value=0.07; lg.gain.value=0.02;
    lfo.connect(lg); lg.connect(g.gain); o1.connect(g); o2.connect(g); g.connect(master);
    o1.start(); o2.start(); lfo.start();
  }catch(e){ actx=null; }
}
function noise(dur,freq,vol){
  if(!actx||muted) return;
  const n=Math.floor(actx.sampleRate*dur), buf=actx.createBuffer(1,n,actx.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  const s=actx.createBufferSource(); s.buffer=buf;
  const f=actx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=freq;
  const g=actx.createGain(); g.gain.value=vol;
  s.connect(f); f.connect(g); g.connect(master); s.start();
}
function tone(freq,dur,vol){
  if(!actx||muted) return;
  const o=actx.createOscillator(), g=actx.createGain(), t=actx.currentTime;
  o.type='triangle'; o.frequency.value=freq;
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(master); o.start(); o.stop(t+dur+0.02);
}
const sfx={ brk:()=>noise(0.14,1400,0.5), place:()=>tone(520,0.09,0.25), step:()=>noise(0.05,700,0.12) };

/* ---------- player ---------- */
const keys={};
const down=(...c)=>c.some(k=>keys[k]);
let locked=false, started=false, slot=0, mouseHeld=false, holdT=0, dtapSprint=false, lastWTap=0, lastSpaceTap=0, helpOn=false;
let dayT=0.3, cloudDrift=0, last=performance.now(), fpsN=0, fpsT=performance.now(), fps=60, hudLast=0;
const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,onGround:false,fly:false,sprint:false,lowered:0,bob:0,stepAcc:0};
const pauseEl=document.getElementById('pause'), ptext=document.getElementById('ptext');
const helpEl=document.getElementById('help'), hudEl=document.getElementById('hud');
document.getElementById('keys').innerHTML=KEYS_HTML;
helpEl.innerHTML=KEYS_HTML;

function collides(x,y,z){
  const x0=Math.floor(x-HW), x1=Math.floor(x+HW-1e-4), y0=Math.floor(y), y1=Math.floor(y+PH-1e-4), z0=Math.floor(z-HW), z1=Math.floor(z+HW-1e-4);
  for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++)for(let zz=z0;zz<=z1;zz++){
    const b=getBlock(xx,yy,zz); if(b!==0 && b!==B.WATER) return true;
  }
  return false;
}
function moveAxis(axis,d,guard){
  if(d===0) return;
  const n=Math.max(1,Math.ceil(Math.abs(d)/0.2)), s=d/n;
  for(let i=0;i<n;i++){
    const nx=P.x+(axis===0?s:0), ny=P.y+(axis===1?s:0), nz=P.z+(axis===2?s:0);
    if(collides(nx,ny,nz) || (guard && P.onGround && !collides(nx,ny-0.25,nz))){
      if(axis===1) P.vy=0;
      return;
    }
    P.x=nx; P.y=ny; P.z=nz;
  }
}
function overlapsPlayer(x,y,z){
  return P.x-HW<x+1 && P.x+HW>x && P.y<y+1 && P.y+PH>y && P.z-HW<z+1 && P.z+HW>z;
}
function simulate(dt){
  const shift=down('ShiftLeft','ShiftRight');
  const sneak=shift && !P.fly;
  const fwd=(down('KeyW')?1:0)-(down('KeyS')?1:0), str=(down('KeyD')?1:0)-(down('KeyA')?1:0);
  P.sprint = fwd>0 && !sneak && (down('KeyQ') || dtapSprint);
  const fx=Math.floor(P.x), fz=Math.floor(P.z);
  const inWater = getBlock(fx,Math.floor(P.y+0.4),fz)===B.WATER || getBlock(fx,Math.floor(P.y+1.2),fz)===B.WATER;
  let speed = sneak?1.3:(P.sprint?6.2:4.3);
  if(inWater) speed*=0.55;
  const sy=Math.sin(P.yaw), cy=Math.cos(P.yaw);
  let dx=-sy*fwd+cy*str, dz=-cy*fwd-sy*str;
  const len=Math.hypot(dx,dz);
  if(len>1e-6){ dx/=len; dz/=len; } else { dx=0; dz=0; }
  const k=Math.min(1,dt*((P.onGround||P.fly)?14:4));
  P.vx+=(dx*speed-P.vx)*k; P.vz+=(dz*speed-P.vz)*k;
  if(P.fly){
    const tv=(down('Space')?7:0)-(shift?7:0);
    P.vy+=(tv-P.vy)*Math.min(1,dt*10);
  } else if(inWater){
    if(down('Space')) P.vy=Math.min(P.vy+30*dt,3);
    else P.vy+=(-2-P.vy)*Math.min(1,dt*4);
  } else {
    P.vy=Math.max(P.vy-32*dt,-54);
    if(down('Space') && P.onGround) P.vy=9;
  }
  moveAxis(0,P.vx*dt,sneak);
  moveAxis(2,P.vz*dt,sneak);
  moveAxis(1,P.vy*dt,false);
  P.onGround = !P.fly && collides(P.x,P.y-0.03,P.z);
  if(P.onGround && P.vy<0) P.vy=0;
  const hs=Math.hypot(P.vx,P.vz);
  if(P.onGround && !P.fly && hs>1){ P.stepAcc+=hs*dt; if(P.stepAcc>2.1){ P.stepAcc=0; sfx.step(); } }
  P.bob+=hs*dt*0.5;
}

/* ---------- targeting, breaking, placing ---------- */
let target=null;
function raycast(){
  const ox=camera.position.x, oy=camera.position.y, oz=camera.position.z;
  const cp=Math.cos(P.pitch);
  const dx=-Math.sin(P.yaw)*cp, dy=Math.sin(P.pitch), dz=-Math.cos(P.yaw)*cp;
  let x=Math.floor(ox), y=Math.floor(oy), z=Math.floor(oz);
  const sx=dx>0?1:-1, sYy=dy>0?1:-1, sz=dz>0?1:-1;
  const tdx=dx!==0?Math.abs(1/dx):Infinity, tdy=dy!==0?Math.abs(1/dy):Infinity, tdz=dz!==0?Math.abs(1/dz):Infinity;
  let tmx=dx>0?(x+1-ox)*tdx:dx<0?(ox-x)*tdx:Infinity;
  let tmy=dy>0?(y+1-oy)*tdy:dy<0?(oy-y)*tdy:Infinity;
  let tmz=dz>0?(z+1-oz)*tdz:dz<0?(oz-z)*tdz:Infinity;
  let nx=0, ny=0, nz=0;
  for(let i=0;i<80;i++){
    const b=getBlock(x,y,z);
    if(b!==0 && b!==B.WATER) return {x,y,z,nx,ny,nz};
    if(tmx<tmy && tmx<tmz){ if(tmx>REACH) break; tmx+=tdx; x+=sx; nx=-sx; ny=0; nz=0; }
    else if(tmy<tmz){ if(tmy>REACH) break; tmy+=tdy; y+=sYy; ny=-sYy; nx=0; nz=0; }
    else { if(tmz>REACH) break; tmz+=tdz; z+=sz; nz=-sz; nx=0; ny=0; }
  }
  return null;
}
function breakTarget(){
  if(!target) return;
  const b=getBlock(target.x,target.y,target.z);
  if(b===0 || b===B.BEDROCK) return;
  setBlock(target.x,target.y,target.z,0);
  burst(b,target.x,target.y,target.z);
  sfx.brk();
}
function placeTarget(){
  if(!target) return;
  const x=target.x+target.nx, y=target.y+target.ny, z=target.z+target.nz;
  if(y<0||y>=CH) return;
  const cur=getBlock(x,y,z);
  if(cur!==0 && cur!==B.WATER) return;
  if(overlapsPlayer(x,y,z)) return;
  setBlock(x,y,z,HOTBAR[slot]);
  sfx.place();
}

/* ---------- UI ---------- */
const hotEl=document.getElementById('hotbar');
const atlasURL=atlasCv.toDataURL();
const slotEls=HOTBAR.map((b,i)=>{
  const d=document.createElement('div'); d.className='slot';
  const t=tileFor(b,2);
  d.style.backgroundImage=`url(${atlasURL})`;
  d.style.backgroundPosition=`${((t&3)*100/3).toFixed(2)}% ${((t>>2)*100/3).toFixed(2)}%`;
  d.innerHTML=`<b>${i+1}</b>`;
  hotEl.appendChild(d); return d;
});
function updateHotbar(){
  slotEls.forEach((el,i)=>el.classList.toggle('sel',i===slot));
  hand.material=handMat(HOTBAR[slot]);
}
function lockPointer(){
  try{ const r=renderer.domElement.requestPointerLock(); if(r&&r.catch) r.catch(()=>{}); }catch(e){}
  audioInit();
}
document.addEventListener('pointerlockchange',()=>{
  locked = document.pointerLockElement===renderer.domElement;
  if(locked){ started=true; last=performance.now(); pauseEl.classList.add('hidden'); }
  else {
    pauseEl.classList.remove('hidden');
    ptext.textContent = started ? 'Paused. Click to resume.' : 'Click to play.';
    mouseHeld=false; for(const k in keys) delete keys[k];
  }
});
document.addEventListener('mousemove',e=>{
  if(!locked) return;
  P.yaw-=e.movementX*0.0022;
  P.pitch-=e.movementY*0.0022;
  const lim=Math.PI/2-0.01;
  P.pitch=Math.max(-lim,Math.min(lim,P.pitch));
});
document.addEventListener('mousedown',e=>{
  if(!locked){ lockPointer(); return; }
  if(e.button===0){ breakTarget(); mouseHeld=true; holdT=0; }
  else if(e.button===2){ placeTarget(); }
});
document.addEventListener('mouseup',e=>{ if(e.button===0) mouseHeld=false; });
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('wheel',e=>{
  e.preventDefault();
  if(!locked) return;
  slot=(slot+(e.deltaY>0?1:-1)+HOTBAR.length)%HOTBAR.length;
  updateHotbar();
},{passive:false});
addEventListener('keydown',e=>{
  if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(e.repeat){ keys[e.code]=true; return; }
  keys[e.code]=true;
  if(/^Digit[1-9]$/.test(e.code)){ slot=+e.code[5]-1; updateHotbar(); }
  const now=performance.now();
  if(e.code==='KeyW'){ if(now-lastWTap<300) dtapSprint=true; lastWTap=now; }
  if(e.code==='Space'){ if(now-lastSpaceTap<300){ P.fly=!P.fly; P.vy=0; } lastSpaceTap=now; }
  if(e.code==='KeyF'){ P.fly=!P.fly; P.vy=0; }
  if(e.code==='KeyH'){ helpOn=!helpOn; helpEl.classList.toggle('hidden',!helpOn); }
  if(e.code==='KeyM'){ muted=!muted; if(master) master.gain.value=muted?0:0.5; }
  if(e.code==='KeyP' && locked) document.exitPointerLock();
});
addEventListener('keyup',e=>{ keys[e.code]=false; if(e.code==='KeyW') dtapSprint=false; });
addEventListener('blur',()=>{ for(const k in keys) delete keys[k]; mouseHeld=false; dtapSprint=false; });

/* ---------- per-frame ---------- */
const sunV=new THREE.Vector3();
const skyTmp={zr:0,zg:0,zb:0};
function updateCamera(dt){
  const sneak=down('ShiftLeft','ShiftRight') && !P.fly;
  P.lowered+=((sneak?0.4:0)-P.lowered)*Math.min(1,dt*10);
  camera.position.set(P.x, P.y+EYE-P.lowered, P.z);
  camera.rotation.set(P.pitch,P.yaw,0);
  const tf=P.sprint?92:75;
  camera.fov+=(tf-camera.fov)*Math.min(1,dt*4);
  camera.updateProjectionMatrix();
  const hs=Math.hypot(P.vx,P.vz);
  hand.position.set(0.42, -0.38+0.012*Math.sin(P.bob*6)*Math.min(1,hs/4), -0.7);
}
function updateEnv(){
  const mix=(a,b,t)=>a+(b-a)*t;
  const a=2*Math.PI*dayT;
  sunV.set(Math.sin(a)*0.9, Math.cos(a), 0.35*Math.sin(a)).normalize();
  const day=sm(-0.12,0.25,sunV.y), dusk=Math.exp(-Math.pow(sunV.y/0.22,2));
  const zr=mix(0.02,0.34,day), zg=mix(0.03,0.58,day), zb=mix(0.09,0.95,day);
  let hr=mix(0.06,0.68,day), hg=mix(0.08,0.84,day), hb=mix(0.16,1.0,day);
  hr=mix(hr,1.0,dusk*0.8); hg=mix(hg,0.55,dusk*0.8); hb=mix(hb,0.3,dusk*0.8);
  const cam=camera.position;
  const under=getBlock(Math.floor(cam.x),Math.floor(cam.y),Math.floor(cam.z))===B.WATER;
  if(under){ scene.fog.color.setRGB(0.05,0.25,0.5); scene.fog.near=1; scene.fog.far=20; }
  else { scene.fog.color.setRGB(hr,hg,hb); scene.fog.near=28; scene.fog.far=105; }
  sky.position.copy(cam);
  const pos=skyGeo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const yy=pos.getY(i)/400, t=Math.pow(Math.max(0,yy),0.55);
    skyCol[i*3]=mix(hr,zr,t); skyCol[i*3+1]=mix(hg,zg,t); skyCol[i*3+2]=mix(hb,zb,t);
  }
  skyGeo.attributes.color.needsUpdate=true;
  const dim=0.32+0.68*day, warm=dusk*0.25;
  opaqueMat.color.setRGB(dim+warm,dim+warm*0.5,dim);
  waterMat.color.setRGB(dim*0.9,dim*0.95,dim*1.05);
  for(const k in handMats) handMats[k].color.setRGB(dim,dim,dim);
  sunMesh.position.copy(cam).addScaledVector(sunV,380); sunMesh.lookAt(cam);
  moonMesh.position.copy(cam).addScaledVector(sunV,-380); moonMesh.lookAt(cam);
  sunMesh.visible=sunV.y>-0.1; moonMesh.visible=sunV.y<0.1;
  stars.position.copy(cam); stars.material.opacity=Math.max(0,(1-day)*0.9);
  clouds.position.set(cam.x,120,cam.z);
  cloudTex.offset.set((cam.x-600)/CLOUD_TILE+cloudDrift, -(cam.z+600)/CLOUD_TILE+cloudDrift*0.3);
  clouds.material.color.setRGB(mix(0.35,1,day)+dusk*0.3, mix(0.4,1,day), mix(0.5,1,day));
}
function update(dt){
  dayT=(dayT+dt/600)%1;
  cloudDrift+=dt*0.6;
  simulate(dt);
  target = locked ? raycast() : null;
  if(target){ hl.visible=true; hl.position.set(target.x+0.5,target.y+0.5,target.z+0.5); }
  else hl.visible=false;
  if(mouseHeld && locked){ holdT+=dt; if(holdT>=0.3){ holdT=0; breakTarget(); } }
  updateParticles(dt);
}
function frame(now){
  requestAnimationFrame(frame);
  const dt=locked?Math.min(0.05,(now-last)/1000):0;
  last=now;
  fpsN++; if(now-fpsT>500){ fps=Math.round(fpsN*1000/(now-fpsT)); fpsN=0; fpsT=now; }
  if(dt>0) update(dt);
  pcx=Math.floor(P.x/CS); pcz=Math.floor(P.z/CS);
  stream(6);
  if(++frameNo%45===0) unloadFar();
  updateCamera(dt);
  updateEnv();
  renderer.render(scene,camera);
  if(now-hudLast>250){
    hudLast=now;
    const bi=column(Math.floor(P.x),Math.floor(P.z)).bio;
    const tod=dayT*24, hh=Math.floor(tod), mm=Math.floor((tod-hh)*60);
    hudEl.textContent=`FPS ${fps}\nX ${Math.floor(P.x)}  Y ${Math.floor(P.y)}  Z ${Math.floor(P.z)}\nSeed ${WORLD_SEED}  |  ${BIO_NAME[bi]}  |  ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}\nBlock: ${BN[HOTBAR[slot]]}${P.fly?'  FLY':''}${P.sprint?'  SPRINT':''}${locked?'':'  PAUSED'}`;
  }
}

/* ---------- spawn and start ---------- */
(function spawn(){
  for(let r=0;r<60;r++) for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++){
    if(Math.max(Math.abs(x),Math.abs(z))!==r) continue;
    const c=column(x,z);
    if(c.h>SEA+2 && c.h<SNOW-4 && [1,2,3].every(k=>getBlock(x,c.h+k,z)===0)){
      P.x=x+0.5; P.z=z+0.5; P.y=c.h+1; return;
    }
  }
  P.x=0.5; P.z=0.5; P.y=40;
})();
pcx=Math.floor(P.x/CS); pcz=Math.floor(P.z/CS);
for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++) buildMesh(getChunk(pcx+dx,pcz+dz));
updateHotbar();
ptext.textContent='Click to play.';
last=performance.now();
requestAnimationFrame(frame);
</script>
</body>
</html>
```
