// Sydney map renderer (Going Live / Streamer Life): Sydney Harbour on a bright spring morning. Builds the city in
// three.js, renders it from the same fixed 3/4 camera as every other city map and writes the image plus metadata (pin
// boxes, road paths) the app overlays animations on.
// The layout follows Sydney: the harbour runs across the map from the Parramatta River in the west to the Heads in
// the east. On its south shore the CBD's towers rise behind Circular Quay, with the Opera House out on Bennelong Point,
// The Rocks and the Harbour Bridge to the west and the Royal Botanic Garden round Farm Cove to the east; Darling
// Harbour and the fish market sit in their coves further west. The north shore has Luna Park under the bridge, North
// Sydney's towers and Taronga Zoo on its hill, and Manly on its isthmus out by the Heads. Below the CBD come the terrace
// streets of Surry Hills and Newtown, the cricket ground in Moore Park and the eastern suburbs down to Bondi's crescent
// of sand and the Icebergs pool on the Pacific, with the airport's runway running out into Botany Bay at the bottom.
// ?debug=1 renders straight down, to check the layout.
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
// Where each place's landmark stands, in map units. Ids are the places in strategy/stream-cities/sl_sydney.js.
export const PLACES={
 operahouse:[990,352],bridgeclimb:[786,322],circularquay:[902,438],therocks:[792,458],botanic:[1112,408],
 lunapark:[694,226],taronga:[1258,232],manly:[1640,170],icc:[612,612],fishmarket:[444,512],newtown:[452,880],
 studio:[842,836],scg:[1160,900],bondi:[1668,760],icebergs:[1742,858],
 club:[842,548],events:[934,642],court:[752,702],police:[1004,768],home:[1250,520],yacht:[1430,428],jet:[1040,1100],
};
// the Harbour Bridge: its south end on Dawes Point, its north end on Milsons Point
const BRIDGE=[[806,384],[768,262]];
// ---------- random ----------
let seed=20261129;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---------- camera and the map<->ground mapping ----------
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
const WB={x0:Math.min(...corners.map(c=>c.x))-260,x1:Math.max(...corners.map(c=>c.x))+260,z0:Math.min(...corners.map(c=>c.z))-200,z1:Math.max(...corners.map(c=>c.z))+380};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;
const W=(p)=>{const w=m2w(p[0],p[1]);return [w.x,w.z];};// map point -> world [x,z]

// ---------- geography, in map space ----------
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function lineDist(m,pts){let d=1e9;for(let i=0;i<pts.length-1;i++)d=Math.min(d,segDist(m.x,m.y,...pts[i],...pts[i+1]));return d;}
function polyEdgeDist(m,poly){let d=1e9;for(let i=0;i<poly.length;i++)d=Math.min(d,segDist(m.x,m.y,...poly[i],...poly[(i+1)%poly.length]));return d;}
// smooth a polygon's outline with Chaikin passes so the shores read as coastlines, not straight cuts
function chaikin(pts,n=3,closed=true){let p=pts;for(let k=0;k<n;k++){const o=[];const L=p.length;for(let i=0;i<(closed?L:L-1);i++){const a=p[i],b=p[(i+1)%L];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}if(!closed){o.unshift(p[0]);o.push(p[L-1]);}p=o;}return p;}
const wob=(pts,amp=5)=>pts.map(([x,y],i)=>[x+amp*Math.sin(i*1.7+x/37),y+amp*Math.cos(i*1.3+y/29)]);
const ell=(x,y,rx,ry,n=40)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return [x+Math.cos(a)*rx*(1+.06*Math.sin(a*3)),y+Math.sin(a)*ry*(1+.05*Math.cos(a*2))];});
// The harbour, traced along its south shore from the west, out through the Heads and back along the north shore.
const HARBOUR=chaikin(wob([
 [-300,425],[100,432],[250,442],[370,436],
 [405,445],[415,495],[440,528],[468,518],[480,470],[488,438],// Blackwattle Bay: the fish market's cove
 [525,410],[565,400],[590,404],
 [605,425],[612,500],[622,560],[640,578],[658,572],[664,520],[668,440],[680,410],// Darling Harbour
 [705,398],[745,385],[785,374],[805,370],
 [835,374],[858,388],[868,415],[882,436],[915,439],[932,422],[940,392],[946,368],// Sydney Cove and Circular Quay
 [950,342],[964,312],[992,300],[1016,312],[1020,346],[1024,378],// Bennelong Point
 [1036,392],[1052,418],[1078,422],[1094,402],[1100,376],// Farm Cove
 [1112,352],[1128,340],[1142,352],[1150,378],
 [1158,410],[1166,452],[1186,458],[1198,430],[1204,396],// Woolloomooloo
 [1222,378],[1248,372],[1270,392],[1296,418],[1318,404],[1336,374],[1356,366],
 [1376,388],[1404,440],[1450,468],[1515,468],[1566,440],[1596,400],// Rose Bay
 [1612,352],[1626,318],[1640,302],[1662,296],[1690,302],
 [1744,300],[1768,286],
 [1752,282],[1735,266],[1708,258],
 [1672,246],[1650,232],[1620,232],[1596,248],// Manly Cove
 [1566,262],[1534,252],[1514,214],[1502,140],[1496,-300],[1446,-300],[1438,120],[1430,210],[1410,262],// Middle Harbour
 [1376,292],[1346,318],[1318,306],
 [1290,290],[1250,294],[1214,282],// Athol Bay, under the zoo
 [1184,278],[1170,236],[1150,226],[1136,244],[1132,282],
 [1100,292],[1068,280],[1036,282],[1008,298],[972,306],[935,302],
 [895,300],[858,292],[818,282],[792,274],[772,268],
 [752,262],[736,244],[716,236],[698,240],// Lavender Bay
 [672,258],[640,272],[600,280],[560,300],[500,316],[400,326],[250,334],[100,336],[-300,338]],2),2);
// The Pacific coast from the Heads to Bronte, with Bondi's crescent; Manly's beach faces it north of the Heads.
const bump=(y,c,r)=>{const t=(y-c)/r;return Math.abs(t)<1?Math.cos(t*Math.PI/2)**2:0;};
const coastX=y=>y<290?1772+3*Math.sin(y/37):
 1700+Math.min(1,(y-300)/320)*60+(y>640?8:0)-78*bump(y,766,74)-20*bump(y,932,26)-26*bump(y,1012,34)+3*Math.sin(y/23)+2*Math.sin(y/9);
// Botany Bay along the bottom, with the airport's runways out into it
const botY=x=>x<500?1400:1082-30*bump(x,560,80)+8*Math.sin(x/80)-(x>1600?Math.min(60,(x-1600)*.35):0);
const AIRPORT_LAND=[[900,1040],[1180,1040],[1180,1080],[1128,1080],[1136,1300],[1096,1300],[1088,1080],[1010,1080],[1004,1300],[972,1300],[966,1080],[900,1080]];
const ISLANDS=[['island',ell(1088,328,12,6)],['island',ell(1470,408,18,8)],['island',ell(548,352,26,13)]];// Fort Denison, Shark Island, Goat Island
function landAt(m){
 for(const [k,p] of ISLANDS)if(inPoly(m,p))return k;
 if(inPoly(m,AIRPORT_LAND))return 'main';
 if(inPoly(m,HARBOUR))return null;
 if(m.x>coastX(m.y))return null;
 if(m.y>botY(m.x))return null;
 return 'main';
}
const isWater=(m,pad=0)=>!landAt(m)||(pad>0&&[[pad,0],[-pad,0],[0,pad],[0,-pad]].some(([dx,dy])=>!landAt({x:m.x+dx,y:m.y+dy})));
const northSide=m=>m.y<(m.x>930&&m.x<1030?296:m.x>1590&&m.x<1720?292:336);
// the sand at Bondi and Manly
const onSand=m=>landAt(m)==='main'&&((m.y>692&&m.y<838&&m.x>coastX(m.y)-30-16*bump(m.y,766,60))||(m.y<268&&m.y>40&&m.x>coastX(m.y)-20));
function zoneOf(m){
 const L=landAt(m);
 if(!L)return 'water';
 if(L==='island')return 'island';
 for(const p of BUSH)if(inPoly(m,p))return 'park';
 if(onSand(m))return 'sand';
 if(northSide(m)){
  if(m.x>1500)return 'manly';
  if(m.x>600&&m.x<880&&m.y>40&&m.y<205)return 'nsyd';
  return 'shore';
 }
 if(m.y>1020&&m.x>860&&m.x<1210)return 'airport';
 if(m.x>752&&m.x<872&&m.y<486)return 'rocks';
 if(m.x>1000&&m.x<1152&&m.y<590)return 'park';
 if(m.x>902&&m.x<952&&m.y>566&&m.y<706)return 'park';
 if(m.x>1100&&m.x<1390&&m.y>812&&m.y<1030)return 'park';
 if(m.x>686&&m.x<1000&&m.y<726)return 'cbd';
 if(m.x>480&&m.x<=686&&m.y<646)return 'pyrmont';
 if(m.x<=760&&m.y>=646)return 'inner';
 if(m.x<480)return 'inner';
 if(m.x>=760&&m.x<1100&&m.y>=726&&m.y<1030)return 'terrace';
 if(m.x>1440&&m.y>640)return 'bondi';
 if(m.x>=1000&&m.y<760)return 'east';
 return 'south';
}
// the streets each district gets: angle (deg), pitch along and across, how much the streets wander, and how many stretches drop out
const DIST={
 cbd:{ang:-6,sp:[73,57],warp:0,gaps:.05,c:[850,560]},
 rocks:{ang:10,sp:[52,44],warp:4,gaps:.18,c:[810,430]},
 pyrmont:{ang:-4,sp:[78,60],warp:2,gaps:.12,c:[560,520]},
 inner:{ang:8,sp:[68,49],warp:10,gaps:.12,c:[500,760]},
 terrace:{ang:-10,sp:[65,47],warp:6,gaps:.08,c:[950,860]},
 east:{ang:14,sp:[83,65],warp:16,gaps:.18,c:[1350,560]},
 bondi:{ang:-16,sp:[70,55],warp:6,gaps:.1,c:[1600,820]},
 shore:{ang:18,sp:[91,73],warp:24,gaps:.24,c:[1100,120]},
 nsyd:{ang:6,sp:[65,55],warp:2,gaps:.1,c:[720,130]},
 manly:{ang:-8,sp:[62,49],warp:4,gaps:.14,c:[1640,140]},
 south:{ang:0,sp:[86,68],warp:14,gaps:.2,c:[700,1060]},
};
const STREET_GROUP={};
// ---------- three setup ----------
const DEBUG=Q.get('debug')==='1';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.0:1.06;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0e1638':'#9fd3ee');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
// clean, dry southern light: cooler and crisper than Miami's, long soft shadows from a morning sun in the north-east
const hemi=new THREE.HemisphereLight(NIGHT?'#4f5fae':'#dcefff',NIGHT?'#1a1a3a':'#e2d6bc',NIGHT?0.62:0.7);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#9fb0ff':'#fff6e4',NIGHT?0.45:3.0);
sun.position.set(-1500,2000,600);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);
scene.add(sun);

// ---------- textures and materials ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;
// window modules: glass curtain wall (the CBD), plain rendered walls, sandstone with tall sash windows (The Rocks and
// the old CBD), and Victorian terrace fronts (a door, a sash window and the iron-lace verandah above)
function windowTex(kind,lit){
 return canvasTex(512,512,(g,w,h)=>{
  const s=w/TILE;
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(lit){g.fillStyle='#000';g.fillRect(x,y,s,s);if(rnd()<(kind==='glass'?.5:.42)){g.fillStyle=pick(['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#cfe4ff']);if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else g.fillRect(x+s*.28,y+s*.18,s*.44,s*.6);}continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#cfe8f0');gr.addColorStop(.55,'#6a9fb8');gr.addColorStop(1,'#40708e');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,s,2);g.fillRect(x,y,2,s);
    g.fillStyle='rgba(20,40,60,.22)';g.fillRect(x,y+s-5,s,5);
   }else if(kind==='sand'){// sandstone: tall sash windows with dark reveals and a sill
    g.fillStyle='#fbf4e6';g.fillRect(x,y,s,s);
    g.fillStyle='rgba(120,80,30,.08)';for(let k=0;k<4;k++)g.fillRect(x,y+k*s/4,s,1);
    g.fillStyle='rgba(60,40,20,.28)';g.fillRect(x+s*.3,y+s*.14,s*.4,s*.66);
    const gr=g.createLinearGradient(x,y+s*.15,x,y+s*.78);gr.addColorStop(0,'#9cc4d6');gr.addColorStop(1,'#3d6176');
    g.fillStyle=gr;g.fillRect(x+s*.32,y+s*.16,s*.36,s*.6);
    g.fillStyle='rgba(255,255,255,.85)';g.fillRect(x+s*.32,y+s*.45,s*.36,s*.03);g.fillRect(x+s*.49,y+s*.16,s*.02,s*.6);
    g.fillStyle='rgba(255,255,255,.9)';g.fillRect(x+s*.27,y+s*.78,s*.46,s*.05);
   }else if(kind==='terrace'){// a terrace front: the verandah's iron lace on top, a door and window below
    g.fillStyle='#fbf8f2';g.fillRect(x,y,s,s);
    g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x,y+s*.38,s,s*.05);
    g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=1.4;for(let k=0;k<6;k++){g.beginPath();g.arc(x+s*(k+.5)/6,y+s*.34,s/14,Math.PI,0);g.stroke();}
    g.fillStyle='rgba(255,255,255,.95)';g.fillRect(x,y+s*.36,s,s*.03);
    g.fillStyle='rgba(40,30,30,.55)';g.fillRect(x+s*.12,y+s*.5,s*.22,s*.44);
    const gr=g.createLinearGradient(x,y+s*.5,x,y+s*.86);gr.addColorStop(0,'#a9cbdb');gr.addColorStop(1,'#4b6c80');
    g.fillStyle=gr;g.fillRect(x+s*.48,y+s*.52,s*.32,s*.32);g.fillRect(x+s*.36,y+s*.08,s*.28,s*.22);
   }else{
    g.fillStyle='#f4efe8';g.fillRect(x,y,s,s);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.6,y+s*.75);gr.addColorStop(0,'#b2d2e2');gr.addColorStop(1,'#4c6e8a');
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x+s*.16,y+s*.2,s*.68,s*.56);
    g.fillStyle=gr;g.fillRect(x+s*.18,y+s*.22,s*.64,s*.5);
    g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x+s*.12,y+s*.72,s*.76,s*.08);// the balcony edge
   }
  }
 });
}
const TEX={plain:windowTex('plain'),glass:windowTex('glass'),sand:windowTex('sand'),terrace:windowTex('terrace'),
 plainLit:NIGHT?windowTex('plain',true):null,glassLit:NIGHT?windowTex('glass',true):null,sandLit:NIGHT?windowTex('sand',true):null,terraceLit:NIGHT?windowTex('terrace',true):null};
// corrugated iron: the roof of every terrace and weatherboard house in the city
const CORR=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=8){const gr=g.createLinearGradient(x,0,x+8,0);gr.addColorStop(0,'rgba(0,0,0,.2)');gr.addColorStop(.5,'rgba(255,255,255,.2)');gr.addColorStop(1,'rgba(0,0,0,.2)');g.fillStyle=gr;g.fillRect(x,0,8,h);}});
// terracotta tile, the roof of the brick houses on the north shore and in the eastern suburbs
const TILEROOF=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=10){g.fillStyle='rgba(0,0,0,.16)';g.fillRect(0,y,w,2);for(let x=(y/10%2)*8;x<w;x+=16){g.fillStyle='rgba(0,0,0,.1)';g.fillRect(x,y,2,10);}}});
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.88,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.28;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEX[kind+'Lit'];m.emissiveIntensity=glass?.75:.9;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function rustMat(color){const k='r'+color;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),map:CORR,roughness:.7,metalness:.15});}
function tileMat(color){const k='t'+color;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),map:TILEROOF,roughness:.85});}
function glow(color,i=2){return new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.45,roughness:.5});}

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
function quad(b,p0,p1,p2,p3,n,u,v){b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);b.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);}
// a box turned by ang around its centre: walls get window modules, the top gets the roof material
function obox(wall,roof,cx,y0,cz,w,h,d,ang=0,mw=5,mh=4.4){
 const c=Math.cos(ang),s=Math.sin(ang),P=(lx,y,lz)=>[cx+lx*c+lz*s,y,cz-lx*s+lz*c],N=(nx,nz)=>[nx*c+nz*s,0,-nx*s+nz*c];
 const x0=-w/2,x1=w/2,z0=-d/2,z1=d/2,y1=y0+h,Wb=bucket(wall),R=bucket(roof||wall),U=a=>a/mw/TILE,V=a=>a/mh/TILE;
 quad(Wb,P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1),N(0,1),U(w),V(h));
 quad(Wb,P(x1,y0,z1),P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),N(1,0),U(d),V(h));
 quad(Wb,P(x1,y0,z0),P(x0,y0,z0),P(x0,y1,z0),P(x1,y1,z0),N(0,-1),U(w),V(h));
 quad(Wb,P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0),N(-1,0),U(d),V(h));
 quad(R,P(x0,y1,z1),P(x1,y1,z1),P(x1,y1,z0),P(x0,y1,z0),[0,1,0],1,1);
}
const box=(wall,roof,cx,y0,cz,w,h,d,mw,mh)=>obox(wall,roof,cx,y0,cz,w,h,d,0,mw,mh);
function addGeo(mat,geo,matrix){
 const g=geo.index?geo.toNonIndexed():geo.clone();if(matrix)g.applyMatrix4(matrix);
 const b=bucket(mat),p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;
 for(let i=0;i<p.length;i++){b.pos.push(p[i]);b.nor.push(n[i]);}
 for(let i=0;i<p.length/3;i++){b.uv.push(uv?uv[i*2]:0,uv?uv[i*2+1]:0);}
}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
const M4e=(x,y,z,rx,ry,rz,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz));
function flush(){for(const b of buckets.values()){if(!b.pos.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));const m=new THREE.Mesh(g,b.mat);m.castShadow=m.receiveShadow=true;scene.add(m);}}
const GEO={
 cyl:new THREE.CylinderGeometry(1,1,1,16),cyl8:new THREE.CylinderGeometry(1,1,1,8),
 gable:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,.5);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*3);return g;})(),
 hip:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0),
 sphere:new THREE.SphereGeometry(1,24,16),dome:new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),
 boxg:new THREE.BoxGeometry(1,1,1),
};
{const uv=GEO.hip.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*2);}


// ---------- landmarks ----------
const LANDMARKS={};const plots=[];
function landmark(id,hx,hz,build,opts={}){
 const m=PLACES[id],w=m2w(m[0],m[1]+(opts.dy||0));
 const S=opts.s||1.5;hx*=S;hz*=S;const grp=new THREE.Group();build(grp);grp.scale.setScalar(S);grp.position.set(w.x,opts.y||0,w.z);if(opts.ry)grp.rotation.y=opts.ry;
 grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 scene.add(grp);
 const plot={x0:w.x-hx,x1:w.x+hx,z0:w.z-hz,z1:w.z+hz,id,surface:opts.surface||'#ddd6c8'};
 if(!opts.noPlot)plots.push(plot);LANDMARKS[id]={grp,plot,w};
}
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d,mw=5,mh=4.4){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/mw/TILE,uv.getY(i)*dims[f][1]/mh/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
const rod=(g,mat,a,b,r=.4)=>{const v=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=v.length();const o=new THREE.Mesh(GEO.cyl8,mat);o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());g.add(o);return o;};
const WHITE=flatMat('#f6f3ec'),STONE=flatMat('#e8d4ae'),SANDST='#e2c79a',GOLD=flatMat('#e8b84a',{metalness:.3,roughness:.35}),DARK=flatMat('#2f3138'),GLASSD=flatMat('#3f5f78',{roughness:.15,metalness:.45});
const BRICK='#b65a45',GREEN='#1f5c3c',FERRY_GOLD='#f0c23a';
const waterMat=(c='#3fa2c8')=>new THREE.MeshStandardMaterial({color:new THREE.Color(c),roughness:.06,metalness:.1,emissive:new THREE.Color('#1a8ab8'),emissiveIntensity:NIGHT?1:.08});
const textGeoMat=(c)=>flatMat(c,{roughness:.5});

// One of the Opera House's shells: a pointed arch at the open front, its ridge curving back down to the podium, its
// sides sweeping back so the tiled skin reads as a sail. Built as a grid; the open front is filled with bronze glass.
function shellGeo(W,H,D){
 const NU=18,NS=26,pos=[],idx=[];
 for(let i=0;i<=NU;i++){const u=i/NU,ry=H*Math.cos(u*Math.PI/2),rz=-D*Math.sin(u*Math.PI/2),wu=W*(1-u*.55);
  for(let j=0;j<=NS;j++){const s=j/NS*2-1,a=Math.abs(s);pos.push(s*wu,ry*(1-Math.pow(a,1.45)),rz-a*D*.18*(1-u));}}
 for(let i=0;i<NU;i++)for(let j=0;j<NS;j++){const a=i*(NS+1)+j,b=a+NS+1;idx.push(a,b,a+1,b,b+1,a+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function archGlass(W,H){const s=new THREE.Shape();const N=20;s.moveTo(-W,0);for(let j=0;j<=N;j++){const t=j/N*2-1,a=Math.abs(t);s.lineTo(t*W,H*(1-Math.pow(a,1.45)));}s.lineTo(-W,0);return new THREE.ShapeGeometry(s);}
const SHELL_TEX=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#fbf9f2';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){g.fillStyle=`rgba(${rnd()<.5?'210,200,175':'255,255,255'},${rr(.15,.4)})`;g.fillRect(x+1,y+1,6,6);}
 g.strokeStyle='rgba(190,180,160,.5)';g.lineWidth=2;for(let k=-h;k<w;k+=32){g.beginPath();g.moveTo(k,0);g.lineTo(k+h/2,h);g.stroke();g.beginPath();g.moveTo(k+h/2,0);g.lineTo(k,h);g.stroke();}});
function buildOpera(g){
 const shellM=new THREE.MeshStandardMaterial({map:SHELL_TEX,color:'#ffffff',roughness:.32,metalness:.02,side:THREE.DoubleSide,envMap:ENV,envMapIntensity:.18});
 const glassM=new THREE.MeshStandardMaterial({color:'#9a8a76',roughness:.15,metalness:.35,side:THREE.DoubleSide,emissive:new THREE.Color('#ffb070'),emissiveIntensity:NIGHT?.9:.04});
 // the podium: sandstone-clad, the broad stairs up from the forecourt at the south end
 const pod=flatMat('#d9bd8f');bx(g,pod,0,0,-6,48,7,96);bx(g,flatMat('#ead9bb'),0,7,-6,48.4,.6,96.4);
 for(let k=0;k<7;k++)bx(g,flatMat(k%2?'#e2cba3':'#d6ba8c'),0,0,42+k*2.2,40-k*.5,7-k,2.2);
 bx(g,flatMat('#e7dbc4'),0,0,62,54,.3,14);// the forecourt
 // two halls side by side, each a row of shells: three facing the harbour, the big one back to back facing the city
 const hall=(x,k)=>{const rows=[[-38,9.5*k,20*k,14*k,1],[-26,11*k,28*k,18*k,1],[-11,12.5*k,36*k,22*k,1],[2,12*k,32*k,18*k,-1]];
  for(const [z,W,H,D,dir] of rows){const s=new THREE.Mesh(shellGeo(W,H,D),shellM);s.position.set(x,7.6,z);if(dir<0)s.rotation.y=Math.PI;s.rotation.x=dir>0?-.08:.08;g.add(s);
   const gl=new THREE.Mesh(archGlass(W*.8,H*.72),glassM);gl.position.set(x,7.6,z+(dir>0?1.6:-1.6));gl.rotation.x=dir>0?-.08:.08;if(dir<0)gl.rotation.y=Math.PI;g.add(gl);}};
 hall(-11,1);hall(11.5,.86);
 // the restaurant's small pair of shells on the south-west corner of the podium
 for(const dir of [1,-1]){const s=new THREE.Mesh(shellGeo(6,13,8),shellM);s.position.set(-18,7.6,28+(dir>0?0:2));if(dir<0)s.rotation.y=Math.PI;g.add(s);}
 // the promenade round the point and its lamps
 for(let k=0;k<14;k++){const a=k/13*Math.PI;g.add(mesh(GEO.cyl8,flatMat('#3a3d42'),Math.cos(a)*26,3,-6-Math.sin(a)*54,.25,6,.25));}
}

// The Harbour Bridge: granite pylons at both ends and the grey steel arch, its two trusses braced together, the deck
// hung from it. The deck itself is the road (buildBridges), so cars drive over it.
function buildHarbourBridge(){
 const A=W(BRIDGE[0]),B=W(BRIDGE[1]);const dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz);
 const g=new THREE.Group();g.position.set((A[0]+B[0])/2,0,(A[1]+B[1])/2);g.rotation.y=Math.atan2(-dz,dx);scene.add(g);
 const steel=flatMat('#87909a',{roughness:.55,metalness:.35}),steelD=flatMat('#727b86',{roughness:.6,metalness:.3}),gran=flatMat('#d3c19f'),granD=flatMat('#bba783');
 const Ls=L*.86,DECK=20,HW=11;
 // pylons: a pair at each end, either side of the deck, stepped at the top
 for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*(Ls/2+5),z=sz*(HW+4.5);
  bx(g,gran,x,0,z,12,36,9);bx(g,granD,x,36,z,13,2,10);bx(g,gran,x,38,z,10,4,8);bx(g,granD,x,42,z,8,1.4,6.4);
  for(let k=0;k<4;k++)bx(g,flatMat('#9f8c6c'),x,6+k*8,z+sz*4.55,10,.5,.2);}
 // the arch: top and bottom chords of each truss, verticals and diagonals between them
 const yt=x=>{const u=2*x/Ls;return 30+28*(1-u*u);},yb=x=>{const u=2*x/Ls;return 1+49*(1-u*u);};
 const N=28;
 const chord=flatMat('#66707b',{roughness:.55,metalness:.4});
 // lattice panels between the chords, so the arch reads as a solid grey sweep from above
 const lat=canvasTex(128,64,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='#5d6670';c.lineWidth=7;c.beginPath();
  for(let k=0;k<=4;k++){c.moveTo(k*w/4,0);c.lineTo(k*w/4,h);}for(let k=0;k<4;k++){c.moveTo(k*w/4,0);c.lineTo((k+1)*w/4,h);c.moveTo((k+1)*w/4,0);c.lineTo(k*w/4,h);}c.stroke();},false);
 const latM=new THREE.MeshStandardMaterial({map:lat,transparent:true,alphaTest:.3,side:THREE.DoubleSide,roughness:.6,metalness:.3});
 for(const z of [-HW,HW]){const pos=[],uv=[],idx=[];const M=56;
  for(let i=0;i<=M;i++){const x=-Ls/2+Ls*i/M;pos.push(x,yb(x),z,x,yt(x),z);uv.push(i/2,0,i/2,1);if(i<M){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,latM);m.castShadow=true;g.add(m);}
 for(const z of [-HW,HW]){
  for(let i=0;i<N;i++){const x0=-Ls/2+Ls*i/N,x1=-Ls/2+Ls*(i+1)/N;
   rod(g,chord,[x0,yt(x0),z],[x1,yt(x1),z],2.2);rod(g,chord,[x0,yb(x0),z],[x1,yb(x1),z],2.6);
   rod(g,steelD,[x0,yb(x0),z],[x0,yt(x0),z],.8);
   rod(g,steelD,i%2?[x0,yb(x0),z]:[x0,yt(x0),z],i%2?[x1,yt(x1),z]:[x1,yb(x1),z],.6);
   // hangers down to the deck, or posts up to it where the arch is below the deck
   const yy=yb(x0);if(Math.abs(yy-DECK)>2)rod(g,steelD,[x0,yy,z],[x0,DECK,z],.22);}
  rod(g,steel,[Ls/2,yt(Ls/2),z],[Ls/2,yb(Ls/2),z],.6);}
 // bracing across the top, and the two flags at the crown
 for(let i=1;i<N;i+=2){const x=-Ls/2+Ls*i/N;rod(g,steelD,[x,yt(x),-HW],[x,yt(x),HW],.35);rod(g,steelD,[x,yb(x),-HW],[x,yb(x),HW],.3);}
 for(const [dz2,flag] of [[-4,'au'],[4,'ab']]){rod(g,flatMat('#dfe2e6'),[0,yt(0),dz2],[0,yt(0)+9,dz2],.18);
  const tex=canvasTex(96,48,(c,w,h)=>{if(flag==='au'){c.fillStyle='#012169';c.fillRect(0,0,w,h);c.fillStyle='#fff';for(const [x,y] of [[70,10],[82,22],[70,38],[60,24],[22,36]]){c.beginPath();c.arc(x,y,2.4,0,7);c.fill();}c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(48,24);c.moveTo(48,0);c.lineTo(0,24);c.stroke();c.strokeStyle='#c8102e';c.lineWidth=2;c.stroke();c.fillStyle='#fff';c.fillRect(20,0,8,24);c.fillRect(0,9,48,6);c.fillStyle='#c8102e';c.fillRect(22,0,4,24);c.fillRect(0,10.5,48,3);}
   else{c.fillStyle='#000';c.fillRect(0,0,w,h/2);c.fillStyle='#c8102e';c.fillRect(0,h/2,w,h/2);c.fillStyle='#ffd100';c.beginPath();c.arc(w/2,h/2,h*.24,0,7);c.fill();}},false);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(5,2.5),new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,roughness:.8}));f.position.set(2.6,yt(0)+7.6,dz2);g.add(f);}
 // a line of BridgeClimb climbers on the top chord
 for(let k=0;k<9;k++){const x=-Ls*.32+k*3.2;g.add(mesh(GEO.cyl8,flatMat('#5a6fa8'),x,yt(x)+1.6,-HW,.5,2.2,.5));}
 LANDMARKS.bridgeclimb={grp:g,plot:null,w:{x:(A[0]+B[0])/2,z:(A[1]+B[1])/2}};
}

// Sydney ferries: a green hull, a cream deck house with a run of windows, gold trim and a white roof
function ferry(g,x,z,ry,s=1,kind='first'){
 const grp=new THREE.Group();grp.position.set(x,0,z);grp.rotation.y=ry;grp.scale.setScalar(s);g.add(grp);
 const hull=new THREE.Shape();hull.moveTo(-14,-4);hull.lineTo(10,-4);hull.quadraticCurveTo(16,-2.6,17,0);hull.quadraticCurveTo(16,2.6,10,4);hull.lineTo(-14,4);hull.quadraticCurveTo(-17,0,-14,-4);
 const hg=new THREE.ExtrudeGeometry(hull,{depth:2.6,bevelEnabled:false});hg.rotateX(-Math.PI/2);grp.add(mesh(hg,flatMat(GREEN,{roughness:.4}),0,-1,0));
 bx(grp,flatMat(FERRY_GOLD),0,1.4,0,30,.5,8.2);
 bx(grp,flatMat('#efe5c6'),-.5,1.9,0,24,3,7);bx(grp,flatMat('#2a3a3f',{roughness:.2,metalness:.4}),-.5,3,0,24.4,1.1,7.2);
 bx(grp,WHITE,-.5,4.9,0,25,.5,7.6);bx(grp,flatMat('#efe5c6'),1,5.4,0,8,2.2,5);bx(grp,WHITE,1,7.6,0,9,.4,5.6);
 if(kind==='first')grp.add(mesh(GEO.cyl8,flatMat(FERRY_GOLD),-5,6.6,0,1,3.2,1));
}
function buildQuay(g){
 // the station and the elevated Cahill Expressway over it, along the head of the cove
 bx(g,flatMat('#c9c3b5'),0,0,8,124,6,14);bx(g,flatMat('#a9b7a6'),0,6,8,126,1.6,16);bx(g,flatMat('#8b968c'),0,7.6,8,126,1.2,17);
 for(let k=-6;k<=6;k++)g.add(mesh(GEO.cyl8,flatMat('#b4ad9e'),k*10,3,15,.8,6,.8));
 text(g,'CIRCULAR QUAY',3.6,textGeoMat('#ffffff'),0,2,15.4,0,.5,60);
 // the wharf promenade and its five finger wharves, each with a green-roofed pavilion
 bx(g,flatMat('#cfc6b4'),0,0,-6,124,1.4,14);
 for(let k=0;k<5;k++){const x=-44+k*22;bx(g,flatMat('#b9ae98'),x,0,-30,9,1.6,36);
  bx(g,flatMat('#f4ecd8'),x,1.6,-20,7,4,12);const r=new THREE.Mesh(new THREE.CylinderGeometry(5,5,13,16,1,false,0,Math.PI),flatMat('#2f6e4a'));r.rotation.x=Math.PI/2;r.rotation.z=Math.PI/2;r.rotation.y=0;r.position.set(x,5.6,-20);r.scale.set(1,1,.5);g.add(r);
  text(g,String(k+2),2.4,textGeoMat('#f0c23a'),x,6.6,-13.8,0,.3);}
 ferry(g,-33,-36,Math.PI/2,1);ferry(g,11,-38,Math.PI/2,1);ferry(g,33,-30,-Math.PI/2,.9,'river');
}
function buildRocks(g){
 const sand=c=>wallMat('sand',c);
 // a row of sandstone warehouses and a corner pub, the weekend market's white tents in the lane in front
 const cols=['#e6c896','#dcbb85','#e9cfa2','#d9b37c'];
 for(let k=0;k<4;k++){const o=new THREE.Mesh(new THREE.BoxGeometry(18,16+k%2*4,18),sand(cols[k]));o.position.set(-30+k*18.5,(16+k%2*4)/2,-14);g.add(o);
  g.add(mesh(GEO.gable,rustMat('#8a8f8c'),-30+k*18.5,16+k%2*4,-14,18.4,6,18.4,Math.PI/2));}
 // the pub: three storeys, green tiles on the ground floor and its name over the corner
 const pub=new THREE.Mesh(new THREE.BoxGeometry(22,18,20),sand('#e8cc99'));pub.position.set(40,9,-12);g.add(pub);
 bx(g,flatMat('#1f5c3c'),40,0,-1.8,22.4,5,.6);bx(g,flatMat('#f2ead8'),40,18,-12,23,1.4,21);
 text(g,'HOTEL',3.2,textGeoMat('#f2c230'),40,6.2,-1.2,0,.4,18);
 bx(g,flatMat('#c9bfa9'),0,0,10,110,.3,22);// the cobbled lane
 for(let r=0;r<2;r++)for(let k=0;k<7;k++){const x=-42+k*12,z=6+r*10;bx(g,flatMat(pick(['#4a6b8a','#8a5a3a','#3f7a5a','#a8443a'])),x,0,z,6,2.2,5);
  g.add(mesh(new THREE.ConeGeometry(4.6,3.4,4),flatMat('#fbfaf6'),x,4.2,z,1,1,.8,Math.PI/4));}
 text(g,'THE ROCKS',4,textGeoMat('#2d4a3a'),-12,22,-4.6,0,.6,40);
 bx(g,flatMat('#f4ecd8'),-12,20.6,-5,44,6.6,.8);
}
function buildBotanic(g){
 // lawns and beds round a curved glasshouse, a sandstone gate with the garden's name, and the old fig trees
 bx(g,flatMat('#8fbf62'),0,0,0,150,.4,110);
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2;bx(g,flatMat(pick(['#e05a7a','#f2c230','#b06bd8','#f08a3a','#e8e4f0'])),Math.cos(a)*16-40,.4,Math.sin(a)*10+10,7,.6,4);}
 const gl=new THREE.Mesh(new THREE.CylinderGeometry(22,22,12,40,1,true,-.2,Math.PI*1.1),new THREE.MeshStandardMaterial({color:'#cfe8ee',roughness:.08,metalness:.3,transparent:true,opacity:.75,side:THREE.DoubleSide,envMap:ENV,envMapIntensity:.4}));
 gl.position.set(28,6,-16);g.add(gl);bx(g,flatMat('#6aa04a'),28,0,-16,30,4,18);
 for(let k=0;k<18;k++){const a=-.2+k/17*Math.PI*1.1;g.add(mesh(GEO.boxg,WHITE,28+Math.cos(a)*22,6,-16-Math.sin(a)*22,.4,12,.4));}
 bx(g,STONE,-60,0,48,30,9,4);bx(g,flatMat('#cdb388'),-60,9,48,32,1.2,5);
 text(g,'ROYAL BOTANIC GARDEN',2.3,textGeoMat('#3a4a32'),-60,4.4,50.2,0,.4,28);
 // Mrs Macquarie's Chair, carved out of the rock at the point
 bx(g,flatMat('#cdae7a'),60,0,-48,14,4,6);bx(g,flatMat('#b89660'),60,4,-50,14,5,2);
}
function buildLuna(g){
 // the face: Luna Park's grinning entrance, flanked by its two striped towers, with the wheel and the Coney Island hall behind
 const face=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#f6d36a';c.fillRect(0,0,w,h);
  c.fillStyle='#f4b8a0';c.beginPath();c.ellipse(w/2,h*.52,w*.46,h*.46,0,0,7);c.fill();
  c.fillStyle='#2b2b2b';c.beginPath();c.moveTo(w*.12,h*.2);c.quadraticCurveTo(w/2,-h*.08,w*.88,h*.2);c.lineTo(w*.88,h*.28);c.quadraticCurveTo(w/2,h*.02,w*.12,h*.28);c.fill();
  for(const ex of [.32,.68]){c.fillStyle='#fff';c.beginPath();c.ellipse(w*ex,h*.38,w*.09,h*.07,0,0,7);c.fill();c.fillStyle='#2f7fd8';c.beginPath();c.arc(w*ex,h*.39,w*.045,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(w*ex,h*.39,w*.02,0,7);c.fill();
   c.strokeStyle='#2b2b2b';c.lineWidth=8;c.beginPath();c.arc(w*ex,h*.33,w*.1,Math.PI*1.15,Math.PI*1.85);c.stroke();}
  c.fillStyle='#c8102e';c.beginPath();c.moveTo(w*.18,h*.62);c.quadraticCurveTo(w/2,h*1.02,w*.82,h*.62);c.quadraticCurveTo(w/2,h*.74,w*.18,h*.62);c.fill();
  c.fillStyle='#fff';c.fillRect(w*.3,h*.665,w*.4,h*.05);c.fillStyle='#1a1a1a';c.beginPath();c.moveTo(w*.3,h*.72);c.quadraticCurveTo(w/2,h*.9,w*.7,h*.72);c.fill();},false);
 const fm=new THREE.MeshStandardMaterial({map:face,roughness:.5});
 const disc=new THREE.Mesh(new THREE.CylinderGeometry(11,11,3,40),[flatMat('#f2c230'),fm,fm]);disc.rotation.x=Math.PI/2;disc.position.set(0,13,6);g.add(disc);
 bx(g,flatMat('#2b2b2b'),0,0,7.2,8,8,.6);
 for(const sx of [-1,1]){const x=sx*15;for(let k=0;k<6;k++)bx(g,flatMat(k%2?'#c8102e':'#f6f2ea'),x,k*4,6,4,4,4);
  g.add(mesh(new THREE.ConeGeometry(3.2,8,8),flatMat('#f2c230'),x,28,6));g.add(mesh(GEO.sphere,glow('#ff5fa8',1.4),x,32.6,6,1,1,1));}
 // the Ferris wheel
 const wx=-26,wz=-14,R=17;const wheel=new THREE.Group();wheel.position.set(wx,R+3,wz);g.add(wheel);
 wheel.add(mesh(new THREE.TorusGeometry(R,.5,6,48),flatMat('#f6f2ea')));wheel.add(mesh(new THREE.TorusGeometry(R*.96,.3,6,48),flatMat('#c8102e'),0,0,1.6));
 for(let k=0;k<16;k++){const a=k/16*Math.PI*2;const sp=mesh(GEO.boxg,flatMat('#f6f2ea'),Math.cos(a)*R/2,Math.sin(a)*R/2,0,R,.3,.3);sp.rotation.z=a;wheel.add(sp);
  wheel.add(mesh(GEO.boxg,flatMat(pick(['#2f7fd8','#f2c230','#c8102e','#3fbf8a'])),Math.cos(a)*R,Math.sin(a)*R-1.6,0,2.4,2.4,2.4));}
 for(const sz of [-3,3])rod(g,flatMat('#d8d4cc'),[wx-8,0,wz+sz],[wx,R+3,wz],.5),rod(g,flatMat('#d8d4cc'),[wx+8,0,wz+sz],[wx,R+3,wz],.5);
 // Coney Island: a long pastel hall with a striped roof
 bx(g,flatMat('#f4c9d6'),20,0,-18,34,9,18);g.add(mesh(GEO.gable,flatMat('#7fc7d8'),20,9,-18,34,6,18.4));
 for(let k=0;k<6;k++)bx(g,flatMat('#f6f2ea'),6+k*5.6,9,-8.8,2.4,.8,.6);
 // a stretch of the wild mouse coaster's track
 for(let k=0;k<12;k++){const x=-8+k*3,y=10+4*Math.sin(k/2);rod(g,flatMat('#c8102e'),[x,y,-30],[x+3,10+4*Math.sin((k+1)/2),-30],.5);g.add(mesh(GEO.cyl8,flatMat('#e6e2da'),x,y/2,-30,.3,y,.3));}
}
function giraffe(g,x,z,ry=0){const sk=flatMat('#e0a95a');const gg=new THREE.Group();gg.position.set(x,0,z);gg.rotation.y=ry;g.add(gg);
 bx(gg,sk,0,4,0,5,2.6,2.2);for(const [lx,lz] of [[-2,-.8],[2,-.8],[-2,.8],[2,.8]])bx(gg,sk,lx,0,lz,.6,4,.6);
 const n=mesh(GEO.boxg,sk,2.8,8.6,0,.9,7,.9);n.rotation.z=-.35;gg.add(n);bx(gg,sk,4.4,11.4,0,2.4,1.1,1);
 for(let k=0;k<6;k++)bx(gg,flatMat('#8a5a2a'),-1.6+k*.7,6.62,-.4+(k%2)*.8,.6,.02,.6);}
function buildTaronga(g){
 // the zoo on its hillside above the harbour: the gates, enclosures among the gums, giraffes looking out over the
 // water, and the Sky Safari gondolas running down to the wharf
 bx(g,flatMat('#88ad5c'),0,0,0,120,.5,90);
 for(let k=0;k<5;k++){const x=-44+k*22,z=-14+(k%2)*18;bx(g,flatMat('#c9b48a'),x,.5,z,16,1.2,12);bx(g,flatMat('#6f9a4a'),x,.5,z+7,16,1.8,.4);}
 bx(g,flatMat('#9a8a6a'),-30,0,-30,26,10,10);bx(g,flatMat('#7f6f52'),-30,10,-30,28,1,12);
 for(const [x,z,r] of [[10,22,.2],[18,26,-.5],[28,20,.9]])giraffe(g,x,z,r);
 bx(g,flatMat('#f2ead8'),-14,0,34,40,7,10);g.add(mesh(GEO.gable,rustMat('#3a6b4f'),-14,7,34,40,4,10.4));
 text(g,'TARONGA ZOO',3.2,textGeoMat('#2f5a3a'),-14,2.4,39.4,0,.4,36);
 // the cable from the wharf up to the top gate, with pylons and gondolas
 const a=[44,2,42],b=[-40,32,-38];for(let k=0;k<=4;k++){const t=k/4;const p=[a[0]+(b[0]-a[0])*t,0,a[2]+(b[2]-a[2])*t],h=a[1]+(b[1]-a[1])*t;g.add(mesh(GEO.cyl8,flatMat('#c9ccd2'),p[0],(h+4)/2,p[2],.6,h+4,.6));}
 rod(g,flatMat('#4a4d52'),[a[0],a[1]+4,a[2]],[b[0],b[1]+4,b[2]],.15);
 for(let k=1;k<8;k++){const t=k/8;bx(g,flatMat(k%2?'#e85d3a':'#f2c230'),a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+.6,a[2]+(b[2]-a[2])*t,2.4,2.6,2.4);}
}
function buildManly(g){
 // Manly Wharf on the cove, the Corso's shops running across to the ocean beach, and the surf club on the sand
 bx(g,flatMat('#cfc6b4'),-30,0,30,40,1.4,16);
 bx(g,flatMat('#f4ecd8'),-30,1.4,28,30,7,10);g.add(mesh(GEO.gable,rustMat('#2f6e4a'),-30,8.4,28,30,4,10.4));
 text(g,'MANLY WHARF',2.8,textGeoMat('#2f5a3a'),-30,4,33.4,0,.4,26);
 for(let k=0;k<7;k++){const x=-8+k*8,z=8-k*6;const col=pick(['#f4e2c4','#f2d6c8','#dfe9e2','#f6efe2','#e9d2b0']);
  boxWin(g,'plain',col,'#d8d2c6',x-5,0,z-6,7,9+(k%3)*3,8);boxWin(g,'plain',col,'#d8d2c6',x+5,0,z+6,7,8+(k%2)*4,8);
  bx(g,flatMat(pick(['#2f7fb8','#e8604a','#f2c230','#3f9a6a'])),x-5,4,z-1.6,7,.3,2);}
 bx(g,flatMat('#e3d8c2'),12,0,0,60,.3,14);// the Corso's paving
 // the surf club
 boxWin(g,'plain','#f6f2ea','#e6e0d4',46,0,-34,22,8,12);bx(g,flatMat('#2f7fb8'),46,8,-34,23,1.2,13);
 text(g,'MANLY SURF CLUB',1.8,textGeoMat('#2f7fb8'),46,4.4,-27.8,0,.3,20);
 for(const [x,z] of [[56,-46],[60,-50]]){g.add(mesh(GEO.cyl8,WHITE,x,3,z,.2,6,.2));bx(g,flatMat('#e8402a'),x+.9,4.6,z,1.6,1.4,.1);bx(g,flatMat('#f2c230'),x+.9,3.2,z,1.6,1.4,.1);}
}
function buildICC(g){
 // ICC Sydney: a long low hall wrapped in white fins over glass, the theatre's angled prow, Tumbalong Park's lawn in front
 bx(g,flatMat('#9fc76f'),0,0,30,90,.4,28);
 boxWin(g,'glass','#d7e8ee','#e8e6e0',0,0,-10,96,18,44);
 for(let k=0;k<48;k++)bx(g,flatMat('#f8f8f4'),-47+k*2,0,12.4,.5,18,1.6);
 bx(g,flatMat('#eeeae2'),0,18,-10,100,2.4,48);
 const prow=new THREE.Mesh(new THREE.CylinderGeometry(16,20,24,6,1),wallMat('glass','#cfe2ea'));prow.position.set(50,12,-14);prow.rotation.y=.3;g.add(prow);
 bx(g,flatMat('#2a2d34'),-10,13,13.4,52,4.6,.6);
 text(g,'ICC SYDNEY',3.4,glow('#ffffff',1.2),-10,13.6,13.8,0,.4,48);
}
function buildFishMarket(g){
 // the new Sydney Fish Market: a rippling timber roof floating over a glass hall on the water, trawlers alongside
 bx(g,flatMat('#c9c3b5'),0,0,0,110,1.4,46);
 boxWin(g,'glass','#d8e6ea','#d8d4cc',0,1.4,-4,96,10,34);
 const NU=48,NV=14,pos=[],idx=[];for(let i=0;i<=NU;i++){const x=-54+i*108/NU;for(let j=0;j<=NV;j++){const z=-24+j*40/NV;pos.push(x,15+3.6*Math.sin(i/NU*Math.PI*6)*Math.sin(j/NV*Math.PI)+1.6*Math.sin(j/NV*Math.PI),z);}}
 for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const a=i*(NV+1)+j,b=a+NV+1;idx.push(a,b,a+1,b,b+1,a+1);}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setIndex(idx);rg.computeVertexNormals();
 const wood=canvasTex(256,64,(c,w,h)=>{c.fillStyle='#c79a62';c.fillRect(0,0,w,h);for(let x=0;x<w;x+=6){c.fillStyle=`rgba(${rnd()<.5?'120,80,40':'240,210,160'},${rr(.1,.3)})`;c.fillRect(x,0,3,h);}});
 g.add(new THREE.Mesh(rg,new THREE.MeshStandardMaterial({map:wood,roughness:.7,side:THREE.DoubleSide})));
 for(let k=0;k<10;k++)g.add(mesh(GEO.cyl8,flatMat('#8a6a42'),-48+k*10.6,8,14,.5,14,.5));
 text(g,'SYDNEY FISH MARKET',3,textGeoMat('#1f3a4a'),0,4,13.6,0,.4,64);
 // trawlers at the wharf and pelicans on the piles
 for(let k=0;k<3;k++){const x=-36+k*28,z=-34;const h=new THREE.Mesh(new THREE.CapsuleGeometry(3,14,4,10).rotateZ(Math.PI/2),flatMat(pick(['#2f5a8a','#c8402e','#f2efe8'])));h.scale.set(1,.6,1);h.position.set(x,1,z);g.add(h);
  bx(g,WHITE,x-3,2.4,z,6,4,4.4);g.add(mesh(GEO.cyl8,flatMat('#3a3d42'),x+3,8,z,.3,10,.3));}
 for(let k=0;k<5;k++){const x=-50+k*25,z=24;g.add(mesh(GEO.cyl8,flatMat('#6a5a42'),x,1.8,z,.7,3.6,.7));g.add(mesh(GEO.sphere,WHITE,x,4.4,z,1.1,.9,1.6));}
}
function buildNewtown(g){
 // King Street: two-storey Victorian shopfronts under their footpath awnings, painted every colour, and the old
 // "I have a dream" mural on the side wall at the corner
 const cols=['#e9c9a6','#c9dccb','#f2d2c4','#d8c6e4','#f4e4b8','#b65a45','#e6d2b4','#c4d8e6'];
 for(let k=0;k<8;k++){const x=-42+k*12;const h=10+(k%3);
  const o=new THREE.Mesh(new THREE.BoxGeometry(11.6,h,16),wallMat('terrace',cols[k]));o.position.set(x,h/2,-6);g.add(o);
  bx(g,flatMat('#f6f2ea'),x,h,-6,12,1.4,16.4);bx(g,flatMat(k%2?'#2f4a5a':'#7a2f2a'),x,4,3.6,12,.4,5);
  bx(g,glow(pick(['#ffd88a','#ffe9c0']),.5),x,0,2.1,9,3.4,.2);}
 const mural=canvasTex(512,256,(c,w,h)=>{c.fillStyle='#f2c230';c.fillRect(0,0,w,h);c.fillStyle='#c8402e';c.fillRect(0,0,w*.36,h);c.fillStyle='#1f6aa8';c.fillRect(w*.36,0,w*.12,h);
  c.fillStyle='#1a1a1a';c.font='bold 64px sans-serif';c.textAlign='center';c.fillText('I HAVE',w*.73,h*.42);c.fillText('A DREAM',w*.73,h*.74);
  c.fillStyle='#f6f2ea';c.beginPath();c.arc(w*.18,h*.4,h*.2,0,7);c.fill();c.fillRect(w*.08,h*.58,w*.2,h*.42);},false);
 const wall=new THREE.Mesh(new THREE.BoxGeometry(22,12,1.2),[flatMat('#d8cfc0'),flatMat('#d8cfc0'),flatMat('#d8cfc0'),flatMat('#d8cfc0'),new THREE.MeshStandardMaterial({map:mural,roughness:.85}),flatMat('#d8cfc0')]);
 wall.position.set(58,6,2);wall.rotation.y=-.5;g.add(wall);
 text(g,'KING ST',3.2,textGeoMat('#ffffff'),-6,12.6,2.6,0,.4,30);bx(g,flatMat('#7a2f2a'),-6,11.8,2,26,5.4,.6);
}
function buildStudio(g){
 // your studio: an old Surry Hills brick warehouse with a sawtooth roof, steel windows, a roof deck and its name painted on
 const bm=wallMat('plain',BRICK);const o=new THREE.Mesh(new THREE.BoxGeometry(60,16,36),[bm,bm,flatMat('#c9c3b5'),flatMat('#c9c3b5'),bm,bm]);o.position.y=8;g.add(o);
 for(let k=0;k<5;k++){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(12,0);s.lineTo(0,6);s.lineTo(0,0);const e=new THREE.ExtrudeGeometry(s,{depth:30,bevelEnabled:false});
  const m=new THREE.Mesh(e,rustMat('#9aa0a2'));m.position.set(-30+k*12,16,-15);g.add(m);bx(g,flatMat('#9fc4d4',{roughness:.1,metalness:.3}),-29.6+k*12,16,0,.4,5.6,30);}
 for(let k=0;k<6;k++)bx(g,flatMat('#2a2d32'),-25+k*10,3,18.2,7,9,.4),bx(g,flatMat('#a9cbd8',{roughness:.1,metalness:.3}),-25+k*10,3.6,18.5,6,7.6,.2);
 bx(g,flatMat('#f6f2ea'),0,13,18.4,46,2.6,.3);text(g,'SURRY HILLS STUDIO',1.9,textGeoMat('#2a2d32'),0,13.4,18.7,0,.3,44);
 bx(g,flatMat('#b98a5a'),20,16,8,18,.5,12);for(let k=0;k<3;k++)g.add(mesh(GEO.boxg,flatMat('#f2c230'),14+k*6,17,4,2.4,1,2.4));
}
function buildSCG(g){
 // the Sydney Cricket Ground: the oval with the pitch in the middle, the ring of stands, the old Members and Ladies
 // stands with their green roofs and clock, and the six light towers
 const oval=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,64),new THREE.MeshStandardMaterial({color:'#5fae4a',roughness:.9,map:canvasTex(256,256,(c,w,h)=>{c.fillStyle='#5fae4a';c.fillRect(0,0,w,h);for(let k=0;k<16;k++){c.fillStyle=k%2?'rgba(255,255,255,.07)':'rgba(0,0,0,.05)';c.fillRect(0,k*16,w,16);}},false)}));
 oval.scale.set(58,.6,46);oval.position.y=.3;g.add(oval);bx(g,flatMat('#d9c99a'),0,.6,0,4,.1,14);
 const N=40;for(let k=0;k<N;k++){const a=k/N*Math.PI*2;if(a>Math.PI*.3&&a<Math.PI*.7)continue;const x=Math.cos(a)*68,z=Math.sin(a)*56;
  const s=mesh(GEO.boxg,flatMat(k%2?'#eceae4':'#e2e0da'),x,7,z,11,14,14);s.rotation.y=-a+Math.PI/2;g.add(s);
  const r=mesh(GEO.boxg,flatMat('#d0d3d8'),Math.cos(a)*72,15,Math.sin(a)*60,11,1.2,14);r.rotation.y=-a+Math.PI/2;r.rotation.x=0;g.add(r);}
 // the heritage stands on the camera side: cream with white lace and green roofs, the clock tower between
 for(const x of [-14,14]){bx(g,flatMat('#f2e6cc'),x,0,52,26,11,10);g.add(mesh(GEO.gable,flatMat('#2f6e4a'),x,11,52,26,5,10.4));bx(g,WHITE,x,7,57.4,26,.8,.4);}
 bx(g,flatMat('#f2e6cc'),0,0,52,6,18,6);g.add(mesh(new THREE.ConeGeometry(4.4,6,4),flatMat('#2f6e4a'),0,21,52,1,1,1,Math.PI/4));
 g.add(mesh(GEO.cyl,WHITE,0,15,55.2,2,2,.3).rotateX(Math.PI/2));
 for(let k=0;k<6;k++){const a=k/6*Math.PI*2+.3;const x=Math.cos(a)*84,z=Math.sin(a)*70;g.add(mesh(GEO.cyl8,flatMat('#c9ccd2'),x,26,z,1,52,1));
  const p=mesh(GEO.boxg,flatMat('#e8e8e2'),x,53,z,12,7,1.4);p.rotation.y=-a-Math.PI/2;g.add(p);}
 text(g,'SCG',5,textGeoMat('#2f6e4a'),0,4,57.6,0,.5,20);
}
function buildBondi(g){
 // Bondi Pavilion: cream walls, arches along the beach front and a terracotta roof round its courtyard, with the
 // lifeguard tower and the red and yellow flags on the sand in front
 const cream=wallMat('plain','#f4e8d0');
 for(const [x,z,w,d] of [[0,-14,70,10],[-30,-2,10,30],[30,-2,10,30],[0,10,70,8]]){const o=new THREE.Mesh(new THREE.BoxGeometry(w,9,d),cream);o.position.set(x,4.5,z);g.add(o);
  g.add(mesh(GEO.hip,tileMat('#c06a44'),x,9,z,w+1.2,4,d+1.2));}
 for(let k=0;k<11;k++){const x=-30+k*6;bx(g,flatMat('#6f5a4a'),x,0,14.2,3.2,5,.4);g.add(mesh(new THREE.CylinderGeometry(1.6,1.6,.42,16,1,false,0,Math.PI),flatMat('#6f5a4a'),x,5,14.2).rotateX(Math.PI/2));}
 text(g,'BONDI PAVILION',2.6,textGeoMat('#7a4a2a'),0,6.4,14.6,0,.3,36);
 for(const [x,z] of [[-14,-2],[0,-4],[14,-2]])palm(LANDMARKS_TMP.x+x*1.25,LANDMARKS_TMP.z+z*1.25,.8);
 // the lifeguard tower and flags
 bx(g,flatMat('#f6f2ea'),40,0,40,6,8,6);bx(g,flatMat('#2f7fb8',{roughness:.2}),40,8,40,8,4,8);bx(g,flatMat('#f2c230'),40,12,40,9,.8,9);
 for(const x of [26,54]){g.add(mesh(GEO.cyl8,WHITE,x,3.5,50,.2,7,.2));bx(g,flatMat('#e8402a'),x+.9,5.4,50,1.8,1,.1);bx(g,flatMat('#f2c230'),x+.9,4.4,50,1.8,1,.1);}
}
let LANDMARKS_TMP={x:0,z:0};
function buildIcebergs(g){
 // Bondi Icebergs: the ocean pool on the rocks with its lane ropes, the kids' pool beside it, the clubhouse above
 bx(g,flatMat('#9a948a'),0,0,0,70,1.6,44);
 bx(g,flatMat('#f4f2ec'),-4,1.6,6,54,.6,20);bx(g,waterMat('#3fbfd8'),-4,1.8,6,51,.6,17);
 for(let k=1;k<8;k++)bx(g,flatMat(k%2?'#f2c230':'#e8402a'),-4,2.45,6-8.5+k*2.12,50,.15,.25);
 bx(g,flatMat('#f4f2ec'),-4,1.6,22,30,.6,8);bx(g,waterMat('#5fd0e0'),-4,1.8,22,28,.6,6);
 boxWin(g,'plain','#f8f6f0','#e6e2da',4,1.6,-14,50,12,14);bx(g,flatMat('#f8f6f0'),4,13.6,-14,52,.8,16);
 bx(g,flatMat('#1f6aa8'),4,9,-6.6,30,3.4,.4);text(g,'ICEBERGS',2.6,textGeoMat('#ffffff'),4,9.4,-6.2,0,.3,28);
 for(let k=0;k<6;k++)g.add(mesh(new THREE.ConeGeometry(2.6,1,8),flatMat(k%2?'#f6f2ea':'#1f6aa8'),-16+k*7,16.6,-10));
 // surf breaking over the pool's ocean wall
 for(let k=0;k<12;k++)g.add(mesh(GEO.sphere,flatMat('#ffffff',{roughness:.9}),24+rr(-2,4),2+rr(0,1.4),-6+k*2.2,rr(1.2,2.2),rr(.6,1.2),rr(1.2,2.2)));
}
// The Ivy: Merivale's six-storey venue on George Street, glass and black steel, the pool club on the roof
function buildClub(g){
 boxWin(g,'glass','#2f3a44','#2a2d34',0,0,0,40,28,32);
 for(let k=0;k<7;k++)bx(g,flatMat('#f4f2ec'),-18+k*6,0,16.4,.8,28,.8);
 bx(g,flatMat('#f4f2ec'),0,28,0,42,1,34);bx(g,waterMat('#45c8e0'),-6,29,-2,22,.6,14);
 for(let k=0;k<5;k++){g.add(mesh(new THREE.ConeGeometry(3,1.2,8),flatMat(pick(['#ffffff','#f6d6c4','#2f7f8a'])),12,31.6,-10+k*5.6));g.add(mesh(GEO.cyl8,WHITE,12,30,-10+k*5.6,.15,3,.15));}
 bx(g,flatMat('#1a1a1e'),0,4,16.8,16,4,.5);text(g,'IVY',3.4,glow('#f6e7c8',1.4),0,4.4,17.2,0,.3,14);
}
// The State Theatre: the 1929 picture palace on Market Street, its blade sign lit down the facade and the marquee over the doors
function buildTheatre(g){
 boxWin(g,'sand','#e4c9a0','#cdb388',0,0,-4,34,30,30);
 for(let k=0;k<5;k++)bx(g,flatMat('#d6b98a'),-14+k*7,0,11.4,1.4,30,1);
 for(let k=0;k<3;k++)bx(g,STONE,0,30+k*2.4,-4+k,30-k*8,2.4,26-k*6);
 bx(g,flatMat('#7a1f24'),12,8,13.4,4,22,2.4);
 for(const [i,ch] of [...'STATE'].entries())text(g,ch,2.4,glow('#ffe7a8',1.6),12,26-i*3.8,14.8,0,.3);
 bx(g,flatMat('#2a1f24'),0,7,16,26,2.8,6);bx(g,glow('#ffd88a',1.2),0,7.2,19.1,26,2.4,.2);
 text(g,'THEATRE',1.6,flatMat('#2a1f24'),0,7.6,19.3,0,.2,22);
}
// The Downing Centre: the old department store on Liverpool Street, now the courts: eight floors of sandstone and brick
function buildCourt(g){
 boxWin(g,'sand','#e2c393','#cdb388',0,0,0,40,30,30);
 bx(g,flatMat('#c9a874'),0,30,0,41,1.6,31);bx(g,flatMat('#d9bb8a'),0,0,15.4,41,6,.6);
 for(let k=0;k<3;k++)bx(g,STONE,0,0,17+k*1.6,16-k*2,1.4-k*.4,1.6);
 text(g,'DOWNING CENTRE',2.2,textGeoMat('#3a2f22'),0,3.2,15.8,0,.3,34);
 g.add(mesh(GEO.cyl8,WHITE,-18,22,15,.3,16,.3));bx(g,flatMat('#012169'),-16.4,27,15,3.2,2,.2);
}
// Surry Hills police station: red brick, the blue and white chequered band, and patrol cars out front
function buildPolice(g){
 boxWin(g,'plain',BRICK,'#c9c3b5',0,0,-4,40,14,26);
 for(let k=0;k<20;k++){bx(g,flatMat(k%2?'#1f3f8f':'#f6f6f6'),-19+k*2,10,9.3,2,1,.4);bx(g,flatMat(k%2?'#f6f6f6':'#1f3f8f'),-19+k*2,11,9.3,2,1,.4);}
 bx(g,flatMat('#1f3f8f'),0,5,9.6,18,3,.4);text(g,'POLICE',2.2,textGeoMat('#ffffff'),0,5.4,10,0,.3,16);
 for(let i=0;i<3;i++){const x=-10+i*10,z=20;bx(g,flatMat('#f6f6f6'),x,0,z,5,2.8,10);bx(g,flatMat('#1d2333'),x,2.8,z+.6,4.4,1.8,5);bx(g,flatMat('#1f3f8f'),x,1,z,5.1,.8,10.1);bx(g,glow(i%2?'#ff3b3b':'#3b7bff',3),x,4.6,z+.6,3.6,.6,1.2);}
}
// home: an Art Deco apartment block in Potts Point, cream with rounded balconies, a roof garden looking over the bay
function buildHome(g){
 boxWin(g,'plain','#f2e4c8','#e6dcc8',0,0,0,34,26,24);
 for(let k=1;k<6;k++){const y=k*4.4;g.add(mesh(new THREE.CylinderGeometry(6,6,.6,24,1,false,0,Math.PI),flatMat('#fbf6ec'),14,y,12));bx(g,flatMat('#fbf6ec'),-4,y,12.4,24,.6,2.4);}
 bx(g,flatMat('#fbf6ec'),0,26,0,36,1.2,26);bx(g,flatMat('#8fbf62'),-6,27.2,-2,18,.6,14);
 for(let k=0;k<3;k++)bx(g,flatMat('#f6f2ea'),8+k*4,27.2,-6,2.4,1.6,2.4);
 bx(g,flatMat('#c8963a'),0,0,12.6,10,4,.4);
}
function buildYacht(g){
 const hull=new THREE.Shape();hull.moveTo(-34,-9);hull.lineTo(22,-9);hull.quadraticCurveTo(40,-6,46,0);hull.quadraticCurveTo(40,6,22,9);hull.lineTo(-34,9);hull.lineTo(-34,-9);
 const h=new THREE.ExtrudeGeometry(hull,{depth:7,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2});h.rotateX(-Math.PI/2);
 g.add(mesh(h,WHITE,0,-1,0));bx(g,flatMat('#1f3550'),5,4,0,74,1.6,18.6);
 const deck=(x,y,w,d,hh)=>{const s=new THREE.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2-6,-d/2);s.quadraticCurveTo(w/2,0,w/2-6,d/2);s.lineTo(-w/2,d/2);const e=new THREE.ExtrudeGeometry(s,{depth:hh,bevelEnabled:false});e.rotateX(-Math.PI/2);g.add(mesh(e,WHITE,x,y,0));bx(g,flatMat('#1f3550'),x+1,y+hh*.35,0,w-8,hh*.45,d+.4);};
 deck(-2,6,52,15,5);deck(-6,11,36,12,4.4);deck(-10,15.4,20,9,3.6);g.add(mesh(GEO.cyl8,WHITE,-8,22,0,.6,6,.6));bx(g,waterMat('#7fd4e8'),-24,6.1,0,8,.4,8);
}
// Sydney Airport: the international terminal's long glass hall, the slender control tower and jets at the gates
function buildAirport(g){
 boxWin(g,'glass','#d6e8f2','#e6e6e2',0,0,-10,110,12,22);
 const NU=40,pos=[],idx=[];for(let i=0;i<=NU;i++){const x=-58+i*116/NU;for(const z of [-24,4])pos.push(x,13+2.4*Math.sin(i/NU*Math.PI*3),z);}
 for(let i=0;i<NU;i++){const a=i*2;idx.push(a,a+2,a+1,a+2,a+3,a+1);}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setIndex(idx);rg.computeVertexNormals();g.add(new THREE.Mesh(rg,flatMat('#eef0f2',{side:THREE.DoubleSide})));
 text(g,'SYDNEY AIRPORT',3,textGeoMat('#1f3a6a'),0,6,1.4,0,.4,60);
 g.add(mesh(GEO.cyl,flatMat('#e8e6e0'),70,22,-14,2.4,44,2.4));g.add(mesh(new THREE.CylinderGeometry(7,4,8,12),GLASSD,70,46,-14));g.add(mesh(new THREE.CylinderGeometry(8,8,1.6,12),WHITE,70,50.6,-14));
 for(let k=0;k<4;k++)jet(g,-42+k*28,22,Math.PI/2);
}
function jet(g,x,z,ry){const jg=new THREE.Group();jg.position.set(x,0,z);jg.rotation.y=ry;g.add(jg);const w=WHITE,trim=flatMat('#c8102e');
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(2.6,24,6,12),w);body.rotation.z=Math.PI/2;body.position.y=4;jg.add(body);
 const wing=new THREE.Shape();wing.moveTo(-4,0);wing.lineTo(4,0);wing.lineTo(-3,16);wing.lineTo(-7,16);wing.lineTo(-4,0);
 for(const sg of [1,-1]){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(wing,{depth:.6,bevelEnabled:false}),w);m.rotation.x=sg*Math.PI/2;m.position.set(0,3.4,0);jg.add(m);}
 const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(6,0);fin.lineTo(4,8);fin.lineTo(1,8);const f=new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{depth:.6,bevelEnabled:false}),trim);f.position.set(9,5.4,-.3);jg.add(f);}

// ---------- trees: gums everywhere, big figs in the parks, jacarandas flowering purple (it's late spring), Norfolk
// pines along the beaches and a few palms ----------
const trees=[],palms=[],pines=[];
function tree(x,z,s=1,y=0,kind='gum'){trees.push({x,z,s,y,kind});}
function palm(x,z,s=1,y=0){palms.push({x,z,s,y});}
function pine(x,z,s=1,y=0){pines.push({x,z,s,y});}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const COL={gum:['#7f9a5a','#6f8f52','#8aa262','#748f5c','#93a86c'],fig:['#3f6a32','#477538','#3a6230'],jac:['#9a7ad8','#a184e0','#8f6fcf','#b29ae6']};
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),Math.max(1,trees.length)),trunk=new THREE.InstancedMesh(trunkG,flatMat('#cfc4b4'),Math.max(1,trees.length));
 const m=new THREE.Matrix4(),c=new THREE.Color();crown.count=trunk.count=trees.length;
 trees.forEach((t,i)=>{const big=t.kind==='fig'?1.7:1,s=t.s*rr(5,7.5)*big,sq=t.kind==='gum'?rr(.7,1.05):rr(.75,.9);
  m.compose(new THREE.Vector3(t.x,t.y+s*1.25+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s*(t.kind==='gum'?rr(.8,1.1):1.1),s*sq,s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(COL[t.kind])).offsetHSL(0,0,rr(-.04,.04)));
  m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.5,s*1.4,s*.5));trunk.setMatrixAt(i,m);});
 const fronds=[];for(let i=0;i<8;i++){const f=new THREE.ConeGeometry(.9,7,4);f.translate(0,3.5,0);f.rotateZ(-1.95);f.rotateY(i*Math.PI*2/8);f.scale(1,.5,1);fronds.push(f.toNonIndexed());}
 const pc=new THREE.InstancedMesh(mergeGeometries(fronds),new THREE.MeshStandardMaterial({color:'#4f9a3c',roughness:.8,flatShading:true}),Math.max(1,palms.length)),pt=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.55,1,6),flatMat('#9c7a52'),Math.max(1,palms.length));
 pc.count=pt.count=palms.length;
 palms.forEach((p,i)=>{const h=p.s*rr(12,16);m.compose(new THREE.Vector3(p.x,p.y+h,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(p.s*1.3,p.s*1.3,p.s*1.3));pc.setMatrixAt(i,m);pc.setColorAt(i,c.set(pick(['#4f9a3c','#5aa844','#468a36'])));m.compose(new THREE.Vector3(p.x,p.y+h/2,p.z),new THREE.Quaternion(),new THREE.Vector3(p.s,h,p.s));pt.setMatrixAt(i,m);});
 // Norfolk pines: a tall straight trunk with flat tiers of dark branches
 const tiers=[];for(let k=0;k<6;k++){const r=1.7-k*.24;const t=new THREE.CylinderGeometry(r*.25,r,0.9,7);t.translate(0,3+k*1.5,0);tiers.push(t.toNonIndexed());}
 const tierG=mergeGeometries(tiers);
 const nc=new THREE.InstancedMesh(tierG,new THREE.MeshStandardMaterial({color:'#2f5a34',roughness:.9,flatShading:true}),Math.max(1,pines.length)),nt=new THREE.InstancedMesh(new THREE.CylinderGeometry(.15,.3,1,6),flatMat('#7a5a40'),Math.max(1,pines.length));
 nc.count=nt.count=pines.length;
 pines.forEach((p,i)=>{const s=p.s*rr(3.4,4.2);m.compose(new THREE.Vector3(p.x,p.y,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s,s));nc.setMatrixAt(i,m);m.compose(new THREE.Vector3(p.x,p.y+s*6,p.z),new THREE.Quaternion(),new THREE.Vector3(s*.8,s*12,s*.8));nt.setMatrixAt(i,m);});
 for(const o of [crown,trunk,pc,pt,nc,nt]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}

// ---------- the road network ----------
// Each road is a world-space polyline. kind: exp (expressway), art (main road), st (street), dirt (unpaved lane).
const roads=[];
const ROADW={exp:24,art:17,st:10,dirt:8};
const SIDE={exp:3,art:4,st:2.4,dirt:0};
function addRoad(pts,kind,o={}){roads.push({pts,kind,w:o.w||ROADW[kind],bridge:o.bridge||null,name:o.name||'',cars:o.cars??(kind!=='st'&&kind!=='dirt')});}
const mapRoad=(pts,kind,o={})=>addRoad(chaikin(pts,o.smooth??3,false).map(W),kind,o);
// main roads, laid along the real ones
function mainRoads(){
 // the Harbour Bridge (its deck is drawn by buildBridges with the arch built round it) and the Bradfield Highway
 // off it: south into the CBD as York Street, north up the Warringah Freeway
 mapRoad([[812,452],[810,420],[806,384],[768,262],[762,236],[756,206]],'exp',{bridge:{h:20,custom:true,ramp:30},name:'bridge',smooth:1});
 mapRoad([[756,206],[748,140],[730,40],[712,-120]],'exp',{name:'warringah'});
 mapRoad([[812,452],[818,560],[828,700],[836,760]],'art',{name:'george'});
 // the Western Distributor over the Anzac Bridge to Pyrmont and the CBD
 mapRoad([[-120,486],[250,478],[392,472]],'exp',{name:'victoria'});
 mapRoad([[392,472],[442,470],[492,468]],'exp',{bridge:{h:12,pylon:.5},name:'anzac',smooth:1});
 mapRoad([[492,468],[600,470],[700,474],[812,470]],'exp',{name:'western'});
 // Southern Cross Drive from the CBD past Moore Park to the airport
 mapRoad([[880,720],[960,820],[1010,940],[1030,1030],[1044,1050]],'exp',{name:'eastern'});
 // Oxford Street to Bondi Junction, Bondi Road down to the beach and Campbell Parade along it
 mapRoad([[930,706],[1060,742],[1220,780],[1380,790],[1480,780],[1580,770],[coastX(760)-36,760]],'art',{name:'oxford'});
 {const c=[];for(let y=680;y<=846;y+=14)c.push([coastX(y)-40-20*bump(y,766,60),y]);mapRoad(c,'art',{name:'campbell',smooth:1});}
 // William Street up to Kings Cross, New South Head Road round the bays to Watsons Bay
 mapRoad([[944,560],[1060,544],[1170,526]],'art',{name:'william'});
 mapRoad([[1170,526],[1300,486],[1400,500],[1500,494],[1590,446],[1622,380],[1652,330]],'art',{name:'nshr'});
 // Parramatta Road and King Street through Newtown
 mapRoad([[-120,700],[300,690],[600,682],[760,700]],'art',{name:'parramatta'});
 mapRoad([[640,712],[540,800],[470,880],[420,980],[380,1220]],'art',{name:'kingst'});
 // the north shore: Military Road across to the Spit Bridge and on to Manly
 mapRoad([[760,170],[960,168],[1160,152],[1300,146],[1432,144]],'art',{name:'military'});
 mapRoad([[1432,144],[1470,144],[1508,146]],'art',{bridge:{h:4},name:'spit',smooth:1});
 mapRoad([[1508,146],[1580,160],[1640,186],[1680,214]],'art',{name:'manly-rd'});
 mapRoad([[756,206],[600,120],[400,60],[-120,-20]],'art',{name:'pacific'});
 // General Holmes Drive along Botany Bay
 mapRoad([[620,1080],[860,1050],[1200,1040],[1500,1060],[1800,1100]],'art',{name:'holmes'});
}
// streets: each district gets its own warped grid, clipped to the district
function districtStreets(){
 for(const [name,D] of Object.entries(DIST)){
  const o=W(D.c),a=D.ang*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const P=(u,v)=>[o[0]+u*c+v*s,o[1]-u*s+v*c];
  const ok=(p)=>{const m=gm(p[0],p[1]);if(!inFrame(m,140))return false;const z=zoneOf(m);return (STREET_GROUP[z]||z)===name&&!plots.some(q=>p[0]>q.x0-4&&p[0]<q.x1+4&&p[1]>q.z0-4&&p[1]<q.z1+4);};
  const R=1600,step=5;const kind=name.startsWith('main')?'st':'st';
  for(const dir of [0,1]){
   const sp=D.sp[dir],other=D.sp[1-dir];
   for(let i=-Math.ceil(R/sp);i<=Math.ceil(R/sp);i++){
    const ph=rnd()*9,amp=D.warp*rr(.4,1.2),L=rr(90,180);
    let run=[];const flushRun=()=>{if(run.length>2){// break into blocks and drop a few
      let chunk=[];const n=Math.max(1,Math.round(other/step));
      for(let k=0;k<run.length;k++){chunk.push(run[k]);if(chunk.length>=n||k===run.length-1){if(rnd()>D.gaps&&chunk.length>1)addStreet(chunk,name);chunk=[run[k]];}}
     }run=[];};
    for(let v=-R;v<=R;v+=step){
     const u=i*sp+amp*Math.sin(v/L+ph)+(name==='grove'?14*Math.sin(v/260+i):0);
     const p=dir?P(v,u):P(u,v);
     if(ok(p))run.push(p);else flushRun();
    }
    flushRun();
   }
  }
 }
}
// join consecutive chunks back into longer streets where they touch
const streetPieces=[];
function addStreet(pts,district){
 const last=streetPieces[streetPieces.length-1];
 if(last&&last.d===district&&Math.hypot(last.pts.at(-1)[0]-pts[0][0],last.pts.at(-1)[1]-pts[0][1])<.01)last.pts.push(...pts.slice(1));
 else streetPieces.push({pts:[...pts],d:district});
}
function finishStreets(){
 for(const s of streetPieces){
  const w=s.d==='cbd'?11:s.d==='shore'?8:s.d==='rocks'?7:9;
  addRoad(s.pts,'st',{w,cars:false});
  s.road=roads.at(-1);
 }
}

// ---------- occupancy: what ground is already taken (water, roads, plots, buildings) ----------
const OC={res:2};
function initOcc(){
 OC.w=Math.ceil((WB.x1-WB.x0)/OC.res);OC.h=Math.ceil((WB.z1-WB.z0)/OC.res);OC.a=new Uint8Array(OC.w*OC.h);
 // land/water from the zone function, per cell
 for(let j=0;j<OC.h;j++)for(let i=0;i<OC.w;i++){const x=WB.x0+(i+.5)*OC.res,z=WB.z0+(j+.5)*OC.res;const m=gm(x,z);if(!inFrame(m,220)){OC.a[j*OC.w+i]=1;continue;}if(isWater(m))OC.a[j*OC.w+i]=1;}
 // roads, painted on a mask canvas then copied in
 const c=document.createElement('canvas');c.width=OC.w;c.height=OC.h;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineCap='round';g.lineJoin='round';
 for(const r of roads){g.lineWidth=(r.w+2*SIDE[r.kind]+1)/OC.res;g.beginPath();r.pts.forEach(([x,z],i)=>{const X=(x-WB.x0)/OC.res,Z=(z-WB.z0)/OC.res;i?g.lineTo(X,Z):g.moveTo(X,Z);});g.stroke();}
 g.fillStyle='#fff';for(const p of plots)g.fillRect((p.x0-6-WB.x0)/OC.res,(p.z0-6-WB.z0)/OC.res,(p.x1-p.x0+12)/OC.res,(p.z1-p.z0+12)/OC.res);
 const d=g.getImageData(0,0,OC.w,OC.h).data;for(let i=0;i<OC.w*OC.h;i++)if(d[i*4]>40)OC.a[i]=1;
}
const occ=(x,z)=>{const i=Math.floor((x-WB.x0)/OC.res),j=Math.floor((z-WB.z0)/OC.res);if(i<0||j<0||i>=OC.w||j>=OC.h)return 1;return OC.a[j*OC.w+i];};
function rectCells(cx,cz,w,d,ang,fn){const c=Math.cos(ang),s=Math.sin(ang);for(let u=-w/2;u<=w/2+.01;u+=Math.min(OC.res,w/2))for(let v=-d/2;v<=d/2+.01;v+=Math.min(OC.res,d/2)){if(fn(cx+u*c+v*s,cz-u*s+v*c))return true;}return false;}
const rectFree=(cx,cz,w,d,ang)=>!rectCells(cx,cz,w,d,ang,(x,z)=>occ(x,z));
const rectTake=(cx,cz,w,d,ang)=>rectCells(cx,cz,w,d,ang,(x,z)=>{const i=Math.floor((x-WB.x0)/OC.res),j=Math.floor((z-WB.z0)/OC.res);if(i>=0&&j>=0&&i<OC.w&&j<OC.h)OC.a[j*OC.w+i]=1;return false;});


// ---------- the ground painting ----------
const CW=8192,cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0);
const cx=x=>(x-WB.x0)*cs,cz=z=>(z-WB.z0)*cs;
let groundCanvas;
function mapPath(g,pts,close=true){g.beginPath();pts.forEach(([mx,my],i)=>{const w=m2w(mx,my);i?g.lineTo(cx(w.x),cz(w.z)):g.moveTo(cx(w.x),cz(w.z));});if(close)g.closePath();}
function worldPath(g,pts){g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));}
function worldRectRot(g,x,z,w,d,ang){g.save();g.translate(cx(x),cz(z));g.rotate(-ang);g.fillRect(-w/2*cs,-d/2*cs,w*cs,d*cs);g.restore();}
function mapEllipse(g,p,pad=0){const pts=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2;pts.push([p.x+Math.cos(a)*(p.rx+pad),p.y+Math.sin(a)*(p.ry+pad)]);}mapPath(g,pts);}
const LAND_COL='#e4dbc6';
const BUSH=[ell(1730,236,44,30),ell(1660,330,30,26),ell(1352,282,34,20),ell(1470,90,30,60),ell(1440,236,22,22)];// North Head, South Head, Bradleys Head, the Middle Harbour bushland
const PARKS=[[[1000,300],[1152,300],[1152,590],[1000,590]],[[902,566],[952,566],[952,706],[902,706]],[[1100,812],[1390,812],[1390,1030],[1100,1030]]];
const oceanPoly=()=>{const p=[];for(let y=-400;y<=1300;y+=8)p.push([coastX(y),y]);return [...p,[2700,1300],[2700,-400]];};
const botanyPoly=()=>{const p=[];for(let x=480;x<=2700;x+=10)p.push([x,botY(x)]);return [...p,[2700,1600],[480,1600]];};
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d');
 g.fillStyle=LAND_COL;g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<9000;i++){const mx=rr(-100,2200),my=rr(-100,1300);const w=m2w(mx,my);g.fillStyle=`rgba(${pick(['160,170,120','200,190,160','235,228,210','140,160,105'])},${rr(.03,.08)})`;g.beginPath();g.ellipse(cx(w.x),cz(w.z),rr(6,30)*cs,rr(4,18)*cs,rnd()*3,0,7);g.fill();}
 for(let i=0;i<50000;i++){g.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?250:130},${rnd()<.5?240:100},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 // the bushland on the headlands and round Middle Harbour, and the parks
 g.save();for(const p of BUSH){g.fillStyle='#93a86a';mapPath(g,p);g.fill();}
 for(const p of PARKS){g.fillStyle='#a9c47c';mapPath(g,chaikin(p,2));g.fill();}g.restore();
 // the water: the harbour a clear deep blue, the Pacific deeper, Botany Bay greener
 const water=(poly,c0,c1,mx0,my0,mx1,my1)=>{const a=m2w(mx0,my0),b=m2w(mx1,my1);const gr=g.createLinearGradient(cx(a.x),cz(a.z),cx(b.x),cz(b.z));gr.addColorStop(0,c0);gr.addColorStop(1,c1);g.fillStyle=gr;mapPath(g,poly);g.fill();};
 g.strokeStyle='#efe4cc';g.lineWidth=7*cs;mapPath(g,HARBOUR);g.stroke();
 water(oceanPoly(),'#2a8cc0','#155c98',1700,600,2200,600);
 water(botanyPoly(),'#3a9cb8','#2a7aa6',800,1050,800,1250);
 water(HARBOUR,'#2f8fbf','#2a7db0',0,300,1800,300);
 // shallows round every shore, then the sandstone seawalls
 g.save();mapPath(g,HARBOUR);mapPath(g,oceanPoly());mapPath(g,botanyPoly());g.clip();
 for(const [w,a] of [[34,.22],[18,.3],[8,.35]]){g.strokeStyle=`rgba(140,220,226,${a})`;g.lineWidth=w*cs;mapPath(g,HARBOUR);g.stroke();
  const coast=[];for(let y=-400;y<=1300;y+=8)coast.push([coastX(y),y]);mapPath(g,coast,false);g.stroke();
  const bl=[];for(let x=480;x<=2700;x+=10)bl.push([x,botY(x)]);mapPath(g,bl,false);g.stroke();}
 for(let i=0;i<6000;i++){const mx=rr(-100,2200),my=rr(-100,1300);if(landAt({x:mx,y:my}))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.04,.14)})`;g.fillRect(cx(w.x),cz(w.z),rr(4,14)*cs,1*cs);}
 g.restore();
 // islands and the airport's runways, back on top of the water
 for(const [,p] of ISLANDS){g.fillStyle='#efe4cc';mapPath(g,p);g.fill();g.fillStyle='#a9c47c';g.save();mapPath(g,p);g.clip();g.fillRect(0,0,c.width,c.height);g.restore();}
 g.strokeStyle='#d8d2c4';g.lineWidth=4*cs;mapPath(g,AIRPORT_LAND);g.stroke();g.fillStyle='#c9cbb8';mapPath(g,AIRPORT_LAND);g.fill();
}
function paintCoast(){
 const g=groundCanvas.getContext('2d');
 // Bondi's crescent and Manly's long beach: pale gold sand
 const band=(y0,y1,inner)=>{const p=[];for(let y=y0;y<=y1;y+=6)p.push([inner(y),y]);for(let y=y1;y>=y0;y-=6)p.push([coastX(y)+3,y]);return p;};
 g.fillStyle='#f3e4bd';mapPath(g,band(692,838,y=>coastX(y)-30-16*bump(y,766,60)));g.fill();mapPath(g,band(40,268,y=>coastX(y)-20));g.fill();
 // sandstone cliffs everywhere else on the ocean coast
 g.save();g.strokeStyle='#c7ae82';g.lineWidth=7*cs;const cl=[];for(let y=296;y<=1090;y+=6)cl.push([coastX(y)-2,y]);mapPath(g,cl,false);g.stroke();g.restore();
 g.fillStyle='#f3e4bd';mapPath(g,band(692,838,y=>coastX(y)-30-16*bump(y,766,60)));g.fill();
 // surf rolling onto the sand
 g.save();mapPath(g,oceanPoly());g.clip();
 for(let k=0;k<5;k++){g.strokeStyle=`rgba(255,255,255,${[.85,.55,.36,.24,.14][k]})`;g.lineWidth=[2.4,1.8,1.5,1.3,1.1][k]*cs;const line=[];for(let y=-400;y<=1070;y+=8)line.push([coastX(y)+3+k*8+3*Math.sin(y/(15+k*3)+k),y]);mapPath(g,line,false);g.stroke();}
 g.strokeStyle='rgba(150,235,232,.45)';g.lineWidth=22*cs;const sh=[];for(let y=-400;y<=1070;y+=8)sh.push([coastX(y)+8,y]);mapPath(g,sh,false);g.stroke();
 g.restore();
 for(let i=0;i<1400;i++){const mx=rr(1720,2400),my=rr(-200,1300);if(landAt({x:mx,y:my})||mx<coastX(my)+30)continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.12,.3)})`;g.fillRect(cx(w.x),cz(w.z),rr(6,18)*cs,1.2*cs);}
}
function paintRoads(){
 const g=groundCanvas.getContext('2d');g.lineCap='round';g.lineJoin='round';
 const order=['dirt','st','art','exp'];
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;if(SIDE[k]){g.strokeStyle=k==='st'?'#ece4d6':'#f1ebdf';g.lineWidth=(r.w+SIDE[k]*2)*cs;worldPath(g,r.pts);g.stroke();}}
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;g.strokeStyle=k==='st'?'#8b8d91':'#5f6268';g.lineWidth=r.w*cs;worldPath(g,r.pts);g.stroke();}
 for(const r of roads){if(r.bridge||r.kind==='st'||r.kind==='dirt')continue;
  if(r.kind==='exp'){g.strokeStyle='#cfd1cf';g.lineWidth=1.8*cs;worldPath(g,r.pts);g.stroke();g.strokeStyle='#f4f1ea';g.setLineDash([5*cs,7*cs]);for(const off of [-6,6]){g.lineWidth=.7*cs;worldPath(g,offsetLine(r.pts,off));g.stroke();}g.setLineDash([]);}
  else{g.strokeStyle='#f3d36b';g.lineWidth=.9*cs;g.setLineDash([7*cs,7*cs]);worldPath(g,r.pts);g.stroke();g.setLineDash([]);}
 }
}
function offsetLine(pts,off){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [p[0]-dz/L*off,p[1]+dx/L*off];});}
function paintPlots(){
 const g=groundCanvas.getContext('2d');
 for(const p of plots){g.fillStyle='#efe8da';g.fillRect(cx(p.x0-3),cz(p.z0-3),(p.x1-p.x0+6)*cs,(p.z1-p.z0+6)*cs);g.fillStyle=p.surface;g.fillRect(cx(p.x0),cz(p.z0),(p.x1-p.x0)*cs,(p.z1-p.z0)*cs);}
 // the airport's two runways out into the bay, and the taxiway along the shore
 for(const x of [988,1112]){const a=W([x,1062]),b=W([x,1300]);g.save();g.strokeStyle='#4b4e57';g.lineWidth=20*cs;worldPath(g,[a,b]);g.stroke();
  g.strokeStyle='#f4f1ea';g.lineWidth=1.2*cs;g.setLineDash([10*cs,10*cs]);worldPath(g,[a,b]);g.stroke();g.setLineDash([]);g.restore();}
 {const a=W([910,1060]),b=W([1170,1060]);g.strokeStyle='#5a5d64';g.lineWidth=12*cs;worldPath(g,[a,b]);g.stroke();}
}
// ---------- the generic city ----------
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
let LRECTS=[];
function landmarkRects(){const rects=[];for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);rects.push(screenRect(b));}return rects;}
// would a building this tall here hide a landmark? returns the tallest height that doesn't
function maxHeight(x,z,r,h){
 for(let k=0;k<8&&h>6;k++){
  const top=w2m(x,h,z),foot=gm(x,z);
  if(!LRECTS.some(L=>top.x+r>L.x0-8&&top.x-r<L.x1+8&&top.y<L.y1&&foot.y>L.foot.y+4&&foot.y-r>L.y0-40))return h;
  h*=.62;
 }
 return Math.min(h,8);
}
const PAL={
 terrace:['#efe2c8','#e6d2b0','#d9c4a4','#c9d6c8','#e9d6cc','#d8cfe0','#f2ead8','#b65a45','#c46a4f','#e2c9a0','#cfdcd8','#f0d8b8'],
 tin:['#8f969a','#9aa0a0','#7d8a86','#a3a8a8','#6f7f7a','#9a4a3a'],
 brick:['#b8644a','#c47a5a','#a95a44','#d8c4a8','#ece2cc','#e8dcc8','#c9a27a'],
 tile:['#b5583c','#a94e36','#c26a48','#b8643f','#4a4e54'],
 flat:['#e6e1d8','#ddd8cf','#efeae1','#d4d8db','#e9e2d6'],
 tower:['#cfe3ea','#d6e8ee','#bcd6e0','#e2eef0','#c4dce4','#a9c4d2'],
 apt:['#f6f2ea','#efe8dc','#e9e4d8','#f2e8d4','#e8eef0','#f4ece2'],
 sand:['#e4c9a0','#dcbf92','#e9d2aa','#d8b888'],
};
// a row house: two storeys of a narrow Victorian terrace, a corrugated iron roof, the verandah's iron lace on the front
function terrace(x,z,w,d,ang,zone){
 let h=rr(7.5,9.5);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const c=Math.cos(ang),s=Math.sin(ang);
 obox(wallMat('terrace',pick(PAL.terrace)),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang,w,4.6);
 addGeo(rustMat(pick(PAL.tin)),GEO.gable,M4(x,h,z,ang+Math.PI/2,d+.6,rr(2,2.8),w+.3));
 obox(flatMat('#fbf8f2'),flatMat('#efe9de'),x+(d/2+.9)*s,3.6,z+(d/2+.9)*c,w*.94,.4,1.8,ang);
 if(rnd()<.18)tree(x+(d/2+5)*s+rr(-2,2),z+(d/2+5)*c,rr(.55,.75),0,rnd()<.15?'jac':'gum');
}
// a brick or rendered house under a terracotta roof, gums in the garden, sometimes a pool
function house(x,z,w,d,ang,zone){
 let h=rr(5,8);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const hw=w*.7,hd=d*.62;obox(wallMat('plain',pick(PAL.brick)),flatMat(pick(PAL.flat)),x,0,z,hw,h,hd,ang);
 addGeo(tileMat(pick(PAL.tile)),GEO.hip,M4(x,h,z,ang,hw+1.4,rr(2.6,3.8),hd+1.4));
 const c=Math.cos(ang),s=Math.sin(ang);
 if(rnd()<.22){const u=w*.3,v=d*.32;obox(new THREE.MeshStandardMaterial({color:'#4fc6e0',roughness:.08,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1:.08}),null,x+u*c+v*s,.1,z-u*s+v*c,w*.3,.4,d*.22,ang);}
 const n=zone==='shore'?2:1;for(let i=0;i<n;i++)if(rnd()<.85)tree(x+rr(-.6,.6)*w,z+rr(-.6,.6)*d,rr(.7,1.05),0,rnd()<.07?'jac':'gum');
}
// an apartment block: white or cream render, balconies, a flat roof (the eastern suburbs, Bondi, Manly)
function apartment(x,z,w,d,ang,zone){
 let h=zone==='bondi'||zone==='manly'?rr(8,20):rr(10,30);h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<5)return;
 obox(wallMat('plain',pick(PAL.apt)),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 obox(flatMat('#fbf8f2'),flatMat('#efe9de'),x,h,z,w+.6,1,d+.6,ang);
 if(rnd()<.25){const c=Math.cos(ang),s=Math.sin(ang);obox(flatMat('#d9dcdf'),flatMat('#c9cdd1'),x+rr(-.2,.2)*w*c,h+1,z-rr(-.2,.2)*w*s,rr(3,6),rr(2,3),rr(3,6),ang);}
}
// sandstone: the old CBD and The Rocks
function heritage(x,z,w,d,ang,zone){
 let h=zone==='rocks'?rr(9,16):rr(16,34);h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<5)return;
 obox(wallMat('sand',pick(PAL.sand)),flatMat('#cdb388'),x,0,z,w,h,d,ang);
 obox(flatMat('#d8bd8e'),flatMat('#cdb388'),x,h,z,w+.8,1.2,d+.8,ang);
 if(zone==='rocks'&&rnd()<.5)addGeo(rustMat(pick(PAL.tin)),GEO.gable,M4(x,h+1.2,z,ang+(w>d?0:Math.PI/2),Math.min(w,d)+.6,3,Math.max(w,d)+.6));
}
function warehouse(x,z,w,d,ang){
 let h=rr(9,18);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 obox(wallMat('plain',pick(['#b65a45','#a8503e','#c46a4f','#9a4a3a','#d8c4a8'])),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 obox(flatMat('#8a3f32'),flatMat('#cfc6b4'),x,h,z,w+.6,1,d+.6,ang);
}
function tower(x,z,w,d,ang,zone,o={}){
 let h=o.h||(zone==='cbd'?rr(70,190):zone==='nsyd'?rr(50,120):rr(40,80));
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<14)return heritage(x,z,w,d,ang,zone);
 const dark=rnd()<.12,col=dark?'#6f7f8c':pick(PAL.tower),wm=wallMat('glass',col),roof=flatMat(pick(PAL.flat));
 const c=Math.cos(ang),s=Math.sin(ang);
 obox(wallMat('sand','#dcc39a'),roof,x,0,z,w+3,7,d+3,ang);
 let top=7,tw=w,td=d;obox(wm,roof,x,top,z,tw,h-top,td,ang);top=h;
 if(h>100&&rnd()<.6){tw*=.74;td*=.74;const hh=rr(10,26);obox(wm,roof,x,top,z,tw,hh,td,ang);top+=hh;}
 if(rnd()<.4){obox(flatMat('#f1f4f5'),flatMat('#e2e6e8'),x,top,z,tw*.5,rr(4,8),td*.5,ang);top+=4;}
 if(top>150&&rnd()<.5)addGeo(flatMat('#d8dde4',{metalness:.6,roughness:.3}),GEO.cyl8,M4(x,top+10,z,0,.8,20,.8));
 if(NIGHT&&top>90)addGeo(glow('#ff3b3b',3),GEO.sphere,M4(x,top+1,z,0,1.2,1.2,1.2));
 if(o.crane){const y=flatMat('#f2b705');addGeo(y,GEO.boxg,M4(x+(w/2+6)*c,(top+20)/2,z-(w/2+6)*s,ang,2.4,top+20,2.4));addGeo(y,GEO.boxg,M4(x+(w/2+6)*c+Math.cos(ang+.7)*14,top+20,z-(w/2+6)*s-Math.sin(ang+.7)*14,ang+.7,46,1.6,1.6));}
}
const ZONE_LOT={
 terrace:{w:[4.6,6.4],d:[12,15],set:.6,gap:[0,.3],kind:'terrace'},
 inner:{w:[4.6,6.4],d:[12,15],set:.6,gap:[0,.5],kind:'inner'},
 cbd:{w:[20,30],d:[18,28],set:1.4,gap:[1,3],kind:'cbd'},
 rocks:{w:[9,15],d:[10,15],set:.8,gap:[.4,1.4],kind:'heritage'},
 pyrmont:{w:[16,26],d:[14,22],set:1.4,gap:[1,3],kind:'pyrmont'},
 east:{w:[16,24],d:[14,22],set:2,gap:[2,5],kind:'east'},
 bondi:{w:[12,20],d:[12,18],set:1.4,gap:[1,3],kind:'apt'},
 manly:{w:[10,16],d:[10,16],set:1.2,gap:[1,3],kind:'apt'},
 shore:{w:[13,18],d:[13,18],set:4,gap:[4,9],kind:'house'},
 south:{w:[11,15],d:[11,15],set:3,gap:[2,5],kind:'house'},
 nsyd:{w:[18,26],d:[18,24],set:2,gap:[2,5],kind:'tower'},
};
function placeBuilding(x,z,w,d,ang,zone){
 const L=ZONE_LOT[zone];if(!L)return;
 switch(L.kind){
  case 'terrace':return terrace(x,z,w,d,ang,zone);
  case 'inner':return rnd()<.08?warehouse(x,z,w*3,d,ang):terrace(x,z,w,d,ang,zone);
  case 'heritage':return heritage(x,z,w,d,ang,zone);
  case 'cbd':return rnd()<.62?tower(x,z,w,d,ang,zone,{crane:rnd()<.06}):heritage(x,z,w,d,ang,zone);
  case 'pyrmont':return rnd()<.55?warehouse(x,z,w,d,ang):apartment(x,z,w,d,ang,zone);
  case 'east':return rnd()<.6?apartment(x,z,w,d,ang,zone):house(x,z,w,d,ang,zone);
  case 'apt':return rnd()<.75?apartment(x,z,w,d,ang,zone):house(x,z,w,d,ang,zone);
  case 'house':return house(x,z,w,d,ang,zone);
  case 'tower':return rnd()<.6?tower(x,z,w,d,ang,zone):apartment(x,z,w,d,ang,zone);
 }
}
function buildCity(){
 LRECTS=landmarkRects();
 const zoneAt=(x,z)=>zoneOf(gm(x,z));
 for(const r of roads){
  if(r.bridge)continue;
  for(let i=0;i<r.pts.length-1;i++){
   const [ax,az]=r.pts[i],[bx2,bz]=r.pts[i+1],dx=bx2-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.5)continue;
   const ux=dx/len,uz=dz/len,ang=Math.atan2(-uz,ux);
   for(const side of [-1,1]){
    let t=rr(0,4);
    while(t<len){
     const px=ax+ux*t,pz=az+uz*t,zone=zoneAt(px,pz),L=ZONE_LOT[zone];
     if(!L){t+=6;continue;}
     const w=rr(...L.w),d=rr(...L.d),off=r.w/2+SIDE[r.kind]+L.set+d/2;
     const nx=-uz*side,nz=ux*side,bxx=px+ux*w/2+nx*off,bzz=pz+uz*w/2+nz*off;
     if(zoneAt(bxx,bzz)===zone&&inFrame(gm(bxx,bzz),90)&&rectFree(bxx,bzz,w+.8,d+.8,ang)){rectTake(bxx,bzz,w+.4,d+.4,ang);placeBuilding(bxx,bzz,w,d,side>0?ang+Math.PI:ang,zone);}
     t+=w+rr(...L.gap);
    }
   }
  }
 }
 for(let k=0;k<240000;k++){
  const mx=rr(-90,2090),my=rr(-90,1180);const zone=zoneOf({x:mx,y:my}),L=ZONE_LOT[zone];if(!L||zone==='hotels'&&rnd()<.5)continue;
  const D=DIST[zone],ang=(D?D.ang:0)*Math.PI/180+(rnd()<.15?rr(-.12,.12):0);
  const p=W([mx,my]);
  for(const f of [1,.75,.55]){const w=rr(...L.w)*f,d=rr(...L.d)*f;if(w<5||d<5)break;
   if(rectFree(p[0],p[1],w+1.2,d+1.2,ang)){rectTake(p[0],p[1],w+.6,d+.6,ang);placeBuilding(p[0],p[1],w,d,ang,zone);break;}}
 }
}
function buildBridges(){
 for(const r of roads){if(!r.bridge)continue;
  const B=r.bridge,pts=r.pts,n=pts.length;let total=0;const acc=[0];for(let i=1;i<n;i++){total+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc.push(total);}
  const ramp=B.ramp||Math.min(50,total*.2);const H=t=>B.h*smooth(0,ramp,t)*smooth(0,ramp,total-t);
  r.heightAt=H;r.acc=acc;
  const deck=flatMat('#5a5c62'),side=flatMat('#e4e0d8'),pier=flatMat('#cfcac0');const w=r.w;
  for(let i=0;i<n-1;i++){
   const [ax,az]=pts[i],[bx2,bz]=pts[i+1],dx=bx2-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.01)continue;const ang=Math.atan2(-dz,dx),mx=(ax+bx2)/2,mz=(az+bz)/2,h=H((acc[i]+acc[i+1])/2);
   const slope=Math.atan2(H(acc[i+1])-H(acc[i]),len);
   addGeo(deck,GEO.boxg,M4e(mx,h-.6,mz,0,ang,slope,len+.6,1.6,w));
   for(const sgn of [-1,1]){const ox=-Math.sin(ang)*0,oz=0;const nx=Math.sin(ang)*sgn*(w/2+.6),nz=Math.cos(ang)*sgn*(w/2+.6);addGeo(side,GEO.boxg,M4e(mx+nx,h+.6,mz+nz,0,ang,slope,len+.6,1.6,1));}
   // edge lines on the deck
   for(const sgn of [-1,1]){const nx=Math.sin(ang)*sgn*(w/2-1.4),nz=Math.cos(ang)*sgn*(w/2-1.4);addGeo(flatMat('#f1eee6'),GEO.boxg,M4e(mx+nx,h+.22,mz+nz,0,ang,slope,len,.06,.5));}
   if(r.kind==='exp')addGeo(flatMat('#d0cdc4'),GEO.boxg,M4e(mx,h+.5,mz,0,ang,slope,len,1,1));
  }
  // piers where the deck crosses water, and lamps along the parapet
  for(let t=8;t<total-4;t+=r.kind==='exp'?16:12){const p=pointAt(pts,acc,t),h=H(t);if(h<2)continue;const m=gm(p[0],p[1]);
   if(B.custom?!isWater(m):isWater(m)){addGeo(pier,GEO.cyl8,M4(p[0],(h-1)/2-1,p[1],0,2.2,h+1,2.2));}
  }
  for(let t=10;t<total-6;t+=22){const p=pointAt(pts,acc,t),q=pointAt(pts,acc,t+1),ang=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),h=H(t);
   for(const sgn of [-1,1]){const nx=Math.sin(ang)*sgn*(w/2+.6),nz=Math.cos(ang)*sgn*(w/2+.6);addGeo(flatMat('#9aa0a6'),GEO.cyl8,M4(p[0]+nx,h+4,p[1]+nz,0,.25,7,.25));
    const lamp=NIGHT?glow(r.name==='macarthur'||r.name==='venetian'?pick(['#c86bff','#4fd8ff','#ff5fb8']):'#ffcf7a',3):flatMat('#e8e4da');addGeo(lamp,GEO.boxg,M4(p[0]+nx*.92,h+7.6,p[1]+nz*.92,ang,2.2,.6,1));}}
  if(B.pylon){// the cable-stayed pylon in the middle with its fan of cables
   const t0=total*B.pylon,p=pointAt(pts,acc,t0),q=pointAt(pts,acc,t0+1),ang=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),h=H(t0),PH=58,c=Math.cos(ang),s=Math.sin(ang);
   const pm=flatMat('#eef0f0');
   for(const sgn of [-1,1]){const nx=s*sgn*(w/2+2),nz=c*sgn*(w/2+2);addGeo(pm,GEO.boxg,M4e(p[0]+nx*.5,h+PH/2,p[1]+nz*.5,0,ang,sgn*.08,3.2,PH,3.2));}
   addGeo(pm,GEO.boxg,M4(p[0],h+PH-2,p[1],ang,3,3,w+2));
   const cab=NIGHT?glow(pick(['#b06bff']),1.6):flatMat('#f4f4f4');
   for(const dir of [-1,1])for(let k=1;k<=7;k++){const d=k*10*dir,a=pointAt(pts,acc,t0+d);const top=[p[0],h+PH-3-k*1.6,p[1]],bot=[a[0],H(t0+d)+1,a[1]];
    const v=new THREE.Vector3(bot[0]-top[0],bot[1]-top[1],bot[2]-top[2]),L=v.length();const mid=new THREE.Vector3((top[0]+bot[0])/2,(top[1]+bot[1])/2,(top[2]+bot[2])/2);
    const q4=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());addGeo(cab,GEO.cyl8,new THREE.Matrix4().compose(mid,q4,new THREE.Vector3(.18,L,.18)));}
   if(NIGHT)for(const sgn of [-1,1]){const nx=s*sgn*(w/2+3.8),nz=c*sgn*(w/2+3.8);addGeo(glow('#c86bff',2.2),GEO.boxg,M4e(p[0]+nx*.5,h+PH/2,p[1]+nz*.5,0,ang,sgn*.08,.5,PH*.92,.5));}
  }
 }
}
function pointAt(pts,acc,t){t=Math.max(0,Math.min(acc.at(-1),t));let i=1;while(i<acc.length-1&&acc[i]<t)i++;const f=(t-acc[i-1])/((acc[i]-acc[i-1])||1);return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f];}
// special buildings that make the skyline read as Miami
// ---------- special buildings and the life on the water ----------
function buildIcons(){
 const place=(mp,fn,fw=30,fd=30,ang=0)=>{const p=W(mp);rectTake(p[0],p[1],fw,fd,ang);fn(p[0],p[1]);};
 // Sydney Tower: the gold turret on its shaft over the CBD
 place([905,694],(x,z)=>{addGeo(flatMat('#d8d2c4'),GEO.cyl,M4(x,4,z,0,10,8,10));for(let k=0;k<8;k++){const a=k/8*Math.PI*2;addGeo(flatMat('#9aa0a6'),GEO.cyl8,M4(x+Math.cos(a)*3.4,90,z+Math.sin(a)*3.4,0,.35,170,.35));}
  addGeo(flatMat('#e4e2dc'),GEO.cyl,M4(x,90,z,0,2.4,170,2.4));
  addGeo(flatMat('#d9a441',{metalness:.5,roughness:.3}),new THREE.CylinderGeometry(9,7,14,24),M4(x,178,z));addGeo(GLASSD,new THREE.CylinderGeometry(9.2,9.2,3,24),M4(x,180,z));
  addGeo(flatMat('#d9a441',{metalness:.5,roughness:.3}),new THREE.CylinderGeometry(4,9,4,24),M4(x,187,z));addGeo(flatMat('#cfd3d8'),GEO.cyl8,M4(x,200,z,0,.6,24,.6));},16,16);
 // St Mary's Cathedral: sandstone Gothic with its twin spires, across from Hyde Park
 place([972,612],(x,z)=>{const st=wallMat('sand','#dcc092');obox(st,flatMat('#7d8a86'),x,0,z,14,16,46,YAW);addGeo(rustMat('#7d8a86'),GEO.gable,M4(x,16,z,YAW+Math.PI/2,46,8,14.4));
  for(const sx of [-4.6,4.6]){const c=Math.cos(YAW),s=Math.sin(YAW),px=x+sx*c+20*s,pz=z-sx*s+20*c;obox(st,st,px,0,pz,6,30,6,YAW);addGeo(flatMat('#d0b282'),new THREE.ConeGeometry(4,16,4),M4(px,38,pz,YAW+Math.PI/4));}},22,52,YAW);
 // the Town Hall's clock tower on George Street
 place([828,640],(x,z)=>{const st=wallMat('sand','#e2c69a');obox(st,flatMat('#cdb388'),x,0,z,22,14,18,0);obox(st,flatMat('#cdb388'),x,14,z+4,7,20,7,0);addGeo(flatMat('#cfa95a',{metalness:.4}),GEO.dome,M4(x,34,z+4,0,4,5,4));addGeo(WHITE,GEO.cyl,M4(x,26,z+7.6,0,2,.4,2).multiply(new THREE.Matrix4().makeRotationX(Math.PI/2)));},26,22);
 // Fort Denison's round sandstone tower on its island
 place([1088,328],(x,z)=>{addGeo(flatMat('#d9be8e'),GEO.cyl,M4(x,4,z,0,5,8,5));addGeo(flatMat('#cdb388'),GEO.cyl,M4(x,8.6,z,0,5.6,1.2,5.6));obox(flatMat('#d9be8e'),flatMat('#9aa0a0'),x+7,0,z,8,4,5,YAW);},18,10);
 // the red and white Hornby Lighthouse at South Head
 place([1664,304],(x,z)=>{for(let k=0;k<4;k++)addGeo(flatMat(k%2?'#c8102e':'#f6f6f2'),GEO.cyl,M4(x,1.8+k*3.6,z,0,2.2-k*.2,3.6,2.2-k*.2));addGeo(GLASSD,GEO.cyl,M4(x,16,z,0,1.6,2,1.6));addGeo(flatMat('#c8102e'),new THREE.ConeGeometry(2,2.4,12),M4(x,18.2,z));},8,8);
 // Barangaroo's tower over the western harbour
 place([706,452],(x,z)=>{obox(wallMat('glass','#cfe2e8'),flatMat('#e2e6e8'),x,0,z,20,120,18,.3);obox(flatMat('#eef2f4'),flatMat('#eef2f4'),x,120,z,12,8,10,.3);},24,22,.3);
}
function sail(x,z,ry,s=1){const p=[x,z];addGeo(WHITE,new THREE.CapsuleGeometry(1.2,6,3,6).rotateX(Math.PI/2).scale(1,.45,1),M4(p[0],.4,p[1],ry,s,s,s));
 const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(5.6,0);sh.lineTo(0,13);addGeo(flatMat('#fdfcf7',{side:THREE.DoubleSide}),new THREE.ShapeGeometry(sh),M4(p[0],1,p[1],ry,s,s,s));}
function buildWaterLife(){
 const g=groundCanvas.getContext('2d');
 const wake=(x,z,ry,len,w=1.1)=>{g.save();g.translate(cx(x),cz(z));g.rotate(-ry);g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=w*cs;g.beginPath();g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,-len*.22*cs);g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,len*.22*cs);g.stroke();g.restore();};
 const harbour=m=>inPoly(m,HARBOUR)&&!landAt(m);
 // ferries out on the harbour: to Manly, Taronga and up the river
 const fg=new THREE.Group();scene.add(fg);
 for(const [mx,my,dir] of [[1060,360,0],[1300,330,.1],[1500,300,-.15],[700,350,Math.PI],[400,385,Math.PI]]){const p=W([mx,my]);if(!harbour({x:mx,y:my}))continue;ferry(fg,p[0],p[1],dir+YAW*0,1.1);wake(p[0],p[1],dir,46,1.6);}
 fg.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
 // yachts under sail: the harbour is full of them on a spring weekend
 for(let i=0;i<70;i++){const mx=rr(900,1640),my=rr(290,460),m={x:mx,y:my};if(!harbour(m)||isWater(m,14)===false)continue;if(!isWater({x:mx,y:my},14))continue;const p=W([mx,my]),ry=rnd()*6;sail(p[0],p[1],ry,rr(1,1.4));if(rnd()<.5)wake(p[0],p[1],ry,18,.8);}
 for(let i=0;i<16;i++){const mx=rr(80,700),my=rr(330,440),m={x:mx,y:my};if(!harbour(m)||!isWater(m,12))continue;const p=W([mx,my]);sail(p[0],p[1],rnd()*6,1.1);}
 // moored boats in the bays
 for(let i=0;i<260;i++){const mx=rr(1100,1620),my=rr(200,470),m={x:mx,y:my};if(isWater(m,4)&&!isWater(m,18)){const p=W([mx,my]);addGeo(WHITE,new THREE.CapsuleGeometry(1.3,6,3,6).rotateX(Math.PI/2).scale(1,.45,1),M4(p[0],.4,p[1],rnd()*3,rr(.9,1.3),rr(.9,1.3),rr(.9,1.3)));}}
 // a cruise ship tied up at the Overseas Passenger Terminal on the west side of Circular Quay
 {const a=W([856,386]),b=W([878,430]);const ang=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),c=Math.cos(ang),s=Math.sin(ang),mid=[(a[0]+b[0])/2+s*8,(a[1]+b[1])/2+c*8];
  const at=(u,v)=>[mid[0]+u*c+v*s,mid[1]-u*s+v*c];
  const hull=new THREE.Shape();hull.moveTo(-40,-8);hull.lineTo(30,-8);hull.quadraticCurveTo(44,-4,48,0);hull.quadraticCurveTo(44,4,30,8);hull.lineTo(-40,8);hull.lineTo(-40,-8);
  const hg=new THREE.ExtrudeGeometry(hull,{depth:8,bevelEnabled:false});hg.rotateX(-Math.PI/2);addGeo(WHITE,hg,M4(mid[0],-2,mid[1],ang));
  addGeo(flatMat('#1f3a6a'),GEO.boxg,M4(mid[0],-1,mid[1],ang,88,1.4,16.4));
  for(let k=0;k<5;k++){const q=at(-4-k*1.6,0);obox(wallMat('glass','#f4fbfb'),flatMat('#f6f6f2'),q[0],6+k*3.4,q[1],70-k*9,3.4,15-k*1.2,ang);}
  const f=at(-22,0);addGeo(flatMat('#c8102e'),GEO.boxg,M4(f[0],27,f[1],ang,8,7,5));}
 // a container ship out in Botany Bay and the pelicans' trawlers off the fish market are in their landmarks
 // surfers waiting out the back at Bondi and Manly
 for(let i=0;i<40;i++){const my=rnd()<.6?rr(700,830):rr(60,260),mx=coastX(my)+rr(14,40),p=W([mx,my]);addGeo(flatMat(pick(['#1a1a1e','#f2c230','#ffffff'])),GEO.boxg,M4(p[0],.3,p[1],rnd()*3,1,.3,3.2));addGeo(flatMat('#1a1a1e'),GEO.sphere,M4(p[0],1,p[1],0,.6,.8,.6));}
}
function buildBeach(){
 // towels, umbrellas and people on the sand at Bondi and Manly
 for(let i=0;i<360;i++){const bondi=rnd()<.65,my=bondi?rr(698,834):rr(46,262),inner=bondi?coastX(my)-28-16*bump(my,766,60):coastX(my)-18,mx=rr(inner+2,coastX(my)-3),m={x:mx,y:my};if(!landAt(m))continue;const w=W([mx,my]);if(occ(w[0],w[1])&&rnd()<.6)continue;
  if(rnd()<.45){addGeo(flatMat(pick(['#e8402a','#f2c230','#2f7fb8','#ffffff','#3fbf8a','#f08aa8'])),new THREE.ConeGeometry(2.6,1,8),M4(w[0],3.6,w[1]));addGeo(WHITE,GEO.cyl8,M4(w[0],1.8,w[1],0,.15,3.6,.15));}
  else addGeo(flatMat(pick(['#e8402a','#f2c230','#2f7fb8','#ffffff','#3fbf8a','#f08aa8','#9a7ad8'])),GEO.boxg,M4(w[0],.15,w[1],YAW+rr(-.3,.3),1.6,.2,3.4));}
 // Norfolk pines along Manly's beachfront and a few on Campbell Parade
 for(let y=44;y<=262;y+=7){const p=W([coastX(y)-24,y]);if(!occ(p[0],p[1])||rnd()<.6)pine(p[0],p[1],rr(.9,1.1));}
 for(let y=690;y<=840;y+=18){const p=W([coastX(y)-36-20*bump(y,766,60),y]);pine(p[0],p[1],rr(.8,1));}
 // the parks: big figs and gums, jacarandas in flower, palms along the Domain's paths
 for(let i=0;i<1800;i++){const mx=rr(-90,2090),my=rr(-90,1180),m={x:mx,y:my};if(zoneOf(m)!=='park')continue;const w=W([mx,my]);if(occ(w[0],w[1]))continue;const r=rnd();tree(w[0],w[1],rr(.8,1.15),0,r<.35?'fig':r<.45?'jac':'gum');}
 // gums along the north shore streets and in the bush, street trees in the terraces
 for(const s of streetPieces){if(!['shore','east','terrace','inner','south'].includes(s.d))continue;const every=s.d==='shore'?4:9;for(let i=0;i<s.pts.length;i+=every){if(rnd()<.4)continue;const [x,z]=s.pts[i];const px=x+rr(-7,7),pz=z+rr(-7,7);if(!occ(px,pz))tree(px,pz,rr(.7,1),0,rnd()<.1?'jac':'gum');}}
 for(let i=0;i<3000;i++){const mx=rr(-90,2090),my=rr(-90,1180),m={x:mx,y:my};const z=zoneOf(m);if(z!=='shore'&&z!=='south')continue;const w=W([mx,my]);if(occ(w[0],w[1]))continue;tree(w[0],w[1],rr(.8,1.1),0,rnd()<.06?'jac':'gum');}
 // palms on the Opera House forecourt walk and along Campbell Parade
 for(let k=0;k<10;k++){const p=W([1030+k*7,440+k*4]);palm(p[0],p[1],.9);}
}
function streetLights(){
 if(!NIGHT)return;
 const pts=[];
 for(const r of roads){if(r.kind==='dirt'||r.kind==='st'&&rnd()<.55)continue;const acc=[0];for(let i=1;i<r.pts.length;i++)acc.push(acc[i-1]+Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));
  const stepL=r.kind==='st'?44:26;for(let t=rr(0,stepL);t<acc.at(-1);t+=stepL){const p=pointAt(r.pts,acc,t),q=pointAt(r.pts,acc,t+1),m=gm(p[0],p[1]);if(!inFrame(m,30)||r.bridge)continue;if(isWater(m))continue;const nx=-(q[1]-p[1]),nz=q[0]-p[0],L=Math.hypot(nx,nz)||1,o=r.w/2+2;pts.push([p[0]+nx/L*o,p[1]+nz/L*o,r.kind]);}}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:'#ffd99a'}),pts.length);const m=new THREE.Matrix4();
 pts.forEach(([x,z],i)=>{m.makeTranslation(x,8,z);im.setMatrixAt(i,m);});scene.add(im);
 const g=groundCanvas.getContext('2d');g.globalCompositeOperation='lighter';
 for(const [x,z,k] of pts){const r=(k==='st'?15:22)*cs,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),r);gr.addColorStop(0,'rgba(255,170,150,.7)');gr.addColorStop(1,'rgba(255,170,150,0)');g.fillStyle=gr;g.fillRect(cx(x)-r,cz(z)-r,r*2,r*2);}
 // the bridges throw their light on the water
 for(const r of roads){if(!r.bridge)continue;for(let i=0;i<r.pts.length;i+=2){const [x,z]=r.pts[i];const rad=26*cs,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),rad);const col=false?'200,110,255':'255,190,110';gr.addColorStop(0,`rgba(${col},.3)`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(cx(x)-rad,cz(z)-rad,rad*2,rad*2);}}
 g.globalCompositeOperation='source-over';
}

// ---------- traffic: the app's cars drive these routes, out along a road in one lane and back in the other ----------
// Heading h (0..15) faces h/16 of a turn from +x toward +z; it is also the column in the car sprite sheet.
const HEADS=16,CAR_COLORS=['#f4f4f4','#222831','#9aa3ad','#2f5a8a','#c8402e','#f2c230','#3f7a5a'];// the last row is the city bus
const headingOf=(dx,dz)=>((Math.round(Math.atan2(dz,dx)/(Math.PI*2/HEADS))%HEADS)+HEADS)%HEADS;
function trafficRoutes(visible){
 const routes=[];
 for(const r of roads){
  if(!(r.kind==='exp'||r.kind==='art'))continue;
  const acc=[0];for(let i=1;i<r.pts.length;i++)acc.push(acc[i-1]+Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));const total=acc.at(-1);
  const lane=r.kind==='exp'?6:3.6,H=t=>r.heightAt?r.heightAt(t):0;
  // the stretch that's on screen
  let t0=null,t1=null;for(let t=0;t<=total;t+=4){const p=pointAt(r.pts,acc,t);if(inFrame(gm(p[0],p[1]),30)&&(r.bridge||!isWater(gm(p[0],p[1]),-1))){if(t0===null)t0=t;t1=t;}}
  if(t0===null||t1-t0<150)continue;
  // long roads become several routes, so they carry more cars
  const n=Math.max(1,Math.round((t1-t0)/420)),piece=(t1-t0)/n;
  for(let k=0;k<n;k++){
   const a=t0+k*piece,b=a+piece,pts=[],dirs=[],vis=[];
   const lanePt=(t,dir)=>{const p=pointAt(r.pts,acc,t),q=pointAt(r.pts,acc,t+dir*1.5);let dx=q[0]-p[0],dz=q[1]-p[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;return {x:p[0]-dz*lane,z:p[1]+dx*lane,h:headingOf(dx,dz),y:H(t)};};
   for(let t=a;t<=b+.01;t+=6)pts.push(lanePt(Math.min(t,b),1));
   for(let t=b;t>=a-.01;t-=6)pts.push(lanePt(Math.max(t,a),-1));
   pts.push(pts[0]);
   const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));const L=cum.at(-1);const T=c=>+(c/L).toFixed(5);
   let last=-1;pts.forEach((p,i)=>{if(i===pts.length-1)return;const q=pts[i+1],h=headingOf(q.x-p.x,q.z-p.z);if(h!==last){dirs.push([i?T(cum[i]):0,h]);last=h;}});
   // hidden behind buildings, off the edge, and round the two turns
   const hide=[];let from=null;
   const seen=i=>{const p=pts[i];const m=w2m(p.x,p.y,p.z);if(!inFrame(m,-6))return false;return r.bridge&&p.y>1?true:visible(p.x,p.z);};
   for(let i=0;i<pts.length;i++){const v=seen(i);if(!v&&from===null)from=i;if(v&&from!==null){hide.push([T(Math.max(0,cum[from]-4)),T(Math.min(L,cum[i]+4))]);from=null;}}
   if(from!==null)hide.push([T(Math.max(0,cum[from]-4)),1]);
   const half=pts.length/2|0,turn=c=>[T(Math.max(0,c-10)),T(Math.min(L,c+10))];
   hide.push(turn(cum[half-1]+(cum[half]-cum[half-1])/2));hide.unshift([0,T(10)]);hide.push([T(L-10),1]);
   hide.sort((x,y)=>x[0]-y[0]);const merged=[];for(const hd of hide){const m=merged.at(-1);if(m&&hd[0]<=m[1])m[1]=Math.max(m[1],hd[1]);else merged.push([...hd]);}
   const hidden=merged.reduce((s2,[x,y])=>s2+(y-x),0);if(hidden>.5)continue;
   routes.push({len:Math.round(L),pts:pts.map((p,i)=>{const m=w2m(p.x,p.y,p.z);return [T(cum[i]),+m.x.toFixed(1),+m.y.toFixed(1)];}),dir:dirs,hide:merged});
  }
 }
 return routes;
}
// Which ground points the camera actually sees: render the city with the ground black and everything standing on it white.
function groundMask(ground){
 const Wd=MW,Hd=MH,rt=new THREE.WebGLRenderTarget(Wd,Hd),black=new THREE.MeshBasicMaterial({color:'#000'}),white=new THREE.MeshBasicMaterial({color:'#fff'});
 const saved=[];scene.traverse(o=>{if(o.isMesh){saved.push([o,o.material]);o.material=o===ground?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#000');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(Wd*Hd*4);renderer.readRenderTargetPixels(rt,0,0,Wd,Hd,px);renderer.setRenderTarget(null);
 for(const [o,m] of saved)o.material=m;scene.background=bg;
 return (x,z)=>{const m=gm(x,z),u=Math.round(m.x),v=Math.round(Hd-1-m.y);if(u<0||v<0||u>=Wd||v>=Hd)return true;return px[(v*Wd+u)*4]<40;};
}
// The car sprite sheet the app drives: one row per paint colour (the last is a city bus), one column per heading, from the map's camera.
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||176),ROWS=CAR_COLORS.length+1;
 renderer.setSize(CELL*HEADS,CELL*ROWS);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1300,2100,800).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.28}));floor.receiveShadow=true;scene.add(floor);
 const bodyMat=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3});
 const lights=(grp,len)=>{if(!NIGHT)return;const lamp=new THREE.MeshBasicMaterial({color:'#fff7d6'}),tail=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  for(const sx of [-1.7,1.7]){grp.add(mesh(GEO.boxg,lamp,sx,1.9,len/2+.05,1.4,.8,.3));grp.add(mesh(GEO.boxg,tail,sx,1.9,-len/2-.05,1.2,.7,.3));}
  const tex=canvasTex(128,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,0,4,w/2,0,h);gr.addColorStop(0,'rgba(255,238,180,.75)');gr.addColorStop(.5,'rgba(255,228,160,.3)');gr.addColorStop(1,'rgba(255,220,140,0)');g.fillStyle=gr;g.beginPath();g.moveTo(w*.3,0);g.lineTo(0,h);g.lineTo(w,h);g.lineTo(w*.7,0);g.closePath();g.fill();},false);
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,13).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));beam.position.set(0,.05,len/2+6.5);grp.add(beam);};
 const car=new THREE.Group();{const body=new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0).toNonIndexed(),new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6).toNonIndexed()]),bodyMat);body.castShadow=true;car.add(body);
  car.add(new THREE.Mesh(new THREE.BoxGeometry(4.7,1.2,5.1).translate(0,3.3,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5})));car.add(new THREE.Mesh(new THREE.BoxGeometry(4.6,.3,4.4).translate(0,4.35,-.8),bodyMat));lights(car,10);}
 // the city bus: white with teal and pink stripes
 const bus=new THREE.Group();{const tex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#f6f6f2';g.fillRect(0,0,w,h);g.fillStyle='#2f6fb8';g.fillRect(0,h*.4,w,h*.09);g.fillStyle='#f2c230';g.fillRect(0,h*.58,w,h*.05);},false);
  const b=new THREE.Mesh(new THREE.BoxGeometry(5.4,4.6,12.6).translate(0,2.7,0),new THREE.MeshStandardMaterial({map:tex,roughness:.5}));b.castShadow=true;bus.add(b);
  bus.add(new THREE.Mesh(new THREE.BoxGeometry(5.5,1.3,9).translate(0,3.6,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5})));
  bus.add(new THREE.Mesh(new THREE.BoxGeometry(4.4,.5,7).translate(0,5.25,-1),flatMat('#3a3a3a')));lights(bus,12.6);}
 if(NIGHT)hemi.intensity=1.1;
 scene.add(car,bus);
 for(let row=0;row<ROWS;row++){const isBus=row===ROWS-1;car.visible=!isBus;bus.visible=isBus;if(!isBus)bodyMat.color.set(CAR_COLORS[row]);
  for(let d=0;d<HEADS;d++){const a=d*Math.PI*2/HEADS,ry=Math.atan2(Math.cos(a),Math.sin(a));car.rotation.y=bus.rotation.y=ry;
   const y=(ROWS-1-row)*CELL;renderer.setViewport(d*CELL,y,CELL,CELL);renderer.setScissor(d*CELL,y,CELL,CELL);renderer.render(scene,c);}}
 renderer.setScissorTest(false);
 return {cell:CELL,span:F,colors:ROWS,headings:HEADS};
}


// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){window.META=carSheet();window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 paintGround();
 landmark('operahouse',30,58,buildOpera,{surface:'#e7dbc4',s:1.3,ry:YAW+.05,noPlot:true});
 landmark('circularquay',64,22,buildQuay,{surface:'#d6cfc0',s:1,ry:YAW,dy:8,noPlot:true});
 landmark('therocks',50,28,buildRocks,{surface:'#d7cdb9',s:.85});
 landmark('botanic',74,54,buildBotanic,{surface:'#a9c47c',s:.8,noPlot:true});
 landmark('lunapark',40,34,buildLuna,{surface:'#e3dccd',s:.95,ry:YAW});
 landmark('taronga',60,46,buildTaronga,{surface:'#93b066',s:.95});
 landmark('manly',60,50,buildManly,{surface:'#e3dccd',s:.95});
 landmark('icc',56,30,buildICC,{surface:'#d9d4ca',s:1});
 landmark('fishmarket',56,26,buildFishMarket,{surface:'#d2cbbd',s:.85,noPlot:true});
 landmark('newtown',66,22,buildNewtown,{surface:'#d6cfc2',s:.95});
 landmark('studio',32,22,buildStudio,{surface:'#cfc8bb',s:1});
 landmark('scg',92,76,buildSCG,{surface:'#cfd8c2',s:.8});
 LANDMARKS_TMP=(()=>{const w=m2w(...PLACES.bondi);return {x:w.x,z:w.z};})();
 landmark('bondi',40,30,buildBondi,{surface:'#efe2c2',s:1});
 landmark('icebergs',36,24,buildIcebergs,{surface:'#b8ae9e',s:.9,noPlot:true});
 landmark('club',22,18,buildClub,{surface:'#d9d4ca',s:1});
 landmark('events',20,18,buildTheatre,{surface:'#e2d8c6',s:1});
 landmark('court',22,18,buildCourt,{surface:'#e2d8c6',s:1});
 landmark('police',22,16,buildPolice,{surface:'#d4d1ca',s:1});
 landmark('home',20,16,buildHome,{surface:'#e6ddc8',s:1});
 landmark('yacht',1,1,buildYacht,{noPlot:true,s:.9,ry:.4});
 landmark('jet',76,30,buildAirport,{surface:'#c9cbbd',s:1});
 buildHarbourBridge();
 mainRoads();districtStreets();finishStreets();
 initOcc();
 // the landmarks without a plot still keep their ground
 for(const id of ['operahouse','circularquay','botanic','fishmarket','icebergs']){const p=LANDMARKS[id].plot;rectTake((p.x0+p.x1)/2,(p.z0+p.z1)/2,p.x1-p.x0,p.z1-p.z0,0);}
 paintRoads();paintCoast();paintPlots();
 // a marina for the yacht in Rose Bay
 {const y=LANDMARKS.yacht.w,wood=flatMat('#c9a27a');for(let k=-2;k<=2;k++){if(!k)continue;box(wood,wood,y.x+k*26,.2,y.z-34,3,1,34);}box(wood,wood,y.x,.2,y.z-52,130,1,4);}
 buildBridges();buildIcons();buildCity();buildBeach();buildWaterLife();streetLights();
 addTrees();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 let view=cam;
 if(DEBUG){const c=WB;view=new THREE.OrthographicCamera(-(c.x1-c.x0)/2,(c.x1-c.x0)/2,(c.z1-c.z0)/2,-(c.z1-c.z0)/2,1,8000);view.position.set((c.x0+c.x1)/2,3000,(c.z0+c.z1)/2);view.up.set(0,0,-1);view.lookAt((c.x0+c.x1)/2,0,(c.z0+c.z1)/2);}
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,view));
 if(AO&&!DEBUG){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT)composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.6,.45,.85));
 composer.addPass(new OutputPass());
 composer.render();
 const meta={pins:{},traffic:[],runway:null};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 if(!DEBUG)meta.traffic=trafficRoutes(groundMask(ground));
 meta.runway=[[1112,1070],[1112,1196]];
 // ferry routes out of Circular Quay, for the app's moving ferries (map units)
 meta.ferries=[[[905,420],[930,350],[1100,330],[1400,320],[1560,290],[1636,246]],[[905,420],[940,350],[1120,320],[1248,298]],[[860,400],[800,340],[640,330],[420,372]]];
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
