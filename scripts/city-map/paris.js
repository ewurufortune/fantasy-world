// Paris city map renderer. Builds Paris in three.js (the Seine and its islands, the Eiffel Tower, the Étoile and its
// avenues, Haussmann blocks with zinc mansard roofs, the Louvre, Notre-Dame, Montmartre...), renders it from the same
// fixed 3/4 camera as Poppywood and writes the image plus metadata (pin boxes, road paths, the river) for the app.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const Q=new URLSearchParams(location.search);
const SCALE=+(Q.get('scale')||1), NIGHT=Q.get('night')==='1', AO=Q.get('ao')!=='0';
const MW=2000,MH=1200;

// ---------- random ----------
let seed=20261114;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---------- camera and the map<->ground mapping (same view as Poppywood) ----------
const YAW=28*Math.PI/180, ELEV=44*Math.PI/180;
const cam=new THREE.OrthographicCamera(-MW/2,MW/2,MH/2,-MH/2,10,12000);
{const D=5000;cam.position.set(Math.sin(YAW)*Math.cos(ELEV)*D,Math.sin(ELEV)*D,Math.cos(YAW)*Math.cos(ELEV)*D);cam.lookAt(0,0,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();}
const FWD=new THREE.Vector3();cam.getWorldDirection(FWD);
function m2w(mx,my){const v=new THREE.Vector3(mx/MW*2-1,1-my/MH*2,-1).unproject(cam);const t=-v.y/FWD.y;return {x:v.x+FWD.x*t,z:v.z+FWD.z*t};}
const _p=new THREE.Vector3();
function w2m(x,y,z){_p.set(x,y,z).project(cam);return {x:(_p.x+1)/2*MW,y:(1-_p.y)/2*MH};}
const g0=w2m(0,0,0),gx=w2m(1,0,0),gz=w2m(0,0,1);
const A={a:gx.x-g0.x,b:gz.x-g0.x,c:gx.y-g0.y,d:gz.y-g0.y,e:g0.x,f:g0.y};
const gm=(x,z)=>({x:A.a*x+A.b*z+A.e,y:A.c*x+A.d*z+A.f});
const corners=[m2w(0,0),m2w(MW,0),m2w(0,MH),m2w(MW,MH)];
const WB={x0:Math.min(...corners.map(c=>c.x))-240,x1:Math.max(...corners.map(c=>c.x))+240,z0:Math.min(...corners.map(c=>c.z))-200,z1:Math.max(...corners.map(c=>c.z))+340};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;
const W=(mx,my)=>{const w=m2w(mx,my);return [w.x,w.z];};
const Wp=pts=>pts.map(p=>W(p[0],p[1]));

// ---------- polyline helpers (world x,z) ----------
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/l));return Math.hypot(px-ax-dx*t,pz-az-dz*t);}
function nearest(pts,x,z){let best={d:1e9,i:0,t:0};for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)),d=Math.hypot(x-ax-dx*t,z-az-dz*t);if(d<best.d){const L=Math.sqrt(l);best={d,i,t,tx:dx/L,tz:dz/L,px:ax+dx*t,pz:az+dz*t};}}return best;}
const plen=pts=>{let s=0;for(let i=1;i<pts.length;i++)s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return s;};
function resample(pts,step){const out=[pts[0].slice()];let carry=0;for(let i=1;i<pts.length;i++){const [ax,az]=pts[i-1],[bx,bz]=pts[i];const L=Math.hypot(bx-ax,bz-az);let t=step-carry;while(t<=L){out.push([ax+(bx-ax)*t/L,az+(bz-az)*t/L]);t+=step;}carry=L-(t-step);}const last=pts[pts.length-1];if(Math.hypot(last[0]-out.at(-1)[0],last[1]-out.at(-1)[1])>step*.3)out.push(last.slice());return out;}
function catmull(pts,sub=8){if(pts.length<3)return pts.map(p=>p.slice());const out=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];for(let k=0;k<sub;k++){const t=k/sub,t2=t*t,t3=t2*t;out.push([0,1].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)));}}out.push(pts.at(-1).slice());return out;}
function tangents(pts){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [dx/L,dz/L];});}
function offsetLine(pts,f){const T=tangents(pts);return pts.map((p,i)=>{const d=typeof f==='function'?f(p,i):f;return [p[0]-T[i][1]*d,p[1]+T[i][0]*d];});}
function inPoly(x,z,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))c=!c;}return c;}
function polyEdgeDist(x,z,poly){let d=1e9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];d=Math.min(d,segDist(x,z,a[0],a[1],b[0],b[1]));}return d;}
function rectPoly(cx,cz,ang,hw,hd){const c=Math.cos(ang),s=Math.sin(ang);return [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([lx,lz])=>[cx+lx*c-lz*s,cz+lx*s+lz*c]);}
function circlePoly(cx,cz,r,n=40){const o=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;o.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}return o;}
const angOf=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);

// ---------- the layout, drawn in map space and carried to the ground ----------
// The Seine arcs from the south-west, past the Eiffel Tower, up to the Concorde and the Louvre, round the islands and away
// to the south-east by Bercy. The right bank is the top of the map, the left bank the bottom.
const SEINE=resample(catmull(Wp([[-120,1040],[110,935],[300,860],[470,768],[640,662],[780,602],[930,578],[1100,574],[1260,590],[1420,615],[1560,650],[1700,715],[1840,800],[1960,868],[2140,960]]),10),6);
const SEINE_T=tangents(SEINE);
const riverHalf=(x,z)=>{const m=gm(x,z);const t=smooth(1100,1180,m.x)*(1-smooth(1615,1690,m.x));return 34+40*t;};
const ISLANDS=[
 Wp(catmull([[1168,598],[1205,584],[1265,577],[1335,579],[1405,590],[1436,605],[1400,622],[1325,630],[1250,626],[1196,615],[1168,598]],6)),// Île de la Cité
 Wp(catmull([[1462,624],[1505,612],[1568,621],[1606,640],[1566,654],[1494,648],[1462,624]],6)),// Île Saint-Louis
];
const BANK_L=offsetLine(SEINE,p=>riverHalf(p[0],p[1])),BANK_R=offsetLine(SEINE,p=>-riverHalf(p[0],p[1]));
const RIVER_POLY=BANK_L.concat(BANK_R.slice().reverse());
const inIsland=(x,z)=>ISLANDS.some(p=>inPoly(x,z,p));
function isWater(x,z,pad=0){const n=nearest(SEINE,x,z);if(n.d>riverHalf(x,z)+pad)return false;const isl=ISLANDS.find(p=>inPoly(x,z,p));if(isl)return pad>0&&polyEdgeDist(x,z,isl)<pad;return true;}
const riverAt=mx=>{let best=null;for(const p of SEINE){const m=gm(p[0],p[1]);if(!best||Math.abs(m.x-mx)<Math.abs(best.m.x-mx))best={p,m};}return best;};

// Montmartre: the hill with Sacré-Cœur on top.
const HILL=W(1130,105);
const hill=(x,z)=>72*Math.exp(-(((x-HILL[0])**2+(z-HILL[1])**2)/(250*250)));

// Places for the pins (map space) and the other landmarks.
const SPOT={
 label:[1060,282],arena:[1822,676],studio:[1540,462],club:[902,452],events:[592,548],backlot:[1745,165],yacht:null,jet:[1700,1090],police:[1452,776],court:[1218,603],home:[1082,852],
 eiffel:[360,930],ecole:[478,1100],trocadero:[248,752],etoile:[300,300],concorde:[760,546],rondpoint:[560,436],opera:[852,296],vendome:[822,418],louvre:[1095,522],
 notredame:[1372,612],hoteldeville:[1340,516],invalides:[655,868],pantheon:[1305,935],luxembourg:[1145,968],montparnasse:[872,1112],sacrecoeur:[1130,96],moulin:[905,170],
 bastille:[1662,552],republique:[1630,452],montaigne:[478,578],
};
const SW=W(...SPOT.etoile),CONC=W(...SPOT.concorde),EIF=W(...SPOT.eiffel),ECOLE=W(...SPOT.ecole);
const EAXIS=(()=>{const dx=ECOLE[0]-EIF[0],dz=ECOLE[1]-EIF[1],L=Math.hypot(dx,dz);return [dx/L,dz/L];})();// tower -> École Militaire

// ---------- roads ----------
// Major roads: [name, map points, width (world), trees]. Widths are the carriageway; sidewalks are added either side.
const SIDE=5;
const MAJOR_DEF=[
 ['champs',[[300,300],[430,368],[560,436],[660,491],[760,546]],30,true],
 ['montaigne',[[560,436],[528,500],[492,575],[452,662]],16,true],
 ['rivoli',[[792,512],[950,474],[1150,470],[1340,482],[1520,500],[1662,552]],16,false],
 ['grands',[[640,392],[745,356],[852,334],[1000,312],[1150,305],[1300,322],[1450,360],[1560,410],[1630,452],[1662,552]],22,true],
 ['opera',[[852,336],[940,404],[1032,486]],16,false],
 ['malesherbes',[[640,392],[700,450],[760,520]],16,false],
 ['sebasto',[[1265,20],[1263,250],[1260,420],[1258,540]],18,true],
 ['palais',[[1258,540],[1252,600],[1246,668]],16,false],
 ['stmichel',[[1246,668],[1238,800],[1228,1000],[1218,1260]],18,true],
 ['stgermain',[[760,742],[930,768],[1080,772],[1238,748],[1380,708],[1500,690],[1600,700]],20,true],
 ['montparnasse',[[560,1092],[700,1080],[880,1078],[1100,1062],[1350,1022],[1580,960],[1760,930]],20,true],
 ['rennes',[[1018,776],[968,900],[905,1074]],16,false],
 ['raspail',[[880,768],[905,880],[935,1074]],16,false],
 ['clichy',[[600,215],[780,192],[960,196],[1160,212],[1340,205],[1520,175],[1680,120]],20,true],
 ['magenta',[[1450,360],[1500,250],[1570,60]],18,false],
 ['bercy',[[1662,552],[1820,588],[2080,628]],18,false],
 ['voltaire',[[1630,452],[1800,420],[2080,370]],18,false],
 ['invalides',[[770,700],[748,860],[725,1020],[700,1080]],18,false],
 ['grenelle',[[575,700],[580,820],[560,960]],16,false],
 ['italie',[[1580,960],[1640,1010]],16,false],
 ['lafayette',[[1000,312],[1130,240],[1180,212]],16,false],
 ['strasbourg',[[1263,250],[1450,360]],14,false],
];
// Avenues fanning out from a square: [center map point, count, start angle (deg, world), skip list, width]
const STARS=[
 {at:SPOT.etoile,n:12,w:18,trees:true,len:900},
 {at:SPOT.ecole,n:7,w:16,trees:false,len:420,a0:0},
 {at:SPOT.bastille,n:5,w:16,trees:false,len:520,a0:12},
 {at:SPOT.republique,n:5,w:14,trees:false,len:340,a0:40},
];

// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.18:1.04;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#121c3c':'#a9cfe0');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const hemi=new THREE.HemisphereLight(NIGHT?'#6576b8':'#cfe0ff',NIGHT?'#2a2440':'#d8c4a4',NIGHT?0.95:0.92);scene.add(hemi);
// a warm late-afternoon sun from the south-west
const sun=new THREE.DirectionalLight(NIGHT?'#9fb4ff':'#ffe9cc',NIGHT?0.5:2.6);
sun.position.set(-1250,1900,900);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);scene.add(sun);

// ---------- textures ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;// window bays per texture side
const WARM=['#ffd88a','#ffe2a6','#fff0cc','#ffc670','#ffdca0','#f5e7ff'];
// Haussmann stone: tall French windows, wrought-iron balconies on the 2nd and 5th floors (rows 6 and 3 from the top).
function stoneTex(lit){return canvasTex(512,512,(g,w)=>{const s=w/TILE;
 if(lit){g.fillStyle='#000';g.fillRect(0,0,w,w);}
 else{g.fillStyle='#f1e8d6';g.fillRect(0,0,w,w);g.fillStyle='rgba(120,100,70,.09)';for(let y=0;y<w;y+=s/4)g.fillRect(0,y,w,1);}
 for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){const x=i*s,y=j*s;
  if(lit){if(rnd()<.46){g.fillStyle=pick(WARM);g.fillRect(x+s*.3,y+s*.17,s*.4,s*.6);}continue;}
  g.fillStyle='#fbf6ea';g.fillRect(x+s*.26,y+s*.13,s*.48,s*.68);
  const gr=g.createLinearGradient(x,y+s*.15,x+s*.4,y+s*.8);gr.addColorStop(0,'#8ea3b2');gr.addColorStop(.5,'#4d5f6d');gr.addColorStop(1,'#33404b');
  g.fillStyle=gr;g.fillRect(x+s*.3,y+s*.17,s*.4,s*.6);g.fillStyle='rgba(240,236,226,.8)';g.fillRect(x+s*.49,y+s*.17,s*.02,s*.6);g.fillRect(x+s*.3,y+s*.36,s*.4,s*.02);
  g.fillStyle='#d9cdb3';g.fillRect(x+s*.22,y+s*.81,s*.56,s*.05);
  if(j===6||j===3){g.fillStyle='#26262a';g.fillRect(x,y+s*.7,s,s*.035);g.fillRect(x,y+s*.82,s,s*.03);for(let k=0;k<8;k++)g.fillRect(x+k*s/8,y+s*.7,s*.012,s*.14);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x,y+s*.85,s,s*.06);}
  else{g.fillStyle='#2a2a2e';g.fillRect(x+s*.3,y+s*.66,s*.4,s*.025);for(let k=0;k<5;k++)g.fillRect(x+s*.3+k*s*.1,y+s*.66,s*.01,s*.11);}
 }});}
// Plaster with shutters, for Montmartre and the old Marais.
function plasterTex(lit){return canvasTex(512,512,(g,w)=>{const s=w/TILE;
 g.fillStyle=lit?'#000':'#f7f2ea';g.fillRect(0,0,w,w);
 for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){const x=i*s,y=j*s;
  if(lit){if(rnd()<.42){g.fillStyle=pick(WARM);g.fillRect(x+s*.34,y+s*.25,s*.32,s*.48);}continue;}
  g.fillStyle='#4b5a66';g.fillRect(x+s*.34,y+s*.25,s*.32,s*.48);g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x+s*.49,y+s*.25,s*.02,s*.48);
  g.fillStyle='#7d8f86';g.fillRect(x+s*.2,y+s*.24,s*.13,s*.5);g.fillRect(x+s*.67,y+s*.24,s*.13,s*.5);
  g.fillStyle='rgba(0,0,0,.15)';for(let k=0;k<5;k++){g.fillRect(x+s*.2,y+s*.28+k*s*.09,s*.13,s*.012);g.fillRect(x+s*.67,y+s*.28+k*s*.09,s*.13,s*.012);}
 }});}
// Shop fronts for the ground floor.
function shopTex(lit){return canvasTex(512,512,(g,w)=>{const s=w/TILE;
 g.fillStyle=lit?'#000':'#e9dfcb';g.fillRect(0,0,w,w);
 for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){const x=i*s,y=j*s;
  if(lit){if(rnd()<.72){g.fillStyle=pick(['#ffd27a','#ffe6b0','#ffc46a','#fff2d6']);g.fillRect(x+s*.1,y+s*.24,s*.8,s*.68);}continue;}
  g.fillStyle=pick(['#2f3a33','#3a2c2c','#2b3242','#3c3a36']);g.fillRect(x+s*.06,y+s*.06,s*.88,s*.16);
  const gr=g.createLinearGradient(x,y+s*.25,x,y+s);gr.addColorStop(0,'#5f6f78');gr.addColorStop(1,'#2a333a');g.fillStyle=gr;g.fillRect(x+s*.1,y+s*.24,s*.8,s*.68);
  g.fillStyle='rgba(255,255,255,.3)';g.fillRect(x+s*.1,y+s*.24,s*.8,s*.03);
 }});}
const TEX={stone:stoneTex(),plaster:plasterTex(),shop:shopTex(),stoneLit:NIGHT?stoneTex(true):null,plasterLit:NIGHT?plasterTex(true):null,shopLit:NIGHT?shopTex(true):null};
// glass for towers and the big glass roofs
TEX.glass=canvasTex(512,512,(g,w)=>{const s=w/TILE;for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){const x=i*s,y=j*s;const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#9fb7c4');gr.addColorStop(.6,'#4c6475');gr.addColorStop(1,'#34495a');g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y,s,2);g.fillRect(x,y,2,s);}});
TEX.glassLit=NIGHT?canvasTex(512,512,(g,w)=>{const s=w/TILE;g.fillStyle='#000';g.fillRect(0,0,w,w);for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++)if(rnd()<.4){g.fillStyle=pick(WARM);g.fillRect(i*s+2,j*s+5,s-4,s-10);}}):null;
// iron-and-glass (Grand Palais, Louvre pyramid, studio roof)
TEX.ironGlass=canvasTex(256,256,(g,w)=>{g.fillStyle='#d4e3e6';g.fillRect(0,0,w,w);g.strokeStyle='#4f625c';g.lineWidth=5;for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,w);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}g.lineWidth=2;for(let i=16;i<w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,w);g.stroke();}});
// the tower's lattice
TEX.lattice=canvasTex(128,128,(g,w)=>{g.fillStyle='#ae9478';g.fillRect(0,0,w,w);g.strokeStyle='#6a553f';g.lineWidth=9;g.strokeRect(0,0,w,w);g.lineWidth=6;g.beginPath();g.moveTo(0,0);g.lineTo(w,w);g.moveTo(w,0);g.lineTo(0,w);g.stroke();g.strokeStyle='rgba(255,220,170,.25)';g.lineWidth=2;g.beginPath();g.moveTo(0,w/2);g.lineTo(w,w/2);g.stroke();});

const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.88,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEX[kind+'Lit'];m.emissiveIntensity=kind==='shop'?1.05:glass?.75:.85;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){const k='g'+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.4,roughness:.5});}
function lightMat(color,day=.15,night=1.6){const k='l'+color+day+night;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?night:day,roughness:.6});}

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
function quad(b,p0,p1,p2,p3,n,u=1,v=1){b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);b.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);}
function quadN(b,p0,p1,p2,p3,u=1,v=1){const e1=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],e2=[p3[0]-p0[0],p3[1]-p0[1],p3[2]-p0[2]];const n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const L=Math.hypot(...n)||1;quad(b,p0,p1,p2,p3,n.map(v=>v/L),u,v);}
// An oriented box: local x runs along (cos a, sin a) on the ground. Walls get window bays of mw x mh.
function frame(cx,cz,ang){const c=Math.cos(ang),s=Math.sin(ang);return {P:(lx,y,lz)=>[cx+lx*c-lz*s,y,cz+lx*s+lz*c],N:(nx,nz)=>[nx*c-nz*s,0,nx*s+nz*c]};}
function obox(wall,roof,cx,y0,cz,ang,w,h,d,mw=4,mh=3.6,skipBottom=true){
 const {P,N}=frame(cx,cz,ang),hw=w/2,hd=d/2,y1=y0+h,Wb=bucket(wall),U=a=>a/mw/TILE,V=a=>a/mh/TILE;
 quad(Wb,P(-hw,y0,hd),P(hw,y0,hd),P(hw,y1,hd),P(-hw,y1,hd),N(0,1),U(w),V(h));
 quad(Wb,P(hw,y0,hd),P(hw,y0,-hd),P(hw,y1,-hd),P(hw,y1,hd),N(1,0),U(d),V(h));
 quad(Wb,P(hw,y0,-hd),P(-hw,y0,-hd),P(-hw,y1,-hd),P(hw,y1,-hd),N(0,-1),U(w),V(h));
 quad(Wb,P(-hw,y0,-hd),P(-hw,y0,hd),P(-hw,y1,hd),P(-hw,y1,-hd),N(-1,0),U(d),V(h));
 if(roof)quad(bucket(roof),P(-hw,y1,hd),P(hw,y1,hd),P(hw,y1,-hd),P(-hw,y1,-hd),[0,1,0],w/30,d/30);
}
// A mansard: steep zinc slopes rising from the cornice to a flat top.
function mansard(mat,top,cx,y0,cz,ang,w,d,h,inset){
 const {P}=frame(cx,cz,ang),a=w/2,b=d/2,a2=Math.max(.5,a-inset),b2=Math.max(.5,b-inset),y1=y0+h,B=bucket(mat);
 quadN(B,P(-a,y0,b),P(a,y0,b),P(a2,y1,b2),P(-a2,y1,b2));quadN(B,P(a,y0,b),P(a,y0,-b),P(a2,y1,-b2),P(a2,y1,b2));
 quadN(B,P(a,y0,-b),P(-a,y0,-b),P(-a2,y1,-b2),P(a2,y1,-b2));quadN(B,P(-a,y0,-b),P(-a,y0,b),P(-a2,y1,b2),P(-a2,y1,-b2));
 quad(bucket(top),P(-a2,y1,b2),P(a2,y1,b2),P(a2,y1,-b2),P(-a2,y1,-b2),[0,1,0]);
}
// A pitched roof along local x.
function gableRoof(mat,cx,y0,cz,ang,w,d,h){const {P}=frame(cx,cz,ang),a=w/2,b=d/2,B=bucket(mat);
 quadN(B,P(-a,y0,b),P(a,y0,b),P(a,y0+h,0),P(-a,y0+h,0));quadN(B,P(a,y0,-b),P(-a,y0,-b),P(-a,y0+h,0),P(a,y0+h,0));
 quadN(B,P(a,y0,b),P(a,y0,-b),P(a,y0+h,0),P(a,y0+h,0));quadN(B,P(-a,y0,-b),P(-a,y0,b),P(-a,y0+h,0),P(-a,y0+h,0));}
function addGeo(mat,geo,matrix){
 const g=geo.index?geo.toNonIndexed():geo.clone();if(matrix)g.applyMatrix4(matrix);
 const b=bucket(mat),p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;
 for(let i=0;i<p.length;i++){b.pos.push(p[i]);b.nor.push(n[i]);}
 for(let i=0;i<p.length/3;i++){b.uv.push(uv?uv[i*2]:0,uv?uv[i*2+1]:0);}
}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
function flush(){for(const b of buckets.values()){if(!b.pos.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));const m=new THREE.Mesh(g,b.mat);m.castShadow=m.receiveShadow=true;scene.add(m);}}
const GEO={
 cyl:new THREE.CylinderGeometry(1,1,1,20),cyl8:new THREE.CylinderGeometry(1,1,1,8),
 sphere:new THREE.SphereGeometry(1,24,16),dome:new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),
 boxg:new THREE.BoxGeometry(1,1,1),cone:new THREE.ConeGeometry(1,1,20),pyr:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4),
 gable:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,.5);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;})(),
};
const STONE_C='#efe6d2',WHITE=flatMat('#f6f2ea'),STONE=flatMat('#e8dcc4'),LIME=flatMat('#ddd0b4'),GOLD=flatMat('#e8b84a',{metalness:.55,roughness:.3}),DARK=flatMat('#34303c'),
 ZINC=flatMat('#a5b0bb',{roughness:.6,metalness:.15}),SLATE=flatMat('#5d6877',{roughness:.6}),COPPER=flatMat('#6faa90',{roughness:.55}),BRONZE=flatMat('#6b5440',{roughness:.5,metalness:.3}),
 WATER=new THREE.MeshStandardMaterial({color:'#4f93a2',roughness:.15,metalness:.1,envMap:ENV,envMapIntensity:.3});
const STONE_WALL=()=>wallMat('stone',STONE_C);

// ---------- drawing on a top-down canvas of the ground (shared by the masks and the ground painting) ----------
const tx=(s,x)=>(x-WB.x0)*s,tz=(s,z)=>(z-WB.z0)*s;
function pathW(g,s,pts,close=true){g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(tx(s,x),tz(s,z)):g.moveTo(tx(s,x),tz(s,z)));if(close)g.closePath();}
function fillW(g,s,pts,col){g.fillStyle=col;pathW(g,s,pts,true);g.fill();}
function strokeW(g,s,pts,w,col,cap='round'){g.strokeStyle=col;g.lineWidth=Math.max(1,w*s);g.lineCap=cap;g.lineJoin='round';pathW(g,s,pts,false);g.stroke();}
const MS=2,MWpx=Math.ceil((WB.x1-WB.x0)/MS),MHpx=Math.ceil((WB.z1-WB.z0)/MS);
// a mask is a top-down canvas read back as bytes: white = taken
function makeMask(draw,ms=MS){const w=Math.ceil((WB.x1-WB.x0)/ms),h=Math.ceil((WB.z1-WB.z0)/ms);const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,w,h);draw(g,1/ms);const d=g.getImageData(0,0,w,h).data;const a=new Uint8Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4];return {a,ms,w,h};}
const at=(M,x,z)=>{const i=Math.floor((x-WB.x0)/M.ms),j=Math.floor((z-WB.z0)/M.ms);return (i<0||j<0||i>=M.w||j>=M.h)?255:M.a[j*M.w+i];};
// bilinear, 0..1
const atSmooth=(M,x,z)=>{const fx=(x-WB.x0)/M.ms-.5,fz=(z-WB.z0)/M.ms-.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;const g=(a,b)=>(a<0||b<0||a>=M.w||b>=M.h)?0:M.a[b*M.w+a]/255;return g(i,j)*(1-u)*(1-v)+g(i+1,j)*u*(1-v)+g(i,j+1)*(1-u)*v+g(i+1,j+1)*u*v;};
function drawRiver(g,s,col,pad=0,islandCol='#000'){
 const L=offsetLine(SEINE,p=>riverHalf(p[0],p[1])+pad),R=offsetLine(SEINE,p=>-riverHalf(p[0],p[1])-pad);
 fillW(g,s,L.concat(R.reverse()),col);
 for(const isl of ISLANDS){fillW(g,s,isl,islandCol);if(pad>0)strokeW(g,s,isl.concat([isl[0]]),pad*2,col);}
}

// ---------- landmarks: where they stand and how much ground they keep clear ----------
const MAJOR=MAJOR_DEF.map(([name,pts,w,trees])=>({name,pts:resample(catmull(Wp(pts),6),4),w,trees,major:true}));
const roadByName=n=>MAJOR.find(r=>r.name===n);
function tangentAt(name,mx,my){const r=roadByName(name),w=W(mx,my),n=nearest(r.pts,w[0],w[1]);return Math.atan2(n.tz,n.tx);}
function riverAng(mx){const r=riverAt(mx);const n=nearest(SEINE,r.p[0],r.p[1]);return Math.atan2(n.tz,n.tx);}
const EANG=Math.atan2(EAXIS[1],EAXIS[0]);
// the yacht moors on the Seine between the Alma and the Pont Alexandre III, on the right-bank side
{const r=riverAt(512),n=nearest(SEINE,r.p[0],r.p[1]),off=-14;const m=gm(r.p[0]-n.tz*off,r.p[1]+n.tx*off);SPOT.yacht=[m.x,m.y];}
// id, half sizes on the ground (before scale), angle, scale, ground colour
const LM=[
 {id:'eiffel',hx:46,hz:46,ang:EANG,s:1.3,surface:'#d9cdb2'},
 {id:'arc',at:SPOT.etoile,hx:30,hz:30,ang:0,s:1,surface:null},
 {id:'louvre',hx:118,hz:52,ang:tangentAt('rivoli',1095,470),s:1,surface:'#ddd2bc'},
 {id:'events',hx:72,hz:44,ang:riverAng(600),s:1,surface:'#ddd2bc'},
 {id:'club',hx:40,hz:26,ang:tangentAt('rivoli',902,470),s:1,surface:'#d6ccb9'},
 {id:'label',hx:46,hz:34,ang:tangentAt('grands',1060,310),s:1,surface:'#d6ccb9'},
 {id:'opera',hx:34,hz:52,ang:tangentAt('grands',852,334)+Math.PI/2,s:1,surface:'#d9cfbc'},
 {id:'court',hx:46,hz:30,ang:riverAng(1218),s:1,surface:'#d6ccb9'},
 {id:'notredame',hx:56,hz:28,ang:riverAng(1372),s:1,surface:'#ddd3c0'},
 {id:'police',hx:44,hz:34,ang:tangentAt('stgermain',1452,700),s:1,surface:'#d3cbbb'},
 {id:'studio',hx:44,hz:30,ang:tangentAt('rivoli',1540,505),s:1,surface:'#d3cbbb'},
 {id:'backlot',hx:104,hz:80,ang:.35,s:1.15,surface:'#d6ccb6'},
 {id:'arena',hx:84,hz:70,ang:tangentAt('bercy',1822,600),s:1,surface:'#d8d0c2'},
 {id:'jet',hx:100,hz:60,ang:0,s:1.3,surface:'#c8cbbd'},
 {id:'yacht',hx:1,hz:1,ang:riverAng(512)+Math.PI,s:.85,surface:null},
 {id:'home',hx:38,hz:36,ang:tangentAt('stgermain',1082,772),s:1,surface:'#d6ccb6'},
 {id:'hoteldeville',hx:44,hz:26,ang:tangentAt('rivoli',1340,482),s:1,surface:'#ddd2bc'},
 {id:'invalides',hx:66,hz:44,ang:riverAng(650),s:1,surface:'#ddd2bc'},
 {id:'pantheon',hx:34,hz:40,ang:tangentAt('stgermain',1305,740),s:1,surface:'#ddd3c0'},
 {id:'sacrecoeur',hx:40,hz:44,ang:0,s:1,surface:'#e6e0d2'},
 {id:'trocadero',hx:96,hz:40,ang:EANG+Math.PI/2,s:1,surface:'#dcd2bd'},
 {id:'moulin',hx:20,hz:12,ang:tangentAt('clichy',905,192),s:1,surface:null},
 {id:'montaigne',hx:30,hz:18,ang:tangentAt('montaigne',478,578)+Math.PI/2,s:1,surface:null},
 {id:'luxpalace',at:[1142,915],hx:42,hz:16,ang:tangentAt('stgermain',1142,770),s:1,surface:null},
];
// most landmarks turn their fronts toward the camera; the ones with a real orientation keep it
const FIXED=new Set(['eiffel','arc','louvre','court','notredame','jet','yacht','trocadero','backlot']);
for(const L of LM){const m=L.at||SPOT[L.id];L.w=W(m[0],m[1]);if(!FIXED.has(L.id)&&(-Math.sin(L.ang)*Math.sin(YAW)+Math.cos(L.ang)*Math.cos(YAW))<0)L.ang+=Math.PI;L.plot=rectPoly(L.w[0],L.w[1],L.ang,L.hx*L.s+4,L.hz*L.s+4);}
const LMI=id=>LM.find(l=>l.id===id);

// ---------- parks and squares ----------
const dist2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const PARKS=[];
{// Champ de Mars, from the tower to the École Militaire
 const D=dist2(EIF,ECOLE),c=[EIF[0]+EAXIS[0]*(D/2+30),EIF[1]+EAXIS[1]*(D/2+30)];PARKS.push({id:'champ',kind:'champ',poly:rectPoly(c[0],c[1],EANG,D/2-40,52),c,ang:EANG,hw:D/2-40,hd:52});}
{const T=LMI('trocadero').w,c=[T[0]+EAXIS[0]*58,T[1]+EAXIS[1]*58];PARKS.push({id:'troc',kind:'troc',poly:rectPoly(c[0],c[1],EANG,30,62),c,ang:EANG,hw:30,hd:62});}
PARKS.push({id:'tuileries',kind:'tuileries',poly:Wp([[818,526],[998,492],[1002,536],[820,566]])});
{const I=LMI('invalides').w,R=W(632,706),c=[(I[0]+R[0])/2,(I[1]+R[1])/2],a=angOf(I,R);PARKS.push({id:'esplanade',kind:'esplanade',poly:rectPoly(c[0],c[1],a,dist2(I,R)/2-50,34),c,ang:a,hw:dist2(I,R)/2-50,hd:34});}
PARKS.push({id:'lux',kind:'lux',poly:Wp([[1086,934],[1200,926],[1197,1010],[1094,1018]])});
PARKS.push({id:'butte',kind:'butte',poly:Wp([[1092,128],[1170,126],[1186,170],[1078,172]])});
PARKS.push({id:'vosges',kind:'square',poly:rectPoly(...W(1585,476),tangentAt('rivoli',1585,500),22,22)});
PARKS.push({id:'temple',kind:'square',poly:rectPoly(...W(1440,420),tangentAt('grands',1450,360),18,14)});
const PLAZAS=[
 {id:'etoile',poly:circlePoly(...SW,48),kind:'etoile'},
 {id:'concorde',poly:(()=>{const p=circlePoly(...CONC,46,8);return p;})(),kind:'concorde'},
 {id:'vendome',poly:circlePoly(...W(...SPOT.vendome),17,8),kind:'stone'},
 {id:'bastille',poly:circlePoly(...W(...SPOT.bastille),28),kind:'ring'},
 {id:'republique',poly:rectPoly(...W(...SPOT.republique),tangentAt('grands',1630,452),36,18),kind:'stone'},
 {id:'parvis',poly:(()=>{const N=LMI('notredame'),c=[N.w[0]-Math.cos(N.ang)*80,N.w[1]-Math.sin(N.ang)*80];return rectPoly(c[0],c[1],N.ang,24,30);})(),kind:'stone'},
 {id:'operasq',poly:(()=>{const O=LMI('opera');const c=[O.w[0]+Math.cos(O.ang)*70,O.w[1]+Math.sin(O.ang)*70];return circlePoly(c[0],c[1],18,16);})(),kind:'stone'},
 {id:'ecole',poly:circlePoly(...ECOLE,22),kind:'ring'},
 {id:'pantheonsq',poly:(()=>{const P=LMI('pantheon');const c=[P.w[0]-Math.sin(P.ang)*-50,P.w[1]+Math.cos(P.ang)*-50];return circlePoly(c[0],c[1],16,16);})(),kind:'stone'},
];

// ---------- the street network ----------
const streetBlock=makeMask((g,s)=>{drawRiver(g,s,'#fff',12,'#000');for(const L of LM)fillW(g,s,L.plot,'#fff');for(const P of PARKS)fillW(g,s,P.poly,'#fff');});
const waterOnly=makeMask((g,s)=>drawRiver(g,s,'#fff',0,'#000'));
const plotsOnly=makeMask((g,s)=>{for(const L of LM)fillW(g,s,L.plot,'#fff');});
const blocked=(x,z,strict)=>at(waterOnly,x,z)>100||(strict&&at(plotsOnly,x,z)>100);
// split a road wherever it runs into water or a landmark
function clip(pts,test){const runs=[];let cur=[];for(const p of pts){if(test(p[0],p[1])){if(cur.length>2)runs.push(cur);cur=[];}else cur.push(p);}if(cur.length>2)runs.push(cur);return runs.filter(r=>plen(r)>12);}
const ROADS=[];
for(const r of MAJOR)for(const run of clip(r.pts,(x,z)=>blocked(x,z,true)))ROADS.push({...r,pts:run});
// avenues fanning out from the squares
for(const st of STARS){const c=W(...st.at);let a0;
 if(st.at===SPOT.etoile)a0=angOf(SW,roadByName('champs').pts[6]);else if(st.at===SPOT.ecole)a0=Math.atan2(-EAXIS[1],-EAXIS[0]);else a0=(st.a0||0)*Math.PI/180;
 for(let k=0;k<st.n;k++){if((st.at===SPOT.etoile||st.at===SPOT.ecole)&&k===0)continue;const a=a0+k*Math.PI*2/st.n;
  const pts=resample([[c[0]+Math.cos(a)*30,c[1]+Math.sin(a)*30],[c[0]+Math.cos(a)*st.len,c[1]+Math.sin(a)*st.len]],4);
  const runs=clip(pts,(x,z)=>blocked(x,z,true));if(runs[0])ROADS.push({name:'star',pts:runs[0],w:(st.at===SPOT.etoile&&k===6)?34:st.w,trees:st.trees||(st.at===SPOT.etoile&&k===6),major:true,foch:st.at===SPOT.etoile&&k===6});}}
// the roundabouts round the Étoile and through the Concorde
ROADS.push({name:'ring',pts:resample(circlePoly(...SW,38,48).concat([circlePoly(...SW,38,48)[0]]),4),w:14,major:true});
ROADS.push({name:'ring',pts:resample(circlePoly(...CONC,30,8).concat([circlePoly(...CONC,30,8)[0]]),4),w:12,major:true});
// the quays along both banks, with a row of trees on the river side
for(const sg of [1,-1]){const q=offsetLine(SEINE,p=>sg*(riverHalf(p[0],p[1])+14));for(const run of clip(q,(x,z)=>at(plotsOnly,x,z)>100||isWater(x,z,6)))ROADS.push({name:'quai',pts:run,w:14,trees:'river',side:sg,major:true});}
// ring roads round the islands
// the Île Saint-Louis is too narrow for a ring, so it gets one street down its spine instead
{const isl=ISLANDS[1],xs=isl.map(p=>p[0]),zs=isl.map(p=>p[1]),c=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2],n=nearest(SEINE,...c),sp=[];
 for(let t=-120;t<=120;t+=3){const x=c[0]+n.tx*t,z=c[1]+n.tz*t;if(inPoly(x,z,isl)&&polyEdgeDist(x,z,isl)>4)sp.push([x,z]);}if(sp.length>2)ROADS.push({name:'isle',pts:sp,w:6,major:false});}
for(const isl of ISLANDS.slice(0,1)){const cx=isl.reduce((s,p)=>s+p[0],0)/isl.length,cz=isl.reduce((s,p)=>s+p[1],0)/isl.length;let ring=resample(isl,4);const a=offsetLine(ring,7),b=offsetLine(ring,-7);
 const inner=Math.hypot(a[5][0]-cx,a[5][1]-cz)<Math.hypot(b[5][0]-cx,b[5][1]-cz)?a:b;for(const run of clip(inner,(x,z)=>at(plotsOnly,x,z)>100))ROADS.push({name:'isle',pts:run,w:7,major:false});}
// bridges: [map x on the river, width, kind]
const BRIDGES=[];
{const def=[[440,18],[602,20,'alex'],[760,20],[905,16],[1012,8,'arts'],[1172,16],[1262,16],[1312,14],[1532,14],[1640,16],[1760,18],[1925,18,'bercy']];
 const mk=(P,dir,w,kind)=>{let first=null,last=null;for(let t=-160;t<=160;t+=1){const x=P[0]+dir[0]*t,z=P[1]+dir[1]*t;if(isWater(x,z)){if(first===null)first=t;last=t;}}if(first===null)return;
  const A=[P[0]+dir[0]*(first-3),P[1]+dir[1]*(first-3)],B=[P[0]+dir[0]*(last+3),P[1]+dir[1]*(last+3)];BRIDGES.push({A,B,w,kind,dir,len:dist2(A,B)});
  if(kind!=='arts')ROADS.push({name:'bridge',pts:resample([[A[0]-dir[0]*26,A[1]-dir[1]*26],[B[0]+dir[0]*26,B[1]+dir[1]*26]],4),w,major:true,bridge:true});};
 for(const [mx,w,kind] of def){const r=riverAt(mx),n=nearest(SEINE,r.p[0],r.p[1]);mk(r.p,[-n.tz,n.tx],w,kind);}
 // the Pont d'Iéna runs on the tower's axis, from the Trocadéro to the tower
 const Pm=[EIF[0]-EAXIS[0]*95,EIF[1]-EAXIS[1]*95];mk(Pm,EAXIS,22,'iena');}
const majorBuffer=makeMask((g,s)=>{for(const r of ROADS)strokeW(g,s,r.pts,r.w+2*SIDE+10,'#fff');});
// Side streets: each district keeps its own grain (the angle of its nearest big road), so where districts meet the streets
// turn and fork the way old Paris does. The old Marais and Latin Quarter wander.
{const seeds=[];for(let my=-60;my<1320;my+=190)for(let mx=-100;mx<2150;mx+=230){const m=[mx+rr(-70,70),my+rr(-50,50)],w=W(m[0],m[1]);
  let best=null;for(const r of ROADS){if(!r.major||r.bridge)continue;const n=nearest(r.pts,w[0],w[1]);if(!best||n.d<best.d)best=n;}
  const ang=(best&&best.d<260?Math.atan2(best.tz,best.tx):rr(0,Math.PI))+rr(-.08,.08);
  const old=(m[0]>1180&&m[0]<1640&&m[1]>380&&m[1]<900)||(m[0]>1000&&m[0]<1300&&m[1]<200);
  seeds.push({x:w[0],z:w[1],ang,sa:rr(50,62),sb:rr(78,104),old});}
 const owner=(x,z)=>{let bi=0,bd=1e9;const n=22*Math.sin(x/53)*Math.cos(z/47);for(let i=0;i<seeds.length;i++){const d=Math.hypot(x-seeds[i].x,z-seeds[i].z)+n*(i%2?1:-1);if(d<bd){bd=d;bi=i;}}return bi;};
 const R=430;
 seeds.forEach((sd,si)=>{for(const [aa,sp] of [[sd.ang,sd.sa],[sd.ang+Math.PI/2,sd.sb]]){const u=[Math.cos(aa),Math.sin(aa)],n=[-u[1],u[0]];
  for(let k=-Math.ceil(R/sp);k<=Math.ceil(R/sp);k++){const off=k*sp+rr(-5,5),bend=rr(-.04,.04);let run=[];let gapLeft=0,nextGap=rr(90,260);const out=[];let inMajor=[];
   const flush=()=>{if(run.length>4&&plen(run)>22)out.push(run);run=[];};
   for(let t=-R;t<=R;t+=3){const wob=sd.old?5*Math.sin(t/31+k*1.7)+3*Math.sin(t/13+k):0;const x=sd.x+u[0]*t+n[0]*(off+wob+bend*t),z=sd.z+u[1]*t+n[1]*(off+wob+bend*t);
    nextGap-=3;if(nextGap<0){if(rnd()<.22){gapLeft=rr(40,110);}nextGap=rr(90,260);}
    if(gapLeft>0){gapLeft-=3;flush();continue;}
    const m=gm(x,z);if(!inFrame(m,160)||owner(x,z)!==si||at(streetBlock,x,z)>100){flush();continue;}
    if(at(majorBuffer,x,z)>100){inMajor.push([x,z]);continue;}
    if(inMajor.length){if(inMajor.length*3<34)run.push(...inMajor);else flush();inMajor=[];}
    run.push([x,z]);}
   flush();for(const r of out)ROADS.push({name:'street',pts:r,w:sd.old?7.5:9,major:false});}}});}
const SIDEW=r=>r.major?SIDE:3;

// ---------- the ground painting ----------
const CW=8192,cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0);
let groundCanvas,glowCanvas=null;
const C={base:'#cfc5b2',side:'#ddd5c5',asphalt:'#696a70',asphalt2:'#727379',lawn:'#97b46a',lawn2:'#8daa61',gravel:'#e2d4b4',stone:'#dcd1bd',quay:'#bdb196'};
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d'),s=cs;
 g.fillStyle=C.base;g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<70000;i++){g.fillStyle=`rgba(${rnd()<.5?255:110},${rnd()<.5?245:100},${rnd()<.5?230:90},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 // parks and gardens
 for(const P of PARKS)paintPark(g,s,P);
 // squares
 for(const P of PLAZAS){fillW(g,s,P.poly,P.kind==='ring'||P.kind==='etoile'?C.asphalt:C.stone);}
 // roads: sidewalks, then asphalt, then markings
 for(const r of ROADS)if(!r.bridge||true)strokeW(g,s,r.pts,r.w+2*SIDEW(r),C.side);
 for(const r of ROADS)strokeW(g,s,r.pts,r.w,r.major?C.asphalt:C.asphalt2);
 for(const r of ROADS){if(!r.major||r.w<14)continue;
  if(r.foch){strokeW(g,s,r.pts,r.w-12,C.lawn2);continue;}
  if(r.name==='champs'){// the Champs-Élysées: pale granite setts at the edges, two dashed lines
   for(const o of [-r.w/2+2.2,r.w/2-2.2])strokeW(g,s,offsetLine(r.pts,o),2.2,'#8c8a86','butt');}
  g.setLineDash([7*s,9*s]);strokeW(g,s,r.pts,.9,'#f2efe6','butt');
  if(r.w>=20){for(const o of [-r.w/4,r.w/4])strokeW(g,s,offsetLine(r.pts,o),.6,'rgba(242,239,230,.7)','butt');}
  g.setLineDash([]);}
 // zebra crossings where big roads meet
 paintCrossings(g,s);
 // the squares on top of the roads
 for(const P of PLAZAS){if(P.kind==='etoile'){fillW(g,s,P.poly,C.asphalt);g.setLineDash([6*s,8*s]);strokeW(g,s,circlePoly(...SW,30).concat([circlePoly(...SW,30)[0]]),.8,'#f2efe6');g.setLineDash([]);fillW(g,s,circlePoly(...SW,22),C.stone);}
  else if(P.kind==='concorde'){fillW(g,s,P.poly,'#d6cbb6');const pts=circlePoly(...CONC,30,8);strokeW(g,s,pts.concat([pts[0]]),9,C.asphalt);for(let i=0;i<8;i++){const p=pts[i];fillW(g,s,circlePoly(p[0],p[1],3,10),'#bfb39b');}}
  else if(P.kind==='ring'){fillW(g,s,P.poly,C.asphalt);const c=P.poly.reduce((a,p)=>[a[0]+p[0]/P.poly.length,a[1]+p[1]/P.poly.length],[0,0]);fillW(g,s,circlePoly(c[0],c[1],12),C.stone);}
  else fillW(g,s,P.poly,C.stone);}
 // the Seine: stone lower quays, then the water
 drawRiver(g,s,C.quay,0,C.base);
 const L=offsetLine(SEINE,p=>riverHalf(p[0],p[1])-5),R=offsetLine(SEINE,p=>-riverHalf(p[0],p[1])+5);
 const top=W(1000,500),bot=W(1000,900);
 const gr=g.createLinearGradient(0,tz(s,top[1]),0,tz(s,bot[1]));gr.addColorStop(0,NIGHT?'#2b5a6e':'#5b9eae');gr.addColorStop(1,NIGHT?'#1f4a5e':'#468aa0');
 fillW(g,s,L.concat(R.reverse()),gr);
 for(const isl of ISLANDS){fillW(g,s,isl,C.quay);const inner=offsetLine(resample(isl.concat([isl[0]]),3),0);g.save();pathW(g,s,isl);g.clip();strokeW(g,s,isl.concat([isl[0]]),8,C.quay);g.restore();}
 for(const isl of ISLANDS){g.save();pathW(g,s,isl);g.clip();fillW(g,s,isl,C.base);g.restore();strokeW(g,s,isl.concat([isl[0]]),5,C.quay);}
 // glints and the current
 g.save();pathW(g,s,RIVER_POLY);g.clip();
 for(let i=0;i<2200;i++){const p=pick(SEINE),n=nearest(SEINE,p[0],p[1]),o=rr(-1,1)*(riverHalf(p[0],p[1])-8),x=p[0]-n.tz*o+n.tx*rr(-3,3),z=p[1]+n.tx*o+n.tz*rr(-3,3);if(inIsland(x,z))continue;
  g.save();g.translate(tx(s,x),tz(s,z));g.rotate(Math.atan2(n.tz,n.tx));g.fillStyle=`rgba(255,255,255,${rr(.08,.26)})`;g.fillRect(0,0,rr(5,14)*s,.9*s);g.restore();}
 g.restore();
 // landmark grounds
 for(const L of LM)if(L.surface)fillW(g,s,L.plot,L.surface);
 paintLandmarkGrounds(g,s);
}
function paintPark(g,s,P){
 const poly=P.poly;
 if(P.kind==='champ'){// lawns in long panels with gravel walks and a row of trees each side
  fillW(g,s,poly,C.gravel);const {c,ang,hw,hd}=P;
  for(const [o,w] of [[-26,18],[26,18]])fillW(g,s,rectPoly(c[0]-Math.sin(ang)*o,c[1]+Math.cos(ang)*o,ang,hw-16,w/2),C.lawn);
  fillW(g,s,rectPoly(c[0],c[1],ang,hw-16,9),C.lawn2);
  for(let k=-2;k<=2;k++){const cc=[c[0]+Math.cos(ang)*k*hw*.36,c[1]+Math.sin(ang)*k*hw*.36];fillW(g,s,rectPoly(cc[0],cc[1],ang,3,hd),C.gravel);}
 }else if(P.kind==='troc'){fillW(g,s,poly,C.gravel);const {c,ang,hw,hd}=P;
  for(const o of [-36,36])fillW(g,s,rectPoly(c[0]-Math.sin(ang)*o,c[1]+Math.cos(ang)*o,ang,hw-4,18),C.lawn);
  fillW(g,s,rectPoly(c[0],c[1],ang,hw-2,10),NIGHT?'#2e6b80':'#5aa7bb');// the long fountain basin
 }else if(P.kind==='tuileries'){fillW(g,s,poly,C.gravel);
  const cx=poly.reduce((a,p)=>a+p[0],0)/4,cz=poly.reduce((a,p)=>a+p[1],0)/4,ang=angOf(poly[0],poly[1]);
  for(const k of [-.62,.1]){const p=[cx+Math.cos(ang)*k*90,cz+Math.sin(ang)*k*90];fillW(g,s,circlePoly(p[0],p[1],k<0?11:8,28),NIGHT?'#2e6b80':'#5aa7bb');strokeW(g,s,circlePoly(p[0],p[1],k<0?11:8,28).concat([circlePoly(p[0],p[1],k<0?11:8,28)[0]]),1.2,'#e9e0cc');}
  for(const k of [-.25,.4])for(const o of [-14,14])fillW(g,s,rectPoly(cx+Math.cos(ang)*k*90-Math.sin(ang)*o,cz+Math.sin(ang)*k*90+Math.cos(ang)*o,ang,14,7),C.lawn);
 }else if(P.kind==='esplanade'){fillW(g,s,poly,C.gravel);const {c,ang,hw}=P;for(const o of [-18,-6,6,18])fillW(g,s,rectPoly(c[0]-Math.sin(ang)*o,c[1]+Math.cos(ang)*o,ang,hw-6,4.2),C.lawn);
 }else if(P.kind==='lux'){fillW(g,s,poly,C.gravel);const cx=poly.reduce((a,p)=>a+p[0],0)/4,cz=poly.reduce((a,p)=>a+p[1],0)/4;
  fillW(g,s,circlePoly(cx,cz-6,20,8),C.lawn);fillW(g,s,circlePoly(cx,cz-6,10,8),NIGHT?'#2e6b80':'#5aa7bb');
 }else if(P.kind==='butte'){fillW(g,s,poly,C.lawn);for(let i=0;i<5;i++){const a=poly[0],b=poly[3];strokeW(g,s,[[a[0]+(poly[1][0]-a[0])*(.2+i*.15),a[1]+(poly[1][1]-a[1])*(.2+i*.15)],[b[0]+(poly[2][0]-b[0])*(.2+i*.15),b[1]+(poly[2][1]-b[1])*(.2+i*.15)]],2,C.gravel);}
 }else{fillW(g,s,poly,C.gravel);const c=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);fillW(g,s,poly.map(p=>[c[0]+(p[0]-c[0])*.72,c[1]+(p[1]-c[1])*.72]),C.lawn);}
}
// zebra crossings: where two big roads cross, a crossing on each road a little out from the junction
const JUNCTIONS=[];
function findJunctions(){
 const big=ROADS.filter(r=>r.major&&!r.bridge);const cell=40,hash=new Map();
 big.forEach((r,ri)=>{for(let i=0;i<r.pts.length-1;i++){const k=Math.floor(r.pts[i][0]/cell)+','+Math.floor(r.pts[i][1]/cell);if(!hash.has(k))hash.set(k,[]);hash.get(k).push([ri,i]);}});
 big.forEach((r,ri)=>{for(let i=0;i<r.pts.length-1;i+=2){const [x,z]=r.pts[i],ci=Math.floor(x/cell),cj=Math.floor(z/cell);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){for(const [rj,j] of hash.get((ci+a)+','+(cj+b))||[]){if(rj<=ri)continue;const q=big[rj].pts[j];if(Math.hypot(q[0]-x,q[1]-z)<4){if(!JUNCTIONS.some(J=>Math.hypot(J.x-x,J.z-z)<20))JUNCTIONS.push({x,z,roads:[[ri,i],[rj,j]]});}}}}});
 return big;
}
function paintCrossings(g,s){
 const big=findJunctions();
 for(const J of JUNCTIONS)for(const [ri,i] of J.roads){const r=big[ri];for(const dir of [-1,1]){const k=i+dir*Math.round((r.w/2+12)/4);if(k<1||k>=r.pts.length-1)continue;
  const p=r.pts[k],t=tangents(r.pts.slice(k-1,k+2))[1];g.save();g.translate(tx(s,p[0]),tz(s,p[1]));g.rotate(Math.atan2(t[1],t[0]));g.fillStyle='rgba(246,243,236,.92)';
  for(let o=-r.w/2+1;o<r.w/2-1;o+=2.4)g.fillRect(-2*s,o*s,4*s,1.3*s);g.restore();}}
}
function paintLandmarkGrounds(g,s){
 // the airfield's runway and apron
 const J=LMI('jet'),j=J.w;g.fillStyle='#bfc6b2';g.fillRect(tx(s,j[0]-420),tz(s,j[1]+28),540*s,96*s);g.fillStyle='#4f5259';g.fillRect(tx(s,j[0]-410),tz(s,j[1]+54),520*s,34*s);
 g.fillStyle='#f4f1ea';for(let x=j[0]-390;x<j[0]+90;x+=26)g.fillRect(tx(s,x),tz(s,j[1]+70.2),14*s,1.6*s);
 for(let k=0;k<8;k++){g.fillRect(tx(s,j[0]-406),tz(s,j[1]+57+k*3.6),16*s,1.6*s);g.fillRect(tx(s,j[0]+92),tz(s,j[1]+57+k*3.6),16*s,1.6*s);}
 g.fillStyle='#4f5259';g.fillRect(tx(s,j[0]-30),tz(s,j[1]+20),18*s,36*s);
 // the arena's forecourt
 const Ar=LMI('arena');fillW(g,s,rectPoly(Ar.w[0],Ar.w[1],Ar.ang,Ar.hx-4,Ar.hz-4),'#cfc6b6');
 // the backlot's lanes
 const B=LMI('backlot');fillW(g,s,rectPoly(B.w[0],B.w[1],B.ang,B.hx*B.s,B.hz*B.s),'#cdc3ad');
 // the home's gravel court and garden
 const H=LMI('home'),hc=Math.cos(H.ang),hs=Math.sin(H.ang),hp=(lx,lz)=>[H.w[0]+lx*hc-lz*hs,H.w[1]+lx*hs+lz*hc];
 fillW(g,s,rectPoly(...hp(0,16),H.ang,18,14),C.gravel);fillW(g,s,rectPoly(...hp(0,-22),H.ang,32,12),C.lawn);fillW(g,s,rectPoly(...hp(0,-22),H.ang,10,4),NIGHT?'#2e7d96':'#58bcd6');
 // the parvis grid in front of Notre-Dame
}

// ---------- the Haussmann city ----------
// Buildings line every street shoulder to shoulder, following the street's own line, so blocks come out as the wedges and
// odd polygons of real Paris. Ground floors are shops and cafés, five stone floors above with iron balconies on the
// second and fifth, a cornice, then the grey zinc mansard with dormers and rows of chimney pots.
let OCC;
const CREAMS=['#f3ead8','#efe4cf','#f6efe2','#ece0c8','#f1e6d4','#e9dcc3','#f5ecdb'];
const PASTEL=['#f4e3c8','#f0d6c4','#e9e2cf','#f6eccf','#e3d7c4','#f2dccb','#e8e6d8','#f3d9b8'];
const ZINCS=['#a7b3bf','#b0bac4','#9eabb8','#b7bfc7','#a3aebb','#99a6b4'];
const AWN=['#9c2b2b','#2f5b46','#27345a','#7a2433','#a5462e','#3b3b3f'];
const corniceMat=flatMat('#e6dcc6'),zincTop=flatMat('#b9c0c7',{roughness:.7}),chimMat=flatMat('#b9785e'),chimStone=flatMat('#d8cbb2'),potMat=flatMat('#c46a4a'),terra=flatMat('#b9694c'),dormerWin=flatMat('#3a4550');
const dormerLit=NIGHT?lightMat('#ffd690',.2,1.4):dormerWin;
function rectFree(cx,cz,ang,w,d){const c=Math.cos(ang),s=Math.sin(ang);for(let a=-w/2+.6;a<=w/2-.6;a+=1.2)for(let b=-d/2+.6;b<=d/2-.6;b+=1.2){if(at(OCC,cx+a*c-b*s,cz+a*s+b*c)>100)return false;}return true;}
function rectMark(cx,cz,ang,w,d){const c=Math.cos(ang),s=Math.sin(ang),R=Math.hypot(w,d)/2,M=OCC;
 for(let j=Math.floor((cz-R-WB.z0)/M.ms);j<=Math.ceil((cz+R-WB.z0)/M.ms);j++)for(let i=Math.floor((cx-R-WB.x0)/M.ms);i<=Math.ceil((cx+R-WB.x0)/M.ms);i++){if(i<0||j<0||i>=M.w||j>=M.h)continue;
  const x=WB.x0+(i+.5)*M.ms-cx,z=WB.z0+(j+.5)*M.ms-cz,a=x*c+z*s,b=-x*s+z*c;if(Math.abs(a)<=w/2+.3&&Math.abs(b)<=d/2+.3)M.a[j*M.w+i]=255;}}
function districtOf(x,z){const m=gm(x,z);if(hill(x,z)>9)return 'butte';if(m.x>1330&&m.x<1660&&m.y>370&&m.y<560)return 'marais';return 'haus';}
// screen boxes of the landmarks, so the blocks in front of them stay low enough to see them
let LRECTS=[];
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
function maxHeightAt(cx,cz,w,d){const R=Math.hypot(w,d)/2;let cap=99;
 for(const L of LRECTS){for(let h=40;h>=6;h-=4){const r=screenRect({min:{x:cx-R,y:0,z:cz-R},max:{x:cx+R,y:h,z:cz+R}}),foot=gm(cx,cz);
  if(r.x1>L.x0+4&&r.x0<L.x1-4&&r.y0<L.y1-(L.y1-L.y0)*L.show&&foot.y>L.foot.y+8){cap=Math.min(cap,h-4);}else break;}}
 return cap;}
let nBuild=0;
function building(cx,cz,ang,w,d,front,o={}){
 const y0=hill(cx,cz),yb=y0-(y0>1?6:0.2),dist=districtOf(cx,cz),{P}=frame(cx,cz,ang);nBuild++;
 const butte=dist==='butte',old=butte||(dist==='marais'&&rnd()<.5);
 let floors=o.floors||(butte?pick([2,3,3,4]):old?pick([3,4,4,5]):pick([5,5,5,6,4,6]));
 const cap=maxHeightAt(cx,cz,w,d);
 const gh=4.4,fh=3.4;while(floors>1&&gh+floors*fh+6>cap)floors--;
 if(cap<9)return;
 const H=gh+floors*fh,col=old?pick(PASTEL):pick(CREAMS),kind=old?'plaster':'stone';
 if(o.shop!==false&&!butte||rnd()<.5)obox(wallMat('shop',col),null,cx,yb,cz,ang,w,d,y0+gh-yb,4,gh);
 else obox(wallMat(kind,col),null,cx,yb,cz,ang,w,d,y0+gh-yb,4,fh);
 obox(wallMat(kind,col),null,cx,y0+gh,cz,ang,w,d,floors*fh,4,fh);
 const top=y0+H;
 if(old&&rnd()<.55){// a pitched roof of old tiles or slate
  const along=w>=d;gableRoof(rnd()<.3?terra:SLATE,cx,top,cz,along?ang:ang+Math.PI/2,along?w+.8:d+.8,along?d+.8:w+.8,rr(4,6));
  if(rnd()<.6){const p=P(along?w*.3:0,0,along?0:d*.3);obox(chimMat,chimMat,p[0],top+1,p[2],ang,1.4,4.5,1.4);}
  return;}
 obox(corniceMat,corniceMat,cx,top-.3,cz,ang,w+.9,d+.9,.8);
 const mh=rr(5,6.4),ins=2.3;mansard(flatMat(pick(ZINCS),{roughness:.6,metalness:.15}),zincTop,cx,top+.5,cz,ang,w+.3,d+.3,mh,ins);
 // dormers along the street side (and often the back)
 for(const side of o.back===false?[front]:[front,-front]){if(side!==front&&rnd()<.5)continue;const n=Math.max(1,Math.floor(w/4.6));
  for(let i=0;i<n;i++){const lx=-w/2+(i+.5)*w/n,lz=side*(d/2-ins*.55),p=P(lx,0,lz),py=top+.5+mh*.38;
   obox(ZINC,ZINC,p[0],py,p[2],ang,1.7,2.3,1.6);const wp=P(lx,0,lz+side*.82);obox(rnd()<.3?dormerLit:dormerWin,null,wp[0],py+.35,wp[2],ang,1.0,1.3,.05);}}
 // chimney stacks on the party walls, with their pots
 for(const sx of [-1,1]){if(rnd()<.25)continue;const lz=rr(-d*.25,d*.25),p=P(sx*(w/2-.9),0,lz),hh=rr(2.2,3.4),sw=rr(2.2,3.6);
  obox(rnd()<.5?chimMat:chimStone,chimStone,p[0],top+mh-1.2,p[2],ang+Math.PI/2,sw,hh,1.2);
  const np=Math.round(sw/1);for(let k=0;k<np;k++){const q=P(sx*(w/2-.9),0,lz-sw/2+(k+.5)*sw/np);addGeo(potMat,GEO.cyl8,M4(q[0],top+mh-1.2+hh+.45,q[2],0,.28,.9,.28));}}
 // awnings over the cafés and shops on the big streets
 if(o.awning&&rnd()<.42){const p=P(0,0,front*(d/2+1.2));obox(flatMat(pick(AWN)),flatMat(pick(AWN)),p[0],y0+gh-1.1,p[2],ang,w*.82,.35,2.4);}
}
function buildCity(){
 OCC=makeMask((g,s)=>{drawRiver(g,s,'#fff',4,'#000');for(const L of LM)fillW(g,s,L.plot,'#fff');for(const P of PARKS)fillW(g,s,P.poly,'#fff');for(const P of PLAZAS)fillW(g,s,P.poly,'#fff');
  for(const r of ROADS)strokeW(g,s,r.pts,r.w+2*SIDEW(r)+1.2,'#fff');},1);
 const angField=new Map(),AF=26,afk=(x,z)=>Math.floor(x/AF)+','+Math.floor(z/AF);
 // frontage: walk both sides of every street
 const order=ROADS.slice().sort((a,b)=>(b.major-a.major)||(b.w-a.w));
 for(const r of order){if(r.bridge)continue;const T=tangents(r.pts),cum=[0];for(let i=1;i<r.pts.length;i++)cum.push(cum[i-1]+Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));const L=cum.at(-1);
  const pAt=t=>{let i=1;while(i<cum.length-1&&cum[i]<t)i++;const u=(t-cum[i-1])/((cum[i]-cum[i-1])||1);return [r.pts[i-1][0]+(r.pts[i][0]-r.pts[i-1][0])*u,r.pts[i-1][1]+(r.pts[i][1]-r.pts[i-1][1])*u,T[i]];};
  for(const side of [1,-1]){let t=rr(0,3);
   while(t<L){const lw=r.major?rr(11,17):rr(8.5,14);const [px,pz,[tx_,tz_]]=pAt(t+lw/2),m=gm(px,pz);
    if(!inFrame(m,170)){t+=lw;continue;}
    const ang=Math.atan2(tz_,tx_),nx=-tz_,nz=tx_;let placed=false;
    for(const d of [rr(15,21),11,7]){const off=r.w/2+SIDEW(r)+.7+d/2,cx=px+nx*side*off,cz=pz+nz*side*off;
     if(rectFree(cx,cz,ang,lw,d)){rectMark(cx,cz,ang,lw,d);building(cx,cz,ang,lw,d,-side,{awning:r.major&&r.w>=14});angField.set(afk(cx,cz),ang);placed=true;break;}}
    t+=placed?lw:3;}}}
 // courtyard blocks behind the street fronts, with gaps left for the courtyards
 const fr=corners.map(c=>[c.x,c.z]);
 for(let z=WB.z0;z<WB.z1;z+=6)for(let x=WB.x0;x<WB.x1;x+=6){const jx=x+rr(-2,2),jz=z+rr(-2,2),m=gm(jx,jz);if(!inFrame(m,120))continue;
  let ang=null;for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const v=angField.get((Math.floor(jx/AF)+a)+','+(Math.floor(jz/AF)+b));if(v!==undefined){ang=v;break;}}if(ang===null)continue;
  const w=rr(9,15),d=rr(9,14);if(rnd()<.4||!rectFree(jx,jz,ang,w,d))continue;rectMark(jx,jz,ang,w+4,d+4);building(jx,jz,ang,w,d,1,{shop:false,floors:pick([4,5,5]),back:false});}
 // the islands are narrow, so pack them with smaller houses lined up with the river
 for(const isl of ISLANDS){const xs=isl.map(p=>p[0]),zs=isl.map(p=>p[1]);for(let k=0;k<3;k++)for(let z=Math.min(...zs);z<Math.max(...zs);z+=3)for(let x=Math.min(...xs);x<Math.max(...xs);x+=3){if(!inPoly(x,z,isl)||polyEdgeDist(x,z,isl)<5)continue;
  const n=nearest(SEINE,x,z),ang=Math.atan2(n.tz,n.tx);const w=rr(7,12)-k,d=rr(6,11)-k*1.5;
  if(rectFree(x,z,ang,w,d)){rectMark(x,z,ang,w+1,d+1);building(x,z,ang,w,d,1,{shop:false,floors:pick([4,5,5,6]),back:false});}}}
}

// ---------- landmark helpers ----------
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{const o=mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d);g.add(o);return o;};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=.8,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.4){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function ringColumns(g,mat,cx,cz,R,y,h,n,r=.9){for(let i=0;i<n;i++){const a=i/n*Math.PI*2;g.add(mesh(GEO.cyl8,mat,cx+Math.cos(a)*R,y+h/2,cz+Math.sin(a)*R,r,h,r));}}
function boxWin(g,kind,color,roofMat,x,y,z,w,h,d,mh=3.6){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/4/TILE,uv.getY(i)*dims[f][1]/mh/TILE);}
 const wm=wallMat(kind,color),rm=roofMat||flatMat('#9aa2aa');const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
function mansardGeo(w,d,h,inset){const a=w/2,b=d/2,a2=Math.max(.5,a-inset),b2=Math.max(.5,b-inset);const P=[];const q=(p0,p1,p2,p3)=>P.push(...p0,...p1,...p2,...p0,...p2,...p3);
 q([-a,0,b],[a,0,b],[a2,h,b2],[-a2,h,b2]);q([a,0,b],[a,0,-b],[a2,h,-b2],[a2,h,b2]);q([a,0,-b],[-a,0,-b],[-a2,h,-b2],[a2,h,-b2]);q([-a,0,-b],[-a,0,b],[-a2,h,b2],[-a2,h,-b2]);q([-a2,h,b2],[a2,h,b2],[a2,h,-b2],[-a2,h,-b2]);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(P.length/3*2).fill(0),2));return g;}
const mansardM=(g,mat,x,y,z,w,d,h,inset=2.6)=>{const o=mesh(mansardGeo(w,d,h,inset),mat,x,y,z);g.add(o);return o;};
// a pitched roof with its ridge along local x
const gableX=(g,mat,x,y,z,len,width,h)=>{const o=mesh(GEO.gable,mat,x,y,z,width,h*2,len,Math.PI/2);g.add(o);return o;};
const gableZ=(g,mat,x,y,z,len,width,h)=>{const o=mesh(GEO.gable,mat,x,y,z,width,h*2,len);g.add(o);return o;};
function flag(g,x,y,z,ry=0,s=1){g.add(mesh(GEO.cyl8,flatMat('#d9d9d9'),x,y+6*s,z,.25*s,12*s,.25*s));const f=new THREE.Group();f.position.set(x,y+10*s,z);f.rotation.y=ry;
 [['#21468b',0],['#f4f4f4',1],['#c8102e',2]].forEach(([c,i])=>f.add(mesh(GEO.boxg,flatMat(c),(1+i*1.6)*s,0,0,1.6*s,2.6*s,.1)));g.add(f);}
function uvScale(geo,u,v){const a=geo.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*u,a.getY(i)*v);return geo;}
const creamWall=c=>wallMat('stone',c||STONE_C);

function buildEiffel(g){
 const lat=new THREE.MeshStandardMaterial({map:TEX.lattice,color:'#e6d6c4',roughness:.7,metalness:.15,emissive:new THREE.Color(NIGHT?'#ffae42':'#000000'),emissiveIntensity:NIGHT?1.15:0,emissiveMap:NIGHT?TEX.lattice:null});
 const dark=new THREE.MeshStandardMaterial({color:'#7a6450',roughness:.6,emissive:new THREE.Color(NIGHT?'#ff9f38':'#000'),emissiveIntensity:NIGHT?.7:0});
 const prof=y=>y<=57?25+20*Math.pow(1-y/57,1.6):y<=116?25-13*(y-57)/59:Math.max(1.8,12-10*Math.pow((y-116)/108,.75));
 const thick=y=>y<=57?9.5-3.5*y/57:y<=116?6-2*(y-57)/59:Math.max(1.2,4-2.8*(y-116)/108);
 const seg=(a,b,t)=>{const dir=new THREE.Vector3().subVectors(b,a),L=dir.length();const m=new THREE.Mesh(GEO.boxg,lat);m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(t,L+.8,t);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());m.rotateY(Math.PI/4);g.add(m);};
 const ys=[0,7,14,21,28,35,42,49,57,68,80,92,104,116,132,148,164,180,196,210,224];
 for(const sx of [-1,1])for(const sz of [-1,1])for(let i=0;i<ys.length-1;i++){const y0=ys[i],y1=ys[i+1];seg(new THREE.Vector3(sx*prof(y0),y0,sz*prof(y0)),new THREE.Vector3(sx*prof(y1),y1,sz*prof(y1)),thick((y0+y1)/2));}
 // cross-bracing between the legs up the middle section
 for(const y of [80,104,148,180]){const r=prof(y);for(const [ax,az,bx_,bz] of [[-r,-r,r,-r],[r,-r,r,r],[r,r,-r,r],[-r,r,-r,-r]])seg(new THREE.Vector3(ax,y,az),new THREE.Vector3(bx_,y,bz),y<120?1.6:1.1);}
 // the great arches between the legs
 for(let k=0;k<4;k++){const a=new THREE.Mesh(new THREE.TorusGeometry(33,1.6,6,40,Math.PI),dark);a.scale.set(1,.92,1);const ry=k*Math.PI/2;const r=prof(28)-3;a.position.set(Math.sin(ry)*r,17,Math.cos(ry)*r);a.rotation.y=ry;g.add(a);}
 // first and second floors with their galleries, the top with the beacon
 bx(g,dark,0,52,0,66,5,66);bx(g,lat,0,57,0,64,4.5,64);
 bx(g,dark,0,112,0,32,3.5,32);bx(g,lat,0,115.5,0,30,3.5,30);
 bx(g,dark,0,218,0,8,6,8);bx(g,lat,0,224,0,6,5,6);g.add(mesh(GEO.cyl8,dark,0,238,0,.8,18,.8));
 g.add(mesh(GEO.sphere,lightMat('#fff2c0',.2,3),0,229,0,2.4,2.4,2.4));
}
function buildArc(g){
 const s=new THREE.Shape();s.moveTo(-22,0);s.lineTo(22,0);s.lineTo(22,42);s.lineTo(-22,42);s.lineTo(-22,0);
 const h=new THREE.Path();h.moveTo(-7.5,0);h.lineTo(-7.5,20);h.absarc(0,20,7.5,Math.PI,0,true);h.lineTo(7.5,0);h.lineTo(-7.5,0);s.holes.push(h);
 const geo=new THREE.ExtrudeGeometry(s,{depth:22,bevelEnabled:false});geo.translate(0,0,-11);g.add(mesh(geo,STONE));
 const s2=new THREE.Shape();s2.moveTo(-11,0);s2.lineTo(11,0);s2.lineTo(11,42);s2.lineTo(-11,42);s2.lineTo(-11,0);const h2=new THREE.Path();h2.moveTo(-3.6,0);h2.lineTo(-3.6,12);h2.absarc(0,12,3.6,Math.PI,0,true);h2.lineTo(3.6,0);h2.lineTo(-3.6,0);s2.holes.push(h2);
 for(const sx of [-1,1]){const g2=new THREE.ExtrudeGeometry(s2,{depth:.6,bevelEnabled:false});const o=mesh(g2,STONE,sx*22.3,0,0,1,1,1,Math.PI/2);o.position.z=0;g.add(o);}
 bx(g,LIME,0,33,0,45,2,23);bx(g,STONE,0,35,0,44,6,22);bx(g,LIME,0,41,0,45.4,1.2,23.4);bx(g,STONE,0,42.2,0,43,2.6,21);
 for(const x of [-15,15])for(const z of [11.25,-11.25]){bx(g,LIME,x,4,z,10,13,.5);bx(g,LIME,x,24,z,10,7,.5);}
}
function buildLouvre(g){
 const wall=creamWall('#efe3cb'),roofM=SLATE;
 // the long wings along the river and along the rue de Rivoli, and the Cour Carrée at the east end
 for(const z of [-40,40]){boxWin(g,'stone','#efe3cb',null,-30,0,z,170,22,16);mansardM(g,roofM,-30,22,z,170,16,8,3);
  for(const x of [-112,-60,0,48]){boxWin(g,'stone','#efe3cb',null,x,0,z,16,26,20);g.add(mesh(GEO.pyr,roofM,x,26,z,22,12,26));}}
 for(const x of [62,116])boxWin(g,'stone','#efe3cb',null,x,0,0,16,22,96);
 for(const x of [62,116])mansardM(g,roofM,x,22,0,16,96,8,3);
 for(const z of [-40,40]){boxWin(g,'stone','#efe3cb',null,89,0,z,58,22,16);mansardM(g,roofM,89,22,z,58,16,8,3);}
 boxWin(g,'stone','#efe3cb',null,62,0,0,22,30,22);g.add(mesh(GEO.pyr,roofM,62,30,0,28,14,28));// the Pavillon de l'Horloge
 // the glass pyramid in the Cour Napoléon, with its fountains
 const glass=new THREE.MeshStandardMaterial({map:TEX.ironGlass,color:'#d8ecf2',roughness:.15,metalness:.35,envMap:ENV,envMapIntensity:.6,emissive:new THREE.Color(NIGHT?'#ffd38a':'#000'),emissiveIntensity:NIGHT?1.3:0});
 g.add(mesh(GEO.pyr,glass,10,0+9,0,26,18,26));
 for(const [x,z] of [[10,-18],[-10,0],[30,0],[10,18]])g.add(mesh(GEO.pyr,glass,x,2,z,6,4,6));
 for(const [x,z] of [[-12,-14],[-12,14],[32,-14],[32,14]])g.add(mesh(GEO.cyl,flatMat('#5aa7bb',{roughness:.2}),x,.3,z,7,.6,5));
}
function buildGrandPalais(g){
 boxWin(g,'stone','#efe5d0',STONE,0,0,0,124,15,62);
 columns(g,flatMat('#f1e9d8'),-54,54,32.5,1.5,12,20,1.1);bx(g,STONE,0,13.5,32.5,112,2,3.2);
 const tex=TEX.ironGlass.clone();tex.repeat.set(8,3);tex.needsUpdate=true;
 const iron=new THREE.MeshStandardMaterial({map:tex,color:'#ffffff',roughness:.25,metalness:.3,envMap:ENV,envMapIntensity:.45,side:THREE.DoubleSide,emissive:new THREE.Color(NIGHT?'#ffdca8':'#000'),emissiveIntensity:NIGHT?1:0,emissiveMap:NIGHT?tex:null});
 const vault=new THREE.Mesh(new THREE.CylinderGeometry(22,22,110,32,1,true,0,Math.PI),iron);vault.rotation.z=Math.PI/2;vault.position.y=15;g.add(vault);
 for(const sx of [-1,1]){const c=new THREE.Mesh(new THREE.CircleGeometry(22,32,0,Math.PI),iron);c.rotation.y=sx*Math.PI/2;c.position.set(sx*55,15,0);g.add(c);}
 const tr=new THREE.Mesh(new THREE.CylinderGeometry(18,18,60,28,1,true,0,Math.PI),iron);tr.rotation.set(0,Math.PI/2,Math.PI/2);tr.position.set(0,15,0);g.add(tr);
 g.add(mesh(GEO.cyl,flatMat('#7f9a8f'),0,40,0,13,6,13));g.add(mesh(GEO.dome,iron,0,43,0,13,14,13));g.add(mesh(GEO.cyl8,GOLD,0,58,0,.5,6,.5));flag(g,0,58,0,0,.9);
 for(const sx of [-1,1]){bx(g,BRONZE,sx*56,15,26,6,4,9);bx(g,GOLD,sx*56,19,26,3,5,6);}
 // the show's name over the colonnade, and the red carpet up the steps
 bx(g,flatMat('#17161b'),0,16,34.4,76,6,.5);text(g,'GRAND PALAIS',4,lightMat('#f3d28a',.35,2.2),0,17.2,34.7,0,.4);
 for(let i=0;i<3;i++)bx(g,STONE,0,0,34+i*2.4,40-i*4,1.6-i*.5,2.4);bx(g,flatMat('#b3203a'),0,0,44,9,.35,22);
 for(const x of [-12,12])for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,GOLD,x,1.6,36+i*5,.35,3.2,.35));
}
function buildVelour(g){
 boxWin(g,'stone','#f1e7d3',null,0,8,-4,76,17,38,3.4);
 mansardM(g,ZINC,0,25,-4,76,38,6,2.4);
 const s=new THREE.Shape();s.moveTo(-38,0);s.lineTo(38,0);s.lineTo(38,8);s.lineTo(-38,8);s.lineTo(-38,0);
 for(let i=0;i<9;i++){const cx=-32+i*8,h=new THREE.Path();h.moveTo(cx-3,0);h.lineTo(cx-3,4.4);h.absarc(cx,4.4,3,Math.PI,0,true);h.lineTo(cx+3,0);h.lineTo(cx-3,0);s.holes.push(h);}
 g.add(mesh(new THREE.ExtrudeGeometry(s,{depth:4,bevelEnabled:false}),flatMat('#ece1cb'),0,0,11));
 bx(g,lightMat('#5b2a6e',.2,1.4),0,0,-4,74,8,30);
 const neon=glow('#ff4fc8',2.6),neon2=glow('#9b6bff',2.4);
 text(g,'LE FAUBOURG',5,neon,0,9.4,15.4,0,.8,36.1);bx(g,neon2,0,7.8,15.2,76,.5,.4);bx(g,neon2,0,25.2,15.2,76,.4,.4);
 bx(g,flatMat('#b3123f'),0,0,24,9,.3,16);for(let i=0;i<5;i++){g.add(mesh(GEO.cyl8,GOLD,-6,1.4,18+i*3.6,.3,2.8,.3));g.add(mesh(GEO.cyl8,GOLD,6,1.4,18+i*3.6,.3,2.8,.3));}
 const beamMat=new THREE.MeshBasicMaterial({color:'#efd8ff',transparent:true,opacity:.2,depthWrite:false,blending:THREE.AdditiveBlending});
 if(NIGHT)for(const [x,a] of [[-26,.34],[26,-.34]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(8,1,150,16,1,true),beamMat);b.position.set(x,26+66,8);b.rotation.z=a;b.rotation.x=-.18;g.add(b);}
}
function buildPeach(g){
 boxWin(g,'stone','#f4e6d6',null,0,0,0,84,26,56);mansardM(g,ZINC,0,26,0,84,56,8,3);
 bx(g,wallMat('shop','#ffffff'),0,0,28.15,82,5.6,.3);
 const rot=uvScale(new THREE.CylinderGeometry(14,14,34,32),6,34/3.6/TILE);g.add(mesh(rot,wallMat('stone','#f4e6d6'),-36,17,22));
 g.add(mesh(GEO.cyl,corniceMat,-36,34.4,22,15,1,15));g.add(mesh(GEO.dome,GOLD,-36,34.8,22,14,15,14));
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.8:.12}));peach.position.set(-36,57,22);peach.scale.set(9,8.5,9);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(-32,66,22);leaf.scale.set(5,1.3,2.5);leaf.rotation.z=.5;g.add(leaf);
 text(g,'UNIVERSAL RECORDS',4.6,glow('#ff5f9e',2.2),10,34.6,26,0,.7,54.5);bx(g,DARK,10,34,25.5,52,.6,1);
}
function buildOpera(g){
 boxWin(g,'stone','#eee0c2',null,0,0,30,58,22,22);columns(g,flatMat('#efe3c8'),-22,22,41.6,8,11,12,1.1);bx(g,STONE,0,22,30,60,2.4,24);
 for(const sx of [-1,1]){g.add(mesh(GEO.cyl,STONE,sx*25,26,33,6,4,6));g.add(mesh(GEO.dome,COPPER,sx*25,28,33,6,5,6));bx(g,GOLD,sx*27,24.4,41,3,6,2);}
 g.add(mesh(new THREE.CylinderGeometry(22,24,22,32),creamWall('#eee0c2'),0,11,0));g.add(mesh(GEO.dome,COPPER,0,22,0,22,9,22));g.add(mesh(GEO.cyl,GOLD,0,32,0,2.6,3,2.6));g.add(mesh(GEO.dome,GOLD,0,33.5,0,2.6,2.4,2.6));
 boxWin(g,'stone','#eee0c2',null,0,0,-26,50,34,26);gableX(g,COPPER,0,34,-26,52,28,10);bx(g,GOLD,0,43,-26,2.4,6,2.4);
 boxWin(g,'stone','#eee0c2',null,0,0,-48,66,20,16);mansardM(g,COPPER,0,20,-48,66,16,5,2.4);
}
function buildCourt(g){
 boxWin(g,'stone','#efe5d1',null,-8,0,2,80,22,40);mansardM(g,SLATE,-8,22,2,80,40,7,2.6);
 for(let i=0;i<24;i++){const x=-44+i*3.4;g.add(mesh(GEO.cyl8,DARK,x,2.2,24,.25,4.4,.25));g.add(mesh(GEO.cone,GOLD,x,4.8,24,.4,.9,.4));}
 bx(g,DARK,-8,4.2,24,82,.3,.3);bx(g,GOLD,-8,3.6,24.1,16,1.5,.25);
 // the Sainte-Chapelle: tall stained glass, a steep roof and its gilded spire
 const lime=flatMat('#dfd3ba');bx(g,lime,34,0,4,30,26,13);gableX(g,flatMat('#4d5a72'),34,26,4,31,14,12);
 for(let i=0;i<5;i++)for(const sz of [-1,1])bx(g,lightMat(i%2?'#3c4f9a':'#7b3b6b',.25,1.4),23+i*5.5,7,4+sz*6.6,2.6,16,.3);
 g.add(mesh(GEO.cone,flatMat('#c9a24a',{metalness:.4,roughness:.4}),36,38+16,4,1.8,32,1.8));
 for(const sx of [-1,1])g.add(mesh(GEO.cone,lime,49,27,4+sx*5,1.4,10,1.4));
 // the Conciergerie's round towers on the river side
 for(const x of [-42,-30,-18]){g.add(mesh(GEO.cyl,creamWall('#e8dcc4'),x,13,-22,5.5,26,5.5));g.add(mesh(GEO.cone,SLATE,x,32,-22,6,12,6));}
 bx(g,STONE,-52,0,-18,9,34,9);g.add(mesh(GEO.pyr,SLATE,-52,34,-18,12,9,12));bx(g,GOLD,-52,24,-13.4,5,5,.4);
}
function buildNotreDame(g){
 const st=flatMat('#ddd0b4'),roof=flatMat('#6c7884',{roughness:.55});
 bx(g,st,4,0,0,82,30,22);gableX(g,roof,4,30,0,84,23,13);
 bx(g,st,10,0,0,16,30,48);gableZ(g,roof,10,30,0,49,17,13);
 g.add(mesh(new THREE.CylinderGeometry(11,11,30,20,1,false,0,Math.PI),st,45,15,0));g.add(mesh(new THREE.ConeGeometry(11.5,13,20,1,false,0,Math.PI),roof,45,36.5,0));
 for(const z of [-11,11])bx(g,st,-44,0,z,14,62,14);bx(g,st,-44,0,0,12,50,10);bx(g,LIME,-44,46,0,14,3,36);
 for(const z of [-11,11])bx(g,LIME,-44,62,z,14.6,1,14.6);
 const rose=new THREE.Mesh(new THREE.CircleGeometry(5,24),lightMat('#384a8c',.25,1.6));rose.rotation.y=-Math.PI/2;rose.position.set(-50.3,34,0);g.add(rose);
 for(const z of [-11,0,11])bx(g,DARK,-51.2,0,z,.4,12,6);bx(g,LIME,-51.3,18,0,.4,4,36);
 g.add(mesh(GEO.cyl8,flatMat('#596370'),10,46,0,2.4,8,2.4));g.add(mesh(GEO.cone,flatMat('#596370'),10,68,0,2.4,36,2.4));
 // flying buttresses down both sides
 const seg=(a,b,t)=>{const dir=new THREE.Vector3().subVectors(b,a),L=dir.length();const m=new THREE.Mesh(GEO.boxg,st);m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(t,L,t);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());g.add(m);};
 for(let x=-30;x<=40;x+=8){if(Math.abs(x-10)<9)continue;for(const sz of [-1,1]){bx(g,st,x,0,sz*20,2.6,20,2.6);seg(new THREE.Vector3(x,19,sz*20),new THREE.Vector3(x,28,sz*11.5),1.4);g.add(mesh(GEO.cone,st,x,22,sz*20,1.4,4,1.4));}}
}
function buildPrefecture(g){
 for(const [x,z,w,d] of [[0,24,84,14],[0,-24,84,14],[-35,0,14,34],[35,0,14,34]]){boxWin(g,'stone','#efe4cf',null,x,0,z,w,22,d);mansardM(g,ZINC,x,22,z,w,d,6,2.4);}
 bx(g,flatMat('#bdb4a3'),0,0,0,56,.3,34);
 bx(g,flatMat('#26355e'),0,9,31.2,30,4,.3);text(g,'POLICE',3,flatMat('#f4f4f4'),0,9.6,31.5,0,.3);
 for(const x of [-26,26])flag(g,x,22,31.4,0,1.1);
 for(let i=0;i<4;i++){const x=-21+i*14,z=42;bx(g,flatMat('#f2f4f8'),x,0,z,6,4.6,12);bx(g,flatMat('#26355e'),x,1.2,z,6.1,1.4,12.1);bx(g,glow(i%2?'#3b7bff':'#3b9bff',3),x,4.6,z+2,4.4,.8,1.2);}
}
function buildStudio(g){
 boxWin(g,'stone','#d29276',null,0,0,0,84,16,52);bx(g,corniceMat,0,15.6,0,85,1,53);
 const tex=TEX.ironGlass.clone();tex.repeat.set(10,1);tex.needsUpdate=true;
 const glass=new THREE.MeshStandardMaterial({map:tex,color:'#ffffff',roughness:.2,metalness:.35,envMap:ENV,envMapIntensity:.4,emissive:new THREE.Color(NIGHT?'#ffe0aa':'#000'),emissiveIntensity:NIGHT?.9:0,emissiveMap:NIGHT?tex:null});
 const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(8.6,0);sh.lineTo(0,6.5);sh.lineTo(0,0);
 for(let i=0;i<6;i++){const geo=new THREE.ExtrudeGeometry(sh,{depth:80,bevelEnabled:false});geo.rotateY(-Math.PI/2);geo.translate(40,0,0);g.add(mesh(geo,glass,0,16.4,-26+i*8.6));}
 bx(g,flatMat('#2c2c33'),30,0,18,18,30,16);
 const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?6:15,a=i*Math.PI/5-Math.PI/2;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:3,bevelEnabled:true,bevelSize:.8,bevelThickness:.8}),new THREE.MeshStandardMaterial({color:'#ffd24a',metalness:.6,roughness:.25,emissive:new THREE.Color('#ffb81a'),emissiveIntensity:NIGHT?1.4:.2}));
 star.position.set(30,48,18);g.add(star);g.add(mesh(GEO.cyl8,DARK,30,33,17,.8,6,.8));
 text(g,'STUDIO PIGALLE',4,flatMat('#f4ece0'),-10,9,26.3,0,.5,36.1);
}
function buildBacklot(g){
 const cream=flatMat('#efe5cf'),roof=flatMat('#c9bfa8');
 [[-50,-30],[0,-30],[50,-30],[-50,30],[0,30]].forEach(([x,z],i)=>{bx(g,cream,x,0,z,40,22,46);const r=new THREE.Mesh(new THREE.CylinderGeometry(20,20,46,24,1,false,0,Math.PI),roof);r.rotation.z=Math.PI/2;r.rotation.y=Math.PI/2;r.position.set(x,22,z);r.scale.set(1,1,.45);g.add(r);
  text(g,String(i+1),11,flatMat('#2f4d7a'),x,4,z+23.2,0,.5);});
 for(const [dx,dz] of [[-6,-6],[6,-6],[-6,6],[6,6]])g.add(mesh(GEO.cyl8,flatMat('#8a8f99'),52+dx,18,30+dz,.8,36,.8));
 g.add(mesh(new THREE.CylinderGeometry(12,12,18,24),flatMat('#e8e2d4'),52,44,30));g.add(mesh(new THREE.ConeGeometry(13,8,24),flatMat('#2f4d7a'),52,57,30));
 text(g,'STUDIOS',4,flatMat('#2f4d7a'),52,42,42.2,0,.5);
 bx(g,cream,-30,0,72,6,18,6);bx(g,cream,30,0,72,6,18,6);bx(g,flatMat('#2f4d7a'),0,18,72,70,6,6);text(g,'LA PLAINE STUDIOS',4.2,WHITE,0,18.8,75.2,0,.4,58);
 for(let i=0;i<4;i++)bx(g,WHITE,96,0,-40+i*16,8,6,22);
}
function buildSacreCoeur(g){
 const W2=new THREE.MeshStandardMaterial({color:'#f6f3ec',roughness:.55,emissive:new THREE.Color('#fff0d4'),emissiveIntensity:NIGHT?.42:0});
 bx(g,W2,0,-6,0,40,28,52);bx(g,W2,0,-6,30,30,20,10);for(const x of [-8,0,8])bx(g,DARK,x,0,35.2,4.6,8,.4);
 g.add(mesh(GEO.cyl,W2,0,29,0,11,14,11));ringColumns(g,W2,0,0,11.6,22,12,14,.7);g.add(mesh(GEO.dome,W2,0,36,0,11,17,11));
 g.add(mesh(GEO.cyl,W2,0,55,0,2.4,6,2.4));g.add(mesh(GEO.dome,W2,0,58,0,2.6,4,2.6));g.add(mesh(GEO.cone,W2,0,63,0,.6,3,.6));
 for(const [x,z] of [[-14,16],[14,16],[-14,-16],[14,-16]]){g.add(mesh(GEO.cyl,W2,x,25,z,4.4,6,4.4));g.add(mesh(GEO.dome,W2,x,28,z,4.4,7,4.4));g.add(mesh(GEO.cone,W2,x,36,z,.4,2,.4));}
 for(const x of [-10,10]){g.add(mesh(GEO.cyl,W2,x,17,30,3,6,3));g.add(mesh(GEO.dome,W2,x,20,30,3,4.5,3));}
 bx(g,W2,0,-6,-32,10,52,10);g.add(mesh(GEO.dome,W2,0,46,-32,5,6,5));
 // the terraces and stairs down the hill
 for(let i=0;i<5;i++)bx(g,flatMat('#e6dfcf'),0,-4-i*3.4,42+i*7,46-i*2,3,8);
}
function buildArena(g){
 const grass=flatMat('#8fa868');
 g.add(mesh(new THREE.CylinderGeometry(46,64,30,4,1),grass,0,15,0,1,1,1,Math.PI/4));
 bx(g,flatMat('#e9edf1'),0,30,0,68,8,68);
 const band=new THREE.MeshStandardMaterial({color:'#5f7c92',roughness:.2,metalness:.4,envMap:ENV,envMapIntensity:.4,emissive:new THREE.Color(NIGHT?'#ffd7a8':'#000'),emissiveIntensity:NIGHT?.7:0});bx(g,band,0,31.5,0,69,4,69);
 bx(g,glow('#ff4fb0',2.4),0,36.4,0,69.4,1.2,69.4);bx(g,flatMat('#cfd5dc'),0,38,0,64,2,64);
 for(const [x,z] of [[-30,-30],[30,-30],[-30,30],[30,30]]){g.add(mesh(GEO.cyl8,WHITE,x,46,z,1.2,16,1.2));bx(g,lightMat('#fdfbe8',.3,3),x,54,z,6,3,3);}
 text(g,'ARENA',6,glow('#ff4fb0',2.4),0,30.4,34.7,0,.6);
 for(const sx of [-1,1])bx(g,band,sx*20,0,47,16,6,6);
}
function buildInvalides(g){
 boxWin(g,'stone','#ede1c8',null,0,0,20,132,18,20);mansardM(g,SLATE,0,18,20,132,20,7,2.6);
 boxWin(g,'stone','#ede1c8',null,0,0,26,20,24,10);gableX(g,STONE,0,24,26,22,10,5);
 for(const x of [-58,58]){boxWin(g,'stone','#ede1c8',null,x,0,-6,16,18,40);mansardM(g,SLATE,x,18,-6,16,40,6,2.4);}
 boxWin(g,'stone','#ede1c8',null,0,0,-22,36,24,34);
 g.add(mesh(GEO.cyl,STONE,0,32,-22,12.5,16,12.5));ringColumns(g,flatMat('#efe6d2'),0,-22,13.2,24,14,18,.8);
 g.add(mesh(GEO.cyl,STONE,0,41,-22,11,3,11));g.add(mesh(GEO.dome,GOLD,0,42,-22,11,14,11));
 g.add(mesh(GEO.cyl,GOLD,0,58,-22,2,6,2));g.add(mesh(GEO.cone,GOLD,0,66,-22,1,10,1));
}
function buildPantheon(g){
 boxWin(g,'stone','#ece2cc',null,0,0,0,50,22,54);columns(g,flatMat('#efe6d2'),-14,14,33,0,18,6,1.4);bx(g,STONE,0,18,31,32,3,8);gableZ(g,STONE,0,21,31,8,34,5);
 bx(g,STONE,0,22,0,30,4,30);g.add(mesh(GEO.cyl,STONE,0,32,0,12,16,12));ringColumns(g,flatMat('#efe6d2'),0,0,13,24,13,16,.8);
 g.add(mesh(GEO.cyl,STONE,0,42,0,10,4,10));g.add(mesh(GEO.dome,flatMat('#c9c3b6'),0,44,0,10,12,10));g.add(mesh(GEO.cyl,STONE,0,58,0,2,5,2));g.add(mesh(GEO.dome,STONE,0,60.5,0,2,2.5,2));
}
function buildMontparnasse(g){boxWin(g,'glass','#56626d',flatMat('#3c434a'),0,0,0,40,104,26,4.2);bx(g,flatMat('#2c3238'),0,104,0,36,3,22);g.add(mesh(GEO.cyl8,WHITE,8,112,4,.4,14,.4));}
function buildTrocadero(g){
 const st=creamWall('#efe6d4');
 for(const sx of [-1,1]){for(let k=0;k<7;k++){const ph=(20+k*8.4)*Math.PI/180,R=92;const x=sx*R*Math.sin(ph),z=-62+R*Math.cos(ph);const o=boxWin(g,'stone','#efe6d4',flatMat('#e7decb'),x,0,z,13,16,14);o.rotation.y=-sx*ph;}
  const ph=82*Math.PI/180,R=92;const ex=sx*R*Math.sin(ph),ez=-62+R*Math.cos(ph);boxWin(g,'stone','#efe6d4',null,ex,0,ez,16,22,18);
  boxWin(g,'stone','#efe6d4',null,sx*26,0,24,16,22,18);bx(g,GOLD,sx*26,22,24,3,4,3);}
 bx(g,flatMat('#e3d9c4'),0,0,22,36,10,16);// the parvis between the wings, with its statues
 for(let i=0;i<8;i++){bx(g,GOLD,-14+i*4,10,16,1.4,3,1.4);}
}
function buildMoulin(g){
 const red=flatMat('#c4232e');boxWin(g,'plaster','#e04050',null,0,0,0,30,10,16);bx(g,flatMat('#d02a3a'),0,10,0,31,1.2,17);
 bx(g,red,-9,10,4,7,10,7);g.add(mesh(GEO.pyr,flatMat('#7a2a2a'),-9,20,4,9,4,9));
 const sails=new THREE.Group();sails.position.set(-9,16,8.2);sails.rotation.z=.3;for(let i=0;i<4;i++){const b=new THREE.Mesh(GEO.boxg,glow('#ff5a5a',1.6));b.scale.set(1.6,13,.3);b.position.set(Math.sin(i*Math.PI/2)*6.6,Math.cos(i*Math.PI/2)*6.6,0);b.rotation.z=-i*Math.PI/2;sails.add(b);}g.add(sails);
 text(g,'MOULIN',2.4,glow('#ffd0d0',1.8),6,6,8.2,0,.3);
}
function buildMontaigneHotel(g){
 boxWin(g,'stone','#f2e9d8',null,0,0,0,56,24,30);mansardM(g,ZINC,0,24,0,56,30,7,2.6);bx(g,corniceMat,0,23.6,0,57,1,31);
 for(let i=0;i<7;i++)bx(g,flatMat('#9c2433'),-21+i*7,3.8,16.3,5,.4,2.6);
 bx(g,GOLD,0,4.6,17,14,.6,4);text(g,'HOTEL MONTAIGNE',1.8,lightMat('#f3d28a',.3,2),0,5.4,15.3,0,.2);
 for(const x of [-20,0,20])flag(g,x,24,15.4,0,.8);
}
function buildHotelDeVille(g){
 boxWin(g,'stone','#efe4cc',null,0,0,0,84,22,46);mansardM(g,SLATE,0,22,0,84,46,11,4);
 for(const [x,z] of [[-38,20],[38,20],[-38,-20],[38,-20]]){boxWin(g,'stone','#efe4cc',null,x,0,z,14,26,14);g.add(mesh(GEO.pyr,SLATE,x,26,z,18,14,18));}
 bx(g,STONE,0,22,20,12,14,10);g.add(mesh(GEO.dome,SLATE,0,36,20,6,8,6));g.add(mesh(GEO.cyl8,GOLD,0,45,20,.4,4,.4));flag(g,0,46,20,0,.9);
}
function buildLuxPalace(g){boxWin(g,'stone','#ede2cb',null,0,0,0,80,18,30);mansardM(g,SLATE,0,18,0,80,30,8,3);boxWin(g,'stone','#ede2cb',null,0,0,4,20,24,24);g.add(mesh(GEO.dome,SLATE,0,24,4,9,9,9));flag(g,0,33,4,0,.8);}
function buildHome(g){
 boxWin(g,'stone','#f5ecdc',null,0,0,-6,52,15,16);mansardM(g,SLATE,0,15,-6,52,16,7,2.6);bx(g,corniceMat,0,14.6,-6,53,1,17);
 for(const sx of [-1,1]){boxWin(g,'stone','#f5ecdc',null,sx*21,0,12,10,11,20);mansardM(g,SLATE,sx*21,11,12,10,20,5,2.2);}
 for(const sx of [-1,1])bx(g,STONE,sx*16,0,29,22,4.5,1.6);
 for(let i=0;i<7;i++)g.add(mesh(GEO.cyl8,DARK,-4.5+i*1.5,2.6,29,.18,5.2,.18));bx(g,GOLD,0,5,29,10,.4,.3);
 bx(g,new THREE.MeshStandardMaterial({color:'#d9eef2',roughness:.1,metalness:.3,envMap:ENV,envMapIntensity:.6,emissive:new THREE.Color(NIGHT?'#ffe0a0':'#000'),emissiveIntensity:NIGHT?.9:0}),0,0,-26,16,6,8);
 for(const x of [-10,10])g.add(mesh(GEO.cyl,flatMat('#e8dcc4'),x,.6,24,1.2,1.2,1.2));
}
function buildJet(g){
 const w=WHITE,trim=flatMat('#2f4d7a');
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(4,44,8,16),w);body.rotation.z=Math.PI/2;body.position.y=7;g.add(body);bx(g,trim,0,5.6,0,46,1,8.2);
 const wing=new THREE.Shape();wing.moveTo(-6,0);wing.lineTo(6,0);wing.lineTo(-4,26);wing.lineTo(-10,26);wing.lineTo(-6,0);
 for(const sgn of [1,-1]){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(wing,{depth:1,bevelEnabled:false}),w);m.rotation.x=sgn*Math.PI/2;m.position.set(0,5.5,0);g.add(m);}
 const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(10,0);fin.lineTo(6,14);fin.lineTo(1,14);const f=new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{depth:1,bevelEnabled:false}),trim);f.position.set(17,9,-.5);g.add(f);
 for(const sgn of [1,-1])g.add(mesh(GEO.cyl,flatMat('#c9ced8'),12,9,sgn*6,2.4,8,2.4).rotateZ(Math.PI/2));
 bx(g,flatMat('#c43252'),-12,0,14,4,.3,16);
}
function buildAirfield(g){
 boxWin(g,'glass','#d2e6f5',flatMat('#d5d9e0'),-30,0,-48,70,14,22);bx(g,WHITE,-30,14,-48,74,2,26);
 const h=new THREE.Mesh(new THREE.CylinderGeometry(22,22,44,24,1,false,0,Math.PI),flatMat('#c9ced8'));h.rotation.z=Math.PI/2;h.rotation.y=Math.PI/2;h.position.set(52,0,-46);g.add(h);
 text(g,'CHARLES DE GAULLE',5,flatMat('#2f4d7a'),-30,6,-36.8,0,.5,64);
 g.add(mesh(GEO.cyl,WHITE,-82,16,-40,4,32,4));g.add(mesh(new THREE.CylinderGeometry(8,6,7,12),flatMat('#4b7396',{roughness:.2,metalness:.4}),-82,35,-40));g.add(mesh(new THREE.CylinderGeometry(9,9,1.5,12),WHITE,-82,39,-40));
}
function buildYacht(g){
 const hull=new THREE.Shape();hull.moveTo(-34,-9);hull.lineTo(22,-9);hull.quadraticCurveTo(40,-6,46,0);hull.quadraticCurveTo(40,6,22,9);hull.lineTo(-34,9);hull.lineTo(-34,-9);
 const h=new THREE.ExtrudeGeometry(hull,{depth:7,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2});h.rotateX(-Math.PI/2);g.add(mesh(h,WHITE,0,-1,0));
 bx(g,flatMat('#1f3550'),5,4,0,74,1.6,18.6);
 const deck=(x,y,w,d,hh)=>{const s=new THREE.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2-6,-d/2);s.quadraticCurveTo(w/2,0,w/2-6,d/2);s.lineTo(-w/2,d/2);const e=new THREE.ExtrudeGeometry(s,{depth:hh,bevelEnabled:false});e.rotateX(-Math.PI/2);g.add(mesh(e,WHITE,x,y,0));bx(g,flatMat('#1f3550'),x+1,y+hh*.35,0,w-8,hh*.45,d+.4);};
 deck(-2,6,52,15,5);deck(-6,11,36,12,4.4);deck(-10,15.4,20,9,3.6);g.add(mesh(GEO.cyl8,WHITE,-8,22,0,.6,6,.6));bx(g,flatMat('#7fd4e8',{roughness:.1}),-24,6.1,0,8,.4,8);
 if(NIGHT)for(let i=0;i<9;i++)g.add(mesh(GEO.sphere,lightMat('#ffe6a8',.2,2.2),-30+i*7,8,9.6,.5,.5,.5));
}
const BUILDERS={eiffel:buildEiffel,arc:buildArc,louvre:buildLouvre,events:buildGrandPalais,club:buildVelour,label:buildPeach,opera:buildOpera,court:buildCourt,notredame:buildNotreDame,police:buildPrefecture,
 studio:buildStudio,backlot:buildBacklot,arena:buildArena,jet:g=>{buildJet(g);buildAirfield(g);},yacht:buildYacht,home:buildHome,hoteldeville:buildHotelDeVille,invalides:buildInvalides,pantheon:buildPantheon,
 montparnasse:buildMontparnasse,sacrecoeur:buildSacreCoeur,trocadero:buildTrocadero,moulin:buildMoulin,montaigne:buildMontaigneHotel,luxpalace:buildLuxPalace};
const FLOOD=new Set(['arc','louvre','notredame','court','opera','invalides','pantheon','hoteldeville','trocadero','luxpalace','sacrecoeur']);
function buildLandmarks(){
 for(const L of LM){const g=new THREE.Group();BUILDERS[L.id](g);g.scale.setScalar(L.s);g.position.set(L.w[0],L.id==='yacht'?-6:hill(L.w[0],L.w[1]),L.w[1]);g.rotation.y=-L.ang;
  g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
  // the monuments are floodlit at night: a warm wash over their stone
  if(NIGHT&&FLOOD.has(L.id))g.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];o.material=ms.map(m=>{if(!m.isMeshStandardMaterial||m.emissiveIntensity>0&&m.emissive.getHex()!==0)return m;const c=m.clone();c.emissive=new THREE.Color('#ffc477');c.emissiveIntensity=m.map?.24:.1;if(m.map&&!m.emissiveMap)c.emissiveMap=m.map;return c;});if(o.material.length===1)o.material=o.material[0];});
  scene.add(g);L.grp=g;}
 const SHOW={home:.6,club:.55,studio:.55,police:.5,label:.45,court:.45,events:.45,yacht:.7,jet:.5,arena:.45,backlot:.45,notredame:.4,louvre:.45,opera:.4,arc:.4,invalides:.4,pantheon:.4,hoteldeville:.4,montaigne:.5,moulin:.6,trocadero:.4,sacrecoeur:.35};
 LRECTS=LM.filter(L=>SHOW[L.id]).map(L=>({...screenRect(new THREE.Box3().setFromObject(L.grp)),show:SHOW[L.id]}));
}

// ---------- the river: bridges, quay walls, boats ----------
const WATER_Y=-7;
function buildBridge(B){
 const {A,dir,w,kind,len}=B,c=[(A[0]+B.B[0])/2,(A[1]+B.B[1])/2],ang=Math.atan2(dir[1],dir[0]),g=new THREE.Group();g.position.set(c[0],0,c[1]);g.rotation.y=-ang;
 const L=len+8,arts=kind==='arts',stoneM=arts?flatMat('#5f6670',{metalness:.4,roughness:.5}):flatMat(kind==='alex'?'#e2d8c2':'#d6cab0');
 // the elevation, with segmental arches cut out of it
 const top=.8,bot=WATER_Y-2,s=new THREE.Shape();s.moveTo(-L/2,bot);s.lineTo(L/2,bot);s.lineTo(L/2,top);s.lineTo(-L/2,top);s.lineTo(-L/2,bot);
 const n=kind==='alex'?1:arts?7:Math.max(2,Math.round(len/24)),pw=arts?1:3.4,span=(len-pw*(n-1))/n;
 for(let i=0;i<n;i++){const x0=-len/2+i*(span+pw),x1=x0+span,xc=(x0+x1)/2,spring=WATER_Y+1.2,peak=arts?-1:-.9-(kind==='alex'?0:0),h=peak-spring,R=(span*span/4+h*h)/(2*h),yc=peak-R;
  const a0=Math.atan2(spring-yc,x0-xc),a1=Math.atan2(spring-yc,x1-xc);const hole=new THREE.Path();hole.moveTo(x0,bot);hole.lineTo(x0,spring);hole.absarc(xc,yc,R,a0,a1,true);hole.lineTo(x1,bot);hole.lineTo(x0,bot);s.holes.push(hole);}
 const geo=new THREE.ExtrudeGeometry(s,{depth:arts?w*.4:w,bevelEnabled:false});geo.translate(0,0,arts?-w*.2:-w/2);g.add(mesh(geo,stoneM));
 if(arts){bx(g,flatMat('#9a7a58'),0,top-.3,0,L,.5,w);}else bx(g,flatMat('#6c6d73'),0,top,0,L,.06,w-4.5);
 for(const sz of [-1,1]){bx(g,arts?flatMat('#4c525b'):flatMat('#cbbfa5'),0,top,sz*(w/2-.4),L,arts?1.2:1.5,.8);
  for(let x=-L/2+6;x<L/2-4;x+=arts?L:12){g.add(mesh(GEO.cyl8,DARK,x,top+3,sz*(w/2-.4),.2,6,.2));g.add(mesh(GEO.sphere,lightMat('#fff0c4',.15,2.6),x,top+6.2,sz*(w/2-.4),.55,.55,.55));}}
 if(!arts)for(let i=1;i<n;i++){const x=-len/2+i*(span+pw)-pw/2;for(const sz of [-1,1])g.add(mesh(GEO.cyl,stoneM,x,WATER_Y+2.5,sz*(w/2+.2),2.2,6,1.6));}
 if(kind==='alex'){// the gilded winged horses on their pillars at each end
  for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*(L/2+1),z=sz*(w/2+2.5);bx(g,flatMat('#e7dcc6'),x,0,z,4.4,17,4.4);bx(g,GOLD,x,17,z,2.4,4,3.4);bx(g,GOLD,x,20,z+sz*.6,1,1.6,5);}
  for(let x=-L/2+8;x<L/2-6;x+=10)for(const sz of [-1,1]){g.add(mesh(GEO.cyl8,BRONZE,x,top+3.5,sz*(w/2-.4),.3,7,.3));g.add(mesh(GEO.sphere,lightMat('#fff0c4',.2,2.6),x,top+7.4,sz*(w/2-.4),.8,.8,.8));}}
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);B.grp=g;
}
function buildRiverside(){
 for(const B of BRIDGES)buildBridge(B);
 const underBridge=(x,z)=>BRIDGES.some(B=>{const c=[(B.A[0]+B.B[0])/2,(B.A[1]+B.B[1])/2],u=B.dir,dx=x-c[0],dz=z-c[1],a=dx*u[0]+dz*u[1],b=-dx*u[1]+dz*u[0];return Math.abs(a)<B.len/2+8&&Math.abs(b)<B.w/2+2;});
 // parapets along the top of the quay walls
 const wall=flatMat('#cbbfa4');
 const parapet=(line)=>{for(let i=0;i<line.length-1;i++){const [ax,az]=line[i],[bx_,bz]=line[i+1],cx=(ax+bx_)/2,cz=(az+bz)/2;if(!inFrame(gm(cx,cz),60)||underBridge(cx,cz))continue;obox(wall,wall,cx,0,cz,Math.atan2(bz-az,bx_-ax),Math.hypot(bx_-ax,bz-az)+.2,1.2,.9);}};
 parapet(offsetLine(SEINE,p=>riverHalf(p[0],p[1])+.6));parapet(offsetLine(SEINE,p=>-riverHalf(p[0],p[1])-.6));
 for(const isl of ISLANDS)parapet(resample(isl.concat([isl[0]]),6));
 // the booksellers' green boxes on the left-bank parapet near the islands
 {const line=offsetLine(SEINE,p=>-riverHalf(p[0],p[1])-2.2);for(let i=0;i<line.length;i+=1){const [x,z]=line[i],m=gm(x,z);if(m.x<1000||m.x>1460||underBridge(x,z)||rnd()<.35)continue;const t=SEINE_T[i];obox(flatMat('#2e5a40'),flatMat('#25503a'),x,1.2,z,Math.atan2(t[1],t[0]),3.6,1.4,1.5);}}
 // barges moored along the lower quays, and a sightseeing boat by the tower
 const boat=(i,side,kind)=>{const p=SEINE[i],t=SEINE_T[i],h=riverHalf(p[0],p[1]),o=side*(h-(kind==='mouche'?10:8)),x=p[0]-t[1]*o,z=p[1]+t[0]*o,a=Math.atan2(t[1],t[0]);if(inIsland(x,z)||underBridge(x,z))return;
  const {P}=frame(x,z,a);
  if(kind==='mouche'){obox(WHITE,WHITE,x,WATER_Y,z,a,46,2.4,8.5);obox(new THREE.MeshStandardMaterial({color:'#bcd9e4',roughness:.1,metalness:.4,envMap:ENV,envMapIntensity:.5,emissive:new THREE.Color(NIGHT?'#ffe2a8':'#000'),emissiveIntensity:NIGHT?1:0}),flatMat('#e8eef2'),x,WATER_Y+2.4,z,a,36,2.6,7);return;}
  const col=pick(['#2d3b33','#3a2f2a','#26313f','#4a2b2b']);obox(flatMat(col),flatMat('#5a4a3a'),x,WATER_Y,z,a,36,2.2,6.4);
  const q=P(-11,0,0);obox(flatMat(pick(['#f2ede2','#d9c9a6','#c9d8d2'])),flatMat('#6d5b48'),q[0],WATER_Y+2.2,q[2],a,10,2.6,5.4);
  if(rnd()<.6){for(let k=0;k<4;k++){const r=P(2+k*3.4,0,rr(-1.5,1.5));tree(r[0],r[2],.32,WATER_Y+2.2);}}};
 for(let i=6;i<SEINE.length-6;i+=rr(5,11)|0){const m=gm(...SEINE[i]);if(!inFrame(m,40))continue;if(rnd()<.55)boat(i,rnd()<.5?1:-1,'barge');}
 {const r=riverAt(330),i=SEINE.indexOf(r.p);boat(i,1,'mouche');boat(Math.min(SEINE.length-1,i+9),1,'mouche');const r2=riverAt(1120),i2=SEINE.indexOf(r2.p);boat(i2,1,'mouche');}
}
// ---------- the squares' monuments and the street furniture ----------
function buildDecor(){
 // the Concorde: the obelisk, two fountains and the lamp columns round the square
 const [cx,cz]=CONC;addGeo(flatMat('#d7a979'),new THREE.CylinderGeometry(1.1,1.9,24,4).rotateY(Math.PI/4),M4(cx,2+12,cz));addGeo(GOLD,GEO.pyr,M4(cx,26,cz,0,2.4,2.6,2.4));addGeo(STONE,GEO.boxg,M4(cx,1,cz,0,5,2,5));
 const ax=roadByName('champs').pts,cv=angOf(ax[ax.length-8],ax[ax.length-1]);
 for(const s of [-1,1]){const fx=cx-Math.sin(cv)*s*16,fz=cz+Math.cos(cv)*s*16;addGeo(STONE,GEO.cyl,M4(fx,.6,fz,0,8,1.2,8));addGeo(flatMat('#5aa7bb',{roughness:.15}),GEO.cyl,M4(fx,1.25,fz,0,7.2,.2,7.2));addGeo(BRONZE,GEO.cyl,M4(fx,3,fz,0,2.4,4,2.4));addGeo(BRONZE,GEO.cyl,M4(fx,5,fz,0,3.6,.4,3.6));addGeo(BRONZE,GEO.cyl,M4(fx,6.6,fz,0,1.4,2.4,1.4));}
 for(const p of circlePoly(cx,cz,30,8)){addGeo(flatMat('#b49a5e',{metalness:.3}),GEO.cyl8,M4(p[0],4.5,p[1],0,.6,9,.6));addGeo(lightMat('#fff0c4',.2,2.4),GEO.sphere,M4(p[0],9.4,p[1],0,.9,.9,.9));}
 // the Vendôme column, the Bastille column and the République statue
 {const [x,z]=W(...SPOT.vendome);addGeo(STONE,GEO.boxg,M4(x,2,z,0,5,4,5));addGeo(BRONZE,GEO.cyl,M4(x,4+15,z,0,1.6,30,1.6));addGeo(BRONZE,GEO.boxg,M4(x,35,z,0,1.6,2,1.6));}
 {const [x,z]=W(...SPOT.bastille);addGeo(STONE,GEO.cyl,M4(x,2,z,0,5,4,5));addGeo(flatMat('#4f7a62',{roughness:.5}),GEO.cyl,M4(x,4+16,z,0,1.8,32,1.8));addGeo(GOLD,GEO.sphere,M4(x,37.5,z,0,1.4,2.2,1.4));}
 {const [x,z]=W(...SPOT.republique);addGeo(STONE,GEO.cyl,M4(x,3,z,0,4,6,4));addGeo(BRONZE,GEO.cyl,M4(x,9,z,0,1.2,6,1.2));}
 // the École Militaire behind the Champ de Mars
 {const a=EANG;const {P}=frame(...ECOLE,a);const c=P(40,0,0);obox(creamWall('#efe5d0'),null,c[0],0,c[2],a+Math.PI/2,110,16,24);mansard(SLATE,zincTop,c[0],16,c[2],a+Math.PI/2,110,24,6,2.4);obox(STONE,null,c[0],0,c[2],a+Math.PI/2,18,24,26);addGeo(SLATE,GEO.dome,M4(c[0],24,c[2],0,8,6,8));}
 // newspaper kiosks and advertising columns along the boulevards
 for(const r of ROADS){if(!r.major||r.bridge||r.w<16)continue;for(let i=8;i<r.pts.length-8;i+=Math.round(rr(30,60))){const [x,z]=r.pts[i],t=tangents(r.pts.slice(i-1,i+2))[1],o=(r.w/2+SIDE-1.4)*(rnd()<.5?1:-1),px=x-t[1]*o,pz=z+t[0]*o;
  if(!inFrame(gm(px,pz),20)||isWater(px,pz,4)||at(plotsOnly,px,pz)>100)continue;
  if(rnd()<.5){addGeo(flatMat('#2f5b46'),GEO.cyl,M4(px,2,pz,0,1,4,1));addGeo(flatMat('#2f5b46'),GEO.dome,M4(px,4,pz,0,1.2,1,1.2));}
  else{obox(flatMat('#2f5b46'),flatMat('#2f5b46'),px,0,pz,Math.atan2(t[1],t[0]),3.4,3,2.2);addGeo(flatMat('#2f5b46'),GEO.dome,M4(px,3,pz,0,2,.8,1.4));}}}
}

// ---------- trees: the plane trees on the boulevards and quays, and the gardens' rows and groves ----------
const trees=[];
function tree(x,z,s=1,y=null){trees.push({x,z,s,y:y===null?hill(x,z):y});}
function plantTrees(){
 const free=(x,z)=>inFrame(gm(x,z),40)&&!isWater(x,z,3)&&at(plotsOnly,x,z)<100;
 for(const r of ROADS){if(!r.trees)continue;const step=r.name==='champs'?11:14;const pts=resample(r.pts,step);const T=tangents(pts);
  pts.forEach(([x,z],i)=>{const t=T[i];const offs=r.trees==='river'?[-r.side*(r.w/2+3.2)]:r.name==='champs'?[r.w/2+2.2,r.w/2+6.2,-r.w/2-2.2,-r.w/2-6.2]:r.foch?[r.w/2-3,-r.w/2+3,r.w/2+3,-r.w/2-3]:[r.w/2+2.4,-r.w/2-2.4];
   for(const o of offs){const px=x-t[1]*o,pz=z+t[0]*o;if(free(px,pz)&&!JUNCTIONS.some(J=>Math.hypot(J.x-px,J.z-pz)<r.w/2+10))tree(px,pz,rr(.78,.95));}});}
 for(const P of PARKS){
  if(P.kind==='champ'||P.kind==='esplanade'){const {c,ang,hw,hd}=P;for(const o of P.kind==='champ'?[hd-4,hd-10,-hd+4,-hd+10]:[hd-3,-hd+3])for(let a=-hw+4;a<=hw-4;a+=10){const x=c[0]+Math.cos(ang)*a-Math.sin(ang)*o,z=c[1]+Math.sin(ang)*a+Math.cos(ang)*o;tree(x,z,rr(.8,.95));}}
  else if(P.kind==='tuileries'){const poly=P.poly,cx=poly.reduce((a,p)=>a+p[0],0)/4,cz=poly.reduce((a,p)=>a+p[1],0)/4,ang=angOf(poly[0],poly[1]);
   for(const [k,o] of [[-.25,-24],[-.25,24],[.42,-24],[.42,24],[.75,-22],[.75,22]])for(let a=-12;a<=12;a+=6)for(let b=-5;b<=5;b+=5){const ax=k*90+a,bz=o+b;tree(cx+Math.cos(ang)*ax-Math.sin(ang)*bz,cz+Math.sin(ang)*ax+Math.cos(ang)*bz,.72);}}
  else if(P.kind==='lux'){const poly=resample(P.poly.concat([P.poly[0]]),11);poly.forEach(([x,z])=>tree(x,z,rr(.8,.95)));}
  else if(P.kind==='troc'){const {c,ang,hw}=P;for(const o of [-55,55])for(let a=-hw+4;a<=hw;a+=9)tree(c[0]+Math.cos(ang)*a-Math.sin(ang)*o,c[1]+Math.sin(ang)*a+Math.cos(ang)*o,.85);}
  else if(P.kind==='butte'){for(let i=0;i<14;i++){const p=P.poly,u=rnd(),v=rnd(),x=p[0][0]+(p[1][0]-p[0][0])*u+(p[3][0]-p[0][0])*v,z=p[0][1]+(p[1][1]-p[0][1])*u+(p[3][1]-p[0][1])*v;tree(x,z,rr(.7,.9));}}
  else{const poly=resample(P.poly.concat([P.poly[0]]),9);poly.forEach(([x,z])=>tree(x,z,.7));}}
 // the home's garden
 {const H=LMI('home'),c=Math.cos(H.ang),s=Math.sin(H.ang);for(const [lx,lz] of [[-26,-26],[26,-26],[-26,-16],[26,-16]])tree(H.w[0]+lx*c-lz*s,H.w[1]+lx*s+lz*c,.85);}
}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const cols=NIGHT?['#4c6a3c','#577443','#46623a']:['#7d9b4f','#88a656','#728f49','#93ad5c','#6f8c4c'];
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),trees.length),trunk=new THREE.InstancedMesh(trunkG,flatMat('#8a7a62'),trees.length);
 const m=new THREE.Matrix4(),c=new THREE.Color();
 trees.forEach((t,i)=>{const s=t.s*rr(4.6,5.6);m.compose(new THREE.Vector3(t.x,t.y+s*1.5+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.85,1.05),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(cols)).offsetHSL(0,0,rr(-.03,.03)));
  m.compose(new THREE.Vector3(t.x,t.y+s*.7,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.5,s*1.6,s*.5));trunk.setMatrixAt(i,m);});
 for(const o of [crown,trunk]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}
// ---------- night: street lamps and their pools of light ----------
function streetLights(){
 if(!NIGHT)return;
 const pts=[];
 for(const r of ROADS){const step=r.major?22:36,P=resample(r.pts,step),T=tangents(P);P.forEach(([x,z],i)=>{for(const sg of r.major?[1,-1]:[(i%2)?1:-1]){const o=sg*(r.w/2+1.2),px=x-T[i][1]*o,pz=z+T[i][0]*o;if(inFrame(gm(px,pz),20)&&!isWater(px,pz,1))pts.push([px,pz]);}});}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:'#ffd99a'}),pts.length);const m=new THREE.Matrix4();
 pts.forEach(([x,z],i)=>{m.makeTranslation(x,hill(x,z)+7,z);im.setMatrixAt(i,m);});scene.add(im);
 // the lamps' pools of light go on a glow map so they shine through the night shading
 glowCanvas=document.createElement('canvas');glowCanvas.width=groundCanvas.width;glowCanvas.height=groundCanvas.height;
 const g=glowCanvas.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,glowCanvas.width,glowCanvas.height);g.globalCompositeOperation='lighter';
 for(const [x,z] of pts){const r=17*cs,gr=g.createRadialGradient(tx(cs,x),tz(cs,z),0,tx(cs,x),tz(cs,z),r);gr.addColorStop(0,'rgba(255,170,85,.34)');gr.addColorStop(1,'rgba(255,170,85,0)');g.fillStyle=gr;g.fillRect(tx(cs,x)-r,tz(cs,z)-r,r*2,r*2);}
 // the bridges' lamps and the tower's gold, shimmering on the water
 g.save();pathW(g,cs,RIVER_POLY);g.clip();
 for(const B of BRIDGES){const c=[(B.A[0]+B.B[0])/2,(B.A[1]+B.B[1])/2];for(let k=0;k<26;k++){const a=rr(-1,1)*B.len/2,o=rr(4,18)*(rnd()<.5?1:-1),x=c[0]+B.dir[0]*a-B.dir[1]*o,z=c[1]+B.dir[1]*a+B.dir[0]*o;g.fillStyle=`rgba(255,200,120,${rr(.15,.35)})`;g.save();g.translate(tx(cs,x),tz(cs,z));g.rotate(Math.atan2(B.dir[1],B.dir[0])+Math.PI/2);g.fillRect(0,0,rr(4,9)*cs,.9*cs);g.restore();}}
 {const [x0,z0]=EIF;for(let k=0;k<120;k++){const x=x0-EAXIS[0]*rr(50,130)+rr(-30,30),z=z0-EAXIS[1]*rr(50,130)+rr(-30,30);g.fillStyle=`rgba(255,180,80,${rr(.12,.3)})`;g.fillRect(tx(cs,x),tz(cs,z),rr(4,10)*cs,.9*cs);}}
 g.restore();g.globalCompositeOperation='source-over';
}

// ---------- traffic: closed loops along the big roads for the app's moving cars ----------
// Heading index h (0..15) faces h/16 of a turn from +x toward +z; it is also the column in the car sprite sheet.
const HEADINGS=16;
const headingOf=(dx,dz)=>((Math.round(Math.atan2(dz,dx)/(Math.PI*2/HEADINGS))%HEADINGS)+HEADINGS)%HEADINGS;
function trafficRoutes(visible){
 const R=ROADS.filter(r=>r.major&&plen(r.pts)>20);
 const cell=30,hash=new Map(),ck=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
 R.forEach((r,ri)=>{for(let i=0;i<r.pts.length-1;i++){const k=ck(r.pts[i][0],r.pts[i][1]);if(!hash.has(k))hash.set(k,[]);hash.get(k).push([ri,i]);}});
 const nodes=[],nodeAt=(x,z)=>{for(const n of nodes)if(Math.hypot(n.x-x,n.z-z)<10)return n;const n={x,z,id:nodes.length};nodes.push(n);return n;};
 const cuts=R.map(()=>[]);
 const inter=(a,b,c,d)=>{const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)return null;const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/den,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/den;return t>=0&&t<=1&&u>=0&&u<=1?{t,u}:null;};
 R.forEach((r,ri)=>{for(let i=0;i<r.pts.length-1;i++){const a=r.pts[i],b=r.pts[i+1],ci=Math.floor(a[0]/cell),cj=Math.floor(a[1]/cell);
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++)for(const [rj,j] of hash.get((ci+di)+','+(cj+dj))||[]){if(rj<=ri)continue;const q=R[rj].pts,res=inter(a,b,q[j],q[j+1]);if(!res)continue;
   const n=nodeAt(a[0]+(b[0]-a[0])*res.t,a[1]+(b[1]-a[1])*res.t);cuts[ri].push({s:i+res.t,n});cuts[rj].push({s:j+res.u,n});}}});
 R.forEach((r,ri)=>{for(const end of [0,r.pts.length-1]){const p=r.pts[end];if(Math.hypot(r.pts[0][0]-r.pts.at(-1)[0],r.pts[0][1]-r.pts.at(-1)[1])<1)continue;let best=null;
  R.forEach((q,qi)=>{if(qi===ri)return;const nn=nearest(q.pts,p[0],p[1]);if(nn.d<q.w/2+14&&(!best||nn.d<best.d))best={...nn,qi};});
  if(best){const n=nodeAt(best.px,best.pz);cuts[best.qi].push({s:best.i+best.t,n});cuts[ri].push({s:end,n});}}});
 const edges=[];
 R.forEach((r,ri)=>{const cs_=cuts[ri].sort((a,b)=>a.s-b.s).filter((c,i,a)=>i===0||c.n!==a[i-1].n);const closed=Math.hypot(r.pts[0][0]-r.pts.at(-1)[0],r.pts[0][1]-r.pts.at(-1)[1])<1;
  const piece=(s0,s1)=>{const out=[];for(let i=Math.ceil(s0);i<=Math.floor(s1);i++)out.push(r.pts[i]);return out;};
  const add=(c0,c1,pts)=>{const all=[[c0.n.x,c0.n.z],...pts,[c1.n.x,c1.n.z]];const L=plen(all);if(L<8||c0.n===c1.n)return;edges.push({a:c0.n.id,b:c1.n.id,pts:all,w:r.w,len:L});};
  for(let i=0;i<cs_.length-1;i++)add(cs_[i],cs_[i+1],piece(cs_[i].s,cs_[i+1].s));
  if(closed&&cs_.length>1)add(cs_.at(-1),cs_[0],piece(cs_.at(-1).s,r.pts.length-1).concat(piece(0,cs_[0].s)));});
 const out=nodes.map(()=>[]);edges.forEach((e,i)=>{out[e.a].push([i,1]);out[e.b].push([i,-1]);});
 const ept=(i,f)=>f>0?edges[i].pts:edges[i].pts.slice().reverse();
 const dirAt=(pts,end)=>{const a=end?pts[pts.length-2]:pts[0],b=end?pts[pts.length-1]:pts[1];const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/L,(b[1]-a[1])/L];};
 const nodeOf=(i,f)=>f>0?edges[i].b:edges[i].a;
 const turnOk=(s1,s2)=>{if(s1[0]===s2[0])return false;const d1=dirAt(ept(...s1),true),d2=dirAt(ept(...s2),false);return d1[0]*d2[0]+d1[1]*d2[1]>-.55;};
 const nexts=s=>out[nodeOf(...s)].filter(t=>turnOk(s,t));
 function loop(){
  const all=[];edges.forEach((e,i)=>{all.push([i,1],[i,-1]);});let s=pick(all);const path=[s];const len=5+Math.floor(rnd()*9);
  for(let n=0;n<len;n++){const o=nexts(s);if(!o.length)return null;const d1=dirAt(ept(...s),true);o.sort((a,b)=>{const da=dirAt(ept(...a),false),db=dirAt(ept(...b),false);return (db[0]*d1[0]+db[1]*d1[1])-(da[0]*d1[0]+da[1]*d1[1]);});s=rnd()<.5?o[0]:pick(o);path.push(s);}
  const first=path[0],kk=x=>x[0]+':'+x[1],prev=new Map([[kk(s),null]]),q=[s];let goal=null;
  while(q.length){const c=q.shift();if(nodeOf(...c)===edges[first[0]][first[1]>0?'a':'b']&&turnOk(c,first)){goal=c;break;}for(const t of nexts(c)){if(prev.has(kk(t)))continue;prev.set(kk(t),c);q.push(t);}}
  if(!goal)return null;const back=[];for(let c=goal;c&&kk(c)!==kk(s);c=prev.get(kk(c)))back.unshift(c);
  const loopEdges=path.concat(back);if(loopEdges.length>30)return null;const seen=new Set();for(const e of loopEdges){if(seen.has(e[0]))return null;seen.add(e[0]);}
  return loopEdges;
 }
 const routes=[];
 for(let tries=0;routes.length<40&&tries<6000;tries++){
  const r=loop();if(!r)continue;
  // each edge in its right-hand lane, trimmed a little at the junctions so the corners are cut
  let pts=[];for(const [i,f] of r){const e=edges[i],lane=Math.max(3,e.w/4),p=offsetLine(resample(ept(i,f),3),lane);const trim=Math.min(4,Math.floor(p.length/4));pts.push(...p.slice(trim,p.length-trim));}
  if(pts.length<8)continue;pts.push(pts[0].slice());pts=resample(pts,3);
  const cum=[0];for(let n=1;n<pts.length;n++)cum.push(cum[n-1]+Math.hypot(pts[n][0]-pts[n-1][0],pts[n][1]-pts[n-1][1]));const L=cum.at(-1);if(L<300||L>6000)continue;const T=c=>+(c/L).toFixed(5);
  const heads=pts.map((p,n)=>{const a=pts[Math.max(0,n-2)],b=pts[Math.min(pts.length-1,n+2)];return headingOf(b[0]-a[0],b[1]-a[1]);});
  const keep=[],dir=[[0,heads[0]]];let last=-99;for(let n=0;n<pts.length;n++){if(n===0||n===pts.length-1||n-last>=4||heads[n]!==heads[n-1]){keep.push(n);last=n;}if(n>0&&heads[n]!==dir.at(-1)[1])dir.push([T(cum[n]),heads[n]]);}
  const hide=[];let from=null;for(let n=0;n<pts.length;n++){const [x,z]=pts[n],v=visible(x,z),c=cum[n];if(!v&&from===null)from=c;if(v&&from!==null){if(c-from>3)hide.push([T(Math.max(0,from-4)),T(Math.min(L,c+4))]);from=null;}}
  if(from!==null)hide.push([T(Math.max(0,from-4)),1]);
  for(let n=hide.length-1;n>0;n--)if(hide[n][0]<=hide[n-1][1]){hide[n-1][1]=Math.max(hide[n-1][1],hide[n][1]);hide.splice(n,1);}
  const hidden=hide.reduce((a,[x,y])=>a+(y-x),0);if(hidden>.45)continue;
  const onScreen=keep.filter(n=>inFrame(gm(...pts[n]),-40)).length;if(onScreen<keep.length*.5)continue;
  routes.push({len:Math.round(L),pts:keep.map(n=>{const m=gm(...pts[n]);return [T(cum[n]),+m.x.toFixed(1),+m.y.toFixed(1)];}),dir,hide});
 }
 return routes;
}
function groundMask(ground){
 const W_=MW,H_=MH,rt=new THREE.WebGLRenderTarget(W_,H_),black=new THREE.MeshBasicMaterial({color:'#000'}),white=new THREE.MeshBasicMaterial({color:'#fff'});
 const saved=[];scene.traverse(o=>{if(o.isMesh||o.isInstancedMesh){saved.push([o,o.material]);o.material=o===ground?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#000');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(W_*H_*4);renderer.readRenderTargetPixels(rt,0,0,W_,H_,px);renderer.setRenderTarget(null);
 for(const [o,m] of saved)o.material=m;scene.background=bg;
 return (x,z)=>{const m=w2m(x,hill(x,z),z),u=Math.round(m.x),v=Math.round(H_-1-m.y);if(u<0||v<0||u>=W_||v>=H_)return true;return px[(v*W_+u)*4]<40;};
}
// The car sprite sheet: one row per paint colour, 16 headings, drawn from the map's own camera.
const CAR_COLORS=['#f4f4f4','#222831','#c43252','#3b6fd1','#f2c14e','#9aa3ad','#e2558f','#2f9e8f'];
const carGeo=()=>{const body=new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0),cab=new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6);return mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()]);};
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||128);
 renderer.setSize(CELL*HEADINGS,CELL*CAR_COLORS.length);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1250,1900,900).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.28}));floor.receiveShadow=true;scene.add(floor);
 const car=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3});
 const body=new THREE.Mesh(carGeo(),bodyMat);body.castShadow=true;car.add(body);
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.7,1.2,5.1).translate(0,3.3,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5})));
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.6,.3,4.4).translate(0,4.35,-.8),bodyMat));
 if(NIGHT){
  const lamp=new THREE.MeshBasicMaterial({color:'#fff7d6'}),tail=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  for(const sx of [-1.7,1.7]){car.add(mesh(GEO.boxg,lamp,sx,1.9,5.05,1.4,.8,.3));car.add(mesh(GEO.boxg,tail,sx,1.9,-5.05,1.2,.7,.3));}
  const tex=canvasTex(128,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,0,4,w/2,0,h);gr.addColorStop(0,'rgba(255,238,180,.75)');gr.addColorStop(.5,'rgba(255,228,160,.3)');gr.addColorStop(1,'rgba(255,220,140,0)');
   g.fillStyle=gr;g.beginPath();g.moveTo(w*.3,0);g.lineTo(0,h);g.lineTo(w,h);g.lineTo(w*.7,0);g.closePath();g.fill();},false);
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,13).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));beam.position.set(0,.05,11.5);car.add(beam);
  const halo=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,90,80,.7)');gr.addColorStop(1,'rgba(255,90,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);
  const gt=new THREE.Mesh(new THREE.PlaneGeometry(7,3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}));gt.position.set(0,.05,-6);car.add(gt);
  hemi.intensity=1.1;
 }
 scene.add(car);
 CAR_COLORS.forEach((col,row)=>{bodyMat.color.set(col);for(let d=0;d<HEADINGS;d++){const a=d*Math.PI*2/HEADINGS;car.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
  const y=(CAR_COLORS.length-1-row)*CELL;renderer.setViewport(d*CELL,y,CELL,CELL);renderer.setScissor(d*CELL,y,CELL,CELL);renderer.render(scene,c);}});
 renderer.setScissorTest(false);
 return {cell:CELL,span:F,colors:CAR_COLORS.length,headings:HEADINGS};
}

// ---------- the ground itself: the Seine sunk between its quay walls, Montmartre rising at the top ----------
function buildGround(){
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs,geo=new THREE.PlaneGeometry(gw,gd,Math.round(gw/2.5),Math.round(gd/2.5));geo.rotateX(-Math.PI/2);geo.translate(WB.x0+gw/2,0,WB.z0+gd/2);
 const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,hill(x,z)+WATER_Y*Math.min(1,atSmooth(waterOnly,x,z)*1.4));}geo.computeVertexNormals();
 const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
 if(glowCanvas){const gt=new THREE.CanvasTexture(glowCanvas);gt.colorSpace=THREE.SRGBColorSpace;ground.material.emissive=new THREE.Color('#ffffff');ground.material.emissiveMap=gt;ground.material.emissiveIntensity=.9;}
 ground.receiveShadow=true;scene.add(ground);return ground;
}

// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){window.META=carSheet();window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 buildLandmarks();
 paintGround();
 buildCity();buildRiverside();buildDecor();plantTrees();streetLights();
 addTrees();flush();
 const ground=buildGround();
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,cam));
 if(AO){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.8;ao.updateGtaoMaterial({radius:5,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT)composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.6,.45,.84));
 composer.addPass(new OutputPass());
 composer.render();
 const meta={pins:{},traffic:[],runway:null};
 for(const id of ['label','arena','studio','club','events','backlot','yacht','jet','police','court','home']){const r=screenRect(new THREE.Box3().setFromObject(LMI(id).grp));meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 if(Q.get('traffic')!=='0')meta.traffic=trafficRoutes(groundMask(ground));
 const j=LMI('jet').w;meta.runway=[gm(j[0]-380,j[1]+71),gm(j[0]+90,j[1]+71)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 // for the app's own animation: the Seine's two boat lanes, the tower's top, the club and the arena
 const lane=sg=>offsetLine(SEINE,p=>sg*riverHalf(p[0],p[1])*.42).filter((_,i)=>i%5===0).map(([x,z])=>gm(x,z)).filter(m=>inFrame(m,30)).map(m=>[Math.round(m.x),Math.round(m.y)]);
 meta.river=[lane(1),lane(-1)];
 const top=w2m(EIF[0],229,EIF[1]);meta.eiffel=[Math.round(top.x),Math.round(top.y)];
 for(const id of ['club','arena','events']){const r=meta.pins[id];meta[id+'Top']=[Math.round((r.x0+r.x1)/2),r.top];}
 meta.stats={buildings:nBuild,trees:trees.length,roads:ROADS.length};
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
