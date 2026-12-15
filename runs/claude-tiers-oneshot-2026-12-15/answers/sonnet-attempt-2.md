```html
<!DOCTYPE html>
<!--
VOXELCRAFT - single-file procedural voxel game (Three.js r128 from cdnjs).
Open-dimension extras: streaming chunks with persistent edits, ambient occlusion, biome grass/leaf tints,
per-biome trees (oak / spruce / cactus), rivers feeding oceans, walkable cave mouths, coal + iron ores,
bedrock floor, scrolling animated water texture, blocky drifting clouds, moving sun + moon + stars,
warm dusk/dawn horizons with fog matching the sky, underwater tint/fog, break particles in block colors,
held-block viewmodel with swing, ghost placement preview, procedural WebAudio (break/place/footsteps/wind/birds/pad),
sprint FOV kick, sneak with edge guard, fly mode, swimming, ?seed= URL parameter, N skips time, M mutes.
-->
<html lang="en"><head><meta charset="utf-8"><title>Voxelcraft</title>
<script>const SEED=1337;</script>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none}
canvas{display:block}
#hud{position:fixed;left:8px;top:8px;color:#fff;font:13px/1.45 monospace;text-shadow:1px 1px 0 #000;pointer-events:none;white-space:pre;z-index:5}
#cross{position:fixed;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;pointer-events:none;mix-blend-mode:difference;z-index:5}
#cross:before,#cross:after{content:"";position:absolute;background:#fff}
#cross:before{left:9px;top:1px;width:2px;height:18px}
#cross:after{left:1px;top:9px;width:18px;height:2px}
#bar{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:4px;background:rgba(0,0,0,.45);border-radius:4px;z-index:5}
.slot{width:46px;height:46px;border:3px solid #444;background:rgba(30,30,30,.6);position:relative;box-sizing:border-box}
.slot.sel{border-color:#fff;transform:scale(1.12);background:rgba(90,90,90,.7)}
.slot canvas{width:100%;height:100%;image-rendering:pixelated;display:block}
.slot i{position:absolute;left:2px;top:-1px;font:10px monospace;color:#fff;font-style:normal;text-shadow:1px 1px 0 #000}
#label{position:fixed;bottom:70px;width:100%;text-align:center;color:#fff;font:15px monospace;text-shadow:1px 1px 0 #000;pointer-events:none;opacity:0;transition:opacity .5s;z-index:5}
#uw{position:fixed;inset:0;background:rgba(20,70,170,.38);pointer-events:none;display:none;z-index:4}
#ov{position:fixed;inset:0;background:rgba(0,0,0,.65);color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;cursor:pointer;z-index:10}
#ov div{background:rgba(20,20,20,.85);padding:22px 34px;border:2px solid #888;max-width:560px}
#ov h1{margin:0 0 8px;font-size:30px;letter-spacing:2px}
#ov table{margin:12px auto;text-align:left;font-size:14px;border-spacing:10px 3px}
#ov td:first-child{color:#ffd24a;font-family:monospace}
</style></head><body>
<div id="hud"></div><div id="cross"></div><div id="label"></div><div id="uw"></div><div id="bar"></div>
<div id="ov"><div><h1>VOXELCRAFT</h1><p id="ovmsg">Generating world...</p>
<table>
<tr><td>W A S D</td><td>Move</td></tr>
<tr><td>Mouse</td><td>Look</td></tr>
<tr><td>Space</td><td>Jump / swim up / fly up</td></tr>
<tr><td>Shift</td><td>Sprint</td></tr>
<tr><td>C</td><td>Sneak (fly: descend)</td></tr>
<tr><td>F / double Space</td><td>Toggle fly</td></tr>
<tr><td>Left click</td><td>Break (hold to keep mining)</td></tr>
<tr><td>Right click</td><td>Place block</td></tr>
<tr><td>1-9 / Wheel</td><td>Select block</td></tr>
<tr><td>N</td><td>Skip time of day</td></tr>
<tr><td>M</td><td>Mute sound</td></tr>
<tr><td>Esc</td><td>Pause / show this help</td></tr>
</table><p style="opacity:.7;font-size:13px">Add ?seed=123 to the URL for another world</p></div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
(function(){
'use strict';
const S=(()=>{const v=parseInt(new URLSearchParams(location.search).get('seed'));return isNaN(v)?SEED:v})();
const H=64,SEA=18,R=6,E=.001,imul=Math.imul;
const lr=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t);
const sst=(a,b,x)=>{let t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t)};
/* ---------- noise ---------- */
function h2(x,y,s){let h=imul(x,374761393)^imul(y,668265263)^imul(s,1274126177);h=imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
function h3(x,y,z,s){let h=imul(x,374761393)^imul(y,668265263)^imul(z,1103515245)^imul(s,1274126177);h=imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
function n2(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),u=sm(x-xi),v=sm(y-yi);
 return lr(lr(h2(xi,yi,s),h2(xi+1,yi,s),u),lr(h2(xi,yi+1,s),h2(xi+1,yi+1,s),u),v)}
function n3(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),u=sm(x-xi),v=sm(y-yi),w=sm(z-zi);
 const a=h3(xi,yi,zi,s),b=h3(xi+1,yi,zi,s),c=h3(xi,yi+1,zi,s),d=h3(xi+1,yi+1,zi,s),e=h3(xi,yi,zi+1,s),f=h3(xi+1,yi,zi+1,s),g=h3(xi,yi+1,zi+1,s),h=h3(xi+1,yi+1,zi+1,s);
 return lr(lr(lr(a,b,u),lr(c,d,u),v),lr(lr(e,f,u),lr(g,h,u),v),w)}
function fbm(x,y,s,o){let a=1,f=1,t=0,n=0;for(let i=0;i<o;i++){t+=a*n2(x*f,y*f,s+i*31);n+=a;a*=.5;f*=2}return t/n}
/* ---------- blocks / atlas ---------- */
const NAMES=['','Grass','Dirt','Stone','Sand','Log','Leaves','Water','Snow','Bedrock','Cactus','Coal Ore','Iron Ore','Planks'];
const TILE=[null,[0,1,2],[2,2,2],[3,3,3],[4,4,4],[6,5,6],[7,7,7],[8,8,8],[9,10,2],[11,11,11],[12,12,12],[13,13,13],[14,14,14],[15,15,15]];
const HB=[1,2,3,4,5,13,6,8,11];
const at=document.createElement('canvas');at.width=at.height=64;const ag=at.getContext('2d');
let rs=12345;const rn=()=>(rs=(imul(rs,1664525)+1013904223)>>>0)/4294967296;
function px(t,x,y,c){ag.fillStyle='rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')';ag.fillRect((t&3)*16+x,(t>>2)*16+y,1,1)}
function paint(t,fn){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=fn(x,y);if(c)px(t,x,y,c)}}
const nz=(c,v)=>{const k=1+(rn()-.5)*v;return[Math.min(255,c[0]*k),Math.min(255,c[1]*k),Math.min(255,c[2]*k)]};
const GR=[86,158,56],DI=[134,96,67],SN=[245,248,252],ST=[128,128,128];
paint(0,()=>nz(GR,.32));
paint(1,(x,y)=>(y<3||(y<5&&rn()<.45))?nz(GR,.3):nz(DI,.28));
paint(2,()=>rn()<.12?nz([100,70,48],.2):nz(DI,.25));
paint(3,(x,y)=>((x*3+y*5)%11===0)?nz([98,98,98],.2):nz(ST,.22));
paint(4,()=>nz([221,208,146],.1));
paint(5,(x)=>nz(x%4===0?[80,62,38]:[104,82,52],.2));
paint(6,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6.5?nz([104,82,52],.2):nz(Math.floor(d)%2?[170,135,85]:[150,115,70],.1)});
paint(7,()=>rn()<.2?null:nz([56,128,44],.7));
paint(9,()=>nz(SN,.05));
paint(10,(x,y)=>(y<3||(y<5&&rn()<.4))?nz(SN,.05):nz(DI,.28));
paint(11,()=>nz([55,55,55],.9));
paint(12,(x)=>rn()<.05?[220,230,200]:(x%5===0?nz([30,90,40],.2):nz([48,130,55],.15)));
const BL=[[3,3],[4,3],[3,4],[10,5],[11,5],[11,6],[6,11],[7,11],[7,12],[12,12],[13,12]];
const ore=c=>(x,y)=>BL.some(b=>b[0]===x&&b[1]===y)?nz(c,.3):nz(ST,.22);
paint(13,ore([25,25,25]));paint(14,ore([205,150,120]));
paint(15,(x,y)=>(y%4===3||((x+(y>>2)*5)%8===0))?nz([120,88,50],.15):nz([172,132,82],.15));
const wc=document.createElement('canvas');wc.width=wc.height=16;const wg=wc.getContext('2d');
for(let y=0;y<16;y++)for(let x=0;x<16;x++){const l=Math.sin(6.2831853*(2*x+y)/16)*.5+Math.sin(6.2831853*(x-y*2)/16)*.5;const k=1+l*.14+(rn()-.5)*.1;wg.fillStyle='rgb('+(48*k|0)+','+(100*k|0)+','+(205*k|0)+')';wg.fillRect(x,y,1,1)}
const AVG=[];(function(){const d=ag.getImageData(0,0,64,64).data;for(let id=1;id<TILE.length;id++){const t=TILE[id][1],ox=(t&3)*16,oy=(t>>2)*16;let r=0,g=0,b=0,n=0;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const i=((oy+y)*64+ox+x)*4;if(d[i+3]>100){r+=d[i];g+=d[i+1];b+=d[i+2];n++}}
 AVG[id]=n?[r/n/255,g/n/255,b/n/255]:[.3,.6,.2]}})();
/* ---------- terrain ---------- */
function col(x,z){
 const t=fbm(x/120,z/120,S+1,3),m=fbm(x/120+77,z/120+31,S+2,3),c=fbm(x/220,z/220,S+3,3);
 const cold=sst(.47,.40,t),hot=sst(.53,.60,t),a=.85+cold*.8-hot*.15;
 let h=24+(c-.5)*70*a+(fbm(x/20,z/20,S+4,2)-.5)*(3+4*cold);
 const rv=Math.abs(fbm(x/140+9,z/140+5,S+5,2)-.5);
 if(rv<.02){const k=sm(1-rv/.02);h=lr(h,SEA-3,k*(h>30?.6:1))}
 h=Math.max(2,Math.min(H-8,Math.round(h)));
 const bio=t<.46?3:(t>.54&&m<.52)?1:m>.52?2:0;
 let surf,sub=2,dep=3;
 if(h<=SEA+1){if(h>=SEA-5){surf=4;sub=4}else surf=2}
 else if(bio===1){surf=4;sub=4;dep=4}
 else if(bio===3||h>=46)surf=8;
 else surf=1;
 return{h,bio,surf,sub,dep,t,m};
}
function cave(x,y,z,h){
 if(y<3||y>h)return false;
 if(h<=SEA+3&&y>h-5)return false;
 if(Math.abs(n3(x/24,y/12,z/24,S+7)-.5)>.085)return false;
 return Math.abs(n3(x/24+50,y/12,z/24+50,S+8)-.5)<.09;
}
const chunks=new Map(),edits=new Map();
const key=(cx,cz)=>(cx+32768)*65536+(cz+32768);
function gen(cx,cz){
 const d=new Uint8Array(16*16*H),cl=new Float32Array(512),ox=cx*16,oz=cz*16;let maxY=SEA;
 const info=[];for(let z=-2;z<18;z++)for(let x=-2;x<18;x++)info.push(col(ox+x,oz+z));
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){
  const c=info[(z+2)*20+x+2],wx=ox+x,wz=oz+z;cl[(z*16+x)*2]=c.t;cl[(z*16+x)*2+1]=c.m;
  if(c.h>maxY)maxY=c.h;
  for(let y=0;y<=c.h;y++){
   let id;
   if(y===0)id=9;else if(y===1&&h2(wx,wz,S+40)<.5)id=9;
   else if(y===c.h)id=c.surf;
   else if(y>c.h-1-c.dep)id=c.sub;
   else{id=3;const r=h3(wx,y,wz,S+20);if(y<42&&r<.022)id=11;else if(y<18&&r>.988)id=12}
   if(id!==9&&cave(wx,y,wz,c.h))id=0;
   d[x+16*(z+16*y)]=id;
  }
  for(let y=c.h+1;y<=SEA;y++)d[x+16*(z+16*y)]=7;
 }
 const put=(lx,y,lz,id,leaf)=>{if(lx<0||lx>15||lz<0||lz>15||y>=H||y<0)return;const i=lx+16*(lz+16*y);
  if(leaf){if(d[i]===0)d[i]=6}else d[i]=id;if(y>maxY)maxY=y};
 for(let zz=-2;zz<18;zz++)for(let xx=-2;xx<18;xx++){
  const c=info[(zz+2)*20+xx+2];if(c.h<=SEA+1)continue;
  const wx=ox+xx,wz=oz+zz,r=h2(wx,wz,S+11);
  if(c.bio===1){
   if(r<.006&&c.surf===4&&!cave(wx,c.h,wz,c.h)){const ch=1+(h2(wx,wz,S+12)*3|0);for(let i=1;i<=ch;i++)put(xx,c.h+i,zz,10,false)}
   continue;
  }
  if(c.surf!==1&&c.surf!==8)continue;
  const p=c.bio===2?.03:c.bio===3?.014:.004;
  if(r>=p||cave(wx,c.h,wz,c.h))continue;
  const th=4+(h2(wx,wz,S+13)*3|0),sp=c.bio===3;
  for(let i=1;i<=th;i++)put(xx,c.h+i,zz,5,false);
  for(let dy=sp?2:th-2;dy<=th+1;dy++){
   const rad=sp?(dy>th?0:dy===th?1:((th-dy)&1)?2:1):(dy>=th?1:2);
   for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){
    if(Math.abs(dx)+Math.abs(dz)>rad+(rad>0?1:0))continue;
    if(dx===0&&dz===0&&dy<=th)continue;
    put(xx+dx,c.h+dy,zz+dz,6,true);
   }
  }
 }
 const ed=edits.get(key(cx,cz));
 if(ed)for(const[i,id]of ed){d[i]=id;const y=(i>>8);if(y>maxY)maxY=y}
 return{cx,cz,d,cl,maxY,mesh:null,wmesh:null,meshed:false};
}
function getChunk(cx,cz){const k=key(cx,cz);let c=chunks.get(k);if(!c){c=gen(cx,cz);chunks.set(k,c)}return c}
function worldGet(x,y,z){if(y<0)return 9;if(y>=H)return 0;return getChunk(x>>4,z>>4).d[(x&15)+16*((z&15)+16*y)]}
/* ---------- three setup ---------- */
const renderer=new THREE.WebGLRenderer({antialias:devicePixelRatio<2,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
document.body.insertBefore(renderer.domElement,document.body.firstChild);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x87c8fa);scene.fog=new THREE.Fog(0x87c8fa,48,92);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.08,1500);camera.rotation.order='YXZ';scene.add(camera);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
const tex=new THREE.CanvasTexture(at);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;
const wtex=new THREE.CanvasTexture(wc);wtex.magFilter=wtex.minFilter=THREE.NearestFilter;wtex.wrapS=wtex.wrapT=THREE.RepeatWrapping;wtex.generateMipmaps=false;
const matO=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5});
const matW=new THREE.MeshBasicMaterial({map:wtex,vertexColors:true,transparent:true,opacity:.62,depthWrite:false});
/* ---------- meshing ---------- */
const FD=[[[1,0,0],[0,1,0],[0,0,1],1],[[-1,0,0],[0,0,1],[0,1,0],0],[[0,1,0],[0,0,1],[1,0,0],0],[[0,-1,0],[1,0,0],[0,0,1],0],[[0,0,1],[1,0,0],[0,1,0],0],[[0,0,-1],[0,1,0],[1,0,0],1]];
const SH=[.78,.68,1,.5,.62,.55],SU=[0,1,1,0],SV=[0,0,1,1],AOV=[.5,.68,.84,1];
function addFace(A,f,x,y,z,tile,r,g,b,ao,drop){
 const F=FD[f],n=F[0],u=F[1],v=F[2],sw=F[3],base=A.p.length/3;
 const c0=(tile&3)/4+E,c1=((tile&3)+1)/4-E,r1=1-(tile>>2)/4-E,r0=1-((tile>>2)+1)/4+E;
 for(let k=0;k<4;k++){
  const su=SU[k],sv=SV[k];
  const X=x+(n[0]>0?1:0)+su*u[0]+sv*v[0],Z=z+(n[2]>0?1:0)+su*u[2]+sv*v[2];
  let Y=y+(n[1]>0?1:0)+su*u[1]+sv*v[1];if(drop&&Y===y+1)Y-=.12;
  A.p.push(X,Y,Z);
  const a=ao?AOV[ao[k]]:1;A.c.push(r*a,g*a,b*a);
  if(A.w)A.u.push((X+Z)/4,(Y+Z)/4);
  else{const tu=sw?sv:su,tv=sw?su:sv;A.u.push(c0+(c1-c0)*tu,r0+(r1-r0)*tv)}
 }
 if(ao&&ao[0]+ao[2]<ao[1]+ao[3])A.i.push(base+1,base+2,base+3,base+1,base+3,base);
 else A.i.push(base,base+1,base+2,base,base+2,base+3);
}
function mkGeo(A){const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));
 g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(A.i),1));g.computeBoundingSphere();return g}
function mkMesh(A,mat,ox,oz,ro){
 if(!A.i.length)return null;const m=new THREE.Mesh(mkGeo(A),mat);m.position.set(ox,0,oz);m.matrixAutoUpdate=false;m.updateMatrix();m.renderOrder=ro;scene.add(m);return m}
function unmesh(ch){for(const k of['mesh','wmesh']){if(ch[k]){scene.remove(ch[k]);ch[k].geometry.dispose();ch[k]=null}}ch.meshed=false}
function remesh(ch){
 unmesh(ch);
 const A={p:[],u:[],c:[],i:[]},W={p:[],u:[],c:[],i:[],w:true},d=ch.d,ox=ch.cx*16,oz=ch.cz*16;
 const g=(x,y,z)=>{if(y<0)return 9;if(y>=H)return 0;if(x>=0&&x<16&&z>=0&&z<16)return d[x+16*(z+16*y)];return worldGet(ox+x,y,oz+z)};
 const o=(x,y,z)=>{const q=g(x,y,z);return q!==0&&q!==7?1:0};
 const top=Math.min(H-1,ch.maxY+1);
 for(let y=0;y<=top;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){
  const b=d[x+16*(z+16*y)];if(!b)continue;
  const w=b===7,T=TILE[b];
  for(let f=0;f<6;f++){
   const F=FD[f],nn=F[0],uu=F[1],vv=F[2];
   const n=g(x+nn[0],y+nn[1],z+nn[2]);
   if(w){if(n!==0)continue}else if(n!==0&&n!==7&&(n!==6||b===6))continue;
   const sh=SH[f];
   if(w){addFace(W,f,x,y,z,0,sh*.9,sh*.95,sh,null,g(x,y+1,z)!==7);continue}
   const tile=f===2?T[0]:f===3?T[2]:T[1];
   let tr=sh,tg=sh,tb=sh;
   if((b===1&&f===2)||b===6){
    const t=ch.cl[(z*16+x)*2],hot=sst(.45,.62,t),cold=sst(.5,.38,t);let mr,mg,mb;
    if(b===1){mr=.78+.4*hot-.1*cold;mg=1.02-.1*hot;mb=.72-.2*hot+.1*cold}
    else{mr=.7+.25*hot;mg=.92-.05*hot;mb=.7-.1*hot;if(cold>.5){mr*=.75;mg*=.9;mb*=.95}}
    tr*=mr;tg*=mg;tb*=mb;
   }
   const ao=[0,0,0,0],cx=x+nn[0],cy=y+nn[1],cz=z+nn[2];
   for(let k=0;k<4;k++){
    const a=SU[k]*2-1,q=SV[k]*2-1;
    const s1=o(cx+a*uu[0],cy+a*uu[1],cz+a*uu[2]),s2=o(cx+q*vv[0],cy+q*vv[1],cz+q*vv[2]);
    const c3=o(cx+a*uu[0]+q*vv[0],cy+a*uu[1]+q*vv[1],cz+a*uu[2]+q*vv[2]);
    ao[k]=(s1&&s2)?0:3-(s1+s2+c3);
   }
   addFace(A,f,x,y,z,tile,tr,tg,tb,ao,false);
  }
 }
 ch.mesh=mkMesh(A,matO,ox,oz,0);ch.wmesh=mkMesh(W,matW,ox,oz,1);ch.meshed=true;
}
function setBlock(x,y,z,id){
 if(y<0||y>=H)return;
 const ch=getChunk(x>>4,z>>4),i=(x&15)+16*((z&15)+16*y);
 ch.d[i]=id;if(y>ch.maxY)ch.maxY=y;
 const k=key(ch.cx,ch.cz);let e=edits.get(k);if(!e){e=new Map();edits.set(k,e)}e.set(i,id);
 const seen=new Set();
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
  const c=getChunk((x+dx)>>4,(z+dz)>>4);if(seen.has(c))continue;seen.add(c);if(c.meshed)remesh(c);
 }
}
/* ---------- sky objects ---------- */
function mkTex(fn,sz){const c=document.createElement('canvas');c.width=c.height=sz;fn(c.getContext('2d'),sz);const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;return t}
const sunT=mkTex((g,s)=>{g.fillStyle='#fff6b0';g.fillRect(8,8,s-16,s-16);g.fillStyle='#fffbe0';g.fillRect(16,16,s-32,s-32)},64);
const moonT=mkTex((g,s)=>{g.fillStyle='#d8dde8';g.fillRect(10,10,s-20,s-20);g.fillStyle='#aab0c0';for(let i=0;i<7;i++)g.fillRect(14+(i*17)%32,14+(i*11)%32,6,6)},64);
const bb=t=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.MeshBasicMaterial({map:t,transparent:true,fog:false,depthWrite:false}));scene.add(m);return m};
const sun=bb(sunT),moon=bb(moonT);
const starG=new THREE.BufferGeometry(),sp=[];
for(let i=0;i<500;i++){const a=Math.random()*6.283,y=Math.random()*1.6-.1,r=Math.sqrt(Math.max(0,1-y*y>0?1-y*y:0)||.01);sp.push(Math.cos(a)*r*800,y*800,Math.sin(a)*r*800)}
starG.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
const starM=new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false});
const stars=new THREE.Points(starG,starM);scene.add(stars);
const cloudT=mkTex((g,s)=>{g.fillStyle='#fff';for(let i=0;i<16;i++){const x=Math.random()*s,y=Math.random()*s,w=3+Math.random()*8,h=2+Math.random()*5;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)g.fillRect(x+a*s,y+b*s,w,h)}},32);
cloudT.wrapS=cloudT.wrapT=THREE.RepeatWrapping;cloudT.repeat.set(5,5);
const cloudM=new THREE.MeshBasicMaterial({map:cloudT,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false});
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),cloudM);clouds.rotation.x=-Math.PI/2;clouds.position.y=78;scene.add(clouds);
/* ---------- highlight / ghost / held block ---------- */
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0x000000,fog:false}));hl.visible=false;scene.add(hl);
const ghost=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.2,depthWrite:false,fog:false}));ghost.visible=false;scene.add(ghost);
const hmat=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5,depthTest:false,fog:false});
const held=new THREE.Mesh(new THREE.BufferGeometry(),hmat);held.renderOrder=999;held.frustumCulled=false;camera.add(held);
function blockGeo(id){const A={p:[],u:[],c:[],i:[]},T=TILE[id];for(let f=0;f<6;f++){const t=f===2?T[0]:f===3?T[2]:T[1],s=SH[f];addFace(A,f,-.5,-.5,-.5,t,s,s,s,null,false)}return mkGeo(A)}
/* ---------- hotbar ---------- */
let sel=0;const bar=document.getElementById('bar'),label=document.getElementById('label'),slots=[];
HB.forEach((id,i)=>{const s=document.createElement('div');s.className='slot';const c=document.createElement('canvas');c.width=c.height=16;
 const t=id===1?0:TILE[id][1];c.getContext('2d').drawImage(at,(t&3)*16,(t>>2)*16,16,16,0,0,16,16);
 if(id===1){const g=c.getContext('2d');g.drawImage(at,16,0,16,16,0,5,16,11)}
 s.appendChild(c);const n=document.createElement('i');n.textContent=i+1;s.appendChild(n);bar.appendChild(s);slots.push(s)});
let labT=0;
function select(i){sel=(i+9)%9;slots.forEach((s,k)=>s.classList.toggle('sel',k===sel));
 held.geometry.dispose();held.geometry=blockGeo(HB[sel]);label.textContent=NAMES[HB[sel]];label.style.opacity=1;labT=1.5;swing=.6}
let swing=0;
/* ---------- audio ---------- */
let AC=null,master,noiseBuf,muted=false;
function audio(){
 if(AC){if(AC.state==='suspended')AC.resume();return}
 try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 master=AC.createGain();master.gain.value=muted?0:.6;master.connect(AC.destination);
 noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const src=AC.createBufferSource();src.buffer=noiseBuf;src.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=380;
 const g=AC.createGain();g.gain.value=.05;const lfo=AC.createOscillator();lfo.frequency.value=.12;const lg=AC.createGain();lg.gain.value=.03;lfo.connect(lg);lg.connect(g.gain);lfo.start();
 src.connect(f);f.connect(g);g.connect(master);src.start();
 [110,164.8,220.5].forEach((fr,i)=>{const o=AC.createOscillator();o.type='sine';o.frequency.value=fr;const og=AC.createGain();og.gain.value=.012;
  const l2=AC.createOscillator();l2.frequency.value=.05+i*.03;const lg2=AC.createGain();lg2.gain.value=.008;l2.connect(lg2);lg2.connect(og.gain);l2.start();o.connect(og);og.connect(master);o.start()});
 setInterval(()=>{if(!paused&&bri>.6&&Math.random()<.4)chirp()},2500);
}
function burstN(dur,f0,f1,vol){if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=1.2;
 f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*.5,dur+.05)}
function tone(f0,f1,dur,vol,type){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
 const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02)}
function chirp(){tone(2200,3300,.08,.03);setTimeout(()=>tone(2600,3600,.07,.025),120)}
function sndBreak(id){const f=id===6?2600:(id===5||id===13)?800:(id===3||id>=9)?1300:600;burstN(.2,f,f/4,.9);tone(f/6,f/12,.12,.18,'square')}
function sndPlace(){burstN(.09,500,160,.6);tone(150,60,.1,.35)}
function sndStep(){burstN(.07,320,180,.2)}
/* ---------- state ---------- */
const P={x:0,y:40,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:false,fly:false,sneak:false,sprint:false,wet:false,eye:1.62};
const keys={};let locked=false,paused=true,ready=false,holding=false,mineT=0,tod=200,cT=0,bri=1,under=false,stepD=0,lastSpace=0;
const skyC=new THREE.Color(),C_DAY=new THREE.Color(.53,.78,.98),C_NIGHT=new THREE.Color(.015,.025,.07),C_DUSK=new THREE.Color(.98,.5,.3),sunDir=new THREE.Vector3();
function solid(x,y,z){const b=worldGet(x,y,z);return b!==0&&b!==7}
function hit(px_,py,pz){const x0=Math.floor(px_-.3),x1=Math.floor(px_+.3),y0=Math.floor(py),y1=Math.floor(py+1.8),z0=Math.floor(pz-.3),z1=Math.floor(pz+.3);
 for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(solid(x,y,z))return true;return false}
function sky(){
 const a=(tod/600-.25)*6.2831853,s=Math.sin(a);
 const day=sst(-.14,.28,s),dusk=Math.exp(-s*s/.025)*.7;
 skyC.copy(C_NIGHT).lerp(C_DAY,day).lerp(C_DUSK,dusk);bri=.17+.83*day;
 if(under){skyC.setRGB(.08,.22,.45).multiplyScalar(.25+.75*day);scene.fog.near=.5;scene.fog.far=22}else{scene.fog.near=48;scene.fog.far=92}
 scene.background.copy(skyC);scene.fog.color.copy(skyC);
 const r=Math.min(1,bri*(1+.15*dusk)),b=bri*(1-.3*dusk);
 matO.color.setRGB(r,bri,b);matW.color.setRGB(r,bri,b);cloudM.color.setRGB(r,bri,Math.min(1,b+.05));hmat.color.setRGB(.55+.45*bri,.55+.45*bri,.55+.45*bri);
 sunDir.set(Math.cos(a),s,.25).normalize();
 sun.position.copy(camera.position).addScaledVector(sunDir,600);sun.lookAt(camera.position);sun.visible=s>-.03;
 moon.position.copy(camera.position).addScaledVector(sunDir,-600);moon.lookAt(camera.position);moon.visible=s<.03;
 stars.position.copy(camera.position);stars.rotation.z=a;starM.opacity=1-sst(-.3,.1,s);stars.visible=starM.opacity>.01;
 clouds.position.x=camera.position.x;clouds.position.z=camera.position.z;
 cloudT.offset.set(camera.position.x/1500*5+cT*.003,-camera.position.z/1500*5);
}
/* ---------- raycast ---------- */
const REACH=5.2,dirV=new THREE.Vector3();
function ray(){
 const o=camera.position;camera.getWorldDirection(dirV);const d=dirV;
 let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);
 const sx=d.x>0?1:-1,sy=d.y>0?1:-1,sz=d.z>0?1:-1;
 const dx=d.x!==0?Math.abs(1/d.x):Infinity,dy=d.y!==0?Math.abs(1/d.y):Infinity,dz=d.z!==0?Math.abs(1/d.z):Infinity;
 let tx=d.x!==0?(sx>0?x+1-o.x:o.x-x)*dx:Infinity,ty=d.y!==0?(sy>0?y+1-o.y:o.y-y)*dy:Infinity,tz=d.z!==0?(sz>0?z+1-o.z:o.z-z)*dz:Infinity;
 let t=0,n=[0,0,0];
 for(let i=0;i<24;i++){
  if(solid(x,y,z))return{x,y,z,n};
  if(tx<ty&&tx<tz){t=tx;x+=sx;tx+=dx;n=[-sx,0,0]}else if(ty<tz){t=ty;y+=sy;ty+=dy;n=[0,-sy,0]}else{t=tz;z+=sz;tz+=dz;n=[0,0,-sz]}
  if(t>REACH)return null;
 }
 return null;
}
function overlaps(x,y,z){return x<P.x+.3&&x+1>P.x-.3&&y<P.y+1.8&&y+1>P.y&&z<P.z+.3&&z+1>P.z-.3}
/* ---------- particles ---------- */
const pg=new THREE.BoxGeometry(.12,.12,.12),parts=[];
for(let i=0;i<64;i++){const m=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({color:0xffffff}));m.visible=false;scene.add(m);parts.push({m,v:new THREE.Vector3(),l:0})}
function burst(x,y,z,id){const c=AVG[id];let n=0;
 for(const p of parts){if(p.l>0)continue;p.l=.8+Math.random()*.7;const k=(.75+Math.random()*.4)*(.35+.65*bri);p.m.material.color.setRGB(c[0]*k,c[1]*k,c[2]*k);
  p.m.position.set(x+.5+(Math.random()-.5)*.8,y+.5+(Math.random()-.5)*.8,z+.5+(Math.random()-.5)*.8);
  p.v.set((Math.random()-.5)*4,Math.random()*3+1,(Math.random()-.5)*4);p.m.scale.setScalar(1);p.m.visible=true;if(++n>=14)break}}
function partsStep(dt){for(const p of parts){if(p.l<=0)continue;p.l-=dt;if(p.l<=0){p.m.visible=false;continue}
 p.v.y-=20*dt;p.m.position.addScaledVector(p.v,dt);p.m.scale.setScalar(Math.min(1,p.l*2))}}
/* ---------- actions ---------- */
function doBreak(){const t=ray();if(!t)return;const id=worldGet(t.x,t.y,t.z);if(id===9)return;
 setBlock(t.x,t.y,t.z,0);burst(t.x,t.y,t.z,id);sndBreak(id);swing=1}
function doPlace(){const t=ray();if(!t||(!t.n[0]&&!t.n[1]&&!t.n[2]))return;
 const x=t.x+t.n[0],y=t.y+t.n[1],z=t.z+t.n[2];const b=worldGet(x,y,z);if(b!==0&&b!==7)return;
 if(y<0||y>=H||overlaps(x,y,z))return;setBlock(x,y,z,HB[sel]);sndPlace();swing=1}
/* ---------- input ---------- */
const ov=document.getElementById('ov'),ovmsg=document.getElementById('ovmsg'),canvas=renderer.domElement;
ov.addEventListener('click',()=>{if(!ready)return;audio();try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;paused=!locked;ov.style.display=locked?'none':'flex';
 if(!locked){for(const k in keys)keys[k]=false;holding=false;ovmsg.textContent='Paused - click to resume'}});
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('mousemove',e=>{if(!locked)return;P.yaw-=e.movementX*.0022;P.pitch-=e.movementY*.0022;const m=Math.PI/2-.005;P.pitch=Math.max(-m,Math.min(m,P.pitch))});
document.addEventListener('mousedown',e=>{if(!locked)return;e.preventDefault();if(e.button===0){holding=true;mineT=.22;doBreak()}else if(e.button===2)doPlace()});
document.addEventListener('mouseup',e=>{if(e.button===0)holding=false});
addEventListener('wheel',e=>{e.preventDefault();if(locked)select(sel+(e.deltaY>0?1:-1))},{passive:false});
addEventListener('keydown',e=>{
 if(e.code==='Space'||e.code==='Tab'||e.code.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;keys[e.code]=true;
 if(e.code==='KeyM'){muted=!muted;if(master)master.gain.value=muted?0:.6}
 if(!locked)return;
 const m=/^Digit([1-9])$/.exec(e.code);if(m)select(+m[1]-1);
 if(e.code==='KeyF')P.fly=!P.fly;
 if(e.code==='KeyN')tod=(tod+75)%600;
 if(e.code==='Space'){const n=performance.now();if(n-lastSpace<300){P.fly=!P.fly;lastSpace=0}else lastSpace=n}
});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;holding=false});
/* ---------- player step ---------- */
function move(dt){
 const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),rt=(keys.KeyD?1:0)-(keys.KeyA?1:0),moving=fw||rt;
 let wx=0,wz=0;
 if(moving){const l=Math.hypot(fw,rt),f=fw/l,r=rt/l,sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);wx=-sy*f+cy*r;wz=-cy*f-sy*r}
 P.sneak=!!keys.KeyC&&!P.fly;P.sprint=!!(keys.ShiftLeft||keys.ShiftRight)&&!!moving&&!P.sneak;
 P.wet=worldGet(Math.floor(P.x),Math.floor(P.y+.4),Math.floor(P.z))===7;
 let sp=P.fly?(P.sprint?20:10):P.sneak?1.8:P.sprint?7:4.3;if(P.wet&&!P.fly)sp*=.55;
 const tx=wx*sp,tz=wz*sp;
 if(P.ground||P.fly||P.wet){P.vx=tx;P.vz=tz}else{const a=Math.min(1,dt*6);P.vx+=(tx-P.vx)*a;P.vz+=(tz-P.vz)*a}
 if(P.fly)P.vy=((keys.Space?1:0)-(keys.KeyC?1:0))*(P.sprint?14:8);
 else if(P.wet){P.vy-=10*dt;if(P.vy<-1.6)P.vy=-1.6;
  if(keys.Space){P.vy=Math.min(P.vy+30*dt,3.4);if(worldGet(Math.floor(P.x),Math.floor(P.y+1.3),Math.floor(P.z))!==7)P.vy=7.2}}
 else{P.vy-=28*dt;if(P.vy<-50)P.vy=-50;if(keys.Space&&P.ground)P.vy=8.3}
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(P.vx),Math.abs(P.vy),Math.abs(P.vz))*dt/.1)),sd=dt/n,sg=P.sneak&&P.ground;
 for(let i=0;i<n;i++){
  const nx=P.x+P.vx*sd;if(hit(nx,P.y,P.z)||(sg&&!hit(nx,P.y-.05,P.z)))P.vx=0;else P.x=nx;
  const nz_=P.z+P.vz*sd;if(hit(P.x,P.y,nz_)||(sg&&!hit(P.x,P.y-.05,nz_)))P.vz=0;else P.z=nz_;
  const ny=P.y+P.vy*sd;
  if(hit(P.x,ny,P.z)){if(P.vy<0)P.y=Math.floor(ny)+1;else P.y=Math.floor(ny+1.8)-1.8-1e-4;P.vy=0}else P.y=ny;
 }
 P.ground=P.vy<=0&&hit(P.x,P.y-.02,P.z);
 if(P.ground&&moving&&!P.wet){stepD+=Math.hypot(P.vx,P.vz)*dt;if(stepD>(P.sprint?1.9:2.3)){stepD=0;sndStep()}}
 P.eye+=((P.sneak?1.32:1.62)-P.eye)*Math.min(1,dt*12);
 const tf=72+(P.sprint?12:0);camera.fov+=(tf-camera.fov)*Math.min(1,dt*7);camera.updateProjectionMatrix();
}
/* ---------- streaming ---------- */
let lcx=1e9,lcz=1e9,todo=[],tick=0;
function stream(){
 const cx=Math.floor(P.x)>>4,cz=Math.floor(P.z)>>4;
 if(cx!==lcx||cz!==lcz||(++tick%90===0)){
  lcx=cx;lcz=cz;todo=[];
  for(let dz=-R;dz<=R;dz++)for(let dx=-R;dx<=R;dx++){const d2=dx*dx+dz*dz;if(d2>R*R+1)continue;
   const c=chunks.get(key(cx+dx,cz+dz));if(!c||!c.meshed)todo.push({cx:cx+dx,cz:cz+dz,d2})}
  todo.sort((a,b)=>a.d2-b.d2);
  for(const[k,c]of chunks){const d=Math.max(Math.abs(c.cx-cx),Math.abs(c.cz-cz));if(d>R+1&&c.meshed)unmesh(c);if(d>R+3)chunks.delete(k)}
 }
 if(todo.length){const t=todo.shift(),c=getChunk(t.cx,t.cz);if(!c.meshed)remesh(c)}
}
/* ---------- main loop ---------- */
const hud=document.getElementById('hud'),uw=document.getElementById('uw'),BIO=['Plains','Desert','Forest','Snowy Mountains'];
let last=performance.now(),fr=0,ft=0,fps=0,hudT=0;
function loop(now){
 requestAnimationFrame(loop);
 let raw=(now-last)/1000;last=now;if(raw<=0)raw=.001;fr++;ft+=raw;if(ft>=.5){fps=Math.round(fr/ft);fr=0;ft=0}
 const dt=Math.min(raw,.05);
 if(ready&&!paused){
  tod=(tod+dt)%600;cT+=dt;
  move(dt);
  if(holding){mineT-=dt;if(mineT<=0){mineT=.22;doBreak()}}
  partsStep(dt);stream();
  wtex.offset.x=(cT*.04)%1;wtex.offset.y=Math.sin(cT*.6)*.08;
  swing=Math.max(0,swing-dt*5);
  if(labT>0){labT-=dt;if(labT<=0)label.style.opacity=0}
 }
 camera.position.set(P.x,P.y+P.eye,P.z);camera.rotation.set(P.pitch,P.yaw,0);
 const hb=worldGet(Math.floor(camera.position.x),Math.floor(camera.position.y),Math.floor(camera.position.z));
 under=hb===7;uw.style.display=under?'block':'none';
 sky();
 held.position.set(.52,-.46-swing*.12,-.85+swing*.1);held.rotation.set(.15-swing*.9,.55,0);held.scale.setScalar(.3);
 if(ready&&locked){
  const t=ray();
  if(t){hl.visible=true;hl.position.set(t.x+.5,t.y+.5,t.z+.5);
   const gx=t.x+t.n[0],gy=t.y+t.n[1],gz=t.z+t.n[2];
   const ok=(t.n[0]||t.n[1]||t.n[2])&&!overlaps(gx,gy,gz)&&gy>=0&&gy<H&&!solid(gx,gy,gz);
   ghost.visible=!!ok;if(ok){ghost.position.set(gx+.5,gy+.5,gz+.5)}}
  else{hl.visible=false;ghost.visible=false}
 }else{hl.visible=false;ghost.visible=false}
 hudT+=raw;
 if(hudT>.2){hudT=0;const c=col(Math.floor(P.x),Math.floor(P.z)),hr=(tod/600*24+0)%24;
  hud.textContent='FPS '+fps+'\nXYZ '+Math.floor(P.x)+' '+Math.floor(P.y)+' '+Math.floor(P.z)+'\nSeed '+S+'\nBiome '+BIO[c.bio]+'\nTime '+String(Math.floor(hr)).padStart(2,'0')+':'+String(Math.floor((hr%1)*60)).padStart(2,'0')+(P.fly?'\nFLYING':'')}
 renderer.render(scene,camera);
}
/* ---------- init ---------- */
select(0);
setTimeout(()=>{
 let sx=0,sz=0,found=false;
 for(let r=0;r<150&&!found;r+=2){
  for(let a=-r;a<=r&&!found;a+=2){for(const[x,z]of[[a,-r],[a,r],[-r,a],[r,a]]){
   const c=col(x,z);if(c.h<SEA+2||c.surf===4&&c.bio!==1)continue;
   if(cave(x,c.h,z,c.h))continue;
   let ok=true;for(let k=1;k<=4;k++)if(worldGet(x,c.h+k,z)!==0)ok=false;
   if(ok&&worldGet(x,c.h,z)!==0&&worldGet(x,c.h,z)!==7){sx=x;sz=z;found=true;break}}}
 }
 P.x=sx+.5;P.z=sz+.5;const c=col(sx,sz);P.y=c.h+1;
 while(hit(P.x,P.y,P.z)&&P.y<H-3)P.y++;
 P.yaw=0;
 const pcx=sx>>4,pcz=sz>>4,L=[];
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)L.push(getChunk(pcx+dx,pcz+dz));
 for(const ch of L)remesh(ch);
 camera.position.set(P.x,P.y+P.eye,P.z);sky();
 ready=true;ovmsg.textContent='Click to play';
 requestAnimationFrame(loop);
},30);
})();
</script>
</body></html>
```
