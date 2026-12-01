// Atlanta city map renderer (Classic mode). Same camera, scale and output as Poppywood's city.js, but Atlanta's own
// layout: the Downtown Connector splitting into I-75 and I-85, I-20 and its interchange, a winding Peachtree Street,
// Downtown and Midtown grids set at different angles, curving neighbourhood streets, the BeltLine, Piedmont Park, the
// Chattahoochee and its lake. It writes the image plus metadata (pin boxes, traffic loops, runway) the app animates on.
// Build: node scripts/build-city-map.mjs atlanta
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
// where each place stands, in map units (the pins float above these in the app)
const PLACES={arena:[745,700],events:[1062,505],label:[1075,268],court:[915,800],police:[430,610],club:[1335,690],studio:[585,335],backlot:[400,975],jet:[1700,1010],yacht:[205,1050],home:[1530,105]};

// ---------- random ----------
let seed=20261111;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---------- camera and the map<->ground mapping (identical to Poppywood, so the car sprites match) ----------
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

// ---------- geometry helpers ----------
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l)):0;return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
function polyDist(m,poly){let d=1e9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];d=Math.min(d,segDist(m.x,m.y,a[0],a[1],b[0],b[1]));}return d;}
// a smooth world-space path through map-space control points (centripetal-ish Catmull-Rom), sampled every `step` world units
function path(mapPts,step=6){
 const P=mapPts.map(([x,y])=>{const w=m2w(x,y);return [w.x,w.z];});
 const out=[];
 for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
  const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),n=Math.max(1,Math.ceil(L/step));
  for(let s=0;s<n;s++){const t=s/n,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
 out.push(P.at(-1));return out;
}
const plen=pts=>{let l=0;for(let i=1;i<pts.length;i++)l+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return l;};
// a polyline shifted sideways: + is the right-hand side when travelling along it (same convention as city.js lanes)
function offsetPath(pts,w){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [p[0]-dz/l*w,p[1]+dx/l*w];});}
function pointAt(pts,f){let acc=0;for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(acc+l>=f){const u=(f-acc)/(l||1);return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*u,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u,Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0])];}acc+=l;}const n=pts.length;return [pts[n-1][0],pts[n-1][1],Math.atan2(pts[n-1][1]-pts[n-2][1],pts[n-1][0]-pts[n-2][0])];}

// ---------- the city's bones, in map space ----------
// The Downtown Connector: I-75 from the north-west, I-85 joining from the north-east at the Brookwood split, then south
// past Midtown and along Downtown's east side. I-20 crosses east-west below Downtown.
const HW={
 i75:[[650,-110],[730,-20],[815,70],[880,150],[935,240]],
 i85:[[1960,-60],[1700,40],[1450,120],[1240,185],[1080,225],[960,262]],
 conn:[[935,240],[975,330],[1035,420],[1105,495],[1165,575],[1195,665],[1205,760],[1198,860],[1188,980],[1180,1110],[1172,1300]],
 i20:[[-110,905],[180,880],[460,862],[720,852],[960,842],[1200,832],[1420,826],[1660,838],[1880,852],[2120,868]],
};
const HW_HALF=24;// a carriageway each side of a concrete median: four lanes each way
// Surface streets that carry the city's traffic (the cars drive these and the highways).
const ART={
 peachtree:[[985,-110],[990,0],[1000,110],[1012,215],[1024,320],[1030,420],[1026,505],[1006,590],[985,670],[978,760],[990,860],[1004,980],[1012,1110],[1018,1300]],
 northside:[[700,-110],[705,60],[700,220],[692,380],[684,520],[676,660],[668,800],[660,960],[650,1300]],
 northave:[[300,470],[480,458],[660,448],[860,440],[1030,428],[1230,424],[1440,430],[1680,446],[1900,462],[2110,478]],
 ponce:[[1028,470],[1180,472],[1330,482],[1470,500],[1620,522],[1800,548],[2110,590]],
 edgewood:[[990,640],[1120,652],[1260,682],[1400,704],[1560,716],[1760,722],[2110,734]],
 mlk:[[-110,700],[160,688],[420,672],[580,668],[676,660],[820,664],[985,670]],
 tenth:[[700,290],[860,282],[1018,268],[1180,262],[1330,270]],
 boulevard:[[1440,-110],[1452,120],[1460,300],[1452,430],[1446,600],[1452,760],[1462,940],[1470,1300]],
 westend:[[-110,1010],[200,985],[420,960],[650,950],[850,946],[996,936]],
 memorial:[[990,760],[1120,768],[1270,782],[1460,790],[1700,800],[2110,808]],
 buckhead:[[1000,110],[1150,90],[1300,82],[1452,76],[1640,62],[1900,40],[2110,28]],
 airport:[[1462,940],[1560,968],[1640,990]],
 marietta:[[700,220],[560,240],[400,250],[200,262],[-110,280]],
};
const ART_HALF=11;
// the BeltLine Eastside Trail: an old rail line turned into a path, curving past the market and the parks
const BELTLINE=[[1335,140],[1380,240],[1404,340],[1418,440],[1420,520],[1410,610],[1388,700],[1380,800],[1400,900],[1440,1000],[1500,1100],[1560,1300]];
// the Chattahoochee comes down the west side and opens into a lake at the south-west corner
const RIVER=[[90,-120],[120,0],[95,120],[140,240],[105,360],[150,480],[120,600],[165,720],[150,820],[200,880]];
const RIVER_W=46;
const LAKE=[[-120,840],[60,850],[180,872],[260,900],[330,950],[360,1010],[350,1080],[300,1140],[240,1200],[220,1320],[-120,1320]];
const PARKS=[
 {id:'piedmont',poly:[[1215,250],[1300,232],[1388,238],[1408,300],[1398,380],[1340,408],[1268,400],[1222,358],[1205,300]]},
 {id:'centennial',poly:[[805,585],[880,580],[905,628],[870,660],[815,655]]},
 {id:'fourthward',poly:[[1300,575],[1360,568],[1372,610],[1320,622]]},
 {id:'grant',poly:[[1290,945],[1380,935],[1400,1010],[1330,1040],[1280,1000]]},
 {id:'westside',poly:[[290,300],[380,290],[395,360],[330,385],[280,355]]},
];
const PIEDMONT_LAKE=[[1290,330],[1335,318],[1362,340],[1345,372],[1300,372]];
const isLake=(m,pad=0)=>inPoly(m,LAKE)||(pad>0&&polyDist(m,LAKE)<pad);
function riverDist(m){let d=1e9;for(let i=0;i<RIVER.length-1;i++)d=Math.min(d,segDist(m.x,m.y,...RIVER[i],...RIVER[i+1]));return d;}
const isRiver=(m,pad=0)=>riverDist(m)<RIVER_W/2+pad;
const isWater=(m,pad=0)=>isLake(m,pad)||isRiver(m,pad)||inPoly(m,PIEDMONT_LAKE);
const parkAt=(m,pad=0)=>PARKS.find(p=>inPoly(m,p.poly)||(pad>0&&polyDist(m,p.poly)<pad));
function beltDist(m){let d=1e9;for(let i=0;i<BELTLINE.length-1;i++)d=Math.min(d,segDist(m.x,m.y,...BELTLINE[i],...BELTLINE[i+1]));return d;}

// world-space road paths
const HWP={};for(const k in HW)HWP[k]=path(HW[k],8);
const ARTP={};for(const k in ART)ARTP[k]=path(ART[k],6);
const BELTP=path(BELTLINE,6);
// the freight railroad the city grew up around: in from the north-west, through the Gulch below Downtown, out south-west
const RAIL=[[300,-110],[420,40],[560,170],[700,250],[800,330],[860,430],[905,520],[930,600],[905,700],[820,790],[700,860],[560,930],[380,1030],[260,1120],[180,1320]];
const RAILP=path(RAIL,6);

// ---------- road occupancy: a spatial hash of road segments (world units) ----------
const HCELL=40,hash=new Map();
function addSeg(ax,az,bx,bz,half,kind){
 const s={ax,az,bx,bz,half,kind};
 const x0=Math.floor((Math.min(ax,bx)-half)/HCELL),x1=Math.floor((Math.max(ax,bx)+half)/HCELL),z0=Math.floor((Math.min(az,bz)-half)/HCELL),z1=Math.floor((Math.max(az,bz)+half)/HCELL);
 for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const k=i+','+j;if(!hash.has(k))hash.set(k,[]);hash.get(k).push(s);}
}
function addPath(pts,half,kind){for(let i=0;i<pts.length-1;i++)addSeg(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],half,kind);}
// how far inside the nearest road edge a point is (negative: clear of all roads by that much)
function roadHit(x,z,pad=0,kinds=null){const c=hash.get(Math.floor(x/HCELL)+','+Math.floor(z/HCELL));if(!c)return false;for(const s of c){if(kinds&&!kinds.includes(s.kind))continue;if(segDist(x,z,s.ax,s.az,s.bx,s.bz)<s.half+pad)return true;}return false;}
for(const k in HWP)addPath(HWP[k],HW_HALF+4,'hw');
for(const k in ARTP)addPath(ARTP[k],ART_HALF+5,'art');
addPath(BELTP,6,'belt');addPath(RAILP,12,'rail');

// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.0:1.05;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0b1530':'#8fd0e6');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const hemi=new THREE.HemisphereLight(NIGHT?'#4a5f9e':'#c8dcff',NIGHT?'#1a1630':'#d6b28e',NIGHT?0.72:0.62);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#9fb6ff':'#ffeed4',NIGHT?0.55:3.0);
sun.position.set(-1300,2000,800);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);
scene.add(sun);

// ---------- textures ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;
function windowTex(kind,lit){
 return canvasTex(512,512,(g,w)=>{
  const s=w/TILE;
  if(kind==='brick'&&!lit){g.fillStyle='#fff';g.fillRect(0,0,w,w);for(let y=0;y<w;y+=6){g.fillStyle=`rgba(0,0,0,${.04+rnd()*.05})`;g.fillRect(0,y,w,1.4);}for(let i=0;i<4000;i++){g.fillStyle=`rgba(${rnd()<.5?60:255},${rnd()<.5?20:220},20,.05)`;g.fillRect(rnd()*w,rnd()*w,5,2.5);}}
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(lit){g.fillStyle='#000';g.fillRect(x,y,s,s);const on=rnd()<(kind==='glass'?.46:.38);if(on){g.fillStyle=pick(['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#cfe4ff','#ffe2a0']);if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else g.fillRect(x+s*.24,y+s*.2,s*.52,s*.56);}continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#c3e2f0');gr.addColorStop(.55,'#6497bd');gr.addColorStop(1,'#3e6b93');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else if(kind==='brick'){
    g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+s*.22,y+s*.16,s*.56,s*.62);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.6,y+s*.75);gr.addColorStop(0,'#9cc0d6');gr.addColorStop(1,'#3f5f7e');g.fillStyle=gr;g.fillRect(x+s*.25,y+s*.19,s*.5,s*.56);
    g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x+s*.2,y+s*.76,s*.6,s*.05);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x+s*.49,y+s*.19,s*.02,s*.56);
   }else{
    g.fillStyle='#f4efe8';g.fillRect(x,y,s,s);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.6,y+s*.75);gr.addColorStop(0,'#a9cde2');gr.addColorStop(1,'#46698a');
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x+s*.18,y+s*.2,s*.64,s*.58);g.fillStyle=gr;g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);
    g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+s*.2,y+s*.72,s*.6,s*.06);
   }
  }
 });
}
const TEX={plain:windowTex('plain'),glass:windowTex('glass'),brick:windowTex('brick')};
if(NIGHT){TEX.plainLit=windowTex('plain',true);TEX.glassLit=windowTex('glass',true);TEX.brickLit=windowTex('brick',true);}
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.85,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEX[kind+'Lit'];m.emissiveIntensity=glass?.75:.85;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){return new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.45,roughness:.5});}

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
function quad(b,p0,p1,p2,p3,n,u,v){b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);b.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);}
// a prism on an oriented rectangle: centre, size and angle in world units; walls get window modules
function obox(wall,roof,cx,y0,cz,w,h,d,ang=0,mw=5,mh=4.4){
 const c=Math.cos(ang),s=Math.sin(ang),hw=w/2,hd=d/2,y1=y0+h;
 const P=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>[cx+u*c-v*s,cz+u*s+v*c]);// counter-clockwise seen from above (+y)
 const W=bucket(wall),R=bucket(roof||wall);
 for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L;
  // walls wind so the outward normal faces away from the centre
  quad(W,[b[0],y0,b[1]],[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]],[-nx,0,-nz],L/mw/TILE,h/mh/TILE);}
 quad(R,[P[3][0],y1,P[3][1]],[P[2][0],y1,P[2][1]],[P[1][0],y1,P[1][1]],[P[0][0],y1,P[0][1]],[0,1,0],1,1);
}
function addGeo(mat,geo,matrix){
 const g=geo.index?geo.toNonIndexed():geo.clone();if(matrix)g.applyMatrix4(matrix);
 const b=bucket(mat),p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;
 for(let i=0;i<p.length;i++){b.pos.push(p[i]);b.nor.push(n[i]);}
 for(let i=0;i<p.length/3;i++){b.uv.push(uv?uv[i*2]:0,uv?uv[i*2+1]:0);}
}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
function flush(){for(const b of buckets.values()){if(!b.pos.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));const m=new THREE.Mesh(g,b.mat);m.castShadow=m.receiveShadow=true;scene.add(m);}}
// a ribbon along a world path at height y (decks, barriers, trails); walls on both sides if `side`
function ribbon(mat,pts,half,y,thick=0,sideMat=null){
 const L=offsetPath(pts,-half),R=offsetPath(pts,half),b=bucket(mat),sb=sideMat?bucket(sideMat):null;
 for(let i=0;i<pts.length-1;i++){
  const ya=typeof y==='function'?y(i):y,yb=typeof y==='function'?y(i+1):y;
  quad(b,[L[i][0],ya,L[i][1]],[R[i][0],ya,R[i][1]],[R[i+1][0],yb,R[i+1][1]],[L[i+1][0],yb,L[i+1][1]],[0,1,0],1,1);
  if(sb&&thick){for(const [S,sg] of [[L,-1],[R,1]]){const a=S[i],c=S[i+1],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1;const n=[-dz/l*sg,0,dx/l*sg];
   if(sg>0)quad(sb,[a[0],ya-thick,a[1]],[c[0],yb-thick,c[1]],[c[0],yb,c[1]],[a[0],ya,a[1]],n,1,1);else quad(sb,[c[0],yb-thick,c[1]],[a[0],ya-thick,a[1]],[a[0],ya,a[1]],[c[0],yb,c[1]],n,1,1);}}
 }
}

const GEO={
 cyl:new THREE.CylinderGeometry(1,1,1,16),cyl8:new THREE.CylinderGeometry(1,1,1,8),
 gable:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,.5);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;})(),
 hip:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0),
 pyr:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0),
 sphere:new THREE.SphereGeometry(1,24,16),dome:new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),
 boxg:new THREE.BoxGeometry(1,1,1),
};
const WHITE=flatMat('#f6f2ea'),STONE=flatMat('#e9e0cf'),GOLD=flatMat('#f0c04e',{metalness:.35,roughness:.3}),DARK=flatMat('#3a3446'),GLASSD=flatMat('#4b7396',{roughness:.2,metalness:.4});
const CONCRETE=flatMat('#d8d4cc'),BRICK='#b5654a';

// ---------- landmarks ----------
const LANDMARKS={};const plots=[];
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
function cylWin(g,kind,color,x,y,z,r,h,seg=28){const geo=new THREE.CylinderGeometry(r,r,h,seg,1);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.PI*2*r/5/TILE,uv.getY(i)*h/4.4/TILE);
 const o=new THREE.Mesh(geo,[wallMat(kind,color),flatMat('#cfd4da'),flatMat('#cfd4da')]);o.position.set(x,y+h/2,z);g.add(o);return o;}
function landmark(id,hx,hz,build,opts={}){
 const [mx,my]=opts.at||PLACES[id],w=m2w(mx,my);
 const S=opts.s||1.5;const grp=new THREE.Group();build(grp);grp.scale.setScalar(S);grp.position.set(w.x,0,w.z);if(opts.ry)grp.rotation.y=opts.ry;
 grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 scene.add(grp);
 hx*=S;hz*=S;const plot={x0:w.x-hx,x1:w.x+hx,z0:w.z-hz,z1:w.z+hz,id,surface:opts.surface||'#d9d3c7'};
 plots.push(plot);if(opts.pin!==false)LANDMARKS[id]={grp,plot,w};
 return grp;
}
const inPlot=(x,z,pad=0)=>plots.some(p=>x>p.x0-pad&&x<p.x1+pad&&z>p.z0-pad&&z<p.z1+pad);

// The stadium: a bowl under eight translucent petals that open like a camera aperture, with a halo ring of light.
function buildStadium(g){
 g.add(mesh(new THREE.CylinderGeometry(96,100,6,64),CONCRETE,0,3,0,1.18,1,1));// podium
 const shell=new THREE.LatheGeometry([new THREE.Vector2(70,0),new THREE.Vector2(92,0),new THREE.Vector2(96,10),new THREE.Vector2(94,34),new THREE.Vector2(86,40),new THREE.Vector2(70,40)].map(v=>v),72);
 g.add(mesh(shell,wallMat('glass','#cfd9e2'),0,6,0,1.18,1,1));
 g.add(mesh(new THREE.TorusGeometry(90,2.2,8,96),flatMat('#9aa3ad',{metalness:.5,roughness:.35}),0,46,0,1.18,1,1).rotateX(Math.PI/2));
 // field and stands seen through the opening
 g.add(mesh(new THREE.CylinderGeometry(40,40,1,48),flatMat('#3f8a3c'),0,8,0,1.3,1,.8));
 const stands=new THREE.LatheGeometry([new THREE.Vector2(44,8),new THREE.Vector2(70,30),new THREE.Vector2(84,40)],64);
 g.add(mesh(stands,flatMat('#6b2a34',{side:THREE.DoubleSide}),0,0,0,1.18,1,1));
 // eight petals that close over the bowl like a camera aperture, leaving an oculus over the field
 {const pos=[],R=93,r0=36,tw=.3;const rim=i=>{const a=i/8*Math.PI*2;return [Math.cos(a)*R,46,Math.sin(a)*R];},inn=i=>{const a=i/8*Math.PI*2+tw;return [Math.cos(a)*r0,55,Math.sin(a)*r0];};
  for(let i=0;i<8;i++){const a0=rim(i),a1=rim(i+1),b1=inn(i+1),b0=inn(i);pos.push(...a0,...b0,...a1,...a1,...b0,...b1);}
  for(let t=0;t<pos.length;t+=9){const ux=pos[t+3]-pos[t],uz=pos[t+5]-pos[t+2],vx=pos[t+6]-pos[t],vz=pos[t+8]-pos[t+2];if(uz*vx-ux*vz<0){for(let q=0;q<3;q++){const tmp=pos[t+3+q];pos[t+3+q]=pos[t+6+q];pos[t+6+q]=tmp;}}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
  const pm=new THREE.MeshStandardMaterial({color:'#eef2f5',roughness:.25,metalness:.3,envMap:ENV,envMapIntensity:NIGHT?.04:.4,side:THREE.FrontSide,transparent:true,opacity:.9});
  const roof=new THREE.Mesh(geo,pm);roof.scale.set(1.18,1,1);g.add(roof);
  // seams between petals
  for(let i=0;i<8;i++){const a0=i/8*Math.PI*2,am=a0+tw;const pts=[new THREE.Vector3(Math.cos(a0)*R*1.18,46.3,Math.sin(a0)*R),new THREE.Vector3(Math.cos(am)*r0*1.18,55.3,Math.sin(am)*r0)];
   const t=new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(...pts),1,.7,5),flatMat('#9aa3ad',{metalness:.5}));g.add(t);}}
 // the halo
 const halo=new THREE.Mesh(new THREE.TorusGeometry(97,1.6,6,120),glow(NIGHT?'#7fdcff':'#cfe9f5',NIGHT?2.4:.6));halo.rotation.x=Math.PI/2;halo.scale.set(1.18,1,1);halo.position.y=38;g.add(halo);
 // falcon-red banding and plaza
 const band=new THREE.Mesh(new THREE.TorusGeometry(99,1.1,6,120),glow('#d0263f',1.4));band.rotation.x=Math.PI/2;band.scale.set(1.18,1,1);band.position.y=14;g.add(band);
 for(let i=0;i<10;i++){const a=i/10*Math.PI*2;g.add(mesh(GEO.cyl8,WHITE,Math.cos(a)*134,8,Math.sin(a)*108,.6,16,.6));}
}
// The concert arena next door: a long box with a big screen and a curved glass front.
function buildArenaNext(g){
 boxWin(g,'glass','#d9e3ec','#c9ced6',0,0,0,90,26,64);
 bx(g,flatMat('#c43252'),0,26,0,92,2,66);
 bx(g,glow('#ff6b3d',2),0,8,32.4,60,14,.6);
 g.add(mesh(new THREE.CylinderGeometry(30,30,26,32,1,false,0,Math.PI),wallMat('glass','#cfe4f2'),-45,13,0,1,1,1.4));
}
// The theatre on Peachtree: a Moorish palace with onion domes, a striped facade, a marquee and a tall blade sign.
function buildTheatre(g){
 const sand=flatMat('#e3c99c'),stripe=flatMat('#c98a54');
 bx(g,STONE,0,0,0,96,4,72);
 boxWin(g,'plain','#e8d2a8','#d8bf91',0,4,-8,88,30,48);
 for(let i=0;i<6;i++)bx(g,stripe,0,8+i*4.6,16.2,88.4,1.2,.4);
 // arched entrance bays
 for(let i=-2;i<=2;i++){bx(g,DARK,i*14,4,16.4,8,12,.4);g.add(mesh(new THREE.CylinderGeometry(4,4,.5,16,1,false,0,Math.PI),DARK,i*14,16,16.5).rotateX(Math.PI/2));}
 // minarets and onion domes
 for(const [x,z,h] of [[-40,14,40],[40,14,40],[-40,-30,34],[40,-30,34]]){g.add(mesh(GEO.cyl8,sand,x,4+h/2,z,5,h,5));g.add(mesh(GEO.sphere,flatMat('#c9a35a',{metalness:.4,roughness:.35}),x,4+h+4,z,5.6,7,5.6));g.add(mesh(GEO.cyl8,GOLD,x,4+h+12,z,.5,5,.5));}
 g.add(mesh(GEO.sphere,flatMat('#b88a44',{metalness:.45,roughness:.3}),0,40,-10,14,12,14));
 // marquee and blade sign
 bx(g,glow('#ffe7a3',2.2),0,14,20,60,4,6);bx(g,flatMat('#9c2a2a'),0,18,20,62,1.4,7);
 bx(g,flatMat('#7a1f2b'),30,18,22,4,40,2);for(let i=0;i<5;i++)bx(g,glow('#ffd36b',2.4),30,22+i*7.4,23.2,3,5,.4);
 bx(g,flatMat('#c43252'),0,4,32,12,.4,22);// carpet
}
// The label tower: an Atlanta high-rise with a glowing peach on its crown.
function buildPeachTower(g){
 boxWin(g,'glass','#ffe1cf','#e9d6cc',0,0,0,80,18,74);
 bx(g,flatMat('#e2558f'),0,18,0,82,1.6,76);
 const body=new THREE.CylinderGeometry(26,30,170,8,1);const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*170/5/TILE,uv.getY(i)*170/4.4/TILE);
 g.add(mesh(body,[wallMat('glass','#ffe0d2'),flatMat('#f1d6ca'),flatMat('#f1d6ca')],0,104,0,1,1,1,Math.PI/8));
 for(let i=1;i<=6;i++)g.add(mesh(new THREE.CylinderGeometry(30-i*.55,30-i*.55,1.4,8),flatMat('#fbe9df'),0,19+i*24,0,1,1,1,Math.PI/8));
 g.add(mesh(new THREE.CylinderGeometry(18,26,14,8),flatMat('#f1d6ca'),0,196,0,1,1,1,Math.PI/8));
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.9:.14}));peach.position.set(0,218,0);peach.scale.set(15,14,15);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(6,233,0);leaf.scale.set(8,2,4);leaf.rotation.z=.5;g.add(leaf);
 g.add(mesh(GEO.cyl8,flatMat('#6b4a2a'),1,231,0,.9,5,.9));
 text(g,'UNIVERSAL RECORDS',6,glow('#ff5f9e',2),0,6,37.6,0,.8,71);
}
// The courthouse beside the gold-domed Capitol.
function buildCourt(g){
 bx(g,STONE,0,0,0,90,5,64);
 for(let i=0;i<3;i++)bx(g,STONE,0,0,34+i*3,46-i*3,5-i*1.6,3);
 boxWin(g,'plain','#efe4cf','#d7cbb3',0,5,-6,84,26,46);
 columns(g,WHITE,-20,20,20,5,20,6,1.8);
 bx(g,STONE,0,25,19,52,3,8);g.add(mesh(GEO.gable,STONE,0,28,19,52,12,8));
 g.add(mesh(GEO.cyl8,WHITE,-36,20,28,.5,40,.5));bx(g,flatMat('#3557a8'),-32,34,28,8,5,.4);
}
function buildCapitol(g){
 bx(g,STONE,0,0,0,150,6,90);
 boxWin(g,'plain','#ece2cc','#d8ccb4',0,6,0,140,26,64);
 boxWin(g,'plain','#ece2cc','#d8ccb4',0,6,30,46,26,20);
 columns(g,WHITE,-18,18,41,6,24,6,1.9);
 g.add(mesh(GEO.gable,STONE,0,32,40,48,14,6));
 g.add(mesh(new THREE.CylinderGeometry(22,22,18,32),STONE,0,32,0));
 columns({add:o=>g.add(o)},WHITE,-1,1,0,0,0,2,.1);
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;g.add(mesh(GEO.cyl8,WHITE,Math.cos(a)*22.6,41,Math.sin(a)*22.6,1.2,16,1.2));}
 g.add(mesh(new THREE.CylinderGeometry(19,19,8,32),STONE,0,54,0));
 g.add(mesh(GEO.dome,new THREE.MeshStandardMaterial({color:'#f2c14e',metalness:.75,roughness:.22,envMap:ENV,envMapIntensity:.8,emissive:new THREE.Color('#ffb52e'),emissiveIntensity:NIGHT?.5:.05}),0,58,0,19,22,19));
 g.add(mesh(GEO.cyl8,GOLD,0,82,0,2.4,6,2.4));g.add(mesh(GEO.cyl8,WHITE,0,88,0,.8,6,.8));
}
function buildPolice(g){
 boxWin(g,'plain','#f7f8fb','#c9cfd8',0,0,-6,80,30,50);
 bx(g,flatMat('#2c4a8c'),0,12,19.5,81,4,1);bx(g,flatMat('#2c4a8c'),40.2,12,-6,1,4,50);
 boxWin(g,'glass','#cfe0f2','#c9cfd8',-26,0,22,26,12,10);
 const pad=canvasTex(256,256,(c,w)=>{c.fillStyle='#3c4250';c.fillRect(0,0,w,w);c.strokeStyle='#f4d34a';c.lineWidth=10;c.beginPath();c.arc(w/2,w/2,w*.4,0,7);c.stroke();c.fillStyle='#fff';c.font='bold 150px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('H',w/2,w/2+8);},false);
 g.add(mesh(new THREE.CylinderGeometry(16,16,1,32),new THREE.MeshStandardMaterial({map:pad,roughness:.8}),10,30.6,-8));
 text(g,'POLICE',6,flatMat('#2c4a8c'),18,16.5,19.6,0,.6);
 for(let i=0;i<5;i++){const x=-34+i*13,z=40;bx(g,flatMat('#f8f8fb'),x,0,z,6,3.4,11);bx(g,flatMat('#1d2333'),x,3.4,z+1,5.4,2.2,6);bx(g,glow(i%2?'#ff3b3b':'#3b7bff',3),x,5.6,z+1,4.6,.8,1.4);}
}
// The lounge strip on Edgewood: Velour in the middle, its neighbours lit up around it.
function buildLounge(g){
 boxWin(g,'brick','#5c3c74','#3f2a52',0,0,0,70,20,50);
 bx(g,flatMat('#2a1d38'),0,20,0,72,2,52);
 const neon=glow('#ff3fd0',3),neon2=glow('#4fe3ff',3);
 bx(g,neon,0,19,25.6,70,1,.6);bx(g,neon,35.6,19,0,.6,1,50);bx(g,neon2,0,2.5,25.6,70,.6,.6);
 text(g,'CLUB OPAL',9,neon,0,8,25.8,0,1.2,64.9);
 bx(g,flatMat('#b3123f'),0,0,38,12,.4,24);
 for(let i=0;i<6;i++){g.add(mesh(GEO.cyl8,GOLD,-8,1.8,28+i*4,.4,3.6,.4));g.add(mesh(GEO.cyl8,GOLD,8,1.8,28+i*4,.4,3.6,.4));}
 // rooftop terrace with string lights and cabanas
 bx(g,flatMat('#2f2440'),-14,22,-8,30,.6,22);for(let i=0;i<3;i++)bx(g,flatMat('#f6f2ea'),-24+i*10,22.6,-14,6,4,5);
 for(let i=0;i<8;i++)g.add(mesh(GEO.sphere,flatMat('#ffd56b',{emissive:new THREE.Color('#ffd56b'),emissiveIntensity:NIGHT?2.4:.2}),-28+i*4,27,-1,.6,.6,.6));
 // the neighbours: two more lounges with their own signs
 for(const [x,c,word] of [[-62,'#d1264e','LOUNGE'],[62,'#d8a028','SUPPER CLUB']]){boxWin(g,'brick','#4a3346','#36283c',x,0,4,48,16,42);bx(g,glow(c,2.4),x,12,25.2,40,4,.6);text(g,word,3.6,flatMat('#2a1d38'),x,12.7,25.6,0,.4);bx(g,glow(c,1.8),x,3.2,25.2,30,.5,.5);}
 const beamMat=new THREE.MeshBasicMaterial({color:'#e9d8ff',transparent:true,opacity:NIGHT?.22:.0,depthWrite:false,blending:THREE.AdditiveBlending});
 if(NIGHT)for(const [x,ang] of [[-26,.35],[26,-.35]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(9,1,160,16,1,true),beamMat);b.position.set(x,22+70,10);b.rotation.z=ang;b.rotation.x=-.2;b.castShadow=false;g.add(b);}
}
// The hip-hop studio compound in West Midtown: brick warehouse, a painted mural wall, the gold star, a tour bus out front.
function buildStudio(g){
 boxWin(g,'brick','#b5654a','#5d4a44',0,0,0,84,22,56);
 boxWin(g,'glass','#d7e6f7','#cfd6e2',-22,22,-6,36,12,34);
 bx(g,flatMat('#2a2a30'),20,22,-4,30,3,26);
 // the mural on the street wall
 const mural=canvasTex(512,128,(c,w,h)=>{const cols=['#ff4fb0','#ffd24a','#4fe3ff','#7a4fd6','#3fd18a','#ff7a3d'];for(let i=0;i<14;i++){c.fillStyle=pick(cols);c.beginPath();c.ellipse(rnd()*w,rnd()*h,rr(30,90),rr(20,50),rnd()*3,0,7);c.fill();}c.lineWidth=10;for(let i=0;i<5;i++){c.strokeStyle=pick(cols);c.beginPath();c.moveTo(rnd()*w,rnd()*h);c.bezierCurveTo(rnd()*w,rnd()*h,rnd()*w,rnd()*h,rnd()*w,rnd()*h);c.stroke();}c.fillStyle='#fff';c.font='bold 70px sans-serif';c.textAlign='center';c.fillText('ATL',w/2,h*.72);},false);
 const mm=new THREE.Mesh(new THREE.PlaneGeometry(80,18),new THREE.MeshStandardMaterial({map:mural,roughness:.8,emissive:new THREE.Color('#ffffff'),emissiveMap:mural,emissiveIntensity:NIGHT?.25:0}));mm.position.set(0,10,28.2);g.add(mm);
 const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?7.5:18,a=i*Math.PI/5-Math.PI/2;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:4,bevelEnabled:true,bevelSize:1,bevelThickness:1}),new THREE.MeshStandardMaterial({color:'#ffd24a',metalness:.6,roughness:.25,emissive:new THREE.Color('#ffb81a'),emissiveIntensity:NIGHT?1.4:.2}));
 star.position.set(-22,58,-6);g.add(star);g.add(mesh(GEO.cyl8,DARK,-22,42,-7,1,10,1));
 text(g,'BANKHEAD SOUND',5,flatMat('#ffffff'),20,25.5,9.2,0,.8,45.2);
 // tour bus and black SUVs at the curb
 bx(g,flatMat('#1f1f26'),-18,0,42,46,10,10);bx(g,flatMat('#c9a35a'),-18,6,47.1,46,1,.2);
 for(let i=0;i<3;i++){bx(g,flatMat('#14161c'),18+i*12,0,42,7,4.4,12);bx(g,flatMat('#2b3443'),18+i*12,4.4,43,6.2,2.2,7);}
}
// The film studios: rows of big sound stages, a water tower and a gate.
function buildBacklot(g){
 const cream=flatMat('#e9e2d4'),roof=flatMat('#c9cdd2');
 const stages=[[-75,-35],[-25,-35],[25,-35],[75,-35],[-75,32],[-25,32],[25,32]];
 stages.forEach(([x,z],i)=>{bx(g,cream,x,0,z,42,24,52);bx(g,roof,x,24,z,43,1.2,53);bx(g,flatMat('#7e8792'),x,0,z+26.2,14,16,.4);text(g,String(i+1),10,flatMat('#2f6db0'),x,6,z+26.5,0,.5);});
 for(const [dx,dz] of [[-6,-6],[6,-6],[-6,6],[6,6]])g.add(mesh(GEO.cyl8,flatMat('#8a8f99'),78+dx,18,32+dz,.8,36,.8));
 g.add(mesh(new THREE.CylinderGeometry(12,12,18,24),flatMat('#e8e2d4'),78,44,32));
 g.add(mesh(new THREE.ConeGeometry(13,8,24),flatMat('#2f6db0'),78,57,32));
 text(g,'STUDIOS',4,flatMat('#2f6db0'),78,40,44.2,0,.5);
 bx(g,cream,-30,0,76,6,18,6);bx(g,cream,30,0,76,6,18,6);bx(g,flatMat('#2f6db0'),0,18,76,70,6,6);
 text(g,'PEACHTREE FILM STUDIOS',4.2,WHITE,0,18.8,79.2,0,.4,58);
 for(let i=0;i<5;i++)bx(g,WHITE,118,0,-48+i*18,9,6,24);
 for(let i=0;i<6;i++)bx(g,flatMat(pick(['#f6f2ea','#2b3443','#c43252'])),-110,0,-40+i*14,8,7,10);
}
function buildJet(g){
 const w=WHITE,trim=flatMat('#c43252');
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(4,44,8,16),w);body.rotation.z=Math.PI/2;body.position.y=7;g.add(body);
 bx(g,trim,0,5.6,0,46,1,8.2);
 const wing=new THREE.Shape();wing.moveTo(-6,0);wing.lineTo(6,0);wing.lineTo(-4,26);wing.lineTo(-10,26);wing.lineTo(-6,0);
 for(const sgn of [1,-1]){const geo=new THREE.ExtrudeGeometry(wing,{depth:1,bevelEnabled:false});const m=new THREE.Mesh(geo,w);m.rotation.x=sgn*Math.PI/2;m.position.set(0,5.5,0);g.add(m);}
 const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(10,0);fin.lineTo(6,14);fin.lineTo(1,14);
 const f=new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{depth:1,bevelEnabled:false}),trim);f.position.set(17,9,-.5);g.add(f);
 for(const sgn of [1,-1])g.add(mesh(GEO.cyl,flatMat('#c9ced8'),12,9,sgn*6,2.4,8,2.4).rotateZ(Math.PI/2));
 bx(g,flatMat('#c43252'),-12,0,14,4,.3,16);
}
function buildAirfield(g){
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-30,0,-48,80,14,24);
 bx(g,WHITE,-30,14,-48,84,2,28);
 for(const x of [36,72]){const h=new THREE.Mesh(new THREE.CylinderGeometry(18,18,40,24,1,false,0,Math.PI),flatMat('#c9ced8'));h.rotation.z=Math.PI/2;h.rotation.y=Math.PI/2;h.position.set(x,0,-46);g.add(h);}
 text(g,'HARTSFIELD-JACKSON',5,flatMat('#c43252'),-30,6,-35.8,0,.5,64);
 g.add(mesh(GEO.cyl,WHITE,-90,16,-40,4,32,4));g.add(mesh(new THREE.CylinderGeometry(8,6,7,12),GLASSD,-90,35,-40));g.add(mesh(new THREE.CylinderGeometry(9,9,1.5,12),WHITE,-90,39,-40));
}
function buildYacht(g){
 const hull=new THREE.Shape();hull.moveTo(-34,-9);hull.lineTo(22,-9);hull.quadraticCurveTo(40,-6,46,0);hull.quadraticCurveTo(40,6,22,9);hull.lineTo(-34,9);hull.lineTo(-34,-9);
 const h=new THREE.ExtrudeGeometry(hull,{depth:7,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2});h.rotateX(-Math.PI/2);
 g.add(mesh(h,WHITE,0,-1,0));
 bx(g,flatMat('#1f3550'),5,4,0,74,1.6,18.6);
 const deck=(x,y,w,d,hh)=>{const s=new THREE.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2-6,-d/2);s.quadraticCurveTo(w/2,0,w/2-6,d/2);s.lineTo(-w/2,d/2);const e=new THREE.ExtrudeGeometry(s,{depth:hh,bevelEnabled:false});e.rotateX(-Math.PI/2);g.add(mesh(e,WHITE,x,y,0));bx(g,flatMat('#1f3550'),x+1,y+hh*.35,0,w-8,hh*.45,d+.4);};
 deck(-2,6,52,15,5);deck(-6,11,36,12,4.4);deck(-10,15.4,20,9,3.6);
 g.add(mesh(GEO.cyl8,WHITE,-8,22,0,.6,6,.6));
 bx(g,flatMat('#7fd4e8',{roughness:.1}),-24,6.1,0,8,.4,8);
}
// A Buckhead estate: a big brick-and-white Georgian house with columns, a long drive, the pool and a tennis court.
function buildHome(g){
 bx(g,flatMat('#a7c47a'),0,0,0,124,.6,92);
 boxWin(g,'brick','#c98a6a','#5a5c66',0,.6,-16,76,22,32);
 g.add(mesh(GEO.hip,flatMat('#4f5560'),0,22.6,-16,80,12,36));
 boxWin(g,'brick','#c98a6a','#5a5c66',-46,.6,-12,24,14,24);boxWin(g,'brick','#c98a6a','#5a5c66',46,.6,-12,24,14,24);
 columns(g,WHITE,-16,16,1.5,.6,20,6,1.4);bx(g,WHITE,0,20.6,1.5,38,2,6);g.add(mesh(GEO.gable,WHITE,0,22.6,1.5,38,9,6));
 bx(g,flatMat('#d9cdb7'),0,0,24,44,.8,16);
 bx(g,new THREE.MeshStandardMaterial({color:'#3fc3e6',roughness:.08,metalness:.1,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.2:.12}),-36,.5,28,34,1,12);
 bx(g,flatMat('#4f8a5a'),40,.4,30,30,.6,18);bx(g,WHITE,40,1,30,.4,.4,18);
 for(let i=0;i<12;i++)bx(g,flatMat('#4f8f3a'),-58+i*10.5,0,44,9,4,3);
 bx(g,flatMat('#d7d0c2'),0,0,56,12,.6,24);
}
// The Ferris wheel by the Olympic park.
function buildWheel(g){
 const fw=new THREE.Group();fw.rotation.y=YAW;g.add(fw);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(30,1,8,48),WHITE);ring.position.y=36;fw.add(ring);const r2=ring.clone();r2.position.z=-3;fw.add(r2);
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const sp=new THREE.Mesh(GEO.boxg,WHITE);sp.scale.set(.5,30,.5);sp.position.set(Math.cos(a)*15,36+Math.sin(a)*15,-1.5);sp.rotation.z=a-Math.PI/2;fw.add(sp);
  const cab=new THREE.Mesh(GEO.boxg,glow(['#e2558f','#2f8ce0','#f2c14e','#3fa36b'][i%4],1.2));cab.scale.set(4,4,4);cab.position.set(Math.cos(a)*30,36+Math.sin(a)*30-3,-1.5);fw.add(cab);}
 for(const sx of [-1,1]){const leg=new THREE.Mesh(GEO.boxg,WHITE);leg.scale.set(1.2,40,1.2);leg.position.set(sx*10,18,-1.5);leg.rotation.z=sx*.28;fw.add(leg);}
}
// The aquarium: a long glass hull like a ship's bow.
function buildAquarium(g){
 const s=new THREE.Shape();s.moveTo(-50,-22);s.lineTo(30,-22);s.quadraticCurveTo(62,0,30,22);s.lineTo(-50,22);s.lineTo(-50,-22);
 const e=new THREE.ExtrudeGeometry(s,{depth:20,bevelEnabled:true,bevelSize:4,bevelThickness:6,bevelSegments:3});e.rotateX(-Math.PI/2);
 g.add(mesh(e,new THREE.MeshStandardMaterial({color:'#7fb7d6',roughness:.15,metalness:.4,envMap:ENV,envMapIntensity:.5,emissive:new THREE.Color('#2f8cc0'),emissiveIntensity:NIGHT?.6:.02}),0,0,0));
}
// The market on the BeltLine: a huge brick building with a water tower and a rooftop amusement deck.
function buildMarket(g){
 boxWin(g,'brick','#b0603f','#6b5248',0,0,0,140,34,62);
 boxWin(g,'brick','#b0603f','#6b5248',0,34,-4,56,26,34);
 bx(g,flatMat('#4a4048'),0,60,-4,58,1.6,36);
 for(const [dx,dz] of [[-5,-5],[5,-5],[-5,5],[5,5]])g.add(mesh(GEO.cyl8,flatMat('#4a4048'),dx-6,70,dz-6,.7,20,.7));
 g.add(mesh(new THREE.CylinderGeometry(10,10,14,20),flatMat('#6b5248'),-6,86,-6));g.add(mesh(new THREE.ConeGeometry(11,6,20),flatMat('#4a4048'),-6,96,-6));
 text(g,'MARKET',6,glow('#f4e7c8',1.6),0,48,13.2,0,.6);
 for(let i=0;i<6;i++)bx(g,flatMat(pick(['#e2558f','#f2c14e','#2f8ce0'])),-58+i*12,34,22,8,5,8);
}
// Signature towers: the gold-crowned spire, the glass cylinder, the copper-roofed gothic tower, the twin crowns.
function towerSpire(g){// a tall setback tower with an open gold lattice pyramid and a needle
 boxWin(g,'plain','#e6d8c6','#cdbfae',0,0,0,52,190,52);
 boxWin(g,'plain','#e6d8c6','#cdbfae',0,190,0,44,26,44);boxWin(g,'plain','#e6d8c6','#cdbfae',0,216,0,36,18,36);
 const gold=new THREE.MeshStandardMaterial({color:'#e8b84a',metalness:.7,roughness:.25,envMap:ENV,envMapIntensity:.6,emissive:new THREE.Color('#ffb52e'),emissiveIntensity:NIGHT?1.1:.08,wireframe:false});
 const pyr=new THREE.Mesh(new THREE.ConeGeometry(25,52,4,6,true).rotateY(Math.PI/4),new THREE.MeshStandardMaterial({color:'#e8b84a',metalness:.7,roughness:.3,wireframe:true,emissive:new THREE.Color('#ffb52e'),emissiveIntensity:NIGHT?1.4:.1}));pyr.position.y=260;g.add(pyr);
 g.add(mesh(new THREE.ConeGeometry(24,50,4,1).rotateY(Math.PI/4),new THREE.MeshStandardMaterial({color:'#d9a63e',metalness:.6,roughness:.35,transparent:true,opacity:.35,emissive:new THREE.Color('#ffb52e'),emissiveIntensity:NIGHT?.6:.05}),0,259,0));
 g.add(mesh(GEO.cyl8,gold,0,300,0,1,40,1));
}
function towerCylinder(g){cylWin(g,'glass','#a9cbe0',0,0,0,24,200,32);g.add(mesh(new THREE.CylinderGeometry(26,26,10,32),GLASSD,0,205,0));g.add(mesh(new THREE.CylinderGeometry(20,20,6,32),flatMat('#cfd4da'),0,213,0));}
function towerGothic(g){boxWin(g,'plain','#ece3d4','#cfc3b0',0,0,0,46,168,40);g.add(mesh(GEO.pyr,flatMat('#4f8a7a',{metalness:.3,roughness:.5}),0,168,0,50,40,44));for(const [x,z] of [[-23,-20],[23,-20],[-23,20],[23,20]])g.add(mesh(GEO.pyr,flatMat('#4f8a7a'),x,168,z,6,18,6));g.add(mesh(GEO.cyl8,GOLD,0,212,0,.8,10,.8));}
function towerTwinCrown(g){boxWin(g,'plain','#efe7da','#d8cdbc',0,0,0,56,150,40);for(const x of [-16,16]){boxWin(g,'plain','#efe7da','#d8cdbc',x,150,0,20,20,30);g.add(mesh(new THREE.CylinderGeometry(9,11,8,12,1,true),flatMat('#d8cdbc'),x,174,0));}}
function towerStepped(g){boxWin(g,'glass','#b9cad9','#c9cfd6',0,0,0,58,120,46);boxWin(g,'glass','#b9cad9','#c9cfd6',-6,120,0,44,34,36);boxWin(g,'glass','#b9cad9','#c9cfd6',-10,154,0,30,22,26);g.add(mesh(GEO.pyr,flatMat('#cfd4da'),-10,176,0,26,12,22));}
function towerSail(g){// a slim glass tower with a sloped crown, Buckhead style
 boxWin(g,'glass','#cde3ee','#d0d6dc',0,0,0,40,130,34);const s=new THREE.Shape();s.moveTo(-20,0);s.lineTo(20,0);s.lineTo(20,30);s.lineTo(-20,6);const e=new THREE.ExtrudeGeometry(s,{depth:34,bevelEnabled:false});e.translate(0,0,-17);g.add(mesh(e,GLASSD,0,130,0));}

// ---------- trees ----------
const trees=[];
function tree(x,z,s=1,kind=0){trees.push({x,z,s,kind});}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),pineG=new THREE.ConeGeometry(1,2.6,7).translate(0,.6,0),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const oaks=trees.filter(t=>!t.kind),pines=trees.filter(t=>t.kind);
 const cols=['#5d9e45','#6fae4c','#4f8f3d','#7cb850','#5a9a52','#6a9f48','#8fb85a'];
 const m=new THREE.Matrix4(),c=new THREE.Color();
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),oaks.length),pine=new THREE.InstancedMesh(pineG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),pines.length);
 const all=oaks.concat(pines),trunk=new THREE.InstancedMesh(trunkG,flatMat('#7a5a3a'),all.length);
 oaks.forEach((t,i)=>{const s=t.s*rr(5,7.5);m.compose(new THREE.Vector3(t.x,s*1.2+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.85,1.1),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(cols)).offsetHSL(0,0,rr(-.04,.04)));});
 pines.forEach((t,i)=>{const s=t.s*rr(4,5.5);m.compose(new THREE.Vector3(t.x,s*1.6+2,t.z),new THREE.Quaternion(),new THREE.Vector3(s,s*1.3,s));pine.setMatrixAt(i,m);pine.setColorAt(i,c.set(pick(['#3f7a3e','#477f45','#356b39'])).offsetHSL(0,0,rr(-.03,.03)));});
 all.forEach((t,i)=>{const s=t.s*6;m.compose(new THREE.Vector3(t.x,s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(i,m);});
 for(const o of [crown,pine,trunk]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}

// ---------- the ground painting ----------
const CW=8192,cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0);
const cx=x=>(x-WB.x0)*cs,cz=z=>(z-WB.z0)*cs;
let groundCanvas,G;
function mapPath(g,pts,close=true){g.beginPath();pts.forEach(([mx,my],i)=>{const w=m2w(mx,my);i?g.lineTo(cx(w.x),cz(w.z)):g.moveTo(cx(w.x),cz(w.z));});if(close)g.closePath();}
function worldPath(g,pts,close=false){g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));if(close)g.closePath();}
function strokeWorld(pts,w,color,dash=null){G.strokeStyle=color;G.lineWidth=w*cs;G.setLineDash(dash?dash.map(d=>d*cs):[]);worldPath(G,pts);G.stroke();G.setLineDash([]);}
function fillQuad(P,color){G.fillStyle=color;worldPath(G,P,true);G.fill();}
function paintBase(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;G=c.getContext('2d');
 G.fillStyle='#d4cbb9';G.fillRect(0,0,c.width,c.height);
 // a faint red-clay mottling, Georgia's soil showing through
 for(let i=0;i<900;i++){const x=rnd()*c.width,y=rnd()*c.height,r=rr(40,220);const gr=G.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${rnd()<.5?196:170},${rnd()<.5?140:160},${rnd()<.5?110:130},.10)`);gr.addColorStop(1,'rgba(0,0,0,0)');G.fillStyle=gr;G.fillRect(x-r,y-r,r*2,r*2);}
 for(let i=0;i<60000;i++){G.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?250:110},${rnd()<.5?240:100},.05)`;G.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
}
function paintParks(){
 for(const p of PARKS){G.fillStyle='#a5c97a';mapPath(G,p.poly);G.fill();G.strokeStyle='#e9e1cf';G.lineWidth=6*cs;G.stroke();}
 // Piedmont's lake, meadow and paths
 const P=PARKS[0];G.fillStyle='#b4d48a';mapPath(G,[[1240,270],[1300,256],[1340,270],[1320,310],[1260,315]]);G.fill();
 G.fillStyle='#5fb0d2';mapPath(G,PIEDMONT_LAKE);G.fill();G.strokeStyle='#e9f6f8';G.lineWidth=1.6*cs;G.stroke();
 G.strokeStyle='#efe6d2';G.lineWidth=4*cs;G.lineCap='round';
 for(const pp of [[[1215,300],[1260,330],[1290,365],[1330,395]],[[1300,236],[1310,280],[1370,300],[1400,340]],[[1222,358],[1270,345],[1300,318]]]){worldPath(G,path(pp,6));G.stroke();}
 // Centennial: the rings fountain plaza
 const C=PARKS[1];G.fillStyle='#e8dfcc';mapPath(G,[[835,605],[875,603],[880,630],[840,635]]);G.fill();
 const cc=m2w(858,618);G.lineWidth=1.4*cs;['#2f6db0','#222','#c43252','#f2c14e','#3fa36b'].forEach((col,i)=>{G.strokeStyle=col;G.beginPath();G.arc(cx(cc.x+(i%3)*9-9+(i>2?4.5:0)),cz(cc.z+(i>2?5:0)),4*cs,0,7);G.stroke();});
}
function paintWater(){
 G.lineJoin='round';G.lineCap='round';
 G.strokeStyle='#c8b98f';G.lineWidth=(RIVER_W+12)*cs*1.25;worldPath(G,path(RIVER,6));G.stroke();
 G.strokeStyle='#3f8fb5';G.lineWidth=RIVER_W*cs*1.25;G.stroke();
 G.strokeStyle='#4f9fc4';G.lineWidth=RIVER_W*cs*.55;G.stroke();
 // the lake: shore, shallows, then deep water
 G.fillStyle='#d8c79a';mapPath(G,LAKE.map(([x,y])=>[x+8,y-10]));G.fill();
 const t=m2w(0,860),b=m2w(0,1300);const gr=G.createLinearGradient(0,cz(t.z),0,cz(b.z));gr.addColorStop(0,'#3aa7c6');gr.addColorStop(1,'#1d6898');
 G.fillStyle=gr;mapPath(G,LAKE);G.fill();
 G.save();mapPath(G,LAKE);G.clip();G.strokeStyle='rgba(140,225,235,.5)';G.lineWidth=22*cs;mapPath(G,LAKE);G.stroke();G.strokeStyle='rgba(255,255,255,.8)';G.lineWidth=2*cs;G.stroke();
 for(let i=0;i<300;i++){const mx=rr(-100,380),my=rr(850,1250);if(!isLake({x:mx,y:my})||polyDist({x:mx,y:my},LAKE)<12)continue;const w=m2w(mx,my);G.fillStyle=`rgba(255,255,255,${rr(.12,.32)})`;G.fillRect(cx(w.x),cz(w.z),rr(6,16)*cs,1.2*cs);}
 G.restore();
}
// ---------- streets ----------
const localStreets=[];// world polylines of the neighbourhood streets
const ROAD_W=11,SIDEWALK=3.5;
function paintLocal(){
 for(const s of localStreets)strokeWorld(s,ROAD_W+SIDEWALK*2,'#e9e2d4');
 for(const s of localStreets)strokeWorld(s,ROAD_W,'#62656f');
 for(const s of localStreets)if(plen(s)>60)strokeWorld(s,.7,'#e8d58a',[6,7]);
}
function paintArterials(){
 for(const k in ARTP)strokeWorld(ARTP[k],ART_HALF*2+SIDEWALK*2+2,'#e3dccd');
 for(const k in ARTP)strokeWorld(ARTP[k],ART_HALF*2,'#5a5d67');
 for(const k in ARTP){strokeWorld(offsetPath(ARTP[k],.9),.6,'#f3d36b');strokeWorld(offsetPath(ARTP[k],-.9),.6,'#f3d36b');strokeWorld(offsetPath(ARTP[k],5.5),.5,'#f4f1ea',[5,7]);strokeWorld(offsetPath(ARTP[k],-5.5),.5,'#f4f1ea',[5,7]);}
}
function paintHighways(){
 for(const k in HWP)strokeWorld(HWP[k],HW_HALF*2+12,'#c9c3b5');// verges
 for(const k in HWP)strokeWorld(HWP[k],HW_HALF*2,'#4c4f58');
 for(const k in HWP){const p=HWP[k];for(const o of [-HW_HALF+2,HW_HALF-2])strokeWorld(offsetPath(p,o),.8,'#f4f1ea');
  for(const o of [-17,-11.5,-6,6,11.5,17])strokeWorld(offsetPath(p,o),.55,'#f4f1ea',[6,9]);
  for(const o of [-2.6,2.6])strokeWorld(offsetPath(p,o),.7,'#f3d36b');}
}
// the stack where the Connector meets I-20: loop ramps in the quadrants and a high flyover
const J=[1202,833];
const loopRamp=(sx,sy)=>{const c=[J[0]+sx*58,J[1]+sy*44],pts=[];const a0=Math.atan2(-sy,-sx);for(let i=0;i<=20;i++){const a=a0+(i/20-.5)*Math.PI*1.45;pts.push([c[0]+Math.cos(a)*40,c[1]+Math.sin(a)*30]);}return pts;};
const RAMPS=[
 {pts:loopRamp(-1,-1),fly:false},{pts:loopRamp(1,-1),fly:false},{pts:loopRamp(-1,1),fly:false},{pts:loopRamp(1,1),fly:false},
 {pts:[[1090,812],[1150,800],[1205,800],[1262,818],[1320,850],[1370,842]],fly:true},
 // Brookwood: I-85 slips into the Connector on a curved ramp
 {pts:[[1010,250],[985,262],[960,280],[955,300]],fly:false},
];
const RAMPP=RAMPS.map(r=>({...r,p:path(r.pts,5)}));
for(const r of RAMPP)if(!r.fly)addPath(r.p,9,'hw');
function paintRamps(){for(const r of RAMPP){if(r.fly)continue;strokeWorld(r.p,22,'#c9c3b5');strokeWorld(r.p,14,'#4c4f58');strokeWorld(offsetPath(r.p,5.6),.5,'#f4f1ea');strokeWorld(offsetPath(r.p,-5.6),.5,'#f4f1ea');}}
function paintBelt(){strokeWorld(BELTP,16,'#cfdcae');strokeWorld(BELTP,9,'#efe9dc');strokeWorld(BELTP,.6,'#c9b98f',[3,4]);}
function paintRail(){strokeWorld(RAILP,22,'#b9a993');strokeWorld(RAILP,16,'#9a8b78');
 for(const o of [-4.5,4.5]){const q=offsetPath(RAILP,o);strokeWorld(q,4.2,'#6e5a48',[1.2,1.6]);strokeWorld(offsetPath(q,-.9),.5,'#c9ccd2');strokeWorld(offsetPath(q,.9),.5,'#c9ccd2');}}
function railCars(){// a couple of freight trains standing on the line
 const L=plen(RAILP);for(const [f0,n] of [[L*.18,14],[L*.62,18]]){for(let i=0;i<n;i++){const [x,z,a]=pointAt(RAILP,f0+i*15);const m=gm(x,z);if(!inFrame(m,40)||roadHit(x,z,2,['art','hw']))continue;const [x2,z2]=[x-Math.sin(a)*4.5,z+Math.cos(a)*4.5];
  obox(flatMat(i===0?'#2f6db0':pick(['#8f4a38','#5d6b78','#b3863f','#3f6b4f','#6b4a5a'])),flatMat('#8a8f97'),x2,.4,z2,13,i===0?6.5:5.2,4.6,a);}}}
function paintPlots(){
 for(const p of plots){if(p.surface==='none')continue;G.fillStyle='#ece6d9';G.fillRect(cx(p.x0-3),cz(p.z0-3),(p.x1-p.x0+6)*cs,(p.z1-p.z0+6)*cs);G.fillStyle=p.surface;G.fillRect(cx(p.x0),cz(p.z0),(p.x1-p.x0)*cs,(p.z1-p.z0)*cs);}
}
function paintParking(x0,z0,x1,z1,ang=0){// a surface lot with stripes
 const c=(x0+x1)/2,d=(z0+z1)/2;G.save();G.translate(cx(c),cz(d));G.rotate(ang);G.fillStyle='#64676f';G.fillRect(-(x1-x0)/2*cs,-(z1-z0)/2*cs,(x1-x0)*cs,(z1-z0)*cs);
 G.fillStyle='#e9e6de';for(let x=-(x1-x0)/2+3;x<(x1-x0)/2-3;x+=4.2){G.fillRect(x*cs,-(z1-z0)/2*cs+2*cs,.5*cs,8*cs);G.fillRect(x*cs,(z1-z0)/2*cs-10*cs,.5*cs,8*cs);}G.restore();
}

// ---------- districts: local grids at their own angles, warped so streets curve ----------
// origin and poly in map units; ang in world radians; pu/pv block pitch; warp amplitude; zone decides the buildings.
const DISTRICTS=[
 {id:'midtown',poly:[[895,175],[1205,170],[1215,250],[1205,410],[1070,430],[950,420],[915,330]],origin:[1050,300],ang:0,pu:64,pv:58,warp:0,zone:'cbd',core:[1060,320],coreR:200,hmax:200},
 {id:'downtown',poly:[[860,455],[1080,450],[1150,540],[1170,640],[1150,760],[1010,770],[880,720],[845,600]],origin:[990,600],ang:-.42,pu:58,pv:56,warp:0,zone:'cbd',core:[990,590],coreR:190,hmax:210},
 {id:'westmidtown',poly:[[430,235],[690,220],[880,230],[910,330],[880,425],[600,440],[420,440]],origin:[650,330],ang:.06,pu:70,pv:62,warp:3,zone:'loft'},
 {id:'buckhead',poly:[[1000,-60],[1460,-60],[1450,70],[1300,90],[1150,110],[1010,120]],origin:[1200,30],ang:.12,pu:62,pv:58,warp:2,zone:'cbd',core:[1180,20],coreR:220,hmax:170},
 {id:'estates',poly:[[1460,-60],[2100,-60],[2100,20],[1880,60],[1650,90],[1460,110]],origin:[1700,40],ang:.3,pu:84,pv:76,warp:14,zone:'estate'},
 {id:'virginia',poly:[[1470,140],[2100,90],[2100,470],[1700,440],[1470,420]],origin:[1780,290],ang:-.18,pu:84,pv:72,warp:14,zone:'res'},
 {id:'o4w',poly:[[1215,420],[1470,440],[1700,460],[2100,490],[2100,700],[1700,700],[1300,670],[1170,560]],origin:[1520,580],ang:.28,pu:76,pv:68,warp:12,zone:'mixed'},
 {id:'cabbagetown',poly:[[1215,690],[1700,710],[2100,720],[2100,800],[1460,780],[1250,770]],origin:[1600,750],ang:.05,pu:76,pv:66,warp:10,zone:'res'},
 {id:'grantpark',poly:[[1250,880],[1700,860],[2100,880],[2100,1300],[1500,1300],[1250,1300]],origin:[1600,1100],ang:-.12,pu:84,pv:74,warp:16,zone:'res'},
 {id:'summerhill',poly:[[880,880],[1160,880],[1160,1300],[860,1300]],origin:[1020,1080],ang:.18,pu:80,pv:70,warp:12,zone:'res'},
 {id:'castleberry',poly:[[700,740],[860,740],[870,880],[700,880]],origin:[780,810],ang:-.3,pu:52,pv:48,warp:4,zone:'loft'},
 {id:'westend',poly:[[380,880],[870,890],[860,1300],[380,1300]],origin:[640,1100],ang:.1,pu:84,pv:74,warp:16,zone:'res'},
 {id:'vinecity',poly:[[200,460],[680,450],[690,690],[640,880],[300,880],[220,700]],origin:[450,600],ang:-.08,pu:82,pv:72,warp:13,zone:'res'},
 {id:'northwest',poly:[[180,-60],[690,-60],[690,215],[420,240],[180,290]],origin:[440,100],ang:.2,pu:84,pv:74,warp:16,zone:'res'},
 {id:'filler',filler:true,origin:[1000,600],ang:.35,pu:80,pv:70,warp:16,zone:'res'},
 {id:'ansley',poly:[[1210,110],[1460,100],[1465,240],[1410,240],[1300,228],[1215,245]],origin:[1340,170],ang:-.1,pu:80,pv:70,warp:13,zone:'res'},
];
const PALETTE={
 res:['#f7e3cc','#f1d2bd','#e9dccb','#d9e4ea','#f4ead8','#e6d3c3','#dfe8d8','#f2dcc2','#ffffff','#c9d6de'],
 resRoof:['#5a5f6b','#6b6f78','#7a5a4c','#4f5560','#8a6a5a','#6f6a62','#a2593f'],
 mid:['#efe4d4','#e9d2c2','#d8dde6','#f2e8da','#e3d3c8','#f6dcc8','#d6e2e6'],
 tower:['#cfe4f2','#d9e8f0','#e8dfd4','#e0e6ee','#dde9e3','#f0e2d6'],
 brick:['#b5654a','#a85a42','#9c4f3a','#c2714f','#8f4a38'],
 roofFlat:['#d4cfc6','#c9c4bb','#dcd6cc','#bfc6c9','#d9cfc2','#b9b4ab'],
};
let LRECTS=[];
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
function blocksView(cx_,cz_,r,h){// would a building here stand in front of a landmark?
 const s=screenRect({min:{x:cx_-r,y:0,z:cz_-r},max:{x:cx_+r,y:h,z:cz_+r}}),footY=gm(cx_,cz_+r).y;
 return LRECTS.some(L=>s.x1>L.x0-6&&s.x0<L.x1+6&&s.y1>L.y0-40&&s.y0<L.y1&&footY>L.foot.y);
}
// footprints already built on, so districts, frontage and fillers never overlap
const occ=new Map(),OC=30;
function occFree(x,z,r){for(let i=Math.floor((x-r-40)/OC);i<=Math.floor((x+r+40)/OC);i++)for(let j=Math.floor((z-r-40)/OC);j<=Math.floor((z+r+40)/OC);j++){for(const o of occ.get(i+','+j)||[])if(Math.hypot(o.x-x,o.z-z)<o.r+r)return false;}return true;}
function occAdd(x,z,r){const k=Math.floor(x/OC)+','+Math.floor(z/OC);if(!occ.has(k))occ.set(k,[]);occ.get(k).push({x,z,r});}
function lotOk(P,pad=2){// P: world corners
 for(const [x,z] of P.concat([[(P[0][0]+P[2][0])/2,(P[0][1]+P[2][1])/2]])){const m=gm(x,z);if(roadHit(x,z,pad)||inPlot(x,z,4)||isWater(m,6)||parkAt(m,4)||beltDist(m)<14)return false;}
 return true;
}
function buildDistricts(){
 for(const D of DISTRICTS){
  const o=m2w(...D.origin),c=Math.cos(D.ang),s=Math.sin(D.ang),ph=rr(0,6);
  const P=(u,v)=>{const wu=D.warp*Math.sin(v*.55+ph)+D.warp*.5*Math.sin(u*.9+v*.3),wv=D.warp*Math.sin(u*.6+ph*1.3);const lu=u*D.pu+wu,lv=v*D.pv+wv;return [o.x+lu*c-lv*s,o.z+lu*s+lv*c];};
  const inside=D.filler?(x,z)=>{const m=gm(x,z);return inFrame(m,120)&&!DISTRICTS.some(o=>o!==D&&inPoly(m,o.poly));}:(x,z,pad=0)=>{const m=gm(x,z);return inPoly(m,D.poly)&&(pad<=0||polyDist(m,D.poly)>pad);};
  const N=D.filler?28:16;
  // streets: lines of constant u and constant v, cut where they leave the district or meet a highway, water or a landmark
  const run=(pts)=>{let cur=[];const flushRun=()=>{if(cur.length>3)localStreets.push(cur);cur=[];};
   for(const [x,z] of pts){const m=gm(x,z);const ok=inside(x,z)&&!roadHit(x,z,4,['hw','rail'])&&!isWater(m,4)&&!inPlot(x,z,2)&&!parkAt(m,-2);if(ok)cur.push([x,z]);else flushRun();}flushRun();};
  for(let u=-N;u<=N;u++){const pts=[];for(let v=-N;v<=N;v+=.125)pts.push(P(u,v));run(pts);}
  for(let v=-N;v<=N;v++){const pts=[];for(let u=-N;u<=N;u+=.125)pts.push(P(u,v));run(pts);}
  // blocks
  for(let u=-N;u<N;u++)for(let v=-N;v<N;v++){
   const a=P(u,v),b=P(u+1,v),d=P(u,v+1),e=P(u+1,v+1),mc=[(a[0]+e[0])/2,(a[1]+e[1])/2];
   if(!inside(mc[0],mc[1],8))continue;
   const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),bw=Math.hypot(b[0]-a[0],b[1]-a[1])-ROAD_W-SIDEWALK*2-2,bd=Math.hypot(d[0]-a[0],d[1]-a[1])-ROAD_W-SIDEWALK*2-2;
   if(bw<12||bd<12)continue;
   const m=gm(...mc);
   let zone=D.zone;if(zone==='mixed')zone=beltDist(m)<90||rnd()<.25?'loft':'res';
   if(zone==='cbd'&&Math.hypot(m.x-D.core[0],(m.y-D.core[1])*1.2)>D.coreR)zone='mid';
   const nx=zone==='res'?Math.round(rr(2,3)):zone==='estate'?1:zone==='cbd'?Math.round(rr(1,2)):Math.round(rr(1,3)),nz=zone==='res'?2:zone==='estate'?1:Math.round(rr(1,2));
   const cu=Math.cos(ang),su=Math.sin(ang);
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const lw=bw/nx,ld=bd/nz,lu=-bw/2+lw*(i+.5),lv=-bd/2+ld*(j+.5);
    const lx=mc[0]+lu*cu-lv*su,lz=mc[1]+lu*su+lv*cu;
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[lx+(p*lw/2)*cu-(q*ld/2)*su,lz+(p*lw/2)*su+(q*ld/2)*cu]);
    if(!inside(lx,lz))continue;
    const lr=Math.min(lw,ld)/2*.9;
    if(!lotOk(corners)||!occFree(lx,lz,lr)){// odd leftovers become a little green or a car park, not more buildings
     const mm=gm(lx,lz);if(!isWater(mm,2)&&!inPlot(lx,lz,2)&&!roadHit(lx,lz,0)){if(zone==='res'&&rnd()<.4)fillQuad(corners,'#b9cc93');}
     continue;}
    occAdd(lx,lz,lr);building(zone,lx,lz,lw,ld,ang,D,corners,j===nz-1);
   }
   // street trees, sparingly
   if((zone==='res'||zone==='estate')&&rnd()<.55){const t=rr(.2,.8),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;const tx=x+(-su)*(ROAD_W/2+SIDEWALK+2),tz=z+cu*(ROAD_W/2+SIDEWALK+2);if(!roadHit(tx,tz,1)&&!inPlot(tx,tz,2)&&inside(tx,tz))tree(tx,tz,rr(.7,.95),rnd()<.2?1:0);}
  }
 }
}
// shops, offices and lofts lining the arterials, turned to follow each curve of the road
function districtAt(m){return DISTRICTS.find(D=>!D.filler&&inPoly(m,D.poly))||DISTRICTS.find(D=>D.filler);}
function frontage(){
 for(const k in ARTP){const p=ARTP[k],L=plen(p);
  for(const side of [1,-1])for(let f=rr(5,20);f<L;f+=rr(4,12)){
   const [x0,z0,a]=pointAt(p,f),D=districtAt(gm(x0,z0));let zone=D.zone;if(zone==='mixed')zone='loft';if(zone==='estate')continue;
   if(k==='peachtree'&&(zone==='res'||zone==='loft')&&gm(x0,z0).y<900)zone='mid';
   const m0=gm(x0,z0);if(zone==='cbd'&&Math.hypot(m0.x-D.core[0],(m0.y-D.core[1])*1.2)>D.coreR)zone='mid';
   const w=zone==='res'?rr(14,22):rr(18,34),d=zone==='res'?rr(12,18):rr(16,30),off=ART_HALF+SIDEWALK+2.5+d/2;
   const nx=-Math.sin(a)*side,nz=Math.cos(a)*side,x=x0+nx*off,z=z0+nz*off,ang=a;
   const c=Math.cos(ang),sn=Math.sin(ang),corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w/2*c-v*d/2*sn,z+u*w/2*sn+v*d/2*c]);
   const r=Math.min(w,d)/2*.95;if(!inFrame(gm(x,z),100)||!lotOk(corners,-.5)||!occFree(x,z,r)){f-=rr(0,4);continue;}
   occAdd(x,z,r);f+=w;
   if(zone==='res')building('shop',x,z,w,d,ang+(side<0?Math.PI:0),D,corners,true);else building(zone,x,z,w,d,ang+(side<0?Math.PI:0),D,corners,true);
  }}
}
function building(zone,x,z,w,d,ang,D,corners,front){
 if(zone==='shop'){const h=rr(7,13),col=pick(PALETTE.mid.concat(PALETTE.brick));fillQuad(corners,'#e3ddd0');obox(wallMat(rnd()<.4?'brick':'plain',col),flatMat(pick(PALETTE.roofFlat)),x,0,z,w-2,h,d-2,ang);
  obox(flatMat(pick(['#e2558f','#2f8ce0','#d8a028','#3fa36b','#c23fd1','#c43252'])),null,x+Math.sin(ang)*(d/2),3.8,z-Math.cos(ang)*(d/2),w*.8,.7,2.2,ang);return;}
 const m=gm(x,z);
 if(zone==='res'&&w>26&&d>22){const q=rnd();
  if(q<.03){// a white clapboard church with a steeple
   fillQuad(corners,'#d9d2c2');obox(wallMat('plain','#f7f4ee'),flatMat('#6b6f78'),x,0,z,Math.min(w-6,16),11,Math.min(d-6,26),ang);addGeo(flatMat('#6b6f78'),GEO.gable,M4(x,11,z,-ang,17,8,Math.min(d-6,26)+1));
   const fx=x+Math.sin(ang)*(Math.min(d-6,26)/2-3),fz=z-Math.cos(ang)*(Math.min(d-6,26)/2-3);obox(wallMat('plain','#f7f4ee'),flatMat('#f7f4ee'),fx,0,fz,6,20,6,ang);addGeo(flatMat('#f7f4ee'),GEO.pyr,M4(fx,20,fz,-ang,6.4,12,6.4));return;}
  if(q<.05){// a school: a low brick block and a playing field with a running track
   fillQuad(corners,'#c9c2b2');const c=Math.cos(ang),sn=Math.sin(ang),fx=x+c*w*.18,fz=z+sn*w*.18;
   G.save();G.translate(cx(fx),cz(fz));G.rotate(ang);G.fillStyle='#b04a3a';G.beginPath();G.ellipse(0,0,w*.3*cs,d*.36*cs,0,0,7);G.fill();G.fillStyle='#6fae4c';G.beginPath();G.ellipse(0,0,w*.24*cs,d*.27*cs,0,0,7);G.fill();G.strokeStyle='#fff';G.lineWidth=.4*cs;G.strokeRect(-w*.16*cs,-d*.16*cs,w*.32*cs,d*.32*cs);G.restore();
   obox(wallMat('brick','#b5654a'),flatMat('#9aa0a6'),x-c*w*.3,0,z-sn*w*.3,w*.3,9,d*.75,ang);return;}
  if(q<.07){// garden apartments around a courtyard
   fillQuad(corners,'#c2d09c');for(const [u,v,ww,dd] of [[0,-.32,.86,.26],[-.34,.12,.2,.6],[.34,.12,.2,.6]]){const c=Math.cos(ang),sn=Math.sin(ang),lu=u*w,lv=v*d;obox(wallMat(rnd()<.5?'brick':'plain',pick(PALETTE.res)),flatMat('#6b6f78'),x+lu*c-lv*sn,0,z+lu*sn+lv*c,ww*w,rr(10,14),dd*d,ang);}
   addGeo(flatMat('#41b8dd',{roughness:.1}),GEO.boxg,M4(x,.3,z+0,-ang,w*.25,.6,d*.18));return;}
 }
 if(zone==='res'){
  const paved=rnd()<.5;fillQuad(corners,paved?pick(['#e3dccd','#ddd3c1','#e8dfcf']):pick(['#b6cb8c','#bccf92','#afc684']));
  const hw=Math.min(w-6,rr(15,24)),hd=Math.min(d-8,rr(12,18)),h=rr(7,10.5),col=pick(PALETTE.res),rc=pick(PALETTE.resRoof);
  const off=-(d-hd)/2*.2,ox=x-Math.sin(ang)*off,oz=z+Math.cos(ang)*off;
  obox(wallMat(rnd()<.25?'brick':'plain',rnd()<.25?pick(PALETTE.brick):col),flatMat(rc),ox,0,oz,hw,h,hd,ang);
  const long=hw>hd;addGeo(flatMat(rc),rnd()<.6?GEO.gable:GEO.hip,rnd()<.6?M4(ox,h,oz,-ang+(long?Math.PI/2:0),long?hd+1.4:hw+1.4,rr(6,9),long?hw+1.4:hd+1.4):M4(ox,h,oz,-ang,hw+1.4,rr(5,7),hd+1.4));
  if(rnd()<.14)addGeo(flatMat('#41b8dd',{roughness:.1}),GEO.boxg,M4(ox+Math.sin(ang)*-(hd/2+6),.3,oz+Math.cos(ang)*(hd/2+6),-ang,9,.6,5));
  if(rnd()<.3)tree(x+rr(-w/3,w/3),z+rr(-d/3,d/3),rr(.7,1),rnd()<.25?1:0);
  return;
 }
 if(zone==='estate'){
  fillQuad(corners,'#b3c98a');const hw=Math.min(w-14,rr(26,38)),hd=Math.min(d-16,rr(18,24)),h=rr(12,16);
  obox(wallMat('brick',pick(['#c98a6a','#d9b9a0','#f2ece2','#bf7a5c'])),flatMat('#4f5560'),x,0,z,hw,h,hd,ang);
  addGeo(flatMat(pick(['#4f5560','#5d5f68','#6b5a50'])),GEO.hip,M4(x,h,z,-ang,hw+2,rr(7,10),hd+2));
  if(rnd()<.5)addGeo(flatMat('#41b8dd',{roughness:.1}),GEO.boxg,M4(x+Math.sin(ang)*(hd/2+10),.3,z-Math.cos(ang)*(hd/2+10),-ang,14,.6,7));
  for(let i=0;i<4;i++)tree(x+rr(-w/2.2,w/2.2),z+rr(-d/2.2,d/2.2),rr(.9,1.2),rnd()<.3?1:0);
  return;
 }
 if(zone==='industrial'){obox(flatMat(pick(['#d9d2c4','#cfc7b8','#c7cdd2'])),flatMat(pick(['#a7acb2','#b9b2a5'])),x,0,z,w-3,rr(10,16),d-3,ang);return;}
 // loft, mid and cbd
 const r=Math.max(w,d)/2;
 let h,kind,col;
 if(zone==='loft'){h=rr(12,34);kind=rnd()<.7?'brick':'plain';col=kind==='brick'?pick(PALETTE.brick):pick(PALETTE.mid);if(rnd()<.18){paintParking(x-w/2,z-d/2,x+w/2,z+d/2,ang);return;}}
 else if(zone==='mid'){h=rr(18,60);kind=rnd()<.35?'glass':rnd()<.3?'brick':'plain';col=kind==='glass'?pick(PALETTE.tower):kind==='brick'?pick(PALETTE.brick):pick(PALETTE.mid);if(rnd()<.1){paintParking(x-w/2,z-d/2,x+w/2,z+d/2,ang);return;}}
 else{const dc=Math.hypot(m.x-D.core[0],(m.y-D.core[1])*1.2)/D.coreR;h=rr(.35,1)*D.hmax*(1-dc*.65);if(rnd()<.15)h*=.5;kind=rnd()<.62?'glass':'plain';col=kind==='glass'?pick(PALETTE.tower):pick(PALETTE.mid);}
 let tries=0;while(blocksView(x,z,r,h)&&tries<6){h*=.6;tries++;}
 if(blocksView(x,z,r,h)){if(h<8)return;h=Math.min(h,10);}
 const wm=wallMat(kind,col),roof=flatMat(pick(PALETTE.roofFlat));
 const bw=w-2,bd=d-2;obox(wm,roof,x,0,z,bw,h,bd,ang);
 let top=h,tw=bw,td=bd;
 if(h>60&&rnd()<.75){const n=1+Math.floor(rnd()*2);for(let i=0;i<n;i++){tw*=rr(.62,.85);td*=rr(.62,.85);const hh=rr(14,40);obox(wm,roof,x,top,z,tw,hh,td,ang);top+=hh;}}
 if(top>110&&rnd()<.35)addGeo(flatMat('#cfd4da'),GEO.pyr,M4(x,top,z,-ang,tw*.9,rr(10,22),td*.9));
 else if(top>110&&rnd()<.5)addGeo(flatMat('#d8dde4',{metalness:.6,roughness:.3}),GEO.cyl8,M4(x,top+12,z,0,.8,24,.8));
 const nb=Math.floor(rr(1,4));for(let i=0;i<nb;i++){const sz=rr(3,7);obox(flatMat('#b9bcc2'),flatMat('#a9adb3'),x+rr(-.3,.3)*tw,top,z+rr(-.3,.3)*td,sz,rr(2,4),sz,ang);}
 if(zone==='loft'&&rnd()<.3)addGeo(flatMat('#6b5248'),GEO.cyl,M4(x+Math.cos(ang)*tw*.25,top+5,z+Math.sin(ang)*tw*.25,0,3,6,3));
 if(zone!=='cbd'&&rnd()<.15)obox(flatMat('#86b85e'),flatMat('#86b85e'),x,top,z,tw*.55,.6,td*.55,ang);
 if(zone!=='cbd'&&front&&rnd()<.4)obox(flatMat(pick(['#e2558f','#2f8ce0','#d8a028','#3fa36b','#c23fd1'])),null,x-Math.sin(ang)*(bd/2+1.2),4.2,z+Math.cos(ang)*(bd/2+1.2),bw*.8,.8,2.4,ang);
}

// ---------- 3D road furniture: medians, overpasses, the flyover, highway lights ----------
function roadFurniture(){
 // concrete median barrier down every highway
 for(const k in HWP)ribbon(flatMat('#e4e0d8'),HWP[k],.9,1.6,1.6,flatMat('#cfcac0'));
 // where a surface street crosses a highway it rides over on a bridge deck with parapets
 for(const ak in ARTP){const p=ARTP[ak];let cur=[];
  const flushB=()=>{if(cur.length>2){ribbon(flatMat('#d9d4ca'),cur,ART_HALF+5,2.2,2.2,flatMat('#bdb7ab'));ribbon(flatMat('#efebe3'),offsetPath(cur,ART_HALF+4.4),.6,3.6,1.4,flatMat('#efebe3'));ribbon(flatMat('#efebe3'),offsetPath(cur,-ART_HALF-4.4),.6,3.6,1.4,flatMat('#efebe3'));}cur=[];};
  for(const [x,z] of p){if(roadHit(x,z,ART_HALF+6,['hw']))cur.push([x,z]);else flushB();}flushB();}
 // the flyover: a deck that climbs, arcs over the stack and comes down, on round piers
 for(const r of RAMPP.filter(r=>r.fly)){const n=r.p.length,H=26,y=i=>H*Math.sin(Math.PI*i/(n-1))**.6+.2;
  ribbon(flatMat('#dcd7cd'),r.p,8,y,3,flatMat('#c2bcb0'));ribbon(flatMat('#5a5d66'),r.p,6.6,i=>y(i)+.05);
  for(let i=8;i<n-8;i+=10){const [x,z]=r.p[i];addGeo(CONCRETE,GEO.cyl,M4(x,y(i)/2,z,0,2.4,y(i),2.4));}}
}

// ---------- traffic: loops the app's cars drive ----------
// Headings are the sprite sheet's columns: HEADINGS steps round the compass, 0 is +x, a quarter turn later +z.
const HEADINGS=16;
const headingOf=(dx,dz)=>((Math.round(Math.atan2(dz,dx)/(Math.PI*2/HEADINGS))%HEADINGS)+HEADINGS)%HEADINGS;
function simplify(pts,eps){// Douglas-Peucker on [x,z]
 if(pts.length<3)return pts;let dmax=0,idx=0;const a=pts[0],b=pts.at(-1);for(let i=1;i<pts.length-1;i++){const d=segDist(pts[i][0],pts[i][1],a[0],a[1],b[0],b[1]);if(d>dmax){dmax=d;idx=i;}}
 if(dmax>eps)return simplify(pts.slice(0,idx+1),eps).slice(0,-1).concat(simplify(pts.slice(idx),eps));return [a,b];
}
// The street graph: arterials cut at their crossings.
function streetGraph(){
 const roads=Object.values(ARTP);
 const cuts=roads.map(()=>[]);// [index along road (fractional), node id]
 const nodes=[];
 const segX=(p,q,r,s)=>{const d=(q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0]);if(Math.abs(d)<1e-9)return null;const t=((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0]))/d,u=((r[0]-p[0])*(q[1]-p[1])-(r[1]-p[1])*(q[0]-p[0]))/d;return t>=0&&t<=1&&u>=0&&u<=1?[t,u]:null;};
 for(let a=0;a<roads.length;a++)for(let b=a+1;b<roads.length;b++){const A_=roads[a],B_=roads[b];
  for(let i=0;i<A_.length-1;i++)for(let j=0;j<B_.length-1;j++){const h=segX(A_[i],A_[i+1],B_[j],B_[j+1]);if(!h)continue;
   const x=A_[i][0]+(A_[i+1][0]-A_[i][0])*h[0],z=A_[i][1]+(A_[i+1][1]-A_[i][1])*h[0];
   // close crossings (T-junctions drawn slightly apart) merge into one node
   let id=nodes.findIndex(n=>Math.hypot(n[0]-x,n[1]-z)<14);if(id<0){id=nodes.length;nodes.push([x,z]);}
   cuts[a].push([i+h[0],id]);cuts[b].push([j+h[1],id]);}}
 // ends of roads touching another road (T-junctions): snap
 roads.forEach((r,a)=>{for(const end of [0,r.length-1]){const p=r[end];const n=nodes.findIndex(n=>Math.hypot(n[0]-p[0],n[1]-p[1])<16);if(n>=0&&!cuts[a].some(c=>c[1]===n))cuts[a].push([end,n]);}});
 const edges=[];// {a,b,pts}
 const ptAt=(r,f)=>{const i=Math.min(r.length-2,Math.floor(f)),u=f-i;return [r[i][0]+(r[i+1][0]-r[i][0])*u,r[i][1]+(r[i+1][1]-r[i][1])*u];};
 roads.forEach((r,a)=>{const c=cuts[a].sort((p,q)=>p[0]-q[0]);for(let k=0;k<c.length-1;k++){const [f0,n0]=c[k],[f1,n1]=c[k+1];if(n0===n1)continue;
  const pts=[nodes[n0]];for(let i=Math.ceil(f0);i<=Math.floor(f1);i++)if(i>f0&&i<f1)pts.push(r[i]);pts.push(nodes[n1]);
  edges.push({a:n0,b:n1,pts});edges.push({a:n1,b:n0,pts:pts.slice().reverse()});}});
 return {nodes,edges};
}
function trafficRoutes(visible){
 const routes=[];
 const finish=(world,copies=1)=>{// world: closed [x,z] polyline, first point repeated at the end
  const pts=simplify(world,.8);if(pts.at(-1)!==world.at(-1))pts.push(world.at(-1));
  const cum=[0];for(let n=1;n<pts.length;n++)cum.push(cum[n-1]+Math.hypot(pts[n][0]-pts[n-1][0],pts[n][1]-pts[n-1][1]));
  const L=cum.at(-1);if(L<200)return;const T=c=>+(c/L).toFixed(5);
  const dir=[];for(let n=0;n<pts.length-1;n++){const d=headingOf(pts[n+1][0]-pts[n][0],pts[n+1][1]-pts[n][1]);if(!dir.length||dir.at(-1)[1]!==d)dir.push([n===0?0:T(cum[n]),d]);}
  const at=f=>{let n=1;while(n<pts.length-1&&cum[n]<f)n++;const u=(f-cum[n-1])/((cum[n]-cum[n-1])||1);return [pts[n-1][0]+(pts[n][0]-pts[n-1][0])*u,pts[n-1][1]+(pts[n][1]-pts[n-1][1])*u];};
  const hide=[];let from=null;for(let c=0;c<=L;c+=2){const [x,z]=at(c),v=visible(x,z);if(!v&&from===null)from=c;if(v&&from!==null){if(c-from>3)hide.push([T(Math.max(0,from-4)),T(Math.min(L,c+4))]);from=null;}}
  if(from!==null)hide.push([T(Math.max(0,from-4)),1]);
  for(let n=hide.length-1;n>0;n--)if(hide[n][0]<=hide[n-1][1]){hide[n-1][1]=hide[n][1];hide.splice(n,1);}
  const r={len:Math.round(L),pts:pts.map((p,n)=>{const m=gm(...p);return [T(cum[n]),+m.x.toFixed(1),+m.y.toFixed(1)];}),dir,hide};
  for(let i=0;i<copies;i++)routes.push(r);
 };
 // highways: down one carriageway and back up the other, turning round out of sight beyond the map's edge
 const out=(p,lane)=>{const f=offsetPath(p,lane),b=offsetPath(p.slice().reverse(),lane);return f.concat(b,[f[0]]);};
 for(const [p,lanes] of [[HWP.i75.concat(HWP.conn.slice(1)),[8.5,14,19.5]],[HWP.i85.concat(HWP.conn.slice(HWP.conn.findIndex(q=>Math.hypot(q[0]-HWP.conn[0][0],q[1]-HWP.conn[0][1])>60))),[8.5,14]],[HWP.i20,[8.5,14,19.5]]])
  for(const l of lanes)finish(out(p,l),2);
 // surface streets: wander the graph without U-turns, then find the way back
 const {nodes,edges}=streetGraph();
 const outOf=new Map();edges.forEach((e,i)=>{if(!outOf.has(e.a))outOf.set(e.a,[]);outOf.get(e.a).push(i);});
 const rev=i=>edges.findIndex(e=>e.a===edges[i].b&&e.b===edges[i].a&&e.pts.length===edges[i].pts.length);
 const nexts=i=>(outOf.get(edges[i].b)||[]).filter(j=>edges[j].b!==edges[i].a);
 const usable=edges.map((_,i)=>i).filter(i=>nexts(i).length);
 for(let tries=0;routes.length<70&&tries<3000;tries++){
  const start=pick(usable),path_=[start];let at=start;const len=4+Math.floor(rnd()*6);let ok=true;
  for(let n=0;n<len;n++){const o=nexts(at);if(!o.length){ok=false;break;}at=pick(o);path_.push(at);}
  if(!ok)continue;
  // shortest way back to the start edge
  const prev=new Map([[at,-1]]),q=[at];let found=false;
  while(q.length){const e=q.shift();for(const nx of nexts(e)){if(nx===start){prev.set('end',e);found=true;break;}if(!prev.has(nx)){prev.set(nx,e);q.push(nx);}}if(found)break;}
  if(!found)continue;
  const back=[];for(let e=prev.get('end');e!==at;e=prev.get(e))back.unshift(e);
  const loop=path_.concat(back);if(loop.length>22||new Set(loop).size!==loop.length)continue;
  const world=[];for(const i of loop){const lane=offsetPath(edges[i].pts,5.5);world.push(...lane.slice(world.length?1:0));}
  // keep loops that are mostly on screen
  const on=world.filter(([x,z])=>inFrame(gm(x,z),-20)).length/world.length;if(on<.6)continue;
  world.push(world[0]);finish(world);
 }
 return routes;
}
function groundMask(ground){
 const W=MW,H=MH,rt=new THREE.WebGLRenderTarget(W,H),black=new THREE.MeshBasicMaterial({color:'#000'}),white=new THREE.MeshBasicMaterial({color:'#fff'});
 const saved=[];scene.traverse(o=>{if(o.isMesh||o.isInstancedMesh){saved.push([o,o.material]);o.material=o===ground?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#000');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,px);renderer.setRenderTarget(null);
 for(const [o,m] of saved)o.material=m;scene.background=bg;
 return (x,z)=>{const m=gm(x,z),u=Math.round(m.x),v=Math.round(H-1-m.y);if(u<0||v<0||u>=W||v>=H)return true;return px[(v*W+u)*4]<40;};
}
// The car sprite sheet: one row per paint colour, one column per heading, drawn from the map's own camera.
const CAR_COLORS=['#f4f4f4','#222831','#c43252','#3b6fd1','#f2c14e','#9aa3ad','#e2558f','#2f9e8f'];
const carGeo=()=>{const body=new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0),cab=new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6);return mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()]);};
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||176);
 renderer.setSize(CELL*HEADINGS,CELL*CAR_COLORS.length);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1300,2000,800).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.28}));floor.receiveShadow=true;scene.add(floor);
 const car=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3});
 const body=new THREE.Mesh(carGeo(),bodyMat);body.castShadow=true;car.add(body);
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.7,1.2,5.1).translate(0,3.3,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5})));
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.6,.3,4.4).translate(0,4.35,-.8),bodyMat));
 if(NIGHT){
  const lamp=new THREE.MeshBasicMaterial({color:'#fff7d6'}),tail=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  for(const sx of [-1.7,1.7]){car.add(mesh(GEO.boxg,lamp,sx,1.9,5.05,1.4,.8,.3));car.add(mesh(GEO.boxg,tail,sx,1.9,-5.05,1.2,.7,.3));}
  const tex=canvasTex(128,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,0,4,w/2,0,h);gr.addColorStop(0,'rgba(255,238,180,.75)');gr.addColorStop(.5,'rgba(255,228,160,.3)');gr.addColorStop(1,'rgba(255,220,140,0)');g.fillStyle=gr;g.beginPath();g.moveTo(w*.3,0);g.lineTo(0,h);g.lineTo(w,h);g.lineTo(w*.7,0);g.closePath();g.fill();},false);
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,13).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));beam.position.set(0,.05,11.5);car.add(beam);
  const halo=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,90,80,.7)');gr.addColorStop(1,'rgba(255,90,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);
  const gt=new THREE.Mesh(new THREE.PlaneGeometry(7,3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}));gt.position.set(0,.05,-6);car.add(gt);
  hemi.intensity=1.1;
 }
 scene.add(car);
 CAR_COLORS.forEach((col,row)=>{bodyMat.color.set(col);for(let d=0;d<HEADINGS;d++){const a=d*Math.PI*2/HEADINGS;car.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
  const y=(CAR_COLORS.length-1-row)*CELL;renderer.setViewport(d*CELL,y,CELL,CELL);renderer.setScissor(d*CELL,y,CELL,CELL);renderer.render(scene,c);}});
 renderer.setScissorTest(false);
}

// ---------- the rest of the scenery ----------
function scenery(){
 // the lake marina around the yacht
 const y=m2w(...PLACES.yacht),wood=flatMat('#b98d5e');
 obox(wood,wood,y.x+40,.2,y.z-40,120,1,4,0);
 for(let k=0;k<6;k++){const x=y.x-10+k*20;obox(wood,wood,x,.2,y.z-20,3,1,40,0);if(rnd()<.85){addGeo(WHITE,new THREE.CapsuleGeometry(2.2,9,4,8).rotateX(Math.PI/2).scale(1,.6,1),M4(x+6,1,y.z-14+rr(-4,6)));}}
 for(let i=0;i<9;i++){const mx=rr(-60,320),my=rr(940,1220);if(!isLake({x:mx,y:my})||polyDist({x:mx,y:my},LAKE)<30)continue;const w=m2w(mx,my),ry=rnd()*Math.PI;addGeo(WHITE,new THREE.CapsuleGeometry(2.6,10,4,8).rotateX(Math.PI/2).scale(1,.6,1),M4(w.x,.6,w.z,ry));
  if(rnd()<.6){const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(7,0);sail.lineTo(0,18);addGeo(flatMat('#fbfaf6',{side:THREE.DoubleSide}),new THREE.ShapeGeometry(sail),M4(w.x,2,w.z,ry+Math.PI/2));}}
 // lakeside and riverside woods, kept loose
 for(let i=0;i<500;i++){const mx=rr(-80,420),my=rr(-80,1240),m={x:mx,y:my};const dl=isLake(m)?-1:polyDist(m,LAKE),dr=riverDist(m);
  if(isWater(m,4))continue;if(!((dl>6&&dl<50)||(dr>RIVER_W/2+6&&dr<RIVER_W/2+46)))continue;if(rnd()<.45)continue;const w=m2w(mx,my);if(roadHit(w.x,w.z,2)||inPlot(w.x,w.z,4))continue;tree(w.x,w.z,rr(.8,1.15),rnd()<.45?1:0);}
 // parks: trees round the edges and in clumps, open lawns in the middle
 for(const P of PARKS){const n=P.id==='piedmont'?170:P.id==='centennial'?24:40;let xs=P.poly.map(p=>p[0]),ys=P.poly.map(p=>p[1]);
  for(let i=0;i<n*3&&n>0;i++){const m={x:rr(Math.min(...xs),Math.max(...xs)),y:rr(Math.min(...ys),Math.max(...ys))};if(!inPoly(m,P.poly)||inPoly(m,PIEDMONT_LAKE))continue;const edge=polyDist(m,P.poly);if(edge>18&&rnd()<.7)continue;const w=m2w(m.x,m.y);if(roadHit(w.x,w.z,0))continue;tree(w.x,w.z,rr(.85,1.2),rnd()<.25?1:0);}}
 // the BeltLine: a few trees along it and murals on the walls beside it
 for(let f=20;f<plen(BELTP);f+=rr(30,55)){const [x,z,a]=pointAt(BELTP,f),s=rnd()<.5?1:-1,tx=x-Math.sin(a)*s*11,tz=z+Math.cos(a)*s*11;if(!roadHit(tx,tz,1)&&!inPlot(tx,tz,3))tree(tx,tz,rr(.7,.9));}
 // Buckhead's pines on the estate hills, lightly
 for(let i=0;i<120;i++){const mx=rr(1460,2080),my=rr(-60,110);const w=m2w(mx,my);if(roadHit(w.x,w.z,2)||inPlot(w.x,w.z,6))continue;tree(w.x,w.z,rr(.8,1.1),rnd()<.5?1:0);}
}
function streetLights(){
 if(!NIGHT)return;
 const pts=[],tall=[];
 for(const k in ARTP){const p=ARTP[k];for(let f=10;f<plen(p);f+=26){const [x,z,a]=pointAt(p,f);for(const s of [1,-1]){const lx=x-Math.sin(a)*s*(ART_HALF+3),lz=z+Math.cos(a)*s*(ART_HALF+3);if(inFrame(gm(lx,lz),30)&&!inPlot(lx,lz,0)&&!isWater(gm(lx,lz)))pts.push([lx,lz]);}}}
 for(const k in HWP){const p=HWP[k];for(let f=10;f<plen(p);f+=34){const [x,z]=pointAt(p,f);if(inFrame(gm(x,z),30))tall.push([x,z]);}}
 for(const s of localStreets)for(let f=8;f<plen(s);f+=40){const [x,z,a]=pointAt(s,f);const lx=x-Math.sin(a)*(ROAD_W/2+2),lz=z+Math.cos(a)*(ROAD_W/2+2);if(inFrame(gm(lx,lz),30))pts.push([lx,lz]);}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:'#ffd99a'}),pts.length+tall.length);const m=new THREE.Matrix4();
 pts.forEach(([x,z],i)=>{m.makeTranslation(x,8,z);im.setMatrixAt(i,m);});tall.forEach(([x,z],i)=>{m.compose(new THREE.Vector3(x,14,z),new THREE.Quaternion(),new THREE.Vector3(1.4,1.4,1.4));im.setMatrixAt(pts.length+i,m);});scene.add(im);
 G.globalCompositeOperation='lighter';
 for(const [x,z] of pts){const r=17*cs,gr=G.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),r);gr.addColorStop(0,'rgba(255,190,110,.62)');gr.addColorStop(1,'rgba(255,190,110,0)');G.fillStyle=gr;G.fillRect(cx(x)-r,cz(z)-r,r*2,r*2);}
 for(const [x,z] of tall){const r=34*cs,gr=G.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),r);gr.addColorStop(0,'rgba(255,170,80,.55)');gr.addColorStop(1,'rgba(255,170,80,0)');G.fillStyle=gr;G.fillRect(cx(x)-r,cz(z)-r,r*2,r*2);}
 G.globalCompositeOperation='source-over';
}

// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){carSheet();window.META={cell:+(Q.get('cell')||176),span:44,colors:CAR_COLORS.length,headings:HEADINGS};window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 paintBase();paintParks();paintWater();
 // the places, then the other landmarks
 landmark('arena',140,112,buildStadium,{surface:'#d9d6d0',s:1.15});
 landmark('arenaNext',58,44,buildArenaNext,{at:[835,650],pin:false,surface:'#dcd8d0',s:1.1});
 landmark('events',56,46,buildTheatre,{surface:'#e6dcc8',s:1.35});
 landmark('label',48,46,buildPeachTower,{surface:'#efd9cf',s:1.3});
 landmark('court',50,40,buildCourt,{surface:'#e6dcc8',s:1.35});
 landmark('capitol',84,52,buildCapitol,{at:[1075,768],pin:false,surface:'#c9d8a8',s:1.25});
 landmark('police',50,52,buildPolice,{surface:'#cfd3da',s:1.35});
 landmark('club',96,42,buildLounge,{surface:'#4a3a58',s:1.25});
 landmark('studio',58,52,buildStudio,{surface:'#c9c1b5',s:1.3});
 landmark('backlot',140,92,buildBacklot,{surface:'#d9d3c6',s:1.2});
 landmark('jet',100,60,g=>{buildJet(g);buildAirfield(g);},{surface:'#c9cdbf',s:1.4});
 landmark('yacht',1,1,buildYacht,{surface:'none',s:1.4});
 landmark('home',64,48,buildHome,{surface:'#a7c47a',s:1.3,ry:-.3});
 landmark('wheel',14,10,buildWheel,{at:[812,628],pin:false,surface:'none',s:1.2});
 landmark('aquarium',50,30,buildAquarium,{at:[880,560],pin:false,surface:'#ddd6c8',s:1.2});
 landmark('market',72,34,buildMarket,{at:[1445,505],pin:false,surface:'#d6cfc2',s:1.15});
 landmark('spire',28,28,towerSpire,{at:[1012,400],pin:false,surface:'#e2dccf',s:1.05});
 landmark('cyl',26,26,towerCylinder,{at:[955,560],pin:false,surface:'#e2dccf',s:1.05});
 landmark('gothic',26,24,towerGothic,{at:[1110,180],pin:false,surface:'#e2dccf',s:1.05});
 landmark('twin',30,22,towerTwinCrown,{at:[985,620],pin:false,surface:'#e2dccf',s:1.05});
 landmark('stepped',30,24,towerStepped,{at:[1090,620],pin:false,surface:'#e2dccf',s:1.05});
 landmark('sail1',22,18,towerSail,{at:[1160,40],pin:false,surface:'#e2dccf',s:1.05});
 landmark('sail2',22,18,towerSail,{at:[1250,20],pin:false,surface:'#e2dccf',s:1.0,ry:.3});
 // the airfield's runway and apron, and the stadium's car parks
 {const j=LANDMARKS.jet.w;G.fillStyle='#bfc7b0';G.fillRect(cx(j.x-340),cz(j.z+30),510*cs,90*cs);G.fillStyle='#4b4e57';G.fillRect(cx(j.x-330),cz(j.z+56),490*cs,32*cs);
  G.fillStyle='#f4f1ea';for(let x=j.x-310;x<j.x+150;x+=26)G.fillRect(cx(x),cz(j.z+71.2),14*cs,1.6*cs);
  for(let k=0;k<8;k++){G.fillRect(cx(j.x-326),cz(j.z+59+k*3.4),16*cs,1.6*cs);G.fillRect(cx(j.x+140),cz(j.z+59+k*3.4),16*cs,1.6*cs);}
  G.fillStyle='#4b4e57';G.fillRect(cx(j.x-60),cz(j.z+20),16*cs,36*cs);}
 {const a=LANDMARKS.arena.plot;paintParking(a.x0+10,a.z1-40,a.x0+120,a.z1-6);paintParking(a.x1-120,a.z1-40,a.x1-10,a.z1-6);}
 paintPlots();
 // keep the top of each place (where its pin floats) in view
 LRECTS=Object.values(LANDMARKS).map(L=>{const r=screenRect(new THREE.Box3().setFromObject(L.grp));return {...r,y1:r.y0+(r.y1-r.y0)*.5};});
 frontage();buildDistricts();
 paintLocal();paintRail();paintBelt();paintHighways();paintRamps();paintArterials();
 roadFurniture();railCars();scenery();streetLights();
 addTrees();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,cam));
 if(AO){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT)composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.55,.45,.86));
 composer.addPass(new OutputPass());
 composer.render();
 const meta={pins:{},runway:null,ownCars:true};
 for(const id in LANDMARKS){const r=screenRect(new THREE.Box3().setFromObject(LANDMARKS[id].grp));meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 if(Q.get('traffic')!=='0')meta.traffic=trafficRoutes(groundMask(ground));
 const j=LANDMARKS.jet.w;meta.runway=[gm(j.x-310,j.z+71),gm(j.x+150,j.z+71)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
