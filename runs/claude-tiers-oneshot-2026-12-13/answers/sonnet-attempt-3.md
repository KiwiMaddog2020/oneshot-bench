```html
<!-- OPEN DIMENSION features (beyond the checklist):
 * Pixel-perfect procedural texture atlas, drawn at load (no external assets).
 * Per-column smooth climate tint: grass and leaves blend from lush forest green to dry savanna yellow to frosty teal.
 * Baked sky-exposure lighting: caves, overhangs and tree shade are really dark. Glowstone casts warm light that grows stronger at night.
 * Full day/night cycle (10 min, T skips ahead): sun disc, moon, twinkling stars, warm dusk/dawn horizon, fog tracks the horizon colour.
 * Blocky drifting clouds that glow at dusk, tinted by the horizon.
 * Animated water ripples, a lowered water surface, and an underwater tint with close fog.
 * Procedural WebAudio only: per-material break/place/footstep sounds, wind bed, birdsong by day, crickets at night, M mutes.
 * Break particles in the block's average colour, progressive crack stages on held mining, held-block viewmodel with bob and swing.
 * Translucent ghost preview of the next placement, sprint FOV easing, sneak with edge guard, fly mode.
 * Winding rivers, deep oceans, caves with surface mouths, rock band under a consistent snow line, ores by depth.
 * Distinct per-biome trees (oak, spruce, cacti), flowers and grass tufts, ?seed= URL override, seed shown on the HUD.
-->
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>const SEED=1337;</script>
<title>Voxel Realm</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:ui-monospace,Menlo,Consolas,monospace;color:#fff;user-select:none;-webkit-user-select:none}
canvas{display:block}
#hud{position:fixed;left:8px;top:8px;font-size:12px;line-height:1.55;text-shadow:1px 1px 0 #000;background:rgba(0,0,0,.3);padding:5px 9px;border-radius:4px;pointer-events:none;white-space:pre}
#cross{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;mix-blend-mode:difference}
#cross:before,#cross:after{content:"";position:absolute;background:#fff}
#cross:before{left:-10px;top:-1px;width:20px;height:2px}
#cross:after{left:-1px;top:-10px;width:2px;height:20px}
#hotbar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:4px;padding:4px;background:rgba(0,0,0,.45);border-radius:4px}
.slot{width:48px;height:48px;position:relative;background:rgba(255,255,255,.1);border:3px solid #3a3a3a;box-sizing:border-box}
.slot.sel{border-color:#fff;background:rgba(255,255,255,.28);transform:scale(1.12)}
.slot canvas{width:100%;height:100%;image-rendering:pixelated}
.slot i{position:absolute;left:2px;top:-1px;font:10px monospace;font-style:normal;color:#fff;text-shadow:1px 1px 0 #000}
#bname{position:fixed;bottom:78px;width:100%;text-align:center;font-size:14px;text-shadow:1px 1px 0 #000;transition:opacity .6s;pointer-events:none}
#ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,14,26,.74);cursor:pointer;z-index:5}
#ov .box{max-width:620px;padding:22px 30px;background:rgba(0,0,0,.55);border:2px solid #666;border-radius:8px;text-align:center}
#ov h1{margin:0 0 4px;font-size:30px;letter-spacing:4px}
#ov .go{margin:12px 0;font-size:17px;color:#9f9}
#ov table{margin:8px auto;font-size:13px;text-align:left;border-spacing:14px 3px}
#ov td:first-child{color:#fc6;white-space:nowrap}
#uw{position:fixed;inset:0;background:rgba(30,70,170,.42);display:none;pointer-events:none}
</style>
</head>
<body>
<div id="uw"></div>
<div id="cross"></div>
<div id="hud"></div>
<div id="bname"></div>
<div id="hotbar"></div>
<div id="ov"><div class="box">
<h1>VOXEL REALM</h1>
<div id="sub" style="font-size:12px;color:#aaa">Generating world...</div>
<div class="go" id="go">Please wait</div>
<table>
<tr><td>W A S D</td><td>move (camera relative)</td></tr>
<tr><td>Mouse</td><td>look</td></tr>
<tr><td>Space</td><td>jump / swim up / fly up (double-tap Space or F toggles fly)</td></tr>
<tr><td>Shift or double-tap W</td><td>sprint (Shift also flies down)</td></tr>
<tr><td>C</td><td>sneak (edge guarded) / fly down</td></tr>
<tr><td>Left click</td><td>break (hold to keep mining)</td></tr>
<tr><td>Right click</td><td>place selected block</td></tr>
<tr><td>1-9 / wheel</td><td>select hotbar slot</td></tr>
<tr><td>T</td><td>skip time of day</td></tr>
<tr><td>M</td><td>mute / unmute sound</td></tr>
<tr><td>Esc</td><td>pause (shows this panel again)</td></tr>
</table>
</div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
'use strict';
const WSEED=(()=>{const p=new URLSearchParams(location.search).get('seed');return(p!==null&&p.trim()!==''&&isFinite(+p))?(+p|0):SEED})();
const H=96,SEA=22,SNOW=56,R=6;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const sm5=t=>t*t*t*(t*(t*6-15)+10);
function hash3(x,y,z,s){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1274126177)+Math.imul(s|0,-1640531535);h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>16),-2048144789);return((h^(h>>>15))>>>0)/4294967296}
function vn2(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),u=sm5(x-xi),v=sm5(z-zi);const a=hash3(xi,0,zi,s),b=hash3(xi+1,0,zi,s),c=hash3(xi,0,zi+1,s),d=hash3(xi+1,0,zi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function vn3(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),u=sm5(x-xi),v=sm5(y-yi),w=sm5(z-zi);
const a=hash3(xi,yi,zi,s),b=hash3(xi+1,yi,zi,s),c=hash3(xi,yi+1,zi,s),d=hash3(xi+1,yi+1,zi,s),e=hash3(xi,yi,zi+1,s),f=hash3(xi+1,yi,zi+1,s),g=hash3(xi,yi+1,zi+1,s),h=hash3(xi+1,yi+1,zi+1,s);
const x1=a+(b-a)*u,x2=c+(d-c)*u,x3=e+(f-e)*u,x4=g+(h-g)*u,y1=x1+(x2-x1)*v,y2=x3+(x4-x3)*v;return y1+(y2-y1)*w}
function fbm2(x,z,s,o){let a=1,f=1,t=0,n=0;for(let i=0;i<o;i++){t+=a*vn2(x*f,z*f,s+i*31);n+=a;a*=.5;f*=2}return t/n}

/* ---------- terrain ---------- */
let T=0,M=0;
function terrain(x,z){
 T=(fbm2(x/120,z/120,WSEED+11,3)-.5)*3.6;M=(fbm2(x/100+50,z/100-30,WSEED+23,3)-.5)*3.6;
 const cold=ss(-.1,-.6,T);
 const hills=fbm2(x/52,z/52,WSEED+101,4),bumps=fbm2(x/9,z/9,WSEED+131,2),ridge=1-Math.abs(fbm2(x/70,z/70,WSEED+141,3)*2-1);
 const amp=3.5+2.2*ss(0,.7,M)+cold*5;
 let h=28+(hills-.5)*5*amp+cold*ridge*22+(bumps-.5)*3.4;
 const oc=fbm2(x/170+7,z/170,WSEED+51,3),d=Math.max(0,.43-oc);h-=d*95;
 const rv=Math.abs(fbm2(x/150,z/150+9,WSEED+71,3)-.5);
 if(rv<.02){let w=1-rv/.02;w=w*w*(3-2*w);if(h>SEA-3)h=h*(1-w)+(SEA-3)*w}
 return clamp(Math.round(h),4,H-10);
}
function biomeOf(){return T<-.35?3:(T>.3&&M<.1)?1:(M>.1?2:0)}
const BNAME=['Plains','Desert','Forest','Snowy'];
function tintOf(t,m,o,i){
 const lush=ss(.1,.9,m),dry=ss(0,.7,t-m*.6),cold=ss(-.1,-.7,t);
 let r=lerp(1,.72,lush),g=lerp(1.02,.95,lush),b=lerp(.9,.6,lush);
 r=lerp(r,1.22,dry);g=lerp(g,1.1,dry);b=lerp(b,.6,dry);
 r=lerp(r,.82,cold);g=lerp(g,.98,cold);b=lerp(b,1,cold);
 o[i]=r;o[i+1]=g;o[i+2]=b;
}
function cave(x,y,z){
 const a=(vn3(x/24,y/13,z/24,WSEED+301)-.5)*2;
 if(a*a<.008){const b=(vn3(x/24+17,y/13+3,z/24-9,WSEED+302)-.5)*2;if(a*a+b*b<.008)return true}
 return y<40&&vn3(x/36,y/22,z/36,WSEED+303)>.8;
}
/* block ids: 1 grass 2 dirt 3 stone 4 sand 5 log 6 leaves 7 water 8 snow 9 bedrock 10 coal 11 iron 12 planks 13 cactus 14 glowstone 15 spruce 16 red flower 17 yellow flower 18 tuft */
const chunks=new Map(),key=(cx,cz)=>(cx+32768)*65536+(cz+32768);
function genChunk(cx,cz){
 const d=new Uint8Array(256*H),tint=new Float32Array(768),X0=cx*16,Z0=cz*16,W=22;
 const hs=new Int16Array(W*W),bs=new Uint8Array(W*W),ts=new Float32Array(W*W),ms=new Float32Array(W*W);
 for(let i=0;i<W;i++)for(let j=0;j<W;j++){const k=i*W+j;hs[k]=terrain(X0+i-3,Z0+j-3);bs[k]=biomeOf();ts[k]=T;ms[k]=M}
 for(let x=0;x<16;x++)for(let z=0;z<16;z++){
  const k=(x+3)*W+z+3,h=hs[k],b=bs[k],wx=X0+x,wz=Z0+z,base=(x*16+z)*H;
  tintOf(ts[k],ms[k],tint,(x*16+z)*3);
  let topB=1;
  if(b===1)topB=4;else if(b===3)topB=8;
  if(h>=SNOW)topB=8;else if(h>=SNOW-7&&b!==1)topB=3;
  if(h<=SEA+1)topB=(h<SEA-6&&b!==1)?2:4;
  const lim=(vn2(wx/40,wz/40,WSEED+55)>.7&&h>SEA+2)?h:h-3;
  d[base]=9;
  for(let y=1;y<=h;y++){
   let id;
   if(y===h)id=topB;
   else if(y>=h-3&&topB!==3)id=topB===4?4:2;
   else{
    id=3;
    if(y>3&&y<h-3){
     const a=wx>>1,bb=y>>1,c=wz>>1;
     if(hash3(a,bb,c,WSEED+41)<.05&&hash3(wx,y,wz,WSEED+42)<.75)id=10;
     else if(y<34&&hash3(a,bb,c,WSEED+43)<.025&&hash3(wx,y,wz,WSEED+44)<.7)id=11;
    }
   }
   if(y>=2&&y<=lim&&cave(wx,y,wz))id=0;
   d[base+y]=id;
  }
  for(let y=h+1;y<=SEA;y++)d[base+y]=7;
  if(h>SEA+1&&h<SNOW-7&&d[base+h]===topB&&h+4<H){
   if(b===1&&topB===4){
    if(hash3(wx,1,wz,WSEED+902)<.007){const ch=1+(hash3(wx,2,wz,WSEED+904)*3|0);for(let i=0;i<ch;i++)d[base+h+1+i]=13}
   }else if(topB===1&&(b===0||b===2)){
    const r=hash3(wx,0,wz,WSEED+903),pr=b===2?.5:1;
    if(r<.05*pr)d[base+h+1]=18;else if(r<.058*pr)d[base+h+1]=16;else if(r<.066*pr)d[base+h+1]=17;
   }
  }
 }
 const put=(x,y,z,id,force)=>{const lx=x-X0,lz=z-Z0;if(lx<0||lx>15||lz<0||lz>15||y<0||y>=H)return;const q=(lx*16+lz)*H+y,c=d[q];if(c===0||(c>=16&&c<=18)||(force&&(c===6||c===15)))d[q]=id};
 for(let i=0;i<W;i++)for(let j=0;j<W;j++){
  const k=i*W+j,b=bs[k],h=hs[k];
  if(b===1||h<=SEA+1||h>=SNOW-7)continue;
  const wx=X0+i-3,wz=Z0+j-3,r=hash3(wx,0,wz,WSEED+901),p=b===2?.034:b===3?.016:.005;
  if(r>=p)continue;
  const hh=hash3(wx,3,wz,WSEED+905);
  if(b===3){
   const th=5+(hh*4|0);
   for(let dy=2;dy<=th+1;dy++){const kk=th+1-dy,rr=kk===0?0:kk<3?1:kk<6?2:3;
    for(let dx=-rr;dx<=rr;dx++)for(let dz=-rr;dz<=rr;dz++)if(Math.abs(dx)+Math.abs(dz)<=rr)put(wx+dx,h+dy,wz+dz,15,false)}
   for(let dy=1;dy<=th;dy++)put(wx,h+dy,wz,5,true);
  }else{
   const th=4+(hh*3|0);
   for(let dy=th-2;dy<=th+1;dy++){const rr=dy>=th?1:2;
    for(let dx=-rr;dx<=rr;dx++)for(let dz=-rr;dz<=rr;dz++){
     if(rr===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&hash3(wx+dx,dy,wz+dz,WSEED+906)<.5)continue;
     if(dy===th+1&&Math.abs(dx)+Math.abs(dz)>1)continue;
     put(wx+dx,h+dy,wz+dz,6,false)}}
   for(let dy=1;dy<=th;dy++)put(wx,h+dy,wz,5,true);
  }
 }
 return{cx,cz,d,tint,ms:[],glows:[],mod:false,meshed:false};
}
function getB(x,y,z){if(y<0)return 9;if(y>=H)return 0;const c=chunks.get(key(x>>4,z>>4));if(!c)return -1;return c.d[((x&15)*16+(z&15))*H+y]}
const SOL=new Uint8Array(32),OPAQ=new Uint8Array(32);
[1,2,3,4,5,6,8,9,10,11,12,13,14,15].forEach(i=>{SOL[i]=1;OPAQ[i]=1});
const TILES={1:[0,2,1],2:[2,2,2],3:[3,3,3],4:[4,4,4],5:[6,6,5],6:[7,7,7],7:[8,8,8],8:[9,9,9],9:[10,10,10],10:[11,11,11],11:[12,12,12],12:[13,13,13],13:[15,15,14],14:[16,16,16],15:[17,17,17],16:[18,18,18],17:[19,19,19],18:[20,20,20]};
const NAMES={1:'Grass',2:'Dirt',3:'Stone',4:'Sand',5:'Oak Log',6:'Leaves',8:'Snow',12:'Planks',14:'Glowstone'};
const HOT=[1,2,3,4,5,12,6,14,8];

/* ---------- textures ---------- */
const atlasCanvas=document.createElement('canvas');atlasCanvas.width=128;atlasCanvas.height=48;
const actx=atlasCanvas.getContext('2d');
(function(){
 const v=(b,amp,x,y,i)=>{const r=(hash3(x,y,i,5)-.5)*2*amp;return[b[0]+r,b[1]+r,b[2]+r*.8,255]};
 const stone=(x,y,i)=>{const c=v([128,128,128],14,x,y,i);if(vn2(x*.7+i*5,y*.7,i)>.62){c[0]-=18;c[1]-=18;c[2]-=18}return c};
 const ore=(i,col)=>(x,y)=>{const c=stone(x,y,i);if(vn2(x*.6+i*9,y*.6+i,i+3)>.68)return[col[0]+(hash3(x,y,i,2)-.5)*24,col[1]+(hash3(x,y,i,3)-.5)*20,col[2]+(hash3(x,y,i,4)-.5)*20,255];return c};
 const F={
  0:(x,y)=>{const c=v([104,168,56],20,x,y,0);if(hash3(x,y,0,9)>.93){c[0]*=.7;c[1]*=.8;c[2]*=.7}return c},
  1:(x,y)=>{const dp=3+(hash3(x,0,1,9)*3|0);if(y<dp)return v([104,168,56],18,x,y,1);return v([134,96,67],16,x,y,2)},
  2:(x,y)=>{const c=v([134,96,67],16,x,y,2);if(hash3(x,y,2,9)>.9){c[0]-=30;c[1]-=26;c[2]-=20}return c},
  3:(x,y)=>stone(x,y,3),
  4:(x,y)=>v([221,208,152],9,x,y,4),
  5:(x,y)=>{const s=.85+hash3(x,0,5,3)*.3,c=v([104,82,52],8,x,y,5);return[c[0]*s,c[1]*s,c[2]*s,255]},
  6:(x,y)=>{const dx=x-7.5,dy=y-7.5,r=Math.sqrt(dx*dx+dy*dy);if(r>6.3)return v([100,78,48],8,x,y,6);return Math.floor(r*1.4)%2?v([176,142,92],6,x,y,6):v([150,118,72],6,x,y,6)},
  7:(x,y)=>{const c=v([74,148,52],26,x,y,7);if(hash3(x,y,7,9)>.82){c[0]*=.55;c[1]*=.55;c[2]*=.55}return c},
  8:(x,y)=>{const c=v([48,96,208],10,x,y,8);if(vn2(x*.5,y*.5,8)>.62){c[0]+=20;c[1]+=24;c[2]+=24}return c},
  9:(x,y)=>v([240,244,250],8,x,y,9),
  10:(x,y)=>{const c=v([70,70,70],28,x,y,10);if(vn2(x*.5,y*.5,10)>.55){c[0]-=25;c[1]-=25;c[2]-=25}return c},
  11:ore(11,[28,28,30]),12:ore(12,[205,150,120]),
  13:(x,y)=>{const c=v([176,140,86],8,x,y,13);if(y%4===3||((y>>2)%2?x===3:x===11)){c[0]-=56;c[1]-=48;c[2]-=34}return c},
  14:(x,y)=>{const c=v([42,128,48],10,x,y,14);if(x%4===1){c[0]-=14;c[1]-=26;c[2]-=14}if(hash3(x,y,14,8)>.93)return[205,225,165,255];return c},
  15:(x,y)=>{const e=x===0||y===0||x===15||y===15||x===1&&y>0&&y<15;const c=v([60,148,60],10,x,y,15);if(e){c[0]-=24;c[1]-=34;c[2]-=24}return c},
  16:(x,y)=>{const c=v([240,190,90],34,x,y,16);if(hash3(x,y,16,7)>.8)return[255,238,160,255];return c},
  17:(x,y)=>v([40,92,58],20,x,y,17),
  18:(x,y)=>flower(x,y,[212,40,52]),19:(x,y)=>flower(x,y,[250,214,40]),
  20:(x,y)=>{const hh=hash3(x,0,20,1)>.25?5+(hash3(x,1,20,2)*10|0):0;if(y>=16-hh)return v([96,170,58],24,x,y,20);return[0,0,0,0]}
 };
 function flower(x,y,col){
  if((x===7||x===8)&&y>=8)return[60,140,50,255];
  if(y>=10&&y<=11&&(x===5||x===10))return[70,150,50,255];
  const dx=x-7.5,dy=y-5.5;if(Math.abs(dx)<=1.5&&Math.abs(dy)<=1.5)return[250,230,80,255];
  if(dx*dx+dy*dy<=9.5)return[col[0]+(hash3(x,y,18,1)-.5)*20,col[1],col[2],255];
  return[0,0,0,0];
 }
 for(let i=0;i<21;i++){
  const im=actx.createImageData(16,16);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=F[i](x,y),o=(y*16+x)*4;im.data[o]=clamp(c[0],0,255);im.data[o+1]=clamp(c[1],0,255);im.data[o+2]=clamp(c[2],0,255);im.data[o+3]=c[3]}
  actx.putImageData(im,(i%8)*16,((i/8)|0)*16);
 }
})();
const UVR=[];for(let i=0;i<24;i++){const c=i%8,r=(i/8)|0,e=.0012;UVR.push([c/8+e,1-(r+1)/3+e,(c+1)/8-e,1-r/3-e])}
const avgCol={};
for(const id in TILES){const t=TILES[id][id==1?0:2],d=actx.getImageData((t%8)*16,((t/8)|0)*16,16,16).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>100){r+=d[i];g+=d[i+1];b+=d[i+2];n++}avgCol[id]=[r/n/255,g/n/255,b/n/255]}
const atlasTex=new THREE.CanvasTexture(atlasCanvas);atlasTex.magFilter=THREE.NearestFilter;atlasTex.minFilter=THREE.NearestFilter;atlasTex.generateMipmaps=false;
const crackCv=document.createElement('canvas');crackCv.width=80;crackCv.height=16;
(function(){const x=crackCv.getContext('2d');x.fillStyle='rgba(0,0,0,.7)';
 for(let s=0;s<5;s++){let px=8,py=8;for(let k=0;k<8+s*12;k++){x.fillRect(s*16+clamp(px,0,15),clamp(py,0,15),1,1);const r=hash3(k,s,3,99);px+=r<.33?-1:r<.66?1:0;py+=hash3(k,s,4,98)<.5?-1:1;if(k%9===8){px=8;py=8}}}})();
const crackTex=new THREE.CanvasTexture(crackCv);crackTex.magFilter=THREE.NearestFilter;crackTex.minFilter=THREE.NearestFilter;crackTex.generateMipmaps=false;crackTex.repeat.set(.2,1);

/* ---------- renderer / materials ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight);
document.body.insertBefore(renderer.domElement,document.body.firstChild);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.12,1000);camera.rotation.order='YXZ';scene.add(camera);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
const U={uMap:{value:atlasTex},uDay:{value:1},uFogC:{value:new THREE.Color(.7,.8,.95)},uFogN:{value:40},uFogF:{value:R*16-8},uTime:{value:0},uTop:{value:new THREE.Color(.3,.5,.9)},uSun:{value:new THREE.Vector3(0,1,0)},uNight:{value:0}};
const VS='attribute vec3 aCol;attribute vec2 aLight;varying vec2 vUv;varying vec3 vCol;varying vec2 vL;varying float vD;varying vec3 vW;void main(){vUv=uv;vCol=aCol;vL=aLight;vec4 mv=modelViewMatrix*vec4(position,1.);vD=length(mv.xyz);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*mv;}';
const FS=`uniform sampler2D uMap;uniform float uDay,uFogN,uFogF,uTime;uniform vec3 uFogC;varying vec2 vUv;varying vec3 vCol;varying vec2 vL;varying float vD;varying vec3 vW;
void main(){vec4 t=texture2D(uMap,vUv);
#if MODE==1
if(t.a<.5)discard;
#endif
vec3 c=t.rgb*vCol;float l=max(vL.x*uDay,vL.y);l=.07+.93*l;c*=l;
c*=mix(vec3(1.),vec3(.78,.88,1.2),(1.-uDay)*(1.-vL.y));
c*=mix(vec3(1.),vec3(1.3,1.08,.72),vL.y*.85);
#if MODE==2
vec2 p=vW.xz;float w=sin(p.x*1.9+uTime*1.4)+sin(p.y*2.3-uTime*1.2)+sin((p.x+p.y)*1.1+uTime*.8);c*=1.+w*.05;c+=vec3(.06,.09,.11)*smoothstep(2.3,3.,w);
#endif
c=mix(c,uFogC,smoothstep(uFogN,uFogF,vD));
#if MODE==2
gl_FragColor=vec4(c,.68);
#else
gl_FragColor=vec4(c,1.);
#endif
}`;
const mk=(mode,extra)=>new THREE.ShaderMaterial(Object.assign({uniforms:U,vertexShader:VS,fragmentShader:FS,defines:{MODE:mode}},extra));
const matO=mk(0,{}),matP=mk(1,{side:THREE.DoubleSide}),matW=mk(2,{transparent:true,depthWrite:false});
/* sky */
const sky=new THREE.Mesh(new THREE.SphereGeometry(450,24,16),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,depthTest:false,
vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 uFogC,uTop,uSun;uniform float uNight,uTime;varying vec3 vDir;
void main(){vec3 d=normalize(vDir);float y=d.y;vec3 col=mix(uFogC,uTop,pow(clamp(y,0.,1.),.5));if(y<0.)col=uFogC;
float above=smoothstep(-.02,.04,y);float s=dot(d,uSun);
col=mix(col,vec3(1.,.96,.82),smoothstep(.9986,.9992,s)*above);
col+=vec3(1.,.75,.45)*pow(max(s,0.),22.)*.35*above;
float m=dot(d,-uSun);float md=smoothstep(.9989,.9994,m)*above;
col=mix(col,vec3(.86,.89,.96)*(.88+.12*fract(sin(dot(floor(d*60.),vec3(12.9,78.2,37.7)))*43758.5)),md);
vec3 g=floor(d*190.);float h=fract(sin(dot(g,vec3(12.9898,78.233,37.719)))*43758.5453);
col+=vec3(1.)*step(.9965,h)*smoothstep(.02,.2,y)*uNight*(.6+.4*sin(uTime*3.+h*40.));
gl_FragColor=vec4(col,1.);}`}));
sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
/* clouds */
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
vertexShader:'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 uFogC;uniform float uDay,uTime;varying vec3 vW;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec2 p=(vW.xz+vec2(uTime*2.2,uTime*.8))/14.;vec2 q=floor(p);float n=.62*vn(q*.22)+.38*vn(q*.6+7.);
float a=step(.57,n)*.88;float dist=length(vW.xz-cameraPosition.xz);a*=1.-smoothstep(150.,420.,dist);
vec3 c=mix(uFogC*1.2+.1,vec3(1.),smoothstep(.2,.9,uDay));if(a<.01)discard;gl_FragColor=vec4(c,a);}`}));
clouds.rotation.x=-Math.PI/2;clouds.frustumCulled=false;clouds.renderOrder=3;scene.add(clouds);

/* ---------- meshing ---------- */
const FD=[
 {d:[1,0,0],c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],s:.8,a:[1,2]},
 {d:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],s:.66,a:[1,2]},
 {d:[0,1,0],c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],s:1,a:[0,2]},
 {d:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],s:.5,a:[0,2]},
 {d:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],s:.9,a:[0,1]},
 {d:[0,0,-1],c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],s:.74,a:[0,1]}];
const AOV=[.5,.7,.86,1];
const pad=new Uint8Array(18*18*H),tp=new Int16Array(324);
const OP=(x,y,z)=>y<0?1:y>=H?0:OPAQ[pad[(x*18+z)*H+y]];
const newA=()=>({p:[],u:[],c:[],l:[],i:[]});
function quad(A,vs,uv,cols,sk,bl,flip){
 const b=A.p.length/3;
 for(let k=0;k<4;k++){A.p.push(vs[k*3],vs[k*3+1],vs[k*3+2]);A.c.push(cols[k*3],cols[k*3+1],cols[k*3+2]);A.l.push(sk,bl)}
 A.u.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);
 if(flip)A.i.push(b+1,b+2,b+3,b+1,b+3,b);else A.i.push(b,b+1,b+2,b,b+2,b+3);
}
function disposeMesh(c){for(const m of c.ms){scene.remove(m);m.geometry.dispose()}c.ms=[];c.meshed=false}
function meshChunk(c){
 disposeMesh(c);
 const X0=c.cx*16,Z0=c.cz*16;
 for(let px=0;px<18;px++)for(let pz=0;pz<18;pz++){
  const wx=X0+px-1,wz=Z0+pz-1,n=chunks.get(key(wx>>4,wz>>4)),o=(px*18+pz)*H;
  if(n){const i=((wx&15)*16+(wz&15))*H;pad.set(n.d.subarray(i,i+H),o)}else pad.fill(0,o,o+H);
  let t=-1;for(let y=H-1;y>=0;y--)if(OPAQ[pad[o+y]]){t=y;break}tp[px*18+pz]=t;
 }
 const gl=[];for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const n=chunks.get(key(c.cx+dx,c.cz+dz));if(n&&n.glows.length)for(const g of n.glows)gl.push(g)}
 const O=newA(),Wt=newA(),P=newA();
 for(let px=1;px<=16;px++)for(let pz=1;pz<=16;pz++){
  const o=(px*18+pz)*H,ti=((px-1)*16+(pz-1))*3,tr=c.tint[ti],tg=c.tint[ti+1],tb=c.tint[ti+2];
  for(let y=0;y<H;y++){
   const id=pad[o+y];if(!id)continue;
   const lx=px-1,lz=pz-1;
   if(id>=16){
    let sk;{const dd=tp[px*18+pz]-y;sk=dd<0?1:Math.max(.03,.8-dd*.14)}
    let bl=0;for(const g of gl){const ex=g[0]-(X0+lx),ey=g[1]-y,ez=g[2]-(Z0+lz),dd=ex*ex+ey*ey+ez*ez;if(dd<81){const v=1-Math.sqrt(dd)/9;if(v>bl)bl=v}}
    const t=UVR[TILES[id][2]],tn=id===18,r=tn?tr:1,g=tn?tg:1,b=tn?tb:1,s=.92;
    const cl=[r*s,g*s,b*s,r*s,g*s,b*s,r*s,g*s,b*s,r*s,g*s,b*s];
    quad(P,[lx,y,lz,lx+1,y,lz+1,lx+1,y+1,lz+1,lx,y+1,lz],t,cl,sk,bl,false);
    quad(P,[lx+1,y,lz,lx,y,lz+1,lx,y+1,lz+1,lx+1,y+1,lz],t,cl,sk,bl,false);
    continue;
   }
   const isW=id===7;
   const lowTop=isW&&(y+1>=H||pad[o+y+1]!==7);
   for(let f=0;f<6;f++){
    const fd=FD[f],nx=px+fd.d[0],ny=y+fd.d[1],nz=pz+fd.d[2];
    const nid=ny<0?9:ny>=H?0:pad[(nx*18+nz)*H+ny];
    let vis;
    if(isW)vis=(nid===0||nid>=16)&&f!==3;else vis=!OPAQ[nid];
    if(!vis)continue;
    let sk;{const dd=tp[nx*18+nz]-ny;sk=(ny>=H||dd<0)?1:Math.max(.03,.8-dd*.14)}
    let bl=id===14?1:0;
    for(const g of gl){const ex=g[0]-(X0+nx-1),ey=g[1]-ny,ez=g[2]-(Z0+nz-1),dd=ex*ex+ey*ey+ez*ez;if(dd<81){const v=1-Math.sqrt(dd)/9;if(v>bl)bl=v}}
    const tile=f===2?TILES[id][0]:f===3?TILES[id][1]:TILES[id][2];
    let tr1=1,tg1=1,tb1=1;
    if((id===1&&f===2)||id===6||id===15){tr1=tr;tg1=tg;tb1=tb}
    else if(id===1&&f!==3){tr1=lerp(1,tr,.5);tg1=lerp(1,tg,.5);tb1=lerp(1,tb,.5)}
    const vs=[],cols=[],ao=[3,3,3,3];
    for(let k=0;k<4;k++){
     const cc=fd.c[k];let yy=cc[1];
     vs.push(lx+cc[0],(isW&&lowTop&&cc[1]===1)?y+.88:y+yy,lz+cc[2]);
     if(!isW){
      const a1=fd.a[0],a2=fd.a[1],o1=cc[a1]*2-1,o2=cc[a2]*2-1;
      const e1x=a1===0?o1:0,e1y=a1===1?o1:0,e1z=a1===2?o1:0,e2x=a2===0?o2:0,e2y=a2===1?o2:0,e2z=a2===2?o2:0;
      const s1=OP(nx+e1x,ny+e1y,nz+e1z),s2=OP(nx+e2x,ny+e2y,nz+e2z),cn=OP(nx+e1x+e2x,ny+e1y+e2y,nz+e1z+e2z);
      ao[k]=(s1&&s2)?0:3-(s1+s2+cn);
     }
     const br=fd.s*(isW?1:AOV[ao[k]]);
     cols.push(br*tr1,br*tg1,br*tb1);
    }
    quad(isW?Wt:O,vs,UVR[tile],cols,sk,bl,!isW&&ao[1]+ao[3]>ao[0]+ao[2]);
   }
  }
 }
 const build=(A,mat,ro)=>{
  if(!A.i.length)return;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(A.p),3));
  g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(A.u),2));
  g.setAttribute('aCol',new THREE.BufferAttribute(new Float32Array(A.c),3));
  g.setAttribute('aLight',new THREE.BufferAttribute(new Float32Array(A.l),2));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(A.i),1));
  const m=new THREE.Mesh(g,mat);m.position.set(X0,0,Z0);m.renderOrder=ro;scene.add(m);c.ms.push(m);
 };
 build(O,matO,0);build(P,matP,0);build(Wt,matW,1);
 c.meshed=true;
}
function remeshAround(x,z){
 const cx=x>>4,cz=z>>4,lx=x&15,lz=z&15;
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
  if(dx<0&&lx!==0||dx>0&&lx!==15||dz<0&&lz!==0||dz>0&&lz!==15)continue;
  const c=chunks.get(key(cx+dx,cz+dz));if(c&&c.meshed)meshChunk(c);
 }
}
function setB(x,y,z,id){
 if(y<0||y>=H)return;
 const c=chunks.get(key(x>>4,z>>4));if(!c)return;
 const q=((x&15)*16+(z&15))*H+y,old=c.d[q];if(old===id)return;
 c.d[q]=id;c.mod=true;
 if(old===14)c.glows=c.glows.filter(g=>!(g[0]===x&&g[1]===y&&g[2]===z));
 if(id===14)c.glows.push([x,y,z]);
 if(!OPAQ[id]){const ab=getB(x,y+1,z);if(ab===13||(ab>=16&&ab<=18))setB(x,y+1,z,0)}
 remeshAround(x,z);
}
/* streaming */
let lastPC=null,order=[];
function neighborsReady(cx,cz){for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(!chunks.has(key(cx+dx,cz+dz)))return false;return true}
function stream(ms){
 const pcx=Math.floor(P.x)>>4,pcz=Math.floor(P.z)>>4;
 if(!lastPC||lastPC[0]!==pcx||lastPC[1]!==pcz){
  lastPC=[pcx,pcz];order=[];
  for(let dx=-R-1;dx<=R+1;dx++)for(let dz=-R-1;dz<=R+1;dz++){const dd=dx*dx+dz*dz;if(dd<=(R+1)*(R+1))order.push([pcx+dx,pcz+dz,dd])}
  order.sort((a,b)=>a[2]-b[2]);
  for(const[k,c]of chunks){const dist=Math.max(Math.abs(c.cx-pcx),Math.abs(c.cz-pcz));if(dist>R+1&&c.meshed)disposeMesh(c);if(dist>R+4&&!c.mod)chunks.delete(k)}
 }
 const t0=performance.now();
 for(const[cx,cz,dd]of order){
  let c=chunks.get(key(cx,cz)),work=false;
  if(!c){chunks.set(key(cx,cz),genChunk(cx,cz));work=true}
  else if(!c.meshed&&dd<=R*R&&neighborsReady(cx,cz)){meshChunk(c);work=true}
  if(work&&performance.now()-t0>ms)break;
 }
}

/* ---------- audio ---------- */
let ac=null,master=null,nbuf=null,muted=false;
function initAudio(){
 if(ac){if(ac.state==='suspended')ac.resume();return}
 try{
  ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=muted?0:.7;master.connect(ac.destination);
  nbuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nbuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  const s=ac.createBufferSource();s.buffer=nbuf;s.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=360;
  const g=ac.createGain();g.gain.value=.05;s.connect(f);f.connect(g);g.connect(master);s.start();
  const lfo=ac.createOscillator();lfo.frequency.value=.11;const lg=ac.createGain();lg.gain.value=.03;lfo.connect(lg);lg.connect(g.gain);lfo.start();
 }catch(e){ac=null}
}
function nz(freq,q,dur,vol,type,delay){
 if(!ac)return;const t=ac.currentTime+(delay||0),s=ac.createBufferSource();s.buffer=nbuf;
 const f=ac.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q;
 const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*.8,dur+.05);
}
function tone(f0,f1,dur,vol,type,delay){
 if(!ac)return;const t=ac.currentTime+(delay||0),o=ac.createOscillator();o.type=type||'sine';
 o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
 const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02);
}
function prof(id){
 if(id===3||id===9||id===10||id===11||id===14)return{f:1900,q:1.2,w:0};
 if(id===5||id===12||id===13)return{f:720,q:1.4,w:1};
 if(id===4)return{f:3200,q:.7,w:0};
 return{f:430,q:.8,w:0};
}
function sfxBreak(id){initAudio();const p=prof(id);nz(p.f,p.q,.26,.55);if(p.w)tone(170,70,.13,.35,'triangle');else nz(p.f*.4,1,.12,.3,'lowpass')}
function sfxPlace(id){initAudio();const p=prof(id);tone(280,120,.1,.3,'sine');nz(p.f*.7,p.q,.09,.22)}
function sfxStep(id){if(!ac||id<=0||id===7)return;const p=prof(id);nz(p.f*.55,.9,.07,.15)}

/* ---------- state ---------- */
const P={x:0,y:60,z:0,vx:0,vy:0,vz:0,onGround:false,fly:false,sneak:false,sprint:false,yaw:0,pitch:0,eye:1.62};
const keys={};let locked=false,started=false,lmb=false,gtime=0,tod=.08,slot=0,wLatch=false,lastW=-9,lastSp=-9,lastF=0;
let hit=null,mineCell=null,mineProg=0,stepDist=0,swing=0,ambT=3,fpsAcc=0,fpsN=0,fps=60,hudT=0,bobT=0,fovCur=75;
const ov=document.getElementById('ov'),hudEl=document.getElementById('hud'),hotEl=document.getElementById('hotbar'),bnameEl=document.getElementById('bname'),uwEl=document.getElementById('uw');

/* hotbar */
function thumb(id){
 const cv=document.createElement('canvas');cv.width=cv.height=32;const x=cv.getContext('2d');x.imageSmoothingEnabled=false;const t=TILES[id];
 const face=(tile,m,sh)=>{x.save();x.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);x.drawImage(atlasCanvas,(tile%8)*16,((tile/8)|0)*16,16,16,0,0,16,16);if(sh){x.fillStyle='rgba(0,0,0,'+sh+')';x.fillRect(0,0,16,16)}x.restore()};
 face(t[0],[14/16,7/16,-14/16,7/16,16,2],0);face(t[2],[14/16,7/16,0,14/16,2,9],.22);face(t[2],[14/16,-7/16,0,14/16,16,16],.42);
 return cv;
}
const slotEls=[];
HOT.forEach((id,i)=>{const d=document.createElement('div');d.className='slot';d.appendChild(thumb(id));const n=document.createElement('i');n.textContent=i+1;d.appendChild(n);hotEl.appendChild(d);slotEls.push(d)});
/* block geometry for viewmodel / ghost */
function cubeGeo(id){
 const p=[],u=[],c=[],ix=[];
 for(let f=0;f<6;f++){const fd=FD[f],tile=f===2?TILES[id][0]:f===3?TILES[id][1]:TILES[id][2],t=UVR[tile],b=p.length/3;
  for(let k=0;k<4;k++){const cc=fd.c[k];p.push(cc[0]-.5,cc[1]-.5,cc[2]-.5);c.push(fd.s,fd.s,fd.s)}
  u.push(t[0],t[1],t[2],t[1],t[2],t[3],t[0],t[3]);ix.push(b,b+1,b+2,b,b+2,b+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return g;
}
const geoCache={},cg=id=>geoCache[id]||(geoCache[id]=cubeGeo(id));
const handMat=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,depthTest:false});
const hand=new THREE.Mesh(cg(HOT[0]),handMat);hand.renderOrder=100;hand.scale.setScalar(.3);hand.frustumCulled=false;camera.add(hand);
const ghost=new THREE.Mesh(cg(HOT[0]),new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,transparent:true,opacity:.42,depthWrite:false}));
ghost.scale.setScalar(.96);ghost.visible=false;scene.add(ghost);
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0x000000}));hl.visible=false;scene.add(hl);
const hlFill=new THREE.Mesh(new THREE.BoxGeometry(1.004,1.004,1.004),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.1,depthWrite:false}));hlFill.visible=false;scene.add(hlFill);
const crack=new THREE.Mesh(new THREE.BoxGeometry(1.008,1.008,1.008),new THREE.MeshBasicMaterial({map:crackTex,transparent:true,depthWrite:false}));crack.visible=false;scene.add(crack);
let nameTimer=0;
function selectSlot(i){
 slot=(i+9)%9;slotEls.forEach((e,k)=>e.classList.toggle('sel',k===slot));
 hand.geometry=cg(HOT[slot]);ghost.geometry=cg(HOT[slot]);swing=Math.max(swing,.0);handDip=.25;
 bnameEl.textContent=NAMES[HOT[slot]];bnameEl.style.opacity=1;nameTimer=1.8;
}
let handDip=0;selectSlot(0);

/* ---------- physics ---------- */
function collides(x,y,z){
 const x0=Math.floor(x-.3),x1=Math.floor(x+.3-1e-6),z0=Math.floor(z-.3),z1=Math.floor(z+.3-1e-6),y0=Math.floor(y),y1=Math.floor(y+1.8-1e-6);
 for(let a=x0;a<=x1;a++)for(let c=z0;c<=z1;c++)for(let b=y0;b<=y1;b++){const v=getB(a,b,c);if(v===-1||SOL[v])return true}
 return false;
}
function moveAxis(ax,d){
 if(d===0)return false;
 const n=Math.ceil(Math.abs(d)/.15),st=d/n;
 for(let i=0;i<n;i++){
  P[ax]+=st;
  const bad=collides(P.x,P.y,P.z);
  const guard=!bad&&ax!=='y'&&P.sneak&&P.onGround&&!P.fly&&!collides(P.x,P.y-.12,P.z);
  if(bad||guard){
   P[ax]-=st;
   if(bad){let s=st;for(let k=0;k<7;k++){s/=2;P[ax]+=s;if(collides(P.x,P.y,P.z))P[ax]-=s}}
   return true;
  }
 }
 return false;
}
function raycast(ox,oy,oz,dx,dy,dz,maxD){
 let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);
 const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1;
 const tdx=dx!==0?Math.abs(1/dx):1e30,tdy=dy!==0?Math.abs(1/dy):1e30,tdz=dz!==0?Math.abs(1/dz):1e30;
 let tmx=dx!==0?(dx>0?x+1-ox:ox-x)*tdx:1e30,tmy=dy!==0?(dy>0?y+1-oy:oy-y)*tdy:1e30,tmz=dz!==0?(dz>0?z+1-oz:oz-z)*tdz:1e30;
 let nx=0,ny=0,nzz=0;
 for(let i=0;i<48;i++){
  if(i>0){if(y<0||y>=H+2)return null;const b=getB(x,y,z);if(b>0&&b!==7)return{x,y,z,nx,ny,nz:nzz,b}}
  if(tmx<tmy&&tmx<tmz){if(tmx>maxD)return null;x+=sx;tmx+=tdx;nx=-sx;ny=0;nzz=0}
  else if(tmy<tmz){if(tmy>maxD)return null;y+=sy;tmy+=tdy;nx=0;ny=-sy;nzz=0}
  else{if(tmz>maxD)return null;z+=sz;tmz+=tdz;nx=0;ny=0;nzz=-sz}
 }
 return null;
}
/* particles */
const pgeo=new THREE.BoxGeometry(1,1,1),pmats={},parts=[];
function burst(x,y,z,id){
 const col=avgCol[id]||[.5,.5,.5];
 const m=pmats[id]||(pmats[id]=new THREE.MeshBasicMaterial({color:new THREE.Color(col[0],col[1],col[2])}));
 for(let i=0;i<16;i++){
  const s=.07+Math.random()*.09,me=new THREE.Mesh(pgeo,m);me.scale.set(s,s,s);
  me.position.set(x+.15+Math.random()*.7,y+.15+Math.random()*.7,z+.15+Math.random()*.7);scene.add(me);
  parts.push({m:me,vx:(Math.random()-.5)*4,vy:Math.random()*4+1,vz:(Math.random()-.5)*4,l:.9+Math.random()*.7});
 }
 while(parts.length>220){const p=parts.shift();scene.remove(p.m)}
}
function breakBlock(h){
 if(h.b===9){tone(120,90,.1,.2,'square');return}
 burst(h.x,h.y,h.z,h.b);sfxBreak(h.b);setB(h.x,h.y,h.z,0);swing=.25;
}
function tryPlace(h){
 const x=h.x+h.nx,y=h.y+h.ny,z=h.z+h.nz;
 if(y<1||y>=H)return false;
 const cur=getB(x,y,z);if(!(cur===0||cur===7||(cur>=16&&cur<=18)))return false;
 if(P.x+.3>x&&P.x-.3<x+1&&P.y+1.8>y&&P.y<y+1&&P.z+.3>z&&P.z-.3<z+1)return false;
 const id=HOT[slot];setB(x,y,z,id);sfxPlace(id);swing=.25;return true;
}
function dirVec(){const cp=Math.cos(P.pitch);return[-Math.sin(P.yaw)*cp,Math.sin(P.pitch),-Math.cos(P.yaw)*cp]}

function update(dt){
 gtime+=dt;
 tod=(tod+dt/600)%1;
 const fx=(keys.KeyW?1:0)-(keys.KeyS?1:0),rx=(keys.KeyD?1:0)-(keys.KeyA?1:0);
 const inWater=getB(Math.floor(P.x),Math.floor(P.y+.4),Math.floor(P.z))===7;
 P.sneak=!!keys.KeyC&&!P.fly;
 P.sprint=(!!(keys.ShiftLeft||keys.ShiftRight)||wLatch)&&(fx!==0||rx!==0)&&!P.sneak&&!(P.fly&&false);
 if(!keys.KeyW)wLatch=false;
 let speed=P.fly?(P.sprint?17:11):P.sneak?1.4:P.sprint?7.2:4.4;if(inWater&&!P.fly)speed*=.55;
 const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
 let wx=-sy*fx+cy*rx,wz=-cy*fx-sy*rx;const len=Math.hypot(wx,wz);if(len>0){wx=wx/len*speed;wz=wz/len*speed}
 const k=1-Math.exp(-dt*(P.onGround||P.fly?16:inWater?6:3.5));
 P.vx+=(wx-P.vx)*k;P.vz+=(wz-P.vz)*k;
 if(P.fly){
  const tv=keys.Space?8:(keys.KeyC||keys.ShiftLeft||keys.ShiftRight)?-8:0;P.vy+=(tv-P.vy)*(1-Math.exp(-dt*10));
 }else if(inWater){
  P.vy-=10*dt;if(P.vy<-2.6)P.vy=-2.6;if(keys.Space)P.vy=Math.max(P.vy,3.4);
 }else{
  P.vy-=32*dt;if(P.vy<-55)P.vy=-55;
  if(keys.Space&&P.onGround){P.vy=8.9;P.onGround=false}
 }
 P.onGround=false;
 moveAxis('x',P.vx*dt)&&(P.vx=0);
 moveAxis('z',P.vz*dt)&&(P.vz=0);
 const dy=P.vy*dt;
 if(moveAxis('y',dy)){if(dy<0)P.onGround=true;P.vy=0}
 if(P.y<-20){P.y=spawnY;P.x=spawnX;P.z=spawnZ;P.vy=0}
 /* camera */
 const eyeT=P.sneak?1.32:1.62;P.eye+=(eyeT-P.eye)*(1-Math.exp(-dt*14));
 const moving=Math.hypot(P.vx,P.vz)>.5&&P.onGround;
 if(moving)bobT+=dt*(P.sprint?12:8);
 const bob=moving?Math.sin(bobT)*.025:0;
 camera.position.set(P.x,P.y+P.eye+bob,P.z);camera.rotation.y=P.yaw;camera.rotation.x=P.pitch;
 const fovT=P.sprint&&(P.vx*P.vx+P.vz*P.vz>9)?85:75;fovCur+=(fovT-fovCur)*(1-Math.exp(-dt*7));
 if(Math.abs(camera.fov-fovCur)>.01){camera.fov=fovCur;camera.updateProjectionMatrix()}
 /* target */
 const dv=dirVec(),ex=camera.position.x,ey=camera.position.y,ez=camera.position.z;
 hit=raycast(ex,ey,ez,dv[0],dv[1],dv[2],5.2);
 if(hit){
  hl.visible=hlFill.visible=true;hl.position.set(hit.x+.5,hit.y+.5,hit.z+.5);hlFill.position.copy(hl.position);
  const px=hit.x+hit.nx,py=hit.y+hit.ny,pz=hit.z+hit.nz,cur=getB(px,py,pz);
  const ok=py>=1&&py<H&&(cur===0||cur===7||(cur>=16&&cur<=18))&&!(P.x+.3>px&&P.x-.3<px+1&&P.y+1.8>py&&P.y<py+1&&P.z+.3>pz&&P.z-.3<pz+1);
  ghost.visible=ok;if(ok)ghost.position.set(px+.5,py+.5,pz+.5);
 }else{hl.visible=hlFill.visible=ghost.visible=false}
 /* held mining */
 if(lmb&&hit){
  if(!mineCell||mineCell[0]!==hit.x||mineCell[1]!==hit.y||mineCell[2]!==hit.z){mineCell=[hit.x,hit.y,hit.z];mineProg=0}
  else{mineProg+=dt;if(mineProg>=.3){breakBlock(hit);mineProg=0;mineCell=null}}
 }else{mineCell=null;mineProg=0}
 if(mineCell&&mineProg>0&&hit){crack.visible=true;crack.position.set(hit.x+.5,hit.y+.5,hit.z+.5);crackTex.offset.x=Math.min(4,Math.floor(mineProg/.3*5))*.2}else crack.visible=false;
 /* viewmodel */
 swing=Math.max(0,swing-dt);handDip=Math.max(0,handDip-dt*1.6);
 hand.position.set(.42,-.4-handDip*.4+(moving?Math.sin(bobT*2)*.012:0),-.75+(swing>0?-Math.sin(swing/.25*Math.PI)*.12:0));
 hand.rotation.set(.1+(swing>0?Math.sin(swing/.25*Math.PI)*.5:0),-.55,0);
 /* footsteps */
 if(moving){stepDist+=Math.hypot(P.vx,P.vz)*dt;if(stepDist>(P.sprint?2.8:2.2)){stepDist=0;sfxStep(getB(Math.floor(P.x),Math.floor(P.y-.2),Math.floor(P.z)))}}
 /* particles */
 for(let i=parts.length-1;i>=0;i--){
  const p=parts[i];p.l-=dt;
  if(p.l<=0){scene.remove(p.m);parts.splice(i,1);continue}
  p.vy-=22*dt;const q=p.m.position;
  q.x+=p.vx*dt;q.z+=p.vz*dt;
  const ny=q.y+p.vy*dt;if(SOL[getB(Math.floor(q.x),Math.floor(ny),Math.floor(q.z))]===1){p.vy=0;p.vx*=.6;p.vz*=.6}else q.y=ny;
  if(p.l<.25){const s=Math.max(.01,p.m.scale.x*.9);p.m.scale.set(s,s,s)}
 }
 if(nameTimer>0){nameTimer-=dt;if(nameTimer<=0)bnameEl.style.opacity=0}
 /* ambient */
 ambT-=dt;
 if(ambT<=0&&ac){
  ambT=4+Math.random()*7;const sy2=U.uSun.value.y,under=getB(Math.floor(P.x),Math.floor(P.y+2),Math.floor(P.z))>0&&false;
  if(sy2>.1&&!under){const n=2+(Math.random()*3|0);for(let i=0;i<n;i++)tone(2600+Math.random()*800,3800+Math.random()*600,.09,.045,'sine',i*.13)}
  else if(sy2<-.1){for(let i=0;i<5;i++)tone(4300,4500,.035,.02,'square',i*.07)}
 }
}

/* sky / time */
const dayH=new THREE.Color(.72,.84,.96),nightH=new THREE.Color(.035,.045,.1),warmH=new THREE.Color(.98,.55,.3),dayT=new THREE.Color(.28,.5,.92),nightT=new THREE.Color(.008,.012,.04),duskT=new THREE.Color(.35,.3,.55),uwC=new THREE.Color(.08,.22,.45);
function updateSky(uw){
 const a=tod*Math.PI*2;U.uSun.value.set(Math.cos(a)*.92,Math.sin(a),.38).normalize();
 const sy=U.uSun.value.y,day=ss(-.12,.28,sy),dusk=Math.exp(-Math.pow(sy/.2,2));
 U.uFogC.value.copy(nightH).lerp(dayH,day).lerp(warmH,dusk*.7);
 U.uTop.value.copy(nightT).lerp(dayT,day).lerp(duskT,dusk*.35);
 U.uDay.value=ss(-.15,.3,sy);U.uNight.value=1-day;
 if(uw){U.uFogC.value.copy(uwC).multiplyScalar(.3+.7*U.uDay.value);U.uFogN.value=1;U.uFogF.value=26}
 else{U.uFogN.value=R*16*.42;U.uFogF.value=R*16-8}
 renderer.setClearColor(U.uFogC.value);
}

/* ---------- input ---------- */
function setOverlay(){
 ov.style.display=locked?'none':'flex';
 document.getElementById('go').textContent=started?'Paused - click to resume':'Click to play';
}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;if(!locked){for(const k in keys)keys[k]=false;lmb=false;wLatch=false}setOverlay()});
document.addEventListener('pointerlockerror',()=>{});
ov.addEventListener('click',()=>{if(!ready)return;initAudio();started=true;try{const r=renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}});
document.addEventListener('mousemove',e=>{
 if(!locked)return;
 const dx=clamp(e.movementX||0,-250,250),dy=clamp(e.movementY||0,-250,250);
 P.yaw-=dx*.0022;P.pitch=clamp(P.pitch-dy*.0022,-Math.PI/2+.01,Math.PI/2-.01);
});
document.addEventListener('mousedown',e=>{
 if(!locked)return;e.preventDefault();initAudio();
 if(e.button===0){lmb=true;if(hit){breakBlock(hit);mineCell=null;mineProg=0}else swing=.25}
 else if(e.button===2){if(hit)tryPlace(hit)}
});
document.addEventListener('mouseup',e=>{if(e.button===0){lmb=false;mineCell=null;mineProg=0}});
document.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{e.preventDefault();if(locked)selectSlot(slot+(e.deltaY>0?1:-1))},{passive:false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;lmb=false});
addEventListener('keydown',e=>{
 if(e.code==='Space'||e.code.startsWith('Arrow')||e.code==='Tab')e.preventDefault();
 if(!locked)return;
 keys[e.code]=true;if(e.repeat)return;
 const now=performance.now()/1000;
 if(e.code==='KeyW'){if(now-lastW<.3)wLatch=true;lastW=now}
 if(e.code==='Space'){if(now-lastSp<.3){P.fly=!P.fly;P.vy=0}lastSp=now}
 if(e.code==='KeyF'){P.fly=!P.fly;P.vy=0}
 if(e.code==='KeyT'){tod=(tod+.125)%1}
 if(e.code==='KeyM'){muted=!muted;if(master)master.gain.value=muted?0:.7}
 if(/^Digit[1-9]$/.test(e.code))selectSlot(+e.code[5]-1);
});
addEventListener('keyup',e=>{keys[e.code]=false});
document.addEventListener('visibilitychange',()=>{last=performance.now()});

/* ---------- init ---------- */
let ready=false,spawnX=0,spawnY=60,spawnZ=0,last=performance.now();
function findSpawn(){
 for(let r=0;r<600;r+=6){
  const steps=Math.max(1,Math.floor(r/6)*2);
  for(let s=0;s<steps;s++){
   const a=s/steps*Math.PI*2,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r),h=terrain(x,z);
   if(h<SEA+3||h>44)continue;
   const cx=x>>4,cz=z>>4;if(!chunks.has(key(cx,cz)))chunks.set(key(cx,cz),genChunk(cx,cz));
   let y=H-1;while(y>0&&(getB(x,y,z)===0||getB(x,y,z)>=16&&getB(x,y,z)<=18||getB(x,y,z)===7))y--;
   const b=getB(x,y,z);
   if((b===1||b===4||b===8)&&getB(x,y+1,z)<=0+0||((b===1||b===4||b===8)&&(getB(x,y+1,z)===0||getB(x,y+1,z)>=16))){if(getB(x,y+2,z)===0&&getB(x,y+3,z)===0){spawnX=x+.5;spawnY=y+1.001;spawnZ=z+.5;return}}
  }
 }
 spawnX=.5;spawnZ=.5;spawnY=H-6;
}
function init(){
 findSpawn();P.x=spawnX;P.y=spawnY;P.z=spawnZ;P.yaw=Math.PI*.25;
 stream(1e9);stream(1e9);
 let guard=0;while(collides(P.x,P.y,P.z)&&guard++<30)P.y+=1;
 ready=true;
 document.getElementById('sub').textContent='Seed '+WSEED+'  (change with ?seed=NUMBER)';
 setOverlay();
 requestAnimationFrame(frame);
}
function frame(now){
 requestAnimationFrame(frame);
 let dt=(now-last)/1000;last=now;if(!(dt>0))dt=0;dt=Math.min(dt,.05);
 if(locked&&started)update(dt);
 stream(locked?3:8);
 camera.position.set(P.x,P.y+P.eye,P.z);
 const uw=getB(Math.floor(camera.position.x),Math.floor(camera.position.y),Math.floor(camera.position.z))===7;
 uwEl.style.display=uw?'block':'none';
 U.uTime.value=gtime;updateSky(uw);
 sky.position.copy(camera.position);clouds.position.set(camera.position.x,112,camera.position.z);
 renderer.render(scene,camera);
 fpsAcc+=dt||.0167;fpsN++;
 if(fpsAcc>=.5){fps=Math.round(fpsN/fpsAcc);fpsAcc=0;fpsN=0}
 hudT+=1;if(hudT%6===0){
  terrain(P.x,P.z);const hrs=((tod*24+6)%24),hh=Math.floor(hrs),mm=Math.floor((hrs-hh)*60);
  hudEl.textContent='FPS '+fps+'\nXYZ '+Math.floor(P.x)+' '+Math.floor(P.y)+' '+Math.floor(P.z)+'\nSeed '+WSEED+'\nBiome '+BNAME[biomeOf()]+'\nTime '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+(P.fly?'  [FLY]':'')+(muted?'  [MUTED]':'');
 }
}
setTimeout(init,60);
</script>
</body>
</html>
```
