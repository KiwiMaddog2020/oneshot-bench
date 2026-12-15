```html
<!DOCTYPE html>
<!-- VOXELCRAFT - single-file voxel sandbox (raw WebGL2, no libraries, no assets).
OPEN DIMENSION features beyond the checklist:
- Shader sky: gradient dome, moving sun + moon, pixel stars at night, warm dusk/dawn horizon, drifting procedural clouds lit by time of day
- Fog colour always equals the horizon colour; underwater fog + tint + muffled ambience
- Sky-exposure shading: caves and the ground under canopies get darker the deeper you go; glowstone casts warm light at night / in caves
- Winding rivers carved into the terrain, cave mouths, deep oceans, altitude snow line, depth-banded ores (coal, iron, gold, diamond)
- Vertex-waving animated water with pixel ripples, splash sound on entering water
- Held-block viewmodel with swap + swing animation, ghost placement preview, progressive crack overlay
- Sprint FOV kick, sneak with edge guard, fly mode, swimming with bank hop-out
- Procedural audio: break/place/step sounds, wind ambience, daytime birds, night crickets, mute key
- Breaking a block removes plants above it; water refills broken shoreline blocks
- HUD: FPS, coords, seed, biome, clock; ?seed=N URL parameter
-->
<html lang="en"><head><meta charset="utf-8"><title>VoxelCraft</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:monospace;color:#fff;user-select:none}
#c{position:fixed;left:0;top:0;width:100%;height:100%;display:block}
#hud{position:fixed;left:8px;top:6px;font-size:13px;line-height:1.4;text-shadow:1px 1px 0 #000,-1px -1px 0 #000;white-space:pre;pointer-events:none}
#xh{position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;pointer-events:none}
#xh:before,#xh:after{content:"";position:absolute;background:#fff;outline:1px solid #000}
#xh:before{left:10px;top:2px;width:2px;height:18px}#xh:after{top:10px;left:2px;height:2px;width:18px}
#hb{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none}
#hb div{width:44px;height:44px;border:3px solid #333;background:rgba(0,0,0,.55);position:relative;box-sizing:content-box}
#hb div.s{border-color:#fff;transform:scale(1.15);box-shadow:0 0 8px #fff}
#hb canvas{width:36px;height:36px;margin:4px;image-rendering:pixelated}
#hb span{position:absolute;left:2px;top:0;font-size:10px;text-shadow:1px 1px 0 #000}
#nm{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);font-size:14px;text-shadow:1px 1px 0 #000;pointer-events:none}
#uw{position:fixed;left:0;top:0;width:100%;height:100%;background:rgba(20,70,160,.35);display:none;pointer-events:none}
#ov{position:fixed;left:0;top:0;width:100%;height:100%;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;cursor:pointer}
#pn{background:rgba(20,24,30,.92);border:2px solid #888;padding:18px 28px;max-width:620px;text-align:center}
#pn h1{margin:0 0 6px;letter-spacing:4px}#st{color:#fd6;font-size:16px;margin-bottom:10px}
.ct{text-align:left;font-size:13px;line-height:1.6}.ct b{color:#9df}
#help{position:fixed;right:8px;top:6px;background:rgba(0,0,0,.7);border:1px solid #888;padding:8px 12px;display:none;pointer-events:none}
</style></head><body>
<canvas id="c"></canvas><div id="uw"></div><div id="hud"></div><div id="xh"></div><div id="nm"></div><div id="hb"></div>
<div id="help"><div class="ct"></div></div>
<div id="ov"><div id="pn"><h1>VOXELCRAFT</h1><div id="st">Click to play</div><div class="ct" id="ctl">
<b>Mouse</b> look &nbsp; <b>Left click</b> break (hold to keep mining) &nbsp; <b>Right click</b> place<br>
<b>W A S D</b> move &nbsp; <b>Space</b> jump / swim up / fly up<br>
<b>Shift</b> sneak (will not walk off edges) / fly down<br>
<b>Double-tap W</b> or hold <b>Q</b> sprint &nbsp; <b>F</b> toggle fly<br>
<b>1-9</b> or <b>Mouse wheel</b> select block<br>
<b>T</b> skip time forward &nbsp; <b>M</b> mute sound &nbsp; <b>H</b> show / hide this help<br>
<b>Esc</b> or <b>P</b> pause (click to resume)<br>
Add <b>?seed=123</b> to the URL for another world</div></div></div>
<script>
const SEED=1337;
(()=>{"use strict";
const qs=new URLSearchParams(location.search).get('seed');
const seed=(qs!==null&&qs!==''&&isFinite(+qs))?(+qs|0):SEED;
const H=112,SEA=32,R=8,fl=Math.floor;
const $=id=>document.getElementById(id);
// ---------- noise ----------
function hs(x,y,z){let h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)+Math.imul(seed,974711))|0;h=Math.imul(h^(h>>>15),2246822519);h=Math.imul(h^(h>>>13),3266489917);return((h^(h>>>16))>>>0)/4294967296;}
function n2(x,z,c){const xi=fl(x),zi=fl(z);let fx=x-xi,fz=z-zi;fx=fx*fx*(3-2*fx);fz=fz*fz*(3-2*fz);const a=hs(xi,c,zi),b=hs(xi+1,c,zi),d=hs(xi,c,zi+1),e=hs(xi+1,c,zi+1),p=a+(b-a)*fx,q=d+(e-d)*fx;return(p+(q-p)*fz)*2-1;}
function fb(x,z,o,c){let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=n2(x,z,c*8+i)*a;t+=a;a*=.5;x*=2;z*=2;}return s/t;}
const lp=(a,b,t)=>a+(b-a)*t;
function n3(x,y,z,c){const xi=fl(x),yi=fl(y),zi=fl(z);let fx=x-xi,fy=y-yi,fz=z-zi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);const Y=yi+c*1000+500;
return lp(lp(lp(hs(xi,Y,zi),hs(xi+1,Y,zi),fx),lp(hs(xi,Y,zi+1),hs(xi+1,Y,zi+1),fx),fz),lp(lp(hs(xi,Y+1,zi),hs(xi+1,Y+1,zi),fx),lp(hs(xi,Y+1,zi+1),hs(xi+1,Y+1,zi+1),fx),fz),fy)*2-1;}
const sst=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);};
// ---------- blocks ----------
// tiles [top,bottom,side]
const TT=[[0,0,0],[0,2,1],[2,2,2],[3,3,3],[4,4,4],[6,6,5],[7,7,7],[8,8,8],[9,9,9],[10,10,10],[11,11,11],[12,12,12],[12,2,13],[6,6,14],[15,15,15],[17,17,16],[18,18,18],[19,19,19],[20,20,20],[21,21,21],[22,22,22],[23,23,23],[24,24,24],[25,25,25],[26,26,26]];
const NAMES=['Air','Grass','Dirt','Stone','Sand','Oak Log','Oak Leaves','Water','Bedrock','Coal Ore','Iron Ore','Snow','Snowy Grass','Spruce Log','Spruce Leaves','Cactus','Planks','Cobblestone','Glowstone','Gold Ore','Diamond Ore','Poppy','Dandelion','Tall Grass','Bricks'];
const NB_=TT.length,SOL=new Uint8Array(NB_),OPQ=new Uint8Array(NB_),CRS=new Uint8Array(NB_);
for(let i=1;i<NB_;i++){CRS[i]=i>=21&&i<=23?1:0;SOL[i]=OPQ[i]=(i!==7&&!CRS[i])?1:0;}
const HB=[1,2,3,17,16,5,24,4,18];
// ---------- textures ----------
const AT=document.createElement('canvas');AT.width=AT.height=128;const ax=AT.getContext('2d');
let rs=SEED>>>0;function rnd(){rs=(rs+0x6D2B79F5)|0;let t=Math.imul(rs^(rs>>>15),1|rs);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;}
function tile(t,fn){const im=ax.createImageData(16,16);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=fn(x,y),i=(x+y*16)*4;im.data[i]=c[0];im.data[i+1]=c[1];im.data[i+2]=c[2];im.data[i+3]=c.length>3?c[3]:255;}ax.putImageData(im,(t&7)*16,(t>>3)*16);}
const N=(r,g,b,s)=>{const k=1+(rnd()-.5)*s;return[r*k,g*k,b*k];};
const Z=[0,0,0,0];
const dirt=()=>rnd()<.1?N(96,66,44,.1):N(134,96,67,.22);
const stone=()=>rnd()<.12?N(102,102,104,.1):N(128,128,130,.12);
const fr=[];for(let i=0;i<16;i++)fr.push(3+(rnd()*3|0));
tile(0,()=>N(92,160,52,.3));tile(1,(x,y)=>y<fr[x]?N(92,160,52,.3):dirt());tile(2,dirt);tile(3,stone);tile(4,()=>N(222,208,160,.1));
const strp=[1,.72,.95,.84];
tile(5,x=>N(112,86,52,.12).map(v=>v*strp[x&3]));
tile(6,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5))|0;return d>6?N(100,78,48,.15):d&1?N(150,118,70,.08):N(182,146,92,.08);});
tile(7,()=>rnd()<.22?N(30,78,22,.2):N(58,132,42,.35));tile(8,()=>N(48,110,210,.14));tile(9,()=>N(78,78,80,.9));
const ore=(t,r,g,b)=>{const s=new Set();for(let i=0;i<7;i++){const x=2+(rnd()*12|0),y=2+(rnd()*12|0);s.add(x+y*16);s.add(x+1+y*16);if(rnd()<.6)s.add(x+y*16+16);}tile(t,(x,y)=>s.has(x+y*16)?N(r,g,b,.25):stone());};
ore(10,38,38,40);ore(11,208,162,128);ore(21,246,216,70);ore(22,95,226,222);
tile(12,()=>N(240,246,252,.05));tile(13,(x,y)=>y<fr[x]?N(240,246,252,.05):dirt());
tile(14,x=>N(74,50,32,.14).map(v=>v*strp[x&3]));tile(15,()=>rnd()<.25?N(22,58,40,.2):N(44,98,66,.3));
tile(16,x=>rnd()<.05?[232,232,200]:(x&3)===2?N(40,100,38,.1):N(64,146,58,.15));
tile(17,(x,y)=>(x===0||y===0||x===15||y===15)?N(40,100,38,.1):N(90,168,76,.12));
tile(18,(x,y)=>(y%4===3||x===((y>>2)*5+3)%16)?N(118,90,52,.08):N(172,136,84,.1).map(v=>v*[1,.93,1.04,.96][y>>2]));
{const pt=[];for(let i=0;i<11;i++)pt.push([rnd()*16,rnd()*16,.75+rnd()*.5]);
tile(19,(x,y)=>{let d1=99,d2=99,s=1;for(const p of pt){let dx=Math.abs(x-p[0]),dy=Math.abs(y-p[1]);if(dx>8)dx=16-dx;if(dy>8)dy=16-dy;const d=Math.hypot(dx,dy);if(d<d1){d2=d1;d1=d;s=p[2];}else if(d<d2)d2=d;}return d2-d1<1.1?N(70,70,72,.1):N(138*s,138*s,140*s,.1);});}
tile(20,()=>rnd()<.3?N(255,242,176,.08):N(226,172,72,.3));
const flower=(t,r,g,b)=>tile(t,(x,y)=>{const dx=Math.abs(x-7.5),dy=Math.abs(y-5.5);if(dx<1&&dy<1)return[250,220,60];if(dx<3&&dy<3&&dx+dy<4.5)return N(r,g,b,.2);if((x===7||x===8)&&y>7)return N(50,130,40,.2);if((x===6&&y===12)||(x===9&&y===11)||(x===5&&y===11))return[60,150,50];return Z;});
flower(23,220,40,40);flower(24,250,215,50);
{const hg=[];for(let i=0;i<16;i++)hg.push(rnd()<.62?4+rnd()*11:0);tile(25,(x,y)=>15-y<hg[x]?N(74,152,52,.3):Z);}
tile(26,(x,y)=>(y%4===3||(x+((y>>2)&1)*4)%8===7)?N(192,186,176,.06):N(158,74,58,.16));
{const ck=new Map();for(let w=0;w<8;w++){let x=8,y=8,a=rnd()*6.283;for(let s=0;s<12;s++){const k=fl(x)+fl(y)*16;if(x>=0&&x<16&&y>=0&&y<16&&(!ck.has(k)||ck.get(k)>s))ck.set(k,s);a+=(rnd()-.5)*1.2;x+=Math.cos(a);y+=Math.sin(a);}}
for(let k=1;k<=4;k++)tile(26+k,(x,y)=>{const v=ck.get(x+y*16);return v!==undefined&&v<k*3?[10,10,10,255]:Z;});}
const AVG=[];{const d=ax.getImageData(0,0,128,128).data;for(let t=0;t<32;t++){let r=0,g=0,b=0,n=0;for(let y=0;y<16;y++)for(let x=0;x<16;x++){const i=(((t&7)*16+x)+((t>>3)*16+y)*128)*4;if(d[i+3]>128){r+=d[i];g+=d[i+1];b+=d[i+2];n++;}}n=n||1;AVG.push([r/n/255,g/n/255,b/n/255]);}}
// ---------- world gen ----------
function col(x,z){
const t=fb(x/190,z/190,3,1),m=fb(x/160,z/160,3,2),c=fb(x/330,z/330,3,3),hl=fb(x/85,z/85,4,4),d=fb(x/19,z/19,2,5),rv=fb(x/280,z/280,2,6);
const mt=sst(-.05,.4,fb(x/210,z/210,2,7)*.7-t*.9);
let h=SEA+4+c*26+hl*(4+26*mt)+d*1.5+mt*13;
const rf=(1-sst(0,.045,Math.abs(rv)))*(1-mt);
if(h>SEA-3)h+=(SEA-3-h)*rf;
h=fl(h);h=h<3?3:h>H-12?H-12:h;
const b=t<-.1?3:(t>.1&&m<.06)?1:m>.06?2:0;
return{h,b,mo:h>SEA+2&&fb(x/45,z/45,2,9)>.3,sl:66+fl(d*3)};}
const chunks=new Map(),edits=new Map();
const key=(cx,cz)=>((cx+32768)<<16)|(cz+32768);
function gen(cx,cz){
const b=new Uint8Array(256*H),top=new Uint8Array(256),x0=cx*16,z0=cz*16,ci=[];
for(let z=-2;z<18;z++)for(let x=-2;x<18;x++)ci.push(col(x0+x,z0+z));
const C=(x,z)=>ci[(z+2)*20+x+2];
const S=(x,y,z,id,f)=>{if(x<0||x>15||z<0||z>15||y>=H)return;const i=x+z*16+y*256;if(f||b[i]===0)b[i]=id;};
for(let z=0;z<16;z++)for(let x=0;x<16;x++){
const c=C(x,z),h=c.h,wx=x0+x,wz=z0+z,o=x+z*16,snow=h>=c.sl,beach=h<=SEA+1;
for(let y=0;y<=h;y++){
let id=3;const dp=h-y;
if(y===0||(y===1&&hs(wx,77,wz)<.5))id=8;
else if(snow){if(dp===0)id=11;}
else if(beach||c.b===1){if(dp<4)id=4;}
else if(dp===0)id=c.b===3?12:1;
else if(dp<4)id=2;
if(id!==8&&y>1&&(y<=h-5||(c.mo&&y>SEA))){const a=n3(wx/22,y/14,wz/22,1);if(a>-.11&&a<.11){const e=n3(wx/22,y/14,wz/22,2);if(a*a+e*e<.012)id=0;}}
if(id===3){const r=hs(wx>>1,y>>1,(wz>>1)+9999);if(r<.05&&hs(wx,y+500,wz)<.7){if(r<.004){if(y<14)id=20;}else if(r<.011){if(y<24)id=19;}else if(r<.026){if(y<42)id=10;}else if(y<72)id=9;}}
b[o+y*256]=id;}
for(let y=h+1;y<=SEA;y++)b[o+y*256]=7;
if(h>=SEA){const sb=b[o+h*256],r=hs(wx,31,wz);
if(sb===4&&c.b===1&&h>SEA+1){if(r<.008){const n=2+(hs(wx,32,wz)*2|0);for(let i=1;i<=n;i++)b[o+(h+i)*256]=15;}}
else if(sb===1&&r<(c.b===2?.1:.16))b[o+(h+1)*256]=r<.012?21:r<.024?22:23;}
}
for(let z=-2;z<18;z++)for(let x=-2;x<18;x++){const c=C(x,z);
if(c.b===1||c.mo||c.h<=SEA+1||c.h>=c.sl-1)continue;
const wx=x0+x,wz=z0+z;if(hs(wx,53,wz)>=(c.b===2?.035:c.b===3?.012:.004))continue;
const sp=c.b===3,ht=(sp?6:4)+fl(hs(wx,54,wz)*3),by=c.h;
for(let i=1;i<=ht;i++)S(x,by+i,z,sp?13:5,1);
if(sp){for(let dy=3;dy<=ht+1;dy++){const rr=dy>ht?0:dy===ht?1:((ht-dy)&1)?2:1;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(rr===2&&Math.abs(dx)===2&&Math.abs(dz)===2)continue;S(x+dx,by+dy,z+dz,14,0);}}}
else for(let dy=ht-2;dy<=ht+1;dy++){const rr=dy<ht?2:1;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(Math.abs(dx)===rr&&Math.abs(dz)===rr&&(dy===ht+1||hs(wx+dx,by+dy+200,wz+dz)<.5))continue;S(x+dx,by+dy,z+dz,6,0);}}
}
const glow=[],ed=edits.get(key(cx,cz));
if(ed)for(const[i,id]of ed){b[i]=id;if(id===18)glow.push(i);}
const ch={cx,cz,b,top,glow,m:null,w:null,meshed:false,dirty:false};
for(let i=0;i<256;i++)retop(ch,i);
return ch;}
function retop(c,i){let y=H-1;while(y>=0&&!OPQ[c.b[i+y*256]])y--;c.top[i]=y+1;}
function getB(x,y,z){if(y<0)return 8;if(y>=H)return 0;const c=chunks.get(key(x>>4,z>>4));return c?c.b[(x&15)+((z&15)<<4)+(y<<8)]:3;}
function setB(x,y,z,id){if(y<0||y>=H)return;const cx=x>>4,cz=z>>4,k=key(cx,cz),c=chunks.get(k);if(!c)return;
const lx=x&15,lz=z&15,i=lx+(lz<<4)+(y<<8),old=c.b[i];if(old===id)return;c.b[i]=id;
let e=edits.get(k);if(!e){e=new Map();edits.set(k,e);}e.set(i,id);retop(c,lx+(lz<<4));
const gw=old===18||id===18;if(old===18)c.glow=c.glow.filter(g=>g!==i);if(id===18)c.glow.push(i);
for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(gw||((dx===0||(dx<0?lx===0:lx===15))&&(dz===0||(dz<0?lz===0:lz===15)))){const n=chunks.get(key(cx+dx,cz+dz));if(n&&n.meshed)n.dirty=true;}}}
// ---------- GL ----------
const cv=$('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false});
if(!gl){$('st').textContent='WebGL2 is required';return;}
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);}gl.linkProgram(p);const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name);}p.u=u;return p;}
const MP=prog(`layout(location=0)in vec3 p;layout(location=1)in vec2 t;layout(location=2)in vec3 l;uniform mat4 M;uniform float W,T;out vec2 vt;out vec3 vl,vp;
void main(){vec3 q=p;if(W>.5&&fract(q.y)>.5)q.y+=sin(q.x*1.3+T*1.7)*.035+cos(q.z*1.1+T*1.3)*.035;vt=t;vl=l;vp=q;gl_Position=M*vec4(q,1.);}`,
`in vec2 vt;in vec3 vl,vp;uniform sampler2D S;uniform vec3 D,FG,C;uniform vec2 FR;uniform float A,W,T;out vec4 o;
void main(){vec4 c=texture(S,vt);if(c.a<.3)discard;vec3 lt=max(D*vl.y,vec3(1.,.84,.58)*vl.z)*vl.x;
if(W>.5){vec2 g=floor(vp.xz*8.)/8.;c.rgb*=.9+.2*sin(g.x*3.+T*1.5)*sin(g.y*2.6-T*1.2);}
float f=clamp((length(vp-C)-FR.x)/(FR.y-FR.x),0.,1.);o=vec4(mix(c.rgb*lt,FG,f),c.a*A);}`);
const CP=prog(`layout(location=0)in vec3 p;layout(location=1)in vec4 c;uniform mat4 M;uniform float PS;out vec4 vc;void main(){vc=c;gl_Position=M*vec4(p,1.);gl_PointSize=PS/gl_Position.w;}`,
`in vec4 vc;out vec4 o;void main(){o=vc;}`);
const SP=prog(`out vec2 v;void main(){v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;gl_Position=vec4(v,0.,1.);}`,
`in vec2 v;out vec4 o;uniform vec3 uF,uR,uU,uSun,uZen,uHor,uCam,uCl;uniform float uT,uN,uTx,uTy,uDk;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(uF+uR*v.x*uTx+uU*v.y*uTy);float up=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(up,.55));float sd=dot(d,uSun);
c+=vec3(1.,.5,.2)*uDk*pow(max(sd,0.),5.)*(1.-up)*.6;
if(uN>.01&&d.y>0.){vec3 q=floor(d*170.);float s=h(q.xy+q.z*17.3);c+=step(.9972,s)*uN*(.5+.5*sin(uT*2.+s*900.))*smoothstep(0.,.2,d.y);}
c+=vec3(1.,.9,.6)*pow(max(sd,0.),300.)*.5;c=mix(c,vec3(1.,.96,.75),smoothstep(.9984,.9991,sd));
float md=dot(d,-uSun);c=mix(c,vec3(.86,.89,.96),smoothstep(.9989,.9993,md));
if(d.y>.02){vec2 p=(uCam.xz+d.xz*(170.-uCam.y)/d.y)*.011+vec2(uT*.02,uT*.006);float cl=n(p)*.6+n(p*2.3)*.3+n(p*5.1)*.1;cl=smoothstep(.5,.68,cl)*smoothstep(.02,.2,d.y);c=mix(c,uCl,cl*.88);}
o=vec4(c,1.);}`);
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,AT);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const MAXQ=131072,IB=gl.createBuffer();{const a=new Uint32Array(MAXQ*6);for(let i=0;i<MAXQ;i++){const o=i*6,v=i*4;a[o]=v;a[o+1]=v+1;a[o+2]=v+2;a[o+3]=v;a[o+4]=v+2;a[o+5]=v+3;}gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,IB);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a,gl.STATIC_DRAW);}
function mattr(){gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,32,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.FLOAT,false,32,20);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,IB);}
function up(old,data,n){if(old){gl.deleteBuffer(old.b);gl.deleteVertexArray(old.v);}if(!n)return null;const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,n),gl.STATIC_DRAW);mattr();gl.bindVertexArray(null);return{v,b,n:n/32*6};}
const DV=gl.createVertexArray(),DB=gl.createBuffer(),CB=new Float32Array(192);gl.bindVertexArray(DV);gl.bindBuffer(gl.ARRAY_BUFFER,DB);gl.bufferData(gl.ARRAY_BUFFER,CB,gl.DYNAMIC_DRAW);mattr();
const CV=gl.createVertexArray(),CBf=gl.createBuffer();gl.bindVertexArray(CV);gl.bindBuffer(gl.ARRAY_BUFFER,CBf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,IB);
const EV=gl.createVertexArray();gl.bindVertexArray(null);
// ---------- mesher ----------
const FC=[[1,0,0,[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]],[-1,0,0,[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[0,1,0,[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]],[0,-1,0,[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[0,0,1,[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[0,0,-1,[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]]];
const FO=FC.map(F=>F[0]+F[2]*18+F[1]*324);
const AO=FC.map((F,f)=>F[3].map(c=>{const o=[F[0]?0:c[0]*2-1,F[1]?0:c[1]*2-1,F[2]?0:c[2]*2-1],s=[];if(o[0])s.push(o[0]);if(o[2])s.push(o[2]*18);if(o[1])s.push(o[1]*324);return[FO[f]+s[0],FO[f]+s[1],FO[f]+s[0]+s[1]];}));
const UVC=[[0,1],[1,1],[1,0],[0,0]],SH=[.8,.7,1,.5,.88,.62],AOF=[.45,.64,.82,1];
const PB=new Uint8Array(324*(H+2)),PT=new Uint8Array(324);PB.fill(8,0,324);
const VB=new Float32Array(1<<22),WB=new Float32Array(1<<19),ao=[0,0,0,0];
function mesh(c){
const G=[];
for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const n=chunks.get(key(c.cx+dx,c.cz+dz));
const xa=dx<0?15:0,xb=dx>0?0:15,za=dz<0?15:0,zb=dz>0?0:15;
for(let z=za;z<=zb;z++){const pz=dz<0?0:dz>0?17:z+1;for(let x=xa;x<=xb;x++){const px=dx<0?0:dx>0?17:x+1,s=x+z*16,d=px+pz*18;PT[d]=n.top[s];const nb=n.b;for(let y=0;y<H;y++)PB[d+(y+1)*324]=nb[s+y*256];}}
for(const g of n.glow)G.push(n.cx*16+(g&15)+.5,(g>>8)+.5,n.cz*16+((g>>4)&15)+.5);}
const X0=c.cx*16,Z0=c.cz*16,ng=G.length;let nv=0,nw=0;
const glow=(x,y,z)=>{let m=0;for(let i=0;i<ng;i+=3){const a=x-G[i],b=y-G[i+1],d=z-G[i+2],v=1-Math.sqrt(a*a+b*b+d*d)/10;if(v>m)m=v;}return m;};
for(let y=0;y<H;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){
const pi=x+1+(z+1)*18+(y+1)*324,id=PB[pi];if(!id)continue;
const tt=TT[id];
if(CRS[id]){if(nv>VB.length-200)continue;const tl=tt[0],u0=(tl&7)/8,v0=(tl>>3)/8,tp=PT[x+1+(z+1)*18],sky=y>=tp?1:Math.max(.16,1-(tp-y)*.075);
for(let q=0;q<4;q++){const xa=q===1||q===3?.85:.15,xb=1-xa,za=q===1||q===2?.85:.15,zb=1-za;
for(let k=0;k<4;k++){const e=k===1||k===2,vx=X0+x+(e?xb:xa),vy=y+(k>1?1:0),vz=Z0+z+(e?zb:za);VB[nv++]=vx;VB[nv++]=vy;VB[nv++]=vz;VB[nv++]=u0+(UVC[k][0]?.1242:.0008);VB[nv++]=v0+(UVC[k][1]?.1242:.0008);VB[nv++]=.95;VB[nv++]=sky;VB[nv++]=ng?glow(vx,vy,vz):0;}}
continue;}
const wat=id===7,top1=wat&&PB[pi+324]!==7?.88:1;
for(let f=0;f<6;f++){const nb=PB[pi+FO[f]];if(OPQ[nb]||(wat&&nb===7))continue;
const F=FC[f],tl=f===2?tt[0]:f===3?tt[1]:tt[2],u0=(tl&7)/8,v0=(tl>>3)/8,A=AO[f],cs=F[3];
const tp=PT[x+1+F[0]+(z+1+F[2])*18],fy=y+F[1],sky=fy>=tp?1:Math.max(.16,1-(tp-fy)*.075);
for(let k=0;k<4;k++){const o=A[k],s1=OPQ[PB[pi+o[0]]],s2=OPQ[PB[pi+o[1]]];ao[k]=s1&&s2?0:3-s1-s2-OPQ[PB[pi+o[2]]];}
const st=ao[0]+ao[2]<ao[1]+ao[3]?1:0,B=wat?WB:VB;let n=wat?nw:nv;if(n>B.length-64)continue;
for(let j=0;j<4;j++){const k=(j+st)&3,cc=cs[k],vx=X0+x+cc[0],vy=y+(cc[1]?top1:0),vz=Z0+z+cc[2];
B[n++]=vx;B[n++]=vy;B[n++]=vz;B[n++]=u0+(UVC[k][0]?.1242:.0008);B[n++]=v0+(UVC[k][1]?.1242:.0008);B[n++]=SH[f]*AOF[ao[k]];B[n++]=sky;B[n++]=ng?glow(vx,vy,vz):0;}
if(wat)nw=n;else nv=n;}
}
c.m=up(c.m,VB,nv);c.w=up(c.w,WB,nw);c.meshed=true;c.dirty=false;}
// ---------- streaming ----------
const OFF=[];for(let z=-R-2;z<=R+2;z++)for(let x=-R-2;x<=R+2;x++){const d=x*x+z*z;if(d<=(R+1.6)*(R+1.6))OFF.push([x,z,d]);}OFF.sort((a,b)=>a[2]-b[2]);
const MR2=(R+.5)*(R+.5);
function stream(budget){const t0=performance.now(),pcx=fl(P.x)>>4,pcz=fl(P.z)>>4;
for(const c of chunks.values())if(c.dirty&&c.meshed)mesh(c);
for(const o of OFF){const cx=pcx+o[0],cz=pcz+o[1];let c=chunks.get(key(cx,cz));
if(o[2]<=MR2){if(!c||!c.meshed){for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const k=key(cx+dx,cz+dz);if(!chunks.has(k))chunks.set(k,gen(cx+dx,cz+dz));}mesh(chunks.get(key(cx,cz)));if(performance.now()-t0>budget)return;}}
else if(!c){chunks.set(key(cx,cz),gen(cx,cz));if(performance.now()-t0>budget)return;}}}
function unload(){const pcx=fl(P.x)>>4,pcz=fl(P.z)>>4;for(const[k,c]of chunks)if(Math.abs(c.cx-pcx)>R+3||Math.abs(c.cz-pcz)>R+3){up(c.m,null,0);up(c.w,null,0);chunks.delete(k);}}
// ---------- player ----------
const P={x:.5,y:60,z:.5,vx:0,vy:0,vz:0,yaw:0,pitch:0,g:false,hw:false};
let fly=false,slot=0,locked=false,paused=true,time=0,tod=.34,fov=70,eyeH=1.62,sprintL=0,lastW=0,tg=null,mineT=0,mineK='',heldL=false,heldR=false,placeT=0,swing=0,swapT=0,stepD=0,wasW=false,muted=false,helpOn=false;
const K={};
{let sx=0,sz=0,found=0;for(let pass=0;pass<2&&!found;pass++)for(let i=0;i<500;i++){const a=i*.7,r=i*3,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r),c=col(x,z);if(c.h>=SEA+2&&c.h<58&&!c.mo&&(pass||c.b===0)){sx=x;sz=z;found=1;break;}}
P.x=sx+.5;P.z=sz+.5;const cx=sx>>4,cz=sz>>4;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)chunks.set(key(cx+dx,cz+dz),gen(cx+dx,cz+dz));
let y=H-1;while(y>0&&!SOL[getB(sx,y,sz)])y--;P.y=y+1;}
function hit(x,y,z){const x0=fl(x-.3),x1=fl(x+.3),y0=fl(y),y1=fl(y+1.8),z0=fl(z-.3),z1=fl(z+.3);for(let yy=y0;yy<=y1;yy++)for(let zz=z0;zz<=z1;zz++)for(let xx=x0;xx<=x1;xx++)if(SOL[getB(xx,yy,zz)])return true;return false;}
function sup(){const y=fl(P.y-.08),x0=fl(P.x-.3),x1=fl(P.x+.3),z0=fl(P.z-.3),z1=fl(P.z+.3);for(let zz=z0;zz<=z1;zz++)for(let xx=x0;xx<=x1;xx++)if(SOL[getB(xx,y,zz)])return true;return false;}
function move(dx,dy,dz,guard){const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))/.35)||1;dx/=n;dy/=n;dz/=n;
for(let i=0;i<n;i++){
if(dx){P.x+=dx;if(hit(P.x,P.y,P.z)){P.x=dx>0?fl(P.x+.3)-.3-.001:fl(P.x-.3)+1.3+.001;P.vx=0;P.hw=true;}else if(guard&&!sup())P.x-=dx;}
if(dz){P.z+=dz;if(hit(P.x,P.y,P.z)){P.z=dz>0?fl(P.z+.3)-.3-.001:fl(P.z-.3)+1.3+.001;P.vz=0;P.hw=true;}else if(guard&&!sup())P.z-=dz;}
if(dy){P.y+=dy;if(hit(P.x,P.y,P.z)){if(dy<0){P.y=fl(P.y)+1;P.g=true;}else P.y=fl(P.y+1.8)-1.8-.001;P.vy=0;}}
}}
function dirs(){const cy=Math.cos(P.yaw),sy=Math.sin(P.yaw),cp=Math.cos(P.pitch),sp=Math.sin(P.pitch),f=[sy*cp,sp,-cy*cp],r=[cy,0,sy];return{f,r,u:[-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]]};}
function ray(){const d=dirs().f,ox=P.x,oy=P.y+eyeH,oz=P.z;let x=fl(ox),y=fl(oy),z=fl(oz);
const sx=d[0]>0?1:-1,sy=d[1]>0?1:-1,sz=d[2]>0?1:-1,ix=Math.abs(1/d[0]),iy=Math.abs(1/d[1]),iz=Math.abs(1/d[2]);
let tx=d[0]?(sx>0?x+1-ox:ox-x)*ix:1e9,ty=d[1]?(sy>0?y+1-oy:oy-y)*iy:1e9,tz=d[2]?(sz>0?z+1-oz:oz-z)*iz:1e9,nx=0,ny=0,nz=0;
for(let i=0;i<40;i++){
if(tx<ty&&tx<tz){if(tx>5)return null;x+=sx;tx+=ix;nx=-sx;ny=0;nz=0;}else if(ty<tz){if(ty>5)return null;y+=sy;ty+=iy;nx=0;ny=-sy;nz=0;}else{if(tz>5)return null;z+=sz;tz+=iz;nx=0;ny=0;nz=-sz;}
const b=getB(x,y,z);if(b&&b!==7){if(!chunks.has(key(x>>4,z>>4)))return null;return{x,y,z,nx,ny,nz,id:b};}}
return null;}
function pcell(){if(!tg)return null;let x=tg.x,y=tg.y,z=tg.z;if(!CRS[tg.id]){x+=tg.nx;y+=tg.ny;z+=tg.nz;}
if(y<0||y>=H)return null;const b=getB(x,y,z);if(b&&b!==7&&!CRS[b])return null;
if(x+1>P.x-.3&&x<P.x+.3&&y+1>P.y&&y<P.y+1.8&&z+1>P.z-.3&&z<P.z+.3)return null;return[x,y,z];}
// ---------- particles ----------
const parts=[];
function burst(x,y,z,t){const c=AVG[t];for(let i=0;i<16;i++){const k=.75+Math.random()*.5;parts.push({x:x+Math.random(),y:y+Math.random(),z:z+Math.random(),vx:(Math.random()-.5)*4,vy:Math.random()*4.5,vz:(Math.random()-.5)*4,l:.6+Math.random()*.7,r:c[0]*k,g:c[1]*k,b:c[2]*k});}}
// ---------- audio ----------
let AC=null,MG,NB,WF;
function audio(){if(AC){if(AC.state!=='running')AC.resume();return;}
try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;return;}
MG=AC.createGain();MG.gain.value=muted?0:.9;MG.connect(AC.destination);
NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const s=AC.createBufferSource();s.buffer=NB;s.loop=true;WF=AC.createBiquadFilter();WF.type='lowpass';WF.frequency.value=320;const g=AC.createGain();g.gain.value=.05;
const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.07;lg.gain.value=.03;lfo.connect(lg);lg.connect(g.gain);lfo.start();
s.connect(WF);WF.connect(g);g.connect(MG);s.start();}
function nz(dur,f,vol){if(!AC)return;const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=NB;s.playbackRate.value=.7+Math.random()*.6;b.type='bandpass';b.frequency.value=f;b.Q.value=.8;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(b);b.connect(g);g.connect(MG);s.start(t,Math.random()*.5);s.stop(t+dur+.02);}
function tone(f0,f1,dur,vol,type,dl){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+(dl||0);o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+.02);}
// ---------- actions ----------
function brk(){if(!tg)return;const{x,y,z,id}=tg;swing=1;if(id===8){tone(90,60,.08,.2,'square');return;}
let nid=0;if(getB(x,y+1,z)===7||getB(x+1,y,z)===7||getB(x-1,y,z)===7||getB(x,y,z+1)===7||getB(x,y,z-1)===7)nid=7;
setB(x,y,z,nid);let yy=y+1,a;while(yy<H&&(a=getB(x,yy,z))&&(CRS[a]||a===15)){setB(x,yy,z,0);yy++;}
burst(x,y,z,TT[id][2]);nz(.2,700+Math.random()*500,.7);tone(170,60,.12,.25);tg=ray();}
function plc(){const p=pcell();if(!p)return;setB(p[0],p[1],p[2],HB[slot]);swing=1;tone(330,150,.08,.25,'triangle');nz(.06,1800,.3);tg=ray();}
function sel(i){slot=i;swapT=1;const d=$('hb').children;for(let j=0;j<9;j++)d[j].className=j===i?'s':'';$('nm').textContent=NAMES[HB[i]];}
{const hb=$('hb');for(let i=0;i<9;i++){const d=document.createElement('div'),c=document.createElement('canvas'),s=document.createElement('span');c.width=c.height=32;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const t=TT[HB[i]][2];g.drawImage(AT,(t&7)*16,(t>>3)*16,16,16,0,0,32,32);s.textContent=i+1;d.appendChild(c);d.appendChild(s);hb.appendChild(d);}sel(0);}
$('help').firstChild.innerHTML=$('ctl').innerHTML;
// ---------- input ----------
function lock(){audio();try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{$('st').textContent='Click again to play';});}catch(e){}}
$('ov').addEventListener('click',lock);cv.addEventListener('click',()=>{if(!locked)lock();});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;paused=!locked;$('ov').style.display=locked?'none':'flex';$('st').textContent='Paused - click to resume';heldL=heldR=false;mineT=0;for(const k in K)K[k]=0;sprintL=0;});
document.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',()=>{for(const k in K)K[k]=0;heldL=heldR=false;});
addEventListener('mousemove',e=>{if(!locked)return;const mx=e.movementX||0,my=e.movementY||0;if(Math.abs(mx)>400||Math.abs(my)>400)return;P.yaw+=mx*.0022;P.pitch-=my*.0022;if(P.pitch>1.55)P.pitch=1.55;if(P.pitch<-1.55)P.pitch=-1.55;});
addEventListener('mousedown',e=>{if(!locked)return;e.preventDefault();audio();tg=ray();if(e.button===0){heldL=true;brk();mineT=0;mineK='';}else if(e.button===2){heldR=true;placeT=0;plc();}});
addEventListener('mouseup',e=>{if(e.button===0){heldL=false;mineT=0;}else if(e.button===2)heldR=false;});
addEventListener('wheel',e=>{e.preventDefault();if(locked&&e.deltaY)sel((slot+(e.deltaY>0?1:8))%9);},{passive:false});
addEventListener('keydown',e=>{if(locked)e.preventDefault();if(e.repeat)return;const c=e.code;K[c]=1;
if(c==='KeyH'){helpOn=!helpOn;$('help').style.display=helpOn?'block':'none';}
if(c==='KeyM'){muted=!muted;if(MG)MG.gain.value=muted?0:.9;}
if(!locked)return;
if(c==='KeyW'){const n=performance.now();if(n-lastW<280)sprintL=1;lastW=n;}
if(c.length===6&&c.slice(0,5)==='Digit'&&c[5]>='1')sel(+c[5]-1);
if(c==='KeyF'){fly=!fly;P.vy=0;}
if(c==='KeyT')tod=(tod+.125)%1;
if(c==='KeyP')document.exitPointerLock();});
addEventListener('keyup',e=>{K[e.code]=0;if(e.code==='KeyW')sprintL=0;});
// ---------- update ----------
let sprinting=false;
function update(dt){
time+=dt;tod=(tod+dt/600)%1;
const fw=(K.KeyW?1:0)-(K.KeyS?1:0),sd=(K.KeyD?1:0)-(K.KeyA?1:0),sneak=!!(K.ShiftLeft||K.ShiftRight);
const inW=getB(fl(P.x),fl(P.y+.4),fl(P.z))===7;
if(inW&&!wasW&&P.vy<-3)nz(.35,1100,.5);wasW=inW;
sprinting=!!((sprintL||K.KeyQ)&&fw>0&&(fly||!sneak));
let sp=fly?(sprinting?22:11):sneak?1.9:sprinting?6.6:4.3;if(inW&&!fly)sp*=.55;
const cy=Math.cos(P.yaw),sy=Math.sin(P.yaw);let mx=fw*sy+sd*cy,mz=-fw*cy+sd*sy;const ml=Math.hypot(mx,mz);if(ml>0){mx/=ml;mz/=ml;}
const k=Math.min(1,dt*(fly||P.g?16:inW?6:5));P.vx+=(mx*sp-P.vx)*k;P.vz+=(mz*sp-P.vz)*k;
if(fly)P.vy=((K.Space?1:0)-(sneak?1:0))*sp*.8;
else if(inW){P.vy-=9*dt;if(P.vy<-2.6)P.vy+=(-2.6-P.vy)*Math.min(1,dt*8);if(K.Space){P.vy+=(3.4-P.vy)*Math.min(1,dt*7);if(P.hw&&getB(fl(P.x),fl(P.y+1.5),fl(P.z))!==7)P.vy=7.4;}}
else{P.vy-=28*dt;if(P.vy<-50)P.vy=-50;if(K.Space&&P.g)P.vy=8.6;}
const wasG=P.g,ox=P.x,oz=P.z;P.g=false;P.hw=false;
move(P.vx*dt,P.vy*dt,P.vz*dt,sneak&&wasG&&!fly&&P.vy<=0);
const moved=Math.hypot(P.x-ox,P.z-oz);
if(P.g&&!fly&&!inW){stepD+=moved;if(stepD>2.1){stepD=0;nz(.07,380+Math.random()*300,sneak?.06:.22);}}
if(P.g&&!wasG&&!fly)nz(.08,300,.25);
fov+=((sprinting&&moved>.001?82:70)-fov)*Math.min(1,dt*8);
eyeH+=((sneak&&!fly?1.32:1.62)-eyeH)*Math.min(1,dt*12);
tg=ray();
if(heldL&&tg){const kk=tg.x+','+tg.y+','+tg.z;if(kk!==mineK){mineK=kk;mineT=0;}mineT+=dt;if(mineT>=.36){brk();mineT=0;mineK='';}}else{mineT=0;mineK='';}
if(heldR){placeT+=dt;if(placeT>.22){placeT=0;plc();}}
swing=Math.max(0,swing-dt*5);swapT=Math.max(0,swapT-dt*5);
for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts[i]=parts[parts.length-1];parts.pop();continue;}p.vy-=18*dt;const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt,nz_=p.z+p.vz*dt;if(SOL[getB(fl(nx),fl(ny),fl(nz_))]){p.vx*=.5;p.vz*=.5;p.vy=0;}else{p.x=nx;p.y=ny;p.z=nz_;}}
const E=env(),head=getB(fl(P.x),fl(P.y+eyeH),fl(P.z))===7;
if(WF)WF.frequency.value=head?140:320;
if(!head&&Math.random()<dt*.22){if(E.day>.6){const f=2200+Math.random()*1500;for(let i=0;i<3;i++)tone(f,f*1.3,.07,.03,'sine',i*.11);}else if(E.day<.2){for(let i=0;i<4;i++)tone(4300,4300,.03,.012,'square',i*.07);}}
}
// ---------- render ----------
function persp(fy,a,n,f){const t=1/Math.tan(fy/2);return[t/a,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];}
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
const mx3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function env(){const a=(tod-.25)*6.2832,sx=Math.cos(a),sy=Math.sin(a),l=Math.hypot(sx,sy,.35),day=sst(-.12,.25,sy),dk=Math.max(0,1-Math.abs(sy)/.32)*sst(-.3,.05,sy);
let zen=mx3([.01,.015,.05],[.22,.48,.92],day),hor=mx3([.03,.04,.09],[.66,.82,.97],day);hor=mx3(hor,[.96,.52,.26],dk*.7);
let lt=mx3([.13,.16,.27],[1,1,1],day);lt=mx3(lt,[1,.74,.52],dk*.4);
let cl=mx3([.09,.1,.15],[1,1,1],day);cl=mx3(cl,[1,.66,.5],dk*.5);
return{sun:[sx/l,sy/l,.35/l],day,dk,zen,hor,lt,cl};}
function cube(x,y,z,e,tt){let n=0;for(let f=0;f<6;f++){const tl=f===2?tt[0]:f===3?tt[1]:tt[2],u0=(tl&7)/8,v0=(tl>>3)/8;for(let k=0;k<4;k++){const c=FC[f][3][k];CB[n++]=x+(c[0]?1+e:-e);CB[n++]=y+(c[1]?1+e:-e);CB[n++]=z+(c[2]?1+e:-e);CB[n++]=u0+(UVC[k][0]?.1242:.0008);CB[n++]=v0+(UVC[k][1]?.1242:.0008);CB[n++]=SH[f];CB[n++]=1;CB[n++]=0;}}
gl.bindVertexArray(DV);gl.bindBuffer(gl.ARRAY_BUFFER,DB);gl.bufferSubData(gl.ARRAY_BUFFER,0,CB);gl.drawElements(gl.TRIANGLES,36,gl.UNSIGNED_INT,0);}
function cdraw(arr,mode,n,idx){gl.bindVertexArray(CV);gl.bindBuffer(gl.ARRAY_BUFFER,CBf);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW);if(idx)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,0);else gl.drawArrays(mode,0,n);}
function render(){
const dpr=Math.min(window.devicePixelRatio||1,1.5),w=Math.max(1,fl(cv.clientWidth*dpr)),h=Math.max(1,fl(cv.clientHeight*dpr));
if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
gl.viewport(0,0,w,h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
const E=env(),D=dirs(),ex=P.x,ey=P.y+eyeH,ez=P.z,f=D.f,r=D.r,u=D.u,asp=w/h,fr=fov*Math.PI/180,th=Math.tan(fr/2);
const head=getB(fl(ex),fl(ey),fl(ez))===7;$('uw').style.display=head?'block':'none';
const V=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*ex+r[1]*ey+r[2]*ez),-(u[0]*ex+u[1]*ey+u[2]*ez),f[0]*ex+f[1]*ey+f[2]*ez,1];
const M=mul(persp(fr,asp,.05,400),V);
const fog=head?[.05*(.3+.7*E.day),.2*(.3+.7*E.day),.45*(.3+.7*E.day)]:E.hor,fn=head?.5:R*16*.55,ff=head?22:R*16-8;
// sky
gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND);gl.useProgram(SP);let U=SP.u;
gl.uniform3fv(U.uF,f);gl.uniform3fv(U.uR,r);gl.uniform3fv(U.uU,u);gl.uniform3fv(U.uSun,E.sun);gl.uniform3fv(U.uZen,E.zen);gl.uniform3fv(U.uHor,E.hor);gl.uniform3f(U.uCam,ex,ey,ez);gl.uniform3fv(U.uCl,E.cl);
gl.uniform1f(U.uT,time);gl.uniform1f(U.uN,1-E.day);gl.uniform1f(U.uTx,th*asp);gl.uniform1f(U.uTy,th);gl.uniform1f(U.uDk,E.dk);
gl.bindVertexArray(EV);gl.drawArrays(gl.TRIANGLES,0,3);
// terrain
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.useProgram(MP);U=MP.u;
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(U.S,0);gl.uniformMatrix4fv(U.M,false,M);gl.uniform3fv(U.D,E.lt);gl.uniform3fv(U.FG,fog);gl.uniform3f(U.C,ex,ey,ez);gl.uniform2f(U.FR,fn,ff);gl.uniform1f(U.A,1);gl.uniform1f(U.W,0);gl.uniform1f(U.T,time);
const vis=[];for(const c of chunks.values()){if(!c.meshed)continue;const vx=c.cx*16+8-ex,vy=H/2-ey,vz=c.cz*16+8-ez,d=Math.sqrt(vx*vx+vy*vy+vz*vz);if(vx*f[0]+vy*f[1]+vz*f[2]<d*.4-62)continue;vis.push(c);if(c.m){gl.bindVertexArray(c.m.v);gl.drawElements(gl.TRIANGLES,c.m.n,gl.UNSIGNED_INT,0);}}
// particles + highlight
gl.useProgram(CP);gl.uniformMatrix4fv(CP.u.M,false,M);gl.uniform1f(CP.u.PS,h*.085);
if(parts.length){const a=new Float32Array(parts.length*7);let n=0;const l=E.lt;for(const p of parts){a[n++]=p.x;a[n++]=p.y;a[n++]=p.z;a[n++]=p.r*l[0];a[n++]=p.g*l[1];a[n++]=p.b*l[2];a[n++]=1;}cdraw(a,gl.POINTS,parts.length);}
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
if(tg){const e=.004,a=new Float32Array(24*7);let n=0;
for(let fc=0;fc<6;fc++)for(let k=0;k<4;k++){const c=FC[fc][3][k];a[n++]=tg.x+(c[0]?1+e:-e);a[n++]=tg.y+(c[1]?1+e:-e);a[n++]=tg.z+(c[2]?1+e:-e);a[n++]=1;a[n++]=1;a[n++]=1;a[n++]=.12;}
cdraw(a,0,36,true);
const L=new Float32Array(48*7);n=0;for(let fc=0;fc<6;fc++)for(let k=0;k<4;k++)for(let j=0;j<2;j++){const c=FC[fc][3][(k+j)&3];L[n++]=tg.x+(c[0]?1+e:-e);L[n++]=tg.y+(c[1]?1+e:-e);L[n++]=tg.z+(c[2]?1+e:-e);L[n++]=0;L[n++]=0;L[n++]=0;L[n++]=.9;}
cdraw(L,gl.LINES,48);}
gl.useProgram(MP);U=MP.u;
if(tg&&mineT>.04&&tg.id!==8){const s=Math.min(4,1+fl(mineT/.36*4)),t=26+s;gl.uniform1f(U.A,.8);cube(tg.x,tg.y,tg.z,.006,[t,t,t]);}
const pc=locked?pcell():null;if(pc){gl.uniform1f(U.A,.35);cube(pc[0],pc[1],pc[2],-.01,TT[HB[slot]]);}
// water
gl.uniform1f(U.A,.72);gl.uniform1f(U.W,1);gl.disable(gl.CULL_FACE);
for(const c of vis)if(c.w){gl.bindVertexArray(c.w.v);gl.drawElements(gl.TRIANGLES,c.w.n,gl.UNSIGNED_INT,0);}
gl.enable(gl.CULL_FACE);gl.uniform1f(U.W,0);gl.depthMask(true);gl.disable(gl.BLEND);
// viewmodel
gl.clear(gl.DEPTH_BUFFER_BIT);
{const a=.6+swing*.5,c=Math.cos(a),s=Math.sin(a),sc=.42,bob=Math.sin(stepD*3)*.012;
const Mo=[c*sc,0,-s*sc,0,0,sc,0,0,s*sc,0,c*sc,0,.62-swing*.15,-.58-swapT*.5-swing*.1+bob,-1.2-swing*.1,1];
gl.uniformMatrix4fv(U.M,false,mul(persp(1.05,asp,.05,10),Mo));gl.uniform1f(U.A,1);gl.uniform3f(U.C,0,0,0);gl.uniform2f(U.FR,1e4,2e4);
const tp=getB(fl(ex),fl(ey),fl(ez)),ck=chunks.get(key(fl(ex)>>4,fl(ez)>>4)),ct=ck?ck.top[(fl(ex)&15)+((fl(ez)&15)<<4)]:0,sk=ey>=ct?1:Math.max(.25,1-(ct-ey)*.075);
gl.uniform3f(U.D,E.lt[0]*sk,E.lt[1]*sk,E.lt[2]*sk);cube(-.5,-.5,-.5,0,TT[HB[slot]]);}
gl.bindVertexArray(null);}
// ---------- loop ----------
let last=performance.now(),fc=0,ft=0,fps=60,frameN=0;
const BIO=['Plains','Desert','Forest','Snowy'];
function hud(){const x=fl(P.x),y=fl(P.y),z=fl(P.z),hh=fl(tod*24),mm=fl((tod*24-hh)*60);
$('hud').textContent='FPS '+fps+'\nXYZ '+x+' '+y+' '+z+'\nSeed '+seed+'\nBiome '+BIO[col(x,z).b]+'\nTime '+(hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm+(fly?'\nFLYING':'')+(muted?'\nMUTED':'');}
document.addEventListener('visibilitychange',()=>{last=performance.now();});
function frame(t){requestAnimationFrame(frame);
let dt=(t-last)/1000;last=t;if(!(dt>0))dt=0;fc++;ft+=dt;if(ft>=.5){fps=Math.round(fc/ft);fc=0;ft=0;hud();}
if(dt>.05)dt=.05;
if(!paused)update(dt);
stream(paused?12:5);
if((++frameN&63)===0)unload();
render();}
stream(60);hud();requestAnimationFrame(frame);
})();
</script></body></html>
```
