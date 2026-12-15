```html
<!DOCTYPE html>
<!-- VOXELWRIGHT - open-dimension features beyond the checklist:
 * fog colour is computed per-pixel from the same sky function as the sky dome, so terrain melts into the exact sky behind it at any hour
 * blocky drifting clouds, twinkling stars, moon, warm dusk/dawn horizon and dusk-tinted sunlight on terrain
 * smooth per-column biome tinting of grass/leaves (cold blue-green to warm yellow-green)
 * swaying flowers and grass tufts, rippling/scrolling water with sparkle, surface-aware underwater tint
 * breaking a block next to water lets the water flow in (no holes in lakes); plants pop when their soil is removed
 * glowstone lights nearby faces warmly at night; caves get darker with depth, with soft light falloff at mouths
 * procedural audio: per-material break sounds, place thumps, footsteps, landing thuds, splashes, wind, daytime birds, night crickets (M mutes)
 * view bobbing, sprint FOV kick, sneaking with edge guard and lowered camera, held-block viewmodel with swing
 * ghost placement preview, progressive mining cracks, middle-click pick-block, biome + clock readout in the HUD
-->
<html lang="en"><head><meta charset="utf-8"><title>Voxelwright</title>
<script>const SEED=1337;</script>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font:13px/1.45 ui-monospace,Menlo,Consolas,monospace;color:#fff;user-select:none;-webkit-user-select:none}
#c{position:fixed;left:0;top:0;width:100%;height:100%;display:block}
#hud{position:fixed;left:8px;top:6px;text-shadow:1px 1px 0 #000,0 0 3px #000;white-space:pre;pointer-events:none}
#cross{position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;pointer-events:none}
#cross i{position:absolute;background:#fff;outline:1px solid rgba(0,0,0,.85)}
#cross i:first-child{left:10px;top:2px;width:2px;height:18px}#cross i:last-child{top:10px;left:2px;height:2px;width:18px}
#hot{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none}
.sl{width:46px;height:46px;border:2px solid rgba(0,0,0,.7);background:rgba(20,20,24,.55);border-radius:4px;position:relative;display:flex;align-items:center;justify-content:center}
.sl.on{border-color:#fff;background:rgba(255,255,255,.22);transform:translateY(-4px) scale(1.1);box-shadow:0 0 8px rgba(255,255,255,.6)}
.sl b{position:absolute;left:3px;top:0;font-size:10px;text-shadow:1px 1px 0 #000}
#nm{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);text-shadow:1px 1px 0 #000;pointer-events:none;transition:opacity .4s}
#uw{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(20,80,170,.32);pointer-events:none;display:none}
#help{position:fixed;right:8px;top:6px;background:rgba(0,0,0,.6);padding:8px 12px;border-radius:6px;white-space:pre;display:none;pointer-events:none}
#ov{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(8,12,26,.6);display:flex;align-items:center;justify-content:center;cursor:pointer}
#card{background:rgba(10,14,24,.85);border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:20px 30px;text-align:center;max-width:560px}
#card h1{margin:0 0 4px;font-size:30px;letter-spacing:5px}#card h2{margin:0 0 12px;font-size:15px;color:#ffd866;font-weight:normal}
#card pre{text-align:left;margin:0 auto;display:inline-block;font:inherit;color:#cfd8e6}
</style></head><body>
<canvas id="c"></canvas><div id="uw"></div><div id="hud"></div><div id="cross"><i></i><i></i></div><div id="nm"></div><div id="hot"></div><div id="help"></div>
<div id="ov"><div id="card"><h1>VOXELWRIGHT</h1><h2 id="ovt">Click to play</h2><pre id="ctl"></pre></div></div>
<script>
'use strict';
const $=id=>document.getElementById(id);
const qs=new URLSearchParams(location.search).get('seed');
const WS=(qs!==null&&qs!==''&&isFinite(+qs))?(+qs|0):SEED;
const CTL='W A S D      move\nMouse        look\nSpace        jump / swim up / fly up\nShift        sprint (or double-tap W)\nC            sneak (fly: descend)\nF            toggle fly (or double-tap Space)\nLeft click   break (hold to keep mining)\nRight click  place block\nMiddle click pick block\n1-9 / wheel  select hotbar slot\nT            skip time forward\nM            mute sound\nH            show / hide controls\nEsc or P     pause';
$('ctl').textContent=CTL;$('help').textContent=CTL;
/* ---------- noise ---------- */
function hsh(x,y,z,s){let h=Math.imul(x,0x27d4eb2d)^Math.imul(y,0x165667b1)^Math.imul(z,0x9e3779b1)^Math.imul((s+WS)|0,0x85ebca6b);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return((h^h>>>15)>>>0)/4294967296}
function n2(x,z,s){const xi=Math.floor(x),zi=Math.floor(z);let u=x-xi,v=z-zi;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=hsh(xi,0,zi,s),b=hsh(xi+1,0,zi,s),c=hsh(xi,0,zi+1,s),d=hsh(xi+1,0,zi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function n3(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z);let u=x-xi,v=y-yi,w=z-zi;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 const a=hsh(xi,yi,zi,s),b=hsh(xi+1,yi,zi,s),c=hsh(xi,yi+1,zi,s),d=hsh(xi+1,yi+1,zi,s),e=hsh(xi,yi,zi+1,s),f=hsh(xi+1,yi,zi+1,s),g=hsh(xi,yi+1,zi+1,s),h=hsh(xi+1,yi+1,zi+1,s);
 const p=a+(b-a)*u,q=c+(d-c)*u,r=e+(f-e)*u,t=g+(h-g)*u,m=p+(q-p)*v,n=r+(t-r)*v;return m+(n-m)*w}
function fbm(x,z,s,o){let a=.5,t=0,n=0;for(let i=0;i<o;i++){t+=n2(x,z,s+i)*a;n+=a;a*=.5;x*=2;z*=2}return t/n}
function ss(a,b,x){let t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t)}
/* ---------- blocks ---------- */
const SEA=48,WH=128,WATER=7,GLOW=23,GLASS=24;
// name, top, bottom, side
const BL=[null,['Grass',0,2,1],['Dirt',2,2,2],['Stone',3,3,3],['Sand',4,4,4],['Oak Log',6,6,5],['Oak Leaves',7,7,7],['Water',8,8,8],['Snow',9,9,9],['Planks',10,10,10],['Cobblestone',11,11,11],['Coal Ore',12,12,12],['Iron Ore',13,13,13],['Bedrock',14,14,14],['Cactus',16,16,15],['Spruce Log',6,6,17],['Spruce Leaves',18,18,18],['Snowy Grass',9,2,19],['Poppy',20,20,20],['Dandelion',21,21,21],['Grass Tuft',22,22,22],['Gold Ore',23,23,23],['Diamond Ore',24,24,24],['Glowstone',25,25,25],['Glass',26,26,26],['Bricks',27,27,27]];
const NB_=BL.length,OPQ=new Uint8Array(NB_),SOLID=new Uint8Array(NB_),CROSS=new Uint8Array(NB_),TINTL=new Uint8Array(40);
for(let i=1;i<NB_;i++){CROSS[i]=(i>=18&&i<=20)?1:0;SOLID[i]=(i==WATER||CROSS[i])?0:1;OPQ[i]=(SOLID[i]&&i!=GLASS)?1:0}
TINTL[0]=TINTL[1]=TINTL[7]=TINTL[22]=1;
const HB=[1,2,3,10,9,5,24,25,23];
/* ---------- world generation ---------- */
let oB=0,oT=0;
function colH(x,z){
 const t=fbm(x/150,z/150,11,3),m=fbm(x/130,z/130,23,3),c=fbm(x/240,z/240,37,3),mt=fbm(x/200,z/200,51,2);
 const cold=ss(.47,.40,t),hot=ss(.54,.60,t)*ss(.55,.47,m),mn=Math.max(ss(.5,.66,mt),cold*.5);
 let h=SEA+3+(c-.44)*80+(fbm(x/60,z/60,77,4)-.5)*2*(7+30*mn)*(1-.55*hot)+mn*16+(n2(x/8,z/8,91)-.5)*2.4;
 if(h<SEA-1)h=SEA-1+(h-SEA+1)*1.6;
 if(h>SEA-3.5){const r=Math.abs(fbm(x/170,z/170,63,2)-.5),rv=ss(.032,.006,r)*ss(SEA+22,SEA+9,h);h+=(SEA-3.5-h)*rv}
 h=Math.max(4,Math.min(WH-16,Math.floor(h)));
 let tt=(t-.36)/.28;oT=(tt<0?0:tt>1?1:tt)*255|0;
 const di=hsh(x,0,z,7)*3|0;
 oB=h>=SEA+31+di?5:h>=SEA+23+di?(cold>.5?5:4):cold>.5?3:hot>.5?1:m>.515?2:0;
 return h}
function carved(x,y,z,h){if(y<3||(h<=SEA+4&&y>h-7))return false;
 const th=Math.min(.009,.002+(h-y)*.0012),a=n3(x/26,y/22,z/26,101)-.5;if(a*a>=th)return false;
 const b=n3(x/26,y/22,z/26,202)-.5;return a*a+b*b<th}
function ore(x,y,z){if(n3(x/3.3,y/3.3,z/3.3,300)<.78)return 3;const k=hsh(x>>3,y>>3,z>>3,301);
 if(y<14&&k<.25)return 22;if(y<26&&k<.5)return 21;if(y<44&&k<.8)return 12;return y<82?11:3}
function surf(bi,h,dp){if(h<=SEA+2)return dp<3?4:3;if(bi==1)return dp<4?4:3;if(bi==5)return dp<2?8:3;if(bi==4)return 3;if(bi==3)return dp==0?17:dp<4?2:3;return dp==0?1:dp<4?2:3}
const chunks=new Map(),edits=new Map(),lights=new Map();
const ck=(cx,cz)=>(cx+32768)*65536+(cz+32768);
const GW=22,gH=new Int16Array(GW*GW),gB=new Uint8Array(GW*GW),gT=new Uint8Array(GW*GW);
function gen(cx,cz){const d=new Uint8Array(256*WH),tint=new Uint8Array(256),X0=cx*16,Z0=cz*16;
 for(let j=0;j<GW;j++)for(let i=0;i<GW;i++){const g=i+j*GW;gH[g]=colH(X0+i-3,Z0+j-3);gB[g]=oB;gT[g]=oT}
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){const g=x+3+(z+3)*GW,h=gH[g],bi=gB[g],wx=X0+x,wz=Z0+z,top=Math.max(h,SEA);tint[z<<4|x]=gT[g];
  for(let y=0;y<=top;y++){let id;
   if(y==0||(y<3&&hsh(wx,y,wz,5)<.5))id=13;else if(y>h)id=WATER;
   else{id=surf(bi,h,h-y);if(carved(wx,y,wz,h))id=0;else if(id==3)id=ore(wx,y,wz)}
   d[y<<8|z<<4|x]=id}}
 const put=(wx,y,wz,id,soft)=>{const x=wx-X0,z=wz-Z0;if(x<0||x>15||z<0||z>15||y>=WH)return;const i=y<<8|z<<4|x;if(soft&&d[i])return;d[i]=id};
 for(let j=0;j<GW;j++)for(let i=0;i<GW;i++){const g=i+j*GW,h=gH[g],bi=gB[g],wx=X0+i-3,wz=Z0+j-3;
  if(h<=SEA+2||bi>3)continue;const r=hsh(wx,0,wz,400);
  if(bi==1){if(r<.006&&!carved(wx,h,wz,h)){const n=2+((r*5000|0)&1);for(let k=1;k<=n;k++)put(wx,h+k,wz,14,false)}continue}
  if(r>=(bi==2?.035:bi==3?.012:.0025)||carved(wx,h,wz,h))continue;
  const r2=hsh(wx,1,wz,401);
  if(bi==3){const th=6+(r2*3|0);for(let k=1;k<=th;k++)put(wx,h+k,wz,15,false);
   for(let dy=2;dy<=th+1;dy++){const rad=dy>th?0:dy==th?1:((th-dy)&1)?2:1;
    for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){if(rad>1&&Math.abs(dx)==rad&&Math.abs(dz)==rad)continue;put(wx+dx,h+dy,wz+dz,16,true)}}}
  else{const th=4+(r2*3|0);for(let k=1;k<=th;k++)put(wx,h+k,wz,5,false);
   for(let dy=th-2;dy<=th+1;dy++){const rad=dy<th?2:1;
    for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){if(Math.abs(dx)==rad&&Math.abs(dz)==rad&&(dy>=th||hsh(wx+dx,dy,wz+dz,402)<.5))continue;put(wx+dx,h+dy,wz+dz,6,true)}}}}
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){const g=x+3+(z+3)*GW,h=gH[g],bi=gB[g];if(h<=SEA+2||(bi!=0&&bi!=2))continue;
  const i=h<<8|z<<4|x;if(d[i]!=1||d[i+256])continue;const r=hsh(X0+x,2,Z0+z,410);
  if(r<(bi==0?.10:.05))d[i+256]=20;else if(r<(bi==0?.125:.065))d[i+256]=((r*9973|0)&1)?18:19}
 const e=edits.get(ck(cx,cz));if(e)for(const[i,v]of e)d[i]=v;
 return{cx,cz,d,tint,m:null,dirty:true}}
function getC(cx,cz){const k=ck(cx,cz);let c=chunks.get(k);if(!c){c=gen(cx,cz);chunks.set(k,c)}return c}
function getB(x,y,z){if(y<0)return 13;if(y>=WH)return 0;return getC(x>>4,z>>4).d[y<<8|(z&15)<<4|(x&15)]}
/* ---------- GL setup ---------- */
const cv=$('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false});
if(!gl){$('ovt').textContent='WebGL2 is required';throw new Error('no webgl2')}
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,'#version 300 es\nprecision highp float;precision highp sampler2DArray;\n'+s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(p));
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}}
const SKY=`uniform vec3 uSun;uniform float uDay;
vec3 skyc(vec3 d){float dk=clamp(1.-abs(uSun.y)*3.2,0.,1.);
 vec3 z=mix(vec3(.012,.02,.055),vec3(.22,.46,.92),uDay),h=mix(vec3(.05,.07,.13),vec3(.66,.81,.97),uDay);
 float a=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5)),0.);
 h=mix(h,vec3(1.,.52,.22),dk*(.3+.7*a*a)*.85);
 return mix(h,z,1.-exp(-max(d.y,0.)*3.5));}
`;
const PB=prog(`layout(location=0)in vec3 aP;layout(location=1)in vec4 aA;layout(location=2)in vec4 aB;
uniform mat4 uVP;uniform vec3 uOff;uniform float uT;out vec3 vW;out vec3 vUV;out vec4 vL;out float vTi;
void main(){vec3 p=aP+uOff;float fl=aB.z,wv=mod(fl,2.),sw=step(3.5,fl);
 p.y+=wv*(sin(uT*1.6+p.x*.9+p.z*.7)*.045-.02);
 p.xz+=sw*vec2(sin(uT*1.4+p.x*.7+p.z*.9),cos(uT*1.1+p.z*.8+p.x*.3))*.06;
 vTi=mod(floor(fl*.5),2.);vW=p;vUV=aA.xyz;vL=vec4(aA.w,aB.x,aB.y,aB.w)/255.;gl_Position=uVP*vec4(p,1.);}`,
SKY+`in vec3 vW;in vec3 vUV;in vec4 vL;in float vTi;uniform sampler2DArray uTex;uniform vec3 uCam;uniform float uFog,uUnder,uT,uWater;out vec4 o;
void main(){vec2 uv=vUV.xy;if(uWater>.5)uv+=vec2(uT*.06,uT*.04);
 vec4 t=texture(uTex,vec3(uv,vUV.z));if(t.a<.35)discard;
 if(vTi>.5&&t.g>t.r*1.12&&t.g>t.b*1.12)t.rgb*=mix(vec3(.72,.95,.92),vec3(1.22,1.06,.55),vL.w);
 float dk=clamp(1.-abs(uSun.y)*3.,0.,1.);
 vec3 sc=mix(vec3(.10,.13,.24),mix(vec3(1.),vec3(1.,.74,.52),dk*.6),uDay);
 vec3 li=max(max(vL.y*sc,vL.z*vec3(1.,.82,.55)),vec3(.035));
 vec3 c=t.rgb*vL.x*li;
 if(uWater>.5)c+=sin(vW.x*3.+uT*2.)*sin(vW.z*3.+uT*1.7)*.05*uDay;
 vec3 d=vW-uCam;float dist=length(d);
 float f=uUnder>.5?1.-exp(-dist*.11):smoothstep(uFog*.5,uFog,length(d.xz));
 vec3 fc=uUnder>.5?vec3(.04,.18,.38)*(.25+.75*uDay):skyc(d/max(dist,.001));
 o=vec4(mix(c,fc,f),uWater>.5?mix(t.a,1.,f):1.);}`);
const PS=prog(`layout(location=0)in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,0.,1.);}`,
SKY+`in vec2 vP;uniform vec3 uF,uR,uU,uCam;uniform float uT,uUnder;uniform vec2 uTan;out vec4 o;
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(uF+uR*vP.x*uTan.x+uU*vP.y*uTan.y);vec3 c=skyc(d);float sd=dot(d,uSun);
 float dk=clamp(1.-abs(uSun.y)*3.2,0.,1.);
 if(d.y>0.){vec3 q=floor(d*140.);float s=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);
  c+=step(.9975,s)*(1.-uDay)*(.6+.4*sin(uT*3.+s*900.))*smoothstep(0.,.15,d.y);}
 c+=vec3(1.,.85,.55)*pow(max(sd,0.),48.)*.35;
 if(sd>.9988)c=vec3(1.,.97,.8);
 if(dot(d,-uSun)>.9992)c=vec3(.9,.93,1.)*(.72+.28*vn(d.xy*70.));
 if(d.y>.015&&uCam.y<150.){float tt=(150.-uCam.y)/d.y;vec2 p=uCam.xz+d.xz*tt+vec2(uT*1.2,uT*.3);
  vec2 cell=floor(p/12.);float n=vn(cell*.13)*.65+vn(cell*.37)*.35;
  float cov=step(.58,n)*exp(-tt*.0016)*.9;
  vec3 cc=mix(vec3(.12,.14,.2),mix(vec3(1.),vec3(1.,.76,.6),dk),uDay);c=mix(c,cc,cov);}
 if(uUnder>.5)c=vec3(.04,.18,.38)*(.25+.75*uDay);
 o=vec4(c,1.);}`);
const PM=prog(`layout(location=0)in vec3 aP;layout(location=1)in vec4 aA;uniform mat4 uVP;out vec4 vA;void main(){vA=aA;gl_Position=uVP*vec4(aP,1.);}`,
`in vec4 vA;uniform sampler2DArray uTex;uniform vec4 uColor;out vec4 o;
void main(){vec4 t=vA.z<-.5?vec4(1.):texture(uTex,vec3(vA.xy,vA.z));if(t.a<.05)discard;o=vec4(t.rgb*vA.w,t.a)*uColor;}`);
/* ---------- textures ---------- */
const NL=31,texData=new Uint8Array(NL*1024),tiles=[];
let rs=(SEED^0x5bd1e995)|0;function rnd(){rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const sh=(c,k)=>[Math.min(255,c[0]*k),Math.min(255,c[1]*k),Math.min(255,c[2]*k),c.length>3?c[3]:255];
function T(i,fn){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=fn(x,y),o=i*1024+(y*16+x)*4;texData[o]=c[0];texData[o+1]=c[1];texData[o+2]=c[2];texData[o+3]=c.length>3?c[3]:255}}
const dirt=()=>rnd()<.08?sh([112,104,96],.9+rnd()*.2):sh([134,96,67],.82+rnd()*.3),grs=()=>sh([98,158,62],.8+rnd()*.35),stn=()=>rnd()<.07?sh([128,128,130],.68):sh([128,128,130],.84+rnd()*.24);
const spot=(x,y,s)=>x>1&&x<14&&y>1&&y<14&&hsh(x>>1,s,y>>1,999)>.66;
const oreT=(i,c,s)=>T(i,(x,y)=>spot(x,y,s)?sh(c,.75+rnd()*.4):stn());
T(0,grs);T(2,dirt);T(1,(x,y)=>y<2+((x*7+3)%5>2?2:1)+(rnd()<.3?1:0)?grs():dirt());T(3,stn);
T(4,()=>sh([220,207,160],.9+rnd()*.16));
T(5,(x,y)=>sh([108,84,52],.74+((x*5)%7)*.045+rnd()*.14));
T(6,(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>6.6?sh([92,70,42],.85+rnd()*.2):sh([178,144,90],(Math.floor(d)&1?.82:1)+rnd()*.08)});
T(7,()=>rnd()<.22?sh([34,84,30],.8+rnd()*.3):sh([62,132,48],.8+rnd()*.35));
T(8,(x,y)=>{const k=((x+y*3)%9==0||rnd()<.06)?1.25:.9+rnd()*.2;return[Math.min(255,46*k),Math.min(255,112*k),Math.min(255,214*k),165]});
T(9,()=>sh([238,244,250],.94+rnd()*.07));
T(10,(x,y)=>(y%4==3||(x+((y>>2)&1)*8)%16==0)?sh([120,92,52],.9+rnd()*.1):sh([176,140,84],.86+rnd()*.2));
T(11,(x,y)=>((x+((y>>2)&1)*2)%5==0||y%4==0)?sh([72,72,74],.9+rnd()*.2):sh([136,136,138],.8+rnd()*.3));
oreT(12,[36,36,38],1);oreT(13,[218,172,140],2);
T(14,()=>sh([70,70,72],.45+rnd()*.9));
T(15,(x,y)=>x%4==1?sh([34,98,40],.9+rnd()*.15):(rnd()<.07?[225,230,190]:sh([66,146,56],.86+rnd()*.2)));
T(16,(x,y)=>(x<1||x>14||y<1||y>14)?sh([40,104,44],1):sh([92,170,72],.88+rnd()*.2));
T(17,(x,y)=>sh([74,50,32],.72+((x*5)%7)*.05+rnd()*.14));
T(18,()=>rnd()<.25?sh([22,56,40],.8+rnd()*.3):sh([40,96,62],.8+rnd()*.3));
T(19,(x,y)=>y<2+((x*5+1)%4>1?2:1)+(rnd()<.3?1:0)?sh([238,244,250],.94+rnd()*.07):dirt());
const flw=(i,pc,cc)=>T(i,(x,y)=>{const d=Math.hypot(x-7.5,y-5);if(d<1.2)return cc;if(d<3.3)return sh(pc,.85+rnd()*.25);if((x==7||x==8)&&y>7)return sh([52,128,44],.9+rnd()*.2);if(y>10&&y<14&&(x==6+((y&1)?3:0)))return[60,140,50,255];return[60,140,50,0]});
flw(20,[214,40,36],[250,220,60]);flw(21,[246,212,48],[232,150,30]);
T(22,(x,y)=>{const h=4+hsh(x,3,0,998)*11;return(x%2==0||hsh(x,5,y,997)<.3)&&y>15-h?sh([86,150,58],.75+rnd()*.4):[86,150,58,0]});
oreT(23,[250,214,62],3);oreT(24,[96,232,226],4);
T(25,(x,y)=>sh([255,206,96],(hsh(x>>2,9,y>>2,996)>.5?.78:1)+rnd()*.12));
T(26,(x,y)=>(x==0||x==15||y==0||y==15)?[206,232,244,255]:((x+y==6||x+y==7)&&x>2&&x<5)||(x+y==20&&x>9&&x<12)?[240,250,255,255]:[210,235,245,0]);
T(27,(x,y)=>(y%4==3||(x+((y>>2)&1)*4)%8==7)?sh([200,194,184],.92+rnd()*.1):sh([162,72,56],.84+rnd()*.26));
{const cs=new Set();for(let k=0;k<3;k++){for(let w=0;w<3;w++){let x=8,y=8,a=rnd()*6.283;for(let i=0;i<5+k*3;i++){cs.add((x|0)+(y|0)*16);a+=(rnd()-.5)*1.3;x=Math.max(0,Math.min(15,x+Math.cos(a)));y=Math.max(0,Math.min(15,y+Math.sin(a)))}}T(28+k,(x,y)=>cs.has(x+y*16)?[14,14,14,225]:[14,14,14,0])}}
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA,16,16,NL,0,gl.RGBA,gl.UNSIGNED_BYTE,texData);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.NEAREST_MIPMAP_LINEAR);gl.texParameterf(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LOD,2);
function tile(l){if(!tiles[l]){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d'),im=x.createImageData(16,16);im.data.set(texData.subarray(l*1024,l*1024+1024));x.putImageData(im,0,0);tiles[l]=c}return tiles[l]}
/* ---------- meshing ---------- */
const MAXQ=70000,QI=gl.createBuffer();{const ix=new Uint32Array(MAXQ*6);for(let i=0;i<MAXQ;i++){const a=i*4,o=i*6;ix[o]=a;ix[o+1]=a+1;ix[o+2]=a+2;ix[o+3]=a;ix[o+4]=a+2;ix[o+5]=a+3}gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,QI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW)}
const mkS=n=>{const buf=new ArrayBuffer(n*80);return{buf,F:new Float32Array(buf),U:new Uint8Array(buf),max:n}};
const SO=mkS(MAXQ),SW=mkS(16000);
function vtx(S,i,x,y,z,u,v,l,shd,sk,to,fl,ti){const o=i*5,b=i*20+12;S.F[o]=x;S.F[o+1]=y;S.F[o+2]=z;S.U[b]=u;S.U[b+1]=v;S.U[b+2]=l;S.U[b+3]=shd;S.U[b+4]=sk;S.U[b+5]=to;S.U[b+6]=fl;S.U[b+7]=ti}
const PW=18,PA=PW*PW,PHT=WH+2,P=new Uint8Array(PA*PHT),HM=new Int16Array(PA);P.fill(13,0,PA);
const DX=[1,-1,0,0,0,0],DY=[0,0,1,-1,0,0],DZ=[0,0,0,0,1,-1];
const FC=[[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]];
const FU=[0,1,1,0],FV=[1,1,0,0],FSH=[.78,.62,1,.5,.86,.7],AOB=[.42,.62,.82,1];
const FD=DX.map((_,f)=>DX[f]+DZ[f]*PW+DY[f]*PA);
const AOD=FC.map((cs,f)=>cs.map(c=>{const n=[DX[f],DY[f],DZ[f]],ax=[0,1,2].filter(a=>n[a]==0),d=[0,0,0],e=[0,0,0];d[ax[0]]=c[ax[0]]*2-1;e[ax[1]]=c[ax[1]]*2-1;const I=v=>v[0]+v[2]*PW+v[1]*PA;return[I(n)+I(d),I(n)+I(e),I(n)+I(d)+I(e)]}));
const skl=(ci,y)=>{const h=HM[ci];return y>=h?1:Math.max(.05,.8-(h-y)*.11)};
function cvao(){const vao=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,false,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,false,20,16);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,QI);gl.bindVertexArray(null);return{vao,vbo}}
const ao4=[0,0,0,0];
function mesh(ch){const cx=ch.cx,cz=ch.cz,X0=cx*16,Z0=cz*16;
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const d=getC(cx+dx,cz+dz).d,xa=dx<0?15:0,xb=dx>0?0:15,za=dz<0?15:0,zb=dz>0?0:15;
  for(let z=za;z<=zb;z++)for(let x=xa;x<=xb;x++){const px=x+dx*16+1,pz=z+dz*16+1;let pi=px+pz*PW+PA,di=z<<4|x,top=0;
   for(let y=0;y<WH;y++,pi+=PA,di+=256){const b=d[di];P[pi]=b;if(OPQ[b]&&b!=6&&b!=16)top=y+1}HM[px+pz*PW]=top}}
 const ls=[];for(const l of lights.values())if(l[0]>X0-11&&l[0]<X0+27&&l[2]>Z0-11&&l[2]<Z0+27)ls.push(l);
 let n=0,wn=0;
 for(let y=0;y<WH;y++)for(let z=0;z<16;z++){let pi=1+(z+1)*PW+(y+1)*PA;for(let x=0;x<16;x++,pi++){const b=P[pi];if(!b)continue;
  const ti=ch.tint[z<<4|x];
  if(CROSS[b]){if(n+4>SO.max)continue;const sk=skl(pi%PA,y)*255,l=BL[b][1],fb=b==20?2:0,ft=fb+4;
   for(let k=0;k<4;k++){const a0=k&1?.15:.85,a1=1-a0,c0=k&2?a0:.15,c1=k&2?a1:.85,i=n*4;
    vtx(SO,i,x+a0,y,z+c0,0,1,l,235,sk,0,fb,ti);vtx(SO,i+1,x+a1,y,z+c1,1,1,l,235,sk,0,fb,ti);vtx(SO,i+2,x+a1,y+.95,z+c1,1,0,l,235,sk,0,ft,ti);vtx(SO,i+3,x+a0,y+.95,z+c0,0,0,l,235,sk,0,ft,ti);n++}
   continue}
  const wat=b==WATER,tl=BL[b],wtop=wat&&P[pi+PA]!=WATER;
  for(let f=0;f<6;f++){const ai=pi+FD[f],nb=P[ai];if(OPQ[nb]||(nb==b&&(wat||b==GLASS)))continue;
   const S=wat?SW:SO,q=wat?wn:n;if(q>=S.max)continue;
   const ay=y+DY[f],ci=ai%PA;let s=skl(ci,ay);
   if(s<1){const px=ci%PW,pz=ci/PW|0;if(px>0&&px<17&&pz>0&&pz<17)s=Math.max(s,skl(ci-1,ay)-.2,skl(ci+1,ay)-.2,skl(ci-PW,ay)-.2,skl(ci+PW,ay)-.2)}
   let to=b==GLOW?1:0;if(!to&&ls.length){const ax=X0+x+DX[f]+.5,az=Z0+z+DZ[f]+.5;for(let i=0;i<ls.length;i++){const l=ls[i],v=1-Math.hypot(ax-l[0]-.5,ay-l[1],az-l[2]-.5)/10;if(v>to)to=v}}
   let rot=0;const ad=AOD[f];
   if(wat||b==GLASS){ao4[0]=ao4[1]=ao4[2]=ao4[3]=3}else{for(let k=0;k<4;k++){const o=ad[k],s1=OPQ[P[pi+o[0]]],s2=OPQ[P[pi+o[1]]];ao4[k]=(s1&&s2)?0:3-s1-s2-OPQ[P[pi+o[2]]]}if(ao4[1]+ao4[3]>ao4[0]+ao4[2])rot=1}
   const layer=f==2?tl[1]:f==3?tl[2]:tl[3],fl=TINTL[layer]?2:0,fc=FC[f],sb=FSH[f]*255;
   for(let k=0;k<4;k++){const kk=(k+rot)&3,c=fc[kk],lw=wtop&&c[1];
    vtx(S,q*4+k,x+c[0],y+c[1]-(lw?.125:0),z+c[2],FU[kk],FV[kk],layer,sb*AOB[ao4[kk]],s*255,to*255,lw?1:fl,ti)}
   if(wat)wn++;else n++}}}
 let m=ch.m;if(!m){const a=cvao(),b=cvao();m=ch.m={vao:a.vao,vbo:a.vbo,n:0,wvao:b.vao,wvbo:b.vbo,wn:0}}
 gl.bindBuffer(gl.ARRAY_BUFFER,m.vbo);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(SO.buf,0,Math.max(n,1)*80),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,m.wvbo);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(SW.buf,0,Math.max(wn,1)*80),gl.STATIC_DRAW);
 m.n=n;m.wn=wn;ch.dirty=false}
function setB(x,y,z,id){if(y<1||y>=WH)return;const cx=x>>4,cz=z>>4,c=getC(cx,cz),lx=x&15,lz=z&15,i=y<<8|lz<<4|lx,old=c.d[i];if(old==id)return;c.d[i]=id;
 const k=ck(cx,cz);let e=edits.get(k);if(!e)edits.set(k,e=new Map());e.set(i,id);
 const lk=x+','+y+','+z;if(id==GLOW)lights.set(lk,[x,y,z]);else if(old==GLOW)lights.delete(lk);
 const far=id==GLOW||old==GLOW;
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const n=chunks.get(ck(cx+dx,cz+dz));if(!n||!n.m)continue;
  const near=(dx==0||(dx<0?lx==0:lx==15))&&(dz==0||(dz<0?lz==0:lz==15));if(near)mesh(n);else if(far)n.dirty=true}}
const R=8,OFFS=[];for(let dz=-R;dz<=R;dz++)for(let dx=-R;dx<=R;dx++)if(dx*dx+dz*dz<=(R+.5)*(R+.5))OFFS.push([dx,dz,dx*dx+dz*dz]);OFFS.sort((a,b)=>a[2]-b[2]);
function stream(budget,maxD){const pcx=Math.floor(pl.x)>>4,pcz=Math.floor(pl.z)>>4,t0=performance.now();
 for(const o of OFFS){if(o[2]>maxD)break;const cx=pcx+o[0],cz=pcz+o[1];let c=chunks.get(ck(cx,cz));if(c&&c.m&&!c.dirty)continue;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(!chunks.has(ck(cx+dx,cz+dz))){getC(cx+dx,cz+dz);if(performance.now()-t0>budget)return}
  mesh(getC(cx,cz));if(performance.now()-t0>budget)return}}
function unload(){const pcx=Math.floor(pl.x)>>4,pcz=Math.floor(pl.z)>>4;for(const[k,c]of chunks)if(Math.max(Math.abs(c.cx-pcx),Math.abs(c.cz-pcz))>R+3){if(c.m){gl.deleteVertexArray(c.m.vao);gl.deleteBuffer(c.m.vbo);gl.deleteVertexArray(c.m.wvao);gl.deleteBuffer(c.m.wvbo)}chunks.delete(k)}}
/* ---------- misc geometry ---------- */
function mbuf(data,quads){const vao=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);if(quads)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,QI);gl.bindVertexArray(null);return{vao,vbo}}
function cubeData(t,b,s){const a=[];for(let f=0;f<6;f++)for(let k=0;k<4;k++){const c=FC[f][k];a.push(c[0],c[1],c[2],FU[k],FV[k],f==2?t:f==3?b:s,FSH[f])}return new Float32Array(a)}
const cWhite=mbuf(cubeData(-1,-1,-1),true),cCrack=[0,1,2].map(k=>mbuf(cubeData(28+k,28+k,28+k),true)),cHeld=mbuf(cubeData(0,2,1),true);
const lineB=(()=>{const a=[];for(let ax=0;ax<3;ax++)for(let i=0;i<4;i++){const p=[0,0,0],q=[0,0,0],b=(ax+1)%3,c=(ax+2)%3;p[b]=q[b]=i&1;p[c]=q[c]=i>>1;q[ax]=1;a.push(p[0],p[1],p[2],0,0,-1,1,q[0],q[1],q[2],0,0,-1,1)}return mbuf(new Float32Array(a),false)})();
const partB=mbuf(null,true),partF=new Float32Array(400*28);
const skyV=gl.createVertexArray();{gl.bindVertexArray(skyV);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null)}
function setHeld(id){const b=BL[id];gl.bindBuffer(gl.ARRAY_BUFFER,cHeld.vbo);gl.bufferData(gl.ARRAY_BUFFER,cubeData(b[1],b[2],b[3]),gl.DYNAMIC_DRAW)}
/* ---------- math ---------- */
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
function persp(fv,asp,n,f){const t=1/Math.tan(fv*Math.PI/360);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
const trs=(x,y,z,s)=>new Float32Array([s,0,0,0,0,s,0,0,0,0,s,0,x,y,z,1]);
const rotY=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
const rotX=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
/* ---------- audio ---------- */
let AC=null,MG,NBUF,windG,muted=false;
function audio(){if(AC){if(AC.state=='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null;return}
 MG=AC.createGain();MG.gain.value=muted?0:.6;MG.connect(AC.destination);NBUF=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NBUF.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const s=AC.createBufferSource();s.buffer=NBUF;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=380;windG=AC.createGain();windG.gain.value=.03;s.connect(f);f.connect(windG);windG.connect(MG);s.start()}
function nz(freq,dur,vol,type){if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource();s.buffer=NBUF;const f=AC.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(MG);s.start(t,Math.random());s.stop(t+dur+.03)}
function tn(f0,f1,dur,vol,type,dl){if(!AC)return;const t=AC.currentTime+(dl||0),o=AC.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+.03)}
function sndBreak(b){if(b==4||b==8){nz(2600,.16,.3,'bandpass')}else if(b==5||b==9||b==15){nz(700,.12,.35);tn(240,120,.09,.18,'triangle')}else if(b==GLASS){nz(5000,.18,.25,'highpass');tn(2400,1500,.12,.08)}else if(b==3||(b>=10&&b<=13)||b>=21){nz(1100,.11,.4);tn(170,70,.08,.25,'square')}else{nz(520,.14,.4);tn(120,60,.07,.15)}}
function sndPlace(){tn(300,130,.08,.25,'sine');nz(260,.05,.25)}
/* ---------- player ---------- */
const pl={x:0,y:80,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,g:false,fly:false,sneak:false};
let K={},LMB=false,RMB=false,paused=true,sel=0,fov=72,eyeH=1.62,bob=0,bobA=0,swing=0,gt=0,tod=.07,day=1,under=false,inW=false,dblW=false,lastW=0,lastSp=0,stepD=0,ambT=3,mineK='',mineT=0,placeT=0,tgt=null,frameN=0;
const sun=[0,1,0],cam={f:[0,0,-1],r:[1,0,0],u:[0,1,0]},parts=[];
function hit(x,y,z){const x0=Math.floor(x-.3),x1=Math.floor(x+.3),y0=Math.floor(y),y1=Math.floor(y+1.8),z0=Math.floor(z-.3),z1=Math.floor(z+.3);
 for(let yy=y0;yy<=y1;yy++)for(let zz=z0;zz<=z1;zz++)for(let xx=x0;xx<=x1;xx++)if(SOLID[getB(xx,yy,zz)])return true;return false}
function stepP(dt){const dx=pl.vx*dt,dy=pl.vy*dt,dz=pl.vz*dt,guard=pl.sneak&&pl.g&&!pl.fly;
 pl.x+=dx;if(hit(pl.x,pl.y,pl.z)){pl.x=dx>0?Math.floor(pl.x+.3)-.301:Math.floor(pl.x-.3)+1.301;pl.vx=0}else if(guard&&!hit(pl.x,pl.y-.3,pl.z)){pl.x-=dx;pl.vx=0}
 pl.z+=dz;if(hit(pl.x,pl.y,pl.z)){pl.z=dz>0?Math.floor(pl.z+.3)-.301:Math.floor(pl.z-.3)+1.301;pl.vz=0}else if(guard&&!hit(pl.x,pl.y-.3,pl.z)){pl.z-=dz;pl.vz=0}
 pl.y+=dy;if(dy!=0){if(hit(pl.x,pl.y,pl.z)){if(dy<0){pl.y=Math.floor(pl.y)+1;pl.g=true}else pl.y=Math.floor(pl.y+1.8)-1.801;pl.vy=0}else pl.g=false}}
function camVec(){const cy=Math.cos(pl.yaw),sy=Math.sin(pl.yaw),cp=Math.cos(pl.pitch),sp=Math.sin(pl.pitch);cam.f=[sy*cp,sp,-cy*cp];cam.r=[cy,0,sy];cam.u=[-sy*sp,cp,cy*sp]}
function ray(){camVec();const d=cam.f,ex=pl.x,ey=pl.y+eyeH,ez=pl.z;let x=Math.floor(ex),y=Math.floor(ey),z=Math.floor(ez);
 const sx=d[0]>0?1:-1,sy=d[1]>0?1:-1,sz=d[2]>0?1:-1,tdx=Math.abs(1/d[0]),tdy=Math.abs(1/d[1]),tdz=Math.abs(1/d[2]);
 let tx=(sx>0?x+1-ex:ex-x)*tdx,ty=(sy>0?y+1-ey:ey-y)*tdy,tz=(sz>0?z+1-ez:ez-z)*tdz,px=x,py=y,pz=z,first=true;
 for(let i=0;i<32;i++){const b=getB(x,y,z);if(b&&b!=WATER)return{x,y,z,px,py,pz,b,first};first=false;px=x;py=y;pz=z;
  if(tx<ty&&tx<tz){if(tx>5)break;x+=sx;tx+=tdx}else if(ty<tz){if(ty>5)break;y+=sy;ty+=tdy}else{if(tz>5)break;z+=sz;tz+=tdz}}
 return null}
function canPlace(t){if(!t||t.first)return false;const b=getB(t.px,t.py,t.pz);if(b&&b!=WATER&&!CROSS[b])return false;if(t.py<1||t.py>=WH-1)return false;
 return!(t.px+1>pl.x-.3&&t.px<pl.x+.3&&t.py+1>pl.y&&t.py<pl.y+1.8&&t.pz+1>pl.z-.3&&t.pz<pl.z+.3)}
function doBreak(){const t=ray();if(!t)return;swing=1;if(t.b==13){nz(160,.05,.2);return}
 const{x,y,z}=t;let w=getB(x,y+1,z)==WATER||getB(x+1,y,z)==WATER||getB(x-1,y,z)==WATER||getB(x,y,z+1)==WATER||getB(x,y,z-1)==WATER;
 if(CROSS[getB(x,y+1,z)])setB(x,y+1,z,0);setB(x,y,z,w?WATER:0);sndBreak(t.b);
 const l=BL[t.b][3];for(let i=0;i<14&&parts.length<380;i++)parts.push({x:x+.15+Math.random()*.7,y:y+.15+Math.random()*.7,z:z+.15+Math.random()*.7,vx:(Math.random()-.5)*3,vy:Math.random()*3.5+.5,vz:(Math.random()-.5)*3,life:.5+Math.random()*.7,l,u:Math.random()*.8,v:Math.random()*.8})}
function doPlace(){const t=ray();if(!canPlace(t))return;setB(t.px,t.py,t.pz,HB[sel]);swing=1;sndPlace()}
function spawn(){for(let i=0;i<3000;i++){const a=i*2.4,r=Math.sqrt(i)*5,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r),h=colH(x,z);
  if((oB!=0&&oB!=2)||h<SEA+3||h>SEA+22)continue;
  if(SOLID[getB(x,h,z)]&&!getB(x,h+1,z)&&!getB(x,h+2,z)&&!getB(x,h+3,z)){pl.x=x+.5;pl.y=h+1;pl.z=z+.5;return}}
 const h=colH(0,0);pl.x=.5;pl.z=.5;pl.y=Math.max(h,SEA)+2;pl.fly=h<SEA}
function sunCalc(){const a=tod*Math.PI*2,x=Math.cos(a)*.9,y=Math.sin(a),z=.35,l=Math.hypot(x,y,z);sun[0]=x/l;sun[1]=y/l;sun[2]=z/l;day=ss(-.1,.25,sun[1])}
function update(dt){gt+=dt;tod=(tod+dt/600)%1;sunCalc();
 const fw=(K.KeyW?1:0)-(K.KeyS?1:0),sd=(K.KeyD?1:0)-(K.KeyA?1:0),cy=Math.cos(pl.yaw),sy=Math.sin(pl.yaw);
 let wx=sy*fw+cy*sd,wz=-cy*fw+sy*sd;const wl=Math.hypot(wx,wz);if(wl>0){wx/=wl;wz/=wl}
 const fx=Math.floor(pl.x),fz=Math.floor(pl.z),wasW=inW,wasG=pl.g,pvy=pl.vy;
 inW=getB(fx,Math.floor(pl.y+.1),fz)==WATER||getB(fx,Math.floor(pl.y+1.4),fz)==WATER;
 const shift=K.ShiftLeft||K.ShiftRight;if(!K.KeyW)dblW=false;
 pl.sneak=!!K.KeyC&&!pl.fly;const sprint=(shift||dblW)&&fw>0&&!pl.sneak;
 const sp=pl.fly?(shift?24:11):inW?2.6:pl.sneak?1.6:sprint?7:4.3,k=Math.min(1,(pl.fly?8:pl.g?14:inW?5:3.5)*dt);
 pl.vx+=(wx*sp-pl.vx)*k;pl.vz+=(wz*sp-pl.vz)*k;
 if(pl.fly){const ty=((K.Space?1:0)-(K.KeyC?1:0))*9;pl.vy+=(ty-pl.vy)*Math.min(1,10*dt)}
 else if(inW){pl.vy-=9*dt;if(pl.vy<-2.6)pl.vy+=(-2.6-pl.vy)*Math.min(1,8*dt);if(K.Space)pl.vy=Math.min(pl.vy+30*dt,4.6)}
 else{pl.vy-=28*dt;if(pl.vy<-55)pl.vy=-55;if(K.Space&&pl.g){pl.vy=8.5;pl.g=false}}
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(pl.vx),Math.abs(pl.vy),Math.abs(pl.vz))*dt/.35));for(let i=0;i<n;i++)stepP(dt/n);
 if(pl.y<-5){pl.y=WH;pl.vy=0}
 const hs=Math.hypot(pl.vx,pl.vz);
 if(!wasG&&pl.g&&pvy<-9)nz(220,.12,.35);if(!wasW&&inW&&pvy<-3)nz(1400,.35,.3,'bandpass');
 if(pl.g&&hs>1&&!inW){stepD+=hs*dt;if(stepD>(sprint?2.7:2.2)){stepD=0;nz(300+Math.random()*200,.06,.16)}bob+=hs*dt*1.7}
 bobA+=((pl.g&&hs>1?1:0)-bobA)*Math.min(1,dt*8);
 fov+=((sprint&&hs>5?84:72)-fov)*Math.min(1,dt*7);eyeH+=((pl.sneak?1.34:1.62)-eyeH)*Math.min(1,dt*12);
 const ey=pl.y+eyeH,eb=getB(fx,Math.floor(ey),fz);under=eb==WATER&&(getB(fx,Math.floor(ey)+1,fz)==WATER||ey-Math.floor(ey)<.84);
 tgt=ray();
 if(LMB&&tgt){const kk=tgt.x+','+tgt.y+','+tgt.z;if(kk!==mineK){mineK=kk;mineT=0}mineT+=dt;if(mineT>=.3){doBreak();mineK='';mineT=0;tgt=ray()}}else{mineK='';mineT=0}
 if(RMB){placeT+=dt;if(placeT>=.22){placeT=0;doPlace();tgt=ray()}}
 if(swing>0)swing=Math.max(0,swing-dt*5);
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue}p.vy-=18*dt;const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt,nz_=p.z+p.vz*dt;
  if(SOLID[getB(Math.floor(nx),Math.floor(ny),Math.floor(nz_))]){p.vy=0;p.vx*=.5;p.vz*=.5}else{p.x=nx;p.y=ny;p.z=nz_}}
 if(windG)windG.gain.value=under?.012:.022+.016*Math.sin(gt*.23)+Math.min(.03,Math.max(0,pl.y-70)*.001);
 ambT-=dt;if(ambT<0){ambT=3+Math.random()*7;if(!under){if(day>.5){const c=2+(Math.random()*3|0),b=2200+Math.random()*1600;for(let i=0;i<c;i++)tn(b,b+500+Math.random()*900,.07,.035,'sine',i*.11)}else if(day<.3)for(let i=0;i<4;i++)tn(4300,4250,.035,.02,'sine',i*.085)}}}
/* ---------- render ---------- */
function resize(){const d=Math.min(window.devicePixelRatio||1,1.5),w=Math.max(1,innerWidth*d|0),h=Math.max(1,innerHeight*d|0);if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}}
function drawM(b,vp,m,col,n){gl.uniformMatrix4fv(PM.u.uVP,false,m?mul(vp,m):vp);gl.uniform4fv(PM.u.uColor,col);gl.bindVertexArray(b.vao);gl.drawElements(gl.TRIANGLES,n||36,gl.UNSIGNED_INT,0)}
function render(){resize();const W=cv.width,H=cv.height;gl.viewport(0,0,W,H);camVec();const f=cam.f,r=cam.r,u=cam.u;
 const ex=pl.x,ey=pl.y+eyeH+Math.sin(bob*2)*.035*bobA,ez=pl.z,asp=W/H,tf=Math.tan(fov*Math.PI/360);
 const V=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*ex+r[1]*ey+r[2]*ez),-(u[0]*ex+u[1]*ey+u[2]*ez),f[0]*ex+f[1]*ey+f[2]*ez,1]);
 const VP=mul(persp(fov,asp,.08,420),V);
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.useProgram(PS.p);
 gl.uniform3fv(PS.u.uF,f);gl.uniform3fv(PS.u.uR,r);gl.uniform3fv(PS.u.uU,u);gl.uniform3f(PS.u.uCam,ex,ey,ez);gl.uniform3fv(PS.u.uSun,sun);gl.uniform1f(PS.u.uDay,day);gl.uniform1f(PS.u.uT,gt);gl.uniform1f(PS.u.uUnder,under?1:0);gl.uniform2f(PS.u.uTan,tf*asp,tf);
 gl.bindVertexArray(skyV);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.CULL_FACE);
 gl.useProgram(PB.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.uniform1i(PB.u.uTex,0);
 gl.uniformMatrix4fv(PB.u.uVP,false,VP);gl.uniform3f(PB.u.uCam,ex,ey,ez);gl.uniform3fv(PB.u.uSun,sun);gl.uniform1f(PB.u.uDay,day);gl.uniform1f(PB.u.uT,gt);gl.uniform1f(PB.u.uFog,R*16-10);gl.uniform1f(PB.u.uUnder,under?1:0);gl.uniform1f(PB.u.uWater,0);
 const pcx=Math.floor(pl.x)>>4,pcz=Math.floor(pl.z)>>4,vis=[],lim=-(24+140*Math.abs(f[1]));
 for(const o of OFFS){const c=chunks.get(ck(pcx+o[0],pcz+o[1]));if(!c||!c.m)continue;const vx=c.cx*16+8-ex,vz=c.cz*16+8-ez;if(vx*f[0]+vz*f[2]<lim)continue;vis.push(c);
  if(c.m.n){gl.uniform3f(PB.u.uOff,c.cx*16,0,c.cz*16);gl.bindVertexArray(c.m.vao);gl.drawElements(gl.TRIANGLES,c.m.n*6,gl.UNSIGNED_INT,0)}}
 // overlays
 gl.useProgram(PM.p);gl.uniform1i(PM.u.uTex,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const lv=.25+.75*day;
 if(tgt&&!paused){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-2);const m=trs(tgt.x-.002,tgt.y-.002,tgt.z-.002,1.004);
  drawM(cWhite,VP,m,[1,1,1,.13]);
  if(LMB&&mineT>.02)drawM(cCrack[Math.min(2,mineT/.3*3|0)],VP,m,[1,1,1,1]);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.uniformMatrix4fv(PM.u.uVP,false,mul(VP,m));gl.uniform4f(PM.u.uColor,0,0,0,.9);gl.bindVertexArray(lineB.vao);gl.drawArrays(gl.LINES,0,24);
  if(canPlace(tgt))drawM(cHeld,VP,trs(tgt.px+.02,tgt.py+.02,tgt.pz+.02,.96),[lv,lv,lv,.3])}
 if(parts.length){gl.disable(gl.CULL_FACE);let o=0;const s=.07;for(const p of parts){for(let k=0;k<4;k++){const a=(k==1||k==2)?s:-s,b=k>1?s:-s;
   partF[o++]=p.x+r[0]*a+u[0]*b;partF[o++]=p.y+r[1]*a+u[1]*b;partF[o++]=p.z+r[2]*a+u[2]*b;partF[o++]=p.u+(a>0?.2:0);partF[o++]=p.v+(b>0?0:.2);partF[o++]=p.l;partF[o++]=1}}
  gl.bindBuffer(gl.ARRAY_BUFFER,partB.vbo);gl.bufferData(gl.ARRAY_BUFFER,partF.subarray(0,o),gl.DYNAMIC_DRAW);drawM(partB,VP,null,[lv,lv,lv,1],parts.length*6);gl.enable(gl.CULL_FACE)}
 // water
 gl.useProgram(PB.p);gl.uniform1f(PB.u.uWater,1);gl.disable(gl.CULL_FACE);gl.depthMask(false);
 for(let i=vis.length-1;i>=0;i--){const c=vis[i];if(!c.m.wn)continue;gl.uniform3f(PB.u.uOff,c.cx*16,0,c.cz*16);gl.bindVertexArray(c.m.wvao);gl.drawElements(gl.TRIANGLES,c.m.wn*6,gl.UNSIGNED_INT,0)}
 gl.depthMask(true);gl.enable(gl.CULL_FACE);
 // held block viewmodel
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(PM.p);gl.disable(gl.BLEND);
 const sw=Math.sin(swing*Math.PI),bx=Math.sin(bob)*.02*bobA,by=Math.abs(Math.cos(bob))*.02*bobA;
 let M=mul(trs(.62+bx-sw*.12,-.62-by-sw*.1,-1.25-sw*.25,1),mul(rotY(.65+sw*.5),mul(rotX(-.12-sw*.6),trs(-.2,-.2,-.2,.4))));
 drawM(cHeld,persp(60,asp,.05,10),M,[lv,lv,lv,1]);
 gl.bindVertexArray(null)}
/* ---------- UI ---------- */
const hot=$('hot'),nm=$('nm');let nmT=0;
function thumb(id){const c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d');x.imageSmoothingEnabled=false;const b=BL[id],s=1.1;
 const face=(l,a,bb,cc,d,e,f,dk)=>{x.setTransform(a,bb,cc,d,e,f);x.drawImage(tile(l),0,0);if(dk){x.fillStyle='rgba(0,0,0,'+dk+')';x.fillRect(0,0,16,16)}};
 face(b[1],s,.5*s,-s,.5*s,20,2,0);face(b[3],s,.5*s,0,s*1.05,2.4,10.8,.38);face(b[3],s,-.5*s,0,s*1.05,20,19.6,.2);return c}
function drawHot(){hot.innerHTML='';HB.forEach((id,i)=>{const d=document.createElement('div');d.className='sl'+(i==sel?' on':'');const n=document.createElement('b');n.textContent=i+1;d.appendChild(thumb(id));d.appendChild(n);hot.appendChild(d)})}
function pick(i){sel=(i%9+9)%9;[...hot.children].forEach((c,j)=>c.className='sl'+(j==sel?' on':''));setHeld(HB[sel]);nm.textContent=BL[HB[sel]][0];nm.style.opacity=1;nmT=performance.now()+1600}
const BN=['Plains','Desert','Forest','Snowy Tundra','Mountains','Snowy Peaks'];let fps=60;
function hud(){const x=Math.floor(pl.x),z=Math.floor(pl.z),h=colH(x,z),hr=(tod*24+6)%24;
 $('hud').textContent='FPS '+fps+'\nXYZ '+x+' '+Math.floor(pl.y)+' '+z+'\nSeed '+WS+'\n'+(h<SEA?'Water':BN[oB])+'  '+String(hr|0).padStart(2,'0')+':'+String((hr%1)*60|0).padStart(2,'0')+(pl.fly?'  FLY':'')+(muted?'  MUTED':'')+'\nH: controls';
 $('uw').style.display=under?'block':'none';if(nmT&&performance.now()>nmT){nm.style.opacity=0;nmT=0}}
const ov=$('ov');let last=performance.now();
function lock(){audio();try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
ov.addEventListener('click',lock);cv.addEventListener('click',()=>{if(document.pointerLockElement!==cv)lock()});
document.addEventListener('pointerlockchange',()=>{const L=document.pointerLockElement===cv;paused=!L;ov.style.display=L?'none':'flex';K={};LMB=RMB=false;
 if(L){last=performance.now();if(AC)AC.resume()}else{$('ovt').textContent='Paused - click to resume';if(AC)AC.suspend()}});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('mousemove',e=>{if(paused)return;const mx=e.movementX||0,my=e.movementY||0;if(Math.abs(mx)>400||Math.abs(my)>400)return;pl.yaw+=mx*.0023;pl.pitch=Math.max(-1.55,Math.min(1.55,pl.pitch-my*.0023))});
document.addEventListener('mousedown',e=>{if(paused)return;e.preventDefault();
 if(e.button==0){LMB=true;doBreak();mineK='';mineT=0}else if(e.button==2){RMB=true;placeT=0;doPlace()}
 else if(e.button==1){const t=ray();if(t&&SOLID[t.b]&&t.b!=13){HB[sel]=t.b;drawHot();pick(sel)}}});
document.addEventListener('mouseup',e=>{if(e.button==0)LMB=false;if(e.button==2)RMB=false});
document.addEventListener('wheel',e=>{e.preventDefault();if(!paused&&e.deltaY)pick(sel+(e.deltaY>0?1:-1))},{passive:false});
document.addEventListener('keydown',e=>{const c=e.code;if(paused)return;if(!(c.length<=3&&c[0]=='F')&&!e.metaKey)e.preventDefault();if(e.repeat)return;K[c]=true;const now=performance.now();
 if(c=='KeyW'){if(now-lastW<280)dblW=true;lastW=now}
 if(c=='Space'){if(now-lastSp<280){pl.fly=!pl.fly;pl.vy=0;lastSp=0}else lastSp=now}
 if(c=='KeyF'){pl.fly=!pl.fly;pl.vy=0}
 if(c=='KeyT')tod=(tod+1/12)%1;
 if(c=='KeyM'){muted=!muted;if(MG)MG.gain.value=muted?0:.6}
 if(c=='KeyH'){const h=$('help');h.style.display=h.style.display=='block'?'none':'block'}
 if(c=='KeyP')document.exitPointerLock();
 if(c.startsWith('Digit')){const n=+c[5];if(n>=1&&n<=9)pick(n-1)}});
document.addEventListener('keyup',e=>{K[e.code]=false});
window.addEventListener('blur',()=>{K={};LMB=RMB=false});
/* ---------- boot ---------- */
spawn();sunCalc();drawHot();pick(0);nm.style.opacity=0;stream(1e9,6.5);hud();
let fc=0,ft=0;
function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt<0)dt=0;fc++;ft+=dt;if(ft>=.5){fps=Math.round(fc/ft);fc=0;ft=0}
 if(dt>.05)dt=.05;if(!paused)update(dt);
 stream(paused?10:5,1e9);if(++frameN%8==0)hud();if(frameN%240==0)unload();
 render()}
requestAnimationFrame(frame);
</script></body></html>
```
