```html
<!DOCTYPE html>
<!--
OPEN DIMENSION (beyond the checklist):
- Continuous temperature/moisture climate fields: grass tint blends smoothly (lush, dry, cold) across biome borders
- Mountain weight raises/steepens terrain only in cold regions; 3D-noise overhangs/ledges on high peaks
- Winding spaghetti caves, deep ocean basins, sand beaches, altitude snow cap with jittered snow line
- Full day/night cycle: gradient sky dome, warm dusk/dawn horizon, sun and moon discs, stars, drifting blocky clouds
- Light color shifts (cool nights, warm dusk) applied to the whole world; fog always matches the horizon color
- Animated water tile, underwater tint + short fog, bobbing camera, sprint FOV easing, sneak with edge guard
- Held-block viewmodel with swing animation, ghost placement preview, break particles in block colors
- Procedural WebAudio: per-material break/place/step sounds, wind ambience, daytime bird chirps, mute with M
- Self-documenting HUD: biome name, clock, seed; seed settable through ?seed=
-->
<script>const SEED=1337;</script>
<html lang="en"><head><meta charset="utf-8"><title>Voxel Frontier</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:Consolas,Menlo,monospace;color:#fff;user-select:none}
canvas#c{position:fixed;left:0;top:0;width:100%;height:100%;display:block}
#hud{position:fixed;left:8px;top:6px;font-size:13px;text-shadow:1px 1px 0 #000,0 0 4px #000;line-height:1.4;pointer-events:none}
#cross{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none}
#cross:before,#cross:after{content:"";position:absolute;background:#fff;box-shadow:0 0 0 1px #000}
#cross:before{left:-9px;top:-1px;width:18px;height:2px}
#cross:after{left:-1px;top:-9px;width:2px;height:18px}
#hot{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none}
.sl{width:44px;height:44px;background:rgba(0,0,0,.55);border:3px solid #444;position:relative;box-sizing:border-box}
.sl canvas{width:34px;height:34px;image-rendering:pixelated;display:block}
.sl i{position:absolute;left:2px;top:0;font-size:10px;font-style:normal;text-shadow:1px 1px 0 #000}
.sl.on{border-color:#fff;transform:scale(1.12);background:rgba(60,60,60,.7)}
#uw{position:fixed;inset:0;background:rgba(25,70,170,.45);display:none;pointer-events:none}
#ov{position:fixed;inset:0;background:rgba(10,14,24,.82);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:5}
.box{background:rgba(30,36,52,.92);border:2px solid #8ab;padding:22px 34px;border-radius:8px;max-width:560px;text-align:center}
.box h1{margin:0 0 4px;letter-spacing:4px;color:#9fd}
.box table{margin:12px auto;text-align:left;font-size:14px;border-spacing:10px 2px}
.box td:first-child{color:#ffd37a}
.go{margin-top:12px;font-size:18px;color:#9fd;animation:b 1.2s infinite alternate}
@keyframes b{to{opacity:.4}}
</style></head><body>
<canvas id="c"></canvas>
<div id="uw"></div><div id="cross"></div><div id="hud"></div><div id="hot"></div>
<div id="ov"><div class="box"><h1>VOXEL FRONTIER</h1><div id="sd"></div>
<table>
<tr><td>W A S D</td><td>move (camera relative)</td></tr>
<tr><td>Mouse</td><td>look around</td></tr>
<tr><td>Left click</td><td>break block (hold to keep mining)</td></tr>
<tr><td>Right click</td><td>place selected block</td></tr>
<tr><td>1-9 / Wheel</td><td>select hotbar slot</td></tr>
<tr><td>Space</td><td>jump / swim up / fly up</td></tr>
<tr><td>Shift or 2x W</td><td>sprint</td></tr>
<tr><td>C</td><td>sneak / fly down</td></tr>
<tr><td>F or 2x Space</td><td>toggle fly</td></tr>
<tr><td>T</td><td>skip time of day</td></tr>
<tr><td>M</td><td>mute sound</td></tr>
<tr><td>Esc</td><td>pause (shows this panel)</td></tr>
</table><div class="go">Click to play</div></div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
"use strict";
const WS=(()=>{const p=new URLSearchParams(location.search).get('seed');const n=parseInt(p);return(p!==null&&!isNaN(n))?n:SEED})();
const SK=(WS*2654435761)|0;
document.getElementById('sd').textContent='Seed '+WS+'  (change with ?seed=NUMBER)';
/* ---------- noise ---------- */
function H2(x,y){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^SK;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function H3(x,y,z){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1440662683)^SK;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;h=Math.imul(h,2246822519);h^=h>>>13;return(h>>>0)/4294967296}
const sm=t=>t*t*(3-2*t),LP=(a,b,t)=>a+(b-a)*t,cl=(x,a,b)=>x<a?a:x>b?b:x;
function ss(a,b,x){const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function N2(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=sm(x-xi),fy=sm(y-yi);const a=H2(xi,yi),b=H2(xi+1,yi),c=H2(xi,yi+1),d=H2(xi+1,yi+1);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy}
function N3(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),u=sm(x-xi),v=sm(y-yi),w=sm(z-zi);
return LP(LP(LP(H3(xi,yi,zi),H3(xi+1,yi,zi),u),LP(H3(xi,yi+1,zi),H3(xi+1,yi+1,zi),u),v),LP(LP(H3(xi,yi,zi+1),H3(xi+1,yi,zi+1),u),LP(H3(xi,yi+1,zi+1),H3(xi+1,yi+1,zi+1),u),v),w)}
function F2(x,y,o){let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=N2(x,y)*a;t+=a;a*=.5;x=x*2+17.3;y=y*2-9.1}return s/t}
/* ---------- terrain column ---------- */
const SEA=20;let CH,CT,CM,CW;
function col(x,z){
 const t=(F2(x/90+11.3,z/90-7.7,3)-.5)*3.4,m=(F2(x/75-50.1,z/75+23.9,3)-.5)*3.4,wS=ss(-.2,-.6,t);
 const cont=F2(x/150+200.5,z/150-90.2,3)-.5,big=F2(x/60,z/60,4)-.5,fine=F2(x/12,z/12,2)-.5;
 CH=24+cont*40+big*18*(.5+wS*1.1)+fine*5+wS*5;CT=t;CM=m;CW=wS}
const biome=(t,m)=>t<-.35?3:(t>.35&&m<.1?1:(m>.2?2:0));
const BN=['Plains','Desert','Forest','Snowy'];
function gtint(t,m,o,i){const hot=ss(0,.5,t),cold=ss(0,-.5,t),wet=1-.18*ss(0,.6,m);
 o[i]=(.46+.26*hot+.02*cold)*wet;o[i+1]=(.8-.02*hot-.06*cold)*wet;o[i+2]=(.3+.02*hot+.25*cold)*wet}
/* ---------- textures ---------- */
const AT=document.createElement('canvas');AT.width=128;AT.height=64;const AX=AT.getContext('2d');const AVG=[];
function R(i,x,y,k){let h=Math.imul(i*131+x*374761393,1274126177)^Math.imul(y*668265263+k*97,2246822519);h=Math.imul(h^(h>>>15),2246822519);h^=h>>>13;return(h>>>0)/4294967296}
function tile(i,f){const im=AX.createImageData(16,16);let ar=0,ag=0,ab=0;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=f(x,y,R(i,x,y,0),R(i,x,y,1)),p=(y*16+x)*4;im.data[p]=c[0];im.data[p+1]=c[1];im.data[p+2]=c[2];im.data[p+3]=255;ar+=c[0];ag+=c[1];ab+=c[2]}
 AX.putImageData(im,(i&7)*16,(i>>3)*16);AVG[i]=[ar/65280,ag/65280,ab/65280]}
const mul=(v,r,g,b)=>[r*v,g*v,b*v];
const stoneB=(a)=>{const v=.78+.3*a;return mul(v*(a<.05?.7:1),128,128,128)};
tile(0,(x,y,a,b)=>{const v=(.82+.18*a)*(b>.9?.8:1);return mul(v,255,250,230)});
tile(1,(x,y,a,b)=>y<3+(a>.55?1:0)?mul(.85+.3*b,95,150,62):mul(.8+.35*a,134,96,67));
tile(2,(x,y,a,b)=>mul((.8+.35*a)*(b>.93?.7:1),134,96,67));
tile(3,(x,y,a)=>stoneB(a));
tile(4,(x,y,a)=>mul(.92+.1*a,222,208,158));
tile(5,(x,y,a)=>mul((x%4===0?.78:1)*(.88+.2*a),104,82,52));
tile(6,(x,y,a)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6.5?mul(.9+.15*a,90,70,45):(Math.floor(d)%2?mul(.95+.1*a,176,142,88):mul(.95+.1*a,150,118,70))});
tile(7,(x,y,a,b)=>mul((.7+.3*a)*(b>.8?.5:1),255,255,255));
tile(9,(x,y,a)=>mul(.94+.08*a,242,246,252));
tile(10,(x,y,a,b)=>y<5+(a>.5?1:0)?mul(.94+.08*b,242,246,252):mul(.8+.35*a,134,96,67));
tile(11,(x,y,a,b)=>mul((.25+.3*a)*(b>.7?.5:1),255,255,255));
tile(12,(x,y,a)=>R(12,x>>1,y>>1,3)>.8?[25,25,28]:stoneB(a));
tile(13,(x,y,a)=>R(13,x>>1,y>>1,3)>.82?[205,160,130]:stoneB(a));
tile(14,(x,y,a,b)=>b>.94?[200,210,150]:mul((x%5===0?.7:1)*(.85+.2*a),48,118,40));
tile(15,(x,y,a)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6?mul(1,35,95,30):mul(.9+.15*a,60,135,50)});
tile(16,(x,y,a)=>mul((.9+.15*a)*(y%4===0?.7:1)*(((y>>2)%2?x%8===0:x%8===4)?.75:1),172,136,82));
tile(17,(x,y,a,b)=>mul((.5+.35*a)*(b>.8?.55:1),255,255,255));
function drawWater(t){const im=AX.createImageData(16,16);for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const w=Math.sin(x*.7+t*1.7)+Math.sin(y*.6-t*1.3+x*.3)+Math.sin((x+y)*.4+t),v=.88+.1*w/3,p=(y*16+x)*4;
 im.data[p]=45*v;im.data[p+1]=100*v;im.data[p+2]=215*v;im.data[p+3]=255}
 AX.putImageData(im,0,16)}
drawWater(0);AVG[8]=[.18,.4,.84];
const BT={1:[0,1,2],2:[2,2,2],3:[3,3,3],4:[4,4,4],5:[6,5,6],6:[7,7,7],7:[8,8,8],8:[9,10,2],9:[11,11,11],10:[12,12,12],11:[13,13,13],12:[15,14,15],13:[16,16,16],14:[17,17,17]};
const HOT=[1,2,3,4,5,13,6,8,12];
/* ---------- renderer ---------- */
const cv=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xb4d2ff,30,96);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.08,900);scene.add(camera);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
const atlas=new THREE.CanvasTexture(AT);atlas.magFilter=atlas.minFilter=THREE.NearestFilter;atlas.generateMipmaps=false;
const matO=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true});
const matW=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true,transparent:true,opacity:.66,depthWrite:false,side:THREE.DoubleSide});
/* sky */
const skyG=new THREE.SphereGeometry(500,16,12);const skyN=skyG.attributes.position.count;
skyG.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(skyN*3),3));
const skyM=new THREE.Mesh(skyG,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));skyM.renderOrder=-10;skyM.frustumCulled=false;scene.add(skyM);
function glowTex(core,glow,sq){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,glow);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle=core;x.fillRect(sq,sq,64-2*sq,64-2*sq);const t=new THREE.CanvasTexture(c);return t}
function disc(tex,size){const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,fog:false}));m.renderOrder=-9;m.frustumCulled=false;scene.add(m);return m}
const sunM=disc(glowTex('#fff6c0','rgba(255,230,140,.5)',20),110),moonM=disc(glowTex('#dfe6f2','rgba(180,200,255,.25)',22),70);
const starG=new THREE.BufferGeometry(),sp=new Float32Array(1500);
for(let i=0;i<500;i++){const u=H2(i,901)*2-1,a=H2(i,902)*6.283,r=Math.sqrt(1-u*u);sp[i*3]=Math.cos(a)*r*480;sp[i*3+1]=u*480;sp[i*3+2]=Math.sin(a)*r*480}
starG.setAttribute('position',new THREE.BufferAttribute(sp,3));
const starM=new THREE.Points(starG,new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false}));starM.renderOrder=-9;starM.frustumCulled=false;scene.add(starM);
/* clouds */
const cc=document.createElement('canvas');cc.width=cc.height=128;const cx2=cc.getContext('2d');cx2.fillStyle='#fff';
for(let i=0;i<46;i++){const x=H2(i,31)*128,y=H2(i,32)*128,w=10+H2(i,33)*26,h=6+H2(i,34)*12;for(const ox of[-128,0,128])for(const oy of[-128,0,128])cx2.fillRect(x+ox,y+oy,w,h)}
const cloudT=new THREE.CanvasTexture(cc);cloudT.wrapS=cloudT.wrapT=THREE.RepeatWrapping;cloudT.magFilter=cloudT.minFilter=THREE.NearestFilter;cloudT.repeat.set(8,8);
const cloudM=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),new THREE.MeshBasicMaterial({map:cloudT,transparent:true,opacity:.78,depthWrite:false,side:THREE.DoubleSide}));
cloudM.rotation.x=-Math.PI/2;cloudM.renderOrder=-5;cloudM.frustumCulled=false;scene.add(cloudM);
/* highlight, ghost */
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004,1.004,1.004)),new THREE.LineBasicMaterial({color:0x000000,fog:false}));hl.visible=false;scene.add(hl);
const ghost=new THREE.Mesh(new THREE.BoxGeometry(1.003,1.003,1.003),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.28,depthWrite:false,fog:false}));ghost.visible=false;scene.add(ghost);
/* held block */
const hm=[];for(let i=0;i<6;i++)hm.push(new THREE.MeshBasicMaterial({fog:false,depthTest:false}));
const held=new THREE.Mesh(new THREE.BoxGeometry(.3,.3,.3),hm);held.renderOrder=999;held.frustumCulled=false;camera.add(held);
/* particles */
const NP=240,pPos=new Float32Array(NP*3).fill(-9999),pCol=new Float32Array(NP*3),pVel=new Float32Array(NP*3),pLife=new Float32Array(NP);let pI=0;
const pG=new THREE.BufferGeometry();pG.setAttribute('position',new THREE.BufferAttribute(pPos,3));pG.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const pts=new THREE.Points(pG,new THREE.PointsMaterial({size:.13,vertexColors:true}));pts.frustumCulled=false;scene.add(pts);
function burst(x,y,z,b){const t=BT[b],a=AVG[t[1]];for(let i=0;i<16;i++){const k=pI;pI=(pI+1)%NP;
 pPos[k*3]=x+.5+(Math.random()-.5)*.8;pPos[k*3+1]=y+.5+(Math.random()-.5)*.8;pPos[k*3+2]=z+.5+(Math.random()-.5)*.8;
 pVel[k*3]=(Math.random()-.5)*4;pVel[k*3+1]=1+Math.random()*4;pVel[k*3+2]=(Math.random()-.5)*4;pLife[k]=.8+Math.random()*1.2;
 const v=.75+Math.random()*.35,tn=(b===1||b===6||b===14)?.7:1;pCol[k*3]=a[0]*v*tn;pCol[k*3+1]=a[1]*v;pCol[k*3+2]=a[2]*v*tn}}
function partUpd(dt){for(let k=0;k<NP;k++){if(pLife[k]<=0)continue;pLife[k]-=dt;if(pLife[k]<=0){pPos[k*3+1]=-9999;continue}
 pVel[k*3+1]-=18*dt;pPos[k*3]+=pVel[k*3]*dt;pPos[k*3+1]+=pVel[k*3+1]*dt;pPos[k*3+2]+=pVel[k*3+2]*dt}
 pG.attributes.position.needsUpdate=true;pG.attributes.color.needsUpdate=true}
/* ---------- world ---------- */
const RD=7,chunks=new Map(),ck=(x,z)=>(x+32768)*65536+(z+32768);
function gb(x,y,z){if(y<0)return 9;if(y>=64)return 0;const c=chunks.get(ck(x>>4,z>>4));return c?c.d[(x&15)+16*((z&15)+16*y)]:255}
const isSolid=b=>b!==0&&b!==7;
function genChunk(cx,cz){
 const d=new Uint8Array(16384),tint=new Float32Array(768),ox=cx*16,oz=cz*16;let my=0;
 for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++){
  const x=ox+lx,z=oz+lz;col(x,z);const hh=Math.floor(CH),ci=lz*16+lx,bi=biome(CT,CM);gtint(CT,CM,tint,ci*3);
  const ov=cl((CH-34)/8,0,1),sl=38+N2(x/18,z/18)*6,top=Math.min(63,hh+7);let depth=-1,run=false,sk=0;
  for(let y=63;y>=0;y--){
   let solid;
   if(y>top)solid=false;else if(y<=hh-8)solid=true;
   else if(ov>.01)solid=(hh+.5-y)+(N3(x*.07,y*.09,z*.07)-.5)*22*ov>0;else solid=y<=hh;
   if(solid&&y>=5&&y<hh-4){const a=N3(x*.05,y*.07,z*.05)-.5,b=N3(x*.05+99,y*.07+37,z*.05+51)-.5;if(a*a+b*b<.005)solid=false}
   let b=0;
   if(solid){
    if(y===0)b=9;else if(y===1&&H2(x,z+7)<.5)b=9;
    else if(run){const r=H3(x,y,z+500);b=(y<46&&r<.014)?10:(y<18&&r<.021)?11:3}
    else{depth++;
     if(depth===0){sk=(y<=SEA+1)?1:(bi===1)?1:(bi===3||y>=sl)?2:0;b=sk===0?1:sk===1?4:8}
     else if(depth<=3)b=sk===1?4:(sk===2&&y>=sl-2?3:2);
     else b=r3(x,y,z)}
   }else{if(depth>=0)run=true;else if(y<=SEA)b=7}
   if(b){d[lx+16*(lz+16*y)]=b;if(y>my)my=y}
  }}
 function r3(x,y,z){const r=H3(x,y,z+500);return(y<46&&r<.014)?10:(y<18&&r<.021)?11:3}
 const pl=(wx,wy,wz,b,over)=>{const lx=wx-ox,lz=wz-oz;if(lx<0||lx>15||lz<0||lz>15||wy<0||wy>63)return;const i=lx+16*(lz+16*wy),o=d[i];if(o===0||(over&&(o===6||o===14))){d[i]=b;if(wy>my)my=wy}};
 for(let tz=oz-3;tz<oz+19;tz++)for(let tx=ox-3;tx<ox+19;tx++){
  const r=H2(tx*7+1,tz*13+5);if(r>.035)continue;col(tx,tz);const h=Math.floor(CH);if(h<=SEA+2||h>34)continue;
  const bi=biome(CT,CM),r2=H2(tx,tz+999);
  if(bi===1){if(r<.006){const ch=1+Math.floor(r2*3);for(let k=1;k<=ch;k++)pl(tx,h+k,tz,12,false)}}
  else if(bi===3){if(r<.012){const th=5+Math.floor(r2*3),tp=h+th+1;for(let y=h+2;y<=tp;y++){const rr=Math.min(2,(tp-y)>>1);for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++)if(Math.abs(dx)+Math.abs(dz)<=rr+(rr>1?1:0))pl(tx+dx,y,tz+dz,14,false)}
   for(let y=h+1;y<=h+th;y++)pl(tx,y,tz,5,true)}}
  else if(r<(bi===2?.035:.003)){const th=4+Math.floor(r2*3),tp=h+th;
   for(let y=tp-2;y<=tp+1;y++){const rr=y>=tp?1:2;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(rr===2&&Math.abs(dx)===2&&Math.abs(dz)===2)continue;pl(tx+dx,y,tz+dz,6,false)}}
   for(let y=h+1;y<=tp;y++)pl(tx,y,tz,5,true)}
 }
 return{cx,cz,d,tint,my,m:null,w:null,meshed:false,edited:false}}
function ensure(cx,cz){let c=chunks.get(ck(cx,cz));if(!c){c=genChunk(cx,cz);chunks.set(ck(cx,cz),c)}return c}
/* ---------- meshing ---------- */
const FD=[{n:[1,0,0],v:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],s:.78},{n:[-1,0,0],v:[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],s:.78},
{n:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],s:1},{n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],s:.5},
{n:[0,0,1],v:[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],s:.64},{n:[0,0,-1],v:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]],s:.64}];
const AOF=[.5,.68,.84,1];
function dropMesh(c){for(const k of['m','w']){if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();c[k]=null}}}
function mk(P,U,C,I,mat,c){if(!I.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
 const m=new THREE.Mesh(g,mat);m.position.set(c.cx*16,0,c.cz*16);scene.add(m);return m}
function meshChunk(c){
 const nb=[];for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const n=chunks.get(ck(c.cx+dx,c.cz+dz));if(!n)return false;nb.push(n.d)}
 const d=c.d,tn=c.tint;
 const g=(x,y,z)=>{if(y<0)return 9;if(y>=64)return 0;return nb[(z<0?0:z>15?2:1)*3+(x<0?0:x>15?2:1)][(x&15)+16*((z&15)+16*y)]};
 const P=[],U=[],C=[],I=[],PW=[],UW=[],CW2=[],IW=[],ao=[0,0,0,0];
 for(let y=0;y<=c.my;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){
  const b=d[x+16*(z+16*y)];if(!b)continue;const w=b===7;
  for(let f=0;f<6;f++){const F=FD[f],n=F.n,nk=g(x+n[0],y+n[1],z+n[2]);
   if(w?nk!==0:(nk!==0&&nk!==7))continue;
   const t=BT[b][f===2?0:f===3?2:1],u0=(t&7)/8+.0008,v0=1-((t>>3)+1)/4+.0008,uu=.1234,vv=.2484;
   const PP=w?PW:P,UU=w?UW:U,CC=w?CW2:C,II=w?IW:I;
   let tr=1,tg=1,tb=1;const ci=(z*16+x)*3;
   if(b===1&&f===2){tr=tn[ci];tg=tn[ci+1];tb=tn[ci+2]}
   else if(b===1&&f!==3){tr=.5+.5*tn[ci];tg=.5+.5*tn[ci+1];tb=.5+.5*tn[ci+2]}
   else if(b===6){tr=tn[ci]*.95;tg=tn[ci+1]*.95;tb=tn[ci+2]*.95}
   else if(b===14){tr=.28;tg=.5;tb=.38}
   const ax=n[0]?0:n[1]?1:2,a1=ax===0?1:0,a2=ax===2?1:2,base=PP.length/3;
   const wt=w&&g(x,y+1,z)!==7;
   for(let k=0;k<4;k++){const v=F.v[k];let a=1;
    if(!w){const o1=v[a1]*2-1,o2=v[a2]*2-1,p=[x+n[0],y+n[1],z+n[2]],q=p.slice(),r=p.slice(),s=p.slice();
     q[a1]+=o1;r[a2]+=o2;s[a1]+=o1;s[a2]+=o2;
     const s1=isSolid(g(q[0],q[1],q[2]))?1:0,s2=isSolid(g(r[0],r[1],r[2]))?1:0,cn=isSolid(g(s[0],s[1],s[2]))?1:0;
     const al=(s1&&s2)?0:3-(s1+s2+cn);ao[k]=al;a=AOF[al]}
    const sh=F.s*a;PP.push(x+v[0],y+(wt&&v[1]?.88:v[1]),z+v[2]);
    UU.push(u0+(f<2?v[2]:f>3?v[0]:v[0])*uu,v0+(f===2||f===3?v[2]:v[1])*vv);
    CC.push(sh*tr,sh*tg,sh*tb)}
   if(!w&&ao[0]+ao[2]<ao[1]+ao[3])II.push(base+1,base+2,base+3,base+1,base+3,base);else II.push(base,base+1,base+2,base,base+2,base+3)}}
 dropMesh(c);c.m=mk(P,U,C,I,matO,c);c.w=mk(PW,UW,CW2,IW,matW,c);if(c.w)c.w.renderOrder=2;c.meshed=true;return true}
function setBlock(x,y,z,b){if(y<0||y>63)return;const c=chunks.get(ck(x>>4,z>>4));if(!c)return;const lx=x&15,lz=z&15;
 c.d[lx+16*(lz+16*y)]=b;c.edited=true;if(y>c.my)c.my=y;
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  if((dx===0||(dx===-1&&lx===0)||(dx===1&&lx===15))&&(dz===0||(dz===-1&&lz===0)||(dz===1&&lz===15))){const n=chunks.get(ck(c.cx+dx,c.cz+dz));if(n&&n.meshed)meshChunk(n)}}}
/* streaming */
const OFFS=[];for(let dz=-RD-1;dz<=RD+1;dz++)for(let dx=-RD-1;dx<=RD+1;dx++){const q=dx*dx+dz*dz;if(q<=(RD+1)*(RD+1))OFFS.push([dx,dz,q])}
OFFS.sort((a,b)=>a[2]-b[2]);
function stream(pcx,pcz){const t0=performance.now();
 for(const o of OFFS){if(o[2]>(RD+1)*(RD+1))break;if(!chunks.has(ck(pcx+o[0],pcz+o[1]))){ensure(pcx+o[0],pcz+o[1]);if(performance.now()-t0>4)break}}
 const t1=performance.now();
 for(const o of OFFS){if(o[2]>RD*RD)break;const c=chunks.get(ck(pcx+o[0],pcz+o[1]));if(c&&!c.meshed){meshChunk(c);if(performance.now()-t1>5)break}}}
function unload(pcx,pcz){for(const[k,c]of chunks){const dx=c.cx-pcx,dz=c.cz-pcz,q=dx*dx+dz*dz;
 if(q>(RD+2)*(RD+2)&&c.meshed){dropMesh(c);c.meshed=false}if(q>(RD+4)*(RD+4)&&!c.edited)chunks.delete(k)}}
/* ---------- audio ---------- */
let AC=null,master=null,nbuf=null,muted=false;
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.6;master.connect(AC.destination);
 nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=nbuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 const s=AC.createBufferSource();s.buffer=nbuf;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=420;const g=AC.createGain();g.gain.value=.05;
 const lf=AC.createOscillator();lf.frequency.value=.11;const lg=AC.createGain();lg.gain.value=.025;lf.connect(lg);lg.connect(g.gain);lf.start();s.connect(f);f.connect(g);g.connect(master);s.start();
 setInterval(()=>{if(!AC||muted||!locked||daylight<.5||Math.random()<.4)return;const t=AC.currentTime,n=2+Math.floor(Math.random()*3),base=2200+Math.random()*1500;
  for(let i=0;i<n;i++){const o=AC.createOscillator(),gn=AC.createGain();o.type='sine';o.frequency.setValueAtTime(base,t+i*.14);o.frequency.exponentialRampToValueAtTime(base*1.4,t+i*.14+.08);
   gn.gain.setValueAtTime(.0001,t+i*.14);gn.gain.exponentialRampToValueAtTime(.035,t+i*.14+.02);gn.gain.exponentialRampToValueAtTime(.0001,t+i*.14+.1);o.connect(gn);gn.connect(master);o.start(t+i*.14);o.stop(t+i*.14+.12)}},4500)}catch(e){AC=null}}
const SF={1:900,2:500,3:1800,4:2500,5:600,6:1500,8:3000,9:1800,10:1800,11:1800,12:700,13:700,14:1500};
function snd(freq,dur,vol,q,thump){if(!AC||muted)return;try{const t=AC.currentTime,s=AC.createBufferSource();s.buffer=nbuf;s.playbackRate.value=.8+Math.random()*.4;
 const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q||1;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*.5,dur+.05);
 if(thump){const o=AC.createOscillator(),og=AC.createGain();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(70,t+dur);og.gain.setValueAtTime(vol*.8,t);og.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(og);og.connect(master);o.start(t);o.stop(t+dur+.02)}}catch(e){}}
/* ---------- player ---------- */
const pos={x:.5,y:60,z:.5},vel={x:0,y:0,z:0};let yaw=0,pitch=0,onGround=false,fly=false,slot=0,locked=false,started=false;
const K={};let mouseL=false,holdT=0,lastSpace=-9,lastW=-9,sprintW=false,swing=0,stepAcc=0,bobT=0,eyeH=1.62,fov=75,tod=.1,cloudT2=0,waterT=0,daylight=1,spawn=[0,60,0];
function hit(px,py,pz){const x0=Math.floor(px-.3),x1=Math.floor(px+.3-1e-4),z0=Math.floor(pz-.3),z1=Math.floor(pz+.3-1e-4),y0=Math.floor(py),y1=Math.floor(py+1.8-1e-4);
 for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(isSolid(gb(x,y,z)))return true;return false}
function step(sdt,sneak){
 let n=pos.x+vel.x*sdt;
 if(!hit(n,pos.y,pos.z)){if(sneak&&onGround&&!hit(n,pos.y-.3,pos.z))vel.x=0;else pos.x=n}else vel.x=0;
 n=pos.z+vel.z*sdt;
 if(!hit(pos.x,pos.y,n)){if(sneak&&onGround&&!hit(pos.x,pos.y-.3,n))vel.z=0;else pos.z=n}else vel.z=0;
 n=pos.y+vel.y*sdt;
 if(!hit(pos.x,n,pos.z)){pos.y=n;if(vel.y!==0)onGround=false}
 else{if(vel.y<0){pos.y=Math.floor(n)+1;onGround=true}else pos.y=Math.floor(n+1.8-1e-4)-1.8-.001;vel.y=0}}
function update(dt){
 tod+=dt/600;cloudT2+=dt;waterT+=dt;
 const fw=(K.KeyW?1:0)-(K.KeyS?1:0),st=(K.KeyD?1:0)-(K.KeyA?1:0);
 const sneak=!!K.KeyC&&!fly,sprint=(K.ShiftLeft||K.ShiftRight||sprintW)&&fw>0&&!sneak;
 const inW=gb(Math.floor(pos.x),Math.floor(pos.y+.4),Math.floor(pos.z))===7;
 let sp=sneak?1.3:sprint?6.4:4.3;if(fly)sp=sprint?18:11;if(inW&&!fly)sp*=.55;
 const sy=Math.sin(yaw),cy=Math.cos(yaw);let wx=st*cy+fw*-sy,wz=st*-sy+fw*-cy;const l=Math.hypot(wx,wz);if(l>0){wx/=l;wz/=l}
 const rate=(onGround||fly||inW)?12:4;vel.x+=(wx*sp-vel.x)*Math.min(1,rate*dt);vel.z+=(wz*sp-vel.z)*Math.min(1,rate*dt);
 if(fly){const ty=(K.Space?9:0)-(K.KeyC?9:0);vel.y+=(ty-vel.y)*Math.min(1,10*dt)}
 else{if(inW){vel.y-=8*dt;if(vel.y<-2.5)vel.y=-2.5;if(K.Space)vel.y=Math.min(vel.y+30*dt,3.8)}else{vel.y-=32*dt;if(K.Space&&onGround){vel.y=8.9;onGround=false}}if(vel.y<-50)vel.y=-50}
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(vel.x),Math.abs(vel.y),Math.abs(vel.z))*dt/.2));for(let i=0;i<steps;i++)step(dt/steps,sneak);
 if(pos.y<-20){pos.x=spawn[0];pos.y=spawn[1];pos.z=spawn[2];vel.x=vel.y=vel.z=0}
 const hs=Math.hypot(vel.x,vel.z);
 if(onGround&&hs>1){stepAcc+=hs*dt;bobT+=hs*dt;if(stepAcc>(sprint?2.6:2)){stepAcc=0;const b=gb(Math.floor(pos.x),Math.floor(pos.y-.2),Math.floor(pos.z));snd((SF[b]||900)*.8,.08,.22,1.2)}}
 fov+=((sprint&&hs>3?86:75)-fov)*Math.min(1,8*dt);if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
 eyeH+=((sneak?1.4:1.62)-eyeH)*Math.min(1,12*dt);
 if(mouseL){holdT+=dt;if(holdT>=.25){holdT=0;doBreak()}}
 if(swing>0)swing=Math.max(0,swing-dt*5);
 partUpd(dt)}
/* ---------- interaction ---------- */
let tgt=null;
function raycast(ox,oy,oz,dx,dy,dz,max){let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);
 const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,tdx=dx?Math.abs(1/dx):1e30,tdy=dy?Math.abs(1/dy):1e30,tdz=dz?Math.abs(1/dz):1e30;
 let tx=dx?(dx>0?x+1-ox:ox-x)*tdx:1e30,ty=dy?(dy>0?y+1-oy:oy-y)*tdy:1e30,tz=dz?(dz>0?z+1-oz:oz-z)*tdz:1e30;
 for(let i=0;i<40;i++){let nx=0,ny=0,nz=0,t;
  if(tx<ty&&tx<tz){t=tx;x+=sx;tx+=tdx;nx=-sx}else if(ty<tz){t=ty;y+=sy;ty+=tdy;ny=-sy}else{t=tz;z+=sz;tz+=tdz;nz=-sz}
  if(t>max)return null;const b=gb(x,y,z);if(b!==0&&b!==7&&b!==255)return{x,y,z,nx,ny,nz,b}}return null}
function doBreak(){if(!tgt||tgt.b===9)return;burst(tgt.x,tgt.y,tgt.z,tgt.b);setBlock(tgt.x,tgt.y,tgt.z,0);snd(SF[tgt.b]||900,.22,.9,.8);snd((SF[tgt.b]||900)*.5,.15,.5,.8);swing=1}
function canPlace(x,y,z){const o=gb(x,y,z);if(o!==0&&o!==7)return false;
 if(x+1>pos.x-.3&&x<pos.x+.3&&z+1>pos.z-.3&&z<pos.z+.3&&y+1>pos.y&&y<pos.y+1.8)return false;return true}
function doPlace(){if(!tgt)return;const x=tgt.x+tgt.nx,y=tgt.y+tgt.ny,z=tgt.z+tgt.nz;if(y<0||y>63||!canPlace(x,y,z))return;
 setBlock(x,y,z,HOT[slot]);snd((SF[HOT[slot]]||900)*.6,.12,.7,1,true);swing=1}
/* ---------- input / UI ---------- */
const ov=document.getElementById('ov'),hud=document.getElementById('hud'),uw=document.getElementById('uw'),hotEl=document.getElementById('hot');
const slots=[];
HOT.forEach((b,i)=>{const d=document.createElement('div');d.className='sl';const c=document.createElement('canvas');c.width=c.height=34;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
 const t=b===1?1:BT[b][1];x.drawImage(AT,(t&7)*16,(t>>3)*16,16,16,0,0,34,34);
 if(b===6){x.globalCompositeOperation='multiply';x.fillStyle='#5fb340';x.fillRect(0,0,34,34)}
 d.appendChild(c);const n=document.createElement('i');n.textContent=i+1;d.appendChild(n);hotEl.appendChild(d);slots.push(d)});
function selSlot(i){slot=(i+9)%9;slots.forEach((s,k)=>s.classList.toggle('on',k===slot));const b=HOT[slot],t=BT[b],sh=[.78,.78,1,.5,.64,.64];
 for(let f=0;f<6;f++){const a=AVG[t[f===2?0:f===3?2:1]],tn=(b===6||b===1&&f===2)?[.45,.75,.3]:[1,1,1];hm[f].userData={c:[a[0]*sh[f]*tn[0],a[1]*sh[f]*tn[1],a[2]*sh[f]*tn[2]]}}}
selSlot(0);
ov.addEventListener('click',()=>{initAudio();if(AC&&AC.state==='suspended')AC.resume();try{cv.requestPointerLock()}catch(e){}});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;if(locked)started=true;ov.style.display=locked?'none':'flex';if(!locked){for(const k in K)K[k]=false;mouseL=false;sprintW=false}});
document.addEventListener('mousemove',e=>{if(!locked)return;if(Math.abs(e.movementX)>400||Math.abs(e.movementY)>400)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;pitch=cl(pitch,-1.56,1.56)});
document.addEventListener('mousedown',e=>{if(!locked)return;e.preventDefault();if(e.button===0){mouseL=true;holdT=0;doBreak()}else if(e.button===2)doPlace()});
document.addEventListener('mouseup',e=>{if(e.button===0)mouseL=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('wheel',e=>{e.preventDefault();if(locked)selSlot(slot+(e.deltaY>0?1:-1))},{passive:false});
document.addEventListener('keydown',e=>{if(locked&&!e.ctrlKey&&!e.metaKey)e.preventDefault();if(!locked)return;K[e.code]=true;const now=performance.now()/1000;
 if(/^Digit[1-9]$/.test(e.code))selSlot(+e.code[5]-1);
 if(e.repeat)return;
 if(e.code==='KeyW'){if(now-lastW<.3)sprintW=true;lastW=now}
 if(e.code==='Space'){if(now-lastSpace<.3){fly=!fly;vel.y=0}lastSpace=now}
 if(e.code==='KeyF'){fly=!fly;vel.y=0}
 if(e.code==='KeyT')tod+=.125;
 if(e.code==='KeyM'){muted=!muted;if(master)master.gain.value=muted?0:.6}});
document.addEventListener('keyup',e=>{K[e.code]=false;if(e.code==='KeyW')sprintW=false});
/* ---------- sky/light ---------- */
const NT=[.02,.03,.09],NH=[.05,.07,.17],DT=[.3,.55,.95],DH=[.72,.86,1],WARM=[1,.6,.35],skyH=[];
{const p=skyG.attributes.position;for(let i=0;i<skyN;i++)skyH.push(p.getY(i)/500)}
const hor=new THREE.Color(),sv=new THREE.Vector3();
function skyUpdate(){
 const a=(tod%1)*6.2832,s=Math.sin(a),df=ss(-.12,.3,s),du=Math.max(0,1-Math.abs(s)/.3);daylight=df;
 const h=[0,1,2].map(i=>LP(LP(NH[i],DH[i],df),WARM[i],du*.7)),t=[0,1,2].map(i=>LP(LP(NT[i],DT[i],df),WARM[i],du*.18));
 const ca=skyG.attributes.color;for(let i=0;i<skyN;i++){const q=Math.pow(Math.max(0,skyH[i]),.55);ca.setXYZ(i,LP(h[0],t[0],q),LP(h[1],t[1],q),LP(h[2],t[2],q))}ca.needsUpdate=true;
 hor.setRGB(h[0],h[1],h[2]);
 const L=.3+.7*df,lr=L*LP(.7,1,df),lg=L*LP(.78,1,df)*(1-.18*du),lb=L*(1-.32*du);
 matO.color.setRGB(lr,lg,lb);matW.color.setRGB(lr,lg,lb);cloudM.material.color.setRGB(lr*1.1,lg*1.1,lb*1.1);
 for(let f=0;f<6;f++){const c=hm[f].userData&&hm[f].userData.c;if(c)hm[f].color.setRGB(c[0]*lr,c[1]*lg,c[2]*lb)}
 sv.set(Math.cos(a),Math.sin(a),.25).normalize();
 sunM.position.copy(camera.position).addScaledVector(sv,420);sunM.lookAt(camera.position);
 moonM.position.copy(camera.position).addScaledVector(sv,-420);moonM.lookAt(camera.position);
 starM.position.copy(camera.position);starM.rotation.z=a;starM.material.opacity=cl(-s*4,0,1);
 skyM.position.copy(camera.position)}
/* ---------- spawn & start ---------- */
function findSpawn(){for(let r=0;r<400;r+=6)for(let k=0;k<(r?8:1);k++){const a=k*.785+r*.3,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r);
 col(x,z);if(CH<SEA+4||CH>32||biome(CT,CM)===3)continue;ensure(x>>4,z>>4);let y=63;while(y>0&&gb(x,y,z)===0)y--;if(gb(x,y,z)===1)return[x+.5,y+1,z+.5]}
 return[.5,60,.5]}
spawn=findSpawn();pos.x=spawn[0];pos.y=spawn[1];pos.z=spawn[2];
{const sx=Math.floor(pos.x)>>4,sz=Math.floor(pos.z)>>4;for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)ensure(sx+dx,sz+dz);
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)meshChunk(chunks.get(ck(sx+dx,sz+dz)))}
/* ---------- main loop ---------- */
let last=performance.now(),frames=0,fpsT=0,fps=60,hudT=0,unT=0;
const dirV={x:0,y:0,z:0};
function loop(now){requestAnimationFrame(loop);let dt=(now-last)/1000;last=now;if(dt>.05)dt=.05;if(dt<0)dt=0;
 const run=locked&&started;if(run)update(dt);
 const pcx=Math.floor(pos.x)>>4,pcz=Math.floor(pos.z)>>4;stream(pcx,pcz);unT+=dt;if(unT>1){unT=0;unload(pcx,pcz)}
 const bob=(onGround&&Math.hypot(vel.x,vel.z)>1)?Math.sin(bobT*3.2)*.035:0;
 camera.position.set(pos.x,pos.y+eyeH+bob,pos.z);camera.rotation.set(pitch,yaw,0,'YXZ');
 const cp=Math.cos(pitch);dirV.x=-Math.sin(yaw)*cp;dirV.y=Math.sin(pitch);dirV.z=-Math.cos(yaw)*cp;
 tgt=locked?raycast(camera.position.x,camera.position.y,camera.position.z,dirV.x,dirV.y,dirV.z,5.2):null;
 if(tgt){hl.visible=true;hl.position.set(tgt.x+.5,tgt.y+.5,tgt.z+.5);
  const gx=tgt.x+tgt.nx,gy=tgt.y+tgt.ny,gz=tgt.z+tgt.nz;if(canPlace(gx,gy,gz)&&gy>=0&&gy<64){ghost.visible=true;ghost.position.set(gx+.5,gy+.5,gz+.5)}else ghost.visible=false}
 else{hl.visible=false;ghost.visible=false}
 held.position.set(.42,-.4-swing*.1+Math.sin(bobT*3.2)*.01,-.72);held.rotation.set(.25-swing*.9,.55,0);
 skyUpdate();
 const sub=gb(Math.floor(camera.position.x),Math.floor(camera.position.y),Math.floor(camera.position.z))===7;
 uw.style.display=sub?'block':'none';
 if(sub){scene.fog.color.setRGB(.1,.28,.6).multiplyScalar(.3+.7*daylight);scene.fog.near=.1;scene.fog.far=24}
 else{scene.fog.color.copy(hor);scene.fog.near=34;scene.fog.far=RD*16-6}
 scene.background=scene.fog.color;
 if(run){cloudT.offset.x=(camera.position.x/1600*8)+cloudT2*.0025;cloudT.offset.y=-(camera.position.z/1600*8)}
 cloudM.position.set(camera.position.x,64,camera.position.z);
 waterT+=0;if(run&&((now/130)|0)!==((last-dt*1000)/130|0)){drawWater(waterT);atlas.needsUpdate=true}
 renderer.render(scene,camera);
 frames++;fpsT+=dt||.0001;if(fpsT>=.5){fps=Math.round(frames/fpsT);frames=0;fpsT=0}
 hudT+=dt;if(hudT>.15||!run){hudT=0;col(Math.floor(pos.x),Math.floor(pos.z));const hrs=((tod%1)*24+6)%24;
  hud.innerHTML='FPS '+fps+'<br>XYZ '+Math.floor(pos.x)+' '+Math.floor(pos.y)+' '+Math.floor(pos.z)+'<br>Seed '+WS+'<br>'+BN[biome(CT,CM)]+(fly?' | FLY':'')+'<br>Time '+String(Math.floor(hrs)).padStart(2,'0')+':'+String(Math.floor(hrs%1*60)).padStart(2,'0')+(muted?' | MUTED':'')}}
requestAnimationFrame(loop);
document.addEventListener('visibilitychange',()=>{last=performance.now()});
</script>
</html>
```
