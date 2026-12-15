```html
<!DOCTYPE html>
<!--
VOXEL FRONTIER - extras beyond the checklist:
- Biome grass/leaf tint blends continuously from smooth temperature/moisture noise (no hard biome seams).
- Cheap sky-exposure shading: caves, overhang undersides and deep holes go dark, like real light.
- Mountains get rock bands between the grass line and the snow line; cliffs and true overhangs.
- Warm dusk/dawn horizon, moon, stars, fog color tracks the horizon, clouds dim at night.
- Scrolling animated water texture, underwater tint and short fog, swimming physics.
- Held-block viewmodel with swing, bob and swap animation; translucent placement ghost.
- Procedural WebAudio: material-specific break/place/footsteps, wind bed, daytime bird chirps, M mutes.
- Seed shown in HUD and settable with ?seed=NNN; Esc/P pause freezes time, clouds, particles and physics.
-->
<html lang="en">
<head>
<meta charset="utf-8">
<title>Voxel Frontier</title>
<script>const SEED=1337;</script>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:Consolas,Menlo,monospace;color:#fff;user-select:none}
canvas#c{display:block;width:100%;height:100%}
#cross{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;mix-blend-mode:difference}
#cross:before,#cross:after{content:"";position:absolute;background:#fff}
#cross:before{left:-10px;top:-1px;width:20px;height:2px}
#cross:after{left:-1px;top:-10px;width:2px;height:20px}
#hud{position:fixed;left:8px;top:8px;font-size:13px;line-height:1.35;text-shadow:1px 1px 2px #000,0 0 3px #000;pointer-events:none;white-space:pre}
#hot{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none}
.slot{position:relative;width:44px;height:44px;background:rgba(0,0,0,.45);border:3px solid #555;box-sizing:border-box}
.slot canvas{width:100%;height:100%;image-rendering:pixelated;display:block}
.slot i{position:absolute;left:2px;top:0;font-size:10px;font-style:normal;text-shadow:1px 1px 1px #000}
.slot.sel{border-color:#fff;transform:scale(1.12);background:rgba(255,255,255,.18)}
#bname{position:fixed;left:50%;bottom:66px;transform:translateX(-50%);font-size:14px;text-shadow:1px 1px 2px #000;opacity:0;transition:opacity .4s;pointer-events:none}
#uw{position:fixed;inset:0;background:rgba(30,80,190,.38);display:none;pointer-events:none}
#ov{position:fixed;inset:0;background:rgba(10,14,24,.78);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:5}
.card{text-align:center;max-width:620px;padding:20px 30px;background:rgba(0,0,0,.5);border:2px solid #666}
.card h1{margin:0 0 6px;letter-spacing:4px;font-size:30px}
.card table{margin:10px auto;text-align:left;font-size:13px;border-spacing:14px 2px}
.card td:first-child{color:#ffd86b}
#help{position:fixed;right:8px;top:8px;display:none;background:rgba(0,0,0,.6);padding:8px 12px;font-size:12px;line-height:1.5;pointer-events:none;white-space:pre}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="uw"></div>
<div id="cross"></div>
<div id="hud"></div>
<div id="help"></div>
<div id="bname"></div>
<div id="hot"></div>
<div id="ov"><div class="card"><h1>VOXEL FRONTIER</h1><p id="msg">Generating world...</p>
<table id="ctl"></table><p style="font-size:12px;opacity:.7">Esc pauses. Click to (re)take control.</p></div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
(function(){'use strict';
/* ---------- constants & noise ---------- */
const qs=new URLSearchParams(location.search);let SD=SEED;
if(qs.has('seed')){const v=parseInt(qs.get('seed'));if(!isNaN(v))SD=v|0;}
const H=64,SEA=22,R=6;
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t, sm=t=>t*t*(3-2*t);
function hs(x,y,z,s){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,1274126177)^Math.imul((SD+s)|0,1013904223);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function n2(x,z,s){const ix=Math.floor(x),iz=Math.floor(z),fx=sm(x-ix),fz=sm(z-iz);
const a=hs(ix,0,iz,s),b=hs(ix+1,0,iz,s),c=hs(ix,0,iz+1,s),d=hs(ix+1,0,iz+1,s);
const t=a+(b-a)*fx,u=c+(d-c)*fx;return(t+(u-t)*fz)*2-1}
function n3(x,y,z,s){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=sm(x-ix),fy=sm(y-iy),fz=sm(z-iz);
const g=(a,b,c)=>hs(ix+a,iy+b,iz+c,s);
const x00=lerp(g(0,0,0),g(1,0,0),fx),x10=lerp(g(0,1,0),g(1,1,0),fx),x01=lerp(g(0,0,1),g(1,0,1),fx),x11=lerp(g(0,1,1),g(1,1,1),fx);
return lerp(lerp(x00,x10,fy),lerp(x01,x11,fy),fz)*2-1}
function fbm2(x,z,s,o){let a=1,f=1,sum=0,tot=0;for(let i=0;i<o;i++){sum+=n2(x*f,z*f,s+i*7)*a;tot+=a;a*=.5;f*=2}return sum/tot}

/* ---------- procedural atlas ---------- */
const AT=document.createElement('canvas');AT.width=128;AT.height=48;const actx=AT.getContext('2d');
let rs=12345;const rnd=()=>{rs=(rs*16807)%2147483647;return rs/2147483647};
const jit=(b,v)=>{const n=(rnd()-.5)*v;return[b[0]+n,b[1]+n,b[2]+n]};
function tile(i,fn){const tx=(i%8)*16,ty=((i/8)|0)*16;for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=fn(x,y);if(!c)continue;actx.fillStyle='rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')';actx.fillRect(tx+x,ty+y,1,1)}}
const stoneT=()=>rnd()<.1?jit([95,95,95],10):jit([128,128,128],26);
tile(0,()=>jit([175,175,175],50));
tile(1,(x,y)=>{const f=3+(((x*7+3)%5)>2?1:0)+(rnd()<.3?1:0);return y<f?jit([95,165,50],30):jit([134,96,67],26)});
tile(2,()=>rnd()<.12?jit([100,70,48],10):jit([134,96,67],24));
tile(3,stoneT);
tile(4,()=>jit([219,207,160],16));
tile(5,(x)=>jit(x%4===0?[78,60,36]:[104,82,52],14));
tile(6,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6.5?jit([90,70,42],10):jit(((d|0)%2)?[178,144,92]:[150,118,72],10)});
tile(7,()=>rnd()<.28?jit([85,85,85],20):jit([175,175,175],45));
tile(9,()=>jit([245,248,252],10));
tile(10,()=>jit(rnd()<.3?[30,30,30]:[75,75,75],34));
const PTS=[[3,4],[10,3],[7,10],[12,12],[2,12],[13,7]];
function ore(i,c){tile(i,(x,y)=>{for(const p of PTS)if(Math.hypot(x-p[0],y-p[1])<1.7)return jit(c,24);return stoneT()})}
ore(11,[25,25,25]);ore(12,[216,168,138]);
tile(13,(x,y)=>(y%4===3||(x+((y>>2)%2)*8)%16===0)?jit([120,88,50],10):jit([178,140,86],16));
tile(14,(x,y)=>(x===0||x===15)?jit([30,85,30],10):((x+y*3)%7===0?[220,230,180]:jit([55,128,45],18)));
tile(15,(x,y)=>Math.min(x,y,15-x,15-y)<2?jit([35,95,35],8):jit([60,135,50],14));
function flower(c){return(x,y)=>{if(x>=7&&x<=8&&y>=7)return jit([60,140,50],20);if(y>=3&&y<=6&&x>=5&&x<=10)return(x>=7&&x<=8&&y>=4&&y<=5)?[250,220,60]:jit(c,30);if(y>=9&&(x===5||x===10)&&y<12)return jit([60,140,50],20);return null}}
tile(16,flower([215,40,40]));tile(17,flower([240,215,50]));
const HB2=[10,6,13,8,11,5,12,9,7,14,6,10,12,8,11,7];
tile(18,(x,y)=>(x%4===3||y<16-HB2[x])?null:jit([165,165,165],40));
const atlasTex=new THREE.CanvasTexture(AT);atlasTex.magFilter=atlasTex.minFilter=THREE.NearestFilter;atlasTex.generateMipmaps=false;
const WC=document.createElement('canvas');WC.width=WC.height=32;const wctx=WC.getContext('2d');
for(let y=0;y<32;y++)for(let x=0;x<32;x++){const w=Math.sin(x*.5+Math.sin(y*.4)*2)*Math.cos(y*.45+Math.sin(x*.3)*2);const v=50+w*22+(hs(x,y,0,3)-.5)*22;wctx.fillStyle='rgb('+(v*.5|0)+','+((v+60)|0)+','+((v+150)|0)+')';wctx.fillRect(x,y,1,1)}
const waterTex=new THREE.CanvasTexture(WC);waterTex.wrapS=waterTex.wrapT=THREE.RepeatWrapping;waterTex.magFilter=waterTex.minFilter=THREE.NearestFilter;waterTex.generateMipmaps=false;
function TL(b,f){switch(b){case 1:return f===4?0:f===5?2:1;case 2:return 2;case 3:return 3;case 4:return 4;case 5:return f>=4?6:5;case 6:return 7;case 8:return 9;case 9:return 10;case 10:return 11;case 11:return 12;case 12:return 13;case 13:return f>=4?15:14;case 16:return 16;case 17:return 17;case 18:return 18}return 3}
const NAMES={1:'Grass',2:'Dirt',3:'Stone',4:'Sand',5:'Log',6:'Leaves',8:'Snow',12:'Planks',13:'Cactus'};
const HB=[1,2,3,4,5,12,6,8,13];
const PC={};for(const b of[1,2,3,4,5,6,8,9,10,11,12,13,16,17,18]){const tl=TL(b,b===1?1:2),d=actx.getImageData((tl%8)*16,((tl/8)|0)*16,16,16).data;let r=0,g=0,bl=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>128){r+=d[i];g+=d[i+1];bl+=d[i+2];n++}n=n||1;let c=[r/n/255,g/n/255,bl/n/255];if(tl===0||tl===7||tl===18)c=[c[0]*.5,c[1]*.82,c[2]*.32];PC[b]=c}

/* ---------- world generation ---------- */
function col(wx,wz){
const t=Math.max(-1,Math.min(1,fbm2(wx/120,wz/120,11,2)*2)),m=Math.max(-1,Math.min(1,fbm2(wx/120,wz/120,23,2)*2));
const mw=ss(.05,.6,fbm2(wx/170,wz/170,31,2)*2);
const cold=ss(-.25,-.5,t),hot=ss(.2,.45,t)*ss(0,-.25,m),fw=ss(0,.3,m)*(1-cold)*(1-hot);
const hills=fbm2(wx/64,wz/64,41,3)*1.8,amp=5+5*fw+mw*22+cold*8;
const rg=1-Math.abs(n2(wx/60,wz/60,47));
let h=SEA+4+hills*amp+fbm2(wx/13,wz/13,43,2)*2.2+mw*rg*rg*12;
const oc=ss(-.3,-.6,fbm2(wx/230,wz/230,51,2)*2);
h=h*(1-oc)+(SEA-10+hills*3)*oc;
const wn=n2(wx/130+n2(wz/50,wx/50,53)*.6,wz/130,61);
const rv=(1-ss(.015,.07,Math.abs(wn)))*(1-oc)*(1-mw);
if(rv>0&&h>SEA-3)h+=((SEA-3)-h)*rv;
h=Math.max(3,Math.min(H-14,Math.floor(h)));
return{h,t,m,mw,cold,hot,fw,oc}}
function surf(y,c){if(y<=SEA+1)return 4;if(c.hot>.5)return 4;if(y>=46||c.cold>.55)return 8;if(c.mw>.5&&y>=SEA+15)return 3;return 1}
const subOf=s=>s===4?4:s===3?3:2;
const chunks=new Map(),ck=(cx,cz)=>(cx+32768)*65536+(cz+32768);
function getB(x,y,z){if(y<0)return 9;if(y>=H)return 0;const ch=chunks.get(ck(x>>4,z>>4));if(!ch)return-1;return ch.B[(x&15)+16*(z&15)+256*y]}
function genChunk(cx,cz){
const B=new Uint8Array(16*16*H),hm=new Uint8Array(256),tm=new Uint8Array(512),cols=[];
for(let z=0;z<16;z++)for(let x=0;x<16;x++){
const wx=cx*16+x,wz=cz*16+z,c=col(wx,wz),ci=x+16*z;cols[ci]=c;
tm[ci*2]=(c.t*127+128)|0;tm[ci*2+1]=(c.m*127+128)|0;
const ea=ss(.35,.7,c.mw)*6,h=c.h;let d=-1,st=1,hset=false;
for(let y=H-1;y>=0;y--){
let sol;if(y<=h-ea)sol=true;else if(y>h+ea)sol=false;else sol=ea>0?(y<h+n3(wx/18,y/12,wz/18,71)*ea):(y<=h);
let b;
if(sol){d=d<0?0:d+1;
if(y===0)b=9;else if(y===1&&hs(wx,y,wz,5)<.5)b=9;
else{if(d===0){st=surf(y,c);b=st}else b=d<4?subOf(st):3}
if(b===3){const r=hs(wx,y,wz,9);if(y<h-1&&y>2){if(r<.016&&y<52)b=10;else if(r>.992&&y<26)b=11}}
if(b>1&&b!==9&&y>=3&&y<(c.mw>.3?h+1:h-3)&&(h>SEA+2||y<h-8)){
const a=n3(wx*.045,y*.07,wz*.045,81),e=n3(wx*.045+57,y*.07+13,wz*.045+91,83);if(a*a+e*e<.016)b=0}
}else{b=y<=SEA?7:0;d=-1}
B[ci+256*y]=b;if(!hset&&b>0&&b!==7){hm[ci]=y;hset=true}}
}
for(let z=0;z<16;z++)for(let x=0;x<16;x++){const c=cols[x+16*z],h=c.h,wx=cx*16+x,wz=cz*16+z,ci=x+16*z;
if(c.mw<.3&&h>SEA+1&&B[ci+256*h]===1&&B[ci+256*(h+1)]===0){const r=hs(wx,0,wz,13);
if(r<.04)B[ci+256*(h+1)]=hs(wx,1,wz,14)<.5?16:17;else if(r<.2+.15*c.fw)B[ci+256*(h+1)]=18}}
const put=(x,y,z,b,hard)=>{const lx=x-cx*16,lz=z-cz*16;if(lx<0||lx>15||lz<0||lz>15||y<0||y>=H)return;const i=lx+16*lz+256*y,cur=B[i];if(cur===0||cur>=16||(hard&&cur===6))B[i]=b};
for(let wz=cz*16-3;wz<cz*16+19;wz++)for(let wx=cx*16-3;wx<cx*16+19;wx++){
const r=hs(wx,0,wz,17);if(r>.04)continue;const c=col(wx,wz);if(c.mw>=.3||c.h<=SEA+1)continue;
const s=surf(c.h,c);let kind=0,p=0;
if(s===1){kind=1;p=.004+.034*c.fw}else if(s===8){kind=2;p=.016}else if(s===4&&c.hot>.5&&c.h>SEA+2){kind=3;p=.007}
if(!kind||r>=p)continue;
const h=c.h,r2=hs(wx,3,wz,19);
if(kind===1){const th=4+Math.floor(r2*3);
for(let y=h+th-1;y<=h+th+2;y++){const rad=y>=h+th+1?(y===h+th+1?1:0):2;
for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){if(rad===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&hs(wx+dx,y,wz+dz,21)<.5)continue;if(rad===1&&y===h+th+2&&Math.abs(dx)+Math.abs(dz)>1)continue;put(wx+dx,y,wz+dz,6,false)}}
for(let y=h+1;y<=h+th;y++)put(wx,y,wz,5,true)}
else if(kind===2){const th=6+Math.floor(r2*3);
for(let dy=0;h+th+1-dy>=h+3;dy++){const y=h+th+1-dy,rad=Math.ceil(dy/2);
for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){if(rad>=2&&Math.abs(dx)===rad&&Math.abs(dz)===rad)continue;put(wx+dx,y,wz+dz,6,false)}}
for(let y=h+1;y<=h+th;y++)put(wx,y,wz,5,true)}
else{const th=1+Math.floor(r2*3);for(let y=h+1;y<=h+th;y++)put(wx,y,wz,13,true)}}
return{cx,cz,B,hm,tm,meshes:[],edited:false,meshed:false}}

/* ---------- renderer ---------- */
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.autoClear=false;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x88bbee,40,92);
const camera=new THREE.PerspectiveCamera(72,1,.05,700);camera.rotation.order='YXZ';scene.add(camera);
const handScene=new THREE.Scene(),handCam=new THREE.PerspectiveCamera(60,1,.01,10);
const matT=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true});
const matP=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,alphaTest:.5,side:THREE.DoubleSide});
const matW=new THREE.MeshBasicMaterial({map:waterTex,transparent:true,opacity:.68,side:THREE.DoubleSide,depthWrite:false});
const matH=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true});
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();handCam.aspect=w/h;handCam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

/* ---------- meshing ---------- */
const FD=[{n:[1,0,0],o:[1,0,1],u:[0,0,-1],v:[0,1,0],s:.8},{n:[-1,0,0],o:[0,0,0],u:[0,0,1],v:[0,1,0],s:.8},
{n:[0,0,1],o:[0,0,1],u:[1,0,0],v:[0,1,0],s:.65},{n:[0,0,-1],o:[1,0,0],u:[-1,0,0],v:[0,1,0],s:.65},
{n:[0,1,0],o:[0,1,1],u:[1,0,0],v:[0,0,-1],s:1},{n:[0,-1,0],o:[0,0,0],u:[1,0,0],v:[0,0,1],s:.5}];
const AOF=[.5,.68,.84,1],OP=new Uint8Array(32);[1,2,3,4,5,6,8,9,10,11,12,13].forEach(i=>OP[i]=1);
const SOL=b=>b<0||(b>0&&b!==7&&b<16);
function tintCol(t,m){const cold=ss(-.25,-.5,t),hot=ss(.2,.45,t)*ss(0,-.25,m),fw=ss(0,.3,m)*(1-cold)*(1-hot);
let r=lerp(.55,.28,fw),g=lerp(.82,.62,fw),b=lerp(.32,.22,fw);
r=lerp(r,.78,hot);g=lerp(g,.74,hot);b=lerp(b,.36,hot);r=lerp(r,.5,cold);g=lerp(g,.72,cold);b=lerp(b,.6,cold);return[r,g,b]}
const newG=()=>({p:[],c:[],u:[],i:[]});
function clearMesh(ch){for(const m of ch.meshes){scene.remove(m);m.geometry.dispose()}ch.meshes=[]}
function mkMesh(G,mat,ch,noCol){if(!G.i.length)return;const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));if(!noCol)g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));
g.setAttribute('uv',new THREE.Float32BufferAttribute(G.u,2));g.setIndex(G.i);g.computeBoundingSphere();
const m=new THREE.Mesh(g,mat);m.position.set(ch.cx*16,0,ch.cz*16);scene.add(m);ch.meshes.push(m);return m}
function buildMesh(ch){clearMesh(ch);
const T=newG(),Pl=newG(),W=newG(),B=ch.B,hm=ch.hm,ox=ch.cx*16,oz=ch.cz*16;
const tint=new Float32Array(768);
for(let i=0;i<256;i++){const c=tintCol((ch.tm[i*2]-128)/127,(ch.tm[i*2+1]-128)/127);tint[i*3]=c[0];tint[i*3+1]=c[1];tint[i*3+2]=c[2]}
const gb=(x,y,z)=>(x>=0&&x<16&&z>=0&&z<16&&y>=0&&y<H)?B[x+16*z+256*y]:getB(ox+x,y,oz+z);
const so=(x,y,z)=>{const b=gb(x,y,z);return(b<0||OP[b])?1:0};
const W1=[1,1,1];
function addFace(G,x,y,z,f,tl,tn,L){
const F=FD[f],n=F.n,u=F.u,v=F.v,o=F.o,bx=x+n[0],by=y+n[1],bz=z+n[2];
const tc=tl%8,tr=(tl/8)|0,u0=tc/8+.0007,v0=1-(tr+1)/3+.0007,uw=1/8-.0014,vw=1/3-.0014,base=G.p.length/3,ao=[0,0,0,0];
for(let k=0;k<4;k++){const cu=(k===1||k===2)?1:0,cv=k>=2?1:0,du=cu?1:-1,dv=cv?1:-1;
G.p.push(x+o[0]+cu*u[0]+cv*v[0],y+o[1]+cu*u[1]+cv*v[1],z+o[2]+cu*u[2]+cv*v[2]);
const s1=so(bx+du*u[0],by+du*u[1],bz+du*u[2]),s2=so(bx+dv*v[0],by+dv*v[1],bz+dv*v[2]),c=so(bx+du*u[0]+dv*v[0],by+du*u[1]+dv*v[1],bz+du*u[2]+dv*v[2]);
const a=(s1&&s2)?0:3-(s1+s2+c);ao[k]=a;const sh=F.s*AOF[a]*L;G.c.push(sh*tn[0],sh*tn[1],sh*tn[2]);G.u.push(u0+cu*uw,v0+cv*vw)}
if(ao[0]+ao[2]>=ao[1]+ao[3])G.i.push(base,base+1,base+2,base,base+2,base+3);else G.i.push(base+1,base+2,base+3,base+1,base+3,base)}
for(let y=0;y<H;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){
const b=B[x+16*z+256*y];if(!b)continue;const ci=x+16*z,dp=hm[ci]-y,L=dp<=1?1:Math.max(.3,1-(dp-1)*.09);
if(b>=16){const tn=b===18?[tint[ci*3],tint[ci*3+1],tint[ci*3+2]]:W1,tc=b%8,tr=(b/8)|0,u0=tc/8,v0=1-(tr+1)/3,bs=Pl.p.length/3;
const q=[[.1,0,.1,0,0],[.9,0,.9,1,0],[.9,1,.9,1,1],[.1,1,.1,0,1],[.9,0,.1,0,0],[.1,0,.9,1,0],[.1,1,.9,1,1],[.9,1,.1,0,1]];
for(const p of q){Pl.p.push(x+p[0],y+p[1],z+p[2]);Pl.c.push(L*tn[0],L*tn[1],L*tn[2]);Pl.u.push(u0+p[3]/8,v0+p[4]/3)}
Pl.i.push(bs,bs+1,bs+2,bs,bs+2,bs+3,bs+4,bs+5,bs+6,bs+4,bs+6,bs+7);continue}
if(b===7){for(let f=0;f<5;f++){const n=FD[f].n,nb=gb(x+n[0],y+n[1],z+n[2]);if(nb===0||nb>=16){const F=FD[f],bs=W.p.length/3;
for(let k=0;k<4;k++){const cu=(k===1||k===2)?1:0,cv=k>=2?1:0;W.p.push(x+F.o[0]+cu*F.u[0]+cv*F.v[0],y+F.o[1]+cu*F.u[1]+cv*F.v[1],z+F.o[2]+cu*F.u[2]+cv*F.v[2]);W.u.push(cu,cv)}
W.i.push(bs,bs+1,bs+2,bs,bs+2,bs+3)}}continue}
for(let f=0;f<6;f++){const n=FD[f].n,nb=gb(x+n[0],y+n[1],z+n[2]);if(nb<0||OP[nb])continue;
const tl=TL(b,f),tn=(tl===0||tl===7)?[tint[ci*3]*(tl===7?.85:1),tint[ci*3+1]*(tl===7?.85:1),tint[ci*3+2]*(tl===7?.85:1)]:W1;
addFace(T,x,y,z,f,tl,tn,L)}}
mkMesh(T,matT,ch);mkMesh(Pl,matP,ch);mkMesh(W,matW,ch,true);ch.meshed=true}
function remeshAt(cx,cz){const ch=chunks.get(ck(cx,cz));if(ch&&ch.meshed)buildMesh(ch)}
function setB(x,y,z,b){const cx=x>>4,cz=z>>4,ch=chunks.get(ck(cx,cz));if(!ch||y<0||y>=H)return;
const lx=x&15,lz=z&15,ci=lx+16*lz;ch.B[ci+256*y]=b;ch.edited=true;
if(b>0&&b!==7&&b<16){if(y>ch.hm[ci])ch.hm[ci]=y}else if(y===ch.hm[ci]){let yy=y-1;while(yy>0){const v=ch.B[ci+256*yy];if(v>0&&v!==7&&v<16)break;yy--}ch.hm[ci]=yy}
const mx=lx===0?-1:lx===15?1:0,mz=lz===0?-1:lz===15?1:0;
buildMesh(ch);if(ch.meshed){}
if(mx)remeshAt(cx+mx,cz);if(mz)remeshAt(cx,cz+mz);if(mx&&mz)remeshAt(cx+mx,cz+mz)}

/* ---------- streaming ---------- */
let plx=1e9,plz=1e9,genQ=[],meshQ=[];
function plan(cx,cz){plx=cx;plz=cz;genQ=[];meshQ=[];
for(let dz=-R-1;dz<=R+1;dz++)for(let dx=-R-1;dx<=R+1;dx++){const d=Math.hypot(dx,dz);if(d>R+1.5)continue;const x=cx+dx,z=cz+dz;
if(!chunks.has(ck(x,z)))genQ.push([d,x,z]);if(d<=R+.5)meshQ.push([d,x,z])}
genQ.sort((a,b)=>a[0]-b[0]);meshQ.sort((a,b)=>a[0]-b[0]);
for(const[k,ch]of chunks){const d=Math.hypot(ch.cx-cx,ch.cz-cz);if(d>R+2.5&&ch.meshed){clearMesh(ch);ch.meshed=false}if(d>R+4&&!ch.edited)chunks.delete(k)}}
function nbOK(x,z){for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(!chunks.has(ck(x+dx,z+dz)))return false;return true}
function stream(bg,bm){const cx=Math.floor(P.x/16),cz=Math.floor(P.z/16);if(cx!==plx||cz!==plz)plan(cx,cz);
let t0=performance.now();
while(genQ.length&&performance.now()-t0<bg){const q=genQ.shift(),k=ck(q[1],q[2]);if(!chunks.has(k))chunks.set(k,genChunk(q[1],q[2]))}
t0=performance.now();
for(let i=0;i<meshQ.length&&performance.now()-t0<bm;){const q=meshQ[i],ch=chunks.get(ck(q[1],q[2]));
if(ch&&ch.meshed){meshQ.splice(i,1);continue}
if(ch&&nbOK(q[1],q[2])){buildMesh(ch);meshQ.splice(i,1);continue}i++}}
function ensure(cx,cz){const k=ck(cx,cz);if(!chunks.has(k))chunks.set(k,genChunk(cx,cz))}
function findSpawn(){for(let k=0;k<600;k++){const a=k*2.4,r=5*Math.sqrt(k),x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r),c=col(x,z);
if(c.mw>=.3||c.h<=SEA+2||surf(c.h,c)!==1)continue;ensure(x>>4,z>>4);
if(getB(x,c.h,z)===1&&getB(x,c.h+1,z)===0&&getB(x,c.h+2,z)===0&&getB(x,c.h+3,z)===0)return[x+.5,c.h+1.001,z+.5]}return[.5,40,.5]}

/* ---------- sky ---------- */
function sq(draw){const cv=document.createElement('canvas');cv.width=cv.height=32;draw(cv.getContext('2d'));const t=new THREE.CanvasTexture(cv);t.magFilter=t.minFilter=THREE.NearestFilter;return t}
const skyMat=t=>new THREE.MeshBasicMaterial({map:t,transparent:true,fog:false,depthWrite:false});
const sun=new THREE.Mesh(new THREE.PlaneGeometry(70,70),skyMat(sq(x=>{x.fillStyle='#fff3b0';x.fillRect(4,4,24,24);x.fillStyle='#fff';x.fillRect(8,8,16,16)})));
const moon=new THREE.Mesh(new THREE.PlaneGeometry(50,50),skyMat(sq(x=>{x.fillStyle='#d8dcee';x.fillRect(6,6,20,20);x.fillStyle='#b4bad2';x.fillRect(10,12,5,5);x.fillRect(18,18,4,4)})));
sun.renderOrder=-3;moon.renderOrder=-3;sun.frustumCulled=moon.frustumCulled=false;scene.add(sun,moon);
const sp=[];for(let i=0;i<500;i++){const a=Math.random()*6.283,y=Math.random()*2-.15,r=Math.sqrt(1-Math.min(1,y*y));sp.push(Math.cos(a)*r*450,y*450,Math.sin(a)*r*450)}
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
const starMat=new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false,opacity:0});
const stars=new THREE.Points(sg,starMat);stars.frustumCulled=false;stars.renderOrder=-4;scene.add(stars);
const CC=document.createElement('canvas');CC.width=CC.height=64;const cctx=CC.getContext('2d');cctx.fillStyle='#fff';
for(let i=0;i<26;i++){const w=8+Math.random()*14,h=5+Math.random()*8,x=Math.random()*64,y=Math.random()*64;for(const ox of[0,-64])for(const oy of[0,-64])cctx.fillRect(x+ox,y+oy,w,h)}
const cloudTex=new THREE.CanvasTexture(CC);cloudTex.wrapS=cloudTex.wrapT=THREE.RepeatWrapping;cloudTex.repeat.set(5,5);cloudTex.magFilter=cloudTex.minFilter=THREE.NearestFilter;cloudTex.generateMipmaps=false;
const cloudMat=new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:.8,fog:false,depthWrite:false,side:THREE.DoubleSide});
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),cloudMat);clouds.rotation.x=-Math.PI/2;clouds.renderOrder=-2;clouds.frustumCulled=false;scene.add(clouds);
let dayT=.12,time=0;const skyCol=new THREE.Color(),lightCol=new THREE.Color();
function updateSky(){const a=dayT*Math.PI*2,s=Math.sin(a),k=ss(-.18,.22,s),dusk=Math.max(0,1-Math.abs(s)/.3);
let r=lerp(.03,.53,k),g=lerp(.04,.75,k),b=lerp(.11,.95,k);r=lerp(r,.98,dusk*.55);g=lerp(g,.52,dusk*.55);b=lerp(b,.28,dusk*.55);
skyCol.setRGB(r,g,b);let lr=lerp(.3,1,k),lg=lerp(.34,1,k),lb=lerp(.55,1,k);lr=lerp(lr,1,dusk*.4);lg=lerp(lg,.8,dusk*.4);lb=lerp(lb,.65,dusk*.4);lightCol.setRGB(lr,lg,lb);
matT.color.copy(lightCol);matP.color.copy(lightCol);matW.color.copy(lightCol);matH.color.copy(lightCol);cloudMat.color.copy(lightCol);
renderer.setClearColor(skyCol);scene.fog.color.copy(skyCol);
const cp=camera.position,sd=new THREE.Vector3(Math.cos(a),Math.sin(a),.2).normalize();
sun.position.copy(cp).addScaledVector(sd,320);sun.lookAt(cp);moon.position.copy(cp).addScaledVector(sd,-320);moon.lookAt(cp);
stars.position.copy(cp);starMat.opacity=ss(.05,-.2,s)*.9;
clouds.position.set(cp.x,76,cp.z);cloudTex.offset.set(cp.x/1400*5-time*.004,-cp.z/1400*5)}

/* ---------- audio ---------- */
let AC=null,mg=null,nbuf=null,muted=false,birdT=4;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}
try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
mg=AC.createGain();mg.connect(AC.destination);nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const w=AC.createBufferSource();w.buffer=nbuf;w.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;
const wg=AC.createGain();wg.gain.value=.05;w.connect(lp);lp.connect(wg);wg.connect(mg);w.start();
const lfo=AC.createOscillator(),lgn=AC.createGain();lfo.frequency.value=.13;lgn.gain.value=.03;lfo.connect(lgn);lgn.connect(wg.gain);lfo.start();setMaster()}
function setMaster(){if(mg)mg.gain.value=(muted||!locked)?0:.55}
function noiseB(f,q,type,dur,vol){if(!AC)return;const s=AC.createBufferSource();s.buffer=nbuf;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
const g=AC.createGain(),t=AC.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl);fl.connect(g);g.connect(mg);s.start(t,Math.random()*.5);s.stop(t+dur+.02)}
function tone(f0,f1,dur,vol,type){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(mg);o.start(t);o.stop(t+dur+.02)}
function snd(b){if(b===3||b===9||b===10||b===11)return[1800,'bandpass'];if(b===1||b===2)return[520,'lowpass'];if(b===4)return[1400,'bandpass'];if(b===5||b===12||b===13)return[760,'bandpass'];if(b===6)return[3200,'highpass'];return[2000,'bandpass']}
function sfxBreak(b){const s=snd(b);noiseB(s[0],1.2,s[1],.22,.8);tone(150,60,.12,.25,'triangle')}
function sfxPlace(b){const s=snd(b);noiseB(s[0]*.7,1,s[1],.12,.55);tone(220,110,.09,.3,'sine')}
function sfxStep(b){const s=snd(b);noiseB(s[0]*.6,.8,s[1],.07,.28)}

/* ---------- UI ---------- */
const hud=document.getElementById('hud'),ov=document.getElementById('ov'),msg=document.getElementById('msg'),helpEl=document.getElementById('help'),bname=document.getElementById('bname'),uwEl=document.getElementById('uw');
const CTL=[['W A S D','Move (camera-relative)'],['Mouse','Look'],['Space','Jump / swim up / fly up'],['Shift or double-tap W','Sprint'],['C','Sneak (edge-guard) / fly down'],['F','Toggle fly'],['Left click','Break (hold to repeat)'],['Right click','Place block'],['1-9 / Wheel','Select block'],['T','Skip time of day'],['M','Mute audio'],['H','Show / hide this help'],['Esc or P','Pause']];
document.getElementById('ctl').innerHTML=CTL.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('');
helpEl.textContent=CTL.map(r=>r[0]+': '+r[1]).join('\n');
const hot=document.getElementById('hot'),slots=[];
HB.forEach((b,i)=>{const s=document.createElement('div');s.className='slot';const cv=document.createElement('canvas');cv.width=cv.height=32;const x=cv.getContext('2d');x.imageSmoothingEnabled=false;
const tl=TL(b,b===5||b===13?4:b===1?1:2);x.drawImage(AT,(tl%8)*16,((tl/8)|0)*16,16,16,0,0,32,32);
if(tl===7){x.globalCompositeOperation='multiply';x.fillStyle='rgb(110,190,70)';x.fillRect(0,0,32,32)}
s.appendChild(cv);const n=document.createElement('i');n.textContent=i+1;s.appendChild(n);hot.appendChild(s);slots.push(s)});
let sel=0,bnT=0;
function setSel(i){sel=i;slots.forEach((s,j)=>s.classList.toggle('sel',j===i));bname.textContent=NAMES[HB[i]];bname.style.opacity=1;clearTimeout(bnT);bnT=setTimeout(()=>bname.style.opacity=0,1400);setHand();handDip=1}
/* hand */
const geoC={};
function blockGeo(b){if(geoC[b])return geoC[b];const g=new THREE.BoxGeometry(1,1,1),uv=g.attributes.uv,cols=[],map=[0,1,4,5,2,3];
for(let bf=0;bf<6;bf++){const f=map[bf],tl=TL(b,f),tc=tl%8,tr=(tl/8)|0;for(let k=0;k<4;k++){const i=bf*4+k;uv.setXY(i,tc/8+uv.getX(i)/8,1-(tr+1)/3+uv.getY(i)/3);const s=FD[f].s,tn=(tl===0||tl===7)?[.5,.82,.32]:[1,1,1];cols.push(s*tn[0],s*tn[1],s*tn[2])}}
g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));return geoC[b]=g}
const hand=new THREE.Mesh(blockGeo(HB[0]),matH);handScene.add(hand);let handDip=0,swing=0,bob=0;
function setHand(){hand.geometry=blockGeo(HB[sel])}

/* ---------- player ---------- */
const P={x:0,y:40,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:false,fly:false,sneak:false,sprint:false,eye:1.62};
let locked=false,started=false,ready=false,fov=72,tgt=null,stepAcc=0,mineT=0,holdL=false,spawn=[.5,40,.5];
function boxHit(x,y,z){const x0=Math.floor(x-.3),x1=Math.floor(x+.3),y0=Math.floor(y),y1=Math.floor(y+1.8-1e-4),z0=Math.floor(z-.3),z1=Math.floor(z+.3);
for(let a=x0;a<=x1;a++)for(let b=y0;b<=y1;b++)for(let c=z0;c<=z1;c++)if(SOL(getB(a,b,c)))return true;return false}
function moveAxis(ax,d){if(d===0)return;let nx=P.x,ny=P.y,nz=P.z;if(ax===0)nx+=d;else if(ax===1)ny+=d;else nz+=d;
if(!boxHit(nx,ny,nz)){if(ax!==1&&P.sneak&&P.ground&&!P.fly&&!boxHit(nx,ny-.6,nz))return;P.x=nx;P.y=ny;P.z=nz;return}
if(ax===0){P.x=d>0?Math.floor(nx+.3)-.3-1e-4:Math.floor(nx-.3)+1.3+1e-4;P.vx=0}
else if(ax===2){P.z=d>0?Math.floor(nz+.3)-.3-1e-4:Math.floor(nz-.3)+1.3+1e-4;P.vz=0}
else{if(d>0)P.y=Math.floor(ny+1.8)-1.8-1e-4;else{P.y=Math.floor(ny)+1+1e-4;P.ground=true}P.vy=0}}
function raycast(ox,oy,oz,dx,dy,dz,max){let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);
const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,tdx=dx!==0?Math.abs(1/dx):1e30,tdy=dy!==0?Math.abs(1/dy):1e30,tdz=dz!==0?Math.abs(1/dz):1e30;
let tx=dx!==0?(dx>0?x+1-ox:ox-x)*tdx:1e30,ty=dy!==0?(dy>0?y+1-oy:oy-y)*tdy:1e30,tz=dz!==0?(dz>0?z+1-oz:oz-z)*tdz:1e30,nx=0,ny=0,nz=0,t=0;
for(let i=0;i<40;i++){const b=getB(x,y,z);if(b>0&&b!==7&&b<16&&(nx||ny||nz))return{x,y,z,nx,ny,nz};
if(tx<ty&&tx<tz){t=tx;tx+=tdx;x+=sx;nx=-sx;ny=0;nz=0}else if(ty<tz){t=ty;ty+=tdy;y+=sy;nx=0;ny=-sy;nz=0}else{t=tz;tz+=tdz;z+=sz;nx=0;ny=0;nz=-sz}
if(t>max)break}return null}
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0x000000}));hl.visible=false;scene.add(hl);
const ghost=new THREE.Mesh(new THREE.BoxGeometry(.98,.98,.98),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.22,depthWrite:false,fog:false}));ghost.visible=false;scene.add(ghost);
function dirVec(){const cp=Math.cos(P.pitch);return[-Math.sin(P.yaw)*cp,Math.sin(P.pitch),-Math.cos(P.yaw)*cp]}
function overlapsPlayer(px,py,pz){return P.x-.3<px+1&&P.x+.3>px&&P.y<py+1&&P.y+1.8>py&&P.z-.3<pz+1&&P.z+.3>pz}
function updateTarget(){const d=dirVec();tgt=raycast(P.x,P.y+P.eye,P.z,d[0],d[1],d[2],5.2);
if(tgt){hl.visible=true;hl.position.set(tgt.x+.5,tgt.y+.5,tgt.z+.5);const px=tgt.x+tgt.nx,py=tgt.y+tgt.ny,pz=tgt.z+tgt.nz,cur=getB(px,py,pz);
if(py>=1&&py<H&&(cur===0||cur===7||cur>=16)&&!overlapsPlayer(px,py,pz)){ghost.visible=true;ghost.position.set(px+.5,py+.5,pz+.5)}else ghost.visible=false}
else{hl.visible=false;ghost.visible=false}}
/* particles */
const parts=[],pg=new THREE.BoxGeometry(.12,.12,.12);
for(let i=0;i<70;i++){const m=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({color:0xffffff}));m.visible=false;scene.add(m);parts.push({m,v:new THREE.Vector3(),life:0})}
function burst(x,y,z,b){const c=PC[b]||[.5,.5,.5];let n=0;for(const p of parts){if(p.life>0)continue;p.life=.8+Math.random()*.6;p.m.visible=true;p.m.scale.setScalar(1);p.m.material.color.setRGB(c[0]*(.8+Math.random()*.3),c[1]*(.8+Math.random()*.3),c[2]*(.8+Math.random()*.3));
p.m.position.set(x+.5+(Math.random()-.5)*.8,y+.5+(Math.random()-.5)*.8,z+.5+(Math.random()-.5)*.8);p.v.set((Math.random()-.5)*4,Math.random()*4+1,(Math.random()-.5)*4);if(++n>=14)break}}
function doBreak(){updateTarget();if(!tgt)return;const b=getB(tgt.x,tgt.y,tgt.z);if(b<=0||b===9)return;
setB(tgt.x,tgt.y,tgt.z,0);if(getB(tgt.x,tgt.y+1,tgt.z)>=16)setB(tgt.x,tgt.y+1,tgt.z,0);burst(tgt.x,tgt.y,tgt.z,b);sfxBreak(b);swing=1;updateTarget()}
function doPlace(){updateTarget();if(!tgt)return;const px=tgt.x+tgt.nx,py=tgt.y+tgt.ny,pz=tgt.z+tgt.nz;if(py<1||py>=H)return;const cur=getB(px,py,pz);
if(!(cur===0||cur===7||cur>=16))return;if(overlapsPlayer(px,py,pz))return;const id=HB[sel];setB(px,py,pz,id);sfxPlace(id);swing=1;updateTarget()}

/* ---------- input ---------- */
const keys={};let wLatch=false,lastW=0;
addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Tab'||e.code.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;keys[e.code]=true;
if(e.code==='KeyH')helpEl.style.display=helpEl.style.display==='block'?'none':'block';
if(!locked)return;
if(/^Digit[1-9]$/.test(e.code))setSel(+e.code[5]-1);
else if(e.code==='KeyF'){P.fly=!P.fly;P.vy=0}
else if(e.code==='KeyT')dayT=(dayT+.125)%1;
else if(e.code==='KeyM'){muted=!muted;setMaster()}
else if(e.code==='KeyP')document.exitPointerLock();
else if(e.code==='KeyW'){const n=performance.now();if(n-lastW<280)wLatch=true;lastW=n}});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyW')wLatch=false});
addEventListener('mousemove',e=>{if(!locked)return;const mx=Math.max(-200,Math.min(200,e.movementX)),my=Math.max(-200,Math.min(200,e.movementY));
P.yaw-=mx*.0022;P.pitch-=my*.0022;P.pitch=Math.max(-1.5533,Math.min(1.5533,P.pitch))});
addEventListener('mousedown',e=>{if(!locked)return;e.preventDefault();if(e.button===0){holdL=true;mineT=.22;doBreak()}else if(e.button===2)doPlace()});
addEventListener('mouseup',e=>{if(e.button===0)holdL=false});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{e.preventDefault();if(locked)setSel((sel+(e.deltaY>0?1:8))%9)},{passive:false});
ov.addEventListener('click',()=>{if(!ready)return;initAudio();try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;if(locked)started=true;
ov.style.display=locked?'none':'flex';if(started&&!locked){msg.textContent='PAUSED - click to resume'}if(!locked){holdL=false;for(const k in keys)keys[k]=false;wLatch=false}setMaster()});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;wLatch=false;holdL=false});

/* ---------- update ---------- */
let hudT=0,frames=0,fpsT=0,fps=0;
function biomeName(c){if(c.oc>.5)return'Ocean';if(c.hot>.5)return'Desert';if(c.cold>.55)return'Snowy';if(c.mw>.5)return'Mountains';if(c.fw>.5)return'Forest';return'Plains'}
function update(dt){
time+=dt;dayT=(dayT+dt/600)%1;
const f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
P.sneak=!!keys.KeyC&&!P.fly;
const inW=getB(Math.floor(P.x),Math.floor(P.y+.4),Math.floor(P.z))===7;
P.sprint=!!(keys.ShiftLeft||keys.ShiftRight||wLatch)&&f>0&&!P.sneak;
let spd=P.fly?(P.sprint?18:9):P.sneak?1.7:P.sprint?6.4:4.3;if(inW&&!P.fly)spd*=.55;
let wx=0,wz=0;if(f||s){const l=Math.hypot(f,s),fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);wx=(fx*f+rx*s)/l*spd;wz=(fz*f+rz*s)/l*spd}
const ac=Math.min(1,dt*(P.ground||P.fly||inW?14:4));P.vx+=(wx-P.vx)*ac;P.vz+=(wz-P.vz)*ac;
if(P.fly){const ty=((keys.Space?1:0)-(keys.KeyC?1:0))*(P.sprint?12:7);P.vy+=(ty-P.vy)*Math.min(1,dt*10)}
else if(inW){P.vy-=9*dt;if(P.vy<-3)P.vy=-3;if(keys.Space)P.vy=Math.min(P.vy+34*dt,3.6)}
else{P.vy-=30*dt;if(P.vy<-55)P.vy=-55;if(keys.Space&&P.ground){P.vy=8.2;P.ground=false}}
const dx=P.vx*dt,dy=P.vy*dt,dz=P.vz*dt,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))/.25));
P.ground=false;for(let i=0;i<n;i++){moveAxis(0,dx/n);moveAxis(2,dz/n);moveAxis(1,dy/n)}
if(P.y<-10){P.x=spawn[0];P.y=spawn[1];P.z=spawn[2];P.vy=0}
const hsp=Math.hypot(P.vx,P.vz);
if(P.ground&&hsp>1&&!P.fly){stepAcc+=hsp*dt;if(stepAcc>(P.sprint?2.4:1.9)){stepAcc=0;sfxStep(getB(Math.floor(P.x),Math.floor(P.y-.1),Math.floor(P.z)))}bob+=hsp*dt*2.2}else if(!P.ground)stepAcc=0;
P.eye+=((P.sneak?1.32:1.62)-P.eye)*Math.min(1,dt*12);
const ft=72+(P.sprint?12:0);fov+=(ft-fov)*Math.min(1,dt*8);
if(holdL){mineT-=dt;if(mineT<=0){mineT=.2;doBreak()}}
for(const p of parts){if(p.life<=0)continue;p.life-=dt;p.v.y-=22*dt;p.m.position.addScaledVector(p.v,dt);p.m.scale.setScalar(Math.max(.1,Math.min(1,p.life*2)));if(p.life<=0)p.m.visible=false}
swing=Math.max(0,swing-dt*5);handDip=Math.max(0,handDip-dt*5);
birdT-=dt;if(birdT<=0){birdT=5+Math.random()*8;const sa=Math.sin(dayT*6.283);if(sa>.3&&P.y>=SEA&&AC&&!muted){const f0=2200+Math.random()*900;tone(f0,f0*1.3,.08,.05,'sine');setTimeout(()=>tone(f0*1.1,f0*1.5,.09,.04,'sine'),130)}}
waterTex.offset.set(time*.03,time*.02);
hudT-=dt;if(hudT<=0){hudT=.25;const c=col(Math.floor(P.x),Math.floor(P.z));
hud.textContent='FPS '+fps+'\nXYZ '+Math.floor(P.x)+' '+Math.floor(P.y)+' '+Math.floor(P.z)+'\nSeed '+SD+'\nBiome '+biomeName(c)+(P.fly?'  [FLY]':'')+(P.sneak?'  [SNEAK]':'')+(P.sprint?'  [SPRINT]':'')+'\nTime '+(Math.floor(((dayT+.25)%1)*24))+':00   H = help'}}

/* ---------- main loop ---------- */
let last=performance.now();
function frame(now){requestAnimationFrame(frame);
let dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
frames++;fpsT+=dt>0?(now-(frame.l||now))/1000:0;frame.l=now;if(fpsT>=.5){fps=Math.round(frames/fpsT);frames=0;fpsT=0}
if(!ready){stream(40,40);let ok=true;const cx=Math.floor(P.x/16),cz=Math.floor(P.z/16);
for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const ch=chunks.get(ck(cx+dx,cz+dz));if(!ch||!ch.meshed)ok=false}
if(ok){ready=true;msg.textContent='Click to play'}}
else{stream(6,5);if(locked&&dt>0)update(dt)}
camera.position.set(P.x,P.y+P.eye,P.z);camera.rotation.set(P.pitch,P.yaw,0);
if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
const cy=P.y+P.eye,uw=getB(Math.floor(P.x),Math.floor(cy),Math.floor(P.z))===7;
uwEl.style.display=uw?'block':'none';scene.fog.near=uw?.5:R*16*.45;scene.fog.far=uw?18:R*16*.97;
if(ready)updateTarget();
updateSky();
const sw=Math.sin(swing*Math.PI);
hand.position.set(.55-sw*.1,-.5+Math.sin(bob)*.015-handDip*.4-sw*.12,-.95-sw*.15);hand.rotation.set(.15-sw*.9,-.5,0);hand.scale.setScalar(.42);
hand.position.y+=Math.abs(Math.cos(bob))*.01;
renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(handScene,handCam)}
spawn=findSpawn();P.x=spawn[0];P.y=spawn[1];P.z=spawn[2];P.yaw=0;P.pitch=-.15;
setSel(0);bname.style.opacity=0;
requestAnimationFrame(frame);
})();
</script>
</body>
</html>
```
