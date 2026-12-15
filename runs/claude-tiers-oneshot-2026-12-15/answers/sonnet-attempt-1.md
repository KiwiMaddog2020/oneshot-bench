```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Voxel World</title>
<!--
Open-dimension and extra features implemented:
- Per-biome grass/leaf tints; spruce vs oak trees; cacti on desert sand only; snow line and rocky highlands
- Mountains in cold regions, flat deserts and plains; deep oceans; caves; coal (shallow) and iron (deep)
- Bedrock floor, vertex ambient occlusion with diagonal flipping, per-face directional shading
- Sky shader: moving sun, moon, stars, warm dusk/dawn horizon, drifting clouds; fog matched to horizon
- 10 minute day cycle (T skips time), underwater tint and fog, animated waving water
- Break particles in block color, procedural WebAudio sounds (break, place, footsteps, wind, birds), M mutes
- Sprint with FOV easing, sneak with edge guard, fly mode, swimming, held-click mining
- Textured hotbar thumbnails, seed shown in HUD and settable via ?seed=
-->
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:system-ui,Segoe UI,Arial,sans-serif;user-select:none}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block}
#hud{position:fixed;left:8px;top:6px;color:#fff;font:13px/1.4 monospace;text-shadow:1px 1px 2px #000;pointer-events:none;white-space:pre}
#cross{position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;pointer-events:none;mix-blend-mode:difference}
#cross:before,#cross:after{content:"";position:absolute;background:#fff}
#cross:before{left:10px;top:2px;width:2px;height:18px}
#cross:after{top:10px;left:2px;height:2px;width:18px}
#hot{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none}
.slot{width:44px;height:44px;border:3px solid #444;background:rgba(0,0,0,.55);position:relative;box-sizing:border-box;display:flex;align-items:center;justify-content:center}
.slot canvas{position:static;width:32px;height:32px;image-rendering:pixelated}
.slot b{position:absolute;left:2px;top:-1px;font:10px monospace;color:#ddd}
.slot.sel{border-color:#fff;transform:scale(1.14);background:rgba(60,60,60,.7)}
#uw{position:fixed;inset:0;background:rgba(25,70,170,.38);display:none;pointer-events:none}
#ov{position:fixed;inset:0;background:rgba(10,14,24,.72);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:5}
#ov div{background:rgba(0,0,0,.55);padding:22px 34px;border-radius:10px;max-width:560px;border:1px solid #556}
#ov h1{margin:0 0 6px;font-size:30px;letter-spacing:2px}
#ov p{margin:4px 0;font-size:14px;line-height:1.5}
#ov .go{margin-top:12px;font-size:18px;color:#8f8}
#ov kbd{background:#334;border-radius:3px;padding:1px 6px;font:12px monospace;border:1px solid #667}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="uw"></div>
<div id="hud"></div>
<div id="cross"></div>
<div id="hot"></div>
<div id="ov"><div>
<h1>VOXEL WORLD</h1>
<p id="ovs">Generating world...</p>
<p><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move &nbsp; <kbd>Mouse</kbd> look &nbsp; <kbd>Space</kbd> jump / swim up</p>
<p><kbd>Shift</kbd> (hold) or double-tap <kbd>W</kbd> sprint &nbsp; <kbd>C</kbd> sneak</p>
<p><kbd>F</kbd> or double-tap <kbd>Space</kbd> fly (Space up, Shift/C down)</p>
<p><kbd>Left click</kbd> break (hold to keep mining) &nbsp; <kbd>Right click</kbd> place</p>
<p><kbd>1</kbd>-<kbd>9</kbd> or <kbd>Scroll</kbd> choose block &nbsp; <kbd>T</kbd> skip time &nbsp; <kbd>M</kbd> mute</p>
<p><kbd>Esc</kbd> pause (this screen). Click to resume.</p>
<p class="go" id="go"></p>
</div></div>
<script>
const SEED=1337;
(()=>{
"use strict";
const qs=new URLSearchParams(location.search);
let S=SEED;
if(qs.has('seed')){const v=qs.get('seed');S=/^-?\d+$/.test(v)?parseInt(v):[...v].reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))|0,7);}
const SEA=20,CH=64,RD=7,RG=8,DAY=600;
/* ---------- noise ---------- */
const sd=k=>(Math.imul(S,2654435761)+Math.imul(k,40503))|0;
function h2(x,z,s){let h=(Math.imul(x,374761393)+Math.imul(z,668265263)+s)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;h=Math.imul(h,2246822519);h^=h>>>13;return(h>>>0)/4294967296;}
function n2(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
const a=h2(xi,zi,s),b=h2(xi+1,zi,s),c=h2(xi,zi+1,s),d=h2(xi+1,zi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function g3(x,y,z,s){return h2(x+Math.imul(y,7919),z,s);}
function n3(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),fx=x-xi,fy=y-yi,fz=z-zi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);
const a=g3(xi,yi,zi,s),b=g3(xi+1,yi,zi,s),c=g3(xi,yi+1,zi,s),d=g3(xi+1,yi+1,zi,s),e=g3(xi,yi,zi+1,s),f=g3(xi+1,yi,zi+1,s),g=g3(xi,yi+1,zi+1,s),h=g3(xi+1,yi+1,zi+1,s);
const l1=a+(b-a)*u,l2=c+(d-c)*u,l3=e+(f-e)*u,l4=g+(h-g)*u,m1=l1+(l2-l1)*v,m2=l3+(l4-l3)*v;return m1+(m2-m1)*w;}
function fbm(x,z,s,o){let a=1,f=1,t=0,m=0;for(let i=0;i<o;i++){t+=a*n2(x*f,z*f,s+i*131);m+=a;a*=.5;f*=2;}return t/m;}
const sA=sd(1),sM=sd(2),sC=sd(3),sH=sd(4),sB=sd(5),sT=sd(6),sO=sd(7),sC1=sd(8),sC2=sd(9);
/* biome ids: 0 plains 1 desert 2 forest 3 snowy */
function col(x,z,o){
let a=fbm(x/170,z/170,sA,3);a=Math.min(1,Math.max(0,.5+(a-.5)*2.2));
let m=fbm(x/140+90,z/140,sM,2);m=.5+(m-.5)*2;
let c=fbm(x/260,z/260,sC,2);c=.5+(c-.5)*2.2;
const hill=fbm(x/64,z/64,sH,3),bump=n2(x/7,z/7,sB);
const mf=Math.min(1,Math.max(0,(.45-a)/.15));
const amp=11*(a>.55?Math.max(.4,1-(a-.55)*3):1)*(m<.5?.75:1);
let h=25+(hill-.5)*2*amp+hill*mf*18+(bump-.5)*3.2;
if(c<.33)h-=(.33-c)*60;
o[0]=Math.round(Math.min(58,Math.max(3,h)));
o[1]=a<.42?3:a>.58?1:m>.5?2:0;
o[2]=mf;
}
/* blocks: 1 grass 2 dirt 3 stone 4 sand 5 log 6 leaves 7 water 8 snow 9 bedrock 10 coal 11 iron 12 cactus 13 planks 14 glowstone 15 spruce leaves */
const TILE=[0,[0,2,1],[2,2,2],[3,3,3],[4,4,4],[6,6,5],[7,7,7],[8,8,8],[9,9,9],[11,11,11],[12,12,12],[13,13,13],[16,16,15],[14,14,14],[17,17,17],[18,18,18]];
const chunks=new Map();
const key=(x,z)=>((x&0xffff)<<16)|(z&0xffff);
function gen(cx,cz){
const data=new Uint8Array(16*16*CH),bio=new Uint8Array(256),R=22,H=new Int16Array(R*R),B=new Uint8Array(R*R),M=new Float32Array(R*R),o=[0,0,0];
for(let i=0;i<R;i++)for(let j=0;j<R;j++){col(cx*16+i-3,cz*16+j-3,o);H[i+j*R]=o[0];B[i+j*R]=o[1];M[i+j*R]=o[2];}
let maxTop=SEA;
for(let lx=0;lx<16;lx++)for(let lz=0;lz<16;lz++){
const k=lx+3+(lz+3)*R,h=H[k],b=B[k],mf=M[k],wx=cx*16+lx,wz=cz*16+lz,base=CH*(lx+16*lz);
bio[lx+16*lz]=b;if(h>maxTop)maxTop=h;
const beach=h<=SEA+1;let topB;
if(h>=40)topB=8;else if(beach)topB=(h>=SEA-3||b===1)?4:2;else if(b===1)topB=4;else if(b===3)topB=8;else if(h>=34&&mf>.3)topB=3;else topB=1;
const subB=topB===4?4:topB===3?3:2,depth=(h>=40||topB===3)?1:3;
for(let y=0;y<=h;y++){
let id;
if(y===0)id=9;else if(y===1&&h2(wx,wz,sO+9)<.5)id=9;
else if(y===h)id=topB;else if(y>=h-depth)id=subB;
else{id=3;
if(y>=3&&y<=h-3){const v1=n3(wx/22,y/14,wz/22,sC1)-.5,v2=n3(wx/22,y/14,wz/22,sC2)-.5;if(v1*v1+v2*v2<.011)id=0;}
if(id===3){const r=g3(wx,y,wz,sO);if(y<48&&r<.012)id=10;else if(y<26&&g3(wx,y,wz,sO+5)<.006)id=11;}
}
data[base+y]=id;
}
for(let y=h+1;y<=SEA;y++)data[base+y]=7;
}
const put=(wx,y,wz,id,air)=>{const lx=wx-cx*16,lz=wz-cz*16;if(lx<0||lx>15||lz<0||lz>15||y<0||y>=CH)return;const i=y+CH*(lx+16*lz);if(!air||data[i]===0)data[i]=id;};
for(let i=1;i<=20;i++)for(let j=1;j<=20;j++){
const k=i+j*R,h=H[k],b=B[k];if(h<=SEA+1||h>=38)continue;
const wx=cx*16+i-3,wz=cz*16+j-3,r=h2(wx,wz,sT);let kind=0;
if(b===2&&r<.05)kind=1;else if(b===0&&r<.006)kind=1;else if(b===3&&r<.025)kind=2;else if(b===1&&r<.012)kind=3;
if(!kind)continue;
const r2=h2(wx,wz,sT+1);
if(kind===1){const th=4+Math.floor(r2*3);
for(let t=1;t<=th;t++)put(wx,h+t,wz,5,false);
for(let dy=th-2;dy<=th+1;dy++){const rad=dy>=th?1:2;
for(let dx=-rad;dx<=rad;dx++)for(let dz=-rad;dz<=rad;dz++){
if(rad===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&h2(wx+dx,wz+dz,sT+2)<.5)continue;
if(dy===th+1&&Math.abs(dx)===1&&Math.abs(dz)===1)continue;
put(wx+dx,h+dy,wz+dz,6,true);}}
}else if(kind===2){const th=5+Math.floor(r2*3);
for(let t=1;t<=th;t++)put(wx,h+t,wz,5,false);
for(let dy=2;dy<=th+2;dy++){const rad=Math.min(2,Math.floor((th+2-dy)/2));
for(let dx=-rad;dx<=rad;dx++)for(let dz=-rad;dz<=rad;dz++){
if(rad===2&&Math.abs(dx)===2&&Math.abs(dz)===2)continue;
put(wx+dx,h+dy,wz+dz,15,true);}}
}else{const ht=1+Math.floor(r2*3);for(let t=1;t<=ht;t++)put(wx,h+t,wz,12,false);}
}
return{cx,cz,data,bio,top:Math.min(CH-1,maxTop+9),mesh:null,meshed:false};
}
function ensure(cx,cz){const k=key(cx,cz);let c=chunks.get(k);if(!c){c=gen(cx,cz);chunks.set(k,c);}return c;}
function getB(x,y,z){if(y<0)return 9;if(y>=CH)return 0;const c=chunks.get(key(x>>4,z>>4));return c?c.data[y+CH*((x&15)+16*(z&15))]:255;}
/* ---------- textures ---------- */
const tc=document.createElement('canvas');tc.width=128;tc.height=64;
const tctx=tc.getContext('2d'),img=tctx.createImageData(128,64);
const tileCol=[];
(function(){
const rn=(t,x,y,k)=>h2(x+(k||0)*31,y,t*977+13);
const dirt=(r,r2)=>r2>.9?[95,66,45]:[121+(r-.5)*34,86+(r-.5)*34,58+(r-.5)*34];
const stone=(r,r2,x,y)=>{let g=125+(r-.5)*34;if(r2>.93)g-=30;if((x*3+y*5)%17===0&&r>.5)g-=25;return[g,g,g+3];};
for(let t=0;t<19;t++){const sum=[0,0,0];
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
const r=rn(t,x,y),r2=rn(t,x,y,1);let c;
switch(t){
case 0:{const v=(r-.5)*40;c=[84+v,150+v*1.2,52+v*.6];if(r2>.9)c=[60,115,38];break;}
case 1:{if(y<4||(y<6&&r2>.6)){const v=(r-.5)*40;c=[84+v,150+v*1.2,52+v*.6];}else c=dirt(r,r2);break;}
case 2:c=dirt(r,r2);break;
case 3:c=stone(r,r2,x,y);break;
case 4:{const v=(r-.5)*22;c=[219+v,205+v,152+v];break;}
case 5:{const v=(r-.5)*16+(x%4===0?-18:0)+((x+(y>>2))%3===0?6:0);c=[104+v,78+v,48+v];break;}
case 6:{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5)),v=(r-.5)*14;c=d>6.5?[92+v,66+v,40+v]:(Math.floor(d)%2?[176+v,141+v,87+v]:[160+v,125+v,75+v]);break;}
case 7:{const v=(r-.5)*50;c=[60+v*.6,125+v,40+v*.5];if(r2>.78)c=[35,85,28];break;}
case 8:{const w=Math.sin((x+y)*.8)*10;c=[48+w,100+w,200+w*.5];break;}
case 9:case 10:{const v=(r-.5)*12;c=[238+v,243+v,250+v*.5];break;}
case 11:{let g=45+(r-.5)*50;if(r2>.7)g=20;c=[g,g,g];break;}
case 12:{c=stone(r,r2,x,y);if(n2(x/2.2,y/2.2,t)>.68)c=[28,28,30];break;}
case 13:{c=stone(r,r2,x,y);if(n2(x/2.2,y/2.2,t)>.7)c=[205,155,125];break;}
case 14:{const v=(r-.5)*16;c=[176+v,136+v,82+v];if(y%4===3)c=[c[0]-34,c[1]-34,c[2]-30];else if(x===((y>>2)%2?3:11))c=[c[0]-30,c[1]-30,c[2]-26];break;}
case 15:{const v=(r-.5)*14;c=[34+v,112+v,44+v];if(x%5===2)c=[22,88,32];if(r2>.95)c=[220,230,180];break;}
case 16:{const v=(r-.5)*14;c=(x===0||y===0||x===15||y===15)?[28,88,38]:[48+v,125+v,52+v];if(Math.abs(x-7.5)<2&&Math.abs(y-7.5)<2)c=[70,150,70];break;}
case 17:{const n=n2(x/2.5,y/2.5,t);c=[200+n*55,150+n*60,60+n*50];break;}
default:{const v=(r-.5)*30;c=[28+v*.5,78+v,50+v*.5];if(r2>.9)c=[110,150,120];}
}
const i=((t&7)*16+x+((t>>3)*16+y)*128)*4;img.data[i]=c[0];img.data[i+1]=c[1];img.data[i+2]=c[2];img.data[i+3]=255;
sum[0]+=c[0];sum[1]+=c[1];sum[2]+=c[2];}
tileCol[t]=[sum[0]/256/255,sum[1]/256/255,sum[2]/256/255];}
tctx.putImageData(img,0,0);
})();
/* ---------- GL ---------- */
const cv=document.getElementById('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false});
if(!gl){document.getElementById('ovs').textContent='WebGL2 is required.';return;}
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);}gl.linkProgram(p);return p;}
const UL=(p,n)=>gl.getUniformLocation(p,n);
const pMain=prog(`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec4 aC;
uniform mat4 uVP;uniform vec3 uOff;uniform float uT,uW;out vec2 vU;out vec4 vC;out vec3 vW;
void main(){vec3 w=aP+uOff;if(uW>.5){w.y+=sin(w.x*1.3+uT*2.)*.04+cos(w.z*1.1+uT*1.6)*.04;}vW=w;vU=aU;vC=aC;gl_Position=uVP*vec4(w,1.);}`,
`#version 300 es
precision highp float;in vec2 vU;in vec4 vC;in vec3 vW;uniform sampler2D uTex;uniform vec3 uLight,uFog,uCam;uniform vec2 uFd;uniform float uW,uT;out vec4 o;
void main(){vec4 t=texture(uTex,vU);vec3 c=t.rgb*max(vC.rgb*uLight,vec3(vC.a));float a=1.;
if(uW>.5){float s=sin(vW.x*2.+uT*1.5)*sin(vW.z*2.3-uT*1.1);c*=1.+.12*s;a=.62;}
float f=smoothstep(uFd.x,uFd.y,length(vW-uCam));c=mix(c,uFog,f);o=vec4(c,a);}`);
const uM={vp:UL(pMain,'uVP'),off:UL(pMain,'uOff'),t:UL(pMain,'uT'),w:UL(pMain,'uW'),tex:UL(pMain,'uTex'),light:UL(pMain,'uLight'),fog:UL(pMain,'uFog'),cam:UL(pMain,'uCam'),fd:UL(pMain,'uFd')};
const pSky=prog(`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;gl_Position=vec4(p,0.,1.);}`,
`#version 300 es
precision highp float;uniform vec3 uF,uR,uU,uSun,uZen,uHor,uCam;uniform vec2 uTan,uRes;uniform float uDay,uT;out vec4 o;
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 n=gl_FragCoord.xy/uRes*2.-1.;vec3 d=normalize(uF+uR*n.x*uTan.x+uU*n.y*uTan.y);float y=d.y;
vec3 c=mix(uHor,uZen,pow(clamp(y,0.,1.),.45));
float sd=dot(d,uSun);c+=vec3(1.,.75,.45)*pow(max(sd,0.),24.)*.35*(.3+uDay);
c+=vec3(1.,.95,.8)*smoothstep(.9990,.9996,sd)*1.6;
float md=dot(d,-uSun);c+=vec3(.85,.9,1.)*smoothstep(.9993,.9997,md)*(1.-uDay);
if(y>0.&&uDay<.6){vec3 sp=floor(d*170.);float s=hh(sp.xy+sp.z*17.3);if(s>.9965)c+=vec3(1.)*(.6-uDay)*1.4;}
if(y>.015){float t=(85.-uCam.y)/y;vec2 p=(uCam.xz+d.xz*t+vec2(uT*5.,uT*2.))/70.;float q=vn(p)*.55+vn(p*2.3)*.3+vn(p*5.1)*.15;
float cl=smoothstep(.52,.72,q)*smoothstep(.015,.15,y);vec3 cc=mix(vec3(.2,.22,.32),vec3(1.),uDay)+uHor*.15*(1.-uDay);c=mix(c,cc,cl*.9);}
o=vec4(c,1.);}`);
const uS={f:UL(pSky,'uF'),r:UL(pSky,'uR'),u:UL(pSky,'uU'),sun:UL(pSky,'uSun'),zen:UL(pSky,'uZen'),hor:UL(pSky,'uHor'),cam:UL(pSky,'uCam'),tan:UL(pSky,'uTan'),res:UL(pSky,'uRes'),day:UL(pSky,'uDay'),t:UL(pSky,'uT')};
const pLine=prog(`#version 300 es
layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec3 uOff;void main(){gl_Position=uVP*vec4(aP+uOff,1.);}`,
`#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(0.,0.,0.,.85);}`);
const uL={vp:UL(pLine,'uVP'),off:UL(pLine,'uOff')};
const pPart=prog(`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aC;uniform mat4 uVP;uniform float uS;out vec3 vC;
void main(){vec4 p=uVP*vec4(aP,1.);gl_Position=p;gl_PointSize=clamp(uS/p.w,2.,40.);vC=aC;}`,
`#version 300 es
precision mediump float;in vec3 vC;uniform vec3 uL;out vec4 o;void main(){o=vec4(vC*uL,1.);}`);
const uP={vp:UL(pPart,'uVP'),s:UL(pPart,'uS'),l:UL(pPart,'uL')};
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST_MIPMAP_LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,2);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.generateMipmap(gl.TEXTURE_2D);
const emptyVAO=gl.createVertexArray();
const lineVAO=gl.createVertexArray();gl.bindVertexArray(lineVAO);
{const e=-.004,f=1.004,v=[[e,e,e],[f,e,e],[f,e,f],[e,e,f],[e,f,e],[f,f,e],[f,f,f],[e,f,f]],ed=[0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7],a=[];
for(const i of ed)a.push(...v[i]);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);}
const partVAO=gl.createVertexArray(),partBuf=gl.createBuffer();
gl.bindVertexArray(partVAO);gl.bindBuffer(gl.ARRAY_BUFFER,partBuf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
gl.bindVertexArray(null);
/* ---------- meshing ---------- */
const FN=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]],T1=[[1,0,0],[1,0,0],[0,0,1],[0,0,1],[1,0,0],[1,0,0]],T2=[[0,0,1],[0,0,1],[0,1,0],[0,1,0],[0,1,0],[0,1,0]],OR=[[0,1,0],[0,0,0],[1,0,0],[0,0,0],[0,0,1],[0,0,0]];
const SH=[1,.5,.8,.66,.88,.74],AOV=[.5,.7,.85,1],CA=[[0,0],[1,0],[1,1],[0,1]];
const TINT=[[1.05,1.12,.9],[1,1,1],[.72,.92,.68],[1,1,1]];
const scO=new Float32Array(2600000),scW=new Float32Array(500000);
function upload(arr,n,old){
if(old){gl.deleteBuffer(old.buf);gl.deleteVertexArray(old.vao);}
if(!n)return null;
const vao=gl.createVertexArray();gl.bindVertexArray(vao);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
gl.bufferData(gl.ARRAY_BUFFER,arr.subarray(0,n),gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);
gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,36,12);
gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,36,20);
gl.bindVertexArray(null);return{vao,buf,n:n/9};}
function mesh(c){
const nb=[];for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)nb.push(chunks.get(key(c.cx+dx,c.cz+dz)).data);
const g=(x,y,z)=>{if(y<0)return 1;if(y>=CH)return 0;return nb[(x<0?0:x>15?2:1)+(z<0?0:z>15?2:1)*3][y+CH*((x&15)+16*(z&15))];};
const sl=(x,y,z)=>{const b=g(x,y,z);return(b!==0&&b!==7)?1:0;};
let no=0,nw=0;const top=Math.min(CH-1,c.top+1),ao=[0,0,0,0];
for(let lx=0;lx<16;lx++)for(let lz=0;lz<16;lz++){const tn=TINT[c.bio[lx+16*lz]];
for(let y=0;y<=top;y++){const b=c.data[y+CH*(lx+16*lz)];if(!b)continue;const wat=b===7;
for(let f=0;f<6;f++){const n=FN[f],nbk=g(lx+n[0],y+n[1],lz+n[2]);
if(wat?nbk!==0:(nbk!==0&&nbk!==7))continue;
const A=wat?scW:scO;let p=wat?nw:no;if(p+54>A.length)continue;
const tile=TILE[b][f===0?0:f===1?1:2],tx0=(tile&7)/8,ty0=(tile>>3)/4,u0=tx0+.0012,u1=tx0+.125-.0012,v0=ty0+.002,v1=ty0+.25-.002;
let cr=1,cg=1,cb=1;if((b===1&&f===0)||b===6){cr=tn[0];cg=tn[1];cb=tn[2];}
const e=b===14?1:0,sh=SH[f],t1=T1[f],t2=T2[f],o=OR[f];
for(let k=0;k<4;k++){const a=CA[k][0],bb=CA[k][1];
if(wat||e){ao[k]=3;continue;}
const ax=n[0]+(a?t1[0]:-t1[0]),ay=n[1]+(a?t1[1]:-t1[1]),az=n[2]+(a?t1[2]:-t1[2]);
const bx=n[0]+(bb?t2[0]:-t2[0]),by=n[1]+(bb?t2[1]:-t2[1]),bz=n[2]+(bb?t2[2]:-t2[2]);
const s1=sl(lx+ax,y+ay,lz+az),s2=sl(lx+bx,y+by,lz+bz),cn=sl(lx+ax+bx-n[0],y+ay+by-n[1],lz+az+bz-n[2]);
ao[k]=(s1&&s2)?0:3-(s1+s2+cn);}
const idx=ao[0]+ao[2]<ao[1]+ao[3]?[1,2,3,1,3,0]:[0,1,2,0,2,3];
for(let q=0;q<6;q++){const k=idx[q],a=CA[k][0],bb=CA[k][1];
const X=lx+o[0]+a*t1[0]+bb*t2[0];let Y=y+o[1]+a*t1[1]+bb*t2[1];const Z=lz+o[2]+a*t1[2]+bb*t2[2];
if(wat&&Y>y+.5)Y=y+.9;
const s=e?1:sh*AOV[ao[k]];
A[p++]=X;A[p++]=Y;A[p++]=Z;A[p++]=a?u1:u0;A[p++]=f>=2?v1-bb*(v1-v0):v0+bb*(v1-v0);
A[p++]=cr*s;A[p++]=cg*s;A[p++]=cb*s;A[p++]=e;}
if(wat)nw=p;else no=p;
}}}
const old=c.mesh||{};
c.mesh={o:upload(scO,no,old.o),w:upload(scW,nw,old.w)};c.meshed=true;
}
function freeMesh(c){if(c.mesh){for(const m of[c.mesh.o,c.mesh.w])if(m){gl.deleteBuffer(m.buf);gl.deleteVertexArray(m.vao);}c.mesh=null;}c.meshed=false;}
function setB(x,y,z,id){
const c=chunks.get(key(x>>4,z>>4));if(!c||y<0||y>=CH)return;
c.data[y+CH*((x&15)+16*(z&15))]=id;if(id&&y>c.top)c.top=Math.min(CH-1,y);
const lx=x&15,lz=z&15;if(c.meshed)mesh(c);
const rm=(dx,dz)=>{const n=chunks.get(key(c.cx+dx,c.cz+dz));if(n&&n.meshed)mesh(n);};
if(lx===0)rm(-1,0);if(lx===15)rm(1,0);if(lz===0)rm(0,-1);if(lz===15)rm(0,1);
if(lx===0&&lz===0)rm(-1,-1);if(lx===15&&lz===0)rm(1,-1);if(lx===0&&lz===15)rm(-1,1);if(lx===15&&lz===15)rm(1,1);
}
/* ---------- state ---------- */
const P={x:0,y:60,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:false,fly:false,sprint:false,eye:1.62,fov:70};
const keys={};let locked=false,ready=false,sel=0,simT=0,sprintTap=false,lastW=0,lastSp=0,mine=false,mineT=0,target=null,muted=false,stepD=0,birdT=5,inWaterEye=false;
const HOT=[1,2,3,4,5,13,6,14,8];
const parts=[];
function hit(px,py,pz){const x0=Math.floor(px-.3),x1=Math.floor(px+.3-1e-4),z0=Math.floor(pz-.3),z1=Math.floor(pz+.3-1e-4),y0=Math.floor(py),y1=Math.floor(py+1.8-1e-4);
for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++){const b=getB(x,y,z);if(b!==0&&b!==7)return true;}return false;}
function ray(ox,oy,oz,dx,dy,dz,max){
let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);
const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1;
const tdx=dx!==0?1/Math.abs(dx):1e30,tdy=dy!==0?1/Math.abs(dy):1e30,tdz=dz!==0?1/Math.abs(dz):1e30;
let tx=dx!==0?(dx>0?x+1-ox:ox-x)*tdx:1e30,ty=dy!==0?(dy>0?y+1-oy:oy-y)*tdy:1e30,tz=dz!==0?(dz>0?z+1-oz:oz-z)*tdz:1e30;
let nx=0,ny=0,nz=0;
for(let i=0;i<40;i++){
const b=getB(x,y,z);if(b!==0&&b!==7&&b!==255)return{x,y,z,nx,ny,nz,b};
if(tx<ty&&tx<tz){if(tx>max)break;x+=sx;tx+=tdx;nx=-sx;ny=0;nz=0;}
else if(ty<tz){if(ty>max)break;y+=sy;ty+=tdy;ny=-sy;nx=0;nz=0;}
else{if(tz>max)break;z+=sz;tz+=tdz;nz=-sz;nx=0;ny=0;}}
return null;}
/* ---------- audio ---------- */
let AC=null,master,NB;
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=muted?0:.8;master.connect(AC.destination);
NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=380;const gg=AC.createGain();gg.gain.value=.035;s.connect(f);f.connect(gg);gg.connect(master);s.start();}catch(e){AC=null;}}
function noise(dur,freq,vol){if(!AC)return;const s=AC.createBufferSource();s.buffer=NB;s.playbackRate.value=.7+Math.random()*.6;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;const g=AC.createGain(),t=AC.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random(),dur+.05);}
function tone(f0,f1,dur,vol){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02);}
function sBreak(b){const hard=b===3||b===9||b===10||b===11;noise(.22,hard?2400:b===4?3400:1200,.5);tone(hard?190:110,60,.1,.3);}
function sPlace(){tone(260,140,.07,.25);noise(.06,1800,.2);}
/* ---------- interaction ---------- */
function doBreak(){if(!target||target.b===9)return;const b=target.b;setB(target.x,target.y,target.z,0);
const c=tileCol[TILE[b][0]];for(let i=0;i<16;i++)parts.push({x:target.x+Math.random(),y:target.y+Math.random(),z:target.z+Math.random(),vx:(Math.random()-.5)*4,vy:Math.random()*4+1,vz:(Math.random()-.5)*4,l:.8+Math.random()*.8,c});
sBreak(b);}
function doPlace(){if(!target)return;const cx=target.x+target.nx,cy=target.y+target.ny,cz=target.z+target.nz;
if(cy<0||cy>=CH)return;const cur=getB(cx,cy,cz);if(cur!==0&&cur!==7)return;
if(cx<P.x+.3&&cx+1>P.x-.3&&cz<P.z+.3&&cz+1>P.z-.3&&cy<P.y+1.8&&cy+1>P.y)return;
setB(cx,cy,cz,HOT[sel]);sPlace();}
/* ---------- input ---------- */
const ov=document.getElementById('ov'),hud=document.getElementById('hud'),uw=document.getElementById('uw'),hot=document.getElementById('hot');
const slots=[];
HOT.forEach((b,i)=>{const d=document.createElement('div');d.className='slot';const k=document.createElement('canvas');k.width=k.height=32;const x=k.getContext('2d');x.imageSmoothingEnabled=false;
const t=TILE[b][2];x.drawImage(tc,(t&7)*16,(t>>3)*16,16,16,0,0,32,32);d.appendChild(k);const n=document.createElement('b');n.textContent=i+1;d.appendChild(n);hot.appendChild(d);slots.push(d);});
function updHot(){slots.forEach((s,i)=>s.classList.toggle('sel',i===sel));}updHot();
function lock(){if(!ready)return;try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}}
ov.addEventListener('click',lock);cv.addEventListener('click',lock);
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;ov.style.display=locked?'none':'flex';if(locked)initAudio();else{mine=false;for(const k in keys)keys[k]=false;sprintTap=false;}});
addEventListener('mousemove',e=>{if(!locked)return;const mx=Math.max(-200,Math.min(200,e.movementX)),my=Math.max(-200,Math.min(200,e.movementY));
P.yaw-=mx*.0022;P.pitch=Math.max(-1.553,Math.min(1.553,P.pitch-my*.0022));});
addEventListener('mousedown',e=>{if(!locked)return;e.preventDefault();if(e.button===0){mine=true;mineT=.26;doBreak();}else if(e.button===2)doPlace();});
addEventListener('mouseup',e=>{if(e.button===0)mine=false;});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{e.preventDefault();if(!locked)return;sel=(sel+(e.deltaY>0?1:8))%9;updHot();},{passive:false});
addEventListener('keydown',e=>{
if(e.code==='Space'||e.code==='Tab'||e.code.startsWith('Arrow'))e.preventDefault();
keys[e.code]=true;const now=performance.now();
if(e.repeat)return;
if(e.code==='Space'&&locked){if(now-lastSp<300){P.fly=!P.fly;P.vy=0;}lastSp=now;}
if(e.code==='KeyW'){if(now-lastW<300)sprintTap=true;lastW=now;}
if(e.code==='KeyF'&&locked){P.fly=!P.fly;P.vy=0;}
if(e.code==='KeyT'&&locked)simT+=DAY/6;
if(e.code==='KeyM'){muted=!muted;if(master)master.gain.value=muted?0:.8;}
if(/^Digit[1-9]$/.test(e.code)){sel=+e.code[5]-1;updHot();}
});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyW')sprintTap=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mine=false;sprintTap=false;});
let last=performance.now();
document.addEventListener('visibilitychange',()=>{last=performance.now();});
/* ---------- sky/time ---------- */
const lerp3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const sm=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t);};
let sunDir=[0,1,0],day=1,hor=[.7,.8,.95],zen=[.3,.5,.9],light=[1,1,1];
function skyUpdate(){
const a=.55+simT/DAY*Math.PI*2;let sx=Math.cos(a)*.9,sy=Math.sin(a),sz=.35;const l=Math.hypot(sx,sy,sz);sunDir=[sx/l,sy/l,sz/l];
const s=sunDir[1];day=sm(-.12,.28,s);const dusk=Math.exp(-Math.pow(s/.22,2));
hor=lerp3([.02,.03,.08],[.72,.84,.97],day);hor=lerp3(hor,[1,.55,.32],dusk*.7);
zen=lerp3([.005,.008,.03],[.28,.5,.92],day);zen=lerp3(zen,[.3,.25,.5],dusk*.3);
light=lerp3([.2,.24,.4],[1,.98,.94],day);light=lerp3(light,[1,.8,.65],dusk*.4);
}
/* ---------- update ---------- */
function update(dt){
simT+=dt;
const fwd=(keys.KeyW?1:0)-(keys.KeyS?1:0),str=(keys.KeyD?1:0)-(keys.KeyA?1:0);
const sneak=!!keys.KeyC&&!P.fly;
const shift=keys.ShiftLeft||keys.ShiftRight;
P.sprint=fwd>0&&!sneak&&(P.fly?sprintTap:(shift||sprintTap));
const inW=getB(Math.floor(P.x),Math.floor(P.y+.5),Math.floor(P.z))===7;
inWaterEye=getB(Math.floor(P.x),Math.floor(P.y+P.eye),Math.floor(P.z))===7;
let sp=P.fly?(P.sprint?20:11):sneak?1.3:P.sprint?7.2:4.4;if(inW&&!P.fly)sp*=.55;
let dx=0,dz=0;
if(fwd||str){const l=Math.hypot(fwd,str),f=fwd/l,s=str/l;dx=(-Math.sin(P.yaw)*f+Math.cos(P.yaw)*s)*sp;dz=(-Math.cos(P.yaw)*f-Math.sin(P.yaw)*s)*sp;}
const k=Math.min(1,dt*(P.ground||P.fly?16:5));P.vx+=(dx-P.vx)*k;P.vz+=(dz-P.vz)*k;
if(P.fly){P.vy=((keys.Space?1:0)-((shift||keys.KeyC)?1:0))*(P.sprint?14:9);}
else if(inW){P.vy-=10*dt;if(keys.Space)P.vy=Math.min(P.vy+34*dt,4.2);P.vy=Math.max(P.vy,-2.5);}
else{P.vy-=32*dt;if(P.vy<-40)P.vy=-40;if(keys.Space&&P.ground){P.vy=9;}}
const was=P.ground,n=Math.ceil(dt/.0125)||1,h=dt/n;P.ground=false;
for(let i=0;i<n;i++){
let nx=P.x+P.vx*h;
if(hit(nx,P.y,P.z))P.vx=0;else if(sneak&&was&&!hit(nx,P.y-.1,P.z)&&hit(P.x,P.y-.1,P.z))P.vx=0;else P.x=nx;
let nz=P.z+P.vz*h;
if(hit(P.x,P.y,nz))P.vz=0;else if(sneak&&was&&!hit(P.x,P.y-.1,nz)&&hit(P.x,P.y-.1,P.z))P.vz=0;else P.z=nz;
const ny=P.y+P.vy*h;
if(hit(P.x,ny,P.z)){if(P.vy<0){P.ground=true;P.y=Math.floor(ny)+1;}else P.y=Math.floor(ny+1.8)-1.8-.001;P.vy=0;}
else P.y=ny;
}
if(P.y<-10){P.y=70;P.vy=0;}
P.eye+=((sneak?1.32:1.62)-P.eye)*Math.min(1,dt*12);
P.fov+=((P.sprint?81:70)-P.fov)*Math.min(1,dt*7);
if(mine){mineT-=dt;if(mineT<=0){mineT=.22;doBreak();}}
for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.vy-=20*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.l-=dt;if(p.l<=0)parts.splice(i,1);}
const hs=Math.hypot(P.vx,P.vz);
if(P.ground&&hs>.8&&!P.fly){stepD+=hs*dt;if(stepD>(P.sprint?1.6:2)){stepD=0;noise(.08,300+Math.random()*250,.14);}}
birdT-=dt;if(birdT<0){birdT=6+Math.random()*9;if(day>.5&&!inWaterEye){const f=2000+Math.random()*900;tone(f,f*1.4,.09,.04);setTimeout(()=>tone(f*1.1,f*1.5,.08,.035),140);}}
}
/* ---------- streaming ---------- */
let lastCC=null,list=[],frameN=0;
function stream(){
const cx=Math.floor(P.x/16),cz=Math.floor(P.z/16);
if(!lastCC||lastCC[0]!==cx||lastCC[1]!==cz){lastCC=[cx,cz];list=[];
for(let dx=-RG;dx<=RG;dx++)for(let dz=-RG;dz<=RG;dz++){const d=dx*dx+dz*dz;if(d<=RG*RG+1)list.push([cx+dx,cz+dz,d]);}
list.sort((a,b)=>a[2]-b[2]);}
let t0=performance.now();
for(const[x,z]of list){if(performance.now()-t0>3.5)break;if(!chunks.has(key(x,z)))ensure(x,z);}
t0=performance.now();
for(const[x,z,d]of list){if(d>RD*RD)break;if(performance.now()-t0>4)break;
const c=chunks.get(key(x,z));if(!c||c.meshed)continue;
let ok=true;for(let a=-1;a<=1&&ok;a++)for(let b=-1;b<=1;b++)if(!chunks.has(key(x+a,z+b))){ok=false;break;}
if(ok)mesh(c);}
if(++frameN%45===0){for(const c of chunks.values()){if(c.meshed){const dx=c.cx-cx,dz=c.cz-cz;if(dx*dx+dz*dz>(RD+2)*(RD+2))freeMesh(c);}}}
}
/* ---------- render ---------- */
function mul(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[i+k*4]*b[k+j*4];o[i+j*4]=s;}return o;}
let fps=0,fpsT=0,fpsN=0,hudT=0;
function resize(){const s=Math.min(devicePixelRatio||1,1.5),w=Math.floor(innerWidth*s),h=Math.floor(innerHeight*s);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}}
function render(){
resize();const W=cv.width,Ht=cv.height,asp=W/Ht;gl.viewport(0,0,W,Ht);
const cp=Math.cos(P.pitch),sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
const f=[-sy*cp,Math.sin(P.pitch),-cy*cp],r=[cy,0,-sy];
const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
const ex=P.x,ey=P.y+P.eye,ez=P.z;
const V=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*ex+r[1]*ey+r[2]*ez),-(u[0]*ex+u[1]*ey+u[2]*ez),f[0]*ex+f[1]*ey+f[2]*ez,1]);
const fr=P.fov*Math.PI/180,tf=Math.tan(fr/2),nr=.05,fa=500;
const Pm=new Float32Array(16);Pm[0]=1/(tf*asp);Pm[5]=1/tf;Pm[10]=(fa+nr)/(nr-fa);Pm[11]=-1;Pm[14]=2*fa*nr/(nr-fa);
const VP=mul(Pm,V);
skyUpdate();
let fogC=hor,fd=[RD*16*.4,RD*16-8],lt=light;
if(inWaterEye){fogC=[.08*(.3+.7*day),.28*(.3+.7*day),.5*(.3+.7*day)];fd=[0,22];}
gl.clearColor(fogC[0],fogC[1],fogC[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
gl.useProgram(pSky);gl.uniform3f(uS.f,f[0],f[1],f[2]);gl.uniform3f(uS.r,r[0],r[1],r[2]);gl.uniform3f(uS.u,u[0],u[1],u[2]);
gl.uniform3f(uS.sun,sunDir[0],sunDir[1],sunDir[2]);gl.uniform3f(uS.zen,zen[0],zen[1],zen[2]);gl.uniform3f(uS.hor,hor[0],hor[1],hor[2]);gl.uniform3f(uS.cam,ex,ey,ez);
gl.uniform2f(uS.tan,tf*asp,tf);gl.uniform2f(uS.res,W,Ht);gl.uniform1f(uS.day,day);gl.uniform1f(uS.t,simT);
gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3);
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
gl.useProgram(pMain);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(uM.tex,0);
gl.uniformMatrix4fv(uM.vp,false,VP);gl.uniform3f(uM.light,lt[0],lt[1],lt[2]);gl.uniform3f(uM.fog,fogC[0],fogC[1],fogC[2]);gl.uniform3f(uM.cam,ex,ey,ez);gl.uniform2f(uM.fd,fd[0],fd[1]);gl.uniform1f(uM.t,simT);
const vis=[];const lim=(RD*16+20)*(RD*16+20);
for(const c of chunks.values()){if(!c.meshed||!c.mesh)continue;const dx=c.cx*16+8-ex,dz=c.cz*16+8-ez;if(dx*dx+dz*dz>lim)continue;if(dx*f[0]+dz*f[2]+(32-ey)*f[1]<-16)continue;vis.push(c);}
gl.uniform1f(uM.w,0);
for(const c of vis){const m=c.mesh.o;if(!m)continue;gl.uniform3f(uM.off,c.cx*16,0,c.cz*16);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n);}
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(uM.w,1);
for(const c of vis){const m=c.mesh.w;if(!m)continue;gl.uniform3f(uM.off,c.cx*16,0,c.cz*16);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n);}
gl.depthMask(true);gl.disable(gl.BLEND);
if(target&&locked){gl.useProgram(pLine);gl.uniformMatrix4fv(uL.vp,false,VP);gl.uniform3f(uL.off,target.x,target.y,target.z);gl.bindVertexArray(lineVAO);gl.drawArrays(gl.LINES,0,24);}
if(parts.length){const a=new Float32Array(parts.length*6);parts.forEach((p,i)=>{a[i*6]=p.x;a[i*6+1]=p.y;a[i*6+2]=p.z;a[i*6+3]=p.c[0];a[i*6+4]=p.c[1];a[i*6+5]=p.c[2];});
gl.useProgram(pPart);gl.uniformMatrix4fv(uP.vp,false,VP);gl.uniform1f(uP.s,Ht/(2*tf)*.12);gl.uniform3f(uP.l,lt[0],lt[1],lt[2]);
gl.bindVertexArray(partVAO);gl.bindBuffer(gl.ARRAY_BUFFER,partBuf);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,parts.length);}
gl.bindVertexArray(null);
uw.style.display=inWaterEye?'block':'none';
return f;
}
const BN=['Plains','Desert','Forest','Snowy'];
function frame(now){
requestAnimationFrame(frame);
const raw=(now-last)/1000;last=now;let dt=Math.min(raw,.05);if(dt<0)dt=0;
fpsT+=raw;fpsN++;if(fpsT>=.5){fps=Math.round(fpsN/fpsT);fpsT=0;fpsN=0;}
if(ready){
if(locked)update(dt);
stream();
const cp=Math.cos(P.pitch);
const f=[-Math.sin(P.yaw)*cp,Math.sin(P.pitch),-Math.cos(P.yaw)*cp];
target=ray(P.x,P.y+P.eye,P.z,f[0],f[1],f[2],5.5);
render();
hudT+=raw;if(hudT>.2){hudT=0;const o=[0,0,0];col(Math.floor(P.x),Math.floor(P.z),o);
const hh=Math.floor(((simT/DAY+.55/(Math.PI*2)*1+.25)%1)*24);
hud.textContent='FPS '+fps+'\nXYZ '+Math.floor(P.x)+' '+Math.floor(P.y)+' '+Math.floor(P.z)+'\nSeed '+S+'\n'+BN[o[1]]+(P.fly?'  [FLY]':'')+(muted?'  [MUTED]':'');}
}
}
function start(){
const sp=(()=>{const o=[0,0,0];for(let r=0;r<600;r+=4){for(let k=0;k<(r?8:1);k++){const an=k/8*6.283+r,x=Math.round(Math.cos(an)*r),z=Math.round(Math.sin(an)*r);
col(x,z,o);if(o[0]<=SEA+2||o[0]>=34)continue;
const c=ensure(x>>4,z>>4);let y=CH-1;const bi=CH*((x&15)+16*(z&15));while(y>0&&c.data[bi+y]===0)y--;const b=c.data[bi+y];
if(b===1||b===2||b===3||b===4||b===8)return{x:x+.5,y:y+1,z:z+.5};}}return{x:.5,y:50,z:.5};})();
P.x=sp.x;P.y=sp.y;P.z=sp.z;
const cx=Math.floor(P.x/16),cz=Math.floor(P.z/16);
for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)ensure(cx+dx,cz+dz);
for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)mesh(chunks.get(key(cx+dx,cz+dz)));
ready=true;document.getElementById('ovs').textContent='Seed '+S+'. Break, build and explore.';
document.getElementById('go').textContent='Click to play';
last=performance.now();requestAnimationFrame(frame);
}
setTimeout(start,60);
})();
</script>
</body>
</html>
```
