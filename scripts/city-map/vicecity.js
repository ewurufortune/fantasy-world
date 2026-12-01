// Fantasy World's map: The Realms, one painterly continent (the internal city id stays vicecity, so saves, map art and
// tests keep working). Builds the land in three.js as a model table: a heightfield painted by hand-rolled brushwork,
// built landmarks with their names painted on banners, villages, forests and ships, rendered from a fixed high 3/4
// camera. Writes the image plus metadata (pin boxes, the riders' and carts' road loops, sea lanes, the dragon's flight)
// the app overlays its animations on.
// North is the cold country under the Wall (Castle Black, Winterfell), the Highland glens with Hogwarts on its loch and
// snowy Hogsmeade are in the north-west, the Shire, Bree and Rivendell in the middle-west, the Grey Havens on the west
// coast, Narnia (the Lantern Waste, Cair Paravel) on the south-west coast, Minas Tirith against the White Mountains in
// the south, Mordor and Mount Doom in the south-east, King's Landing on Blackwater Bay in the east-middle, and the
// Continent (Novigrad on the Pontar delta, Kaer Morhen in the Blue Mountains) in the east. Sea round the edges.
// ?debug=1 renders straight down, to check the layout. ?cars=1 renders the riders' sprite sheet, ?sprite=1 the dragon.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const Q=new URLSearchParams(location.search);
const SCALE=+(Q.get('scale')||1), NIGHT=Q.get('night')==='1', AO=Q.get('ao')!=='0', DEBUG=Q.get('debug')==='1';
const MW=2000,MH=1200;
// Each place's pin, in map units: the same `at` spots as docs/world.md and src/classic/cities/vicecity.tsx.
export const PLACES={
 winterfell:[950,280],castleblack:[900,90],kingslanding:[1300,560],minastirith:[960,860],rivendell:[730,520],hobbiton:[250,640],
 bree:[470,620],hogwarts:[300,170],hogsmeade:[470,250],novigrad:[1720,420],kaermorhen:[1780,180],cairparavel:[420,1040],
 lanternwaste:[200,900],mountdoom:[1260,1000],club:[1820,520],events:[1420,480],home:[520,700],court:[1240,470],police:[1360,650],
 yacht:[80,560],
};
// How each landmark sits under its pin: dy map units below the pin (so the pin floats over the building), the height
// of the flattened ground it stands on (h) and that pad's radius in map units (r, 0 for none).
const SITES={
 winterfell:{dy:34,h:5,r:62},castleblack:{dy:26,h:4,r:50},kingslanding:{dy:26,h:4,r:34},minastirith:{dy:44,h:4,r:60},
 rivendell:{dy:26,h:4,r:40},hobbiton:{dy:22,h:5,r:52},bree:{dy:26,h:6,r:46},hogwarts:{dy:42,h:22,r:58},hogsmeade:{dy:24,h:6,r:48},
 novigrad:{dy:26,h:3,r:0},kaermorhen:{dy:36,h:34,r:50},cairparavel:{dy:32,h:6,r:44},lanternwaste:{dy:24,h:5,r:46},
 mountdoom:{dy:108,h:2,r:18},club:{dy:24,h:3,r:0},events:{dy:22,h:4,r:52},home:{dy:22,h:5,r:32},court:{dy:28,h:16,r:40},
 police:{dy:22,h:4,r:30},yacht:{dy:20,h:-2,r:0},
};

// ---------- random and noise ----------
let seed=20261201;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
function hash(i,j){let h=Math.imul(i,374761393)+Math.imul(j,668265263)+1013;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;}
function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,y,o=4){let s=0,a=.5,f=1,n=0;for(let k=0;k<o;k++){s+=a*vnoise(x*f+k*17.3,y*f-k*9.1);n+=a;f*=2.03;a*=.5;}return s/n;}
function ridged(x,y){let s=0,a=.5,f=1,n=0;for(let k=0;k<4;k++){s+=a*(1-Math.abs(vnoise(x*f+k*5.7,y*f+k*3.1)*2-1));n+=a;f*=2.1;a*=.5;}return s/n;}

// ---------- camera and the map<->ground mapping ----------
// Straight up the continent from the south, 50 degrees down: map x is world x, map y runs toward the camera (+z).
const ELEV=50*Math.PI/180;
const cam=new THREE.OrthographicCamera(-MW/2,MW/2,MH/2,-MH/2,10,12000);
{const D=5000;cam.position.set(0,Math.sin(ELEV)*D,Math.cos(ELEV)*D);cam.lookAt(0,0,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();}
const FWD=new THREE.Vector3();cam.getWorldDirection(FWD);
// the world point at height h that the camera sees at map point (mx,my)
function m2w(mx,my,h=0){const v=new THREE.Vector3(mx/MW*2-1,1-my/MH*2,-1).unproject(cam);const t=(h-v.y)/FWD.y;return {x:v.x+FWD.x*t,z:v.z+FWD.z*t};}
const _p=new THREE.Vector3();
function w2m(x,y,z){_p.set(x,y,z).project(cam);return {x:(_p.x+1)/2*MW,y:(1-_p.y)/2*MH};}
const g0=w2m(0,0,0),gx=w2m(1,0,0),gz=w2m(0,0,1);
const A={a:gx.x-g0.x,b:gz.x-g0.x,c:gx.y-g0.y,d:gz.y-g0.y,e:g0.x,f:g0.y};
// ground (y=0) world point -> map point. The terrain is defined in these "ground map" coordinates.
const gm=(x,z)=>({x:A.a*x+A.b*z+A.e,y:A.c*x+A.d*z+A.f});
const KZ=A.d;// map units per world unit of depth
const KH=w2m(0,1,0).y-g0.y;// map units per world unit of height (negative: up the screen)
const corners=[m2w(0,0),m2w(MW,0),m2w(0,MH),m2w(MW,MH)];
const WB={x0:Math.min(...corners.map(c=>c.x))-160,x1:Math.max(...corners.map(c=>c.x))+160,z0:Math.min(...corners.map(c=>c.z))-320,z1:Math.max(...corners.map(c=>c.z))+120};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;
const W=(p)=>{const w=m2w(p[0],p[1]);return [w.x,w.z];};// ground map point -> world [x,z]

// ---------- geography, in ground map coordinates ----------
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function lineDist(mx,my,pts){let d=1e9;for(let i=0;i<pts.length-1;i++)d=Math.min(d,segDist(mx,my,...pts[i],...pts[i+1]));return d;}
function chaikin(pts,n=3,closed=true){let p=pts;for(let k=0;k<n;k++){const o=[];const L=p.length;for(let i=0;i<(closed?L:L-1);i++){const a=p[i],b=p[(i+1)%L];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}if(!closed){o.unshift(p[0]);o.push(p[L-1]);}p=o;}return p;}
const wob=(pts,amp=6)=>pts.map(([x,y],i)=>[x+amp*Math.sin(i*1.7+x/37),y+amp*Math.cos(i*1.3+y/29)]);
const ell=(x,y,rx,ry,n=40,rot=0)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;const u=Math.cos(a)*rx*(1+.07*Math.sin(a*3)),v=Math.sin(a)*ry*(1+.06*Math.cos(a*2));return [x+u*Math.cos(rot)-v*Math.sin(rot),y+u*Math.sin(rot)+v*Math.cos(rot)];});
// the continent's coast, clockwise from the north-west; the far north runs off the top of the map
const COAST=chaikin(wob([
 [150,-260],[2200,-260],[2010,-40],[1975,120],[1958,250],[1940,340],[1925,420],[1935,500],[1962,580],[1915,650],[1800,690],
 [1660,712],[1540,722],[1450,712],[1395,705],[1330,728],[1262,748],[1215,780],[1238,840],[1330,868],[1480,858],[1640,842],[1800,820],
 [1905,840],[1940,905],[1880,1000],[1810,1092],[1700,1150],[1560,1160],[1400,1172],[1250,1170],[1100,1150],[960,1128],[820,1116],
 [690,1120],[560,1104],[480,1094],[462,1112],[430,1124],[392,1116],[372,1096],[320,1084],[240,1066],[160,1016],[112,944],[92,850],
 [100,760],[118,684],[122,628],[110,604],[104,574],[110,542],[118,500],[112,440],[122,360],[104,280],[118,190],[146,90],[140,-60],
],5),3);
// Hogwarts' loch, Rivendell's pools and a tarn in the Shire
const LAKES=[ell(270,294,92,24,44,.05),ell(338,700,16,8)];
// rivers: points and width
const RIVERS=[
 {pts:chaikin([[1440,232],[1520,292],[1590,350],[1640,420],[1680,480],[1760,492],[1860,474],[1990,456]],3,false),w:12},// the Pontar
 {pts:chaikin([[1880,476],[1940,500],[1995,520]],2,false),w:8},// its southern mouth
 {pts:chaikin([[1010,560],[1080,622],[1150,690],[1230,770]],3,false),w:9},// the Blackwater Rush
 {pts:chaikin([[1020,640],[1060,730],[1092,820],[1072,920],[1060,1020],[1040,1200]],3,false),w:12},// the Great River past Minas Tirith
 {pts:chaikin([[400,400],[372,500],[372,600],[360,720],[330,840],[306,960],[296,1120]],3,false),w:9},// the Brandywine
 {pts:chaikin([[724,590],[704,640],[660,700],[600,750],[540,790],[506,840],[488,930],[480,1010],[490,1140]],3,false),w:9},// the Bruinen and the Great River of Narnia
];
// mountain ridges: points, half-width, peak height, noise scale
const RIDGES=[
 {pts:[[120,40],[260,70],[400,92],[540,96],[600,60]],w:72,h:120,n:60},// the Highlands behind Hogwarts
 {pts:[[540,-40],[520,20],[470,50]],w:70,h:140,n:50},// where the Wall meets the western peaks
 {pts:[[1420,-20],[1500,30],[1560,40]],w:70,h:140,n:50},// and the eastern ones
 {pts:[[1540,40],[1660,86],[1740,96],[1860,86],[1990,130]],w:64,h:150,n:55},// the Blue Mountains round Kaer Morhen
 {pts:[[1880,170],[1940,240]],w:44,h:90,n:40},
 {pts:[[780,330],[830,410],[852,500],[846,600],[812,670]],w:40,h:110,n:28},// the Misty Mountains east of Rivendell
 {pts:[[620,770],[740,792],[860,798],[960,792],[1040,772]],w:42,h:120,n:30},// the White Mountains behind Minas Tirith
 {pts:[[1118,890],[1138,970],[1150,1050],[1140,1130]],w:32,h:95,n:30},// the Mountains of Shadow
 {pts:[[1190,895],[1300,888],[1420,892],[1560,900]],w:26,h:64,n:30},// and the Ash Mountains along the bay
 {pts:[[1700,900],[1800,960],[1840,1050]],w:40,h:80,n:35},
 {pts:[[60,1000],[100,1100]],w:40,h:50,n:30},
];
// single hills (gaussian), mesas with cliff faces (plateau) and the volcano
const HILLS=[
 // the Shire's round hills
 [180,600,26,16],[210,690,30,14],[300,610,24,12],[290,720,26,13],[150,660,22,10],[330,560,20,10],[230,560,22,10],[160,740,24,12],
 // Bree-hill
 [455,590,40,16],
 // the Weather Hills, the downs, the Hogsmeade slopes
 [600,440,46,22],[400,520,30,14],[560,330,40,22],[620,250,48,30],
 [820,380,30,40],[856,470,28,46],[848,560,30,40],
 // Mindolluin behind Minas Tirith
 [960,812,58,120],
 // Aegon's High Hill under the Red Keep, and the Hill of Rhaenys
 [1240,505,40,10],[1350,520,22,6],
 // round Kaer Morhen
 [1700,200,40,70],[1880,230,40,60],[1690,280,40,30],
 // Winterfell's wolfswood hills, the north
 [820,230,50,20],[1080,250,60,24],[1180,160,60,40],[700,160,60,30],
 // Narnia's downs
 [300,960,40,14],[540,980,40,16],[640,900,50,24],
 // the east
 [1530,520,50,16],[1600,620,40,12],[1230,350,60,22],[1400,320,60,26],
];
const MESAS=[[730,500,60,54,8]];// Rivendell's cliffs: x,y,radius,height,cliff width
const VOLCANO={x:1260,y:1046,r:84,h:140};
// Mordor's ash plains
const MORDOR=chaikin([[1150,880],[1600,890],[1820,880],[1880,980],[1760,1130],[1500,1150],[1250,1150],[1150,1120]],2);

// ---------- land masks, rendered in ground map space ----------
const MK={x0:-300,y0:-400,w:2600,h:1900};
let LANDPX,COASTB,RIVPX,RIVB;
function pathOn(g,pts,close=true){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();}
function buildMasks(){
 const mk=()=>{const c=document.createElement('canvas');c.width=MK.w;c.height=MK.h;return c;};
 const land=mk(),g=land.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,MK.w,MK.h);g.translate(-MK.x0,-MK.y0);
 g.fillStyle='#fff';pathOn(g,COAST);g.fill();g.fillStyle='#000';for(const l of LAKES){pathOn(g,l);g.fill();}
 const river=mk(),r=river.getContext('2d');r.fillStyle='#000';r.fillRect(0,0,MK.w,MK.h);r.translate(-MK.x0,-MK.y0);r.strokeStyle='#fff';r.lineCap='round';r.lineJoin='round';
 for(const rv of RIVERS){const n=rv.pts.length;for(let i=0;i<n-1;i++){r.lineWidth=rv.w*(.55+.45*i/n);r.beginPath();r.moveTo(...rv.pts[i]);r.lineTo(...rv.pts[i+1]);r.stroke();}}
 const read=(c,blur)=>{let src=c;if(blur){const b=mk(),bg=b.getContext('2d');bg.fillStyle='#000';bg.fillRect(0,0,MK.w,MK.h);bg.filter=`blur(${blur}px)`;bg.drawImage(c,0,0);src=b;}
  const d=src.getContext('2d').getImageData(0,0,MK.w,MK.h).data;const o=new Uint8Array(MK.w*MK.h);for(let i=0;i<o.length;i++)o[i]=d[i*4];return o;};
 LANDPX=read(land,0);COASTB=read(land,18);RIVPX=read(river,0);RIVB=read(river,5);
}
function samp(a,mx,my){const x=mx-MK.x0,y=my-MK.y0;const i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=MK.w-1||j>=MK.h-1)return 0;const fx=x-i,fy=y-j,k=j*MK.w+i;
 return ((a[k]*(1-fx)+a[k+1]*fx)*(1-fy)+(a[k+MK.w]*(1-fx)+a[k+MK.w+1]*fx)*fy)/255;}
const isLand=(mx,my)=>samp(LANDPX,mx,my)>.5;
const isRiver=(mx,my)=>samp(RIVPX,mx,my)>.5;
const isWaterM=(mx,my)=>!isLand(mx,my)||isRiver(mx,my);
const SEA=-2;
// landmark pads: filled in once the anchors are known
const PADS=[];
// terrain height at a ground map point
function heightAt(mx,my){
 if(!isLand(mx,my))return SEA;
 const L=samp(COASTB,mx,my),ramp=smooth(.5,.9,L);
 let h=.6+ramp*(2.5+fbm(mx/110,my/110,3)*6);
 for(const r of RIDGES){const d=lineDist(mx,my,r.pts);if(d<r.w){const f=1-d/r.w;h+=r.h*Math.pow(f,1.3)*(.3+.7*ridged(mx/r.n,my/r.n))*(.55+.75*fbm(mx/70+3,my/70-5,3))*ramp;}}
 for(const [x,y,rad,hh] of HILLS){const d2=((mx-x)**2+(my-y)**2)/(rad*rad);if(d2<9)h+=hh*Math.exp(-d2)*(.8+.4*fbm(mx/30,my/30,2))*ramp;}
 for(const [x,y,rad,hh,cw] of MESAS){const d=Math.hypot(mx-x,(my-y)*1.3);h+=hh*smooth(rad+cw,rad,d)*(.92+.16*fbm(mx/14,my/14,2));}
 {const d=Math.hypot(mx-VOLCANO.x,(my-VOLCANO.y)*1.25);if(d<VOLCANO.r){const f=1-d/VOLCANO.r,a=Math.atan2(my-VOLCANO.y,mx-VOLCANO.x);
  h+=VOLCANO.h*Math.pow(f,1.25)*(1+.06*Math.sin(a*11+fbm(mx/20,my/20,2)*4))-(d<VOLCANO.r*.13?VOLCANO.h*.22*smooth(VOLCANO.r*.13,0,d):0);}}
 for(const p of PADS){const d=Math.hypot(mx-p.x,(my-p.y)*1.25);if(d<p.r+28)h=lerp(p.h,h,smooth(p.r,p.r+28,d));}
 const rv=samp(RIVB,mx,my);if(rv>.02){if(isRiver(mx,my))return -1.4;h=lerp(h,0,Math.min(1,rv*1.6));}
 return h;
}

// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.3:1.0;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0a1630':'#3f86a8');
// warm late-afternoon light from the west; at night a cold moon and every torch lit
const hemi=new THREE.HemisphereLight(NIGHT?'#4766a8':'#d9e8ff',NIGHT?'#1a2236':'#8a7a5c',NIGHT?0.9:0.78);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#a9c2ff':'#ffe2b8',NIGHT?0.75:2.9);
sun.position.set(-1500,1650,700);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=8000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.8;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);
scene.add(sun);

// ---------- textures and materials ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TU=16;// world units per texture repeat
const speck=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${rnd()<.5?0:255},${rnd()<.5?0:255},${rnd()<.5?0:255},${rr(0,a)})`;g.fillRect(rnd()*w,rnd()*h,rr(1,4),rr(1,3));}};
// stone courses, with or without small arched windows; the lit version is black with the windows glowing
function stoneTex(win,lit){return canvasTex(256,256,(g,w,h)=>{
 if(lit){g.fillStyle='#000';g.fillRect(0,0,w,h);}else{g.fillStyle='#d8d6d0';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=16)for(let x=(y/16)%2*20-20;x<w;x+=40){const v=rr(-16,16);g.fillStyle=`rgb(${200+v},${198+v},${192+v})`;g.fillRect(x+1,y+1,38,14);}
  g.fillStyle='rgba(60,55,50,.25)';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,2);speck(g,w,h,600,.08);}
 if(win)for(const [x,y] of [[64,96],[192,96],[64,224],[192,224]]){if(lit){if(rnd()<.7){g.fillStyle=pick(['#ffd27a','#ffc35c','#ffe3a6']);g.beginPath();g.moveTo(x-9,y);g.lineTo(x-9,y-26);g.arc(x,y-26,9,Math.PI,0);g.lineTo(x+9,y);g.fill();}}
  else{g.fillStyle='#3b3a40';g.beginPath();g.moveTo(x-9,y);g.lineTo(x-9,y-26);g.arc(x,y-26,9,Math.PI,0);g.lineTo(x+9,y);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x-11,y,22,3);}}
});}
// half-timbered plaster: dark beams, small leaded windows
function timberTex(lit){return canvasTex(256,256,(g,w,h)=>{
 if(lit){g.fillStyle='#000';g.fillRect(0,0,w,h);for(const [x,y] of [[40,60],[168,60],[40,188],[168,188]])if(rnd()<.6){g.fillStyle=pick(['#ffcf6e','#ffb950','#ffe0a0']);g.fillRect(x,y,48,40);}return;}
 g.fillStyle='#efe6d2';g.fillRect(0,0,w,h);speck(g,w,h,500,.06);
 g.fillStyle='#5a3d28';for(let y=0;y<h;y+=128){g.fillRect(0,y,w,10);}for(let x=0;x<w;x+=128){g.fillRect(x,0,10,h);}
 g.strokeStyle='#5a3d28';g.lineWidth=7;for(let y=0;y<h;y+=128)for(let x=0;x<w;x+=128){g.beginPath();g.moveTo(x+10,y+118);g.lineTo(x+40,y+10);g.moveTo(x+118,y+118);g.lineTo(x+88,y+10);g.stroke();}
 for(const [x,y] of [[40,60],[168,60],[40,188],[168,188]]){g.fillStyle='#4a5a66';g.fillRect(x,y,48,40);g.strokeStyle='#d9cfb8';g.lineWidth=2;g.strokeRect(x+12,y,24,40);g.fillStyle='#5a3d28';g.fillRect(x-4,y+40,56,5);}
});}
function plasterTex(lit){return canvasTex(256,256,(g,w,h)=>{
 if(lit){g.fillStyle='#000';g.fillRect(0,0,w,h);for(const [x,y] of [[48,70],[176,70],[48,198],[176,198]])if(rnd()<.55){g.fillStyle=pick(['#ffd27a','#ffc35c','#ffe3a6']);g.fillRect(x-12,y-26,24,36);}return;}
 g.fillStyle='#f1e9da';g.fillRect(0,0,w,h);speck(g,w,h,700,.07);
 for(const [x,y] of [[48,70],[176,70],[48,198],[176,198]]){g.fillStyle='#4b4a52';g.fillRect(x-12,y-26,24,36);g.fillStyle='#8a5a3a';g.fillRect(x-15,y+10,30,4);}
});}
function roofTex(kind){return canvasTex(128,128,(g,w,h)=>{
 g.fillStyle='#fff';g.fillRect(0,0,w,h);
 if(kind==='thatch'){for(let i=0;i<900;i++){g.strokeStyle=`rgba(${rnd()<.5?60:255},${rnd()<.5?45:240},20,${rr(.05,.2)})`;g.lineWidth=1;const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rr(-2,2),y+rr(6,14));g.stroke();}return;}
 for(let y=0;y<h;y+=16){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,y+13,w,3);for(let x=(y/16)%2*8;x<w;x+=16){g.fillStyle=`rgba(0,0,0,${rr(0,.14)})`;g.fillRect(x,y,15,13);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+14,y,2,13);}}
});}
const TEX={stone:stoneTex(false),stonewin:stoneTex(true),timber:timberTex(false),plaster:plasterTex(false),tile:roofTex('tile'),thatch:roofTex('thatch'),
 stonewinLit:NIGHT?stoneTex(true,true):null,timberLit:NIGHT?timberTex(true):null,plasterLit:NIGHT?plasterTex(true):null};
const MATS={};
// a textured wall; at night its windows glow
function wall(kind,color){const k='w'+kind+color;if(MATS[k])return MATS[k];
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:.9});
 if(NIGHT&&TEX[kind+'Lit']){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEX[kind+'Lit'];m.emissiveIntensity=2.2;}
 return MATS[k]=m;}
function roof(color,kind='tile'){const k='r'+kind+color;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:.85});}
function flat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){const k='g'+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.35,roughness:.5});}
const fire=()=>glow('#ffa040',NIGHT?2.4:1.6);

// ---------- geometry: every part is merged per material into its group ----------
function put(g,mat,geo,m){let p=g.userData.parts;if(!p)p=g.userData.parts=new Map();let a=p.get(mat);if(!a){a=[];p.set(mat,a);}
 const q=geo.index?geo.toNonIndexed():geo.clone();if(m)q.applyMatrix4(m);
 if(!q.attributes.uv)q.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count*2),2));
 for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')q.deleteAttribute(k);a.push(q);}
function bake(g){const p=g.userData.parts;if(!p)return;for(const [mat,a] of p){const m=new THREE.Mesh(mergeGeometries(a),mat);m.castShadow=m.receiveShadow=true;g.add(m);}p.clear();}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
const M4e=(x,y,z,rx,ry,rz,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz));
function uvScale(geo,su,sv){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*su,uv.getY(i)*sv);return geo;}
// a box standing on y=0 with its texture at world scale
function boxGeo(w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
 for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/TU,uv.getY(i)*dims[f][1]/TU);}return geo.translate(0,h/2,0);}
const cylGeo=(rt,rb,h,seg=16,ts=0,tl=Math.PI*2)=>uvScale(new THREE.CylinderGeometry(rt,rb,h,seg,1,false,ts,tl),Math.max(rt,rb)*tl/TU,h/TU).translate(0,h/2,0);
const coneGeo=(r,h,seg=16)=>uvScale(new THREE.ConeGeometry(r,h,seg),r*Math.PI*2/TU,h/TU).translate(0,h/2,0);
function gableGeo(w,h,d){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.lineTo(-w/2,0);const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return uvScale(g,1/TU,1/TU);}
const sphereGeo=(seg=16)=>new THREE.SphereGeometry(1,seg,Math.max(6,seg*.6|0));
const domeGeo=(seg=24)=>new THREE.SphereGeometry(1,seg,seg/2|0,0,Math.PI*2,0,Math.PI/2);
// shorthands that add into a group (y is the base)
const B=(g,mat,x,y,z,w,h,d,ry=0)=>put(g,mat,boxGeo(w,h,d),M4(x,y,z,ry));
const C=(g,mat,x,y,z,r,h,seg=16,rt)=>put(g,mat,cylGeo(rt??r,r,h,seg),M4(x,y,z));
const K=(g,mat,x,y,z,r,h,seg=16)=>put(g,mat,coneGeo(r,h,seg),M4(x,y,z));
const S=(g,mat,x,y,z,rx,ry,rz,seg=16)=>put(g,mat,sphereGeo(seg),M4(x,y,z,0,rx,ry,rz));
// a gabled house: walls, a pitched roof along its length (x), a chimney
function house(g,x,y,z,w,d,h,ang,wm,rm,pitch=.55,o={}){
 put(g,wm,boxGeo(w,h,d),M4(x,y,z,ang));
 put(g,rm,gableGeo(d+1.4,d*pitch,w+1.2),M4(x,y+h,z,ang+Math.PI/2));
 if(o.chimney!==false&&w>6){const c=Math.cos(ang),s=Math.sin(ang),off=w*.3;put(g,flat('#6f665e'),boxGeo(1.6,d*pitch+2.5,1.6),M4(x+off*c,y+h,z-off*s,ang));}
}
// crenellated wall between two points, base y
function cwall(g,mat,x0,z0,x1,z1,y,h,t=3,merl=true){const L=Math.hypot(x1-x0,z1-z0),ang=Math.atan2(-(z1-z0),x1-x0),cx=(x0+x1)/2,cz=(z0+z1)/2;
 put(g,mat,boxGeo(L,h,t),M4(cx,y,cz,ang));if(!merl)return;const n=Math.max(1,Math.floor(L/3.2));const c=Math.cos(ang),s=Math.sin(ang);
 for(let i=0;i<n;i+=2){const f=(i+.5)/n-.5;put(g,mat,boxGeo(L/n,1.6,t+.4),M4(cx+f*L*c,y+h,cz-f*L*s,ang));}}
// a round tower with a cone roof (roof material) or a crenellated top (roof null)
function tower(g,wm,rm,x,y,z,r,h,o={}){C(g,wm,x,y,z,r,h,o.seg||16);
 if(rm){K(g,rm,x,y+h,z,r*(o.over||1.25),r*(o.peak||2.6),o.seg||16);if(o.spire)C(g,flat('#3a3530'),x,y+h+r*(o.peak||2.6),z,.25,4,6);}
 else{C(g,wm,x,y+h,z,r*1.12,1.2,o.seg||16);const n=Math.max(6,Math.round(r*2.4));for(let i=0;i<n;i+=1){if(i%2)continue;const a=i/n*Math.PI*2;put(g,wm,boxGeo(1.6,1.8,1.4),M4(x+Math.cos(a)*r*1.05,y+h+1.2,z+Math.sin(a)*r*1.05,-a));}}}
// a flagpole with a pennant
function flag(g,x,y,z,col,len=5){C(g,flat('#4a3f35'),x,y,z,.2,9,6);const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(len,-1.2);s.lineTo(0,-2.6);put(g,flat(col,{side:THREE.DoubleSide}),new THREE.ShapeGeometry(s),M4(x,y+9,z,.3));}
// a fire basket on a post: the night's torches
function torch(g,x,y,z,hgt=5){C(g,flat('#3b3029'),x,y,z,.35,hgt,6);C(g,flat('#2a2522'),x,y+hgt,z,.9,.9,8,1.2);S(g,fire(),x,y+hgt+1.1,z,.9,1.3,.9,8);}

// ---------- banners: each landmark's name painted on cloth between two posts ----------
let FONT_OK=false;
function bannerTex(text,o){const W2=1024,H2=Math.round(1024*o.h/o.w);return canvasTex(W2,H2,(g,w,h)=>{
 const notch=o.tails?h*.18:0;
 g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w,h);if(o.tails){for(let i=4;i>=0;i--){g.lineTo(w*i/4+w/8,h-notch);g.lineTo(w*i/4,h);}}else g.lineTo(0,h);g.closePath();
 const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,o.bg);gr.addColorStop(1,o.bg2||o.bg);g.fillStyle=gr;g.fill();g.save();g.clip();
 // cloth folds
 for(let x=0;x<w;x+=w/9){const f=g.createLinearGradient(x,0,x+w/9,0);f.addColorStop(0,'rgba(0,0,0,.14)');f.addColorStop(.5,'rgba(255,255,255,.08)');f.addColorStop(1,'rgba(0,0,0,.14)');g.fillStyle=f;g.fillRect(x,0,w/9,h);}
 g.restore();
 const bw=Math.max(6,h*.05);g.strokeStyle=o.trim||'#d9b24a';g.lineWidth=bw;g.strokeRect(bw*1.6,bw*1.6,w-bw*3.2,h-bw*3.2-notch);
 g.fillStyle=o.fg||'#f3dc8a';g.textAlign='center';g.textBaseline='middle';
 let size=(h-notch)*.52;const fam=FONT_OK?'"FWCinzel", serif':'serif';g.font=`700 ${size}px ${fam}`;
 const maxW=w*.86;const mw=g.measureText(text).width;if(mw>maxW){size*=maxW/mw;g.font=`700 ${size}px ${fam}`;}
 g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=size*.06;g.shadowOffsetY=size*.04;
 g.fillText(text,w/2,(h-notch)/2+size*.04);
},false);}
// a banner facing the camera, leaning back so it reads from above: centre x,z at ground y, its bottom edge `lift` up
function banner(g,text,x,y,z,o={}){
 const w=o.w||56,h=o.h||13,lift=o.lift??3,tilt=o.tilt??.5;
 const tex=bannerTex(text,{w,h,bg:o.bg||'#7a1f1f',bg2:o.bg2,fg:o.fg,trim:o.trim,tails:o.tails});
 const m=new THREE.MeshStandardMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide,roughness:.8});
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=tex;m.emissiveIntensity=.55;}
 const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);
 const cy=y+lift+h/2*Math.cos(tilt),bz=z-h/2*Math.sin(tilt);p.position.set(x,cy,bz);p.rotation.x=-tilt;p.castShadow=true;g.add(p);
 if(o.posts!==false){const pole=flat(o.pole||'#4a3626'),top=y+lift+h*Math.cos(tilt)+1.5;
  for(const sx of [-1,1]){const px=x+sx*(w/2+.8);C(g,pole,px,y,z-h*Math.sin(tilt)*.5,.55,top-y,8);S(g,glow(o.trim||'#d9b24a',.6),px,top+.6,z-h*Math.sin(tilt)*.5,.9,.9,.9,8);
   if(o.torches!==false)torch(g,px+sx*3,y,z+2,4.5);}
  B(g,pole,x,top-1.4,z-h*Math.sin(tilt),w+2,.9,.9);}
 return p;
}

// ---------- landmarks ----------
const LANDMARKS={};const plots=[];
// the world point under a landmark: its base sits dy map units below its pin, on a pad h high
function anchorOf(id){const [ax,ay]=PLACES[id],s=SITES[id];const w=m2w(ax,ay+s.dy,s.h);return {x:w.x,z:w.z,y:s.h,g:gm(w.x,w.z)};}
function landmark(id,build,opts={}){
 const a=anchorOf(id),grp=new THREE.Group();build(grp,a);bake(grp);grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 grp.scale.setScalar(opts.s||1);grp.position.set(a.x,a.y,a.z);scene.add(grp);
 LANDMARKS[id]={grp,a,ground:opts.ground,foot:opts.foot||[50,40]};
}
// stone and roof colours
const GREY='#9a9a9c',DGREY='#6b6b70',WSTONE='#f1ede2',RED='#b9523c',SLATE='#4d5566',TERRA='#c2603e',GOLDC='#e2b44a';
const GOLD=flat(GOLDC,{metalness:.4,roughness:.35});
const SNOWR=flat('#f4f6f8',{roughness:.7});

// Winterfell: grey curtain walls and round towers, the Great Keep, the Broken Tower, the glass gardens and the godswood's
// white heart tree with its red leaves; snow on every roof.
function buildWinterfell(g){
 const sw=wall('stonewin',GREY),st=wall('stone',GREY),roofS=roof('#e8ecf0');
 B(g,flat('#cfcac0'),0,-6,0,112,6.2,84);
 for(const [x0,z0,x1,z1] of [[-52,-38,52,-38],[52,-38,52,38],[-52,38,-8,38],[8,38,52,38],[-52,-38,-52,38]])cwall(g,st,x0,z0,x1,z1,0,15,4);
 for(const [x,z] of [[-52,-38],[52,-38],[-52,38],[52,38]])tower(g,st,null,x,0,z,7,24);
 for(const x of [-9,9])tower(g,st,null,x,0,40,5,20);B(g,flat('#2b2723'),0,0,40.6,8,9,1);
 // inner walls and the keeps
 B(g,sw,-12,0,-14,34,30,22);put(g,roofS,gableGeo(23,9,35),M4(-12,30,-14,Math.PI/2));
 tower(g,sw,roofS,22,0,-20,8,34,{peak:1.6});
 C(g,st,-38,0,-24,6,48);for(let i=0;i<9;i++){const a=i/9*Math.PI*2;B(g,st,-38+Math.cos(a)*5.4,48,-24+Math.sin(a)*5.4,2,rr(1,7),2);}// the Broken Tower
 B(g,sw,10,0,10,42,15,14);put(g,roofS,gableGeo(15,8,43),M4(10,15,10,0));// the Great Hall
 B(g,sw,-26,0,18,14,12,14);put(g,roofS,gableGeo(15,7,15),M4(-26,12,18,0));
 // glass gardens
 B(g,st,34,0,20,18,3,14);put(g,flat('#cfe9f2',{roughness:.15,metalness:.2,emissive:new THREE.Color('#bfe8d0'),emissiveIntensity:NIGHT?.6:0}),gableGeo(15,6,19),M4(34,3,20,0));
 // the godswood: dark sentinels round the heart tree
 const pine=flat('#2f4a35'),trunk=flat('#5b4636');
 for(const [x,z] of [[-44,10],[-46,26],[-36,30],[-20,30],[-44,-6],[38,-6],[44,6]]){C(g,trunk,x,0,z,.6,3,6);K(g,pine,x,3,z,3.6,12,8);K(g,SNOWR,x,10,z,1.8,5,8);}
 C(g,flat('#f1ece2'),-32,0,16,1.6,10,8);S(g,flat('#b32a22'),-32,13,16,7,5,7,12);S(g,flat('#d23c2c'),-29,15,13,4,3,4,10);S(g,flat('#9e2218'),-35,12,19,4,3,4,10);
 torch(g,-6,0,46);torch(g,6,0,46);
 banner(g,'WINTERFELL',0,0,54,{w:70,h:15,bg:'#5a5d63',bg2:'#3e4146',fg:'#f2f2ee',trim:'#c9ccd2'});
}
// The Wall: seven hundred feet of ice across the north, snow along its top. Built along its own line, not as a landmark.
function buildWall(){
 const g=new THREE.Group();
 const ice=canvasTex(256,256,(c,w,h)=>{const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffffff');gr.addColorStop(1,'#e2f2fb');c.fillStyle=gr;c.fillRect(0,0,w,h);
  for(let i=0;i<120;i++){c.strokeStyle=`rgba(${rnd()<.5?150:255},${rnd()<.5?200:250},${rnd()<.5?230:255},${rr(.06,.2)})`;c.lineWidth=rr(1,4);const x=rnd()*w;c.beginPath();c.moveTo(x,0);c.lineTo(x+rr(-8,8),h);c.stroke();}});
 const m=new THREE.MeshStandardMaterial({map:ice,color:'#ffffff',roughness:.35,metalness:.05,emissive:new THREE.Color(NIGHT?'#9fd2ff':'#bfe4ff'),emissiveIntensity:NIGHT?.45:.18});
 const pts=chaikin([[470,66],[640,64],[800,70],[900,70],[1000,68],[1200,64],[1400,62],[1540,52]],2,false);
 const H=86,T0=44,T1=26;
 for(let i=0;i<pts.length-1;i++){const a=W(pts[i]),b=W(pts[i+1]);const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
  const s=new THREE.Shape();s.moveTo(-T0/2,-14);s.lineTo(T0/2,-14);s.lineTo(T1/2,H);s.lineTo(-T1/2,H);s.lineTo(-T0/2,-14);
  const geo=new THREE.ExtrudeGeometry(s,{depth:L+1,bevelEnabled:false});geo.translate(0,0,-(L+1)/2);uvScale(geo,1/60,1/60);
  put(g,m,geo,M4((a[0]+b[0])/2,0,(a[1]+b[1])/2,ang+Math.PI/2));
  put(g,SNOWR,boxGeo(L+1,2.2,T1+2),M4((a[0]+b[0])/2,H,(a[1]+b[1])/2,ang));}
 bake(g);scene.add(g);
 return pts;
}
// Castle Black at the Wall's foot: the Lord Commander's tower, timber halls, the switchback stair up the ice and the lift cage.
function buildCastleBlack(g){
 const st=wall('stonewin',DGREY),tim=wall('timber','#9b8d7c'),slate=roof('#3f4450'),wood=flat('#5a4330');
 B(g,flat('#d9dde2'),0,-6,0,96,6.2,64);
 tower(g,st,null,-26,0,-6,7,30);tower(g,st,slate,24,0,-12,5,22,{peak:2});
 house(g,0,0,4,30,11,10,0,tim,slate,.6);house(g,-6,0,-18,22,10,9,0,st,slate,.5);house(g,30,0,12,16,9,8,Math.PI/2,tim,slate,.6);house(g,-36,0,18,14,9,7,0,tim,slate);
 // the stair: timber flights zig-zagging up the ice face behind
 for(let i=0;i<9;i++){const y=4+i*8.6,dir=i%2?1:-1,z=-44-i*1.05;put(g,wood,boxGeo(34,1.2,4),M4(10+dir*4,y,z));B(g,wood,10+dir*21,0,z+1,1,y,1);}
 C(g,flat('#3a342d'),-14,0,-46,.4,84,6);B(g,wood,-14,30,-45,5,5,5);
 
 for(const [x,z] of [[-44,-4],[44,-6],[40,26]])torch(g,x,0,z);
 banner(g,'CASTLE BLACK',0,0,36,{w:64,h:14,bg:'#1d1d22',bg2:'#0e0e12',fg:'#e8e8e8',trim:'#8d9096'});
}
// Hogwarts on its crag above the loch: towers with steep slate cones, the Great Hall, the Astronomy Tower, the viaduct
// and the boathouse at the water.
function buildHogwarts(g){
 const st=wall('stonewin','#a49c8c'),sl=roof('#4c5470'),dk=flat('#7c7466');
 B(g,flat('#8c8478'),0,-24,0,104,24.2,70);
 B(g,st,-6,0,-6,46,20,16);put(g,sl,gableGeo(17,14,47),M4(-6,20,-6,0));// the Great Hall
 B(g,st,-38,0,-14,20,26,18);put(g,sl,gableGeo(19,10,21),M4(-38,26,-14,0));
 tower(g,st,sl,30,0,-18,6.5,64,{peak:3.2,spire:true});// Astronomy
 for(const [x,z,r,h] of [[-48,10,5,36],[-22,10,4.5,30],[16,4,5,40],[40,6,4.4,32],[-30,-28,6,48],[10,-24,5.5,52],[44,-30,4.5,44],[-50,-30,4.5,38]])tower(g,st,sl,x,0,z,r,h,{peak:3,spire:true});
 B(g,st,20,0,-8,18,24,14);put(g,sl,gableGeo(15,9,19),M4(20,24,-8,0));
 // the viaduct and the boathouse on the shore below
 for(let i=0;i<5;i++){B(g,dk,-62-i*9,-24,8,3,22,6);}B(g,dk,-80,-4,8,40,3,7);
 house(g,22,-24,40,16,8,6,0,wall('timber','#a89b88'),sl,.7);
 for(const [x,z] of [[-12,30],[12,30]])torch(g,x,0,z);
 banner(g,'HOGWARTS',0,0,32,{w:58,h:14,bg:'#5c1d22',bg2:'#3c1014',fg:'#f3d27a'});
}
// Hogsmeade: crooked stone cottages under thick snow, smoking chimneys, the Three Broomsticks and the Shrieking Shack.
function buildHogsmeade(g){
 const sw=wall('timber','#a8927a'),ss=wall('stonewin','#8f877c');
 B(g,flat('#cfd3d8'),0,-6,0,92,6.2,64);
 const spots=[[-34,-18,14,9,8,.1],[-14,-22,12,9,9,-.08],[6,-20,14,10,10,.05],[26,-16,12,8,8,-.12],[-36,6,12,8,7,.12],[34,6,13,9,8,-.05],[-20,14,10,8,7,0],[18,16,10,8,7,.1],[40,-30,10,7,7,.2]];
 for(const [x,z,w,d,h,a] of spots)house(g,x,0,z,w,d,h,a,rnd()<.5?sw:ss,SNOWR,.85);
 house(g,0,0,0,22,12,12,0,ss,SNOWR,.8);B(g,flat('#3a2a1e'),6,6,6.4,6,4,.6);// the Three Broomsticks and its sign
 house(g,-46,8,-34,10,8,8,.4,wall('timber','#7a6a5a'),roof('#5b4a3a'),.9);// the Shack, up the hill
 for(const [x,z] of [[-10,26],[10,26]])torch(g,x,0,z,4);
 banner(g,'HOGSMEADE',0,0,32,{w:56,h:13,bg:'#3d5a7a',bg2:'#26405c',fg:'#f6efe0',trim:'#e8e2d0'});
}
// Rivendell: pale halls with gentle roofs on terraces, slim domed towers, arched bridges, and the waterfalls off the cliffs.
function buildRivendell(g){
 const pw=wall('plaster','#f2e9d6'),rf=roof('#7c8a6a'),cr=flat('#e9dfc8');
 B(g,flat('#c9c2ad'),0,-6,0,90,6.2,60);
 const hall=(x,z,w,d,h,a=0)=>{put(g,pw,boxGeo(w,h,d),M4(x,0,z,a));const r=new THREE.CylinderGeometry(d*.62,d*.62,w+2,20,1,false,0,Math.PI);r.rotateZ(Math.PI/2);r.scale(1,.45,1);put(g,rf,uvScale(r,1/TU,1/TU),M4(x,h,z,a));};
 hall(-20,-4,26,12,9);hall(14,-10,22,11,12,.15);hall(-30,18,16,9,7,-.2);hall(24,16,18,10,7,.2);hall(0,24,14,9,6);
 for(const [x,z,h] of [[-4,-18,26],[36,-6,20],[-40,4,18]]){C(g,cr,x,0,z,3,h,12);put(g,rf,domeGeo(),M4(x,h,z,0,3.6,4.8,3.6));C(g,GOLD,x,h+4.8,z,.15,3,4);}
 // terraces and bridges over the river
 B(g,cr,0,0,8,50,1.2,6);
 for(const x of [-6,6]){const a=new THREE.TorusGeometry(5,.9,6,16,Math.PI);put(g,cr,a,M4e(x,0,2,0,Math.PI/2,0));}
 for(const x of [-26,8,30])S(g,flat('#f4fbff',{transparent:true,opacity:.85}),x,.6,-28,5,1.4,3,10);// spray where the falls land
 for(const [x,z] of [[-12,28],[12,28]])torch(g,x,0,z,4);
 banner(g,'RIVENDELL',0,0,34,{w:56,h:13,bg:'#3f5e45',bg2:'#2a4430',fg:'#f2efe2',trim:'#d6dccf'});
}
// Hobbiton: the Hill with Bag End's round green door, smials in the slopes, the Party Tree, gardens, the mill and pond.
function buildHobbiton(g){
 const gr=flat('#7fae4c'),gr2=flat('#8cbb55');
 B(g,flat('#9cc160'),0,-6,0,96,6.2,70);
 S(g,gr,-4,-2,-16,30,18,22,24);S(g,gr2,-36,-1,4,14,9,11,18);S(g,gr2,30,-1,0,16,10,12,18);S(g,gr2,-14,-1,16,11,7,9,16);
 const door=(x,y,z,col,r=2.6,rx=-.35)=>{const d=new THREE.CircleGeometry(r,20);put(g,flat(col),d,M4e(x,y,z,rx,0,0));put(g,flat('#d8c8a0'),new THREE.RingGeometry(r,r+.6,20),M4e(x,y,z+.05,rx,0,0));put(g,GOLD,new THREE.CircleGeometry(.35,8),M4e(x,y,z+.12,rx,0,0));};
 door(-4,6.5,4.6,'#2f8a3a',4.4);// Bag End
 for(const sx of [-9,1])put(g,wall('plaster','#f6e6b8'),new THREE.CircleGeometry(1.8,16),M4e(-4+sx+4,8,3.8,-.4,0,0));
 door(-36,3.6,13.4,'#e2b43a',3.2);door(30,4,10.8,'#c0392b',3.4);door(-14,3,23.6,'#2f6fba',2.8);
 // fences, gardens, the Party Tree
 for(let i=0;i<10;i++)B(g,flat('#7a5a3a'),-20+i*3.6,0,12,.4,1.6,.4);B(g,flat('#7a5a3a'),-4,1.2,12,34,.3,.3);
 for(const [x,z,c] of [[-24,24,'#c84a3a'],[-28,30,'#e6c43a'],[20,22,'#9a4ab0'],[26,26,'#e8e2d0']])S(g,flat(c),x,.4,z,3,1,2,10);
 C(g,flat('#6a4c34'),32,0,26,1.6,8,8);S(g,flat('#5f9a3c'),32,13,26,11,8,10,16);S(g,flat('#6fae46'),28,15,22,6,5,6,12);
 // the mill by the pond
 house(g,-40,0,-26,10,8,8,.2,wall('stonewin','#c9b89c'),roof('#c9a25a','thatch'),.7);
 for(let i=0;i<8;i++)put(g,flat('#6a4c34'),boxGeo(.6,8,1.2),M4e(-46,4,-26,0,0,i*Math.PI/4));
 torch(g,-10,0,32,4);torch(g,10,0,32,4);
 banner(g,'HOBBITON',0,0,36,{w:54,h:13,bg:'#3d6a2f',bg2:'#2a4e1f',fg:'#f6e7b0',trim:'#e0c26a'});
}
// Bree: timber houses inside its hedge and dike, the West Gate with the town's name over it.
function buildBree(g){
 const tw=wall('timber','#d8c9ae'),th=roof('#b48f52','thatch'),sl=roof('#5a5560');
 B(g,flat('#b8b08e'),0,-6,0,96,6.2,70);
 const hedge=flat('#3f6a34');
 for(let i=0;i<36;i++){const a=i/36*Math.PI*2;if(Math.abs(a-Math.PI/2)<.22)continue;S(g,hedge,Math.cos(a)*44,1.5,Math.sin(a)*30,4.2,3.4,3.6,10);}
 const houses=[[-24,-14,14,9,8,.1],[-4,-18,16,10,9,0],[18,-14,14,9,8,-.15],[-30,6,12,8,7,.3],[28,4,12,8,7,-.3],[-12,4,10,8,7,0],[10,6,12,8,7,.05],[-18,-28,12,8,7,0],[12,-28,12,8,7,0]];
 for(const [x,z,w,d,h,a] of houses)house(g,x,0,z,w,d,h,a,tw,rnd()<.6?th:sl,.75);
 // the gate: two timber towers and the lintel
 for(const x of [-7,7]){B(g,flat('#6a4a30'),x,0,30,4,14,4);put(g,sl,coneGeo(3.6,4,4),M4(x,14,30,Math.PI/4));}
 B(g,flat('#6a4a30'),0,10,30,18,2.4,3);
 for(const [x,z] of [[-12,36],[12,36]])torch(g,x,0,z,4);
 banner(g,'BREE',0,0,40,{w:40,h:12,bg:'#6b4a2a',bg2:'#4a3018',fg:'#f6e7c0',trim:'#d8b878'});
}
// The Prancing Pony: a three-storey inn round a yard, stable and lantern-lit door, its sign over the street.
function buildPony(g){
 const tw=wall('timber','#e8dcc2'),sl=roof('#5c5a62');
 B(g,flat('#bcae8e'),0,-6,0,60,6.2,48);
 house(g,-4,0,-6,34,14,18,0,tw,sl,.6);house(g,18,0,6,10,22,12,0,tw,sl,.7,{chimney:false});
 B(g,flat('#7a5a3a'),-18,0,10,14,6,10);put(g,roof('#b48f52','thatch'),gableGeo(11,4,15),M4(-18,6,10,0));// the stable
 B(g,flat('#3a2a1e'),-4,0,1.2,4,6,.8);S(g,glow('#ffc66a',1.4),-8,6,2,.7,.9,.7,8);S(g,glow('#ffc66a',1.4),0,6,2,.7,.9,.7,8);
 B(g,flat('#3a2a1e'),-4,9,2.4,8,.6,3);// the hanging sign's bracket
 torch(g,-24,0,18,4);torch(g,22,0,22,4);
 banner(g,'THE PRANCING PONY',0,0,24,{w:58,h:12,bg:'#efe2bf',bg2:'#d9c79a',fg:'#5a2f18',trim:'#7a4a28'});
}
// Minas Tirith: seven white walled tiers stepping up the mountain, the great rock keel, the Citadel's white tower.
function buildMinasTirith(g){
 const ws=wall('stonewin',WSTONE),wst=wall('stone',WSTONE),gry=roof('#8e98a6');
 for(let i=0;i<7;i++){const R=64-i*8.2,y=i*8.5;
  put(g,wst,cylGeo(R,R,y+9+20,40,-Math.PI/2,Math.PI),M4(0,-20,-6));
  // houses along each tier
  const n=Math.round(R*.5);for(let k=0;k<n;k++){const a=Math.PI*(k+.5)/n,r=R-3.6;const x=Math.cos(a)*r,z=-6+Math.sin(a)*r;   if(rnd()<.25)continue;put(g,ws,boxGeo(3.4,3+rnd()*2,3),M4(x,y+9,z,-a+Math.PI/2));}
  // battlements on each ring
  const nm=Math.round(R*1.2);for(let k=0;k<nm;k+=2){const a=Math.PI*(k+.5)/nm;put(g,wst,boxGeo(1.4,1.4,1.4),M4(Math.cos(a)*R,y+9,-6+Math.sin(a)*R,-a));}}
 // the keel of rock and the citadel
 put(g,flat('#d9d2c2'),boxGeo(6,60,40),M4(0,-20,6));
 C(g,ws,0,60,-14,7,6,16);C(g,wst,0,66,-14,3.2,40,12);put(g,flat('#f7f5ef'),coneGeo(3.6,6,12),M4(0,106,-14));C(g,GOLD,0,112,-14,.2,4,4);
 S(g,flat('#f7f7f2'),8,68,-6,3,2.4,3,10);C(g,flat('#e8e4da'),8,66,-6,.4,2.6,6);// the White Tree
 B(g,flat('#3a3530'),0,-.2,58.4,10,9,1.4);// the great gate
 for(const [x,z] of [[-14,66],[14,66]])torch(g,x,0,z,5);
 banner(g,'MINAS TIRITH',0,0,76,{w:66,h:14,bg:'#1c1c22',bg2:'#0d0d12',fg:'#f2f2f2',trim:'#cfd3da'});
}
// Mount Doom's foot: the road up the cone to the Sammath Naur's glowing door, a smoke plume over the crater, a black sign.
function buildDoom(g,a){
 const vt=m2w(VOLCANO.x,VOLCANO.y),top={x:vt.x-a.x,z:vt.z-a.z};
 // smoke: dark billows over the crater
 const sm=flat('#3a3634',{transparent:true,opacity:.82,roughness:1});
 for(let i=0;i<14;i++){const t=i/14;S(g,sm,top.x+t*60+rr(-6,6),VOLCANO.h*.8+t*70-a.y,top.z-t*40+rr(-6,6),10+t*16,7+t*10,10+t*14,12);}
 // the Sammath Naur's door, high on the cone, and the path up
 const dm=[VOLCANO.x+16,VOLCANO.y+30],dp=m2w(...dm),dx=dp.x-a.x,dz=dp.z-a.z,dy=heightAt(...dm)-a.y;
 B(g,flat('#1a1614'),dx,dy,dz,8,8,4);B(g,glow('#ff5a1a',2.5),dx,dy,dz+2.2,5,6,.4);
 banner(g,'MOUNT DOOM',0,0,0,{w:62,h:14,bg:'#2a1a16',bg2:'#120a08',fg:'#ff8a3a',trim:'#a8452a',pole:'#1a1412'});
}
// The Great Sept: a white marble dome on its drum, seven slim towers round it and a crystal finial, over a wide plaza.
function buildSept(g){
 const ws=wall('stonewin',WSTONE),mar=flat('#f3efe6');
 B(g,flat('#e2d6be'),0,-6,0,72,6.2,60);
 C(g,ws,0,0,-4,18,14,32);put(g,mar,domeGeo(32),M4(0,14,-4,0,17,15,17));C(g,GOLD,0,28,-4,1.4,6,8);S(g,glow('#cfe8ff',.8),0,35,-4,1.8,2.6,1.8,8);
 for(let i=0;i<7;i++){const a=i/7*Math.PI*2+Math.PI/2;tower(g,ws,roof('#e9c46a'),Math.cos(a)*22,0,-4+Math.sin(a)*19,2.4,26,{peak:3});}
 B(g,flat('#d7c9ac'),0,0,24,30,.6,14);
 for(const [x,z] of [[-10,32],[10,32]])torch(g,x,0,z,4);
 banner(g,"KING'S LANDING",0,0,40,{w:68,h:14,bg:'#8a1c1c',bg2:'#5c0e0e',fg:'#f2c85a'});
}
// The Red Keep on Aegon's High Hill: red stone walls with massive drum towers, Maegor's Holdfast, the Tower of the Hand
// and the gilded hall where the small council sits.
function buildRedKeep(g){
 const rs=wall('stonewin',RED),rst=wall('stone',RED),rf=roof('#7a2b22');
 B(g,flat('#a77a60'),0,-16,0,96,16.2,74);
 for(const [x0,z0,x1,z1] of [[-44,-32,44,-32],[44,-32,44,32],[-44,32,-8,32],[8,32,44,32],[-44,-32,-44,32]])cwall(g,rst,x0,z0,x1,z1,0,14,4);
 for(const [x,z] of [[-44,-32],[44,-32],[-44,32],[44,32],[0,-32],[-44,0],[44,0]])tower(g,rst,null,x,0,z,6.5,22);
 for(const x of [-8,8])tower(g,rst,null,x,0,34,5,18);
 B(g,rs,-14,0,-10,26,26,22);for(let i=0;i<4;i++)tower(g,rst,null,-14+(i%2?13:-13),0,-10+(i<2?11:-11),3.5,30);// Maegor's Holdfast
 tower(g,rs,rf,22,0,-14,5.5,40,{peak:2.4});// the Tower of the Hand
 B(g,rs,14,0,12,24,12,14);put(g,GOLD,domeGeo(),M4(14,12,12,0,6,4,6));// the council chamber
 torch(g,-14,0,40,4);torch(g,14,0,40,4);
 banner(g,'THE RED KEEP',0,0,44,{w:60,h:13,bg:'#7a1616',bg2:'#4e0c0c',fg:'#f2c85a'});
}
// The Gold Cloaks' barracks: a stone block round a drill yard, gold pennants, spear racks and the gate tower.
function buildBarracks(g){
 const st=wall('stonewin','#c9b48e'),rf=roof(TERRA);
 B(g,flat('#cdb894'),0,-6,0,64,6.2,50);
 house(g,0,0,-12,44,12,12,0,st,rf,.5);house(g,-20,0,6,10,22,9,0,st,rf,.5);house(g,20,0,6,10,22,9,0,st,rf,.5);
 tower(g,st,rf,0,0,18,5,20,{peak:2});
 for(let i=0;i<5;i++)flag(g,-16+i*8,12,-5,GOLDC,6);
 for(let i=0;i<6;i++)C(g,flat('#7a6a50'),-8+i*3,0,4,.25,9,4);
 torch(g,-10,0,26,4);torch(g,10,0,26,4);
 banner(g,'GOLD CLOAKS',0,0,30,{w:52,h:12,bg:'#d6a838',bg2:'#a87c1e',fg:'#2a1a08',trim:'#5a3a10'});
}
// The tourney grounds outside the Mud Gate: the lists and tilt barrier, stands under coloured canopies, the royal box and a
// ring of striped pavilions with pennants.
function buildTourney(g){
 const wood=flat('#8a6a48'),sand=flat('#d9c49a');
 B(g,sand,0,-6,0,104,6.3,66);
 B(g,flat('#f2ece0'),0,0,0,80,2.6,.8);for(let i=0;i<20;i++)B(g,flat(i%2?'#b52a2a':'#f2ece0'),-38+i*4,2.6,0,4,.6,1);// the tilt
 B(g,wood,0,0,-11,84,1.2,.4);B(g,wood,0,0,11,84,1.2,.4);
 for(const side of [-1,1]){for(let r=0;r<4;r++)B(g,wood,0,r*2.2,side*(17+r*2.6),70,2.2,2.6);
  for(let i=0;i<5;i++){const col=pick(['#b52a2a','#2a5ab5','#e2b44a','#2a8a4a','#f2ece0']);B(g,flat(col),-28+i*14,11,side*20,13,.5,9);}}
 B(g,flat('#7a1616'),0,12,-21,16,6,8);put(g,GOLD,gableGeo(9,4,17),M4(0,18,-21,0));// the royal box
 const stripes=(a,b)=>{const k='tent'+a+b;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({map:canvasTex(128,32,(c,w,h)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?a:b;c.fillRect(i*w/8,0,w/8,h);}},true),roughness:.8});};
 const pairs=[['#b52a2a','#f2ece0'],['#2a5ab5','#e2b44a'],['#2a8a4a','#f2ece0'],['#5a2a8a','#e2b44a'],['#e2b44a','#7a1616']];
 for(let i=0;i<9;i++){const a=-Math.PI*.95+i/8*Math.PI*.9,x=Math.cos(a)*50,z=Math.sin(a)*8+30+(i%2)*4;if(Math.abs(x)>52)continue;
  const [c1,c2]=pairs[i%pairs.length],m=stripes(c1,c2);put(g,m,uvScale(new THREE.CylinderGeometry(4.6,4.6,5,16),2,1).translate(0,2.5,0),M4(x,0,z));put(g,m,uvScale(new THREE.ConeGeometry(5.4,5,16),2,1).translate(0,2.5,0),M4(x,5,z));flag(g,x,10,z,c1,4);}
 for(const [x,z] of [[-44,-8],[44,-8],[-44,8],[44,8]])torch(g,x,0,z,5);
 banner(g,'THE TOURNEY GROUNDS',0,0,44,{w:66,h:12,bg:'#7a1616',bg2:'#4e0c0c',fg:'#f2c85a'});
}
// Novigrad: Hierarch Square's great temple with its steep roofs and spire, the Temple Isle's eternal-fire tower and quays.
function buildNovigrad(g){
 const st=wall('stonewin','#c4b8a4'),tw=wall('timber','#e2d6bc'),rf=roof('#5a4a46'),rr2=roof('#9a4a34');
 B(g,flat('#b9ac94'),0,-6,0,80,6.2,56);
 B(g,st,-6,0,-8,34,22,16);put(g,rf,gableGeo(17,16,35),M4(-6,22,-8,0));
 tower(g,st,rf,16,0,-12,5.5,44,{peak:4,spire:true});tower(g,st,rf,-26,0,-12,4,30,{peak:3.5});
 for(const [x,z,a] of [[-30,10,.1],[-14,14,0],[2,12,-.05],[20,12,.1],[32,0,Math.PI/2]])house(g,x,0,z,12,9,12,a,tw,rnd()<.5?rf:rr2,.9);
 // the Temple Isle's tower and its eternal fire
 tower(g,st,null,34,0,-22,5,34);C(g,flat('#3a3330'),34,35,-22,3.6,2,10);S(g,fire(),34,38.5,-22,3,4,3,10);
 torch(g,-10,0,26,4);torch(g,10,0,26,4);
 banner(g,'NOVIGRAD',0,0,32,{w:54,h:13,bg:'#1f3f7a',bg2:'#12285a',fg:'#f2e2b0',trim:'#c9372c'});
}
// The Chameleon: Dandelion's cabaret, a tall painted timber house with a gilded front, balconies and strings of lanterns.
function buildChameleon(g){
 const tw=wall('timber','#9ad0a0'),rf=roof('#3f6a4a');
 B(g,flat('#b9ac94'),0,-6,0,50,6.2,40);
 house(g,0,0,-4,26,16,22,0,tw,rf,.9);house(g,16,0,-8,10,12,16,0,tw,rf,1);
 B(g,GOLD,0,0,4.4,20,14,.6);B(g,flat('#2a1a10'),0,0,4.8,6,8,.6);
 for(const y of [8,15]){B(g,flat('#6a3a2a'),0,y,6,24,.8,4);for(let i=0;i<9;i++)S(g,glow(pick(['#ffd27a','#ff8a6a','#9af0a0']),2),-11+i*2.75,y+1.4-Math.sin(i/8*Math.PI)*.8,7.6,.5,.5,.5,6);}
 for(const [x,z] of [[-14,12],[14,12]])torch(g,x,0,z,4);
 banner(g,'THE CHAMELEON',0,0,20,{w:50,h:12,bg:'#2f6a3a',bg2:'#1c4a24',fg:'#f2d27a'});
}
// Kaer Morhen: the witchers' ruined keep on its mountain shelf, broken curtain walls, the gutted tower and rubble.
function buildKaerMorhen(g){
 const st=wall('stone','#8a8c90'),sw=wall('stonewin','#8a8c90'),rf=roof('#4a4f58');
 B(g,flat('#8d8a84'),0,-34,0,92,34.2,64);
 const ruin=(x0,z0,x1,z1,h)=>{const n=6;for(let i=0;i<n;i++){if(rnd()<.2)continue;const f0=i/n,f1=(i+1)/n;cwall(g,st,lerp(x0,x1,f0),lerp(z0,z1,f0),lerp(x0,x1,f1),lerp(z0,z1,f1),0,h*rr(.5,1),3.4,false);}};
 ruin(-42,-28,42,-28,14);ruin(42,-28,42,26,13);ruin(-42,26,42,26,10);ruin(-42,-28,-42,26,13);
 B(g,sw,-6,0,-8,30,26,20);put(g,rf,gableGeo(21,9,16),M4(-14,26,-8,Math.PI/2));
 for(let i=0;i<5;i++)B(g,st,4+i*2.6,26,-8+rr(-6,6),2.6,rr(1,6),rr(4,10));// the fallen half of the roof
 C(g,st,26,0,-16,7,42,16);for(let i=0;i<10;i++){const a=i/10*Math.PI*2;B(g,st,26+Math.cos(a)*6.4,42,-16+Math.sin(a)*6.4,2.2,rr(.5,8),2.2);}
 for(let i=0;i<14;i++)B(g,flat(pick(['#7a7c80','#8f9094','#6a6c70'])),rr(-40,40),0,rr(-24,30),rr(2,5),rr(1,3),rr(2,5),rnd()*3);
 const pine=flat('#2c4632');for(const [x,z] of [[-50,10],[-48,30],[50,-10],[48,20],[34,34],[-30,36]]){K(g,pine,x,0,z,3.6,13,8);K(g,SNOWR,x,9,z,2,5,8);}
 torch(g,-10,0,36,4);torch(g,10,0,36,4);
 banner(g,'KAER MORHEN',0,0,40,{w:58,h:13,bg:'#3a4452',bg2:'#242c38',fg:'#e8e2d0',trim:'#a8b0bc'});
}
// Cair Paravel: the four-towered castle on its headland at the river mouth, gold roofs and pennants over the Eastern Sea.
function buildCairParavel(g){
 const ws=wall('stonewin','#f2e6cf'),wst=wall('stone','#f2e6cf'),rf=roof('#c0392b'),gd=roof('#e2b44a');
 B(g,flat('#d9ccb0'),0,-12,0,84,12.2,64);
 for(const [x0,z0,x1,z1] of [[-30,-24,30,-24],[30,-24,30,24],[-30,24,-6,24],[6,24,30,24],[-30,-24,-30,24]])cwall(g,wst,x0,z0,x1,z1,0,14,3.6);
 for(const [x,z] of [[-30,-24],[30,-24],[-30,24],[30,24]]){tower(g,ws,rf,x,0,z,6.5,34,{peak:3.2,spire:true});flag(g,x,34+21,z,GOLDC,5);}
 B(g,ws,0,0,-4,30,20,22);put(g,gd,gableGeo(23,12,31),M4(0,20,-4,0));
 B(g,flat('#4a3020'),0,0,24.8,8,10,.8);
 for(const [x,z] of [[-12,34],[12,34]])torch(g,x,0,z,4);
 banner(g,'CAIR PARAVEL',0,0,38,{w:58,h:13,bg:'#a8201c',bg2:'#741210',fg:'#f6d36a'});
}
// The Lantern Waste: a clearing in a snowy pine wood, the lamp-post burning, Mr. Tumnus's rock cave with its red door.
function buildLantern(g){
 B(g,flat('#f2f5f8'),0,-6,0,80,6.2,60);
 const iron=flat('#1e2226',{metalness:.5,roughness:.4});
 C(g,iron,0,0,6,.9,1.4,10);C(g,iron,0,0,6,.45,22,8);B(g,iron,0,22,6,3.2,.6,3.2);
 put(g,new THREE.MeshStandardMaterial({color:'#fff2c0',emissive:new THREE.Color('#ffd27a'),emissiveIntensity:NIGHT?4:1.6,roughness:.3}),boxGeo(2.4,3.2,2.4),M4(0,22.6,6));put(g,iron,coneGeo(2.4,2,4),M4(0,25.8,6,Math.PI/4));
 S(g,flat('#8a8a90'),-26,0,-10,13,9,10,12);S(g,SNOWR,-26,4,-10,11,6,8,12);B(g,flat('#a82a22'),-26,0,-.4,3.4,5,.6);S(g,glow('#ffbe6a',1.2),-26,6,0,.6,.6,.6,6);
 const pine=flat('#2c4a36');
 for(let i=0;i<26;i++){const a=rnd()*Math.PI*2,r=rr(22,40),x=Math.cos(a)*r,z=Math.sin(a)*r*.75;if(z>14&&Math.abs(x)<34)continue;const s=rr(.8,1.3);
  C(g,flat('#4a3a2e'),x,0,z,.6*s,3*s,6);K(g,pine,x,2*s,z,4*s,14*s,8);K(g,SNOWR,x,8*s,z,2.6*s,7*s,8);K(g,SNOWR,x,3*s,z,4.2*s,2*s,8);}
 banner(g,'THE LANTERN WASTE',0,0,28,{w:62,h:12,bg:'#6a4a32',bg2:'#4a301c',fg:'#fbf3dc',trim:'#e8e2d6',pole:'#3a2a1e'});
}
// The Grey Havens: a swan-prowed white ship at the elven quay, and the harbour's white towers on the shore.
function buildHavens(g,a){
 const wh=flat('#f4f2ec'),ws=wall('stone','#efece6');
 // the ship
 const hull=new THREE.Shape();hull.moveTo(-18,-4);hull.quadraticCurveTo(-21,0,-18,4);hull.lineTo(14,4);hull.quadraticCurveTo(22,0,14,-4);hull.lineTo(-18,-4);
 const hg=new THREE.ExtrudeGeometry(hull,{depth:5,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:2});hg.rotateX(-Math.PI/2);put(g,wh,hg,M4(0,-1,0,.15));
 put(g,flat('#d9c9a0'),boxGeo(30,.4,6.6),M4(-1,4.2,0,.15));
 const neck=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(17,3,0),new THREE.Vector3(22,8,0),new THREE.Vector3(21,14,0),new THREE.Vector3(24,15.5,0)]),16,1,8);put(g,wh,neck,M4(0,0,0,.15));
 put(g,GOLD,coneGeo(.6,2.4,6),M4e(25.4,15.5,-.4,0,.15,-Math.PI/2));
 C(g,flat('#8a7a64'),-2,4,0,.5,30,8);
 const sail=new THREE.PlaneGeometry(16,18,4,4);{const p=sail.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin((p.getY(i)+9)/18*Math.PI)*1.6);}sail.computeVertexNormals();
 put(g,flat('#e8e6e0',{side:THREE.DoubleSide}),sail,M4(-2,22,1.4,.15+Math.PI/2*0));
 // the elven quay along the shore, its white towers and arches
 B(g,ws,34,-2,-2,12,6.4,56);for(const z of [-24,18])tower(g,ws,roof('#c9ced6'),36,4.4,z,3.4,24,{peak:3});
 for(let i=0;i<4;i++){const a=new THREE.TorusGeometry(3,.6,6,12,Math.PI);put(g,ws,a,M4(29,4.4,-12+i*8,Math.PI/2));}
 torch(g,30,4.4,-30,4);torch(g,30,4.4,26,4);
 banner(g,'THE GREY HAVENS',62,Math.max(hAt(a.x+40,a.z+10),hAt(a.x+84,a.z+10),hAt(a.x+62,a.z+4))-a.y,12,{w:52,h:11,bg:'#dfe4ea',bg2:'#b8c2ce',fg:'#2a3a52',trim:'#7a8aa0',pole:'#cfd4da'});
}

// ---------- the ground: a heightfield painted with brushwork ----------
const NX=720,NZ=Math.round(NX*(WB.z1-WB.z0)/(WB.x1-WB.x0));
const DXG=(WB.x1-WB.x0)/NX,DZG=(WB.z1-WB.z0)/NZ;
let HG;// heights on the terrain grid
function buildHeights(){HG=new Float32Array((NX+1)*(NZ+1));for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=WB.x0+i*DXG,z=WB.z0+j*DZG,m=gm(x,z);HG[j*(NX+1)+i]=heightAt(m.x,m.y);}}
function hAt(x,z){const fi=(x-WB.x0)/DXG,fj=(z-WB.z0)/DZG;const i=Math.max(0,Math.min(NX-1,Math.floor(fi))),j=Math.max(0,Math.min(NZ-1,Math.floor(fj)));const fx=Math.min(1,Math.max(0,fi-i)),fz=Math.min(1,Math.max(0,fj-j)),k=j*(NX+1)+i;
 return (HG[k]*(1-fx)+HG[k+1]*fx)*(1-fz)+(HG[k+NX+1]*(1-fx)+HG[k+NX+2]*fx)*fz;}
const hAtM=(mx,my)=>{const w=m2w(mx,my);return hAt(w.x,w.z);};
function slopeAt(x,z){const e=DXG;return Math.hypot(hAt(x+e,z)-hAt(x-e,z),hAt(x,z+e)-hAt(x,z-e))/(2*e);}
const CW=6144,cs=CW/(WB.x1-WB.x0),CH=Math.ceil((WB.z1-WB.z0)*cs);
const cx=x=>(x-WB.x0)*cs,cz=z=>(z-WB.z0)*cs;
let groundCanvas,lavaCanvas;
function mapPath(g,pts,close=true){g.beginPath();pts.forEach(([mx,my],i)=>{const w=m2w(mx,my);i?g.lineTo(cx(w.x),cz(w.z)):g.moveTo(cx(w.x),cz(w.z));});if(close)g.closePath();}
const hex=c=>{const n=parseInt(c.slice(1),16);return [n>>16&255,n>>8&255,n&255];};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const PAL=Object.fromEntries(Object.entries({deep:'#2b6a96',shallow:'#6fbcc4',river:'#4d95ae',grass:'#86ab55',grass2:'#9bbf60',shire:'#a5c95c',heath:'#8e8a5c',heather:'#8c6f84',
 tundra:'#a9ac8e',snow:'#eef2f6',snow2:'#dce6ef',rock:'#8d857a',rock2:'#6f685f',ash:'#5a524b',ash2:'#463f3a',sand:'#dfcb94',olive:'#8fa553',gold:'#b9ad66',narnia:'#93bc5e',dark:'#3b3631'}).map(([k,v])=>[k,hex(v)]));
const snowAt=(mx,my)=>{let s=smooth(300,140,my+fbm(mx/80,my/80,3)*60-30);s=Math.max(s,smooth(120,40,Math.hypot(mx-200,(my-900)*1.2)+fbm(mx/30,my/30,2)*30));
 s=Math.max(s,smooth(90,30,Math.hypot(mx-470,(my-262)*1.3)+fbm(mx/30,my/30,2)*30));return s;};
function baseColor(mx,my,h,sl){
 if(h<=SEA+.05){const L=samp(COASTB,mx,my);return mix(PAL.deep,PAL.shallow,Math.pow(Math.min(1,L/.5),1.8));}
 if(h<-1){return PAL.river;}
 const n=fbm(mx/60,my/60,3),n2=fbm(mx/18+40,my/18,2);
 let c=mix(PAL.grass,PAL.grass2,n);
 if(mx<430&&my>540&&my<800)c=mix(c,PAL.shire,smooth(0,1,1-Math.abs(my-670)/130)*.9);
 if(mx<640&&my<360)c=mix(PAL.heath,PAL.heather,smooth(.45,.7,n2));
 if(mx>1500)c=mix(c,PAL.olive,.6);
 if(mx<560&&my>820)c=mix(c,PAL.narnia,.7);
 if(mx>1150&&mx<1500&&my>380&&my<720)c=mix(c,PAL.gold,smooth(.5,.75,fbm(mx/40,my/40,2))*.7);
 c=mix(c,PAL.tundra,smooth(420,250,my));
 if(inPoly({x:mx,y:my},MORDOR))c=mix(PAL.ash,PAL.ash2,n2);
 // rock on steep slopes and high ground, snow on the peaks and in the north
 const rock=smooth(.45,.9,sl)*.9+smooth(55,90,h)*.6;
 if(rock>0)c=mix(c,inPoly({x:mx,y:my},MORDOR)?PAL.dark:mix(PAL.rock,PAL.rock2,n2),Math.min(1,rock));
 let snow=Math.max(snowAt(mx,my)*(1-smooth(.7,1.2,sl)),smooth(78,100,h+n*24)*(1-smooth(.9,1.5,sl)*.6));
 if(inPoly({x:mx,y:my},MORDOR))snow=0;
 if(snow>0)c=mix(c,mix(PAL.snow,PAL.snow2,n2),Math.min(1,snow));
 const L=samp(COASTB,mx,my);if(L<.62&&h<5&&snow<.5)c=mix(c,PAL.sand,smooth(.62,.52,L));
 return c;
}
function paintGround(){
 // base colours at a lower resolution, scaled up, then brushwork on top
 const BW=2560,BH=Math.round(BW*CH/CW),base=document.createElement('canvas');base.width=BW;base.height=BH;const bg=base.getContext('2d'),img=bg.createImageData(BW,BH);
 const shade=n=>n;
 for(let j=0;j<BH;j++)for(let i=0;i<BW;i++){const x=WB.x0+(i+.5)/BW*(WB.x1-WB.x0),z=WB.z0+(j+.5)/BH*(WB.z1-WB.z0),m=gm(x,z),h=hAt(x,z),sl=h>0?slopeAt(x,z):0;
  const c=baseColor(m.x,m.y,h,sl),k=(j*BW+i)*4;img.data[k]=shade(c[0]);img.data[k+1]=c[1];img.data[k+2]=c[2];img.data[k+3]=255;}
 bg.putImageData(img,0,0);
 const c=document.createElement('canvas');c.width=CW;c.height=CH;groundCanvas=c;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(base,0,0,CW,CH);
 // brushwork: short strokes in the colour underneath, lighter and darker, laid along the contours
 const px=img.data;
 for(let i=0;i<260000;i++){const u=rnd(),v=rnd(),bi=Math.min(BW-1,u*BW|0),bj=Math.min(BH-1,v*BH|0),k=(bj*BW+bi)*4;const f=rr(.82,1.16);
  g.fillStyle=`rgba(${Math.min(255,px[k]*f)|0},${Math.min(255,px[k+1]*f)|0},${Math.min(255,px[k+2]*f)|0},${rr(.25,.55)})`;
  const x=u*CW,y=v*CH,len=rr(6,22),ang=rr(-.5,.5);g.save();g.translate(x,y);g.rotate(ang);g.beginPath();g.ellipse(0,0,len,rr(1.4,3.2),0,0,7);g.fill();g.restore();}
 // sea: wave strokes, foam along the shore
 g.save();mapPath(g,COAST);g.rect(CW,0,-CW,CH);g.clip('evenodd');
 for(let i=0;i<14000;i++){const x=rnd()*CW,y=rnd()*CH;g.strokeStyle=`rgba(255,255,255,${rr(.04,.14)})`;g.lineWidth=rr(1,2.4);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rr(6,14),y-rr(2,4),x+rr(14,30),y);g.stroke();}
 for(const w of [26,14,6]){g.strokeStyle=`rgba(230,248,250,${w===6?.55:.18})`;g.lineWidth=w*cs*.5;mapPath(g,COAST);g.stroke();}
 if(NIGHT){// the moon's path on the sea
  for(let i=0;i<900;i++){const t=rnd(),m=[lerp(1650,1150,t)+rr(-60,60)*t,lerp(1180,760,t)];if(isLand(m[0],m[1]))continue;const w=m2w(...m);g.fillStyle=`rgba(220,236,255,${rr(.1,.4)})`;g.fillRect(cx(w.x),cz(w.z),rr(8,30),rr(1.5,3));}}
 g.restore();
 // rivers and lakes: a bright edge and ripples
 g.save();mapPath(g,COAST);g.clip();
 for(const rv of RIVERS){g.strokeStyle='rgba(220,240,245,.35)';g.lineWidth=rv.w*cs*1.15;g.lineCap='round';g.lineJoin='round';mapPath(g,rv.pts,false);g.stroke();g.strokeStyle='#4f97b0';g.lineWidth=rv.w*cs*.85;mapPath(g,rv.pts,false);g.stroke();
  g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1.4;mapPath(g,rv.pts.map(([x,y])=>[x+1,y-1.5]),false);g.stroke();}
 for(const l of LAKES){g.strokeStyle='rgba(230,248,250,.4)';g.lineWidth=5*cs;mapPath(g,l);g.stroke();g.fillStyle='#4f8faa';mapPath(g,l);g.fill();}
 g.restore();
 // Rivendell's falls, white streaks down the cliff behind the house
 for(const [x,w] of [[706,4],[738,6],[760,3.5]]){const pts=[];for(let y=452;y<=528;y+=3)pts.push([x+Math.sin(y/9)*1.2,y]);g.lineCap='round';g.strokeStyle='rgba(120,180,210,.6)';g.lineWidth=(w+2.5)*cs;mapPath(g,pts,false);g.stroke();g.strokeStyle='#eef8fc';g.lineWidth=w*cs;mapPath(g,pts,false);g.stroke();
  g.strokeStyle='rgba(160,210,235,.8)';g.lineWidth=1.2;for(let k=-1;k<=1;k++){mapPath(g,pts.map(([px,py])=>[px+k*w*.3,py]),false);g.stroke();}}
 // lava: rivers of fire down Mount Doom, cracks in the ash plains (painted, and in the glow map)
 lavaCanvas=document.createElement('canvas');lavaCanvas.width=CW/2;lavaCanvas.height=CH/2;const lg=lavaCanvas.getContext('2d');lg.fillStyle='#000';lg.fillRect(0,0,CW/2,CH/2);
 const lava=(pts,w)=>{for(const [ctx,s] of [[g,1],[lg,.5]]){ctx.save();ctx.scale(s,s);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(255,90,20,.35)';ctx.lineWidth=w*2.4*cs;mapPath(ctx,pts,false);ctx.stroke();ctx.strokeStyle='#ff6a1a';ctx.lineWidth=w*cs;mapPath(ctx,pts,false);ctx.stroke();ctx.strokeStyle='#ffd27a';ctx.lineWidth=w*.35*cs;mapPath(ctx,pts,false);ctx.stroke();ctx.restore();}};
 const V=VOLCANO;
 for(const [a,len] of [[.5,1],[1.2,.9],[2.3,.8],[-.3,.75],[3.4,.7]]){const pts=[];for(let t=.1;t<=len;t+=.06){const r=t*V.r*1.15;pts.push([V.x+Math.cos(a+Math.sin(t*6)*.25)*r,V.y+Math.sin(a+Math.sin(t*6)*.25)*r/1.25]);}lava(pts,3.4);}
 lava(ell(V.x,V.y,V.r*.11,V.r*.09,20),3);
 for(let i=0;i<26;i++){let x=rr(1170,1800),y=rr(900,1130);if(!inPoly({x,y},MORDOR))continue;const pts=[[x,y]];for(let k=0;k<6;k++){x+=rr(-14,14);y+=rr(-6,6);pts.push([x,y]);}lava(pts,rr(.5,.9));}
}
// forests darken the ground under them; fields, hedges and the roads are painted over the base
const ROADS=[
 {name:'east',pts:[[112,578],[180,612],[250,668],[340,664],[420,652],[480,642],[560,612],[640,566],[704,548]]},
 {name:'greenway',pts:[[470,640],[482,520],[468,400],[472,300],[430,262],[350,232]]},
 {name:'kingsroad',pts:[[900,124],[928,200],[952,318],[962,420],[1060,474],[1180,510],[1250,548]]},
 {name:'southroad',pts:[[975,912],[1060,890],[1110,820],[1150,740],[1250,724]]},
 {name:'riverroad',pts:[[1430,560],[1520,524],[1600,474],[1690,436]]},
 {name:'mountain',pts:[[1700,392],[1736,312],[1772,236]]},
 {name:'narnia',pts:[[248,684],[232,780],[214,872],[262,958],[340,1010],[400,1060]]},
 {name:'westroad',pts:[[522,714],[600,782],[650,862],[760,898],[900,906]]},
 {name:'wolfsroad',pts:[[928,302],[800,292],[650,272],[520,262]]},
 {name:'tourney',pts:[[1300,600],[1420,520],[1470,500]]},
].map(r=>({...r,pts:chaikin(r.pts,3,false)}));
function paintFields(){
 const g=groundCanvas.getContext('2d');
 // patchwork farmland round the towns
 const farms=[[250,640,170,'#c9c27a'],[470,640,120,'#c4b46a'],[1300,580,200,'#d1b96a'],[1720,460,150,'#a9a65e'],[960,920,120,'#c9bf78'],[420,1000,110,'#c6c67a'],[950,320,110,'#b8b48a'],[1550,560,120,'#c9b46a']];
 for(const [fx,fy,r,col] of farms)for(let i=0;i<r*1.4;i++){const a=rnd()*Math.PI*2,d=Math.sqrt(rnd())*r,mx=fx+Math.cos(a)*d,my=fy+Math.sin(a)*d*.8;
  const w0=m2w(mx,my),h=hAt(w0.x,w0.z);if(h<0.3||h>24||slopeAt(w0.x,w0.z)>.18||isWaterM(mx,my)||snowAt(mx,my)>.4||inPoly({x:mx,y:my},MORDOR))continue;const w=m2w(mx,my);
  g.save();g.translate(cx(w.x),cz(w.z));g.rotate(rr(-.4,.4));const fw=rr(12,30)*cs,fd=rr(10,22)*cs;
  g.fillStyle=pick([col,'#9fbf62','#b6c46a','#d8c47a','#8fb058','#c9a85a']);g.globalAlpha=rr(.45,.75);g.fillRect(-fw/2,-fd/2,fw,fd);
  g.globalAlpha=.25;g.strokeStyle='#5a6a32';g.lineWidth=1;for(let k=-fw/2;k<fw/2;k+=4){g.beginPath();g.moveTo(k,-fd/2);g.lineTo(k,fd/2);g.stroke();}
  g.globalAlpha=.6;g.strokeStyle='#4f6e33';g.lineWidth=2.2;g.strokeRect(-fw/2,-fd/2,fw,fd);g.restore();}
 g.globalAlpha=1;
 // roads: packed earth with a darker edge
 for(const r of ROADS){g.lineCap='round';g.lineJoin='round';g.strokeStyle='rgba(90,70,45,.35)';g.lineWidth=8*cs;mapPath(g,r.pts,false);g.stroke();g.strokeStyle='#cdb68c';g.lineWidth=5.6*cs;mapPath(g,r.pts,false);g.stroke();
  g.strokeStyle='rgba(255,245,220,.25)';g.lineWidth=1.2*cs;mapPath(g,r.pts,false);g.stroke();}
}
function paintPlots(){
 const g=groundCanvas.getContext('2d');
 for(const id in LANDMARKS){const L=LANDMARKS[id];if(!L.ground)continue;const [fw,fd]=L.foot,a=L.a,s=L.grp.scale.x;
  g.save();g.translate(cx(a.x),cz(a.z));g.fillStyle=L.ground;g.globalAlpha=.85;g.beginPath();g.ellipse(0,0,fw*s*cs,fd*s*cs,0,0,7);g.fill();g.restore();}
 g.globalAlpha=1;
}

// ---------- occupancy, in ground map units ----------
const OC={x0:-100,y0:-200,w:1100,h:750,res:2};OC.a=new Uint8Array(OC.w*OC.h);
const occ=(mx,my)=>{const i=Math.floor((mx-OC.x0)/OC.res),j=Math.floor((my-OC.y0)/OC.res);if(i<0||j<0||i>=OC.w||j>=OC.h)return 1;return OC.a[j*OC.w+i];};
function take(mx,my,r){for(let y=my-r;y<=my+r;y+=OC.res)for(let x=mx-r;x<=mx+r;x+=OC.res){const i=Math.floor((x-OC.x0)/OC.res),j=Math.floor((y-OC.y0)/OC.res);if(i>=0&&j>=0&&i<OC.w&&j<OC.h)OC.a[j*OC.w+i]=1;}}
function takeRect(x0,y0,x1,y1){for(let y=y0;y<=y1;y+=OC.res)for(let x=x0;x<=x1;x+=OC.res)take(x,y,0);}
function takeLandmarks(){for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const p=[gm(b.min.x,b.min.z),gm(b.max.x,b.max.z)];takeRect(Math.min(p[0].x,p[1].x)-4,Math.min(p[0].y,p[1].y)-4,Math.max(p[0].x,p[1].x)+4,Math.max(p[0].y,p[1].y)+4);}}
function takeRoads(){for(const r of ROADS)for(let i=0;i<r.pts.length-1;i++){const [ax,ay]=r.pts[i],[bx,by]=r.pts[i+1],L=Math.hypot(bx-ax,by-ay);for(let t=0;t<=L;t+=2)take(ax+(bx-ax)*t/L,ay+(by-ay)*t/L,5);}}

// ---------- villages, towns and city walls ----------
const WORLD=new THREE.Group();
const STYLE={
 red:()=>({w:wall('plaster',pick(['#f1e6cf','#ecdcc0','#f4ecdc'])),r:roof(pick([TERRA,'#b4532f','#cf7044']))}),
 timber:()=>({w:wall('timber',pick(['#efe6d2','#e6d9bd','#f2ead8'])),r:roof(pick(['#5a4a46','#6a4e3a','#8a4a32','#4a4a52']))}),
 thatch:()=>({w:wall(pick(['timber','plaster']),pick(['#efe6d2','#e8dcc0'])),r:roof(pick(['#b8944f','#a8843f','#c4a05a']),'thatch')}),
 north:()=>({w:wall('stonewin',pick(['#a8a49c','#9a968e','#b0aaa0'])),r:SNOWR}),
 white:()=>({w:wall('plaster',pick(['#f6f2ea','#efe9de'])),r:roof(pick(['#8e98a6','#7a8696']))}),
 narnia:()=>({w:wall('plaster',pick(['#f4ead6','#efe2c8'])),r:roof(pick(['#c0392b','#b4532f','#d9a03a']))}),
};
function styleAt(mx,my){if(snowAt(mx,my)>.5||my<330)return 'north';if(mx>1550)return 'timber';if(mx>1150&&my<760)return 'red';if(my>820&&mx<700)return 'narnia';if(mx>800&&my>820)return 'white';return rnd()<.55?'thatch':'timber';}
function placeHouse(mx,my,size,style,angBase=null){
 const w=rr(7,11)*size,d=rr(5.5,8)*size,rad=Math.max(w,d)*.55;if(occ(mx,my)||isWaterM(mx,my))return false;
 const p=m2w(mx,my),h=hAt(p.x,p.z);if(h<.3||slopeAt(p.x,p.z)>.35)return false;
 for(const [dx,dy] of [[rad,0],[-rad,0],[0,rad*KZ],[0,-rad*KZ]])if(occ(mx+dx,my+dy)||isWaterM(mx+dx,my+dy))return false;
 take(mx,my,rad*.9);const s=STYLE[style](),ang=(angBase??rr(0,Math.PI))+rr(-.15,.15);
 house(WORLD,p.x,h-1.5,p.z,w,d,rr(5,8)*size+1.5,ang,s.w,s.r,style==='north'?.8:.6);return true;}
function town(poly,n,style,size=1,grid=null){let made=0;const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
 for(let k=0;k<n*6&&made<n;k++){const mx=rr(Math.min(...xs),Math.max(...xs)),my=rr(Math.min(...ys),Math.max(...ys));if(!inPoly({x:mx,y:my},poly))continue;
  if(placeHouse(mx,my,size,typeof style==='function'?style(mx,my):style,grid))made++;}}
function cityWall(poly,mat,h=11){
 const pts=poly.map(([mx,my])=>{const w=m2w(mx,my);return [w.x,w.z];});
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/14));
  for(let k=0;k<n;k++){const p0=[lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)],p1=[lerp(a[0],b[0],(k+1)/n),lerp(a[1],b[1],(k+1)/n)];
   const mid=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],gmm=gm(mid[0],mid[1]);if(isWaterM(gmm.x,gmm.y)||occ(gmm.x,gmm.y))continue;const y=hAt(mid[0],mid[1])-3;cwall(WORLD,mat,p0[0],p0[1],p1[0],p1[1],y,h+3,3);}
  const ga=gm(a[0],a[1]);if(!isWaterM(ga.x,ga.y)&&!occ(ga.x,ga.y))tower(WORLD,mat,null,a[0],hAt(a[0],a[1])-3,a[1],4.6,h+9);
  for(let t=a[0],k=0;k<L;k+=14)take(...Object.values(gm(lerp(a[0],b[0],k/L),lerp(a[1],b[1],k/L))),6);}
}
const KL_POLY=[[1176,452],[1300,424],[1364,438],[1372,540],[1424,600],[1414,668],[1380,704],[1252,716],[1192,690],[1166,580]];
const NOVI_POLY=[[1632,352],[1760,346],[1872,398],[1892,500],[1866,584],[1760,596],[1676,520],[1624,440]];
const BREE_POLY=[[420,580],[520,580],[540,650],[500,700],[430,680]];
// villages scattered over the land: centre, houses, radius
const VILLAGES=[[160,610,7,40],[310,600,6,36],[300,690,6,36],[200,700,5,30],[560,660,6,34],[640,610,5,30],[760,360,6,36],[1000,360,8,44],[1080,250,6,36],
 [870,170,5,30],[640,200,6,34],[560,300,5,30],[1120,600,9,46],[1500,560,8,44],[1560,640,7,40],[1600,420,6,34],[1500,380,6,36],[1700,280,5,30],
 [880,940,8,40],[760,960,8,44],[620,960,7,40],[520,1050,6,36],[300,1040,6,34],[340,870,5,30],[660,500,5,30],[1020,520,7,40],[1180,420,6,36],[1400,600,0,0]];
function buildSettlements(){
 const rst=wall('stone','#d9c4a0'),nst=wall('stone','#a49a8a');
 cityWall(KL_POLY,rst,12);cityWall(NOVI_POLY,nst,10);
 town(KL_POLY,520,'red',.9);town(NOVI_POLY,380,'timber',.95);town(BREE_POLY,30,'thatch',.9);
 for(const [x,y,n,r] of VILLAGES){if(!n)continue;const st=styleAt(x,y);let made=0;for(let k=0;k<n*10&&made<n;k++){const a=rnd()*Math.PI*2,d=Math.sqrt(rnd())*r;if(placeHouse(x+Math.cos(a)*d,y+Math.sin(a)*d*.75,rr(.8,1.05),st))made++;}}
 // windmills on the farmland
 for(const [x,y] of [[200,560],[350,760],[1180,620],[1480,600],[900,960],[600,1000],[1620,520]]){if(occ(x,y)||isWaterM(x,y))continue;const p=m2w(x,y),h=hAt(p.x,p.z);take(x,y,8);
  C(WORLD,wall('plaster','#efe6d2'),p.x,h-1,p.z,3.2,14,10,2.4);put(WORLD,roof('#6a4e3a'),coneGeo(3,4,10),M4(p.x,h+13,p.z));
  for(let i=0;i<4;i++)put(WORLD,flat('#f2ece0'),boxGeo(1.6,11,.3),M4e(p.x,h+14,p.z+3.4,0,0,i*Math.PI/2+.4));}
}

// ---------- trees ----------
const trees={pine:[],snow:[],leaf:[]};
function treeDensity(mx,my,h,sl){
 if(h<.5||sl>.9||h>92||inPoly({x:mx,y:my},MORDOR))return [0];
 const n=fbm(mx/70+11,my/70-7,4);let d=smooth(.5,.68,n)*.55;
 const regions=[[200,900,110,1,'snow'],[380,560,60,.9,'leaf'],[1060,380,90,.8,'pine'],[960,200,70,.5,'pine'],[1640,620,60,.7,'leaf'],[760,470,60,.6,'pine'],[1800,240,90,.5,'pine'],[600,870,60,.5,'leaf'],[1100,700,60,.4,'leaf'],[240,300,90,.4,'pine']];
 let kind=snowAt(mx,my)>.4||h>55?'snow':my<420||h>30?'pine':'leaf';
 for(const [x,y,r,v,k] of regions){const t=smooth(r,r*.5,Math.hypot(mx-x,(my-y)*1.2));if(t>0){d=Math.max(d,v*t*(.6+.6*n));if(t>.3)kind=k==='snow'||snowAt(mx,my)>.4?'snow':k;}}
 if(mx<430&&my>540&&my<800)d*=.35;// the Shire: hedgerow trees, not forest
 return [d,kind];
}
function buildTrees(){
 for(let k=0;k<160000;k++){const mx=rr(-40,2040),my=rr(-60,1220);if(occ(mx,my)||isWaterM(mx,my))continue;
  const p=m2w(mx,my),h=hAt(p.x,p.z),sl=slopeAt(p.x,p.z);const [d,kind]=treeDensity(mx,my,h,sl);if(rnd()>d)continue;
  if(samp(RIVB,mx,my)>.1)continue;trees[kind].push({x:p.x,y:h,z:p.z,s:rr(.75,1.25)});take(mx,my,1.4);}
 // the Shire's hedgerow trees
 for(let k=0;k<1400;k++){const mx=rr(120,440),my=rr(540,800);if(occ(mx,my)||isWaterM(mx,my))continue;const p=m2w(mx,my);trees.leaf.push({x:p.x,y:hAt(p.x,p.z),z:p.z,s:rr(.7,1.1)});take(mx,my,1.4);}
}
function addTrees(){
 const dummy=new THREE.Object3D(),col=new THREE.Color();
 const mk=(geos,list,colors)=>{if(!list.length)return;const geo=mergeGeometries(geos.map(([g,c])=>{const q=g.index?g.toNonIndexed():g.clone();const n=q.attributes.position.count,a=new Float32Array(n*3),cc=new THREE.Color(c);for(let i=0;i<n;i++){a[i*3]=cc.r;a[i*3+1]=cc.g;a[i*3+2]=cc.b;}q.setAttribute('color',new THREE.BufferAttribute(a,3));for(const k of Object.keys(q.attributes))if(!['position','normal','color'].includes(k))q.deleteAttribute(k);return q;}));
  const m=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}),list.length);
  list.forEach((t,i)=>{dummy.position.set(t.x,t.y-.5,t.z);dummy.rotation.y=rnd()*6;dummy.scale.set(t.s,t.s*rr(.9,1.2),t.s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);col.set(pick(colors)).multiplyScalar(rr(.85,1.12));m.setColorAt(i,col);});
  m.castShadow=m.receiveShadow=true;scene.add(m);};
 const trunk=new THREE.CylinderGeometry(.35,.5,3,5).translate(0,1.5,0);
 mk([[trunk,'#5b4636'],[new THREE.ConeGeometry(3.4,7,7).translate(0,5.5,0),'#ffffff'],[new THREE.ConeGeometry(2.6,6,7).translate(0,8.5,0),'#ffffff']],trees.pine,['#2f5a3a','#36603c','#2a4f36','#3d6a40']);
 mk([[trunk,'#5b4636'],[new THREE.ConeGeometry(3.4,7,7).translate(0,5.5,0),'#3a5e46'],[new THREE.ConeGeometry(2.6,6,7).translate(0,8.5,0),'#3a5e46'],[new THREE.ConeGeometry(2.7,2.4,7).translate(0,4.1,0),'#f4f7fa'],[new THREE.ConeGeometry(1.7,2.6,7).translate(0,10.4,0),'#f4f7fa']],trees.snow,['#ffffff','#f0f4f8','#e8eef4']);
 const blob=new THREE.IcosahedronGeometry(3.4,1).scale(1,.85,1).translate(0,5.4,0);
 mk([[trunk,'#5b4636'],[blob,'#ffffff']],trees.leaf,['#5f8f3a','#6a9a40','#7aa84a','#55803a','#8aa848','#6f9442']);
}

// ---------- ships ----------
function ship(g,x,z,ang,s=1,sailCol='#f2ece0'){const y=SEA;
 const hull=new THREE.Shape();hull.moveTo(-9,-3);hull.lineTo(7,-3);hull.quadraticCurveTo(12,0,7,3);hull.lineTo(-9,3);hull.lineTo(-9,-3);
 const hg=new THREE.ExtrudeGeometry(hull,{depth:3,bevelEnabled:false});hg.rotateX(-Math.PI/2);put(g,flat('#6a4a32'),hg,M4(x,y-.5,z,ang,s,s,s));
 const c=Math.cos(ang),sn=Math.sin(ang);
 for(const [o,hh] of [[-2,15],[4,11]]){put(g,flat('#4a3626'),cylGeo(.25,.25,hh*s,5),M4(x+o*s*c,y+2*s,z-o*s*sn));
  put(g,flat(sailCol),boxGeo(.4,hh*.55*s,6*s),M4(x+o*s*c,y+2*s+hh*.3*s,z-o*s*sn,ang));}
}
function buildShips(){
 const sea=[[40,320],[60,820],[160,1150],[700,1170],[980,1180],[1500,1190],[1700,780],[1560,790],[1980,300],[1990,680],[1960,960],[30,1080],[1380,760],[1820,740]];
 for(const [mx,my] of sea){if(!isWaterM(mx,my))continue;const p=m2w(mx,my);ship(WORLD,p.x,p.z,rnd()*6,rr(1,1.3),pick(['#f2ece0','#e8dcc0','#c9372c','#f2ece0']));}
 // moored at Novigrad's quays and in King's Landing's harbour
 for(const [mx,my] of [[1900,452],[1914,500],[1880,520],[1330,740],[1280,756],[1420,724],[1920,430]]){if(!isWaterM(mx,my))continue;const p=m2w(mx,my);ship(WORLD,p.x,p.z,rr(-.3,.3),.9);}
}
// stone bridges where the roads cross rivers
function buildBridges(){
 for(const r of ROADS)for(let i=0;i<r.pts.length-1;i++){const [x,y]=r.pts[i];if(!isRiver(x,y))continue;const p=m2w(x,y),q=m2w(...r.pts[i+1]),ang=Math.atan2(-(q.z-p.z),q.x-p.x);
  put(WORLD,wall('stone','#b8ad9a'),boxGeo(18,2.4,7),M4(p.x,-.6,p.z,ang));}
}

// ---------- traffic: riders and carts on the roads, out in one lane and back in the other ----------
const HEADS=16;
const headingOf=(dx,dz)=>((Math.round(Math.atan2(dz,dx)/(Math.PI*2/HEADS))%HEADS)+HEADS)%HEADS;
function pointAt(pts,acc,t){t=Math.max(0,Math.min(acc.at(-1),t));let i=1;while(i<acc.length-1&&acc[i]<t)i++;const f=(t-acc[i-1])/((acc[i]-acc[i-1])||1);return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f];}
function trafficRoutes(visible){
 const routes=[];
 for(const r of ROADS){
  const wp=r.pts.map(W);const acc=[0];for(let i=1;i<wp.length;i++)acc.push(acc[i-1]+Math.hypot(wp[i][0]-wp[i-1][0],wp[i][1]-wp[i-1][1]));const total=acc.at(-1);const lane=1.8;
  const n=Math.max(1,Math.round(total/360)),piece=total/n;
  for(let k=0;k<n;k++){
   const a=k*piece,b=a+piece,pts=[],dirs=[];
   const lanePt=(t,dir)=>{const p=pointAt(wp,acc,t),q=pointAt(wp,acc,t+dir*1.5);let dx=q[0]-p[0],dz=q[1]-p[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;const x=p[0]-dz*lane,z=p[1]+dx*lane;return {x,z,h:headingOf(dx,dz),y:Math.max(0,hAt(x,z))};};
   for(let t=a;t<=b+.01;t+=6)pts.push(lanePt(Math.min(t,b),1));
   for(let t=b;t>=a-.01;t-=6)pts.push(lanePt(Math.max(t,a),-1));
   pts.push(pts[0]);
   const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));const L=cum.at(-1);const T=c=>+(c/L).toFixed(5);
   let last=-1;pts.forEach((p,i)=>{if(i===pts.length-1)return;const q=pts[i+1],h=headingOf(q.x-p.x,q.z-p.z);if(h!==last){dirs.push([i?T(cum[i]):0,h]);last=h;}});
   const hide=[];let from=null;
   const seen=i=>{const p=pts[i];const m=w2m(p.x,p.y,p.z);if(!inFrame(m,-6))return false;return visible(p.x,p.y,p.z);};
   for(let i=0;i<pts.length;i++){const v=seen(i);if(!v&&from===null)from=i;if(v&&from!==null){hide.push([T(Math.max(0,cum[from]-4)),T(Math.min(L,cum[i]+4))]);from=null;}}
   if(from!==null)hide.push([T(Math.max(0,cum[from]-4)),1]);
   const half=pts.length/2|0,turn=c=>[T(Math.max(0,c-8)),T(Math.min(L,c+8))];
   hide.push(turn(cum[half-1]+(cum[half]-cum[half-1])/2));hide.unshift([0,T(8)]);hide.push([T(L-8),1]);
   hide.sort((x,y)=>x[0]-y[0]);const merged=[];for(const hd of hide){const m=merged.at(-1);if(m&&hd[0]<=m[1])m[1]=Math.max(m[1],hd[1]);else merged.push([...hd]);}
   const hidden=merged.reduce((s2,[x,y])=>s2+(y-x),0);if(hidden>.5)continue;
   routes.push({len:Math.round(L),pts:pts.map((p,i)=>{const m=w2m(p.x,p.y,p.z);return [T(cum[i]),+m.x.toFixed(1),+m.y.toFixed(1)];}),dir:dirs,hide:merged});
  }
 }
 return routes;
}
// What the camera actually sees at a point: render the scene's depth, then compare a point's own depth with it.
function depthMask(){
 const Wd=MW,Hd=MH,rt=new THREE.WebGLRenderTarget(Wd,Hd);const near=cam.near,far=cam.far;
 const dm=new THREE.ShaderMaterial({uniforms:{n:{value:near},f:{value:far}},vertexShader:'varying float vz;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvec4 mv=modelViewMatrix*p;vz=-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform float n,f;varying float vz;void main(){float d=clamp((vz-n)/(f-n),0.,1.)*255.;float r=floor(d);float g2=fract(d)*255.;gl_FragColor=vec4(r/255.,floor(g2)/255.,fract(g2),1.);}'});
 scene.overrideMaterial=dm;const bg=scene.background;scene.background=new THREE.Color('#ffffff');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(Wd*Hd*4);renderer.readRenderTargetPixels(rt,0,0,Wd,Hd,px);renderer.setRenderTarget(null);
 scene.overrideMaterial=null;scene.background=bg;
 const v=new THREE.Vector3();
 return (x,y,z)=>{const m=w2m(x,y,z),u=Math.round(m.x),vv=Math.round(Hd-1-m.y);if(u<0||vv<0||u>=Wd||vv>=Hd)return false;const k=(vv*Wd+u)*4;
  const d=(px[k]+px[k+1]/255+px[k+2]/65025)/255*(far-near)+near;v.set(x,y+1.5,z).applyMatrix4(cam.matrixWorldInverse);return -v.z<=d+3;};
}
// The riders' sprite sheet: one row per horse and cloak (the last is a covered wagon), one column per heading.
const RIDERS=[['#7a5236','#a8281f'],['#efe8dc','#2c4e8a'],['#2a2422','#2f6a3a'],['#a0663a','#6a6a70'],['#8a8a8e','#d6a838']];
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||176),ROWS=RIDERS.length+1;
 renderer.setSize(CELL*HEADS,CELL*ROWS);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1500,1650,700).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.3}));floor.receiveShadow=true;scene.add(floor);
 const horseMat=new THREE.MeshStandardMaterial({roughness:.7}),cloakMat=new THREE.MeshStandardMaterial({roughness:.8}),dark=flat('#2a2018'),skin=flat('#e0b48a');
 const horse=()=>{const h=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(1.5,4.6,4,10).rotateX(Math.PI/2),horseMat);body.position.y=4.2;h.add(body);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.7,1,3.4,8),horseMat);neck.position.set(0,6,3.2);neck.rotation.x=.6;h.add(neck);
  const head=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.1,2.6),horseMat);head.position.set(0,7.2,4.8);head.rotation.x=.4;h.add(head);
  for(const [x,z] of [[-.8,2],[.8,2],[-.8,-2],[.8,-2]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.35,.3,3.4,6),horseMat);l.position.set(x,1.7,z);h.add(l);}
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.5,3,6),dark);tail.position.set(0,3.6,-3.8);tail.rotation.x=-2.6;h.add(tail);h.traverse(o=>{if(o.isMesh)o.castShadow=true;});return h;};
 const lights=g=>{if(!NIGHT)return;const t=new THREE.Mesh(new THREE.SphereGeometry(.7,8,6),new THREE.MeshBasicMaterial({color:'#ffc060'}));t.position.set(1.6,10,1.4);g.add(t);
  const tex=canvasTex(128,128,(g2,w,h)=>{const gr=g2.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,200,120,.6)');gr.addColorStop(1,'rgba(255,180,90,0)');g2.fillStyle=gr;g2.fillRect(0,0,w,h);},false);
  const pool=new THREE.Mesh(new THREE.PlaneGeometry(16,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));pool.position.set(1,.06,1);g.add(pool);};
 const rider=new THREE.Group();{rider.add(horse());const torso=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.4,3.2,8),cloakMat);torso.position.set(0,7.2,-.4);torso.castShadow=true;rider.add(torso);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(.75,10,8),skin);hd.position.set(0,9.4,-.3);rider.add(hd);const cape=new THREE.Mesh(new THREE.BoxGeometry(2.6,3.4,.4),cloakMat);cape.position.set(0,6.6,-1.6);cape.rotation.x=.25;rider.add(cape);lights(rider);}
 const wagon=new THREE.Group();{const hz=horse();hz.position.z=5.5;hz.children.forEach(o=>{if(o.material===horseMat)o.material=flat('#7a5236');});wagon.add(hz);
  const bed=new THREE.Mesh(new THREE.BoxGeometry(5,1.6,8),flat('#7a5a3a'));bed.position.set(0,2.8,-2.5);bed.castShadow=true;wagon.add(bed);
  const cover=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,7.6,14,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),flat('#efe6d0'));cover.position.set(0,3.6,-2.5);cover.castShadow=true;wagon.add(cover);
  for(const [x,z] of [[-2.7,0],[2.7,0],[-2.7,-5],[2.7,-5]]){const w=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,.4,12).rotateZ(Math.PI/2),dark);w.position.set(x,1.3,z);wagon.add(w);}lights(wagon);}
 if(NIGHT)hemi.intensity=1.1;
 scene.add(rider,wagon);
 for(let row=0;row<ROWS;row++){const isW=row===ROWS-1;rider.visible=!isW;wagon.visible=isW;if(!isW){horseMat.color.set(RIDERS[row][0]);cloakMat.color.set(RIDERS[row][1]);}
  for(let d=0;d<HEADS;d++){const a=d*Math.PI*2/HEADS,ry=Math.atan2(Math.cos(a),Math.sin(a));rider.rotation.y=wagon.rotation.y=ry;
   const y=(ROWS-1-row)*CELL;renderer.setViewport(d*CELL,y,CELL,CELL);renderer.setScissor(d*CELL,y,CELL,CELL);renderer.render(scene,c);}}
 renderer.setScissorTest(false);
 return {cell:CELL,span:F,colors:ROWS,headings:HEADS};
}
// The dragon the app flies across the sky: seen from straight above, nose to +x.
function dragonSprite(){
 renderer.setSize(256,256);scene.background=null;scene.remove(sun);hemi.intensity=1.2;const l=new THREE.DirectionalLight('#ffffff',2.4);l.position.set(-30,100,40);scene.add(l);
 const g=new THREE.Group(),body=flat('#7a2a1e',{roughness:.6}),belly=flat('#c98a3a'),wing=flat('#a8432e',{side:THREE.DoubleSide,roughness:.7});
 const spine=new THREE.CatmullRomCurve3([[-34,0,0],[-24,0,3],[-14,0,-1],[-4,0,0],[6,0,0],[14,0,-2],[20,0,-3]].map(p=>new THREE.Vector3(...p)));
 const tube=new THREE.TubeGeometry(spine,40,1,10);{const p=tube.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);const f=x<-4?.4+.6*(x+34)/30:x<8?1.6:1.6-(x-8)*.06;}}
 const bodyGeo=new THREE.TubeGeometry(spine,40,2.6,10);g.add(new THREE.Mesh(bodyGeo,body));
 const torso=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),body);torso.scale.set(9,3.4,4.6);torso.position.set(-2,0,0);g.add(torso);
 const head=new THREE.Mesh(new THREE.ConeGeometry(2.6,7,8).rotateZ(-Math.PI/2),body);head.position.set(23,0,-3);g.add(head);
 for(const s of [1,-1]){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(6,30*s);sh.lineTo(-4,27*s);sh.lineTo(-10,20*s);sh.lineTo(-16,14*s);sh.lineTo(-20,6*s);sh.lineTo(-14,0);
  const wg=new THREE.Mesh(new THREE.ShapeGeometry(sh),wing);wg.rotation.x=-Math.PI/2;wg.position.set(2,1,0);g.add(wg);
  const bone=new THREE.Mesh(new THREE.CylinderGeometry(.6,.8,30,6),body);bone.position.set(4,1.2,15*s*-1);bone.rotation.x=Math.PI/2;bone.rotation.z=s*.2;g.add(bone);
  for(const [x,z] of [[6,4],[-12,3]]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.7,2,3,6),belly);leg.position.set(x,-1,z*s*-1);g.add(leg);}}
 scene.add(g);
 const c=new THREE.OrthographicCamera(-40,40,40,-40,1,500);c.position.set(0,200,0);c.up.set(0,0,-1);c.lookAt(0,0,0);renderer.render(scene,c);
}

// ---------- assemble ----------
async function main(){
 try{const ff=new FontFace('FWCinzel','url(./fonts/Cinzel-Bold.ttf)');await ff.load();document.fonts.add(ff);FONT_OK=true;}catch(e){console.log('font',e);}
 if(Q.get('cars')){window.META=carSheet();window.DONE=true;return;}
 if(Q.get('sprite')){dragonSprite();window.META={};window.DONE=true;return;}
 buildMasks();
 for(const id in SITES){const s=SITES[id];if(!s.r)continue;const a=anchorOf(id);PADS.push({x:a.g.x,y:a.g.y,r:s.r,h:s.h});}
 buildHeights();
 const wallLine=buildWall();
 landmark('winterfell',buildWinterfell,{ground:'#c9c4bb',foot:[62,46]});
 landmark('castleblack',buildCastleBlack,{ground:'#d4d8de',foot:[52,36]});
 landmark('hogwarts',buildHogwarts,{s:1.05});
 landmark('hogsmeade',buildHogsmeade,{ground:'#c9ccd0',foot:[50,36]});
 landmark('rivendell',buildRivendell,{ground:'#b9b49e',foot:[48,34]});
 landmark('hobbiton',buildHobbiton,{ground:'#9cc160',foot:[54,40]});
 landmark('bree',buildBree,{ground:'#b8b08e',foot:[52,38]});
 landmark('home',buildPony,{ground:'#bcae8e',foot:[34,28]});
 landmark('minastirith',buildMinasTirith,{ground:'#cfc8b6',foot:[70,56]});
 landmark('mountdoom',buildDoom);
 landmark('kingslanding',buildSept,{ground:'#e2d6be',foot:[40,34]});
 landmark('court',buildRedKeep,{ground:'#a77a60',foot:[54,42]});
 landmark('police',buildBarracks,{ground:'#cdb894',foot:[36,28]});
 landmark('events',buildTourney,{ground:'#d9c49a',foot:[58,38]});
 landmark('novigrad',buildNovigrad,{ground:'#b9ac94',foot:[44,32]});
 landmark('club',buildChameleon,{ground:'#b9ac94',foot:[28,22]});
 landmark('kaermorhen',buildKaerMorhen,{ground:'#8d8a84',foot:[50,36]});
 landmark('cairparavel',buildCairParavel,{ground:'#d9ccb0',foot:[46,36]});
 landmark('lanternwaste',buildLantern,{ground:'#f2f5f8',foot:[44,34]});
 landmark('yacht',buildHavens);
 // keep the wall's foot and the landmarks clear
 for(const p of wallLine)take(p[0],p[1]+6,24);
 takeLandmarks();takeRoads();
 paintGround();paintFields();paintPlots();
 buildSettlements();buildBridges();buildShips();buildTrees();
 bake(WORLD);scene.add(WORLD);addTrees();
 // the terrain mesh
 const geo=new THREE.PlaneGeometry(WB.x1-WB.x0,WB.z1-WB.z0,NX,NZ);geo.rotateX(-Math.PI/2);geo.translate((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);
 {const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,hAt(p.getX(i),p.getZ(i)));geo.computeVertexNormals();}
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const lavaTex=new THREE.CanvasTexture(lavaCanvas);lavaTex.colorSpace=THREE.SRGBColorSpace;
 const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,roughness:.95,emissive:new THREE.Color('#ffffff'),emissiveMap:lavaTex,emissiveIntensity:NIGHT?1.4:.5}));
 ground.receiveShadow=true;ground.castShadow=true;scene.add(ground);
 let view=cam;
 if(DEBUG){const c=WB;view=new THREE.OrthographicCamera(-(c.x1-c.x0)/2,(c.x1-c.x0)/2,(c.z1-c.z0)/2,-(c.z1-c.z0)/2,1,8000);view.position.set((c.x0+c.x1)/2,3000,(c.z0+c.z1)/2);view.up.set(0,0,-1);view.lookAt((c.x0+c.x1)/2,0,(c.z0+c.z1)/2);}
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,view));
 if(AO&&!DEBUG){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.8;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT)composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.7,.5,.82));
 composer.addPass(new OutputPass());
 composer.render();
 const meta={pins:{},traffic:[],runway:null};
 const screenRect=b=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1};};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 if(!DEBUG)meta.traffic=trafficRoutes(depthMask());
 // sea lanes for the app's ships, the Wall's line for its night glow and the dragon's flight
 meta.boats=[[[40,300],[60,760]],[[30,820],[110,1160]],[[600,1172],[1000,1184]],[[1300,1186],[1700,1170]],[[1440,770],[1800,760]],[[1975,180],[1985,640]],[[1960,900],[1800,1150]]].filter(([a,b])=>isWaterM(...a)&&isWaterM(...b));
 meta.wall=wallLine.filter((_,i)=>i%2===0).map(([x,y])=>{const p=m2w(x,y);const m=w2m(p.x,60,p.z);return [Math.round(m.x),Math.round(m.y)];});
 meta.flight=[[2150,1020],[1600,760],[1180,520],[700,330],[-150,180]];
 meta.sprite='dragon';
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
