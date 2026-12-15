```html
<!DOCTYPE html>
<!--
VOXELCRAFT - single-file procedural voxel sandbox.
Extras beyond the checklist:
- Sky-depth lighting: cave interiors, deep water floors and overhang undersides darken naturally.
- Warm glowstone light (placeable) brightening nearby faces, strongest at night.
- Biome-continuous grass/leaf tints blended from temperature/moisture fields.
- Winding rivers carved through land, feeding the sea; deep oceans with sand/dirt beds.
- Sky dome with sun glow, warm dusk/dawn horizons, moon, rotating star field, drifting fading clouds.
- Animated rippling water surface (vertex waves + shimmering color), underwater tint/fog.
- Held-block viewmodel with walk bob and swing; translucent ghost preview of next placement.
- Procedural WebAudio: material-specific break/place/footstep sounds, wind bed, day birds, night crickets, mute key.
- Isometric textured hotbar thumbnails, sprint FOV easing, sneak edge-guard, flying, swimming.
- Seed via SEED constant or ?seed= URL parameter (numbers or text).
-->
<html lang="en"><head><meta charset="utf-8"><title>Voxelcraft</title>
<script>const SEED=1337;</script>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000;user-select:none}
canvas#c{display:block;width:100vw;height:100vh}
#hud{position:fixed;left:8px;top:8px;color:#fff;font:13px/1.45 monospace;text-shadow:1px 1px 0 #000;pointer-events:none;white-space:pre}
#cross{position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;pointer-events:none;mix-blend-mode:difference}
#cross:before,#cross:after{content:"";position:absolute;background:#fff}
#cross:before{left:10px;top:0;width:2px;height:22px}#cross:after{top:10px;left:0;height:2px;width:22px}
#hotbar{position:fixed;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:3px;padding:3px;background:rgba(0,0,0,.45);border:2px solid #555;pointer-events:none}
.slot{width:44px;height:44px;border:2px solid #777;position:relative;display:flex;align-items:center;justify-content:center;background:rgba(40,40,40,.5)}
.slot.sel{border:3px solid #fff;margin:-1px;box-shadow:0 0 8px #fff}
.slot span{position:absolute;left:3px;top:1px;color:#ddd;font:10px monospace;text-shadow:1px 1px #000}
#name{position:fixed;bottom:66px;left:50%;transform:translateX(-50%);color:#fff;font:14px monospace;text-shadow:1px 1px #000;pointer-events:none;transition:opacity .6s}
#water{position:fixed;inset:0;background:rgba(20,60,150,.38);display:none;pointer-events:none}
#ov{position:fixed;inset:0;background:rgba(0,0,0,.6);color:#eee;display:flex;align-items:center;justify-content:center;cursor:pointer}
#ov .box{background:rgba(25,25,25,.93);border:2px solid #666;padding:20px 28px;max-width:580px;font:14px/1.55 monospace}
#ov h1{margin:0 0 6px;font-size:28px;color:#8f8;letter-spacing:2px}
#ov table{border-collapse:collapse;margin:10px 0}#ov td{padding:1px 14px 1px 0}#ov td:first-child{color:#ff8}
.go{color:#fff;background:#3a6;padding:8px;text-align:center;margin-top:8px;font-size:16px}
#help{position:fixed;right:8px;top:8px;color:#fff;font:12px/1.5 monospace;text-shadow:1px 1px #000;pointer-events:none;white-space:pre;text-align:right}
</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head><body>
<div id="water"></div>
<div id="hud"></div>
<div id="help">H: show controls</div>
<div id="cross"></div>
<div id="name"></div>
<div id="hotbar"></div>
<div id="ov"><div class="box"><h1>VOXELCRAFT</h1>
<div>World seed <b id="sd"></b> &mdash; add <b>?seed=NUMBER</b> to the URL for another world.</div>
<table>
<tr><td>Mouse</td><td>Look around</td></tr>
<tr><td>W A S D</td><td>Move</td></tr>
<tr><td>Space</td><td>Jump / swim up / fly up</td></tr>
<tr><td>Double-tap W or hold R</td><td>Sprint</td></tr>
<tr><td>Shift</td><td>Sneak (won't fall off edges) / fly down</td></tr>
<tr><td>F or double-tap Space</td><td>Toggle flying</td></tr>
<tr><td>Left click (hold)</td><td>Break block (hold keeps mining)</td></tr>
<tr><td>Right click (hold)</td><td>Place selected block</td></tr>
<tr><td>1-9 / Mouse wheel</td><td>Select hotbar slot</td></tr>
<tr><td>T</td><td>Skip time (+3 hours)</td></tr>
<tr><td>M</td><td>Mute / unmute sound</td></tr>
<tr><td>H</td><td>Toggle in-game controls list</td></tr>
<tr><td>Esc or P</td><td>Pause (this screen)</td></tr>
</table><div class="go" id="go">Click to play</div></div></div>
<script>
'use strict';
// ---------- seed & noise ----------
const qs=new URLSearchParams(location.search);
let seed=SEED;
if(qs.has('seed')){const s=qs.get('seed').trim();if(s)seed=/^-?\d+$/.test(s)?parseInt(s,10)|0:[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),-2128831035)|0;}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const rand=mulberry(seed);
const PERM=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(rand()*(i+1));const t=p[i];p[i]=p[j];p[j]=t;}for(let i=0;i<512;i++)PERM[i]=p[i&255];}
function fade(t){return t*t*t*(t*(t*6-15)+10)}
function lerp(a,b,t){return a+(b-a)*t}
function gr(h,x,y,z){h&=15;const u=h<8?x:y,v=h<4?y:(h===12||h===14?x:z);return((h&1)?-u:u)+((h&2)?-v:v)}
function noise3(x,y,z){let X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;X&=255;Y&=255;Z&=255;const u=fade(x),v=fade(y),w=fade(z),P=PERM;
const A=P[X]+Y,AA=P[A]+Z,AB=P[A+1]+Z,B=P[X+1]+Y,BA=P[B]+Z,BB=P[B+1]+Z;
return lerp(lerp(lerp(gr(P[AA],x,y,z),gr(P[BA],x-1,y,z),u),lerp(gr(P[AB],x,y-1,z),gr(P[BB],x-1,y-1,z),u),v),lerp(lerp(gr(P[AA+1],x,y,z-1),gr(P[BA+1],x-1,y,z-1),u),lerp(gr(P[AB+1],x,y-1,z-1),gr(P[BB+1],x-1,y-1,z-1),u),v),w);}
function n2(x,z){return noise3(x,z,.37)}
function fbm(x,z,o){let s=0,a=1,f=1,t=0;for(let i=0;i<o;i++){s+=n2(x*f+i*17.1,z*f-i*9.7)*a;t+=a;a*=.5;f*=2.03;}return s/t}
const SI=Math.imul(seed,-1640531535)|0;
function ih(x,y,z){let h=SI^Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>15),668265263);return((h^(h>>>16))>>>0)/4294967296}
function ss(a,b,x){let t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t)}

// ---------- blocks ----------
const CS=16,H=112,SEA=44,SNOWL=84,R=7;
const AIR=0,GRASS=1,DIRT=2,STONE=3,SAND=4,WATER=5,LOG=6,LEAF=7,BEDROCK=8,SNOWG=9,COAL=10,IRON=11,PLANK=12,CACTUS=13,SLOG=14,SLEAF=15,ROSE=16,TGRASS=17,GLASS=18,COBBLE=19,GLOW=20,GOLD=21,DAND=22,SNOWB=23;
const TEX=[];const T=(id,t,b,s)=>TEX[id]=[t,b==null?t:b,s==null?t:s];
T(1,0,2,1);T(2,2);T(3,3);T(4,4);T(5,5);T(6,7,7,6);T(7,8);T(8,9);T(9,10,2,11);T(10,12);T(11,13);T(12,14);T(13,16,16,15);T(14,7,7,23);T(15,17);T(16,18);T(17,19);T(18,20);T(19,21);T(20,22);T(21,24);T(22,26);T(23,10);
const OPAQ=new Uint8Array(32),SOLID=new Uint8Array(32),CROSS=new Uint8Array(32),TINTB=new Uint8Array(32);
[1,2,3,4,6,7,8,9,10,11,12,13,14,15,19,20,21,23].forEach(i=>OPAQ[i]=SOLID[i]=1);SOLID[GLASS]=1;[ROSE,TGRASS,DAND].forEach(i=>CROSS[i]=1);
TINTB[GRASS]=1;TINTB[LEAF]=2;TINTB[SLEAF]=2;TINTB[TGRASS]=2;
const NAMES={1:'Grass',2:'Dirt',3:'Stone',4:'Sand',6:'Oak Log',12:'Oak Planks',18:'Glass',19:'Cobblestone',20:'Glowstone'};
const HOT=[GRASS,DIRT,STONE,COBBLE,PLANK,LOG,GLASS,SAND,GLOW];

// ---------- textures ----------
const atlas=document.createElement('canvas');atlas.width=atlas.height=256;const actx=atlas.getContext('2d');
const trand=mulberry(4242);const AVG=[];
const cl=v=>v<0?0:v>255?255:v|0;
const mul=(b,k)=>[cl(b[0]*k),cl(b[1]*k),cl(b[2]*k)];
function tile(i,f){const img=actx.createImageData(16,16);let sr=0,sg=0,sb=0,n=0;for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=f(x,y,trand());const o=(y*16+x)*4;const al=c[3]==null?255:c[3];img.data[o]=c[0];img.data[o+1]=c[1];img.data[o+2]=c[2];img.data[o+3]=al;if(al){sr+=c[0];sg+=c[1];sb+=c[2];n++}}actx.putImageData(img,(i%16)*16,(i>>4)*16);AVG[i]=[sr/n/255,sg/n/255,sb/n/255];}
const FR=[];for(let i=0;i<16;i++)FR.push(2+(trand()*3|0));
const BL=[];for(let i=0;i<16;i++)BL.push(i%2||trand()<.3?0:5+(trand()*10|0));
const GC=[106,170,64],DC=[134,96,67],SC=[127,127,127],SN=[240,246,252];
const dirt=r=>r<.1?[95,67,45]:mul(DC,.85+r*.3);
const stone=r=>mul(SC,r<.08?.65:.82+r*.28);
const spots=(x,y)=>[[4,4],[11,6],[5,11],[12,12]].some(c=>Math.hypot(x-c[0],y-c[1])<1.7);
const VOR=[];for(let i=0;i<8;i++)VOR.push([trand()*16,trand()*16,.75+trand()*.4]);
tile(0,(x,y,r)=>mul(GC,.8+r*.3));
tile(1,(x,y,r)=>y<FR[x]?mul(GC,.8+r*.3):dirt(r));
tile(2,(x,y,r)=>dirt(r));
tile(3,(x,y,r)=>stone(r));
tile(4,(x,y,r)=>mul([220,208,160],.92+r*.12));
tile(5,(x,y,r)=>mul([50,100,210],(.85+r*.2)*(((y+(x>>2))%5===0)?1.18:1)));
tile(6,(x,y,r)=>mul([105,80,50],(x%4===0?.72:.95)+r*.2));
tile(7,(x,y,r)=>{if(!x||!y||x===15||y===15)return mul([105,80,50],.9+r*.2);const d=Math.hypot(x-7.5,y-7.5);return mul([175,140,90],((d|0)%3===0?.78:1)+r*.1)});
tile(8,(x,y,r)=>mul([70,140,50],r<.2?.6:.85+r*.3));
tile(9,(x,y,r)=>mul([70,70,70],r<.4?.45:1.1+r*.3));
tile(10,(x,y,r)=>mul(SN,.95+r*.06));
tile(11,(x,y,r)=>y<FR[x]+1?mul(SN,.95+r*.06):dirt(r));
tile(12,(x,y,r)=>spots(x,y)?mul([35,35,35],.8+r*.4):stone(r));
tile(13,(x,y,r)=>spots(x,y)?mul([216,175,140],.85+r*.3):stone(r));
tile(14,(x,y,r)=>mul([170,135,82],(y%4===3?.68:1)*(.9+r*.15)*(((x+(y>>2)*5)%8===0&&y%4!==3)?.8:1)));
tile(15,(x,y,r)=>(x%4===3&&y%3===0)?[225,225,180]:mul([75,140,55],(x%4===1?.7:1)*(.9+r*.15)));
tile(16,(x,y,r)=>mul([95,160,70],(!x||!y||x===15||y===15)?.7:Math.hypot(x-7.5,y-7.5)<3?.85:1));
tile(17,(x,y,r)=>mul([52,98,62],r<.2?.6:.85+r*.25));
const flower=(pc)=>(x,y,r)=>{if((x===7||x===8)&&y>6)return mul([60,140,40],.9+r*.2);const d=Math.hypot(x-7.5,y-4.5);if(d<1.2)return[250,230,90];if(d<3.2)return mul(pc,.85+r*.3);return[0,0,0,0]};
tile(18,flower([200,30,40]));
tile(19,(x,y,r)=>BL[x]&&y>=16-BL[x]?mul([110,175,70],.7+r*.4):[0,0,0,0]);
tile(20,(x,y,r)=>(!x||!y||x===15||y===15)?[210,235,245]:((x-y===4||x-y===5)&&x>4&&x<11)?[240,250,255]:[0,0,0,0]);
tile(21,(x,y,r)=>{let d1=99,d2=99,k=1;for(const v of VOR){const d=Math.hypot(x+.5-v[0],y+.5-v[1]);if(d<d1){d2=d1;d1=d;k=v[2]}else if(d<d2)d2=d}return d2-d1<1.1?mul([80,80,80],.9+r*.2):mul([140,140,140],k*(.85+r*.25))});
tile(22,(x,y,r)=>r<.15?[255,250,200]:mul([255,200,100],.7+r*.4));
tile(23,(x,y,r)=>mul([70,52,32],(x%3===0?.72:1)+r*.15));
tile(24,(x,y,r)=>spots(x,y)?mul([250,220,60],.85+r*.3):stone(r));
tile(26,flower([240,215,40]));
const tex=new THREE.CanvasTexture(atlas);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;
const E=1/2048,US=1/16-2*E;

// ---------- renderer ----------
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.autoClear=false;
const cv=renderer.domElement;cv.id='c';document.body.prepend(cv);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.05,1500);camera.rotation.order='YXZ';scene.add(camera);
const VS=`attribute vec3 tint;attribute vec2 lt;uniform float uWave,uTime;varying vec2 vUv;varying vec3 vT;varying vec2 vL;varying float vD;varying vec3 vW;
void main(){vec3 p=position;if(uWave>.5){p.y+=sin(p.x*.9+uTime*1.6)*.045+cos(p.z*.8+uTime*1.3)*.045-.08;}vW=p;vec4 mv=modelViewMatrix*vec4(p,1.);vD=length(mv.xyz);gl_Position=projectionMatrix*mv;vUv=uv;vT=tint;vL=lt;}`;
const FS=`uniform sampler2D map;uniform float uDay,uAlpha,uWave,uTime,fogNear,fogFar;uniform vec3 fogColor;varying vec2 vUv;varying vec3 vT;varying vec2 vL;varying float vD;varying vec3 vW;
void main(){vec4 t=texture2D(map,vUv);if(t.a<.5)discard;vec3 L=max(vec3(vL.x*uDay),vec3(1.,.82,.55)*vL.y);L=max(L,vec3(.03));vec3 c=t.rgb*vT*L;
if(uWave>.5){c*=.92+.14*sin(vW.x*1.7+uTime*2.1)*sin(vW.z*1.4-uTime*1.6);c+=vec3(.05,.08,.12)*uDay*smoothstep(.6,1.,sin(vW.x*.6+vW.z*.9+uTime*1.1));}
float f=smoothstep(fogNear,fogFar,vD);gl_FragColor=vec4(mix(c,fogColor,f),uAlpha);}`;
const UN={map:{value:tex},uDay:{value:1},uTime:{value:0},fogColor:{value:new THREE.Color()},fogNear:{value:50},fogFar:{value:104}};
const solidMat=new THREE.ShaderMaterial({uniforms:Object.assign({},UN,{uAlpha:{value:1},uWave:{value:0}}),vertexShader:VS,fragmentShader:FS});
const waterMat=new THREE.ShaderMaterial({uniforms:Object.assign({},UN,{uAlpha:{value:.72},uWave:{value:1}}),vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,side:THREE.DoubleSide});

// ---------- terrain ----------
function col(x,z){
 const temp=fbm(x*.0032+11.3,z*.0032-7.7,2)*1.9,moist=fbm(x*.0036-40.1,z*.0036+23.9,2)*1.9;
 const c=fbm(x*.0021+.5,z*.0021+.5,3)*1.7;
 const base=SEA+5+c*22;const land=ss(SEA-4,SEA+6,base);
 const d=ss(.15,.4,temp)*ss(.1,-.1,moist);
 const m=Math.max(ss(.12,.42,fbm(x*.0042+300.2,z*.0042+300.7,2)*1.8),ss(-.2,-.45,temp)*.75)*land;
 const amp=(5-3*d+5*ss(.05,.35,moist))*1.6;
 const hills=fbm(x*.011+50.3,z*.011+9.1,3)*amp;
 const rr=1-Math.min(1,Math.abs(n2(x*.0095+90.1,z*.0095-33.3)*1.4));
 const ridge=rr*rr*42*m;
 const bump=n2(x*.07+.2,z*.07+.6)*1.4*(1-d*.6);
 let h=base+hills*(1-m*.3)+ridge+bump;
 const rv=Math.abs(fbm(x*.0033+77.7,z*.0033-55.5,2));
 let rk=ss(.012,.05,rv);rk=lerp(1,rk,land*(1-m*.7));
 if(h>SEA-3)h=lerp(SEA-3,h,rk);
 h=Math.max(4,Math.min(H-12,Math.floor(h)));
 let b;if(h<SEA-1)b=5;else if(temp<-.22)b=3;else if(m>.5&&h>SEA+20)b=4;else if(d>.5)b=1;else if(moist>.12)b=2;else b=0;
 return{h,temp,moist,b,rk,m};
}
const BIOMES=['Plains','Desert','Forest','Snowy Tundra','Mountains','Ocean'];
function tintOf(t,m){const hot=ss(0,.5,t),cold=ss(0,-.4,t),wet=ss(0,.4,m);return[1+.25*hot-.2*cold-.15*wet,1+.05*hot-.05*cold,.9-.4*hot+.15*cold-.1*wet]}
function cave(x,y,z){const a=noise3(x*.04,y*.065,z*.04),b=noise3(x*.04+71.3,y*.065+19.1,z*.04-33.7);return a*a+b*b<.0065}
const chunks=new Map();const key=(x,z)=>x+','+z;
const edits=new Map();const glows=new Map();
function genChunk(cx,cz){
 const d=new Uint8Array(256*H),tint=new Float32Array(768);let maxY=0;const X0=cx*16,Z0=cz*16;const cols=[];
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){
  const wx=X0+x,wz=Z0+z,C=col(wx,wz),h=C.h,ci=x+z*16;cols.push(C);
  const tt=tintOf(C.temp,C.moist);tint[ci*3]=tt[0];tint[ci*3+1]=tt[1];tint[ci*3+2]=tt[2];
  let top,fill,fd=3;
  if(h<SEA-1){top=h>=SEA-7?SAND:DIRT;fill=top;}
  else if(h<=SEA+1||(C.rk<.5&&h<=SEA+3)){top=SAND;fill=SAND;}
  else if(h>=SNOWL){top=SNOWB;fill=STONE;}
  else if(C.b===1){top=SAND;fill=SAND;fd=4;}
  else if(C.b===3){top=SNOWG;fill=DIRT;}
  else if(C.b===4&&h>SEA+26){top=STONE;fill=STONE;}
  else{top=GRASS;fill=DIRT;}
  const shallow=h<SEA+3,lim=Math.max(h,SEA);
  for(let y=0;y<=lim;y++){let id=0;
   if(y===0||(y<3&&ih(wx,y,wz)<.5))id=BEDROCK;
   else if(y<=h){const dp=h-y;id=dp===0?top:dp<=fd?fill:STONE;
    if(y>4&&!(shallow&&dp<7)&&cave(wx,y,wz))id=0;
    else if(id===STONE){const rr=ih(wx>>1,y>>1,wz>>1);if(rr<.03&&ih(wx,y,wz)<.6){if(rr<.013){if(y<70)id=COAL}else if(rr<.023){if(y<46)id=IRON}else if(y<24)id=GOLD}}}
   else id=WATER;
   if(id){d[ci+y*256]=id;if(y>maxY)maxY=y}}
 }
 const S=(x,y,z,id)=>{if(x<0||x>15||z<0||z>15||y<1||y>=H)return;const i=x+z*16+y*256;if(d[i]===0||CROSS[d[i]]){d[i]=id;if(y>maxY)maxY=y}};
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){const C=cols[x+z*16],h=C.h;if((C.b===0||C.b===2)&&h<H-2&&d[x+z*16+h*256]===GRASS&&!d[x+z*16+(h+1)*256]){const r=ih(X0+x,99,Z0+z);if(r<.09)S(x,h+1,z,TGRASS);else if(r<.105)S(x,h+1,z,ih(X0+x,98,Z0+z)<.5?ROSE:DAND)}}
 for(let z=-3;z<19;z++)for(let x=-3;x<19;x++){const wx=X0+x,wz=Z0+z,r=ih(wx,77,wz);if(r>.035)continue;
  const C=(x>=0&&x<16&&z>=0&&z<16)?cols[x+z*16]:col(wx,wz),h=C.h,b=C.b;
  if(h<=SEA+1||h>=SNOWL-3||(C.rk<.5&&h<=SEA+3))continue;
  if(cave(wx,h,wz)||cave(wx,h-1,wz))continue;
  const r2=ih(wx,79,wz);
  if(b===1){if(r<.006&&h>SEA+2){const n=1+(r2*3|0);for(let k=1;k<=n;k++)S(x,h+k,z,CACTUS)}}
  else if((b===2&&r<.035)||(b===0&&r<.004)){const th=4+(r2*3|0);
   for(let ly=h+th-2;ly<=h+th+1;ly++){const rad=ly>=h+th?1:2;for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){if(rad===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&ih(wx+dx,ly,wz+dz)<.6)continue;if(ly===h+th+1&&Math.abs(dx)+Math.abs(dz)>1)continue;if(!dx&&!dz&&ly<=h+th)continue;S(x+dx,ly,z+dz,LEAF)}}
   for(let k=1;k<=th;k++){const i=x+z*16+(h+k)*256;if(x>=0&&x<16&&z>=0&&z<16&&h+k<H){d[i]=LOG;if(h+k>maxY)maxY=h+k}}}
  else if((b===3&&r<.02)||(b===4&&h<=SEA+26&&r<.012)){const th=6+(r2*3|0);
   for(let ly=h+3;ly<=h+th+1;ly++){const k=h+th+1-ly;const rad=k===0?0:k===1?1:(k%2===0?1:Math.min(3,(k+1)>>1));for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){if(Math.abs(dx)+Math.abs(dz)>rad+1)continue;if(!dx&&!dz&&ly<=h+th)continue;S(x+dx,ly,z+dz,SLEAF)}}
   for(let k=1;k<=th;k++){if(x>=0&&x<16&&z>=0&&z<16&&h+k<H){d[x+z*16+(h+k)*256]=SLOG;if(h+k>maxY)maxY=h+k}}}
 }
 const Ed=edits.get(key(cx,cz));if(Ed)for(const[i,v]of Ed){d[i]=v;if(v){const y=(i/256)|0;if(y>maxY)maxY=y}}
 return{cx,cz,data:d,tint,maxY,mesh:null,wmesh:null,meshed:false};
}
let lcx=1e9,lcz=1e9,lc=null;
function getBlock(x,y,z){if(y<0)return BEDROCK;if(y>=H)return 0;const cx=x>>4,cz=z>>4;if(cx!==lcx||cz!==lcz){lc=chunks.get(key(cx,cz));lcx=cx;lcz=cz;}if(!lc)return -1;return lc.data[(x&15)+(z&15)*16+y*256]}
function ensureData(cx,cz){const k=key(cx,cz);let c=chunks.get(k);if(!c){c=genChunk(cx,cz);chunks.set(k,c);lcx=1e9;}return c}

// ---------- meshing ----------
const PW=18,PA=324;const pad=new Uint8Array(PA*H);const topS=new Int16Array(PA);
const POW=new Float32Array(H+2);for(let i=0;i<H+2;i++)POW[i]=Math.max(.06,Math.pow(.8,i));
function mkBuf(n){return{p:new Float32Array(n*3),u:new Float32Array(n*2),t:new Float32Array(n*3),l:new Float32Array(n*2),i:new Uint32Array(n*1.5),nv:0,ni:0,cap:n-64}}
const SB=mkBuf(260000),WB=mkBuf(120000);
function pv(B,x,y,z,u,v,r,g,b,l0,l1){const n=B.nv;B.p[n*3]=x;B.p[n*3+1]=y;B.p[n*3+2]=z;B.u[n*2]=u;B.u[n*2+1]=v;B.t[n*3]=r;B.t[n*3+1]=g;B.t[n*3+2]=b;B.l[n*2]=l0;B.l[n*2+1]=l1;B.nv=n+1}
function pq(B,b,flip){const i=B.ni,I=B.i;if(flip){I[i]=b+1;I[i+1]=b+2;I[i+2]=b+3;I[i+3]=b+1;I[i+4]=b+3;I[i+5]=b}else{I[i]=b;I[i+1]=b+1;I[i+2]=b+2;I[i+3]=b;I[i+4]=b+2;I[i+5]=b+3}B.ni=i+6}
const FACES=[[0,1,.8],[0,-1,.68],[1,1,1],[1,-1,.5],[2,1,.9],[2,-1,.6]];
const CP=[[0,0],[1,0],[1,1],[0,1]],CNR=[[0,0],[0,1],[1,1],[1,0]];const AOF=[.45,.65,.82,1];
const q=[0,0,0],o=[0,0,0],aoL=[0,0,0,0];
function OP(){return o[1]<0?1:o[1]>=H?0:OPAQ[pad[o[0]+o[2]*PW+o[1]*PA]]}
function geo(B){if(!B.ni)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(B.p.slice(0,B.nv*3),3));g.setAttribute('uv',new THREE.BufferAttribute(B.u.slice(0,B.nv*2),2));g.setAttribute('tint',new THREE.BufferAttribute(B.t.slice(0,B.nv*3),3));g.setAttribute('lt',new THREE.BufferAttribute(B.l.slice(0,B.nv*2),2));g.setIndex(new THREE.BufferAttribute(B.i.slice(0,B.ni),1));g.computeBoundingSphere();return g}
function buildMesh(ch){
 const cx=ch.cx,cz=ch.cz,X0=cx*16,Z0=cz*16;
 for(let pz=0;pz<PW;pz++)for(let px=0;px<PW;px++){const wx=X0+px-1,wz=Z0+pz-1,c=chunks.get(key(wx>>4,wz>>4)),b=px+pz*PW;
  if(!c){for(let y=0;y<H;y++)pad[b+y*PA]=STONE;topS[b]=H-1;continue}
  const dd=c.data,ci=(wx&15)+(wz&15)*16;let top=0;
  for(let y=0;y<H;y++)pad[b+y*PA]=dd[ci+y*256];
  for(let y=H-1;y>=0;y--){const v=pad[b+y*PA];if(v&&v!==WATER&&v!==LEAF&&v!==SLEAF&&!CROSS[v]){top=y;break}}topS[b]=top;}
 const LS=[];for(const g of glows.values())if(g[0]>X0-9&&g[0]<X0+25&&g[2]>Z0-9&&g[2]<Z0+25)LS.push(g);
 SB.nv=SB.ni=WB.nv=WB.ni=0;const tints=ch.tint;const my=Math.min(H-1,ch.maxY+1);
 for(let y=0;y<=my;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){
  const p=(x+1)+(z+1)*PW+y*PA,id=pad[p];if(!id)continue;
  const ci=(x+z*16)*3;
  if(CROSS[id]){if(SB.nv>SB.cap)continue;const t=TEX[id][2],u0=(t&15)/16+E,v0=1-((t>>4)+1)/16+E;const dp=topS[(x+1)+(z+1)*PW]-y,sky=dp>0?POW[dp]:1;
   let r=1,g=1,b=1;if(TINTB[id]){r=tints[ci];g=tints[ci+1];b=tints[ci+2]}const X=X0+x,Z=Z0+z;
   for(let dg=0;dg<2;dg++){const xa=dg?X+.85:X+.15,xb=dg?X+.15:X+.85,za=Z+.15,zb=Z+.85;
    for(let w=0;w<2;w++){const bs=SB.nv;pv(SB,xa,y,za,u0,v0,r,g,b,sky,0);pv(SB,xb,y,zb,u0+US,v0,r,g,b,sky,0);pv(SB,xb,y+1,zb,u0+US,v0+US,r,g,b,sky,0);pv(SB,xa,y+1,za,u0,v0+US,r,g,b,sky,0);
     const I=SB.i,i=SB.ni;if(w){I[i]=bs;I[i+1]=bs+2;I[i+2]=bs+1;I[i+3]=bs;I[i+4]=bs+3;I[i+5]=bs+2}else{I[i]=bs;I[i+1]=bs+1;I[i+2]=bs+2;I[i+3]=bs;I[i+4]=bs+2;I[i+5]=bs+3}SB.ni=i+6}}
   continue}
  const tx=TEX[id],isW=id===WATER,B=isW?WB:SB;if(B.nv>B.cap)continue;
  const lowTop=isW&&(y+1>=H||pad[p+PA]!==WATER),doAO=!isW&&id!==GLOW,glowF=id===GLOW;
  for(let f=0;f<6;f++){
   const F=FACES[f],a=F[0],s=F[1];let nx=x+1,ny=y,nz=z+1;if(a===0)nx+=s;else if(a===1)ny+=s;else nz+=s;
   const nid=ny<0?BEDROCK:ny>=H?0:pad[nx+nz*PW+ny*PA];
   if(isW){if(nid===WATER||OPAQ[nid])continue}else if(id===GLASS){if(nid===GLASS||OPAQ[nid])continue}else if(OPAQ[nid])continue;
   const t=a===1?(s>0?tx[0]:tx[1]):tx[2],u0=(t&15)/16+E,v0=1-((t>>4)+1)/16+E;
   let tR=1,tG=1,tB=1;const tb=TINTB[id];if(tb===2||(tb===1&&a===1&&s>0)){tR=tints[ci];tG=tints[ci+1];tB=tints[ci+2]}
   let sky=1;if(ny>=0&&ny<H){const dp=topS[nx+nz*PW]-ny;if(dp>0)sky=POW[dp];if(nid===WATER)sky*=Math.max(.35,1-(SEA-ny)*.06)}
   let tl=0;if(LS.length){const fx=X0+nx-.5,fy=ny+.5,fz=Z0+nz-.5;for(const g of LS){const v=1-Math.hypot(g[0]-fx,g[1]-fy,g[2]-fz)/8;if(v>tl)tl=v}}
   const sh=F[2],CC=s>0?CP:CNR,u=(a+1)%3,v=(a+2)%3,bs=B.nv;
   for(let k=0;k<4;k++){const cu=CC[k][0],cv=CC[k][1];q[0]=x;q[1]=y;q[2]=z;if(s>0)q[a]++;q[u]+=cu;q[v]+=cv;
    let lv=3;if(doAO){const su=cu?1:-1,sv=cv?1:-1;o[0]=nx;o[1]=ny;o[2]=nz;o[u]+=su;const s1=OP();o[v]+=sv;const c3=OP();o[u]-=su;const s2=OP();lv=s1&&s2?0:3-s1-s2-c3}
    aoL[k]=lv;const af=AOF[lv];let py=q[1];if(lowTop&&py===y+1)py=y+.875;
    const tu=a===2?cu:cv,tv=a===2?cv:cu;
    pv(B,X0+q[0],py,Z0+q[2],u0+tu*US,v0+tv*US,tR,tG,tB,glowF?1:sh*af*sky,glowF?1:sh*af*tl)}
   pq(B,bs,aoL[0]+aoL[2]<aoL[1]+aoL[3])}
 }
 for(const[m,B,mat]of[['mesh',SB,solidMat],['wmesh',WB,waterMat]]){if(ch[m]){scene.remove(ch[m]);ch[m].geometry.dispose();ch[m]=null}const g=geo(B);if(g){const me=new THREE.Mesh(g,mat);me.matrixAutoUpdate=false;if(m==='wmesh')me.renderOrder=1;scene.add(me);ch[m]=me}}
 ch.meshed=true;
}
const OFFS=[];for(let dz=-R;dz<=R;dz++)for(let dx=-R;dx<=R;dx++){const d=dx*dx+dz*dz;if(d<=R*R+1)OFFS.push([dx,dz,d])}OFFS.sort((a,b)=>a[2]-b[2]);
function stream(budget){const t0=performance.now();const pcx=Math.floor(pos.x)>>4,pcz=Math.floor(pos.z)>>4;
 for(const of of OFFS){const cx=pcx+of[0],cz=pcz+of[1];const c=chunks.get(key(cx,cz));if(c&&c.meshed)continue;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)ensureData(cx+dx,cz+dz);
  buildMesh(ensureData(cx,cz));if(performance.now()-t0>budget)return}}
function unload(){const pcx=Math.floor(pos.x)>>4,pcz=Math.floor(pos.z)>>4;for(const[k,c]of chunks){if(Math.max(Math.abs(c.cx-pcx),Math.abs(c.cz-pcz))>R+3){for(const m of['mesh','wmesh'])if(c[m]){scene.remove(c[m]);c[m].geometry.dispose()}chunks.delete(k)}}lcx=1e9}
function setBlock(x,y,z,v){if(y<1||y>=H)return false;const ck=key(x>>4,z>>4),c=chunks.get(ck);if(!c)return false;const i=(x&15)+(z&15)*16+y*256,old=c.data[i];c.data[i]=v;if(y>c.maxY)c.maxY=y;
 let Ed=edits.get(ck);if(!Ed)edits.set(ck,Ed=new Map());Ed.set(i,v);const gk=x+','+y+','+z;if(v===GLOW)glows.set(gk,[x+.5,y+.5,z+.5]);else glows.delete(gk);
 const rad=(v===GLOW||old===GLOW)?8:1;const own=chunks.get(ck);if(own.meshed)buildMesh(own);
 for(let cz=(z-rad)>>4;cz<=(z+rad)>>4;cz++)for(let cx=(x-rad)>>4;cx<=(x+rad)>>4;cx++){const n=chunks.get(key(cx,cz));if(n&&n!==own&&n.meshed)buildMesh(n)}return true}

// ---------- sky, clouds, particles, highlight ----------
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},glow:{value:new THREE.Color()}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(800,24,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 top,hor,glow,sunDir;varying vec3 vD;void main(){vec3 d=normalize(vD);float h=d.y;vec3 c=mix(hor,top,smoothstep(0.,.45,max(h,0.)));float s=max(dot(d,sunDir),0.);c+=glow*pow(s,5.)*.75*(1.-smoothstep(0.,.55,abs(h)));gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
function discTex(f){const c=document.createElement('canvas');c.width=c.height=64;f(c.getContext('2d'));return new THREE.CanvasTexture(c)}
const sunT=discTex(g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,240,1)');r.addColorStop(.3,'rgba(255,245,200,1)');r.addColorStop(.4,'rgba(255,210,120,.5)');r.addColorStop(1,'rgba(255,180,80,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const moonT=discTex(g=>{g.fillStyle='#dde3ee';g.beginPath();g.arc(32,32,18,0,7);g.fill();g.fillStyle='#b8bfcc';[[25,27,5],[38,36,4],[30,41,3],[40,24,3]].forEach(c=>{g.beginPath();g.arc(c[0],c[1],c[2],0,7);g.fill()})});
const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:sunT,fog:false,depthWrite:false,blending:THREE.AdditiveBlending,transparent:true}));sun.scale.set(110,110,1);sun.renderOrder=-8;scene.add(sun);
const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:moonT,fog:false,depthWrite:false,transparent:true}));moon.scale.set(70,70,1);moon.renderOrder=-8;scene.add(moon);
const stG=new THREE.BufferGeometry();{const a=new Float32Array(2700);const sr=mulberry(seed+7);for(let i=0;i<900;i++){const u=sr()*2-1,t=sr()*6.283,r=Math.sqrt(1-u*u);a[i*3]=r*Math.cos(t)*700;a[i*3+1]=u*700;a[i*3+2]=r*Math.sin(t)*700}stG.setAttribute('position',new THREE.BufferAttribute(a,3))}
const stars=new THREE.Points(stG,new THREE.PointsMaterial({color:0xffffff,size:1.8,sizeAttenuation:false,transparent:true,depthWrite:false,fog:false}));stars.renderOrder=-9;stars.frustumCulled=false;scene.add(stars);
const CLN=64;const cloudC=document.createElement('canvas');cloudC.width=cloudC.height=CLN;
{let a=new Float32Array(CLN*CLN);for(let i=0;i<a.length;i++)a[i]=ih(i%CLN,(i/CLN)|0,555);for(let p=0;p<3;p++){const nv=new Float32Array(a.length);for(let y=0;y<CLN;y++)for(let x=0;x<CLN;x++){let s=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)s+=a[((x+dx+CLN)%CLN)+((y+dy+CLN)%CLN)*CLN];nv[x+y*CLN]=s/9}a=nv}
 const th=[...a].sort((p,q)=>p-q)[(a.length*.66)|0];const g=cloudC.getContext('2d'),im=g.createImageData(CLN,CLN);for(let i=0;i<a.length;i++){im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=255;im.data[i*4+3]=a[i]>th?255:0}g.putImageData(im,0,0)}
const cloudT=new THREE.CanvasTexture(cloudC);cloudT.magFilter=cloudT.minFilter=THREE.NearestFilter;cloudT.generateMipmaps=false;cloudT.wrapS=cloudT.wrapT=THREE.RepeatWrapping;
const cloudU={map:{value:cloudT},off:{value:new THREE.Vector2()},cp:{value:new THREE.Vector2()},uDay:{value:1}};
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),new THREE.ShaderMaterial({uniforms:cloudU,transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`varying vec2 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform sampler2D map;uniform vec2 off,cp;uniform float uDay;varying vec2 vW;void main(){float a=texture2D(map,(vW+off)/768.).a;if(a<.5)discard;float f=1.-smoothstep(250.,700.,length(vW-cp));gl_FragColor=vec4(vec3(.96,.97,1.)*(.18+.82*uDay),.82*f);}`}));
clouds.rotation.x=-Math.PI/2;clouds.position.y=125;clouds.renderOrder=2;clouds.frustumCulled=false;scene.add(clouds);
const PMAX=600,pPos=new Float32Array(PMAX*3),pCol=new Float32Array(PMAX*3),pGeo=new THREE.BufferGeometry();
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const pMat=new THREE.PointsMaterial({size:.14,vertexColors:true});const pts=new THREE.Points(pGeo,pMat);pts.frustumCulled=false;scene.add(pts);const parts=[];
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0,transparent:true,opacity:.75}));hl.visible=false;scene.add(hl);
const ghost=new THREE.Mesh(new THREE.BoxGeometry(.98,.98,.98),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.16,depthWrite:false}));ghost.visible=false;scene.add(ghost);

// ---------- held block viewmodel ----------
const handScene=new THREE.Scene(),handCam=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.01,10);
const hGeo=new THREE.BoxGeometry(1,1,1),hUV0=hGeo.attributes.uv.array.slice();
{const c=new Float32Array(72),sh=[.8,.68,1,.5,.9,.6];for(let i=0;i<24;i++)c[i*3]=c[i*3+1]=c[i*3+2]=sh[i>>2];hGeo.setAttribute('color',new THREE.BufferAttribute(c,3))}
const hMat=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5});const hand=new THREE.Mesh(hGeo,hMat);hand.scale.setScalar(.42);handScene.add(hand);
function setHand(id){const uv=hGeo.attributes.uv.array,tx=TEX[id];for(let f=0;f<6;f++){const t=f===2?tx[0]:f===3?tx[1]:tx[2],u0=(t&15)/16+E,v0=1-((t>>4)+1)/16+E;for(let k=0;k<4;k++){const j=(f*4+k)*2;uv[j]=u0+hUV0[j]*US;uv[j+1]=v0+hUV0[j+1]*US}}hGeo.attributes.uv.needsUpdate=true}

// ---------- audio ----------
let AC=null,MG,muted=false,noiseB,windG;
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=.7;MG.connect(AC.destination);
 noiseB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const wb=AC.createBuffer(1,AC.sampleRate*4,AC.sampleRate),w=wb.getChannelData(0);let l=0;for(let i=0;i<w.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;w[i]=l*3.5}
 const ws=AC.createBufferSource();ws.buffer=wb;ws.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=480;windG=AC.createGain();windG.gain.value=0;ws.connect(lp);lp.connect(windG);windG.connect(MG);ws.start()}catch(e){AC=null}}
function noiseS(dur,freq,qv,gain){const s=AC.createBufferSource();s.buffer=noiseB;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=qv;const g=AC.createGain(),t=AC.currentTime;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(MG);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
function tone(f0,f1,dur,gain,type,delay){const o=AC.createOscillator();o.type=type||'sine';const g=AC.createGain(),t=AC.currentTime+(delay||0);o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+.03)}
const matOf=id=>[STONE,COBBLE,COAL,IRON,GOLD,BEDROCK].includes(id)?1:[SAND,SNOWG,SNOWB].includes(id)?2:[LOG,SLOG,PLANK,CACTUS].includes(id)?3:(id===GLASS||id===GLOW)?4:0;
const MF=[[420,1.2],[1100,1.5],[260,.7],[650,2.5],[2600,4]];
function sfx(kind,id){if(!AC||AC.state!=='running')return;const m=matOf(id),F=MF[m];
 if(kind==='break'){noiseS(.25,F[0],F[1],.9);noiseS(.12,F[0]*2,F[1],.4);if(m===4)tone(2400,1700,.25,.15,'triangle');if(m===3)tone(180,90,.12,.4,'triangle')}
 else if(kind==='place'){noiseS(.08,F[0]*.7,F[1],.7);tone(m===1?170:125,70,.09,.4)}
 else noiseS(.07,F[0],F[1],.22)}

// ---------- UI ----------
const hud=document.getElementById('hud'),ov=document.getElementById('ov'),helpEl=document.getElementById('help'),nameEl=document.getElementById('name'),waterEl=document.getElementById('water');
document.getElementById('sd').textContent=seed;
const HELP='H: hide controls\nWASD move · Mouse look\nSpace jump/swim/fly up\nDouble-tap W / hold R sprint\nShift sneak / fly down\nF or double-Space fly\nLeft click break (hold)\nRight click place (hold)\n1-9 / wheel select\nT skip time · M mute\nEsc / P pause';
let helpOn=false;
const hb=document.getElementById('hotbar');const slots=[];
function thumb(id){const c=document.createElement('canvas');c.width=c.height=36;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const tx=TEX[id];
 const dr=(t,m,k)=>{g.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);g.drawImage(atlas,(t&15)*16,(t>>4)*16,16,16,0,0,16,16);if(k){g.fillStyle='rgba(0,0,0,'+k+')';g.fillRect(0,0,16,16)}};
 dr(tx[0],[1,.5,-1,.5,18,1],0);dr(tx[2],[1,.5,0,1,2,9],.25);dr(tx[2],[1,-.5,0,1,18,17],.42);return c}
HOT.forEach((id,i)=>{const s=document.createElement('div');s.className='slot';const sp=document.createElement('span');sp.textContent=i+1;s.appendChild(thumb(id));s.appendChild(sp);hb.appendChild(s);slots.push(s)});
let sel=0,nameT=0;
function updHot(){slots.forEach((s,i)=>s.classList.toggle('sel',i===sel));setHand(HOT[sel]);nameEl.textContent=NAMES[HOT[sel]];nameEl.style.opacity=1;nameT=1.5}

// ---------- player ----------
const pos=new THREE.Vector3(),vel=new THREE.Vector3();let yaw=.8,pitch=0,onGround=false,flying=false,inWater=false,eyeUnder=false,eyeH=1.62,sneaking=false,sprinting=false,sprintTap=false;
const PH=1.8;
function solidAt(x,y,z){const b=getBlock(x,y,z);return b<0||SOLID[b]===1}
function hit(px,py,pz){for(let y=Math.floor(py);y<=Math.floor(py+PH-1e-3);y++)for(let z=Math.floor(pz-.3);z<=Math.floor(pz+.3);z++)for(let x=Math.floor(px-.3);x<=Math.floor(px+.3);x++)if(solidAt(x,y,z))return true;return false}
function support(px,py,pz){const y=Math.floor(py-.05);for(let z=Math.floor(pz-.3);z<=Math.floor(pz+.3);z++)for(let x=Math.floor(px-.3);x<=Math.floor(px+.3);x++)if(solidAt(x,y,z))return true;return false}
function moveY(d){const old=pos.y;pos.y+=d;if(hit(pos.x,pos.y,pos.z)){if(d<0){pos.y=Math.floor(pos.y)+1;onGround=true}else pos.y=Math.floor(pos.y+PH)-PH-.001;vel.y=0;if(hit(pos.x,pos.y,pos.z))pos.y=old}}
function moveA(ax,d,ground){const old=ax?pos.z:pos.x;if(ax)pos.z+=d;else pos.x+=d;
 if(hit(pos.x,pos.y,pos.z)){if(ax){pos.z=d>0?Math.floor(pos.z+.3)-.3-1e-4:Math.floor(pos.z-.3)+1.3+1e-4;vel.z=0}else{pos.x=d>0?Math.floor(pos.x+.3)-.3-1e-4:Math.floor(pos.x-.3)+1.3+1e-4;vel.x=0}
  if(hit(pos.x,pos.y,pos.z)){if(ax)pos.z=old;else pos.x=old}}
 else if(sneaking&&ground&&!support(pos.x,pos.y,pos.z)){if(ax){pos.z=old;vel.z=0}else{pos.x=old;vel.x=0}}}
let keys={};
function physics(dt){
 let fx=0,fz=0;if(keys.KeyW)fz+=1;if(keys.KeyS)fz-=1;if(keys.KeyD)fx+=1;if(keys.KeyA)fx-=1;
 const len=Math.hypot(fx,fz);if(len){fx/=len;fz/=len}
 const sy=Math.sin(yaw),cy=Math.cos(yaw),wx=-sy*fz+cy*fx,wz=-cy*fz-sy*fx;
 const shift=keys.ShiftLeft||keys.ShiftRight;sneaking=!flying&&shift;
 sprinting=(sprintTap||keys.KeyR)&&keys.KeyW&&fz>0&&!sneaking;
 const fb=getBlock(Math.floor(pos.x),Math.floor(pos.y+.4),Math.floor(pos.z));inWater=fb===WATER;
 let sp=flying?(sprinting?22:11):sneaking?1.4:sprinting?6.2:4.3;if(inWater&&!flying)sp*=.55;
 const acc=onGround||flying?14:inWater?6:3.5,k=Math.min(1,acc*dt);
 vel.x+=(wx*sp-vel.x)*k;vel.z+=(wz*sp-vel.z)*k;
 if(flying){let ty=0;if(keys.Space)ty+=sp;if(shift)ty-=sp;vel.y+=(ty-vel.y)*Math.min(1,10*dt)}
 else if(inWater){vel.y-=5*dt;if(vel.y<-2.2)vel.y=-2.2;if(keys.Space)vel.y=Math.min(vel.y+22*dt,3.4)}
 else{vel.y-=28*dt;if(vel.y<-55)vel.y=-55;if(keys.Space&&onGround){vel.y=8.5;onGround=false}}
 const dx=vel.x*dt,dy=vel.y*dt,dz=vel.z*dt,n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))/.35)||1;
 const was=onGround;onGround=false;
 for(let i=0;i<n;i++){moveY(dy/n);const g=was||onGround;moveA(0,dx/n,g);moveA(1,dz/n,g)}
 eyeH+=((sneaking?1.32:1.62)-eyeH)*Math.min(1,dt*12);
}
function ray(ox,oy,oz,dx,dy,dz,max){let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
 const tdx=dx?Math.abs(1/dx):1e30,tdy=dy?Math.abs(1/dy):1e30,tdz=dz?Math.abs(1/dz):1e30;
 let tmx=sx>0?(x+1-ox)*tdx:(ox-x)*tdx,tmy=sy>0?(y+1-oy)*tdy:(oy-y)*tdy,tmz=sz>0?(z+1-oz)*tdz:(oz-z)*tdz,nx=0,ny=0,nz=0,t=0;
 for(let it=0;it<64&&t<=max;it++){const b=getBlock(x,y,z);if(b<0)return null;if(b&&b!==WATER)return{x,y,z,nx,ny,nz,b};
  if(tmx<tmy&&tmx<tmz){x+=sx;t=tmx;tmx+=tdx;nx=-sx;ny=nz=0}else if(tmy<tmz){y+=sy;t=tmy;tmy+=tdy;ny=-sy;nx=nz=0}else{z+=sz;t=tmz;tmz+=tdz;nz=-sz;nx=ny=0}}
 return null}
let target=null,swing=0;
function burst(x,y,z,b){const c=AVG[TEX[b][2]];for(let i=0;i<26;i++){if(parts.length>=PMAX)parts.shift();const k=.7+Math.random()*.5;parts.push({x:x+.15+Math.random()*.7,y:y+.15+Math.random()*.7,z:z+.15+Math.random()*.7,vx:(Math.random()-.5)*4,vy:Math.random()*4+1,vz:(Math.random()-.5)*4,life:.7+Math.random()*.9,r:c[0]*k,g:c[1]*k,b:c[2]*k})}}
function updParts(dt){let n=0;for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue}p.vy-=18*dt;const ny=p.y+p.vy*dt;if(solidAt(Math.floor(p.x),Math.floor(ny),Math.floor(p.z))){p.vy=0;p.vx*=.6;p.vz*=.6}else p.y=ny;p.x+=p.vx*dt;p.z+=p.vz*dt}
 for(const p of parts){pPos[n*3]=p.x;pPos[n*3+1]=p.y;pPos[n*3+2]=p.z;pCol[n*3]=p.r;pCol[n*3+1]=p.g;pCol[n*3+2]=p.b;n++}pGeo.setDrawRange(0,n);pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true}
function doBreak(){const h=target;if(!h||h.b===BEDROCK)return;if(!setBlock(h.x,h.y,h.z,0))return;const ab=getBlock(h.x,h.y+1,h.z);if(ab>0&&CROSS[ab])setBlock(h.x,h.y+1,h.z,0);burst(h.x,h.y,h.z,h.b);sfx('break',h.b);swing=1}
function doPlace(){const h=target;if(!h)return;let x=h.x+h.nx,y=h.y+h.ny,z=h.z+h.nz;if(CROSS[h.b]){x=h.x;y=h.y;z=h.z}
 const cur=getBlock(x,y,z);if(cur<0||(cur&&cur!==WATER&&!CROSS[cur])||y<1||y>=H)return;
 if(x+1>pos.x-.3&&x<pos.x+.3&&y+1>pos.y&&y<pos.y+PH&&z+1>pos.z-.3&&z<pos.z+.3)return;
 const id=HOT[sel];if(setBlock(x,y,z,id)){sfx('place',id);swing=1}}

// ---------- input ----------
let locked=false,paused=true,mouseL=false,mouseR=false,mineT=0,placeT=0,lastW=0,lastSp=0;
function lockReq(){initAudio();if(AC&&AC.state==='suspended')AC.resume();try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{document.getElementById('go').textContent='Click again to resume'})}catch(e){}}
ov.addEventListener('click',lockReq);cv.addEventListener('click',()=>{if(!locked)lockReq()});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;paused=!locked;ov.style.display=locked?'none':'flex';document.getElementById('go').textContent='Click to play';mouseL=mouseR=false;keys={};sprintTap=false});
document.addEventListener('mousemove',e=>{if(!locked)return;const mx=e.movementX,my=e.movementY;if(Math.abs(mx)>300||Math.abs(my)>300)return;yaw-=mx*.0023;pitch-=my*.0023;pitch=Math.max(-1.55,Math.min(1.55,pitch))});
document.addEventListener('mousedown',e=>{if(!locked)return;e.preventDefault();if(e.button===0){mouseL=true;doBreak();mineT=.28}else if(e.button===2){mouseR=true;doPlace();placeT=.28}});
document.addEventListener('mouseup',e=>{if(e.button===0)mouseL=false;if(e.button===2)mouseR=false});
window.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('wheel',e=>{e.preventDefault();if(!locked||!e.deltaY)return;sel=(sel+(e.deltaY>0?1:-1)+9)%9;updHot()},{passive:false});
window.addEventListener('blur',()=>{keys={};mouseL=mouseR=false;sprintTap=false});
document.addEventListener('keydown',e=>{const c=e.code;if(locked&&!/^F(5|11|12)$/.test(c))e.preventDefault();if(!locked)return;keys[c]=true;if(e.repeat)return;const now=performance.now();
 if(/^Digit[1-9]$/.test(c)){sel=+c[5]-1;updHot()}
 else if(c==='KeyW'){if(now-lastW<300)sprintTap=true;lastW=now}
 else if(c==='KeyF'){flying=!flying;vel.y=0}
 else if(c==='Space'){if(now-lastSp<300){flying=!flying;vel.y=0;lastSp=0}else lastSp=now}
 else if(c==='KeyT')dayT=(dayT+.125)%1;
 else if(c==='KeyM'){muted=!muted;if(MG)MG.gain.value=muted?0:.7}
 else if(c==='KeyH'){helpOn=!helpOn;helpEl.textContent=helpOn?HELP:'H: show controls'}
 else if(c==='KeyP')document.exitPointerLock()});
document.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyW')sprintTap=false});
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=handCam.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();handCam.updateProjectionMatrix()});

// ---------- spawn ----------
let dayT=.04;
function findSpawn(){const GOOD=[GRASS,SAND,SNOWG,DIRT,STONE,SNOWB];
 for(let r=0;r<600;r+=3){const n=Math.max(1,Math.round(r*1.5));for(let i=0;i<n;i++){const a=i/n*6.2832,x=Math.round(Math.cos(a)*r)+8,z=Math.round(Math.sin(a)*r)+8;const C=col(x,z);if(C.h<=SEA+2||C.h>=SNOWL-6)continue;
  ensureData(x>>4,z>>4);let y=H-3;while(y>0&&getBlock(x,y,z)===0)y--;const b=getBlock(x,y,z);
  if(GOOD.includes(b)&&!SOLID[getBlock(x,y+1,z)]&&getBlock(x,y+1,z)!==WATER&&getBlock(x,y+2,z)===0&&getBlock(x,y+3,z)===0)return[x,y+1,z]}}return[8,H-10,8]}
const sp0=findSpawn();pos.set(sp0[0]+.5,sp0[1],sp0[2]+.5);
{const pcx=sp0[0]>>4,pcz=sp0[2]>>4;for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)ensureData(pcx+dx,pcz+dz);for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)buildMesh(chunks.get(key(pcx+dx,pcz+dz)))}
updHot();nameT=0;nameEl.style.opacity=0;

// ---------- main loop ----------
const C3=(r,g,b)=>new THREE.Color(r,g,b);
const DTOP=C3(.32,.55,.95),NTOP=C3(.015,.02,.06),DHOR=C3(.68,.82,.98),NHOR=C3(.05,.07,.14),DUSK=C3(1,.55,.3),GLW=C3(1,.5,.2),UW=C3(.08,.22,.45);
const tmpC=new THREE.Color(),dirV=new THREE.Vector3();
let last=performance.now(),fpsC=0,fpsT=0,fps=0,gtime=0,frame=0,hudT=0,stepD=0,fov=72,cloudX=0,bob=0;
document.addEventListener('visibilitychange',()=>{last=performance.now()});
function loop(now){requestAnimationFrame(loop);let dt=(now-last)/1000;last=now;if(dt>.05)dt=.05;if(dt<0)dt=0;
 fpsC++;fpsT+=dt;if(fpsT>=.5){fps=Math.round(fpsC/fpsT);fpsC=0;fpsT=0}
 if(!paused){gtime+=dt;dayT=(dayT+dt/600)%1;physics(dt);
  if(mouseL){mineT-=dt;if(mineT<=0){doBreak();mineT=.28}}
  if(mouseR){placeT-=dt;if(placeT<=0){doPlace();placeT=.28}}
  updParts(dt);cloudX+=dt*1.6;swing=Math.max(0,swing-dt*5);
  const hs=Math.hypot(vel.x,vel.z);
  if(onGround&&!flying&&hs>1){stepD+=hs*dt;bob+=hs*dt*2.2;if(stepD>(sprinting?2.1:1.7)){stepD=0;const b=getBlock(Math.floor(pos.x),Math.floor(pos.y-.1),Math.floor(pos.z));if(b>0)sfx('step',b)}}
  if(AC&&windG){const tgt=muted?0:.05+.03*Math.sin(gtime*.3)+(pos.y>SEA+30?.04:0);windG.gain.setTargetAtTime(tgt,AC.currentTime,.5);
   const dl=UN.uDay.value;if(AC.state==='running'&&!eyeUnder){if(dl>.6&&Math.random()<dt*.22){const f=2600+Math.random()*1400,n=2+(Math.random()*3|0);for(let i=0;i<n;i++)tone(f*(1+i*.08),f*1.35,.09,.04,'sine',i*.13)}
    if(dl<.35&&Math.random()<dt*.6)for(let i=0;i<3;i++)tone(4300,4350,.03,.018,'square',i*.06)}}
  if(nameT>0){nameT-=dt;if(nameT<=0)nameEl.style.opacity=0}
 }
 stream(paused?5:6);if(++frame%45===0)unload();
 // camera
 camera.position.set(pos.x,pos.y+eyeH,pos.z);camera.rotation.set(pitch,yaw,0);
 const tf=(sprinting&&!paused&&Math.hypot(vel.x,vel.z)>3)?84:72;if(Math.abs(fov-tf)>.01){fov+=(tf-fov)*Math.min(1,dt*7);camera.fov=fov;camera.updateProjectionMatrix()}
 camera.updateMatrixWorld();camera.getWorldDirection(dirV);
 target=ray(camera.position.x,camera.position.y,camera.position.z,dirV.x,dirV.y,dirV.z,5);
 if(target){hl.visible=true;hl.position.set(target.x+.5,target.y+.5,target.z+.5);let x=target.x+target.nx,y=target.y+target.ny,z=target.z+target.nz;if(CROSS[target.b]){x=target.x;y=target.y;z=target.z}
  const cur=getBlock(x,y,z),ok=cur>=0&&(!cur||cur===WATER||CROSS[cur])&&!(x+1>pos.x-.3&&x<pos.x+.3&&y+1>pos.y&&y<pos.y+PH&&z+1>pos.z-.3&&z<pos.z+.3)&&y>=1&&y<H;
  ghost.visible=ok;if(ok)ghost.position.set(x+.5,y+.5,z+.5)}else{hl.visible=false;ghost.visible=false}
 // sky
 const a=dayT*Math.PI*2,sy=Math.sin(a);skyU.sunDir.value.set(Math.cos(a),sy,.25).normalize();
 const day=ss(-.18,.25,sy),dusk=Math.max(0,1-Math.abs(sy)/.35)*ss(-.3,0,sy+.1);
 skyU.top.value.copy(NTOP).lerp(DTOP,day);tmpC.copy(NHOR).lerp(DHOR,day).lerp(DUSK,dusk*.55);skyU.hor.value.copy(tmpC);skyU.glow.value.copy(GLW).multiplyScalar(dusk+.12*day);
 const dl=.13+.87*day;UN.uDay.value=dl;UN.uTime.value=gtime;
 const ey=camera.position.y,eb=getBlock(Math.floor(pos.x),Math.floor(ey),Math.floor(pos.z));eyeUnder=eb===WATER&&(ey-Math.floor(ey))<.86;
 if(eyeUnder){UN.fogColor.value.copy(UW).multiplyScalar(.3+.7*dl);UN.fogNear.value=1;UN.fogFar.value=22;waterEl.style.display='block'}
 else{UN.fogColor.value.copy(tmpC);UN.fogNear.value=R*16*.45;UN.fogFar.value=R*16-8;waterEl.style.display='none'}
 renderer.setClearColor(UN.fogColor.value);
 sky.position.copy(camera.position);stars.position.copy(camera.position);stars.rotation.z=a;stars.material.opacity=Math.max(0,1-day*1.4);stars.visible=day<.75;
 sun.position.copy(camera.position).addScaledVector(skyU.sunDir.value,600);moon.position.copy(camera.position).addScaledVector(skyU.sunDir.value,-600);
 clouds.position.set(camera.position.x,125,camera.position.z);cloudU.off.value.set(cloudX,0);cloudU.cp.value.set(camera.position.x,camera.position.z);cloudU.uDay.value=dl;
 pMat.color.setScalar(Math.max(.3,dl));hMat.color.setScalar(Math.max(.3,dl));
 // hand
 const hb2=Math.sin(bob*3.1)*.03,hv=Math.abs(Math.cos(bob*3.1))*.025;hand.position.set(.62+hb2,-.58+hv+swing*.12,-1.05-swing*.15);hand.rotation.set(.18-swing*.9,.7,0);
 // hud
 hudT-=dt;if(hudT<=0){hudT=.2;const bx=Math.floor(pos.x),bz=Math.floor(pos.z);const hr=((dayT*24+6)%24),hh=hr|0,mm=((hr-hh)*60)|0;
  hud.textContent=`FPS ${fps}\nXYZ ${bx} ${Math.floor(pos.y)} ${bz}\nSeed ${seed}\nBiome ${BIOMES[col(bx,bz).b]}\nTime ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}${flying?'\nFlying':''}${muted?'\nMuted':''}`}
 renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(handScene,handCam);
}
requestAnimationFrame(loop);
</script>
</body>
</html>
```
