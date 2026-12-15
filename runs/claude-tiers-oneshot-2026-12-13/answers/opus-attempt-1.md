```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<script>const SEED=1337;</script>
<!--
VOXELCRAFT - extra features beyond the checklist (open dimension):
 - Gradient sky dome whose horizon always equals the fog color, warm dawn/dusk glow around the sun, square sun and moon, rotating starfield
 - Sky-occlusion shading: cave interiors, overhang undersides and the ground under tree canopies are darker; per-corner ambient occlusion
 - Biome grass/leaf tints blended continuously from temperature and moisture (no hard color borders)
 - Winding rivers cut down to sea level, deep oceans, cave mouths, 3D-noise overhangs on mountains, coal shallow, iron deeper, bedrock floor
 - Procedural WebAudio: per-material break/place sounds, footsteps by surface, splash, wind ambience, daytime bird chirps (M mutes)
 - Held-block viewmodel with swing and walk bob, translucent ghost preview of the next placement, colored break particles
 - Sprint FOV kick, sneak (lower camera, edge guard), flying, swimming, underwater tint/fog, animated water texture, drifting clouds
 - Seed shown in HUD, settable via ?seed= or the box on the pause screen
-->
<title>Voxelcraft</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:system-ui,sans-serif;user-select:none}
canvas{display:block}
#hud{position:fixed;left:8px;top:8px;color:#fff;font:13px/1.45 monospace;text-shadow:1px 1px 0 #000;white-space:pre;pointer-events:none;background:rgba(0,0,0,.25);padding:4px 7px;border-radius:4px}
#cross{position:fixed;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;pointer-events:none}
#cross:before,#cross:after{content:'';position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.75)}
#cross:before{left:9px;top:0;width:2px;height:20px}#cross:after{top:9px;left:0;height:2px;width:20px}
#uw{position:fixed;inset:0;background:rgba(20,60,170,.35);display:none;pointer-events:none}
#hb{position:fixed;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:4px;background:rgba(0,0,0,.45);border-radius:6px;pointer-events:none}
.sl{width:46px;height:46px;border:2px solid rgba(255,255,255,.25);border-radius:4px;position:relative;display:flex;align-items:center;justify-content:center}
.sl.on{border-color:#fff;box-shadow:0 0 8px #fff;transform:translateY(-3px)}
.sl span{position:absolute;left:3px;top:1px;font:10px monospace;color:#ddd;text-shadow:1px 1px 0 #000}
#bn{position:fixed;bottom:72px;left:50%;transform:translateX(-50%);color:#fff;font:15px monospace;text-shadow:1px 1px 0 #000;opacity:0;transition:opacity .4s;pointer-events:none}
#help{position:fixed;right:8px;top:8px;color:#fff;font:12px/1.5 monospace;background:rgba(0,0,0,.45);padding:6px 10px;border-radius:4px;white-space:pre;pointer-events:none;display:none}
#ov{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;cursor:pointer}
.pn{background:rgba(20,24,32,.92);color:#eee;padding:22px 30px;border-radius:10px;max-width:520px;box-shadow:0 10px 40px #000}
.pn h1{margin:0 0 4px;font:bold 34px monospace;letter-spacing:3px;color:#8fd16a}.pn h1 b{color:#c9a56b}
#st{font-size:18px;color:#ffd866;margin:6px 0 12px}
.pn table{border-collapse:collapse;font:13px monospace;width:100%}.pn td{padding:2px 6px}.pn td:first-child{color:#9cf;white-space:nowrap}
.sd{margin-top:12px;font:13px monospace}.sd input{width:90px;background:#111;color:#fff;border:1px solid #555;padding:3px}.sd button{padding:3px 8px}
</style></head>
<body>
<div id="hud"></div><div id="cross"></div><div id="uw"></div><div id="bn"></div><div id="hb"></div>
<div id="help">WASD move   Mouse look
Space jump / swim up
Shift sneak (fly: down)
R or double-tap W sprint
F or double-tap Space fly
LMB break (hold)  RMB place
1-9 / wheel  select block
T skip time  M mute
H hide help  Esc pause</div>
<div id="ov"><div class="pn"><h1>VOXEL<b>CRAFT</b></h1><div id="st">Click to play</div>
<table>
<tr><td>Mouse</td><td>Look around</td></tr>
<tr><td>W A S D</td><td>Move (camera-relative)</td></tr>
<tr><td>Space</td><td>Jump / swim up / fly up</td></tr>
<tr><td>Shift</td><td>Sneak (no falling off edges) / fly down</td></tr>
<tr><td>R or W W</td><td>Sprint (hold R or double-tap W)</td></tr>
<tr><td>F or Space Space</td><td>Toggle flying</td></tr>
<tr><td>Left click</td><td>Break block (hold to keep mining)</td></tr>
<tr><td>Right click</td><td>Place selected block</td></tr>
<tr><td>1-9 / Wheel</td><td>Select hotbar slot</td></tr>
<tr><td>T</td><td>Skip time forward (3 hours)</td></tr>
<tr><td>M</td><td>Mute / unmute sound</td></tr>
<tr><td>H</td><td>Show / hide controls in game</td></tr>
<tr><td>Esc</td><td>Pause (this screen)</td></tr>
</table>
<div class="sd">Seed: <b id="sdv"></b> &nbsp; <input id="sdi" placeholder="new seed"> <button id="sdb">Go</button></div></div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
"use strict";
// ---------- seed & noise ----------
function hashStr(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h|0;}
const QS=new URLSearchParams(location.search),QSEED=QS.get('seed');
const WSEED=QSEED!==null&&QSEED!==''?(isNaN(+QSEED)?hashStr(QSEED):(+QSEED|0)):SEED;
const SEEDH=Math.imul(WSEED^0x5bd1e995,0x9E3779B1)|0;
function ih(x,y,z,s){let h=SEEDH^Math.imul(x|0,0x27d4eb2d)^Math.imul(y|0,0x165667b1)^Math.imul(z|0,0x1b873593)^Math.imul((s|0)+7,0x68e31da4);h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296;}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},fade=t=>t*t*t*(t*(t*6-15)+10);
const G2X=[],G2Z=[];for(let i=0;i<8;i++){G2X.push(Math.cos(i*Math.PI/4));G2Z.push(Math.sin(i*Math.PI/4));}
function g2(a,b,s,dx,dz){const h=ih(a,0,b,s)*8|0;return G2X[h]*dx+G2Z[h]*dz;}
function n2(x,z,s){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,u=fade(fx),v=fade(fz);
 const a=g2(ix,iz,s,fx,fz),b=g2(ix+1,iz,s,fx-1,fz),c=g2(ix,iz+1,s,fx,fz-1),d=g2(ix+1,iz+1,s,fx-1,fz-1);return mix(mix(a,b,u),mix(c,d,u),v)*1.3;}
const G3=[1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1];
function g3(a,b,c,s,dx,dy,dz){const h=(ih(a,b,c,s)*12|0)*3;return G3[h]*dx+G3[h+1]*dy+G3[h+2]*dz;}
function n3(x,y,z,s){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz,u=fade(fx),v=fade(fy),w=fade(fz);
 const x1=mix(g3(ix,iy,iz,s,fx,fy,fz),g3(ix+1,iy,iz,s,fx-1,fy,fz),u),x2=mix(g3(ix,iy+1,iz,s,fx,fy-1,fz),g3(ix+1,iy+1,iz,s,fx-1,fy-1,fz),u),
 x3=mix(g3(ix,iy,iz+1,s,fx,fy,fz-1),g3(ix+1,iy,iz+1,s,fx-1,fy,fz-1),u),x4=mix(g3(ix,iy+1,iz+1,s,fx,fy-1,fz-1),g3(ix+1,iy+1,iz+1,s,fx-1,fy-1,fz-1),u);
 return mix(mix(x1,x2,v),mix(x3,x4,v),w);}
function fbm(x,z,s,o){let t=0,a=1,f=1,n=0;for(let i=0;i<o;i++){t+=n2(x*f,z*f,s+i*17)*a;n+=a;a*=.5;f*=2;}return t/n;}

// ---------- blocks ----------
const SEA=40,CH=128,RD=8;
const AIR=0,GRASS=1,DIRT=2,STONE=3,SAND=4,WATER=5,LOG=6,LEAVES=7,SNOWG=8,BEDROCK=9,COAL=10,IRON=11,PLANKS=12,COBBLE=13,CACTUS=14,SLOG=15,SLEAVES=16,TGRASS=17,FRED=18,FYEL=19,GLASS=20,BRICK=21,SNOW=22;
const PLAINS=0,DESERT=1,FOREST=2,SNOWY=3,BNAME=['Plains','Desert','Forest','Snowy'];
const NAMES=['Air','Grass','Dirt','Stone','Sand','Water','Oak Log','Leaves','Snowy Grass','Bedrock','Coal Ore','Iron Ore','Planks','Cobblestone','Cactus','Spruce Log','Spruce Leaves','Tall Grass','Poppy','Dandelion','Glass','Bricks','Snow'];
const TEX=[[0,0,0],[0,1,2],[2,2,2],[3,3,3],[4,4,4],[5,5,5],[7,6,7],[8,8,8],[9,10,2],[11,11,11],[12,12,12],[13,13,13],[14,14,14],[15,15,15],[17,16,17],[7,18,7],[19,19,19],[20,20,20],[21,21,21],[22,22,22],[23,23,23],[24,24,24],[9,9,9]];
const OPAQUE=new Uint8Array(32),SOLID=new Uint8Array(32),CROSS=new Uint8Array(32);
for(let i=1;i<=22;i++){OPAQUE[i]=1;SOLID[i]=1;}
[WATER,TGRASS,FRED,FYEL,GLASS].forEach(i=>OPAQUE[i]=0);[WATER,TGRASS,FRED,FYEL].forEach(i=>SOLID[i]=0);[TGRASS,FRED,FYEL].forEach(i=>CROSS[i]=1);
const SNDC=['stone','soft','soft','stone','sand','soft','wood','leaf','soft','stone','stone','stone','wood','stone','wood','wood','leaf','leaf','leaf','leaf','glass','stone','sand'];
const HOT=[GRASS,DIRT,STONE,COBBLE,PLANKS,LOG,BRICK,GLASS,SAND];

// ---------- procedural textures ----------
const atlasC=document.createElement('canvas');atlasC.width=256;atlasC.height=32;
const actx=atlasC.getContext('2d'),img=actx.createImageData(256,32),px=img.data;
let rs=12345;const R=()=>{rs=(Math.imul(rs,1664525)+1013904223)>>>0;return rs/4294967296;};
function tile(i,f){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=f(x,y),o=(((i>>4)*16+y)*256+(i&15)*16+x)*4;px[o]=c[0];px[o+1]=c[1];px[o+2]=c[2];px[o+3]=c[3]===undefined?255:c[3];}}
const V=(c,a)=>{const k=1+(R()-.5)*a;return[c[0]*k,c[1]*k,c[2]*k];};
const DIRTF=()=>R()<.12?V([96,68,46],.2):V([134,96,67],.25),STONEF=()=>R()<.1?V([100,100,104],.2):V([128,128,130],.18);
const fr=[];for(let i=0;i<16;i++)fr.push(2+(R()*3|0));
tile(0,()=>R()<.1?V([128,190,86],.2):V([96,158,60],.3));
tile(1,(x,y)=>y<fr[x]?V([96,158,60],.3):y===fr[x]&&R()<.5?V([74,122,46],.2):DIRTF());
tile(2,DIRTF);tile(3,STONEF);
tile(4,()=>R()<.08?V([200,186,140],.1):V([222,208,160],.1));
tile(5,(x,y)=>Math.sin(x*.8+y*.4)+Math.sin(y*1.3)>1.3?[100,150,235]:V([45,95,205],.08));
tile(6,x=>x%4===0?V([80,62,38],.2):V([112,87,53],.2));
tile(7,(x,y)=>{const d=Math.hypot(x-7.5,y-7.5);return d>6.5?V([105,82,50],.2):(d|0)%2?V([150,118,72],.1):V([184,150,96],.1);});
tile(8,()=>R()<.22?V([38,86,28],.3):V([66,134,46],.35));
tile(9,()=>V([240,244,252],.05));
tile(10,(x,y)=>y<fr[x]+1?V([238,242,250],.05):DIRTF());
tile(11,()=>V([[50,50,50],[88,88,88],[28,28,28]][R()*3|0],.2));
function ore(i,col){const p=[];for(let k=0;k<5;k++)p.push([2+R()*12,2+R()*12]);tile(i,(x,y)=>p.some(q=>Math.hypot(x-q[0],y-q[1])<1.7)?V(col,.25):STONEF());}
ore(12,[32,32,32]);ore(13,[216,166,126]);
tile(14,(x,y)=>y%4===3||x===((y>>2)*7+3)%16?V([118,90,54],.1):V([172,138,84],.12));
{const p=[];for(let k=0;k<11;k++)p.push([R()*16,R()*16,.75+R()*.45]);tile(15,(x,y)=>{let a=99,b=99,c=1;for(const q of p)for(let ox=-16;ox<=16;ox+=16)for(let oy=-16;oy<=16;oy+=16){const d=Math.hypot(x-q[0]-ox,y-q[1]-oy);if(d<a){b=a;a=d;c=q[2];}else if(d<b)b=d;}return b-a<1.1?V([70,70,72],.2):V([130*c,130*c,132*c],.15);});}
tile(16,x=>R()<.05?[230,225,180]:x%4===1?V([45,105,35],.15):V([72,145,52],.15));
tile(17,(x,y)=>x===0||y===0||x===15||y===15?V([50,110,40],.1):V([100,170,70],.1));
tile(18,x=>x%3===0?V([50,36,22],.2):V([78,57,35],.2));
tile(19,()=>R()<.25?V([28,64,44],.3):V([50,100,68],.3));
{const bh=[];for(let i=0;i<16;i++)bh.push(R()<.65?5+R()*10|0:0);tile(20,(x,y)=>16-y<=bh[x]?V([104,164,62],.3):[0,0,0,0]);}
function flower(i,col,cen){tile(i,(x,y)=>{const d=Math.hypot(x-7.5,y-5);if(d<1.2)return cen;if(d<3)return V(col,.15);if(y>6&&(x===7||x===8))return V([60,130,40],.2);if((x===5&&y>11)||(x===10&&y>12))return[70,140,45];return[0,0,0,0];});}
flower(21,[220,30,30],[60,40,20]);flower(22,[250,215,40],[255,245,140]);
tile(23,(x,y)=>x===0||y===0||x===15||y===15?[215,235,245,255]:(x===y+3||x===y+4)&&x<12&&x>4?[230,245,255,170]:[0,0,0,0]);
tile(24,(x,y)=>{const ox=((y>>2)&1)*4;return y%4===3||(x+ox)%8===7?V([178,170,160],.1):V([150,62,46],.2);});
actx.putImageData(img,0,0);
const AVG=[];for(let i=0;i<25;i++){let r=0,g=0,b=0,n=0;for(let y=0;y<16;y++)for(let x=0;x<16;x++){const o=(((i>>4)*16+y)*256+(i&15)*16+x)*4;if(px[o+3]>100){r+=px[o];g+=px[o+1];b+=px[o+2];n++;}}n=n||1;AVG.push([r/n/255,g/n/255,b/n/255]);}
const TW=1/16-.0008,TH=.5-.006;
function tuv(t){return[(t&15)/16+.0004,1-((t>>4)+1)/2+.003];}

// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.05,1000);scene.add(camera);
camera.rotation.order='YXZ';
scene.fog=new THREE.Fog(0x9ccfff,40,108);
const ATL=new THREE.CanvasTexture(atlasC);ATL.magFilter=ATL.minFilter=THREE.NearestFilter;ATL.generateMipmaps=false;
const wc=document.createElement('canvas');wc.width=wc.height=16;wc.getContext('2d').drawImage(atlasC,80,0,16,16,0,0,16,16);
const WT=new THREE.CanvasTexture(wc);WT.magFilter=WT.minFilter=THREE.NearestFilter;WT.generateMipmaps=false;WT.wrapS=WT.wrapT=THREE.RepeatWrapping;
const MAT_S=new THREE.MeshBasicMaterial({map:ATL,vertexColors:true});
const MAT_C=new THREE.MeshBasicMaterial({map:ATL,vertexColors:true,alphaTest:.5,side:THREE.DoubleSide});
const MAT_W=new THREE.MeshBasicMaterial({map:WT,vertexColors:true,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});

// ---------- world ----------
const chunks=new Map(),edits=new Map();let lcK=null,lcC=null;
const key=(cx,cz)=>(cx+32768)*65536+(cz+32768);
function getChunk(cx,cz){const k=key(cx,cz);if(k===lcK)return lcC;const c=chunks.get(k);if(c){lcK=k;lcC=c;}return c;}
function gb(x,y,z){if(y<0)return BEDROCK;if(y>=CH)return 0;const c=getChunk(x>>4,z>>4);if(!c)return -1;return c.D[(x&15)|(z&15)<<4|y<<8];}
function colInfo(x,z){
 const t=fbm(x/260,z/260,1,3),mo=fbm(x/200,z/200,2,3),co=fbm(x/400,z/400,3,3),mn=fbm(x/240,z/240,4,3),m=clamp((mn-.08)*3.5,0,1);
 const hi=fbm(x/90,z/90,5,3),de=n2(x/18,z/18,6),dw=sm(.1,.28,t)*sm(.15,0,mo),sw=sm(-.1,-.25,t);
 const amp=(7+m*34)*(1-.6*dw)*(1+.3*sw);
 let h=SEA+6+co*36+hi*amp+de*2*(1-.5*dw)+m*m*22+sw*4;
 const rv=Math.abs(fbm(x/300,z/300,7,3));let river=0;
 if(rv<.03&&h>SEA-3){river=sm(.03,.01,rv);h=h+(SEA-3-h)*river;}
 h=Math.max(4,Math.min(118,Math.round(h)));
 const b=t<-.18?SNOWY:(t>.18&&mo<.08)?DESERT:mo>.1?FOREST:PLAINS;
 return{h,t,mo,m,b,river,mouth:n2(x/50,z/50,11)>.42&&h>SEA+4};}
function genChunk(cx,cz){
 const D=new Uint8Array(16*16*CH),bx=cx*16,bz=cz*16,tint=new Float32Array(768),info=[];
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){
  const wx=bx+x,wz=bz+z,ci=colInfo(wx,wz),h=ci.h,band=ci.m>.35,ti=x|z<<4;info[ti]=ci;
  const tn=clamp(ci.t*2.2+.5,0,1),mn=clamp(ci.mo*2.2+.5,0,1);
  tint[ti*3]=.8+.3*tn-.08*mn;tint[ti*3+1]=.93+.1*mn;tint[ti*3+2]=.8-.28*tn+.1*(1-mn);
  const top=band?Math.min(CH-2,h+10):h,cl=ci.mouth?h+2:h-4;
  for(let y=0;y<=top;y++){
   if(y>h-7&&band){if((h-y)/7+n3(wx/16,y/11,wz/16,8)*(ci.m-.35)*2.6<=0)continue;}else if(y>h)continue;
   if(y>3&&y<cl){const a=n3(wx/32,y/20,wz/32,9),b=n3(wx/32,y/20,wz/32,10);if(a*a+b*b<.009)continue;}
   D[ti|y<<8]=STONE;}
  let d=-1,su=0;
  for(let y=top;y>Math.max(0,h-8);y--){const i=ti|y<<8;if(!D[i]){d=-1;continue;}d++;
   if(d===0){su=y>SEA+42?SNOW:y>SEA+33&&ci.m>.4?STONE:y<=SEA+2||ci.b===DESERT?SAND:ci.b===SNOWY?SNOWG:GRASS;D[i]=su;}
   else if(d<=3)D[i]=su===SAND?SAND:su===STONE||su===SNOW?STONE:DIRT;}
  D[ti]=BEDROCK;for(let y=1;y<3;y++)if(ih(wx,y,wz,5)<.5)D[ti|y<<8]=BEDROCK;
  for(let y=SEA;y>0;y--){const i=ti|y<<8;if(D[i])break;D[i]=WATER;}
  for(let y=4;y<h-3;y++){const i=ti|y<<8;if(D[i]!==STONE)continue;
   if(y<SEA+30&&ih(wx>>1,y>>1,wz>>1,21)<.035&&ih(wx,y,wz,22)<.6)D[i]=COAL;
   else if(y<SEA-6&&ih(wx>>1,y>>1,wz>>1,23)<.018&&ih(wx,y,wz,24)<.55)D[i]=IRON;}
 }
 const put=(x,y,z,id,log)=>{if(x<0||x>15||z<0||z>15||y>=CH)return;const i=x|z<<4|y<<8;if(D[i]===0||(log&&(D[i]===LEAVES||D[i]===SLEAVES)))D[i]=id;};
 for(let z=-3;z<19;z++)for(let x=-3;x<19;x++){
  const wx=bx+x,wz=bz+z,r=ih(wx,7,wz,30);if(r>.045)continue;
  const inC=x>=0&&x<16&&z>=0&&z<16,ci=inC?info[x|z<<4]:colInfo(wx,wz);
  if(ci.m>.3||ci.mouth||ci.h<=SEA+2||ci.h>SEA+32||ci.river>.15)continue;
  const b=ci.b,h=ci.h;
  if(b===DESERT){if(r<.007&&inC){const n=1+(ih(wx,8,wz,31)*3|0);for(let k=1;k<=n;k++)put(x,h+k,z,CACTUS);}continue;}
  if(r>=(b===FOREST?.045:b===SNOWY?.02:.006))continue;
  const spr=b===SNOWY||(b===FOREST&&ih(wx,9,wz,32)<.25)||ci.m>.15,th=(spr?6:4)+(ih(wx,10,wz,33)*3|0);
  if(spr){for(let k=2;k<=th+1;k++){const kk=th+1-k,rad=kk===0?0:kk===1?1:Math.min(3,(kk%2?1:2)+(kk>4?1:0));
    for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++)if(Math.abs(dx)+Math.abs(dz)<=rad+(rad>1?1:0))put(x+dx,h+k,z+dz,SLEAVES);}}
  else{for(let k=th-2;k<=th+1;k++){const rad=k>=th?1:2;for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){
    if(rad===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&ih(wx+dx,h+k,wz+dz,34)<.6)continue;if(k===th+1&&Math.abs(dx)+Math.abs(dz)>1)continue;put(x+dx,h+k,z+dz,LEAVES);}}}
  for(let k=1;k<=th;k++)put(x,h+k,z,spr?SLOG:LOG,true);}
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){const ti=x|z<<4,ci=info[ti],h=ci.h;
  if(ci.m>.3||(ci.b!==PLAINS&&ci.b!==FOREST)||h+1>=CH)continue;if(D[ti|h<<8]!==GRASS||D[ti|(h+1)<<8])continue;
  const r=ih(bx+x,11,bz+z,40);if(r<.09)D[ti|(h+1)<<8]=TGRASS;else if(r<.105)D[ti|(h+1)<<8]=FRED;else if(r<.12)D[ti|(h+1)<<8]=FYEL;}
 const E=edits.get(key(cx,cz));if(E)for(const[i,id]of E)D[i]=id;
 const top=new Int16Array(256);let maxY=0;
 for(let ti=0;ti<256;ti++){let t=-1;for(let y=CH-1;y>=0;y--){const b=D[ti|y<<8];if(b&&y>maxY)maxY=y;if(OPAQUE[b]){t=y;break;}}top[ti]=t;}
 const c={cx,cz,D,top,tint,maxY:Math.min(CH-1,maxY+1),meshes:null,dirty:true};chunks.set(key(cx,cz),c);lcK=null;return c;}

// ---------- meshing ----------
const FACES=[
 {n:[1,0,0],k:0,s:.8,c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]},{n:[-1,0,0],k:0,s:.8,c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]},
 {n:[0,1,0],k:1,s:1,c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]},{n:[0,-1,0],k:1,s:.55,c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
 {n:[0,0,1],k:2,s:.66,c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},{n:[0,0,-1],k:2,s:.66,c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]}];
const FUV=[[0,0],[1,0],[1,1],[0,1]],AOB=[.42,.62,.8,1],ONE=[1,1,1];
function mesh(c){
 const bx=c.cx*16,bz=c.cz*16,D=c.D,B=[0,1,2].map(()=>({p:[],u:[],c:[],i:[]}));
 const g=(x,y,z)=>y<0?BEDROCK:y>=CH?0:(x>=0&&x<16&&z>=0&&z<16)?D[x|z<<4|y<<8]:gb(bx+x,y,bz+z);
 const topAt=(x,z)=>{if(x>=0&&x<16&&z>=0&&z<16)return c.top[x|z<<4];const o=getChunk((bx+x)>>4,(bz+z)>>4);return o?o.top[((bx+x)&15)|((bz+z)&15)<<4]:0;};
 const sky=(x,y,z)=>{const t=topAt(x,z);return y>t?1:Math.max(.3,1-(t-y)*.075);};
 const q=[0,0,0];
 for(let y=0;y<=c.maxY;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){
  const ti=x|z<<4,b=D[ti|y<<8];if(!b)continue;
  if(CROSS[b]){const M=B[1],[u0,v0]=tuv(TEX[b][0]),s=sky(x,y,z),tn=b===TGRASS?c.tint.subarray(ti*3,ti*3+3):ONE;
   for(const d of[[.15,.15,.85,.85],[.15,.85,.85,.15]]){const o=M.p.length/3;
    M.p.push(x+d[0],y,z+d[1],x+d[2],y,z+d[3],x+d[2],y+.9,z+d[3],x+d[0],y+.9,z+d[1]);
    for(const f of FUV)M.u.push(u0+f[0]*TW,v0+f[1]*TH);for(let k=0;k<4;k++)M.c.push(tn[0]*s,tn[1]*s,tn[2]*s);M.i.push(o,o+1,o+2,o,o+2,o+3);}
   continue;}
  const isW=b===WATER,isG=b===GLASS,tx=TEX[b],tinted=b===LEAVES||b===SLEAVES;
  for(let f=0;f<6;f++){const F=FACES[f],nx=x+F.n[0],ny=y+F.n[1],nz=z+F.n[2],nb=g(nx,ny,nz);
   if(nb<0||OPAQUE[nb]||(isW&&nb===WATER)||(isG&&nb===GLASS))continue;
   const M=B[isW?2:isG?1:0],o=M.p.length/3,s=F.s*sky(nx,ny,nz);
   let tr=1,tg=1,tb=1;if(tinted||(b===GRASS&&f===2)){tr=c.tint[ti*3];tg=c.tint[ti*3+1];tb=c.tint[ti*3+2];}
   const ao=[3,3,3,3];
   if(!isW&&!isG){const a=(F.k+1)%3,bb=(F.k+2)%3;for(let v=0;v<4;v++){const cr=F.c[v],da=cr[a]?1:-1,db=cr[bb]?1:-1;q[0]=nx;q[1]=ny;q[2]=nz;
     q[a]+=da;const s1=OPAQUE[g(q[0],q[1],q[2])]||0;q[bb]+=db;const cc=OPAQUE[g(q[0],q[1],q[2])]||0;q[a]-=da;const s2=OPAQUE[g(q[0],q[1],q[2])]||0;
     ao[v]=s1&&s2?0:3-s1-s2-cc;}}
   const[u0,v0]=tuv(f===2?tx[0]:f===3?tx[2]:tx[1]);
   for(let v=0;v<4;v++){const cr=F.c[v];M.p.push(x+cr[0],y+cr[1],z+cr[2]);
    if(isW){const wx=bx+x+cr[0],wy=y+cr[1],wz=bz+z+cr[2];M.u.push(F.k===0?wz:wx,F.k===1?wz:wy);}else M.u.push(u0+FUV[v][0]*TW,v0+FUV[v][1]*TH);
    const l=s*AOB[ao[v]];M.c.push(l*tr,l*tg,l*tb);}
   if(ao[0]+ao[2]<ao[1]+ao[3])M.i.push(o,o+1,o+3,o+1,o+2,o+3);else M.i.push(o,o+1,o+2,o,o+2,o+3);}}
 if(c.meshes)c.meshes.forEach(m=>{scene.remove(m);m.geometry.dispose();});
 c.meshes=[];[MAT_S,MAT_C,MAT_W].forEach((mat,k)=>{const A=B[k];if(!A.i.length)return;const ge=new THREE.BufferGeometry();
  ge.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));
  ge.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));ge.setIndex(A.i);ge.computeBoundingSphere();
  const m=new THREE.Mesh(ge,mat);m.position.set(bx,0,bz);scene.add(m);c.meshes.push(m);});
 c.dirty=false;}
function setBlock(x,y,z,id){const c=getChunk(x>>4,z>>4);if(!c||y<0||y>=CH)return;const lx=x&15,lz=z&15,ti=lx|lz<<4,i=ti|y<<8;c.D[i]=id;
 const k=key(c.cx,c.cz);let E=edits.get(k);if(!E)edits.set(k,E=new Map());E.set(i,id);
 if(y+1>c.maxY)c.maxY=Math.min(CH-1,y+1);
 let t=-1;for(let yy=CH-1;yy>=0;yy--)if(OPAQUE[c.D[ti|yy<<8]]){t=yy;break;}c.top[ti]=t;
 const xs=[0],zs=[0];if(lx===0)xs.push(-1);if(lx===15)xs.push(1);if(lz===0)zs.push(-1);if(lz===15)zs.push(1);
 for(const dx of xs)for(const dz of zs){const n=getChunk(c.cx+dx,c.cz+dz);if(n&&n.meshes)mesh(n);}}
let ring=[],lastPK=null;
function stream(budget){const pcx=Math.floor(P.x)>>4,pcz=Math.floor(P.z)>>4,pk=key(pcx,pcz);
 if(pk!==lastPK){lastPK=pk;ring=[];for(let dz=-RD-1;dz<=RD+1;dz++)for(let dx=-RD-1;dx<=RD+1;dx++)ring.push([dx*dx+dz*dz,pcx+dx,pcz+dz]);ring.sort((a,b)=>a[0]-b[0]);
  for(const[k,c]of chunks)if(Math.abs(c.cx-pcx)>RD+3||Math.abs(c.cz-pcz)>RD+3){if(c.meshes)c.meshes.forEach(m=>{scene.remove(m);m.geometry.dispose();});chunks.delete(k);}lcK=null;}
 const t0=performance.now();
 for(const[d2,cx,cz]of ring){if(performance.now()-t0>budget)return;
  const c=getChunk(cx,cz);if(!c){genChunk(cx,cz);continue;}
  if(d2>RD*RD||!c.dirty)continue;let ok=true;
  for(let dz=-1;dz<=1&&ok;dz++)for(let dx=-1;dx<=1;dx++)if(!getChunk(cx+dx,cz+dz)){ok=false;break;}
  if(ok)mesh(c);}}

// ---------- sky, sun, stars, clouds ----------
const domeG=new THREE.SphereGeometry(500,24,12);domeG.setAttribute('color',new THREE.BufferAttribute(new Float32Array(domeG.attributes.position.count*3),3));
const dome=new THREE.Mesh(domeG,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-10;scene.add(dome);
const sun=new THREE.Mesh(new THREE.PlaneGeometry(55,55),new THREE.MeshBasicMaterial({color:0xfff2b0,fog:false,depthWrite:false}));sun.renderOrder=-9;scene.add(sun);
const moon=new THREE.Mesh(new THREE.PlaneGeometry(36,36),new THREE.MeshBasicMaterial({color:0xdde6ff,fog:false,depthWrite:false,transparent:true}));moon.renderOrder=-9;scene.add(moon);
const sp=[];for(let i=0;i<900;i++){const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u);sp.push(r*Math.cos(a)*450,u*450,r*Math.sin(a)*450);}
const starG=new THREE.BufferGeometry();starG.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
const stars=new THREE.Points(starG,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false}));stars.renderOrder=-9;scene.add(stars);
const cc=document.createElement('canvas');cc.width=cc.height=64;{const x2=cc.getContext('2d');x2.fillStyle='#fff';for(let k=0;k<45;k++){const x=R()*64|0,y=R()*64|0,w=2+R()*9|0,h=2+R()*6|0;for(const ox of[-64,0,64])for(const oy of[-64,0,64])x2.fillRect(x+ox,y+oy,w,h);}}
const CT=new THREE.CanvasTexture(cc);CT.magFilter=CT.minFilter=THREE.NearestFilter;CT.generateMipmaps=false;CT.wrapS=CT.wrapT=THREE.RepeatWrapping;CT.repeat.set(12,12);
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(3072,3072),new THREE.MeshBasicMaterial({map:CT,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));clouds.rotation.x=-Math.PI/2;scene.add(clouds);
const sunDir=new THREE.Vector3(),hor=new THREE.Color(),zen=new THREE.Color(),DUSK=new THREE.Color(1,.5,.25),UWC=new THREE.Color(.07,.2,.42),tc=new THREE.Color();
let dayT=.12,cloudOff=0,waterT=0,LIGHT=1,underwater=false;
function updSky(){const a=dayT*Math.PI*2,sh=Math.sin(a);sunDir.set(Math.cos(a),sh,.25).normalize();
 const day=clamp(sh*2.6+.3,0,1),dusk=clamp(1-Math.abs(sh)*3.2,0,1);
 hor.setRGB(mix(.04,.66,day),mix(.05,.8,day),mix(.12,1,day)).lerp(DUSK,dusk*.65);
 zen.setRGB(mix(.01,.3,day),mix(.01,.52,day),mix(.05,.95,day));
 const P3=domeG.attributes.position,C3=domeG.attributes.color;
 for(let i=0;i<P3.count;i++){const x=P3.getX(i)/500,y=P3.getY(i)/500,z=P3.getZ(i)/500;tc.copy(hor).lerp(zen,Math.pow(clamp(y,0,1),.55));
  const gl=Math.pow(Math.max(0,x*sunDir.x+y*sunDir.y+z*sunDir.z),6)*dusk;C3.setXYZ(i,tc.r+gl*.5,tc.g+gl*.25,tc.b);}
 C3.needsUpdate=true;dome.position.copy(camera.position);
 LIGHT=.2+.8*day;const lr=LIGHT,lg=LIGHT*(1-.06*dusk),lb=LIGHT*(1-.16*dusk);
 for(const m of[MAT_S,MAT_C,MAT_W,vmMat,pmat])m.color.setRGB(lr,lg,lb);
 clouds.material.color.setRGB(Math.min(1,lr+.1),Math.min(1,lg+.1),Math.min(1,lb+.1));
 sun.position.copy(camera.position).addScaledVector(sunDir,400);sun.lookAt(camera.position);
 moon.position.copy(camera.position).addScaledVector(sunDir,-400);moon.lookAt(camera.position);
 stars.position.copy(camera.position);stars.rotation.z=a;stars.material.opacity=underwater?0:clamp(-sh*3+.15,0,1);
 clouds.position.set(camera.position.x,120,camera.position.z);CT.offset.set(camera.position.x/256+cloudOff,-camera.position.z/256);
 WT.offset.set(waterT*.25,waterT*.11);
 if(underwater){scene.fog.color.copy(UWC).multiplyScalar(.4+.6*LIGHT);scene.fog.near=.5;scene.fog.far=20;}
 else{scene.fog.color.copy(hor);scene.fog.near=40;scene.fog.far=108;}
 scene.background=scene.fog.color;}

// ---------- player & UI objects ----------
const P={x:.5,y:80,z:.5,vx:0,vy:0,vz:0,yaw:0,pitch:0,onGround:false,fly:false,hitWall:false},W=.3,H=1.8;
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0,transparent:true,opacity:.6}));scene.add(hl);
const ghost=new THREE.Mesh(new THREE.BoxGeometry(.98,.98,.98),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false}));scene.add(ghost);
const vmG=new THREE.BoxGeometry(.4,.4,.4),vmUV=vmG.attributes.uv.array.slice(),vmCol=[];
[.8,.8,1,.5,.66,.66].forEach(s=>{for(let k=0;k<4;k++)vmCol.push(s,s,s);});vmG.setAttribute('color',new THREE.Float32BufferAttribute(vmCol,3));
const vmMat=new THREE.MeshBasicMaterial({map:ATL,vertexColors:true,alphaTest:.5,depthTest:false,depthWrite:false,fog:false,transparent:true});
const vm=new THREE.Mesh(vmG,vmMat);vm.renderOrder=999;camera.add(vm);
function setVM(id){const uv=vmG.attributes.uv;for(let f=0;f<6;f++){const[u0,v0]=tuv(f===2?TEX[id][0]:f===3?TEX[id][2]:TEX[id][1]);
 for(let j=0;j<4;j++){const k=f*4+j;uv.setXY(k,u0+vmUV[k*2]*TW,v0+vmUV[k*2+1]*TH);}}uv.needsUpdate=true;}
const PN=600,pp=new Float32Array(PN*3).fill(-9999),pc=new Float32Array(PN*3),pv=new Float32Array(PN*3),pl=new Float32Array(PN);let pix=0;
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));
const pmat=new THREE.PointsMaterial({size:.13,vertexColors:true});const pts=new THREE.Points(pg,pmat);pts.frustumCulled=false;scene.add(pts);
function burst(x,y,z,b){const c=AVG[TEX[b][1]];for(let k=0;k<28;k++){const i=pix++%PN,j=i*3;pp[j]=x+Math.random();pp[j+1]=y+Math.random();pp[j+2]=z+Math.random();
 pv[j]=(Math.random()-.5)*4;pv[j+1]=Math.random()*4+1;pv[j+2]=(Math.random()-.5)*4;pl[i]=.6+Math.random()*.7;const s=.7+Math.random()*.45;pc[j]=c[0]*s;pc[j+1]=c[1]*s;pc[j+2]=c[2]*s;}
 pg.attributes.color.needsUpdate=true;}
function updP(dt){for(let i=0;i<PN;i++){if(pl[i]<=0)continue;const j=i*3;pl[i]-=dt;if(pl[i]<=0){pp[j+1]=-9999;continue;}pv[j+1]-=18*dt;const ny=pp[j+1]+pv[j+1]*dt;
 if(SOLID[gb(Math.floor(pp[j]),Math.floor(ny),Math.floor(pp[j+2]))]){pv[j+1]=0;pv[j]*=.8;pv[j+2]*=.8;}else pp[j+1]=ny;pp[j]+=pv[j]*dt;pp[j+2]+=pv[j+2]*dt;}
 pg.attributes.position.needsUpdate=true;}

// ---------- audio ----------
let AC=null,MG,NB,muted=false;
function initAudio(){if(AC){AC.resume();return;}try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
 MG=AC.createGain();MG.gain.value=.6;MG.connect(AC.destination);
 NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=320;
 const g=AC.createGain();g.gain.value=.05;const lfo=AC.createOscillator();lfo.frequency.value=.07;const lg=AC.createGain();lg.gain.value=.035;
 lfo.connect(lg);lg.connect(g.gain);s.connect(f);f.connect(g);g.connect(MG);s.start();lfo.start();}
function nz(fq,q,dur,vol,type){const t=AC.currentTime,s=AC.createBufferSource();s.buffer=NB;const f=AC.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=fq;f.Q.value=q;
 const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(MG);s.start(t,Math.random()*.5);s.stop(t+dur+.05);}
function tn(f0,f1,dur,vol,del){const t=AC.currentTime+(del||0),o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+.05);}
function sfx(t,b){if(!AC)return;const c=SNDC[b]||'stone',fq={stone:1600,wood:800,soft:450,sand:2200,leaf:1300,glass:4000}[c];
 if(t==='break'){nz(fq,1,.22,.8);nz(fq*.4,1,.15,.5);if(c==='glass'){tn(2600,1900,.3,.15);tn(3400,2800,.25,.1,.03);}if(c==='wood')tn(240,150,.12,.2);}
 else if(t==='place'){nz(fq*.6,1.2,.09,.7,'lowpass');tn(150,80,.08,.35);}
 else if(t==='step')nz(fq*.5,.8,.08,.25,'lowpass');
 else if(t==='splash')nz(900,.5,.45,.6);
 else if(t==='bird'){const f=2400+Math.random()*1600,n=2+Math.random()*3|0;for(let i=0;i<n;i++)tn(f,f*1.35,.09,.05,i*.13);}}

// ---------- DOM UI ----------
const $=id=>document.getElementById(id),hud=$('hud'),ov=$('ov'),hb=$('hb'),bn=$('bn'),uw=$('uw'),help=$('help');
$('sdv').textContent=WSEED;
$('sdb').onclick=e=>{e.stopPropagation();location.search='?seed='+encodeURIComponent($('sdi').value||(Math.random()*1e6|0));};
const slots=[];
HOT.forEach((id,i)=>{const d=document.createElement('div');d.className='sl';const cv=document.createElement('canvas');cv.width=cv.height=40;const x=cv.getContext('2d');x.imageSmoothingEnabled=false;
 const tx=TEX[id],dr=(t,m,sh)=>{x.setTransform(...m);x.drawImage(atlasC,(t&15)*16,(t>>4)*16,16,16,0,0,16,16);if(sh){x.fillStyle='rgba(0,0,0,'+sh+')';x.fillRect(0,0,16,16);}};
 dr(tx[0],[1,.5,-1,.5,20,4],0);dr(tx[1],[1,.5,0,1.125,4,12],.2);dr(tx[1],[1,-.5,0,1.125,20,20],.38);
 d.appendChild(cv);const s=document.createElement('span');s.textContent=i+1;d.appendChild(s);hb.appendChild(d);slots.push(d);});
let sel=0,bnT=0;
function setSel(i){sel=(i%9+9)%9;slots.forEach((s,k)=>s.classList.toggle('on',k===sel));setVM(HOT[sel]);bn.textContent=NAMES[HOT[sel]];bn.style.opacity=1;bnT=1.5;}
setSel(0);

// ---------- input ----------
let keys={},locked=false,mL=false,mR=false,mineT=0,placeT=0,dblW=false,lastW=0,lastSp=0,wheelAcc=0,swing=0;
const cvs=renderer.domElement;
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cvs;ov.style.display=locked?'none':'flex';
 if(!locked){keys={};mL=mR=false;dblW=false;$('st').textContent='Paused - click to resume';}});
ov.addEventListener('click',e=>{if(e.target.closest('input,button'))return;initAudio();try{const r=cvs.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(err){}});
window.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('wheel',e=>{e.preventDefault();if(!locked)return;wheelAcc+=e.deltaY;if(Math.abs(wheelAcc)>=40){setSel(sel+(wheelAcc>0?1:-1));wheelAcc=0;}},{passive:false});
document.addEventListener('mousemove',e=>{if(!locked||Math.abs(e.movementX)>400||Math.abs(e.movementY)>400)return;
 P.yaw-=e.movementX*.0022;P.pitch=clamp(P.pitch-e.movementY*.0022,-1.55,1.55);});
document.addEventListener('mousedown',e=>{if(!locked)return;if(e.button===0){mL=true;breakB();mineT=.28;}else if(e.button===2){mR=true;place();placeT=.3;}});
document.addEventListener('mouseup',e=>{if(e.button===0)mL=false;if(e.button===2)mR=false;});
document.addEventListener('keydown',e=>{const c=e.code;if(['Space','Tab','ArrowUp','ArrowDown'].includes(c))e.preventDefault();if(!locked)return;
 if(!keys[c]&&!e.repeat){const now=performance.now();
  if(c==='KeyW'){if(now-lastW<300)dblW=true;lastW=now;}
  if(c==='Space'){if(now-lastSp<280){P.fly=!P.fly;P.vy=0;lastSp=0;}else lastSp=now;}
  if(c==='KeyF'){P.fly=!P.fly;P.vy=0;}
  if(c==='KeyT')dayT=(dayT+.125)%1;
  if(c==='KeyM'&&MG){muted=!muted;MG.gain.value=muted?0:.6;}
  if(c==='KeyH')help.style.display=help.style.display==='block'?'none':'block';
  if(c.startsWith('Digit')){const n=+c.slice(5);if(n>=1&&n<=9)setSel(n-1);}}
 keys[c]=true;});
document.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyW')dblW=false;});
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});

// ---------- physics & interaction ----------
const solidAt=(x,y,z)=>{const b=gb(x,y,z);return b<0||SOLID[b]===1;};
function hits(px,py,pz){const x0=Math.floor(px-W+1e-4),x1=Math.floor(px+W-1e-4),y0=Math.floor(py+1e-4),y1=Math.floor(py+H-1e-4),z0=Math.floor(pz-W+1e-4),z1=Math.floor(pz+W-1e-4);
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)if(solidAt(x,y,z))return true;return false;}
function support(px,py,pz){const y=Math.floor(py-.05);for(let x=Math.floor(px-W+1e-4);x<=Math.floor(px+W-1e-4);x++)for(let z=Math.floor(pz-W+1e-4);z<=Math.floor(pz+W-1e-4);z++)if(solidAt(x,y,z))return true;return false;}
let tgt=null;
function raycast(ox,oy,oz,dx,dy,dz,max){let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
 const tdx=dx?Math.abs(1/dx):1e9,tdy=dy?Math.abs(1/dy):1e9,tdz=dz?Math.abs(1/dz):1e9;
 let tx=dx?(sx>0?x+1-ox:ox-x)*tdx:1e9,ty=dy?(sy>0?y+1-oy:oy-y)*tdy:1e9,tz=dz?(sz>0?z+1-oz:oz-z)*tdz:1e9,nx=0,ny=0,nz=0,t=0;
 while(t<=max){const b=gb(x,y,z);if(b<0)return null;if(b>0&&b!==WATER)return{x,y,z,nx,ny,nz,b};
  if(tx<ty&&tx<tz){x+=sx;t=tx;tx+=tdx;nx=-sx;ny=0;nz=0;}else if(ty<tz){y+=sy;t=ty;ty+=tdy;nx=0;ny=-sy;nz=0;}else{z+=sz;t=tz;tz+=tdz;nx=0;ny=0;nz=-sz;}}
 return null;}
function canPlace(x,y,z,id){if(y<1||y>=CH)return false;const cb=gb(x,y,z);if(cb<0||(cb&&cb!==WATER&&!CROSS[cb]))return false;
 if(SOLID[id]&&x<P.x+W&&x+1>P.x-W&&z<P.z+W&&z+1>P.z-W&&y<P.y+H&&y+1>P.y)return false;return true;}
function breakB(){if(!tgt||tgt.b===BEDROCK)return;const{x,y,z,b}=tgt;setBlock(x,y,z,0);const ab=gb(x,y+1,z);if(ab>0&&CROSS[ab])setBlock(x,y+1,z,0);
 burst(x,y,z,b);sfx('break',b);swing=1;target();}
function place(){if(!tgt)return;const x=tgt.x+tgt.nx,y=tgt.y+tgt.ny,z=tgt.z+tgt.nz,id=HOT[sel];if(!canPlace(x,y,z,id))return;setBlock(x,y,z,id);sfx('place',id);swing=1;target();}
function target(){const cp=camera.position,cy=Math.cos(P.pitch);
 tgt=locked?raycast(cp.x,cp.y,cp.z,-Math.sin(P.yaw)*cy,Math.sin(P.pitch),-Math.cos(P.yaw)*cy,5):null;
 hl.visible=!!tgt;ghost.visible=false;
 if(tgt){hl.position.set(tgt.x+.5,tgt.y+.5,tgt.z+.5);const x=tgt.x+tgt.nx,y=tgt.y+tgt.ny,z=tgt.z+tgt.nz;
  if(canPlace(x,y,z,HOT[sel])){ghost.visible=true;ghost.position.set(x+.5,y+.5,z+.5);}}}
let wasW=false,eye=1.62,stepD=0,bob=0,sprinting=false;
function update(dt){const k=keys,shift=k.ShiftLeft||k.ShiftRight,sneak=!P.fly&&shift;
 const fw=(k.KeyW?1:0)-(k.KeyS?1:0),st=(k.KeyD?1:0)-(k.KeyA?1:0);
 sprinting=(k.KeyR||dblW)&&fw>0&&!sneak;
 const inW=gb(Math.floor(P.x),Math.floor(P.y+.5),Math.floor(P.z))===WATER;
 if(inW!==wasW){if(inW&&P.vy<-4)sfx('splash');wasW=inW;}
 const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);let wx=-sy*fw+cy*st,wz=-cy*fw-sy*st;const l=Math.hypot(wx,wz);if(l>0){wx/=l;wz/=l;}
 let spd=P.fly?(sprinting?22:11):sneak?1.6:sprinting?6.2:4.3;if(inW&&!P.fly)spd*=.55;
 const ac=Math.min(1,dt*(P.fly||P.onGround?14:inW?7:4));P.vx+=(wx*spd-P.vx)*ac;P.vz+=(wz*spd-P.vz)*ac;
 if(P.fly)P.vy+=(((k.Space?1:0)-(shift?1:0))*spd*.8-P.vy)*Math.min(1,dt*10);
 else if(inW){P.vy-=10*dt;if(k.Space)P.vy+=26*dt;P.vy=clamp(P.vy,-2.5,3.2);if(k.Space&&P.hitWall)P.vy=6.5;}
 else{P.vy=Math.max(P.vy-28*dt,-45);if(k.Space&&P.onGround)P.vy=8.4;}
 const was=P.onGround;P.onGround=false;P.hitWall=false;
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(P.vx),Math.abs(P.vy),Math.abs(P.vz))*dt/.35)),h=dt/n;
 for(let i=0;i<n;i++){
  let nx=P.x+P.vx*h;
  if(hits(nx,P.y,P.z)){nx=P.vx>0?Math.floor(nx+W)-W-.001:Math.floor(nx-W)+1+W+.001;P.vx=0;P.hitWall=true;}
  else if(sneak&&was&&!support(nx,P.y,P.z)){nx=P.x;P.vx=0;}
  P.x=nx;
  let nz=P.z+P.vz*h;
  if(hits(P.x,P.y,nz)){nz=P.vz>0?Math.floor(nz+W)-W-.001:Math.floor(nz-W)+1+W+.001;P.vz=0;P.hitWall=true;}
  else if(sneak&&was&&!support(P.x,P.y,nz)){nz=P.z;P.vz=0;}
  P.z=nz;
  let ny=P.y+P.vy*h;
  if(hits(P.x,ny,P.z)){if(P.vy<0){ny=Math.floor(ny)+1;P.onGround=true;}else ny=Math.floor(ny+H)-H-.001;P.vy=0;}
  P.y=ny;}
 if(P.y<-20){P.y=100;P.vy=0;}
 eye+=((sneak?1.32:1.62)-eye)*Math.min(1,dt*12);
 const hs=Math.hypot(P.vx,P.vz);
 if(P.onGround&&hs>1&&!P.fly){stepD+=hs*dt;bob+=hs*dt*1.6;if(stepD>(sprinting?2.3:1.8)){stepD=0;const b=gb(Math.floor(P.x),Math.floor(P.y-.1),Math.floor(P.z));if(b>0)sfx('step',b);}}
 else{stepD=1.2;bob*=.9;}
 camera.position.set(P.x,P.y+eye+Math.abs(Math.sin(bob))*.05,P.z);camera.rotation.set(P.pitch,P.yaw,0);
 const tf=sprinting&&hs>4?80:70;camera.fov+=(tf-camera.fov)*Math.min(1,dt*6);camera.updateProjectionMatrix();
 swing=Math.max(0,swing-dt*5);
 vm.position.set(.48,-.42+Math.sin(bob*2)*.015-Math.sin(swing*Math.PI)*.12,-.72+Math.sin(swing*Math.PI)*.1);vm.rotation.set(.25-Math.sin(swing*Math.PI)*.6,.8,0);
 if(mL){mineT-=dt;if(mineT<=0){breakB();mineT=.25;}}
 if(mR){placeT-=dt;if(placeT<=0){place();placeT=.26;}}
 if(LIGHT>.75&&!underwater&&Math.random()<dt*.12){const t=gb(Math.floor(P.x),Math.floor(P.y+2),Math.floor(P.z));if(t===0)sfx('bird');}}

// ---------- spawn ----------
function ensure(cx,cz,r){for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)if(!getChunk(cx+dx,cz+dz))genChunk(cx+dx,cz+dz);}
function findSpawn(){for(let r=0;r<700;r+=5){const n=r?Math.ceil(r/2):1;for(let a=0;a<n;a++){const x=Math.round(Math.cos(a/n*6.2832)*r),z=Math.round(Math.sin(a/n*6.2832)*r),ci=colInfo(x,z);
 if(ci.h<=SEA+2||ci.m>.3||ci.mouth||ci.river>.1)continue;ensure(x>>4,z>>4,1);const h=ci.h;
 if(SOLID[gb(x,h,z)]&&!SOLID[gb(x,h+1,z)]&&gb(x,h+2,z)===0&&gb(x,h+3,z)===0)return[x+.5,h+1,z+.5];}}return[.5,110,.5];}
{const s=findSpawn();P.x=s[0];P.y=s[1];P.z=s[2];P.yaw=Math.PI*.25;ensure(Math.floor(P.x)>>4,Math.floor(P.z)>>4,3);stream(1500);
 camera.position.set(P.x,P.y+eye,P.z);camera.rotation.set(P.pitch,P.yaw,0);}
vm.position.set(.48,-.42,-.72);vm.rotation.set(.25,.8,0);

// ---------- main loop ----------
let last=performance.now(),fps=60,fc=0,fpsT=last,hudT=0;
function frame(now){requestAnimationFrame(frame);const rdt=(now-last)/1000,dt=Math.min(rdt,.05);last=now;
 fc++;if(now-fpsT>=500){fps=Math.round(fc*1000/(now-fpsT));fc=0;fpsT=now;}
 if(locked){update(dt);dayT=(dayT+dt/600)%1;cloudOff+=dt*.004;waterT+=dt;updP(dt);}
 stream(6);target();
 underwater=gb(Math.floor(camera.position.x),Math.floor(camera.position.y),Math.floor(camera.position.z))===WATER;uw.style.display=underwater?'block':'none';
 updSky();
 if(bnT>0){bnT-=rdt;if(bnT<=0)bn.style.opacity=0;}
 renderer.render(scene,camera);
 if(now-hudT>200){hudT=now;const ci=colInfo(Math.floor(P.x),Math.floor(P.z)),hr=(dayT*24+6)%24;
  hud.textContent='FPS '+fps+'   XYZ '+Math.floor(P.x)+' '+Math.floor(P.y)+' '+Math.floor(P.z)+'\nSeed '+WSEED+'   Biome '+BNAME[ci.b]+(ci.m>.5?' Mountains':'')+
  '\nTime '+String(hr|0).padStart(2,'0')+':'+String((hr%1)*60|0).padStart(2,'0')+'   '+(P.fly?'Flying':underwater?'Swimming':sprinting?'Sprinting':'Walking')+(muted?'   [muted]':'')+'\nH: controls';}}
requestAnimationFrame(frame);
</script>
</body>
</html>
```
