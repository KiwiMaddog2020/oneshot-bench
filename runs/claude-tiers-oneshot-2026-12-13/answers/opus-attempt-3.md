```html
<!DOCTYPE html>
<!--
VOXELBENCH: single-file Minecraft-style voxel sandbox (three.js r128 from cdnjs, everything else procedural)
Extra features beyond the checklist:
- Gradient sky dome with sun glow at dusk/dawn; fog always matches the horizon colour
- Sky light from the heightmap: shade under overhangs and trees, dark cave interiors, glowstone block light (warm) at night
- Tree line: high mountains have bare rock and no trees, and a snow line with a little noise in its height
- Rivers wind through the land into lakes and oceans; dry gorges where they cut into mountain flanks
- Blocky drifting clouds, rotating star field, moon opposite the sun
- Procedural WebAudio: per-material break/place/footstep sounds, splash, wind that grows with altitude, birds by day, crickets by night (M mutes ambient)
- Held-block viewmodel with walk bob and swing; ghost placement preview; middle-click picks a block
- Breaking a block next to water lets the water flow into the hole
- Glass, bricks, glowstone, planks and cobblestone to build with
-->
<html lang="en"><head><meta charset="utf-8"><title>VoxelBench</title>
<script>const SEED = 1337;</script>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:system-ui,Segoe UI,Arial,sans-serif;user-select:none}
canvas{display:block}
#hud{position:fixed;left:8px;top:8px;color:#fff;font:13px/1.35 monospace;text-shadow:1px 1px 0 #000,0 0 3px #000;white-space:pre;pointer-events:none}
#cross{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none}
#cross:before,#cross:after{content:"";position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.75)}
#cross:before{left:-9px;top:-1px;width:18px;height:2px}
#cross:after{left:-1px;top:-9px;width:2px;height:18px}
#hotbar{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:4px;padding:4px;background:rgba(0,0,0,.45);border:2px solid rgba(0,0,0,.6);border-radius:4px;pointer-events:none}
.slot{position:relative;width:44px;height:44px;border:2px solid rgba(255,255,255,.25);background:rgba(60,60,60,.5);box-sizing:border-box}
.slot.sel{border:3px solid #fff;box-shadow:0 0 6px #fff}
.slot canvas{position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated}
.slot span{position:absolute;left:3px;top:1px;color:#fff;font:10px monospace;text-shadow:1px 1px 0 #000}
#bname{position:fixed;left:50%;bottom:66px;transform:translateX(-50%);color:#fff;font:14px monospace;text-shadow:1px 1px 0 #000;transition:opacity .5s;pointer-events:none}
#uw{position:fixed;inset:0;background:rgba(20,70,160,.38);display:none;pointer-events:none}
#menu{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,15,25,.55);cursor:pointer}
.panel{background:rgba(15,20,30,.88);color:#eee;padding:22px 30px;border-radius:10px;border:1px solid #567;max-width:560px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.panel h1{margin:0 0 4px;font-size:30px;letter-spacing:2px}.panel h1 span{color:#7c4}
.panel .go{font-size:18px;color:#ffd75e;margin:8px 0 14px}
.keys{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;font-size:14px}
.keys b{color:#9cf;font-family:monospace;white-space:nowrap}
.small{font-size:12px;color:#aab;margin-top:12px}
#help{position:fixed;right:10px;top:10px;display:none;pointer-events:none;transform:scale(.85);transform-origin:top right}
</style></head><body>
<div id="hud"></div><div id="cross"></div><div id="uw"></div>
<div id="hotbar"></div><div id="bname"></div>
<div id="menu"><div class="panel"><h1>VOXEL<span>BENCH</span></h1><div class="go" id="msub">Click anywhere to play</div><div class="keys" id="keys1"></div><div class="small">Seed <span id="mseed"></span>. Add ?seed=NUMBER to the URL to explore another world.</div></div></div>
<div id="help" class="panel"><div class="keys" id="keys2"></div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
function ss(a,b,x){let t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
// ---------- seed ----------
const qs=new URLSearchParams(location.search);
let WSEED=SEED;
if(qs.has('seed')){const s=qs.get('seed').trim();WSEED=/^-?\d+$/.test(s)?parseInt(s,10):[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);}
WSEED|=0;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const perm=new Uint8Array(512);{const r=mulberry32(WSEED);const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));const t=p[i];p[i]=p[j];p[j]=t;}for(let i=0;i<512;i++)perm[i]=p[i&255];}
const fade=t=>t*t*t*(t*(t*6-15)+10);
function g2(h,x,y){switch(h&7){case 0:return x+y;case 1:return -x+y;case 2:return x-y;case 3:return -x-y;case 4:return x;case 5:return -x;case 6:return y;default:return -y;}}
function perlin2(x,y){let X=Math.floor(x),Y=Math.floor(y);x-=X;y-=Y;X&=255;Y&=255;const u=fade(x),v=fade(y),a=perm[X]+Y,b=perm[X+1]+Y;
return lerp(lerp(g2(perm[a],x,y),g2(perm[b],x-1,y),u),lerp(g2(perm[a+1],x,y-1),g2(perm[b+1],x-1,y-1),u),v);}
function g3(h,x,y,z){h&=15;const u=h<8?x:y,v=h<4?y:(h===12||h===14?x:z);return((h&1)?-u:u)+((h&2)?-v:v);}
function perlin3(x,y,z){let X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;X&=255;Y&=255;Z&=255;const u=fade(x),v=fade(y),w=fade(z);
const A=perm[X]+Y,AA=perm[A]+Z,AB=perm[A+1]+Z,B=perm[X+1]+Y,BA=perm[B]+Z,BB=perm[B+1]+Z;
return lerp(lerp(lerp(g3(perm[AA],x,y,z),g3(perm[BA],x-1,y,z),u),lerp(g3(perm[AB],x,y-1,z),g3(perm[BB],x-1,y-1,z),u),v),
lerp(lerp(g3(perm[AA+1],x,y,z-1),g3(perm[BA+1],x-1,y,z-1),u),lerp(g3(perm[AB+1],x,y-1,z-1),g3(perm[BB+1],x-1,y-1,z-1),u),v),w);}
function fbm2(x,y,o){let s=0,a=1,f=1,n=0;for(let i=0;i<o;i++){s+=perlin2(x*f+i*31.7,y*f-i*17.3)*a;n+=a;a*=.5;f*=2;}return s/n;}
function hash2(x,z,s){let h=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul((s|0)+WSEED,1274126177);h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;h=Math.imul(h,2246822519);h^=h>>>13;return(h>>>0)/4294967296;}
function hash3(x,y,z,s){return hash2(x+Math.imul(y,198491317),z^Math.imul(y,6542989),s);}
// ---------- blocks ----------
const AIR=0,GRASS=1,DIRT=2,STONE=3,SAND=4,LOG=5,LEAVES=6,WATER=7,BEDROCK=8,SNOW=9,COAL=10,IRON=11,PLANKS=12,COBBLE=13,GLASS=14,SLOG=15,SLEAVES=16,CACTUS=17,RFLOWER=18,YFLOWER=19,TGRASS=20,GLOW=21,GRAVEL=22,GOLD=23,DIAMOND=24,BRICK=25;
const NAMES=['Air','Grass','Dirt','Stone','Sand','Oak Log','Oak Leaves','Water','Bedrock','Snowy Grass','Coal Ore','Iron Ore','Planks','Cobblestone','Glass','Spruce Log','Spruce Leaves','Cactus','Poppy','Dandelion','Tall Grass','Glowstone','Gravel','Gold Ore','Diamond Ore','Bricks'];
const BT=[null,[0,1,2],[2,2,2],[3,3,3],[4,4,4],[6,5,6],[7,7,7],[8,8,8],[9,9,9],[10,11,2],[12,12,12],[13,13,13],[14,14,14],[15,15,15],[16,16,16],[6,17,6],[18,18,18],[20,19,20],[21,21,21],[22,22,22],[23,23,23],[24,24,24],[25,25,25],[26,26,26],[27,27,27],[28,28,28]];
const NB=26,SOLID=new Uint8Array(NB),OPAQUE=new Uint8Array(NB),CROSS=new Uint8Array(NB),SELF=new Uint8Array(NB);
for(let i=1;i<NB;i++){SOLID[i]=1;OPAQUE[i]=1;}
[WATER,RFLOWER,YFLOWER,TGRASS].forEach(i=>SOLID[i]=0);
[WATER,LEAVES,SLEAVES,GLASS,RFLOWER,YFLOWER,TGRASS].forEach(i=>OPAQUE[i]=0);
[RFLOWER,YFLOWER,TGRASS].forEach(i=>CROSS[i]=1);
[LEAVES,SLEAVES,GLASS].forEach(i=>SELF[i]=1);
// ---------- texture atlas ----------
const ATL=document.createElement('canvas');ATL.width=256;ATL.height=32;
const AVG=[];
(function(){const g=ATL.getContext('2d'),img=g.createImageData(256,32),D=img.data,tr=mulberry32(777);
const v=a=>1-a+tr()*a*2;
function tile(i,f){const ox=(i%16)*16,oy=(i>>4)*16;let r=0,gg=0,b=0,n=0;for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=f(x,y),k=((oy+y)*256+ox+x)*4;D[k]=clamp(c[0],0,255);D[k+1]=clamp(c[1],0,255);D[k+2]=clamp(c[2],0,255);D[k+3]=c.length>3?c[3]:255;if(D[k+3]>128){r+=D[k];gg+=D[k+1];b+=D[k+2];n++;}}AVG[i]=n?[r/n/255,gg/n/255,b/n/255]:[1,1,1];}
const dirt=()=>{let s=v(.15);if(tr()<.12)s*=.72;return[134*s,96*s,67*s];};
const stone=()=>{let s=.82+tr()*.26;if(tr()<.07)s*=.78;return[126*s,126*s,128*s];};
const ore=(cl)=>{const pts=[];for(let i=0;i<5;i++)pts.push([2+tr()*12,2+tr()*12]);return(x,y)=>{for(const p of pts){const dx=x-p[0],dy=y-p[1];if(dx*dx+dy*dy<2.2){const s=.8+tr()*.35;return[cl[0]*s,cl[1]*s,cl[2]*s];}}return stone();};};
tile(0,()=>{const s=v(.16);return[200*s,232*s,170*s];});
const fr=[];for(let x=0;x<16;x++)fr.push(3+Math.floor(tr()*3));
tile(1,(x,y)=>{if(y<fr[x]){const s=v(.14);return[96*s,156*s,58*s];}return dirt();});
tile(2,dirt);tile(3,stone);
tile(4,()=>{const s=v(.07);return[222*s,208*s,160*s];});
tile(5,(x)=>{const s=v(.1)*((x*7)%5===0?.72:1);return[106*s,82*s,50*s];});
tile(6,(x,y)=>{const r=Math.hypot(x-7.5,y-7.5);if(r>6.6){const s=v(.1);return[96*s,74*s,46*s];}const s=(Math.floor(r*1.25)%2?.86:1)*v(.05);return[180*s,146*s,94*s];});
tile(7,()=>{const s=v(.22);return tr()<.13?[0,0,0,0]:[160*s,205*s,130*s];});
tile(8,(x,y)=>{const s=v(.06)*((y+(x>>2))%5===0?1.12:1);return[62*s,112*s,215*s];});
tile(9,()=>{const g0=40+tr()*95;return[g0,g0,g0];});
tile(10,()=>{const s=v(.03);return[240*s,246*s,255*s];});
const sf=[];for(let x=0;x<16;x++)sf.push(3+Math.floor(tr()*3));
tile(11,(x,y)=>y<sf[x]?[240,246,255].map(c=>c*v(.03)):dirt());
tile(12,ore([28,28,30]));tile(13,ore([214,172,140]));
tile(14,(x,y)=>{let s=(.9+tr()*.12)*(y%4===3?.7:1)*(x===((y>>2)*5+3)%16?.75:1);return[172*s,136*s,86*s];});
{const pts=[];for(let i=0;i<8;i++)pts.push([tr()*16,tr()*16]);tile(15,(x,y)=>{let d1=99,d2=99,id=0;for(let i=0;i<8;i++)for(let ox=-16;ox<=16;ox+=16)for(let oy=-16;oy<=16;oy+=16){const d=Math.hypot(x+.5-pts[i][0]-ox,y+.5-pts[i][1]-oy);if(d<d1){d2=d1;d1=d;id=i;}else if(d<d2)d2=d;}if(d2-d1<1.1){const s=v(.1);return[78*s,78*s,80*s];}const s=(.85+(id%4)*.07)*v(.08);return[128*s,128*s,130*s];});}
tile(16,(x,y)=>(x===0||y===0||x===15||y===15)?[215,238,248,255]:((x-y===4||x-y===5)&&x>5&&x<13)?[245,250,255,200]:[0,0,0,0]);
tile(17,(x)=>{const s=v(.1)*((x*5)%4===0?.72:1);return[70*s,50*s,30*s];});
tile(18,()=>{const s=v(.2);return tr()<.1?[0,0,0,0]:[150*s,190*s,150*s];});
tile(19,(x,y)=>{if(tr()<.04)return[225,220,180];const s=v(.08)*(x%4===0?.75:1);return[66*s,138*s,48*s];});
tile(20,(x,y)=>{const e=x===0||y===0||x===15||y===15;const s=v(.06)*(e?.7:1);return[92*s,160*s,70*s];});
const flower=(pc,cc)=>(x,y)=>{const r=Math.hypot(x-7.5,y-4.5);if(r<1.2)return cc;if(r<3.3)return pc.map(c=>c*v(.1));if((x===7||x===8)&&y>=7)return[60,140,40];if(y===11&&(x===9||x===10))return[70,150,45];return[0,0,0,0];};
tile(21,flower([225,40,40],[250,220,60]));tile(22,flower([250,222,50],[230,150,30]));
const gh=[];for(let x=0;x<16;x++)gh.push(tr()<.75?5+Math.floor(tr()*10):0);
tile(23,(x,y)=>15-y<gh[x]?[190*v(.12),225*v(.08),160*v(.1)]:[0,0,0,0]);
tile(24,()=>{const s=.72+tr()*.38;return tr()<.15?[255,240,190]:[252*s,200*s,105*s];});
tile(25,()=>{const g0=.55+tr()*.6;return[132*g0,124*g0,118*g0];});
tile(26,ore([250,215,70]));tile(27,ore([100,236,226]));
tile(28,(x,y)=>{const row=y>>2;if(y%4===3||x===((row%2)?3:11))return[188,180,170];const s=v(.1);return[158*s,68*s,52*s];});
g.putImageData(img,0,0);})();
const atlasTex=new THREE.CanvasTexture(ATL);atlasTex.magFilter=THREE.NearestFilter;atlasTex.minFilter=THREE.NearestFilter;atlasTex.generateMipmaps=false;
function tileUV(t,u,v){const e=.012,tx=t%16,ty=t>>4;return[(tx+e+u*(1-2*e))/16,1-(ty+1)*.5+(e+v*(1-2*e))*.5];}
// ---------- world gen ----------
const CS=16,H=128,SEA=44,RD=7;
const PLAINS=0,DESERT=1,FOREST=2,SNOWY=3,BNAMES=['Plains','Desert','Forest','Snowy Taiga'];
function climate(x,z){return[perlin2(x*.0032+11.3,z*.0032-7.1)*1.45,perlin2(x*.0032-31.7,z*.0032+19.9)*1.45];}
function colInfo(x,z){
 const [t,hu]=climate(x,z);
 const cont=fbm2(x*.0021,z*.0021,3)*1.35;
 const m=ss(-.12,-.45,t),des=ss(.1,.3,t)*ss(.08,-.1,hu),forest=ss(0,.25,hu)*(1-m)*(1-des),land=ss(-.3,.05,cont);
 const amp=(5+8*forest+20*m)*(1-.6*des);
 let h=SEA+4+cont*22+fbm2(x*.011,z*.011,3)*amp*(.4+.6*land);
 const rg=1-Math.abs(perlin2(x*.0075+50.5,z*.0075-50.5));h+=rg*rg*rg*36*m*land;
 h+=perlin2(x*.07+3.3,z*.07+7.7)*1.3;
 const rv=Math.abs(perlin2(x*.0042-90.1,z*.0042+40.3));let river=0;
 if(rv<.05&&h>SEA-3){river=ss(.05,.018,rv)*(1-ss(.3,.7,m));if(river>0)h=lerp(h,SEA-3,river);}
 h=Math.round(clamp(h,6,H-12));
 const b=t<-.22?SNOWY:(t>.14&&hu<.06)?DESERT:hu>.1?FOREST:PLAINS;
 return{h,b,t,hu,m,river};
}
const snowLine=(x,z)=>SEA+36+Math.round(perlin2(x*.03,z*.03)*4);
function isCave(x,y,z){const a=perlin3(x*.045,y*.07,z*.045);if(a>.11||a<-.11)return false;const b=perlin3(x*.045+71.3,y*.07+13.1,z*.045+33.7);return a*a+b*b<.011;}
function oreAt(x,y,z,h){const c=hash3(x>>1,y>>1,z>>1,3);if(hash3(x,y,z,4)<.55){if(c<.035&&y<h-4&&y>10)return COAL;if(c<.055&&y<SEA-4)return IRON;if(c<.062&&y<26)return GOLD;if(c<.066&&y<14)return DIAMOND;}return STONE;}
function grassTint(x,z){const [t,h]=climate(x,z);let r=.52,g=.8,b=.34;const dry=ss(.05,.4,t)*ss(.25,-.15,h);r=lerp(r,.8,dry);g=lerp(g,.74,dry);b=lerp(b,.36,dry);const cold=ss(-.05,-.4,t);r=lerp(r,.46,cold);g=lerp(g,.66,cold);b=lerp(b,.56,cold);const lush=ss(.05,.45,h)*(1-cold);r=lerp(r,.34,lush);g=lerp(g,.72,lush);b=lerp(b,.26,lush);return[r,g,b];}
const chunks=new Map();const key=(cx,cz)=>cx*1000003+cz;
function genChunk(cx,cz){
 const d=new Uint8Array(CS*CS*H),ox=cx*CS,oz=cz*CS,info=new Array(256);
 const I=(x,y,z)=>(y*CS+z)*CS+x;
 const put=(x,y,z,id,soft)=>{if(x<0||x>=CS||z<0||z>=CS||y<0||y>=H)return;const i=I(x,y,z);if(soft&&d[i]!==AIR)return;d[i]=id;};
 for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){
  const wx=ox+x,wz=oz+z,ci=colInfo(wx,wz),h=ci.h;info[z*CS+x]=ci;
  const sl=snowLine(wx,wz);let top,fill,depth=3;
  if(h<=SEA+1){top=h<SEA-6?GRAVEL:SAND;fill=SAND;}
  else if(h>=sl||ci.b===SNOWY){top=SNOW;fill=DIRT;}
  else if(ci.m>.5&&h>SEA+24){top=STONE;fill=STONE;}
  else if(ci.b===DESERT){top=SAND;fill=SAND;depth=5;}
  else{top=GRASS;fill=DIRT;}
  const carve=h>=SEA+3;
  for(let y=0;y<=h;y++){
   let v;
   if(y===0||(y<3&&hash3(wx,y,wz,1)<.5))v=BEDROCK;else if(y===h)v=top;else if(y>h-1-depth)v=fill;else v=STONE;
   if(v!==BEDROCK&&y>3&&(carve||y<h-5)&&isCave(wx,y,wz))v=AIR;else if(v===STONE)v=oreAt(wx,y,wz,h);
   d[I(x,y,z)]=v;
  }
  for(let y=h+1;y<=SEA;y++)d[I(x,y,z)]=WATER;
  if(ci.m>.55&&h>SEA+12&&h<sl)for(let y=h+1;y<h+11&&y<H;y++)if(perlin3(wx*.06,y*.09,wz*.06)>.3+(y-h)*.022)d[I(x,y,z)]=STONE;
 }
 for(let z=-3;z<CS+3;z++)for(let x=-3;x<CS+3;x++){
  const wx=ox+x,wz=oz+z,r=hash2(wx,wz,7);if(r>.07)continue;
  const ci=(x>=0&&x<CS&&z>=0&&z<CS)?info[z*CS+x]:colInfo(wx,wz);
  const dens=ci.b===FOREST?.07:ci.b===PLAINS?.007:ci.b===SNOWY?.03:0;if(r>=dens)continue;
  const h=ci.h;if(h<=SEA+1||ci.m>.55||ci.river>.2||(ci.m>.5&&h>SEA+24)||h>=snowLine(wx,wz)-2)continue;
  if(h>=SEA+3&&(isCave(wx,h,wz)||isCave(wx,h-1,wz)))continue;
  const r2=hash2(wx,wz,8);
  if(!(ci.b===SNOWY||ci.t<-.12)){
   const th=4+Math.floor(r2*3);for(let y=1;y<=th;y++)put(x,h+y,z,LOG,false);
   for(let dy=th-2;dy<=th+1;dy++){const rr=dy>=th?1:2;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(Math.abs(dx)===rr&&Math.abs(dz)===rr&&(dy===th+1||hash3(wx+dx,h+dy,wz+dz,9)<.5))continue;put(x+dx,h+dy,z+dz,LEAVES,true);}}
  }else{
   const th=6+Math.floor(r2*4);for(let y=1;y<=th;y++)put(x,h+y,z,SLOG,false);put(x,h+th+1,z,SLEAVES,true);
   for(let k=1;k<=th-2;k++){const y=h+th+1-k,rr=k%2?Math.min(1+(k>>1),3):Math.max(1,k>>1);for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++)if(Math.abs(dx)+Math.abs(dz)<=rr+(rr>1?1:0))put(x+dx,y,z+dz,SLEAVES,true);}
  }
 }
 for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){
  const ci=info[z*CS+x],h=ci.h;if(h+3>=H)continue;const wx=ox+x,wz=oz+z,i0=I(x,h,z),i1=I(x,h+1,z);if(d[i1]!==AIR)continue;const r=hash2(wx,wz,11);
  if(d[i0]===GRASS&&(ci.b===PLAINS||ci.b===FOREST)){if(r<.025)d[i1]=hash2(wx,wz,12)<.5?RFLOWER:YFLOWER;else if(r<(ci.b===PLAINS?.16:.08))d[i1]=TGRASS;}
  else if(d[i0]===SAND&&ci.b===DESERT&&h>SEA+1&&r<.006){const ch=1+Math.floor(hash2(wx,wz,13)*3);for(let k=1;k<=ch;k++)if(d[I(x,h+k,z)]===AIR)d[I(x,h+k,z)]=CACTUS;}
 }
 const top=new Int16Array(256);let maxY=0;
 for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){let t=-1,first=true;for(let y=H-1;y>=0;y--){const v=d[I(x,y,z)];if(v&&first){first=false;if(y>maxY)maxY=y;}if(OPAQUE[v]){t=y;break;}}top[z*CS+x]=t;}
 return{cx,cz,d,top,maxY,lights:[],shown:false,mesh:null,wmesh:null};
}
let lastC=null;
function getChunk(cx,cz){if(lastC&&lastC.cx===cx&&lastC.cz===cz)return lastC;let c=chunks.get(key(cx,cz));if(!c){c=genChunk(cx,cz);chunks.set(key(cx,cz),c);}lastC=c;return c;}
function getBlock(x,y,z){if(y<0)return BEDROCK;if(y>=H)return AIR;return getChunk(x>>4,z>>4).d[(y*CS+(z&15))*CS+(x&15)];}
function getTop(x,z){return getChunk(x>>4,z>>4).top[(z&15)*CS+(x&15)];}
// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.autoClear=false;
document.body.insertBefore(renderer.domElement,document.body.firstChild);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x9ec8ff,150,420);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.05,1000);camera.rotation.order='YXZ';
const vmScene=new THREE.Scene(),vmCam=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.01,10);
const FOGN=(RD*16)*.45,FOGF=(RD-.6)*16;
const U={map:{value:atlasTex},uDay:{value:1},uSkyTint:{value:new THREE.Color(1,1,1)},uFog:{value:new THREE.Color()},uNear:{value:FOGN},uFar:{value:FOGF},uTime:{value:0}};
const VS=`attribute vec3 aCol;attribute vec2 aL;uniform float uTime;uniform float uWater;varying vec2 vUv;varying vec3 vCol;varying vec2 vL;varying float vDist;varying vec3 vW;
void main(){vec4 wp=modelMatrix*vec4(position,1.0);if(uWater>0.5&&fract(position.y)>0.8){wp.y+=sin(wp.x*1.3+uTime*1.8)*0.045+cos(wp.z*1.1+uTime*1.4)*0.045-0.03;}
vW=wp.xyz;vec4 mv=viewMatrix*wp;vDist=length(mv.xyz);vUv=uv;vCol=aCol;vL=aL;gl_Position=projectionMatrix*mv;}`;
const FS=`uniform sampler2D map;uniform float uDay;uniform vec3 uSkyTint;uniform vec3 uFog;uniform float uNear;uniform float uFar;uniform float uWater;uniform float uTime;
varying vec2 vUv;varying vec3 vCol;varying vec2 vL;varying float vDist;varying vec3 vW;
void main(){vec4 t=texture2D(map,vUv);if(uWater<0.5&&t.a<0.5)discard;
vec3 light=max(uSkyTint*(uDay*vL.x),vec3(1.0,0.8,0.55)*vL.y*1.1);light=max(light,vec3(0.035));
vec3 c=t.rgb*vCol*light;float a=1.0;
if(uWater>0.5){float w=sin(vW.x*2.1+uTime*2.0)*sin(vW.z*1.7-uTime*1.6);c*=0.9+0.14*w;c+=uSkyTint*uDay*0.07*max(w,0.0);a=0.72;}
gl_FragColor=vec4(mix(c,uFog,smoothstep(uNear,uFar,vDist)),a);}`;
const matO=new THREE.ShaderMaterial({uniforms:{...U,uWater:{value:0}},vertexShader:VS,fragmentShader:FS});
const matW=new THREE.ShaderMaterial({uniforms:{...U,uWater:{value:1}},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,side:THREE.DoubleSide});
const matVM=new THREE.ShaderMaterial({uniforms:{map:U.map,uDay:U.uDay,uSkyTint:U.uSkyTint,uFog:{value:new THREE.Color()},uNear:{value:1e4},uFar:{value:2e4},uTime:U.uTime,uWater:{value:0}},vertexShader:VS,fragmentShader:FS});
// ---------- meshing ----------
const FACES=[
 {n:[-1,0,0],c:[[0,1,0],[0,0,0],[0,1,1],[0,0,1]],uv:[[0,1],[0,0],[1,1],[1,0]],s:.66},
 {n:[1,0,0],c:[[1,1,1],[1,0,1],[1,1,0],[1,0,0]],uv:[[0,1],[0,0],[1,1],[1,0]],s:.76},
 {n:[0,-1,0],c:[[1,0,1],[0,0,1],[1,0,0],[0,0,0]],uv:[[1,0],[0,0],[1,1],[0,1]],s:.5},
 {n:[0,1,0],c:[[0,1,1],[1,1,1],[0,1,0],[1,1,0]],uv:[[1,1],[0,1],[1,0],[0,0]],s:1},
 {n:[0,0,-1],c:[[1,0,0],[0,0,0],[1,1,0],[0,1,0]],uv:[[0,0],[1,0],[0,1],[1,1]],s:.84},
 {n:[0,0,1],c:[[0,0,1],[1,0,1],[0,1,1],[1,1,1]],uv:[[0,0],[1,0],[0,1],[1,1]],s:.92}];
const FACE_AO=FACES.map(F=>{const a=F.n[0]?0:F.n[1]?1:2,ax=[0,1,2].filter(i=>i!==a);return F.c.map(c=>{const s1=[0,0,0],s2=[0,0,0];s1[ax[0]]=c[ax[0]]?1:-1;s2[ax[1]]=c[ax[1]]?1:-1;return[s1,s2];});});
const AOF=[.5,.68,.84,1];
const CROSSQ=[[[.15,0,.15],[.85,0,.85],[.15,1,.15],[.85,1,.85]],[[.85,0,.15],[.15,0,.85],[.85,1,.15],[.15,1,.85]]],QUV=[[0,0],[1,0],[0,1],[1,1]];
const newA=()=>({p:[],u:[],c:[],l:[],i:[]});
function mkGeo(A){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));g.setAttribute('aCol',new THREE.Float32BufferAttribute(A.c,3));g.setAttribute('aL',new THREE.Float32BufferAttribute(A.l,2));g.setIndex(A.i);return g;}
function dropMeshes(c){for(const k of['mesh','wmesh'])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();c[k]=null;}}
function buildChunk(c){
 const O=newA(),W=newA(),ox=c.cx*CS,oz=c.cz*CS,d=c.d,lights=[];
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const n=chunks.get(key(c.cx+dx,c.cz+dz));if(n)for(const L of n.lights)lights.push(L);}
 const tint=new Float32Array(768);for(let z=0;z<CS;z++)for(let x=0;x<CS;x++)tint.set(grassTint(ox+x,oz+z),(z*16+x)*3);
 const B=(x,y,z)=>y<0?BEDROCK:y>=H?AIR:(x>=0&&x<CS&&z>=0&&z<CS)?d[(y*CS+z)*CS+x]:getBlock(ox+x,y,oz+z);
 const T=(x,z)=>(x>=0&&x<CS&&z>=0&&z<CS)?c.top[z*CS+x]:getTop(ox+x,oz+z);
 const blk=(x,y,z)=>{let m=0;for(const L of lights){const dx=L[0]+.5-x,dy=L[1]+.5-y,dz=L[2]+.5-z,q=dx*dx+dy*dy+dz*dz;if(q<64){const v=1-Math.sqrt(q)/8;if(v>m)m=v;}}return m;};
 const ymax=Math.min(H-1,c.maxY+1);
 for(let y=0;y<=ymax;y++)for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){
  const id=d[(y*CS+z)*CS+x];if(!id)continue;const ti=(z*16+x)*3;
  if(CROSS[id]){const t=BT[id][1],tg=id===TGRASS,r=tg?tint[ti]:1,g=tg?tint[ti+1]:1,b0=tg?tint[ti+2]:1,top=T(x,z),sk=y>top?1:Math.max(.12,1-(top-y)*.14),bl=lights.length?blk(ox+x+.5,y+.5,oz+z+.5):0;
   for(const q of CROSSQ){const b=O.p.length/3;for(let k=0;k<4;k++){const v=q[k];O.p.push(x+v[0],y+v[1],z+v[2]);const uv=tileUV(t,QUV[k][0],QUV[k][1]);O.u.push(uv[0],uv[1]);const s=.75+.25*v[1];O.c.push(r*s,g*s,b0*s);O.l.push(sk,bl);}O.i.push(b,b+1,b+2,b+2,b+1,b+3,b,b+2,b+1,b+2,b+3,b+1);}
   continue;}
  const isW=id===WATER,A=isW?W:O,wtop=isW&&B(x,y+1,z)!==WATER?.88:1;
  for(let f=0;f<6;f++){
   const F=FACES[f],nx=x+F.n[0],ny=y+F.n[1],nz=z+F.n[2],nb=B(nx,ny,nz);
   if(isW){if(nb===WATER||OPAQUE[nb])continue;}else{if(OPAQUE[nb])continue;if(nb===id&&SELF[id])continue;}
   const top=T(nx,nz),sk=ny>top?1:Math.max(.12,1-(top-ny)*.14);
   const bl=id===GLOW?1:(lights.length?blk(ox+nx+.5,ny+.5,oz+nz+.5):0);
   const t=f===3?BT[id][0]:f===2?BT[id][2]:BT[id][1];
   let r=1,g=1,b0=1;if((id===GRASS&&f===3)||id===LEAVES){r=tint[ti];g=tint[ti+1];b0=tint[ti+2];}else if(id===SLEAVES){r=tint[ti]*.68;g=tint[ti+1]*.84;b0=tint[ti+2]*.78;}
   const b=A.p.length/3,ao=[3,3,3,3];
   for(let k=0;k<4;k++){const cr=F.c[k];
    if(!isW){const s=FACE_AO[f][k],s1=s[0],s2=s[1],a1=OPAQUE[B(nx+s1[0],ny+s1[1],nz+s1[2])],a2=OPAQUE[B(nx+s2[0],ny+s2[1],nz+s2[2])],a3=OPAQUE[B(nx+s1[0]+s2[0],ny+s1[1]+s2[1],nz+s1[2]+s2[2])];ao[k]=a1&&a2?0:3-a1-a2-a3;}
    A.p.push(x+cr[0],y+(cr[1]?wtop:0),z+cr[2]);const uv=tileUV(t,F.uv[k][0],F.uv[k][1]);A.u.push(uv[0],uv[1]);
    const s=F.s*AOF[ao[k]];A.c.push(r*s,g*s,b0*s);A.l.push(sk,bl);}
   if(ao[0]+ao[3]>ao[1]+ao[2])A.i.push(b,b+1,b+3,b,b+3,b+2);else A.i.push(b,b+1,b+2,b+2,b+1,b+3);
  }
 }
 dropMeshes(c);
 if(O.i.length){c.mesh=new THREE.Mesh(mkGeo(O),matO);c.mesh.position.set(ox,0,oz);c.mesh.matrixAutoUpdate=false;c.mesh.updateMatrix();scene.add(c.mesh);}
 if(W.i.length){c.wmesh=new THREE.Mesh(mkGeo(W),matW);c.wmesh.position.set(ox,0,oz);c.wmesh.matrixAutoUpdate=false;c.wmesh.updateMatrix();c.wmesh.renderOrder=1;scene.add(c.wmesh);}
 c.shown=true;
}
function setBlock(x,y,z,id){
 if(y<0||y>=H)return;const c=getChunk(x>>4,z>>4),lx=x&15,lz=z&15,i=(y*CS+lz)*CS+lx,old=c.d[i];if(old===id)return;c.d[i]=id;
 if(y>c.maxY)c.maxY=y;
 let t=-1;for(let yy=H-1;yy>=0;yy--)if(OPAQUE[c.d[(yy*CS+lz)*CS+lx]]){t=yy;break;}c.top[lz*CS+lx]=t;
 if(old===GLOW){const j=c.lights.findIndex(L=>L[0]===x&&L[1]===y&&L[2]===z);if(j>=0)c.lights.splice(j,1);}if(id===GLOW)c.lights.push([x,y,z]);
 const all=old===GLOW||id===GLOW,set=new Set([c]);
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!all){if(dx&&!(dx<0?lx===0:lx===15))continue;if(dz&&!(dz<0?lz===0:lz===15))continue;}const n=chunks.get(key(c.cx+dx,c.cz+dz));if(n)set.add(n);}
 for(const n of set)if(n.shown)buildChunk(n);
}
let queue=[],lastPC='',frameN=0;
function updateChunks(){
 const pcx=Math.floor(P.x/16),pcz=Math.floor(P.z/16),k=pcx+','+pcz;
 if(k!==lastPC||frameN%30===0){lastPC=k;queue=[];
  for(let dz=-RD;dz<=RD;dz++)for(let dx=-RD;dx<=RD;dx++){const dd=dx*dx+dz*dz;if(dd>RD*RD)continue;const c=chunks.get(key(pcx+dx,pcz+dz));if(!c||!c.shown)queue.push([dd,pcx+dx,pcz+dz]);}
  queue.sort((a,b)=>b[0]-a[0]);
  for(const c of chunks.values())if(c.shown){const dx=c.cx-pcx,dz=c.cz-pcz;if(dx*dx+dz*dz>(RD+2)*(RD+2)){dropMeshes(c);c.shown=false;}}}
 const t0=performance.now();while(queue.length&&performance.now()-t0<5){const q=queue.pop(),c=getChunk(q[1],q[2]);if(!c.shown)buildChunk(c);}
}
// ---------- sky ----------
const skyU={uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSun:{value:new THREE.Vector3()},uGlow:{value:new THREE.Color()}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(500,24,12),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform vec3 uTop,uHor,uSun,uGlow;varying vec3 vP;void main(){vec3 d=normalize(vP);vec3 c=mix(uHor,uTop,smoothstep(0.0,0.5,max(d.y,0.0)));float s=max(dot(d,uSun),0.0);c+=uGlow*pow(s,6.0)*(1.0-smoothstep(0.0,0.6,abs(d.y)));gl_FragColor=vec4(c,1.0);}'}));
sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
function discTex(f){const c=document.createElement('canvas');c.width=c.height=64;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);return t;}
const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:discTex(g=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,240,1)');gr.addColorStop(.28,'rgba(255,245,200,1)');gr.addColorStop(.36,'rgba(255,220,150,.5)');gr.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);}),fog:false,depthWrite:false,transparent:true}));
sun.scale.set(90,90,1);scene.add(sun);
const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:discTex(g=>{g.fillStyle='#dfe4ee';g.beginPath();g.arc(32,32,13,0,7);g.fill();g.fillStyle='rgba(120,130,150,.5)';[[27,28,3],[36,35,4],[33,24,2]].forEach(a=>{g.beginPath();g.arc(a[0],a[1],a[2],0,7);g.fill();});}),fog:false,depthWrite:false,transparent:true}));
moon.scale.set(70,70,1);scene.add(moon);
const stars=(()=>{const p=[],r=mulberry32(99);for(let i=0;i<900;i++){const u=r()*2-1,a=r()*6.283,s=Math.sqrt(1-u*u);p.push(Math.cos(a)*s*450,u*450,Math.sin(a)*s*450);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:1.7,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));m.frustumCulled=false;return m;})();
scene.add(stars);
const cloudTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),im=g.createImageData(32,32);const n=(x,y)=>fbm2(x*.18+200,y*.18+300,3);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){const v=(n(x,y)*(32-x)*(32-y)+n(x-32,y)*x*(32-y)+n(x,y-32)*(32-x)*y+n(x-32,y-32)*x*y)/1024;const a=v>.04?230:0,k=(y*32+x)*4;im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=a;}
 g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t;})();
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));
clouds.rotation.x=-Math.PI/2;clouds.renderOrder=2;scene.add(clouds);
// ---------- particles ----------
const PMAX=700,pPos=new Float32Array(PMAX*3).fill(-9999),pCol=new Float32Array(PMAX*3),pVel=new Float32Array(PMAX*3),pLife=new Float32Array(PMAX);let pNext=0;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const pts=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.13,vertexColors:true}));pts.frustumCulled=false;scene.add(pts);
function spawnParticles(x,y,z,id){const c=AVG[BT[id][1]],l=U.uDay.value*.9+.1;for(let n=0;n<26;n++){const i=pNext;pNext=(pNext+1)%PMAX;pPos[i*3]=x+.15+Math.random()*.7;pPos[i*3+1]=y+.15+Math.random()*.7;pPos[i*3+2]=z+.15+Math.random()*.7;pVel[i*3]=(Math.random()-.5)*4;pVel[i*3+1]=1+Math.random()*3.5;pVel[i*3+2]=(Math.random()-.5)*4;pLife[i]=.5+Math.random()*.9;const j=.8+Math.random()*.35;pCol[i*3]=c[0]*j*l;pCol[i*3+1]=c[1]*j*l;pCol[i*3+2]=c[2]*j*l;}pGeo.attributes.color.needsUpdate=true;}
function updateParticles(dt){let any=false;for(let i=0;i<PMAX;i++){if(pLife[i]<=0)continue;any=true;pLife[i]-=dt;if(pLife[i]<=0){pPos[i*3+1]=-9999;continue;}pVel[i*3+1]-=18*dt;
 for(let a=0;a<3;a++){const np=pPos[i*3+a]+pVel[i*3+a]*dt;const t=[pPos[i*3],pPos[i*3+1],pPos[i*3+2]];t[a]=np;if(SOLID[getBlock(Math.floor(t[0]),Math.floor(t[1]),Math.floor(t[2]))]){pVel[i*3+a]*=a===1?0:-.3;if(a===1){pVel[i*3]*=.6;pVel[i*3+2]*=.6;}}else pPos[i*3+a]=np;}}
 if(any)pGeo.attributes.position.needsUpdate=true;}
// ---------- highlight / ghost ----------
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0x111111,transparent:true,opacity:.85}));hl.visible=false;scene.add(hl);
const ghost=new THREE.Mesh(new THREE.BoxGeometry(.98,.98,.98),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false}));ghost.visible=false;scene.add(ghost);
// ---------- audio ----------
let AC=null,sfx,amb,noiseB,windG,windLP,ambOn=true,birdT=2;
function initAudio(){if(AC){if(AC.state!=='running')AC.resume();return;}try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
 const master=AC.createGain();master.gain.value=.8;master.connect(AC.destination);sfx=AC.createGain();sfx.connect(master);amb=AC.createGain();amb.gain.value=.6;amb.connect(master);
 noiseB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const ch=noiseB.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
 const s=AC.createBufferSource();s.buffer=noiseB;s.loop=true;windLP=AC.createBiquadFilter();windLP.type='lowpass';windLP.frequency.value=380;windG=AC.createGain();windG.gain.value=.08;s.connect(windLP);windLP.connect(windG);windG.connect(amb);s.start();}
function burst(freq,dur,vol,type,q,when){if(!AC)return;const t=AC.currentTime+(when||0),s=AC.createBufferSource();s.buffer=noiseB;const f=AC.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q||1;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(sfx);s.start(t,Math.random()*1.5);s.stop(t+dur+.05);}
function tone(f0,f1,dur,vol,type,bus,when){if(!AC)return;const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(bus||sfx);o.start(t);o.stop(t+dur+.05);}
function sndOf(id){if([STONE,COBBLE,COAL,IRON,GOLD,DIAMOND,BEDROCK,BRICK,GLOW].includes(id))return[1500,1.6];if([LOG,SLOG,PLANKS].includes(id))return[650,3.5];if([SAND,SNOW].includes(id))return[2600,.7];if([LEAVES,SLEAVES,RFLOWER,YFLOWER,TGRASS,CACTUS].includes(id))return[3800,.6];if(id===GLASS)return[3200,4];return[700,.9];}
function sBreak(id){const m=sndOf(id);burst(m[0],.2,.55,'bandpass',m[1]);burst(m[0]*.5,.12,.35,'bandpass',1,.03);if(id===GLASS){tone(2600,1900,.25,.12,'triangle');tone(3400,2500,.2,.08,'triangle',null,.05);}}
function sPlace(id){const m=sndOf(id);burst(m[0]*.6,.09,.5,'lowpass',1);tone(170,80,.09,.3);}
function sStep(id){const m=sndOf(id);burst(m[0]*.8,.07,.13,'bandpass',m[1]);}
function ambientTick(dt,dayF){if(!AC)return;birdT-=dt;
 const alt=clamp((P.y-SEA)/60,0,1);windG.gain.value=ambOn?(.05+alt*.22)*(.75+.25*Math.sin(simT*.31)):0;windLP.frequency.value=P.headW?160:300+alt*400;
 if(birdT<=0){birdT=1.2+Math.random()*4;if(!ambOn||P.headW)return;
  if(dayF>.55&&P.y>SEA-2){const n=2+Math.floor(Math.random()*4),f=2300+Math.random()*1800;for(let i=0;i<n;i++)tone(f,f*(1.15+Math.random()*.3),.07,.045,'sine',amb,i*.11);}
  else if(dayF<.2){for(let i=0;i<3;i++)tone(4400,4300,.035,.02,'square',amb,i*.07);birdT=.6+Math.random()*1.5;}}}
// ---------- player ----------
const P={x:.5,y:80,z:.5,vx:0,vy:0,vz:0,onGround:false,fly:false,inWater:false,headW:false,sneak:false,eye:1.62};
let yaw=0,pitch=0;const keys={};
function boxHit(x,y,z,h){const x0=Math.floor(x-.3),x1=Math.floor(x+.3-1e-7),y0=Math.floor(y),y1=Math.floor(y+h-1e-7),z0=Math.floor(z-.3),z1=Math.floor(z+.3-1e-7);
 for(let yy=y0;yy<=y1;yy++)for(let zz=z0;zz<=z1;zz++)for(let xx=x0;xx<=x1;xx++)if(SOLID[getBlock(xx,yy,zz)])return true;return false;}
function moveAxis(a,d){if(!d)return false;
 if(a===1){P.y+=d;if(boxHit(P.x,P.y,P.z,1.8)){P.y=d<0?Math.floor(P.y)+1:Math.floor(P.y+1.8)-1.8-1e-4;P.vy=0;return true;}return false;}
 const guard=P.sneak&&P.onGround&&!P.fly;
 if(a===0){const nx=P.x+d;if(guard&&!boxHit(nx,P.y-.1,P.z,.1)){P.vx=0;return false;}P.x=nx;if(boxHit(P.x,P.y,P.z,1.8)){P.x=d>0?Math.floor(P.x+.3)-.3-1e-4:Math.floor(P.x-.3)+1.3+1e-4;P.vx=0;return true;}return false;}
 const nz=P.z+d;if(guard&&!boxHit(P.x,P.y-.1,nz,.1)){P.vz=0;return false;}P.z=nz;if(boxHit(P.x,P.y,P.z,1.8)){P.z=d>0?Math.floor(P.z+.3)-.3-1e-4:Math.floor(P.z-.3)+1.3+1e-4;P.vz=0;return true;}return false;}
let sprintTap=false,sprinting=false,stepDist=0,walkPhase=0,wasWater=false;
function updatePlayer(dt){
 P.sneak=!!(keys.ShiftLeft||keys.ShiftRight)&&!P.fly;
 const fwd=(keys.KeyW?1:0)-(keys.KeyS?1:0),str=(keys.KeyD?1:0)-(keys.KeyA?1:0);
 let mx=-Math.sin(yaw)*fwd+Math.cos(yaw)*str,mz=-Math.cos(yaw)*fwd-Math.sin(yaw)*str;const ml=Math.hypot(mx,mz);if(ml>0){mx/=ml;mz/=ml;}
 P.inWater=getBlock(Math.floor(P.x),Math.floor(P.y+.4),Math.floor(P.z))===WATER;
 sprinting=fwd>0&&(sprintTap||!!keys.KeyR)&&!P.sneak;
 let sp=P.fly?(sprinting?21:10.5):P.sneak?1.5:sprinting?5.8:4.3;if(P.inWater&&!P.fly)sp*=.5;
 const acc=P.fly?8:P.onGround?18:P.inWater?8:5,k=Math.min(1,acc*dt);
 P.vx+=(mx*sp-P.vx)*k;P.vz+=(mz*sp-P.vz)*k;
 if(P.fly){const t=keys.Space?9:(keys.ShiftLeft||keys.ShiftRight)?-9:0;P.vy+=(t-P.vy)*Math.min(1,8*dt);}
 else if(P.inWater){P.vy-=9*dt;if(P.vy<-2.5)P.vy+=Math.min(-2.5-P.vy,20*dt)*-1*-1;P.vy=Math.max(P.vy,-3);if(keys.Space)P.vy=Math.min(P.vy+26*dt,3.4);}
 else{P.vy-=32*dt;if(P.vy<-60)P.vy=-60;if(keys.Space&&P.onGround){P.vy=9;}}
 if(P.inWater&&!wasWater&&P.vy<-4)burst(900,.45,.4,'lowpass',1);wasWater=P.inWater;
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(P.vx),Math.abs(P.vy),Math.abs(P.vz))*dt/.3)),sdt=dt/steps;
 let ground=false,wall=false;
 for(let s=0;s<steps;s++){const vy=P.vy;if(moveAxis(1,vy*sdt)&&vy<0)ground=true;if(moveAxis(0,P.vx*sdt))wall=true;if(moveAxis(2,P.vz*sdt))wall=true;}
 P.onGround=ground;
 if(P.inWater&&wall&&keys.Space&&!P.fly)P.vy=Math.max(P.vy,6.5);
 if(P.y<-20){P.y=H;P.vy=0;}
 P.eye+=((P.sneak?1.32:1.62)-P.eye)*Math.min(1,dt*12);
 const hs=Math.hypot(P.vx,P.vz);
 if(P.onGround&&!P.fly&&hs>.5){stepDist+=hs*dt;walkPhase+=hs*dt*2.2;if(stepDist>1.9){stepDist=0;const b=getBlock(Math.floor(P.x),Math.floor(P.y-.1),Math.floor(P.z));if(b)sStep(b);}}else stepDist=Math.min(stepDist,1.2);
 P.headW=getBlock(Math.floor(camera.position.x),Math.floor(camera.position.y),Math.floor(camera.position.z))===WATER;
}
function findSpawn(){for(let i=0;i<4000;i++){const r=Math.sqrt(i)*5,a=i*2.39996,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r),ci=colInfo(x,z);
 if(ci.h>SEA+1&&ci.h<SEA+30){const b=getBlock(x,ci.h,z);if(SOLID[b]&&b!==LEAVES&&getBlock(x,ci.h+1,z)===AIR&&getBlock(x,ci.h+2,z)===AIR&&getBlock(x,ci.h+3,z)===AIR)return[x+.5,ci.h+1,z+.5];}}return[.5,H-5,.5];}
// ---------- interaction ----------
const HOT=[GRASS,DIRT,STONE,COBBLE,PLANKS,LOG,GLASS,BRICK,GLOW];let sel=0;
function raycast(o,d,max){let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);const sx=Math.sign(d.x),sy=Math.sign(d.y),sz=Math.sign(d.z);
 const tdx=sx?1/Math.abs(d.x):Infinity,tdy=sy?1/Math.abs(d.y):Infinity,tdz=sz?1/Math.abs(d.z):Infinity;
 let tx=sx?((sx>0?x+1-o.x:o.x-x)*tdx):Infinity,ty=sy?((sy>0?y+1-o.y:o.y-y)*tdy):Infinity,tz=sz?((sz>0?z+1-o.z:o.z-z)*tdz):Infinity;
 let nx=0,ny=0,nz=0,t=0;
 while(t<=max){const b=getBlock(x,y,z);if(b!==AIR&&b!==WATER&&y>=0)return{x,y,z,nx,ny,nz,b};
  if(tx<ty&&tx<tz){x+=sx;t=tx;tx+=tdx;nx=-sx;ny=0;nz=0;}else if(ty<tz){y+=sy;t=ty;ty+=tdy;nx=0;ny=-sy;nz=0;}else{z+=sz;t=tz;tz+=tdz;nx=0;ny=0;nz=-sz;}}
 return null;}
let target=null;const tmpD=new THREE.Vector3();
function canPlace(cx,cy,cz,id){if(cy<1||cy>=H)return false;const b=getBlock(cx,cy,cz);if(!(b===AIR||b===WATER||CROSS[b]))return false;
 if(SOLID[id]){if(cx+1>P.x-.3&&cx<P.x+.3&&cy+1>P.y&&cy<P.y+1.8&&cz+1>P.z-.3&&cz<P.z+.3)return false;}
 if(CROSS[id]&&!OPAQUE[getBlock(cx,cy-1,cz)])return false;return true;}
function updateTarget(){camera.getWorldDirection(tmpD);target=raycast(camera.position,tmpD,5);
 if(target){hl.visible=true;hl.position.set(target.x+.5,target.y+.5,target.z+.5);const px=target.x+target.nx,py=target.y+target.ny,pz=target.z+target.nz;ghost.visible=canPlace(px,py,pz,HOT[sel]);ghost.position.set(px+.5,py+.5,pz+.5);}
 else{hl.visible=false;ghost.visible=false;}}
let swing=0;
function doBreak(){if(!target||target.b===BEDROCK)return;const {x,y,z,b}=target;
 let fill=AIR;if(y<=SEA)for(const o of[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]])if(getBlock(x+o[0],y+o[1],z+o[2])===WATER){fill=WATER;break;}
 setBlock(x,y,z,fill);if(CROSS[getBlock(x,y+1,z)])setBlock(x,y+1,z,AIR);
 spawnParticles(x,y,z,b);sBreak(b);swing=1;updateTarget();}
function doPlace(){if(!target)return;const id=HOT[sel],px=target.x+target.nx,py=target.y+target.ny,pz=target.z+target.nz;if(!canPlace(px,py,pz,id))return;setBlock(px,py,pz,id);sPlace(id);swing=1;updateTarget();}
// ---------- hotbar / viewmodel ----------
function tintedTile(t,rgb){const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.drawImage(ATL,(t%16)*16,(t>>4)*16,16,16,0,0,16,16);g.globalCompositeOperation='multiply';g.fillStyle=`rgb(${rgb.map(v=>v*255|0)})`;g.fillRect(0,0,16,16);g.globalCompositeOperation='destination-in';g.drawImage(ATL,(t%16)*16,(t>>4)*16,16,16,0,0,16,16);return c;}
const DTINT=[.52,.8,.34];
function tileSrc(id,face){const t=BT[id][face];if((id===GRASS&&face===0)||id===LEAVES||id===TGRASS)return tintedTile(t,DTINT);if(id===SLEAVES)return tintedTile(t,[.36,.66,.28]);return tintedTile(t,[1,1,1]);}
function drawThumb(cv,id){const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);const W=cv.width*.8,cx=cv.width/2,top=cv.height*.08;
 if(CROSS[id]){g.setTransform(W/16,0,0,W/16,cx-W/2,top);g.drawImage(tileSrc(id,1),0,0);g.setTransform(1,0,0,1,0,0);return;}
 const face=(src,m,sh)=>{g.setTransform(...m);g.drawImage(src,0,0);if(sh){g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(0,0,0,${sh})`;g.fillRect(0,0,16,16);g.globalCompositeOperation='source-over';}};
 face(tileSrc(id,1),[W/32,W/64,0,W/32,cx-W/2,top+W/4],.28);face(tileSrc(id,1),[W/32,-W/64,0,W/32,cx,top+W/2],.42);face(tileSrc(id,0),[W/32,W/64,-W/32,W/64,cx,top],0);g.setTransform(1,0,0,1,0,0);}
const hb=$('hotbar'),slots=[];
HOT.forEach((id,i)=>{const s=document.createElement('div');s.className='slot';const c=document.createElement('canvas');c.width=c.height=40;s.appendChild(c);const n=document.createElement('span');n.textContent=i+1;s.appendChild(n);hb.appendChild(s);slots.push({s,c});});
function refreshHotbar(){slots.forEach((o,i)=>{o.s.classList.toggle('sel',i===sel);drawThumb(o.c,HOT[i]);});}
let vm=null,bnT=0;
function itemGeo(id){const A=newA();
 if(CROSS[id]){const t=BT[id][1];for(const q of CROSSQ){const b=A.p.length/3;for(let k=0;k<4;k++){const v=q[k];A.p.push(v[0]-.5,v[1]-.5,v[2]-.5);const uv=tileUV(t,QUV[k][0],QUV[k][1]);A.u.push(uv[0],uv[1]);const tg=id===TGRASS;A.c.push(tg?DTINT[0]:1,tg?DTINT[1]:1,tg?DTINT[2]:1);A.l.push(1,0);}A.i.push(b,b+1,b+2,b+2,b+1,b+3,b,b+2,b+1,b+2,b+3,b+1);}return mkGeo(A);}
 FACES.forEach((F,f)=>{const t=f===3?BT[id][0]:f===2?BT[id][2]:BT[id][1],b=A.p.length/3,tn=(id===GRASS&&f===3)||id===LEAVES?DTINT:id===SLEAVES?[.36,.66,.28]:[1,1,1];
  for(let k=0;k<4;k++){const c=F.c[k];A.p.push(c[0]-.5,c[1]-.5,c[2]-.5);const uv=tileUV(t,F.uv[k][0],F.uv[k][1]);A.u.push(uv[0],uv[1]);A.c.push(tn[0]*F.s,tn[1]*F.s,tn[2]*F.s);A.l.push(1,id===GLOW?1:0);}A.i.push(b,b+1,b+2,b+2,b+1,b+3);});
 return mkGeo(A);}
function selectSlot(i){sel=(i+HOT.length)%HOT.length;refreshHotbar();if(vm){vmScene.remove(vm);vm.geometry.dispose();}vm=new THREE.Mesh(itemGeo(HOT[sel]),matVM);vm.scale.setScalar(.42);vmScene.add(vm);swing=.6;const bn=$('bname');bn.textContent=NAMES[HOT[sel]];bn.style.opacity=1;bnT=1.6;}
// ---------- UI ----------
const CONTROLS=[['Click','capture mouse / resume'],['Esc or P','pause & release mouse'],['Mouse','look around'],['W A S D','move'],['Space','jump / swim up / fly up'],['Shift','sneak (won\'t fall off edges) / fly down'],['Double-tap W or hold R','sprint'],['F or double-tap Space','toggle flying'],['Left click (hold)','break block'],['Right click (hold)','place block'],['Middle click','pick targeted block into slot'],['1-9 / mouse wheel','choose block'],['T','skip time +3 hours'],['M','toggle ambient sound'],['H','show / hide this help']];
for(const id of['keys1','keys2'])$(id).innerHTML=CONTROLS.map(c=>`<b>${c[0]}</b><span>${c[1]}</span>`).join('');
$('mseed').textContent=WSEED;
let locked=false,paused=true,started=false,helpOn=false;
const cv=renderer.domElement;
function lock(){initAudio();try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}}
$('menu').addEventListener('click',lock);
cv.addEventListener('click',()=>{if(!locked)lock();});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;paused=!locked;
 if(locked){started=true;$('menu').style.display='none';if(AC&&AC.state!=='running')AC.resume();}
 else{$('menu').style.display='flex';$('msub').textContent='Paused: click to resume';for(const k in keys)keys[k]=false;lHeld=rHeld=false;}});
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('wheel',e=>{e.preventDefault();if(locked&&e.deltaY)selectSlot(sel+(e.deltaY>0?1:-1));},{passive:false});
document.addEventListener('mousemove',e=>{if(!locked)return;const mx=e.movementX,my=e.movementY;if(Math.abs(mx)>400||Math.abs(my)>400)return;yaw-=mx*.0022;pitch-=my*.0022;pitch=clamp(pitch,-1.5603,1.5603);});
let lHeld=false,rHeld=false,lCD=0,rCD=0;
document.addEventListener('mousedown',e=>{if(!locked)return;e.preventDefault();
 if(e.button===0){lHeld=true;lCD=.3;doBreak();}else if(e.button===2){rHeld=true;rCD=.28;doPlace();}
 else if(e.button===1&&target&&target.b!==BEDROCK&&target.b!==WATER){const i=HOT.indexOf(target.b);if(i>=0)selectSlot(i);else{HOT[sel]=target.b;selectSlot(sel);}}});
document.addEventListener('mouseup',e=>{if(e.button===0)lHeld=false;if(e.button===2)rHeld=false;});
let lastW=0,lastSp=0;
function toggleFly(){P.fly=!P.fly;P.vy=0;}
document.addEventListener('keydown',e=>{
 if(['Space','Tab','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
 if(e.code==='KeyH'){helpOn=!helpOn;$('help').style.display=helpOn?'block':'none';}
 if(!locked)return;keys[e.code]=true;const now=performance.now();
 if(e.code==='KeyW'&&!e.repeat){if(now-lastW<280)sprintTap=true;lastW=now;}
 if(e.code==='Space'&&!e.repeat){if(now-lastSp<280){toggleFly();lastSp=0;}else lastSp=now;}
 if(e.code==='KeyF'&&!e.repeat)toggleFly();
 if(e.code.startsWith('Digit')){const n=+e.code.slice(5);if(n>=1&&n<=9)selectSlot(n-1);}
 if(e.code==='KeyT')dayT=(dayT+.125)%1;
 if(e.code==='KeyM')ambOn=!ambOn;
 if(e.code==='KeyP')document.exitPointerLock();});
document.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyW')sprintTap=false;});
window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false;lHeld=rHeld=false;});
window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=vmCam.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();vmCam.updateProjectionMatrix();});
// ---------- main ----------
const DAYLEN=600;let dayT=.06,simT=0,dayF=1;
const sunDir=new THREE.Vector3(),DUSKC=new THREE.Color(.98,.55,.32),C_WHITE=new THREE.Color(1,1,1),C_WARM=new THREE.Color(1,.74,.55),C_NIGHT=new THREE.Color(.55,.65,1);
function updateSky(){
 const a=dayT*Math.PI*2;sunDir.set(Math.cos(a),Math.sin(a),.28).normalize();const se=sunDir.y;
 dayF=ss(-.12,.22,se);const dusk=Math.exp(-Math.pow(se*4.5,2));
 skyU.uTop.value.setRGB(lerp(.01,.28,dayF),lerp(.015,.5,dayF),lerp(.05,.92,dayF));
 skyU.uHor.value.setRGB(lerp(.03,.7,dayF),lerp(.04,.83,dayF),lerp(.1,.98,dayF)).lerp(DUSKC,dusk*.7);
 skyU.uSun.value.copy(sunDir);skyU.uGlow.value.setRGB(1,.45,.15).multiplyScalar(dusk*.8);
 U.uDay.value=.12+.88*dayF;U.uSkyTint.value.copy(C_WHITE).lerp(C_WARM,dusk*.6).lerp(C_NIGHT,(1-dayF)*.6);
 if(P.headW){U.uFog.value.setRGB(.05,.18,.36).multiplyScalar(.3+.7*dayF);U.uNear.value=0;U.uFar.value=22;}
 else{U.uFog.value.copy(skyU.uHor.value);U.uNear.value=FOGN;U.uFar.value=FOGF;}
 scene.fog.color.copy(U.uFog.value);$('uw').style.display=P.headW?'block':'none';
 const cp=camera.position;sky.position.copy(cp);stars.position.copy(cp);stars.rotation.z=a;stars.material.opacity=clamp((.1-se)*4,0,1);
 sun.position.copy(cp).addScaledVector(sunDir,400);moon.position.copy(cp).addScaledVector(sunDir,-400);
 clouds.position.set(cp.x,128,cp.z);cloudTex.offset.set(cp.x/300+simT*.004,-cp.z/300);
 const cl=.22+.78*dayF;clouds.material.color.setRGB(cl,cl*(1-dusk*.15),cl*(1-dusk*.3));
}
const hud=$('hud');let last=performance.now(),fpsN=0,fpsT=0,fps=0,hudT=0;
function frame(now){
 requestAnimationFrame(frame);frameN++;
 const rdt=Math.max(0,(now-last)/1000);last=now;const dt=Math.min(rdt,.05);
 fpsN++;fpsT+=rdt;if(fpsT>=.5){fps=Math.round(fpsN/fpsT);fpsN=0;fpsT=0;}
 if(!paused){
  simT+=dt;dayT=(dayT+dt/DAYLEN)%1;U.uTime.value=simT;
  updatePlayer(dt);
  if(lHeld){lCD-=dt;if(lCD<=0){doBreak();lCD=.3;}}
  if(rHeld){rCD-=dt;if(rCD<=0){doPlace();rCD=.28;}}
  updateParticles(dt);ambientTick(dt,dayF);
 }
 camera.position.set(P.x,P.y+P.eye,P.z);camera.rotation.set(pitch,yaw,0);
 const moving=Math.hypot(P.vx,P.vz)>1;const tf=sprinting&&moving&&!paused?86:75;
 if(Math.abs(camera.fov-tf)>.05){camera.fov+=(tf-camera.fov)*Math.min(1,dt*7);camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();
 updateChunks();updateTarget();updateSky();
 if(vm){swing=Math.max(0,swing-dt*4);const sw=Math.sin(swing*Math.PI),bob=P.onGround&&!paused?Math.sin(walkPhase):0;
  vm.position.set(.62+bob*.015,-.55-Math.abs(bob)*.02-sw*.08,-1.0+sw*.1);vm.rotation.set(.12-sw*.7,-.78,0);}
 if(bnT>0){bnT-=rdt;if(bnT<=0)$('bname').style.opacity=0;}
 renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(vmScene,vmCam);
 hudT-=rdt;if(hudT<=0){hudT=.25;const ci=colInfo(Math.floor(P.x),Math.floor(P.z));const hrs=(dayT*24+6)%24;
  hud.textContent=`FPS ${fps}\nXYZ ${Math.floor(P.x)} ${Math.floor(P.y)} ${Math.floor(P.z)}\nSeed ${WSEED}  (?seed=N)\nBiome ${ci.m>.5&&ci.h>SEA+24?'Mountains':BNAMES[ci.b]}\nTime ${String(hrs|0).padStart(2,'0')}:${String(Math.floor((hrs%1)*60)).padStart(2,'0')}${P.fly?'  FLY':''}${sprinting?'  SPRINT':''}${P.sneak?'  SNEAK':''}${ambOn?'':'  (ambient muted)'}\nH: help`;}
}
const sp=findSpawn();P.x=sp[0];P.y=sp[1];P.z=sp[2];
{const pcx=Math.floor(P.x/16),pcz=Math.floor(P.z/16);for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)if(dx*dx+dz*dz<=9)buildChunk(getChunk(pcx+dx,pcz+dz));}
selectSlot(0);bnT=0;$('bname').style.opacity=0;
camera.position.set(P.x,P.y+P.eye,P.z);updateSky();
requestAnimationFrame(frame);
</script>
</body>
</html>
```
