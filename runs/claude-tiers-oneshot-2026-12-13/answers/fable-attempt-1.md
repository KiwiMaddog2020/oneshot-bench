```html
<!DOCTYPE html>
<!--
VOXELCRAFT - single-file voxel sandbox (raw WebGL2, no libraries, no assets).
Open-dimension extras beyond the checklist:
 - Procedural sky shader: gradient sky, moving sun + moon, night stars, warm dusk/dawn horizon, drifting blocky clouds
 - Fog colour always equals the horizon colour, so chunk pop-in is veiled at every time of day
 - Animated water shimmer, underwater blue fog + tint, water refills when you dig beside it
 - Winding rivers, deep oceans, cave mouths that open onto the surface, 2x2x2 ore pockets (coal shallow, iron deep)
 - Emissive glowstone block that stays bright at night
 - Sprint FOV kick, sneak with edge guard and lowered camera, fly mode, swimming
 - Synthesised audio: break / place / footsteps / landing thud / ambient wind, with mute (M)
 - Edits persist when chunks unload and reload; HUD shows biome and clock; T skips time; ?seed=N sets the world
-->
<html lang="en"><head><meta charset="utf-8"><title>VoxelCraft</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:Menlo,Consolas,monospace;color:#fff;user-select:none}
#c{position:fixed;inset:0;width:100%;height:100%;display:block}
#hud{position:fixed;left:8px;top:8px;font-size:13px;line-height:1.5;background:rgba(0,0,0,.45);padding:6px 10px;border-radius:4px;white-space:pre;pointer-events:none}
#cross{position:fixed;left:50%;top:50%;pointer-events:none}
#cross i{position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.85)}
#cross i:first-child{left:-9px;top:-1px;width:18px;height:2px}
#cross i:last-child{left:-1px;top:-9px;width:2px;height:18px}
#wt{position:fixed;inset:0;background:rgba(20,70,170,.35);display:none;pointer-events:none}
#hot{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:4px;background:rgba(0,0,0,.5);padding:5px;border-radius:6px;pointer-events:none}
#hot div{position:relative;width:44px;height:44px;border:3px solid rgba(255,255,255,.2);border-radius:4px;box-sizing:border-box}
#hot div.s{border-color:#fff;box-shadow:0 0 8px #fff;transform:scale(1.12)}
#hot canvas{width:100%;height:100%;image-rendering:pixelated;display:block}
#hot span{position:absolute;left:2px;top:0;font-size:10px;text-shadow:1px 1px 0 #000}
#ov{position:fixed;inset:0;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;cursor:pointer}
.box{background:rgba(20,24,30,.92);border:2px solid #777;border-radius:8px;padding:18px 28px;max-width:560px;font-size:13px;line-height:1.7}
.box h1{margin:0 0 6px;font-size:24px;letter-spacing:2px}.box b{color:#fd6}
#help{position:fixed;right:8px;top:8px;display:none;pointer-events:none}
</style></head><body>
<canvas id="c"></canvas><div id="wt"></div><div id="cross"><i></i><i></i></div><div id="hud"></div><div id="hot"></div>
<div id="help"><div class="box" id="hb"></div></div>
<div id="ov"><div class="box"><h1 id="ttl">VOXELCRAFT</h1><div id="ob"></div><p style="text-align:center;color:#8f8;font-size:15px;margin:10px 0 0" id="go">Click to play</p></div></div>
<script>
"use strict";
const SEED=1337;
const qs=new URLSearchParams(location.search).get('seed');
const WS=(qs!==null&&qs!==''&&isFinite(+qs))?(+qs|0):SEED;
const CH=112,SEA=32,R=8,fl=Math.floor,$=i=>document.getElementById(i);
const CTRL='<b>Mouse</b> look &nbsp; <b>W A S D</b> move &nbsp; <b>Space</b> jump / swim up<br><b>Shift</b> (hold) or double-tap <b>W</b> sprint &nbsp; <b>C</b> sneak<br><b>Left click</b> break (hold to keep mining) &nbsp; <b>Right click</b> place<br><b>1-9</b> or <b>mouse wheel</b> select block<br><b>F</b> toggle fly (Space up, C down) &nbsp; <b>T</b> skip time forward<br><b>M</b> mute sound &nbsp; <b>H</b> show/hide this help in game<br><b>Esc</b> or <b>P</b> pause (frees mouse) &nbsp; click to resume<br>Seed: '+WS+' &nbsp; (set with ?seed=N in the URL)';
$('ob').innerHTML=CTRL;$('hb').innerHTML=CTRL;
// ---------- noise ----------
function h3(x,y,z){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1440662683)^Math.imul(WS,2246822519);h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>15),2654435761);return((h^(h>>>16))>>>0)/4294967296}
const sm=t=>t*t*(3-2*t),ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
function n2(x,z,s){const ix=fl(x),iz=fl(z),fx=sm(x-ix),fz=sm(z-iz),a=h3(ix,s,iz),b=h3(ix+1,s,iz),c=h3(ix,s,iz+1),d=h3(ix+1,s,iz+1);return a+(b-a)*fx+(c-a)*fz+(a-b-c+d)*fx*fz}
function fbm(x,z,o,s){let v=0,a=1,t=0;for(let i=0;i<o;i++){v+=(n2(x,z,s+i*7)*2-1)*a;t+=a;a*=.5;x*=2;z*=2}return v/t}
function n3(x,y,z,s){const ix=fl(x),iy=fl(y),iz=fl(z),fx=sm(x-ix),fy=sm(y-iy),fz=sm(z-iz),X=ix+s*9173;
const a=h3(X,iy,iz),b=h3(X+1,iy,iz),c=h3(X,iy+1,iz),d=h3(X+1,iy+1,iz),e=h3(X,iy,iz+1),f=h3(X+1,iy,iz+1),g=h3(X,iy+1,iz+1),h=h3(X+1,iy+1,iz+1);
const p=a+(b-a)*fx,q=c+(d-c)*fx,r=e+(f-e)*fx,t=g+(h-g)*fx,u=p+(q-p)*fy,v=r+(t-r)*fy;return u+(v-u)*fz}
// ---------- world generation ----------
let cH=0,cB=0;const BN=['Plains','Desert','Forest','Snowy Mountains'];
function col(x,z){const t=fbm(x/170,z/170,2,11),m=fbm(x/150,z/150,2,23),cont=fbm(x/380,z/380,3,37),hill=fbm(x/95,z/95,4,51),det=fbm(x/17,z/17,2,67);
const mt=ss(.02,.4,-t),ft=ss(.05,.35,t);let h=SEA+5+cont*30+hill*(11+mt*26-ft*6)+det*1.6+mt*9;
const r=Math.abs(fbm(x/180,z/180,2,83)),k=(1-ss(.008,.05,r))*(1-ss(SEA+8,SEA+18,h));h+=(SEA-3.5-h)*k;
h=Math.round(h);cH=h<3?3:h>98?98:h;cB=t<-.1?3:(t>.1&&m<.08)?1:m>.02?2:0}
function carve(x,y,z,h){if(y<2||y>h||(h<SEA+4&&y>h-7))return false;const a=n3(x/24,y/15,z/24,1)-.5;if(a>.085||a<-.085)return false;const b=n3(x/24,y/15,z/24,2)-.5;return b<.085&&b>-.085}
function tree(x,z,h,b){if(b==1||h<SEA+2||h>60)return 0;if(h3(x,991,z)>=(b==2?.035:b==3?.012:.003))return 0;if(carve(x,h,z,h))return 0;return 4+(h3(x,77,z)*3|0)}
const HB=new Int16Array(400),BB=new Uint8Array(400);
const chunks=new Map(),edits=new Map(),key=(x,z)=>(x+32768)*65536+(z+32768);
function gen(cx,cz){const d=new Uint8Array(256*CH),x0=cx*16,z0=cz*16;
for(let j=0;j<20;j++)for(let i=0;i<20;i++){col(x0+i-2,z0+j-2);HB[i+j*20]=cH;BB[i+j*20]=cB}
for(let z=0;z<16;z++)for(let x=0;x<16;x++){const k=x+2+(z+2)*20,h=HB[k],b=BB[k],wx=x0+x,wz=z0+z,ci=x|z<<4;d[ci]=9;
 const beach=h<=SEA+1,snow=h>=66,rock=h>=59;
 for(let y=1;y<=h;y++){let id=3;const dp=h-y;
  if(dp<4){if(beach||b==1)id=4;else if(snow)id=dp==0?8:3;else if(rock&&b!=3)id=3;else id=dp==0?(b==3?19:1):2}
  if(id==3){const o=h3((wx>>1)+5000,y>>1,wz>>1);if(o<.012&&y<26)id=11;else if(o>.965&&y<56)id=10}
  if(carve(wx,y,wz,h))continue;d[ci|y<<8]=id}
 for(let y=h+1;y<=SEA;y++)d[ci|y<<8]=7;
 if(h>SEA+1){const top=d[ci|h<<8],r=h3(wx,555,wz);
  if(top==4&&b==1){if(r<.006){const n=2+(h3(wx,556,wz)*2|0);for(let i=1;i<=n;i++)d[ci|(h+i)<<8]=15}}
  else if(top==1&&r<(b==2?.1:.16))d[ci|(h+1)<<8]=r<.012?16:r<.024?18:17}}
const put=(x,y,z,id,f)=>{if(x<0||x>15||z<0||z>15||y>=CH)return;const i=x|z<<4|y<<8;if(f||d[i]==0)d[i]=id};
for(let j=0;j<20;j++)for(let i=0;i<20;i++){const k=i+j*20,h=HB[k],th=tree(x0+i-2,z0+j-2,h,BB[k]);if(!th)continue;
 const lx=i-2,lz=j-2,sp=BB[k]==3,top=h+th;
 if(sp){for(let y=h+2;y<=top+1;y++){const rr=y>top?0:y==top?1:((top-y)&1)?2:1;for(let a=-rr;a<=rr;a++)for(let b=-rr;b<=rr;b++){if(rr&&Math.abs(a)==rr&&Math.abs(b)==rr)continue;put(lx+a,y,lz+b,14)}}}
 else for(let y=top-2;y<=top+1;y++){const rr=y>=top?1:2;for(let a=-rr;a<=rr;a++)for(let b=-rr;b<=rr;b++){if(Math.abs(a)==rr&&Math.abs(b)==rr&&(y==top+1||(rr==2&&h3(x0+lx+a,y,z0+lz+b)<.5)))continue;put(lx+a,y,lz+b,6)}}
 for(let y=h+1;y<=top;y++)put(lx,y,lz,5,true)}
const e=edits.get(key(cx,cz));if(e)for(const[i,v]of e)d[i]=v;return d}
function chunk(cx,cz){const k=key(cx,cz);let c=chunks.get(k);if(!c){c={cx,cz,d:gen(cx,cz),m:null,w:null,ok:false};chunks.set(k,c)}return c}
let lc=null;
function get(x,y,z){if(y<0)return 9;if(y>=CH)return 0;const cx=x>>4,cz=z>>4;if(!lc||lc.cx!=cx||lc.cz!=cz){const c=chunks.get(key(cx,cz));if(!c)return 3;lc=c}return lc.d[(x&15)|(z&15)<<4|y<<8]}
// ---------- block tables ----------
const TL=[0,[0,1,2],[2,2,2],[3,3,3],[4,4,4],[6,5,6],[7,7,7],[8,8,8],[9,9,9],[10,10,10],[11,11,11],[12,12,12],[13,13,13],[14,14,14],[15,15,15],[23,16,23],[17,17,17],[18,18,18],[19,19,19],[9,20,2],[21,21,21],[22,22,22]];
const NB=22,OP=new Uint8Array(NB),PL=new Uint8Array(NB),SOL=new Uint8Array(NB);
for(let i=1;i<NB;i++){PL[i]=(i>=16&&i<=18)?1:0;OP[i]=(i!=7&&!PL[i])?1:0;SOL[i]=OP[i]}
const HOT=[1,2,3,13,12,5,4,21,20],NAMES={1:'Grass',2:'Dirt',3:'Stone',13:'Cobblestone',12:'Planks',5:'Log',4:'Sand',21:'Brick',20:'Glowstone'};
// ---------- procedural texture atlas ----------
const AT=document.createElement('canvas');AT.width=AT.height=256;const ax=AT.getContext('2d'),img=ax.createImageData(256,256);
let rs=(WS^0x5bd1e995)>>>0;function rnd(){rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const C=(r,g,b,v=.12)=>{const k=1+(rnd()-.5)*2*v;return[r*k,g*k,b*k]};
function T(i,fn){const bx=(i&15)*16,by=(i>>4)*16;for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=fn(x,y);if(!c)continue;const p=((by+y)*256+bx+x)*4;img.data[p]=c[0];img.data[p+1]=c[1];img.data[p+2]=c[2];img.data[p+3]=255}}
const dirt=()=>rnd()<.1?C(104,72,48,.08):C(134,96,67,.14),stone=()=>rnd()<.14?C(102,102,106,.05):C(128,128,131,.08),grs=()=>C(96,160,62,.16);
const ore=(r,g,b)=>(x,y)=>h3(x>>1,r,y>>1)<.2?C(r,g,b,.15):stone();
const flower=(r,g,b)=>(x,y)=>{const dx=x-7.5,dy=y-5,d=dx*dx+dy*dy;if(d<1.5)return C(255,170,40,.05);if(d<9)return C(r,g,b,.1);if(y>=8&&(x==7||(x==8&&y==11)||(x==6&&y==13)))return C(50,130,40,.1);return null};
T(0,grs);T(1,(x,y)=>y<3+(h3(x,1,0)*3|0)?grs():dirt());T(2,dirt);T(3,stone);T(4,()=>C(222,208,150,.08));
T(5,x=>C(104,80,48,.1).map(v=>v*(x%4==0?.72:x%4==2?1.08:1)));
T(6,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5))|0;return d>6?C(104,80,48,.1):C(176,142,88,.06).map(v=>v*(d%2?.8:1))});
T(7,()=>rnd()<.28?C(38,84,30,.1):C(62,128,44,.2));T(8,()=>C(52,104,214,.08));T(9,()=>C(240,246,252,.04));
T(10,()=>rnd()<.4?C(40,40,42,.3):C(92,92,94,.25));T(11,ore(34,34,36));T(12,ore(214,170,130));
T(13,(x,y)=>C(178,140,84,.07).map(v=>v*(y%4==3?.68:(x+(y>>2)*5)%8==0?.8:1)));
T(14,(x,y)=>{const xx=x+((y>>2)&1)*2,k=((xx&3)==0||(y&3)==0)?.55:.78+h3(xx>>2,9,y>>2)*.4;return C(125,125,127,.08).map(v=>v*k)});
T(15,()=>rnd()<.3?C(24,58,36,.1):C(40,92,56,.18));T(16,x=>C(60,140,54,.1).map(v=>v*(x%4==1?.7:1)));T(23,()=>C(78,160,66,.1));
T(17,flower(220,40,40));T(19,flower(245,215,60));
T(18,(x,y)=>y>=15-(h3(x,3,7)*11|0)&&h3(x,5,y>>2)<.75?C(86,150,56,.2):null);
T(20,(x,y)=>y<3+(h3(x,2,0)*3|0)?C(240,246,252,.04):dirt());
T(21,()=>rnd()<.3?C(255,240,170,.1):C(230,170,70,.2));
T(22,(x,y)=>(y&3)==3||((x+((y>>2)&1)*4)&7)==7?C(190,186,176,.06):C(160,72,56,.1));
ax.putImageData(img,0,0);
const PCOL=[[0,0,0]];for(let i=1;i<NB;i++){const t=TL[i][1],bx=(t&15)*16,by=(t>>4)*16;let r=0,g=0,b=0,n=0;for(let y=0;y<16;y++)for(let x=0;x<16;x++){const p=((by+y)*256+bx+x)*4;if(img.data[p+3]){r+=img.data[p];g+=img.data[p+1];b+=img.data[p+2];n++}}PCOL.push([r/n/255,g/n/255,b/n/255])}
// ---------- GL ----------
const cv=$('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false});
if(!gl)document.body.innerHTML='<h2 style="padding:40px">WebGL2 is required.</h2>';
function mk(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);const u={};return{p,u:n=>(n in u)?u[n]:(u[n]=gl.getUniformLocation(p,n))}}
const PM=mk(`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 t;layout(location=2)in float l;uniform mat4 M;out vec2 vT;out float vL;out vec3 vP;void main(){vT=t;vL=l;vP=p;gl_Position=M*vec4(p,1.);}`,`#version 300 es
precision highp float;in vec2 vT;in float vL;in vec3 vP;uniform sampler2D S;uniform vec3 fog,cam;uniform float fn,ff,day,al,tm;out vec4 o;
void main(){vec4 c=texture(S,vT);if(c.a<.5)discard;vec3 k=c.rgb*(vL>1.5?1.:vL*day);
if(al<1.)k*=.9+.13*sin(vP.x*1.7+tm*1.8)*sin(vP.z*1.9+tm*1.3)+.06*sin((vP.x+vP.z)*5.+tm*3.);
o=vec4(mix(k,fog,smoothstep(fn,ff,distance(vP,cam))),al);}`);
const PS=mk(`#version 300 es
out vec2 q;void main(){vec2 p=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*4.-1.;q=p;gl_Position=vec4(p,1.,1.);}`,`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform vec3 F,R,U,top,hor,sun,cam;uniform float tn,asp,day,tm;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 d=normalize(F+R*q.x*tn*asp+U*q.y*tn);vec3 c=mix(hor,top,pow(max(d.y,0.),.55));float sd=dot(d,sun);
if(d.y>0.){vec3 s=floor(d*150.);c+=step(.9982,hs(s.xy+s.z*17.3))*(1.-day)*.85;}
c+=vec3(1.,.6,.3)*pow(max(sd,0.),10.)*.3;
c=mix(c,vec3(1.,.96,.72),smoothstep(.9982,.9989,sd));c=mix(c,vec3(.86,.89,.96),smoothstep(.9987,.9992,-sd));
if(d.y>0.01){float t=(150.-cam.y)/d.y;vec2 p=cam.xz+d.xz*t;p.x+=tm*3.;float n=hs(floor(p/16.))*.5+hs(floor(p/48.))*.5;
c=mix(c,vec3(.22+.78*day),step(.6,n)*.85*exp(-t*.0015)*smoothstep(.01,.1,d.y));}
o=vec4(c,1.);}`);
const PC=mk(`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 c;uniform mat4 M;uniform float sz;out vec4 vc;void main(){gl_Position=M*vec4(p,1.);gl_PointSize=sz/gl_Position.w;vc=c;}`,`#version 300 es
precision mediump float;in vec4 vc;out vec4 o;void main(){o=vc;}`);
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,AT);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const skyVao=gl.createVertexArray(),cVao=gl.createVertexArray(),cBuf=gl.createBuffer();
gl.bindVertexArray(cVao);gl.bindBuffer(gl.ARRAY_BUFFER,cBuf);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);gl.bindVertexArray(null);
function up(m,arr){if(m){gl.deleteBuffer(m.b);gl.deleteVertexArray(m.v)}if(!arr.length)return null;const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);
for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12);gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,20);gl.bindVertexArray(null);return{v,b,n:arr.length/6}}
// ---------- meshing ----------
const FC=[[1,0,0,[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],.8],[-1,0,0,[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],.8],[0,1,0,[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],1],[0,-1,0,[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],.5],[0,0,1,[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],.64],[0,0,-1,[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],.64]];
const XQ=[[[.15,0,.15],[.85,0,.85],[.85,1,.85],[.15,1,.15]],[[.15,0,.85],[.85,0,.15],[.85,1,.15],[.15,1,.85]]];
const O1=[0,1,2,0,2,3],O2=[1,2,3,1,3,0],V=new Float32Array(24),A=[0,0,0,0];
function build(c){const nb=[];for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)nb.push(chunk(c.cx+i,c.cz+j).d);
const g=(x,y,z)=>y<0?9:y>=CH?0:nb[((x+16)>>4)+((z+16)>>4)*3][(x&15)|(z&15)<<4|y<<8];
const o=[],w=[],d=c.d,x0=c.cx*16,z0=c.cz*16;
for(let y=0;y<CH;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){const id=d[x|z<<4|y<<8];if(!id)continue;
 if(PL[id]){const tl=TL[id][1],tu=tl&15,tv=tl>>4;for(const Q of XQ){for(let k=0;k<4;k++){const q=Q[k],b=k*6;V[b]=x0+x+q[0];V[b+1]=y+q[1];V[b+2]=z0+z+q[2];V[b+3]=(tu+(k==1||k==2?.995:.005))/16;V[b+4]=(tv+(k<2?.995:.005))/16;V[b+5]=.95}
  for(const i of O1){const b=i*6;o.push(V[b],V[b+1],V[b+2],V[b+3],V[b+4],V[b+5])}}continue}
 const wat=id==7,lo=wat&&g(x,y+1,z)!=7?.12:0,out=wat?w:o;
 for(let f=0;f<6;f++){const F=FC[f],nx=F[0],ny=F[1],nz=F[2],n=g(x+nx,y+ny,z+nz);if(wat?(n==7||OP[n]):OP[n])continue;
  const tl=TL[id][f==2?0:f==3?2:1],tu=tl&15,tv=tl>>4,cs=F[3],sh=F[4];
  for(let k=0;k<4;k++){const q=cs[k],ox=q[0]*2-1,oy=q[1]*2-1,oz=q[2]*2-1;let ao=3;
   if(!wat){let s1,s2,s3;
    if(nx){s1=OP[g(x+nx,y+oy,z)];s2=OP[g(x+nx,y,z+oz)];s3=OP[g(x+nx,y+oy,z+oz)]}
    else if(ny){s1=OP[g(x+ox,y+ny,z)];s2=OP[g(x,y+ny,z+oz)];s3=OP[g(x+ox,y+ny,z+oz)]}
    else{s1=OP[g(x+ox,y,z+nz)];s2=OP[g(x,y+oy,z+nz)];s3=OP[g(x+ox,y+oy,z+nz)]}
    ao=(s1&&s2)?0:3-s1-s2-s3}
   A[k]=ao;const b=k*6;V[b]=x0+x+q[0];V[b+1]=y+q[1]-(q[1]?lo:0);V[b+2]=z0+z+q[2];V[b+3]=(tu+(k==1||k==2?.995:.005))/16;V[b+4]=(tv+(k<2?.995:.005))/16;V[b+5]=id==20?2:sh*(.52+ao*.16)}
  const ord=A[0]+A[2]>A[1]+A[3]?O1:O2;for(const i of ord){const b=i*6;out.push(V[b],V[b+1],V[b+2],V[b+3],V[b+4],V[b+5])}}}
c.m=up(c.m,o);c.w=up(c.w,w);c.ok=true}
const dirty=new Set();
function set(x,y,z,id){if(y<1||y>=CH)return;const cx=x>>4,cz=z>>4,k=key(cx,cz),c=chunks.get(k);if(!c)return;const i=(x&15)|(z&15)<<4|y<<8;c.d[i]=id;let e=edits.get(k);if(!e)edits.set(k,e=new Map());e.set(i,id);
const lx=x&15,lz=z&15;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if((a<0&&lx)||(a>0&&lx<15)||(b<0&&lz)||(b>0&&lz<15))continue;const n=chunks.get(key(cx+a,cz+b));if(n&&n.ok)dirty.add(n)}}
const OFF=[];for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)if(i*i+j*j<=R*R+R)OFF.push([i,j]);OFF.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]);
function stream(budget){const pcx=fl(px)>>4,pcz=fl(pz)>>4,t0=performance.now();
for(const[i,j]of OFF){const c=chunks.get(key(pcx+i,pcz+j));if(c&&c.ok)continue;build(chunk(pcx+i,pcz+j));if(performance.now()-t0>budget)break}}
function unload(){const pcx=fl(px)>>4,pcz=fl(pz)>>4;for(const[k,c]of chunks)if(Math.abs(c.cx-pcx)>R+3||Math.abs(c.cz-pcz)>R+3){if(c.m){gl.deleteBuffer(c.m.b);gl.deleteVertexArray(c.m.v)}if(c.w){gl.deleteBuffer(c.w.b);gl.deleteVertexArray(c.w.v)}chunks.delete(k)}lc=null}
// ---------- player ----------
let px=0,py=0,pz=0,vx=0,vy=0,vz=0,yaw=0,pitch=0,onG=false,fly=false,sprint=false,sneak=false,inW=false,headW=false,eh=1.62,fov=70,sel=0;
let K={},lmb=false,rmb=false,mt=0,pt=0,lastW=0,locked=false,paused=true,time=.08,ct=0,stepD=0,tg=null,fv=[0,0,-1],helpOn=false;
(function(){let sx=0;for(let i=0;i<4000;i++){const x=i*3;col(x,0);const h=cH;if(h<SEA+2||h>55||(cB!=0&&cB!=2)||carve(x,h,0,h))continue;let ok=true;for(let a=-3;a<=3&&ok;a++)for(let b=-3;b<=3;b++){col(x+a,b);if(tree(x+a,b,cH,cB)||cH>h+1){ok=false;break}}if(ok){sx=x;break}}
col(sx,0);px=sx+.5;pz=.5;py=cH+1.01})();
function hit(x,y,z){const x0=fl(x-.3),x1=fl(x+.3),y0=fl(y),y1=fl(y+1.8),z0=fl(z-.3),z1=fl(z+.3);for(let a=x0;a<=x1;a++)for(let b=y0;b<=y1;b++)for(let c=z0;c<=z1;c++)if(SOL[get(a,b,c)])return true;return false}
function tick(dt){const sn=Math.sin(yaw),cs=Math.cos(yaw);let f=(K.KeyW?1:0)-(K.KeyS?1:0),s=(K.KeyD?1:0)-(K.KeyA?1:0);const l=Math.hypot(f,s)||1;f/=l;s/=l;
inW=get(fl(px),fl(py+.4),fl(pz))==7;headW=get(fl(px),fl(py+eh),fl(pz))==7;sneak=!!K.KeyC&&!fly;if(!K.KeyW)sprint=false;
const spr=(K.ShiftLeft||K.ShiftRight||sprint)&&f>0&&!sneak;let sp=fly?(spr?22:11):sneak?1.6:spr?6.8:4.3;if(inW&&!fly)sp*=.55;
const a=Math.min(1,dt*(onG||fly?14:inW?6:4));vx+=((-sn*f+cs*s)*sp-vx)*a;vz+=((-cs*f-sn*s)*sp-vz)*a;
if(fly)vy+=(((K.Space?1:0)-(K.KeyC?1:0))*sp-vy)*Math.min(1,dt*14);
else if(inW)vy+=((K.Space?5.2:-2.2)-vy)*Math.min(1,dt*5);
else{vy-=28*dt;if(vy<-50)vy=-50;if(K.Space&&onG){vy=8.4;onG=false}}
fov+=((spr&&(vx*vx+vz*vz>20)?82:70)-fov)*Math.min(1,dt*8);eh+=((sneak?1.32:1.62)-eh)*Math.min(1,dt*12);
const n=Math.ceil(Math.max(Math.abs(vx),Math.abs(vy),Math.abs(vz))*dt/.4)||1,h=dt/n;
for(let i=0;i<n;i++){const wg=onG,ox=px,oz=pz;
 px+=vx*h;if(hit(px,py,pz)){px=vx>0?fl(px+.3)-.301:fl(px-.3)+1.301;vx=0}else if(sneak&&wg&&!hit(px,py-.15,pz)){px=ox;vx=0}
 pz+=vz*h;if(hit(px,py,pz)){pz=vz>0?fl(pz+.3)-.301:fl(pz-.3)+1.301;vz=0}else if(sneak&&wg&&!hit(px,py-.15,pz)){pz=oz;vz=0}
 py+=vy*h;onG=false;if(hit(px,py,pz)){if(vy<0){if(vy<-13)noise(300,.12,.35);py=fl(py)+1.001;onG=true}else py=fl(py+1.8)-1.801;vy=0}
 if(onG&&!inW){stepD+=Math.hypot(px-ox,pz-oz);if(stepD>2.2){stepD=0;noise(520,.07,.13)}}}
if(py<-20){py=CH;vy=0}
if(lmb){mt-=dt;if(mt<=0){brk();mt=.25}}if(rmb){pt-=dt;if(pt<=0){place();pt=.25}}}
function ray(){const ox=px,oy=py+eh,oz=pz,d=fv;let x=fl(ox),y=fl(oy),z=fl(oz);const sx=d[0]>0?1:-1,sy=d[1]>0?1:-1,sz=d[2]>0?1:-1,dx=Math.abs(1/(d[0]||1e-9)),dy=Math.abs(1/(d[1]||1e-9)),dz=Math.abs(1/(d[2]||1e-9));
let tx=(d[0]>0?x+1-ox:ox-x)*dx,ty=(d[1]>0?y+1-oy:oy-y)*dy,tz=(d[2]>0?z+1-oz:oz-z)*dz,nx=0,ny=0,nz=0;
for(let i=0;i<24;i++){if(tx<ty&&tx<tz){if(tx>5)break;x+=sx;tx+=dx;nx=-sx;ny=nz=0}else if(ty<tz){if(ty>5)break;y+=sy;ty+=dy;ny=-sy;nx=nz=0}else{if(tz>5)break;z+=sz;tz+=dz;nz=-sz;nx=ny=0}
 const id=get(x,y,z);if(id&&id!=7)return{x,y,z,nx,ny,nz,id}}return null}
function look(){const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);fv=[-sy*cp,sp,-cy*cp]}
const parts=[];
function brk(){look();tg=ray();if(!tg||tg.id==9)return;const{x,y,z,id}=tg;
const wn=get(x,y+1,z)==7||(y<=SEA&&(get(x+1,y,z)==7||get(x-1,y,z)==7||get(x,y,z+1)==7||get(x,y,z-1)==7));set(x,y,z,wn?7:0);
let yy=y+1,a;while((a=get(x,yy,z))&&(PL[a]||a==15)){set(x,yy,z,0);yy++}
const c=PCOL[id];for(let i=0;i<16;i++){const k=.75+Math.random()*.5;parts.push({x:x+Math.random(),y:y+Math.random(),z:z+Math.random(),vx:(Math.random()-.5)*4,vy:Math.random()*4.5,vz:(Math.random()-.5)*4,l:.5+Math.random()*.7,r:c[0]*k,g:c[1]*k,b:c[2]*k})}
noise(1500,.16,.5);tone(170,60,.1,.22)}
function place(){look();tg=ray();if(!tg)return;let{x,y,z}=tg;if(!PL[tg.id]){x+=tg.nx;y+=tg.ny;z+=tg.nz}const cur=get(x,y,z);if((cur&&cur!=7&&!PL[cur])||y<1||y>=CH)return;
if(x+1>px-.3&&x<px+.3&&y+1>py&&y<py+1.8&&z+1>pz-.3&&z<pz+.3)return;set(x,y,z,HOT[sel]);tone(330,150,.09,.35);noise(700,.05,.2)}
// ---------- audio ----------
let AC=null,MG=null,nbuf=null,mute=false;
function audio(){if(AC){if(AC.state!='running')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
MG=AC.createGain();MG.connect(AC.destination);nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const s=AC.createBufferSource();s.buffer=nbuf;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=340;const g=AC.createGain();g.gain.value=.05;
const lfo=AC.createOscillator();lfo.frequency.value=.13;const lg=AC.createGain();lg.gain.value=.03;lfo.connect(lg);lg.connect(g.gain);s.connect(f);f.connect(g);g.connect(MG);s.start();lfo.start()}
function noise(fr,dur,vol){if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource();s.buffer=nbuf;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=fr;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(MG);s.start(t,Math.random()*.5,dur+.02)}
function tone(f0,f1,dur,vol){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator();o.type='triangle';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+.02)}
// ---------- input ----------
const ov=$('ov');
function lock(){audio();try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
ov.addEventListener('click',lock);cv.addEventListener('click',()=>{if(!locked)lock()});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;paused=!locked;ov.style.display=locked?'none':'flex';K={};lmb=rmb=false;sprint=false;$('ttl').textContent='PAUSED';$('go').textContent='Click to resume'});
document.addEventListener('mousemove',e=>{if(!locked)return;const mx=e.movementX||0,my=e.movementY||0;if(Math.abs(mx)>400||Math.abs(my)>400)return;yaw-=mx*.0023;pitch-=my*.0023;if(pitch>1.55)pitch=1.55;if(pitch<-1.55)pitch=-1.55});
document.addEventListener('mousedown',e=>{if(!locked)return;e.preventDefault();if(e.button==0){lmb=true;brk();mt=.3}else if(e.button==2){rmb=true;place();pt=.3}});
document.addEventListener('mouseup',e=>{if(e.button==0)lmb=false;else if(e.button==2)rmb=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('wheel',e=>{e.preventDefault();if(locked&&e.deltaY){sel=(sel+(e.deltaY>0?1:8))%9;hot()}},{passive:false});
document.addEventListener('keydown',e=>{const c=e.code;if(!locked){if(c=='Space'||c=='Tab')e.preventDefault();return}
if(c!='F5'&&c!='F11'&&c!='F12')e.preventDefault();if(e.repeat)return;K[c]=true;
if(c=='KeyW'){const n=performance.now();if(n-lastW<280)sprint=true;lastW=n}
else if(c=='KeyF'){fly=!fly;vy=0}else if(c=='KeyT')time+=.04;else if(c=='KeyM'){mute=!mute;if(MG)MG.gain.value=mute?0:1}
else if(c=='KeyH'){helpOn=!helpOn;$('help').style.display=helpOn?'block':'none'}else if(c=='KeyP')document.exitPointerLock();
else if(c.startsWith('Digit')){const n=+c[5];if(n>=1&&n<=9){sel=n-1;hot()}}});
document.addEventListener('keyup',e=>{K[e.code]=false});
window.addEventListener('blur',()=>{K={};lmb=rmb=false});
// ---------- hotbar / hud ----------
const hotEl=$('hot');HOT.forEach((id,i)=>{const d=document.createElement('div'),c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.imageSmoothingEnabled=false;const t=TL[id][1];x.drawImage(AT,(t&15)*16,(t>>4)*16,16,16,0,0,32,32);
const s=document.createElement('span');s.textContent=i+1;d.appendChild(c);d.appendChild(s);hotEl.appendChild(d)});
function hot(){[...hotEl.children].forEach((d,i)=>d.className=i==sel?'s':'')}hot();
const hud=$('hud');let fpsN=0,fpsT=0,fps=60;
function hudUp(){col(fl(px),fl(pz));const hr=(time*24+6)%24,hh=fl(hr),mm=fl((hr-hh)*60);
hud.textContent='FPS '+fps+'\nXYZ '+fl(px)+' '+fl(py)+' '+fl(pz)+'\nSeed '+WS+'\n'+BN[cB]+'  '+(hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm+'\n'+NAMES[HOT[sel]]+(fly?'  [FLY]':'')+(mute?'  [MUTED]':'')+'\nH = help'}
// ---------- render ----------
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const cArr=new Float32Array(7*2400);
function render(){const dpr=Math.min(window.devicePixelRatio||1,1.5),W=fl(innerWidth*dpr),H=fl(innerHeight*dpr);if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}
gl.viewport(0,0,W,H);const asp=W/H,sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
fv=[-sy*cp,sp,-cy*cp];const f=fv,r=[cy,0,-sy],u=[sy*sp,cp,cy*sp],ex=px,ey=py+eh,ez=pz,fr=fov*Math.PI/180,tn=Math.tan(fr/2);
const sa=time*6.28318,sun=[Math.cos(sa)*.9,Math.sin(sa)*.9,.436],day=ss(-.2,.25,sun[1]),dusk=1-ss(0,.45,Math.abs(sun[1]));
const top=mixc([.01,.02,.07],[.3,.55,.95],day);let hor=mixc(mixc([.03,.05,.12],[.68,.84,1],day),[1,.55,.28],dusk*.6);const light=.22+.78*day;
let fog=hor,fn=R*16*.5,ff=R*16-8;if(headW){fog=[.08*light,.25*light,.5*light];fn=1;ff=22}
$('wt').style.display=headW?'block':'none';
gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);
if(headW){gl.clearColor(fog[0],fog[1],fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT)}else{gl.useProgram(PS.p);gl.uniform3fv(PS.u('F'),f);gl.uniform3fv(PS.u('R'),r);gl.uniform3fv(PS.u('U'),u);gl.uniform3fv(PS.u('top'),top);gl.uniform3fv(PS.u('hor'),hor);gl.uniform3fv(PS.u('sun'),sun);gl.uniform3f(PS.u('cam'),ex,ey,ez);gl.uniform1f(PS.u('tn'),tn);gl.uniform1f(PS.u('asp'),asp);gl.uniform1f(PS.u('day'),day);gl.uniform1f(PS.u('tm'),ct);gl.bindVertexArray(skyVao);gl.drawArrays(gl.TRIANGLES,0,3)}
gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
const t=1/tn,n=.05,fa=500,Aa=(fa+n)/(n-fa),Bb=2*fa*n/(n-fa),tx=-(r[0]*ex+r[1]*ey+r[2]*ez),ty=-(u[0]*ex+u[1]*ey+u[2]*ez),tz=f[0]*ex+f[1]*ey+f[2]*ez;
const M=new Float32Array([t/asp*r[0],t*u[0],-Aa*f[0],f[0],t/asp*r[1],t*u[1],-Aa*f[1],f[1],t/asp*r[2],t*u[2],-Aa*f[2],f[2],t/asp*tx,t*ty,Aa*tz+Bb,-tz]);
gl.useProgram(PM.p);gl.uniformMatrix4fv(PM.u('M'),false,M);gl.uniform3fv(PM.u('fog'),fog);gl.uniform3f(PM.u('cam'),ex,ey,ez);gl.uniform1f(PM.u('fn'),fn);gl.uniform1f(PM.u('ff'),ff);gl.uniform1f(PM.u('day'),light);gl.uniform1f(PM.u('al'),1);gl.uniform1f(PM.u('tm'),ct);
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(PM.u('S'),0);
const vis=[];for(const c of chunks.values()){if(!c.ok)continue;const dx=c.cx*16+8-ex,dy=56-ey,dz=c.cz*16+8-ez;if(dx*f[0]+dy*f[1]+dz*f[2]<-60||dx*dx+dz*dz>(ff+24)*(ff+24))continue;vis.push(c);if(c.m){gl.bindVertexArray(c.m.v);gl.drawArrays(gl.TRIANGLES,0,c.m.n)}}
// highlight + particles
tg=locked?ray():null;let k=0;const P=(x,y,z,r,g,b,a)=>{cArr[k++]=x;cArr[k++]=y;cArr[k++]=z;cArr[k++]=r;cArr[k++]=g;cArr[k++]=b;cArr[k++]=a};let nl=0;
if(tg){const e=.004,a=tg.x-e,b=tg.y-e,c=tg.z-e,d=tg.x+1+e,g=tg.y+1+e,h=tg.z+1+e,L=[[a,b,c,d,b,c],[a,b,h,d,b,h],[a,g,c,d,g,c],[a,g,h,d,g,h],[a,b,c,a,g,c],[d,b,c,d,g,c],[a,b,h,a,g,h],[d,b,h,d,g,h],[a,b,c,a,b,h],[d,b,c,d,b,h],[a,g,c,a,g,h],[d,g,c,d,g,h]];
 for(const l of L){P(l[0],l[1],l[2],0,0,0,1);P(l[3],l[4],l[5],0,0,0,1)}nl=24}
const np=Math.min(parts.length,2000);for(let i=0;i<np;i++){const p=parts[i];P(p.x,p.y,p.z,p.r*light,p.g*light,p.b*light,1)}
if(k){gl.useProgram(PC.p);gl.uniformMatrix4fv(PC.u('M'),false,M);gl.uniform1f(PC.u('sz'),.11*H*t);gl.bindVertexArray(cVao);gl.bindBuffer(gl.ARRAY_BUFFER,cBuf);gl.bufferData(gl.ARRAY_BUFFER,cArr.subarray(0,k),gl.DYNAMIC_DRAW);
 if(nl)gl.drawArrays(gl.LINES,0,nl);if(np)gl.drawArrays(gl.POINTS,nl,np)}
gl.useProgram(PM.p);gl.uniform1f(PM.u('al'),.72);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
for(const c of vis)if(c.w){gl.bindVertexArray(c.w.v);gl.drawArrays(gl.TRIANGLES,0,c.w.n)}
gl.disable(gl.BLEND);gl.bindVertexArray(null)}
// ---------- main loop ----------
let last=performance.now(),hudT=0,unT=0;
function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;fpsN++;fpsT+=dt;if(fpsT>=.5){fps=Math.round(fpsN/fpsT);fpsN=0;fpsT=0}
if(dt>.05)dt=.05;if(dt<0)dt=0;
if(dirty.size){for(const c of dirty)build(c);dirty.clear()}
if(!paused){time=(time+dt/600)%1;ct+=dt;tick(dt);
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts[i]=parts[parts.length-1];parts.pop();continue}p.vy-=20*dt;const ny=p.y+p.vy*dt;if(SOL[get(fl(p.x),fl(ny),fl(p.z))]){p.vy=0;p.vx*=.6;p.vz*=.6}else p.y=ny;const nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;if(!SOL[get(fl(nx),fl(p.y),fl(nz))]){p.x=nx;p.z=nz}}}
if(dirty.size){for(const c of dirty)build(c);dirty.clear()}
stream(5);unT+=dt;if(unT>2){unT=0;unload()}
render();hudT+=dt;if(hudT>.2){hudT=0;hudUp()}}
if(gl){(function(){const pcx=fl(px)>>4,pcz=fl(pz)>>4;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)build(chunk(pcx+i,pcz+j))})();
while(hit(px,py,pz)&&py<CH)py+=1;hudUp();requestAnimationFrame(frame)}
</script></body></html>
```
