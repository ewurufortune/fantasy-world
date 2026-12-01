// Lagos city map renderer. Builds the city in three.js, renders it from the same fixed 3/4 camera as Poppywood and
// writes the image plus metadata (pin boxes, road paths) the app overlays animations on.
// The layout follows the real city: the mainland to the west and north, the lagoon with the Third Mainland Bridge
// and the stilt village beside it, Lagos Island's markets and Marina towers, Ikoyi and Banana Island, Victoria Island,
// the Lekki peninsula running east along the Atlantic, Eko Atlantic on reclaimed land, and the port at Apapa.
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
// Where each place's building stands, in map units.
export const PLACES={jet:[250,168],arena:[560,262],studio:[836,176],events:[392,446],police:[196,606],court:[676,660],label:[902,646],home:[1262,436],club:[1094,884],backlot:[1662,846],yacht:[506,902]};

// ---------- random ----------
let seed=20261234;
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
// wobble a shoreline a little
const wob=(pts,amp=5)=>pts.map(([x,y],i)=>[x+amp*Math.sin(i*1.7+x/37),y+amp*Math.cos(i*1.3+y/29)]);
const coastY=x=>1032-(x-1000)*.018+6*Math.sin(x/83)+3*Math.sin(x/29);
const MAINLAND=chaikin(wob([[-260,-260],[1190,-260],[1150,-60],[1124,20],[1094,70],[1060,110],[980,170],[900,230],[820,300],[760,360],[700,420],[640,470],[560,500],[480,520],[420,560],[385,640],[366,760],[352,860],[318,940],[250,995],[150,1018],[-260,1040]],4));
const FARSHORE=chaikin(wob([[1290,-260],[2300,-260],[2300,200],[2150,214],[2020,190],[1900,140],[1780,104],[1640,80],[1500,52],[1390,20],[1316,-30]],5));
const ISLAND=chaikin(wob([[540,662],[556,604],[616,562],[720,540],[820,545],[920,535],[1020,520],[1120,505],[1230,500],[1318,518],[1362,566],[1354,636],[1300,688],[1200,714],[1080,732],[960,745],[840,760],[720,770],[620,764],[564,728]],3));
const BANANA=chaikin([[1166,452],[1186,424],[1230,408],[1282,402],[1328,412],[1350,434],[1334,456],[1292,466],[1240,472],[1198,472]],3);
const SOUTH=(()=>{const n=wob([[688,822],[760,800],[860,795],[960,790],[1060,792],[1160,790],[1260,780],[1340,760],[1420,724],[1520,690],[1640,660],[1780,640],[1920,625],[2300,600]],4);
 const s=[];for(let x=2300;x>=992;x-=24)s.push([x,coastY(x)]);
 return [...chaikin(n,3,false),[2300,1060],...s,[990,1110],[978,1114],[820,1120],[662,1114],[646,1104],[640,1040],[640,962],[656,904],[676,852]];})();
const CANAL=[[964,520],[967,600],[976,680],[984,750]];
const PORT=[[60,690],[300,662],[362,702],[350,880],[300,950],[200,1012],[60,1030]];
const MAKOKO=[[742,352],[800,322],[862,368],[872,430],[842,480],[780,486],[728,452],[716,404]];
const MARKET=[[574,664],[612,640],[664,672],[660,716],[612,724],[580,706]];
const CONSERVE={x:1900,y:708,rx:70,ry:34};
function landAt(m){
 if(inPoly(m,ISLAND))return lineDist(m,CANAL)<5?null:'island';
 if(inPoly(m,BANANA))return 'banana';
 if(inPoly(m,SOUTH))return 'south';
 if(inPoly(m,MAINLAND))return 'main';
 if(inPoly(m,FARSHORE))return 'far';
 return null;
}
const isWater=(m,pad=0)=>!landAt(m)||(pad>0&&[[pad,0],[-pad,0],[0,pad],[0,-pad]].some(([dx,dy])=>!landAt({x:m.x+dx,y:m.y+dy})));
const islandSouthDist=m=>{let d=1e9;for(let i=10;i<ISLAND.length*0.62;i++){}return d;};
const MARINA_EDGE=chaikin([[700,768],[840,758],[960,744],[1080,730]],2,false);
function zoneOf(m){
 const L=landAt(m);
 if(!L)return 'water';
 if(L==='far')return 'far';
 if(L==='banana')return 'banana';
 if(L==='main'){
  if(inPoly(m,PORT))return 'port';
  if(m.x<505&&m.y<292)return 'airport';
  if(m.x<470)return 'mainW';
  if(m.x<770)return 'mainC';
  return 'mainE';
 }
 if(L==='island'){
  if(inPoly(m,MARKET))return 'market';
  const cx=964+(m.y-520)*.09;
  if(m.x<cx)return lineDist(m,MARINA_EDGE)<30&&m.x>740?'marina':'lagos';
  return 'ikoyi';
 }
 if(m.x<992&&m.y>930)return 'eko';
 if(m.x<1340)return 'vi';
 return 'lekki';
}
// the streets each district gets: angle (deg), pitch along and across, how much the streets wander, and how many stretches drop out
const DIST={
 mainW:{ang:6,sp:[84,70],warp:13,gaps:.2,c:[300,420]},
 mainC:{ang:-17,sp:[76,62],warp:13,gaps:.2,c:[620,300]},
 mainE:{ang:31,sp:[78,64],warp:12,gaps:.2,c:[880,140]},
 lagos:{ang:14,sp:[50,42],warp:9,gaps:.22,c:[780,650]},
 marina:{ang:14,sp:[64,50],warp:5,gaps:.12,c:[860,720]},
 ikoyi:{ang:-9,sp:[100,82],warp:16,gaps:.25,c:[1150,610]},
 banana:{ang:-6,sp:[62,58],warp:10,gaps:.3,c:[1260,438]},
 vi:{ang:3,sp:[80,66],warp:5,gaps:.14,c:[1100,880]},
 lekki:{ang:-13,sp:[76,88],warp:18,gaps:.32,c:[1700,840]},
 eko:{ang:-2,sp:[110,96],warp:0,gaps:.05,c:[815,1030]},
 far:{ang:-8,sp:[96,96],warp:12,gaps:.38,c:[1800,0]},
};
const STREET_GROUP={market:'lagos',marina:'lagos'};

// ---------- three setup ----------
const DEBUG=Q.get('debug')==='1';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.0:1.04;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0a1428':'#8fcbe0');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
// warm tropical light, a touch of haze
const hemi=new THREE.HemisphereLight(NIGHT?'#4a5f9e':'#cfe2ff',NIGHT?'#1a1630':'#d6b48e',NIGHT?0.6:0.64);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#9fb6ff':'#fff0d6',NIGHT?0.5:3.0);
sun.position.set(-1300,2100,800);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);
scene.add(sun);

// ---------- textures and materials ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;
function windowTex(kind,lit){
 return canvasTex(512,512,(g,w,h)=>{
  const s=w/TILE;
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(lit){g.fillStyle='#000';g.fillRect(x,y,s,s);const on=rnd()<(kind==='glass'?.5:kind==='louvre'?.55:.42);if(on){g.fillStyle=pick(['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#cfe4ff','#ffb35c']);if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else g.fillRect(x+s*.22,y+s*.24,s*.56,s*.5);}continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#c4e6f2');gr.addColorStop(.55,'#5d97b8');gr.addColorStop(1,'#3a6889');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);
    g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else if(kind==='louvre'){// small louvred windows with burglar-proof bars, common on Lagos houses
    g.fillStyle='#f4efe6';g.fillRect(x,y,s,s);
    g.fillStyle='rgba(0,0,0,.14)';g.fillRect(x+s*.24,y+s*.24,s*.52,s*.46);
    g.fillStyle='#4f6476';g.fillRect(x+s*.26,y+s*.26,s*.48,s*.42);
    g.fillStyle='rgba(235,235,235,.75)';for(let k=1;k<5;k++)g.fillRect(x+s*.26,y+s*.26+k*s*.084,s*.48,s*.02);
    g.fillStyle='rgba(30,30,30,.45)';for(let k=1;k<4;k++)g.fillRect(x+s*.26+k*s*.12,y+s*.26,s*.02,s*.42);
   }else{
    g.fillStyle='#f4efe8';g.fillRect(x,y,s,s);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.6,y+s*.75);gr.addColorStop(0,'#a9cde2');gr.addColorStop(1,'#46698a');
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x+s*.18,y+s*.2,s*.64,s*.58);
    g.fillStyle=gr;g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);
    g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+s*.2,y+s*.72,s*.6,s*.06);
   }
  }
 });
}
const TEX={plain:windowTex('plain'),glass:windowTex('glass'),louvre:windowTex('louvre'),plainLit:NIGHT?windowTex('plain',true):null,glassLit:NIGHT?windowTex('glass',true):null,louvreLit:NIGHT?windowTex('louvre',true):null};
// corrugated iron, rusted to the brown that covers most of the city from the air
const CORR=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=8){const gr=g.createLinearGradient(x,0,x+8,0);gr.addColorStop(0,'rgba(0,0,0,.18)');gr.addColorStop(.5,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(0,0,0,.18)');g.fillStyle=gr;g.fillRect(x,0,8,h);}
 for(let i=0;i<40;i++){g.fillStyle=`rgba(${rnd()<.5?60:140},${rnd()<.5?30:70},20,${rr(.05,.18)})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,rr(4,16),rr(3,10),0,0,7);g.fill();}});
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.88,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEX[kind+'Lit'];m.emissiveIntensity=glass?.75:kind==='louvre'?1.1:.9;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function rustMat(color){const k='r'+color;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),map:CORR,roughness:.8,metalness:.12});}
function glow(color,i=2){return new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.45,roughness:.5});}
const night=(day,nightCol)=>NIGHT?nightCol:day;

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
 const plot={x0:w.x-hx,x1:w.x+hx,z0:w.z-hz,z1:w.z+hz,id,surface:opts.surface||'#d9d3c7'};
 if(!opts.noPlot)plots.push(plot);LANDMARKS[id]={grp,plot,w};
}
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
const WHITE=flatMat('#f6f2ea'),STONE=flatMat('#e9e0cf'),GOLD=flatMat('#f0c04e',{metalness:.25,roughness:.35}),DARK=flatMat('#3a3446'),GLASSD=flatMat('#4b7396',{roughness:.2,metalness:.4});
const NGREEN='#0f8a4a';// the green of the national flag, used on the stadium and the toll plaza

// The stadium on the mainland: an open bowl in green and white, the crowd on the floor and a stage at one end.
function buildArena(g){
 const bowl=new THREE.LatheGeometry([new THREE.Vector2(60,0),new THREE.Vector2(60,3),new THREE.Vector2(72,8),new THREE.Vector2(94,26),new THREE.Vector2(100,28),new THREE.Vector2(100,0)],64);
 g.add(mesh(bowl,flatMat('#eef0ea'),0,0,0,1.25,1,1));
 const seats=new THREE.LatheGeometry([new THREE.Vector2(63,3.2),new THREE.Vector2(72,8.4),new THREE.Vector2(93,25.6)],64);
 g.add(mesh(seats,flatMat(NGREEN,{side:THREE.DoubleSide}),0,.4,0,1.25,1,1));
 // a band of white seats a third of the way up, like the flag
 const band=new THREE.LatheGeometry([new THREE.Vector2(78,13.2),new THREE.Vector2(84,18.4)],64);g.add(mesh(band,flatMat('#f4f4ef',{side:THREE.DoubleSide}),0,.6,0,1.25,1,1));
 g.add(mesh(new THREE.CylinderGeometry(60,60,1,64),flatMat('#3f8f3f'),0,.6,0,1.25,1,1));
 {const n=900,im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshStandardMaterial({roughness:.8}),n),mm=new THREE.Matrix4(),c=new THREE.Color();
  for(let i=0;i<n;i++){let x,z;do{x=rr(-70,58);z=rr(-56,56);}while((x/72)**2+(z/58)**2>1);mm.makeTranslation(x,2,z);im.setMatrixAt(i,mm);im.setColorAt(i,c.set(pick(['#ffffff','#2fbf71','#ffd56b','#ff7ab6','#7fd4e8','#f4f4f4','#ff9a3c'])));}g.add(im);}
 bx(g,DARK,-62,0,0,22,5,58);bx(g,flatMat('#2a2433'),-74,5,0,4,24,62);
 bx(g,glow('#2fe08a',2.2),-71.8,9,-18,.6,14,20);bx(g,glow('#ffb52e',2.2),-71.8,9,18,.6,14,20);bx(g,glow('#4fe3ff',2),-71.8,12,0,.6,10,12);
 bx(g,flatMat('#cfd3da',{metalness:.5,roughness:.4}),-60,28,0,24,1.4,62);
 // the cantilevered roof over the main stand
 const roof=new THREE.Mesh(new THREE.CylinderGeometry(104,104,2.2,64,1,true,Math.PI*.15,Math.PI*.7),flatMat('#f6f6f2',{side:THREE.DoubleSide}));roof.scale.set(1.25,1,1);roof.position.y=33;g.add(roof);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(100,3,8,96),WHITE);ring.rotation.x=Math.PI/2;ring.scale.set(1.25,1,1);ring.position.y=30;g.add(ring);
 const led=new THREE.Mesh(new THREE.TorusGeometry(101.5,1.2,6,96),glow('#2fe08a',2.4));led.rotation.x=Math.PI/2;led.scale.set(1.25,1,1);led.position.y=24;g.add(led);
 for(const [x,z] of [[-118,-72],[118,-72],[-118,72],[118,72]]){g.add(mesh(GEO.cyl8,WHITE,x,25,z,1.4,50,1.4));bx(g,flatMat('#fdfbe8',{emissive:new THREE.Color('#fff6c8'),emissiveIntensity:NIGHT?3:.3}),x,48,z,10,6,3);}
}
// The Grand Hall: a round hall with a pleated crown and a wide brim, after the National Theatre at Iganmu.
function buildGrandHall(g){
 g.add(mesh(new THREE.CylinderGeometry(74,76,4,64),STONE,0,2,0));
 for(let i=0;i<3;i++)bx(g,STONE,0,0,72+i*4,40-i*4,4-i*1.3,4);
 bx(g,flatMat('#c43252'),0,0,88,12,.6,22);
 // the drum
 const drum=new THREE.CylinderGeometry(52,54,16,64,1,true);{const uv=drum.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*330/5/TILE,uv.getY(i)*16/4.4/TILE);}
 g.add(mesh(drum,wallMat('glass','#e6eef4'),0,12,0));
 // the brim: a deep ring with a dark fascia and a gold lip
 g.add(mesh(new THREE.CylinderGeometry(66,64,5,64),flatMat('#59606b'),0,22.5,0));
 g.add(mesh(new THREE.TorusGeometry(65.5,1,6,96).rotateX(Math.PI/2),GOLD,0,25,0));
 // the pleated crown rises in folds toward the middle
 const crown=new THREE.Group();crown.position.y=25;g.add(crown);
 const N=28;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;const p=new THREE.Mesh(GEO.boxg,i%2?flatMat('#eeeae2'):flatMat('#d9d4ca'));p.scale.set(12.5,1.6,30);
  p.position.set(Math.cos(a)*42,9,Math.sin(a)*42);p.rotation.order='YXZ';p.rotation.y=-a+Math.PI/2;p.rotation.x=.62;crown.add(p);}
 crown.add(mesh(new THREE.CylinderGeometry(28,38,14,48),flatMat('#e4dfd5'),0,10,0));
 crown.add(mesh(new THREE.CylinderGeometry(22,28,6,48),flatMat('#59606b'),0,20,0));
 crown.add(mesh(new THREE.CylinderGeometry(14,22,5,48),flatMat('#eeeae2'),0,25.5,0));
 crown.add(mesh(GEO.cyl8,GOLD,0,31,0,1,6,1));
 // flags at the forecourt
 for(const x of [-26,26]){g.add(mesh(GEO.cyl8,WHITE,x,4+14,86,.5,28,.5));bx(g,flatMat(NGREEN),x+3.5,26,86,2.4,5,.4);bx(g,WHITE,x+5.9,26,86,2.4,5,.4);bx(g,flatMat(NGREEN),x+8.3,26,86,2.4,5,.4);}
}
function buildPeach(g){
 const s=new THREE.Shape();const R=8,Wd=26;s.moveTo(-Wd+R,-Wd);s.lineTo(Wd-R,-Wd);s.quadraticCurveTo(Wd,-Wd,Wd,-Wd+R);s.lineTo(Wd,Wd-R);s.quadraticCurveTo(Wd,Wd,Wd-R,Wd);s.lineTo(-Wd+R,Wd);s.quadraticCurveTo(-Wd,Wd,-Wd,Wd-R);s.lineTo(-Wd,-Wd+R);s.quadraticCurveTo(-Wd,-Wd,-Wd+R,-Wd);
 boxWin(g,'glass','#ffd9c9','#e9d6cc',0,0,0,92,16,80);
 bx(g,flatMat('#e2558f'),0,16,0,94,1.5,82);
 const body=new THREE.ExtrudeGeometry(s,{depth:150,bevelEnabled:false,curveSegments:6});body.rotateX(-Math.PI/2);
 const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 const t=new THREE.Mesh(body,[flatMat('#f1d6ca'),wallMat('glass','#ffe0d2')]);t.position.y=17.5;g.add(t);
 for(let i=1;i<=5;i++)bx(g,flatMat('#fbe9df'),0,17.5+i*25,0,54,1.4,54);
 bx(g,flatMat('#f1d6ca'),0,167,0,44,6,44);
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.8:.12}));peach.position.set(0,186,0);peach.scale.set(15,14,15);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(6,201,0);leaf.scale.set(8,2,4);leaf.rotation.z=.5;g.add(leaf);
 g.add(mesh(GEO.cyl8,flatMat('#6b4a2a'),1,199,0,.9,5,.9));
 text(g,'UNIVERSAL RECORDS',6,glow('#ff5f9e',2),0,6,40.5,0,.8,71);
}
function buildCourt(g){
 bx(g,STONE,0,0,0,96,5,70);
 for(let i=0;i<3;i++)bx(g,STONE,0,0,37+i*3,50-i*3,5-i*1.6,3);
 boxWin(g,'plain','#efe4cf','#d7cbb3',0,5,-6,90,24,52);
 columns(g,WHITE,-24,24,24,5,20,6,1.8);
 bx(g,STONE,0,25,23,58,3,8);g.add(mesh(GEO.gable,STONE,0,28,23,58,14,8));
 boxWin(g,'plain','#efe4cf','#d7cbb3',0,29,-8,20,30,20);
 bx(g,STONE,0,59,-8,23,3,23);
 g.add(mesh(new THREE.CylinderGeometry(5,5,1,24),WHITE,0,50,2.6,1,1,1).rotateX(Math.PI/2));
 g.add(mesh(GEO.hip,flatMat('#7a8a6e'),0,62,-8,24,18,24));
 g.add(mesh(GEO.cyl8,WHITE,-38,20,30,.5,40,.5));bx(g,flatMat(NGREEN),-35.6,34,30,2.4,5,.4);bx(g,WHITE,-33.2,34,30,2.4,5,.4);bx(g,flatMat(NGREEN),-30.8,34,30,2.4,5,.4);
}
function buildPolice(g){
 boxWin(g,'plain','#f7f8fb','#c9cfd8',0,0,-6,80,26,50);
 bx(g,flatMat('#2c3f7a'),0,10,19.5,81,4,1);bx(g,flatMat('#2c3f7a'),40.2,10,-6,1,4,50);
 boxWin(g,'glass','#cfe0f2','#c9cfd8',-26,0,22,26,12,10);
 const pad=canvasTex(256,256,(c,w)=>{c.fillStyle='#3c4250';c.fillRect(0,0,w,w);c.strokeStyle='#f4d34a';c.lineWidth=10;c.beginPath();c.arc(w/2,w/2,w*.4,0,7);c.stroke();c.fillStyle='#fff';c.font='bold 150px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('H',w/2,w/2+8);},false);
 g.add(mesh(new THREE.CylinderGeometry(16,16,1,32),new THREE.MeshStandardMaterial({map:pad,roughness:.8}),10,26.6,-8));
 g.add(mesh(GEO.cyl8,flatMat('#9aa3b2'),-30,36,-20,.6,20,.6));
 text(g,'POLICE',6,flatMat('#2c3f7a'),18,14.5,19.6,0,.6);
 for(let i=0;i<5;i++){const x=-34+i*13,z=40;bx(g,flatMat(i%2?'#2c3f7a':'#f8f8fb'),x,0,z,6,3.4,11);bx(g,flatMat('#1d2333'),x,3.4,z+1,5.4,2.2,6);bx(g,glow(i%2?'#ff3b3b':'#3b7bff',3),x,5.6,z+1,4.6,.8,1.4);}
}
// Velour on Victoria Island: the Afrobeats club, neon on a dark façade, a rooftop bar with a pool.
function buildClub(g){
 boxWin(g,'plain','#3d2a52','#2a1d38',0,0,0,74,22,54);
 bx(g,flatMat('#1d1428'),0,22,0,76,2,56);
 const neon=glow('#ff3fd0',3),neon2=glow('#ffb52e',3),neon3=glow('#2fe08a',3);
 bx(g,neon,0,21,27.6,74,1,.6);bx(g,neon2,37.6,21,0,.6,1,54);bx(g,neon3,0,2.5,27.6,74,.6,.6);
 for(let i=0;i<7;i++)bx(g,i%2?neon:neon2,-33+i*11,5,27.7,.6,13,.4);
 text(g,'CLUB EKO',9,neon,0,9,27.8,0,1.2,57.5);
 bx(g,flatMat('#b3123f'),0,0,40,12,.4,24);
 for(let i=0;i<6;i++){g.add(mesh(GEO.cyl8,GOLD,-8,1.8,30+i*4,.4,3.6,.4));g.add(mesh(GEO.cyl8,GOLD,8,1.8,30+i*4,.4,3.6,.4));}
 bx(g,flatMat('#7fd4e8',{roughness:.1}),-18,24,-8,22,.8,16);
 for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,flatMat('#ffd56b',{emissive:new THREE.Color('#ffd56b'),emissiveIntensity:NIGHT?2:.2}),14+i*5,25,-12,1.2,1.2,1.2));
 for(let i=0;i<5;i++){g.add(mesh(new THREE.ConeGeometry(4,1.4,8),flatMat(pick(['#ff3fd0','#ffb52e','#ffffff'])),10+i*5,28,4));g.add(mesh(GEO.cyl8,WHITE,10+i*5,25.6,4,.2,3,.2));}
 const beamMat=new THREE.MeshBasicMaterial({color:'#e9d8ff',transparent:true,opacity:NIGHT?.22:.08,depthWrite:false,blending:THREE.AdditiveBlending});
 if(NIGHT)for(const [x,ang] of [[-28,.35],[28,-.35]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(9,1,160,16,1,true),beamMat);b.position.set(x,24+70,10);b.rotation.z=ang;b.rotation.x=-.2;b.castShadow=false;g.add(b);}
}
function buildStudio(g){
 boxWin(g,'glass','#d7e6f7','#cfd6e2',0,0,0,84,28,56);
 boxWin(g,'plain','#22304a','#2b3346',22,0,10,40,18,40);
 bx(g,flatMat('#f6f2ea'),-14,28,0,40,10,30);
 const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?7.5:18,a=i*Math.PI/5-Math.PI/2;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:4,bevelEnabled:true,bevelSize:1,bevelThickness:1}),new THREE.MeshStandardMaterial({color:'#ffd24a',metalness:.6,roughness:.25,emissive:new THREE.Color('#ffb81a'),emissiveIntensity:NIGHT?1.4:.2}));
 star.position.set(-14,58,0);g.add(star);g.add(mesh(GEO.cyl8,DARK,-14,43,-1,1,10,1));
 text(g,'YABA SOUNDHOUSE',6,flatMat('#22304a'),-16,30,15.6,0,.8,54.2);
 g.add(mesh(new THREE.SphereGeometry(7,16,8,0,Math.PI*2,0,1.1),WHITE,26,22,8).rotateX(-.9));
}
function buildBacklot(g){
 const cream=flatMat('#f1e7d2'),roof=flatMat('#cfc4ad');
 [[-50,-30],[0,-30],[50,-30],[-50,30],[0,30]].forEach(([x,z],i)=>{bx(g,cream,x,0,z,40,22,46);const r=new THREE.Mesh(new THREE.CylinderGeometry(20,20,46,24,1,false,0,Math.PI),roof);r.rotation.z=Math.PI/2;r.rotation.y=Math.PI/2;r.position.set(x,22,z);r.scale.set(1,1,.45);g.add(r);
  text(g,String(i+1),11,flatMat('#c85a2e'),x,4,z+23.2,0,.5);});
 for(const [dx,dz] of [[-6,-6],[6,-6],[-6,6],[6,6]])g.add(mesh(GEO.cyl8,flatMat('#8a8f99'),52+dx,18,30+dz,.8,36,.8));
 g.add(mesh(new THREE.CylinderGeometry(12,12,18,24),flatMat('#e8e2d4'),52,44,30));
 g.add(mesh(new THREE.ConeGeometry(13,8,24),flatMat('#c85a2e'),52,57,30));
 bx(g,cream,-30,0,72,6,18,6);bx(g,cream,30,0,72,6,18,6);bx(g,flatMat('#c85a2e'),0,18,72,70,6,6);
 text(g,'NOLLYWOOD LOT',4.2,WHITE,0,18.8,75.2,0,.4,58);
 for(let i=0;i<4;i++)bx(g,WHITE,96,0,-40+i*16,8,6,22);
}
function buildJet(g){
 const w=WHITE,trim=flatMat('#5872a8');
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(4,44,8,16),w);body.rotation.z=Math.PI/2;body.position.y=7;g.add(body);
 bx(g,trim,0,5.6,0,46,1,8.2);
 const wing=new THREE.Shape();wing.moveTo(-6,0);wing.lineTo(6,0);wing.lineTo(-4,26);wing.lineTo(-10,26);wing.lineTo(-6,0);
 for(const sgn of [1,-1]){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(wing,{depth:1,bevelEnabled:false}),w);m.rotation.x=sgn*Math.PI/2;m.position.set(0,5.5,0);g.add(m);}
 const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(10,0);fin.lineTo(6,14);fin.lineTo(1,14);
 const f=new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{depth:1,bevelEnabled:false}),trim);f.position.set(17,9,-.5);g.add(f);
 for(const sgn of [1,-1])g.add(mesh(GEO.cyl,flatMat('#c9ced8'),12,9,sgn*6,2.4,8,2.4).rotateZ(Math.PI/2));
 bx(g,flatMat('#c43252'),-12,0,14,4,.3,16);
}
function buildAirfield(g){
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-30,0,-48,70,14,22);
 bx(g,WHITE,-30,14,-48,74,2,26);
 const h=new THREE.Mesh(new THREE.CylinderGeometry(22,22,44,24,1,false,0,Math.PI),flatMat('#c9ced8'));h.rotation.z=Math.PI/2;h.rotation.y=Math.PI/2;h.position.set(52,0,-46);g.add(h);
 text(g,'MURTALA MUHAMMED',5,flatMat('#5872a8'),-30,6,-36.8,0,.5,64);
 g.add(mesh(GEO.cyl,WHITE,-82,16,-40,4,32,4));g.add(mesh(new THREE.CylinderGeometry(8,6,7,12),GLASSD,-82,35,-40));g.add(mesh(new THREE.CylinderGeometry(9,9,1.5,12),WHITE,-82,39,-40));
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
// Home on Banana Island: a modern villa on the lagoon with a pool and a jetty.
function buildHome(g){
 bx(g,flatMat('#e3dccd'),0,0,0,112,.6,86);
 bx(g,flatMat('#9bc76f'),-30,0,-6,40,.7,36);
 boxWin(g,'glass','#e7f1f7','#ece8e0',-8,.6,-14,58,13,30);
 boxWin(g,'plain','#fbfaf7','#ece8e0',8,13.6,-10,62,12,36);
 bx(g,flatMat('#f8f6f0'),8,25.6,-10,66,1.6,40);
 bx(g,flatMat('#2b2f36'),26,27.2,-4,20,1,20);
 bx(g,flatMat('#d9cdb7'),-10,0,18,70,1,26);
 bx(g,new THREE.MeshStandardMaterial({color:'#3fc3e6',roughness:.08,metalness:.1,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.2:.12}),-10,.4,20,44,1,14);
 for(let i=0;i<4;i++)bx(g,WHITE,-28+i*8,1,30,3,1,6);
 bx(g,flatMat('#cfc6b4'),44,0,8,14,.8,70);
 bx(g,flatMat('#2c3340'),44,0,-22,12,4,6);bx(g,flatMat('#c8102e'),44,0,-6,6,3.2,11);
 // perimeter wall
 bx(g,flatMat('#f1ece2'),0,0,-43,112,4,1.6);bx(g,flatMat('#f1ece2'),-56,0,0,1.6,4,86);bx(g,flatMat('#f1ece2'),56,0,0,1.6,4,86);
}

// ---------- trees (kept sparse: palms on the coast, a few shade trees) ----------
const trees=[],palms=[];
function tree(x,z,s=1,y=0){trees.push({x,z,s,y});}
function palm(x,z,s=1,y=0){palms.push({x,z,s,y});}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const cols=['#4f8f3d','#5d9e45','#5a9a52','#6aa04a','#467f38'];
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),Math.max(1,trees.length)),trunk=new THREE.InstancedMesh(trunkG,flatMat('#7a5a3a'),Math.max(1,trees.length));
 const m=new THREE.Matrix4(),c=new THREE.Color();crown.count=trunk.count=trees.length;
 trees.forEach((t,i)=>{const s=t.s*rr(5,7.5);m.compose(new THREE.Vector3(t.x,t.y+s*1.2+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.8,1),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(cols)).offsetHSL(0,0,rr(-.04,.04)));m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(i,m);});
 const fronds=[];for(let i=0;i<8;i++){const f=new THREE.ConeGeometry(.9,7,4);f.translate(0,3.5,0);f.rotateZ(-1.95);f.rotateY(i*Math.PI*2/8);f.scale(1,.5,1);fronds.push(f.toNonIndexed());}
 const frondG=mergeGeometries(fronds);
 const pc=new THREE.InstancedMesh(frondG,new THREE.MeshStandardMaterial({color:'#4f9a3c',roughness:.8,flatShading:true}),Math.max(1,palms.length)),pt=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.55,1,6),flatMat('#9c7a52'),Math.max(1,palms.length));
 pc.count=pt.count=palms.length;
 palms.forEach((p,i)=>{const h=p.s*rr(14,20);m.compose(new THREE.Vector3(p.x,p.y+h,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(p.s*1.3,p.s*1.3,p.s*1.3));pc.setMatrixAt(i,m);pc.setColorAt(i,c.set(pick(['#4f9a3c','#5aa844','#468a36','#6a9a3a'])));m.compose(new THREE.Vector3(p.x,p.y+h/2,p.z),new THREE.Quaternion(),new THREE.Vector3(p.s,h,p.s));pt.setMatrixAt(i,m);});
 for(const o of [crown,trunk,pc,pt]){o.castShadow=o.receiveShadow=true;scene.add(o);}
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
 // Ikorodu Road down into Third Mainland Bridge
 mapRoad([[860,-120],[960,-50],[1040,0],[1082,22]],'exp',{name:'ikorodu'});
 // Third Mainland Bridge: runs out over the lagoon past the stilt village and lands on Lagos Island
 mapRoad([[1082,22],[1108,74],[1078,150],[1012,250],[935,346],[866,430],[812,498],[784,548],[770,600]],'exp',{bridge:{h:9,start:1,end:1},name:'third',smooth:3});
 mapRoad([[770,600],[756,650],[748,700],[752,744]],'art',{name:'third-land'});
 // the old Carter Bridge and Eko Bridge from the mainland
 mapRoad([[608,476],[624,520],[642,566]],'art',{bridge:{h:7},name:'carter'});
 mapRoad([[642,566],[662,620],[690,690],[720,748]],'art',{name:'carter-land'});
 mapRoad([[150,1000],[210,860],[300,720],[392,616],[470,528]],'exp',{name:'apapa'});
 mapRoad([[470,528],[510,590],[552,648]],'exp',{bridge:{h:10},name:'eko'});
 // the Marina along Lagos Island's south shore, on through Ikoyi as Awolowo Road
 mapRoad([[552,648],[600,700],[660,732],[740,744],[840,736],[960,722],[1080,710],[1180,694],[1260,668],[1320,624]],'art',{name:'marina'});
 mapRoad([[984,540],[1060,600],[1150,628],[1250,616],[1330,600]],'art',{name:'ikoyi-n'});
 // Lekki-Ikoyi Link Bridge, cable-stayed, across to Lekki
 mapRoad([[1330,600],[1400,654],[1468,708]],'art',{bridge:{h:11,pylon:.5},name:'link',smooth:1});
 // Falomo Bridge over the creek onto Victoria Island, then down to the beach
 mapRoad([[1050,708],[1052,750],[1054,796]],'art',{bridge:{h:6},name:'falomo'});
 mapRoad([[1054,796],[1060,880],[1066,960],[1070,1004]],'art',{name:'akin'});
 mapRoad([[790,752],[788,790],[786,828]],'st',{bridge:{h:5},name:'bonny'});
 // Banana Island causeway
 mapRoad([[1240,470],[1244,492],[1248,512]],'st',{bridge:{h:3},name:'banana'});
 // along Victoria Island's lagoon side, then the Lekki-Epe Expressway down the peninsula
 mapRoad([[700,846],[800,826],[900,820],[1000,818],[1150,814],[1300,792],[1420,750],[1520,772],[1650,792],[1800,784],[1950,774],[2160,766]],'exp',{name:'lekki'});
 // the coast road behind the beach
 mapRoad([[990,1000],[1150,1004],[1300,999],[1500,991],[1700,984],[1900,979],[2160,972]],'art',{name:'coast'});
 mapRoad([[700,846],[760,900],[820,936],[900,940],[990,960],[990,1000]],'art',{name:'eko-link'});
 // mainland arteries
 mapRoad([[700,-120],[684,60],[656,200],[624,330],[606,420],[608,476]],'art',{name:'herbert'});
 mapRoad([[-120,340],[120,330],[300,350],[470,346],[650,312],[860,266],[960,196],[1040,90]],'art',{name:'cross'});
 mapRoad([[-120,282],[200,292],[400,300],[520,300]],'art',{name:'airport'});
 mapRoad([[392,616],[300,520],[230,420],[180,300]],'art',{name:'apapa-n'});
 mapRoad([[520,300],[540,420],[560,500]],'st',{name:'surulere'});
 // the far shore, hazy across the lagoon
 mapRoad([[1340,-10],[1500,30],[1680,64],[1880,110],[2020,160],[2200,180]],'art',{name:'far'});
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
     const u=i*sp+amp*Math.sin(v/L+ph)+(name==='lekki'?14*Math.sin(v/260+i):0);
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
  const dirt=(s.d==='mainW'||s.d==='mainC'||s.d==='mainE'||s.d==='far')&&rnd()<.3;
  const w=s.d==='lagos'?7:s.d==='eko'?16:s.d==='vi'?11:s.d==='marina'?10:s.d==='banana'?8:s.d.startsWith('main')||s.d==='far'?8:9;
  addRoad(s.pts,dirt?'dirt':'st',{w:dirt?w-1:w,cars:false});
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
const LAND_COL={main:'#cdb898',far:'#c9bba0',island:'#d2c2a6',banana:'#ded6c6',south:'#dcd2bf'};
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d');
 // water first: the lagoon is a murky green-teal, the Atlantic a deeper blue further out
 const lag=g.createLinearGradient(0,0,c.width,c.height);lag.addColorStop(0,'#3e9a9e');lag.addColorStop(.6,'#3a8f98');lag.addColorStop(1,'#2f7f93');
 g.fillStyle=lag;g.fillRect(0,0,c.width,c.height);
 // ocean: south of the coast and the harbour mouth
 const oc=[];for(let x=-400;x<=2400;x+=20)oc.push([x,x<640?990+Math.max(0,(640-x))*.0:coastY(x)+(x<990?60:0)]);
 const o0=m2w(0,1000),o1=m2w(0,1400);const og=g.createLinearGradient(0,cz(o0.z),0,cz(o1.z+300));og.addColorStop(0,'#2e9cc0');og.addColorStop(.25,'#2384b5');og.addColorStop(1,'#134d86');
 g.fillStyle=og;mapPath(g,[[-400,960],[300,960],[420,1010],[640,1030],...oc.filter(([x])=>x>=990),[2400,1500],[-400,1500]]);g.fill();
 // a soft blend where lagoon water meets the sea in the harbour
 g.save();g.globalAlpha=.5;const hb=g.createRadialGradient(cx(m2w(500,980).x),cz(m2w(500,980).z),0,cx(m2w(500,980).x),cz(m2w(500,980).z),220*cs);hb.addColorStop(0,'#2a90b8');hb.addColorStop(1,'rgba(42,144,184,0)');g.fillStyle=hb;g.fillRect(0,0,c.width,c.height);g.restore();
 // lagoon texture: ripples and darker channels
 for(let i=0;i<5000;i++){const mx=rr(-100,2200),my=rr(-100,1300);const m={x:mx,y:my};if(landAt(m))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.04,.14)})`;g.fillRect(cx(w.x),cz(w.z),rr(4,14)*cs,1*cs);}
 // land: sand edge, then the land itself
 const lands=[[MAINLAND,'main'],[FARSHORE,'far'],[ISLAND,'island'],[BANANA,'banana'],[SOUTH,'south']];
 for(const [poly] of lands){g.fillStyle='rgba(120,190,190,.45)';g.lineWidth=18*cs;g.strokeStyle='rgba(120,200,200,.35)';mapPath(g,poly);g.stroke();}
 for(const [poly] of lands){g.strokeStyle='#d8c9a2';g.lineWidth=7*cs;mapPath(g,poly);g.stroke();}
 for(const [poly,k] of lands){g.fillStyle=LAND_COL[k];mapPath(g,poly);g.fill();}
 // dusty texture: laterite blotches and speckle
 g.save();for(const [poly] of lands){mapPath(g,poly);}g.clip();
 for(let i=0;i<9000;i++){const mx=rr(-100,2200),my=rr(-100,1250);const w=m2w(mx,my);g.fillStyle=`rgba(${pick(['170,110,70','150,130,100','210,195,170','120,100,80'])},${rr(.03,.09)})`;g.beginPath();g.ellipse(cx(w.x),cz(w.z),rr(6,30)*cs,rr(4,18)*cs,rnd()*3,0,7);g.fill();}
 for(let i=0;i<60000;i++){g.fillStyle=`rgba(${rnd()<.5?255:110},${rnd()<.5?245:95},${rnd()<.5?230:80},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 g.restore();
 // the airport's dry grass
 g.save();mapPath(g,MAINLAND);g.clip();g.fillStyle='#bdbf94';mapPath(g,chaikin([[-260,-260],[520,-260],[520,300],[-260,300]],2));g.fill();
 for(let i=0;i<500;i++){const w=m2w(rr(-100,510),rr(-100,295));g.fillStyle=`rgba(${pick(['150,150,100','200,195,150','130,140,90'])},.12)`;g.beginPath();g.ellipse(cx(w.x),cz(w.z),rr(8,30)*cs,rr(4,14)*cs,0,0,7);g.fill();}
 g.restore();
 // the canal between Lagos Island and Ikoyi
 g.lineCap='round';g.lineJoin='round';
 g.strokeStyle='#c8b98f';g.lineWidth=14*cs;mapPath(g,CANAL,false);g.stroke();g.strokeStyle='#3c8f95';g.lineWidth=9*cs;g.stroke();
 // Eko Atlantic is new reclaimed sand
 g.fillStyle='#e6dcc4';mapPath(g,[[640,936],[990,948],[990,1110],[820,1120],[662,1114],[646,1104],[640,1040]]);g.fill();
 // the conservation forest at the east end of Lekki
 g.fillStyle='#7fae5e';mapEllipse(g,CONSERVE);g.fill();g.fillStyle='#6f9f52';mapEllipse(g,{...CONSERVE,rx:CONSERVE.rx*.7,ry:CONSERVE.ry*.7});g.fill();
}
function paintCoast(){
 const g=groundCanvas.getContext('2d');
 // the beach along Victoria Island and Lekki, and the seawall around Eko Atlantic
 const sand=[];for(let x=990;x<=2400;x+=12)sand.push([x,coastY(x)-30-4*Math.sin(x/37)]);for(let x=2400;x>=990;x-=12)sand.push([x,coastY(x)+3]);
 g.fillStyle='#f0dcaa';mapPath(g,sand);g.fill();
 g.strokeStyle='#8f9296';g.lineWidth=9*cs;mapPath(g,[[990,1040],[990,1110],[978,1114],[820,1120],[662,1114],[646,1104],[640,1040],[640,962]],false);g.stroke();
 g.strokeStyle='#b6b7b4';g.lineWidth=4*cs;g.stroke();
 // the moles at the harbour mouth
 g.strokeStyle='#8f9296';g.lineWidth=8*cs;mapPath(g,[[300,955],[350,1060],[388,1190]],false);g.stroke();mapPath(g,[[646,1110],[620,1180],[600,1260]],false);g.stroke();
 // Tarkwa Bay's little beach inside the west mole
 g.fillStyle='#f0dcaa';mapPath(g,[[300,962],[330,1000],[360,1040],[372,1010],[340,970]]);g.fill();
 // surf: the Atlantic breaks hard on this coast
 g.save();const sea=[[990,1000],...Array.from({length:120},(_,i)=>{const x=990+i*12;return [x,coastY(x)];}),[2400,1500],[990,1500]];mapPath(g,sea);g.clip();
 for(let k=0;k<5;k++){g.strokeStyle=`rgba(255,255,255,${[.9,.55,.38,.24,.16][k]})`;g.lineWidth=[2.6,2,1.6,1.4,1.2][k]*cs;const line=[];for(let x=990;x<=2400;x+=10)line.push([x,coastY(x)+2+k*9+3*Math.sin(x/(17+k*3)+k)]);mapPath(g,line,false);g.stroke();}
 g.strokeStyle='rgba(150,230,230,.45)';g.lineWidth=22*cs;const sh=[];for(let x=990;x<=2400;x+=10)sh.push([x,coastY(x)+6]);mapPath(g,sh,false);g.stroke();
 g.restore();
 // glints out at sea
 for(let i=0;i<1200;i++){const mx=rr(-200,2300),my=rr(980,1500);if(landAt({x:mx,y:my})||my<coastY(mx)+30&&mx>990)continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.12,.3)})`;g.fillRect(cx(w.x),cz(w.z),rr(6,18)*cs,1.2*cs);}
}
function paintRoads(){
 const g=groundCanvas.getContext('2d');g.lineCap='round';g.lineJoin='round';
 const order=['dirt','st','art','exp'];
 const ground=r=>r.bridge?r.pts.filter((p,i)=>{const t=i/(r.pts.length-1);return t<.06||t>.94;}):r.pts;
 // kerbs and pavements, then asphalt, then markings
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;if(SIDE[k]){g.strokeStyle=k==='st'?'#d9d0bf':'#e4dccd';g.lineWidth=(r.w+SIDE[k]*2)*cs;worldPath(g,r.pts);g.stroke();}}
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;g.strokeStyle=k==='dirt'?'#ae7d55':k==='st'?'#66676b':'#55575d';g.lineWidth=r.w*cs;worldPath(g,r.pts);g.stroke();}
 // dirt lanes are rutted and patchy
 for(const r of roads){if(r.kind!=='dirt')continue;g.strokeStyle='rgba(90,55,35,.25)';g.lineWidth=1.2*cs;g.setLineDash([6*cs,4*cs]);worldPath(g,r.pts.map(([x,z])=>[x+1.6,z]));g.stroke();g.setLineDash([]);}
 for(const r of roads){if(r.bridge||r.kind==='st'||r.kind==='dirt')continue;
  if(r.kind==='exp'){g.strokeStyle='#cfd1cf';g.lineWidth=1.8*cs;worldPath(g,r.pts);g.stroke();g.strokeStyle='#f4f1ea';g.setLineDash([5*cs,7*cs]);for(const off of [-6,6]){g.lineWidth=.7*cs;worldPath(g,offsetLine(r.pts,off));g.stroke();}g.setLineDash([]);}
  else{g.strokeStyle='#f3d36b';g.lineWidth=.9*cs;g.setLineDash([7*cs,7*cs]);worldPath(g,r.pts);g.stroke();g.setLineDash([]);}
 }
}
function offsetLine(pts,off){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [p[0]-dz/L*off,p[1]+dx/L*off];});}
function paintPlots(){
 const g=groundCanvas.getContext('2d');
 for(const p of plots){g.fillStyle='#e4dccd';g.fillRect(cx(p.x0-3),cz(p.z0-3),(p.x1-p.x0+6)*cs,(p.z1-p.z0+6)*cs);g.fillStyle=p.surface;g.fillRect(cx(p.x0),cz(p.z0),(p.x1-p.x0)*cs,(p.z1-p.z0)*cs);}
 const a=LANDMARKS.arena.plot;g.fillStyle='#4b4e57';g.fillRect(cx(a.x0+6),cz(a.z1-34),(a.x1-a.x0-12)*cs,28*cs);g.fillStyle='#f4f1ea';for(let x=a.x0+10;x<a.x1-10;x+=8)g.fillRect(cx(x),cz(a.z1-34),.8*cs,12*cs);
 // the airport: grass between a long runway and the taxiway
 const j=LANDMARKS.jet.w;g.fillStyle='#b9bf98';g.fillRect(cx(j.x-420),cz(j.z+30),600*cs,80*cs);g.fillStyle='#4b4e57';g.fillRect(cx(j.x-410),cz(j.z+56),580*cs,30*cs);
 g.fillStyle='#f4f1ea';for(let x=j.x-390;x<j.x+150;x+=26)g.fillRect(cx(x),cz(j.z+70.2),14*cs,1.6*cs);
 for(let k=0;k<8;k++){g.fillRect(cx(j.x-406),cz(j.z+59+k*3.4),16*cs,1.6*cs);g.fillRect(cx(j.x+150),cz(j.z+59+k*3.4),16*cs,1.6*cs);}
 g.fillStyle='#4b4e57';g.fillRect(cx(j.x-60),cz(j.z+20),16*cs,36*cs);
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
 wallLow:['#f2e2c4','#eed3b0','#f5ead6','#e9c9a4','#f0d9c8','#dfe6d6','#d8e2ea','#f6e7a8','#f2c6b0','#e6d2e6','#cfe3d7','#f8f3e8'],
 wallBright:['#f5b860','#7fc4d8','#f28e8e','#a3d39c','#f6d55c','#c9a3e0','#f4a6c8'],
 rust:['#8d4f33','#9c5a3a','#a8653f','#7a4a36','#b2734a','#6e4434','#93613f','#a35b3b','#7f5a48','#a07658'],
 roofZinc:['#b9bec2','#a7adb1','#c8cccc'],
 roofTile:['#4a5361','#3d4652','#5c6672','#7a3f33','#2f5a7a','#5a6b4a'],
 flat:['#d4cfc6','#c9c4bb','#dcd6cc','#bfc6c9','#d9cfc2'],
 tower:['#cfe4f2','#d9e8f0','#e2ecef','#dde9e3','#f1e6da','#c9dcea'],
 mid:['#efe4d4','#e9d2c2','#d8dde6','#f2e8da','#f6dcc8','#d6e6e2','#e8e0f0'],
};
let WALL_L,WALL_P;
function waterTank(x,y,z){const col=pick(['#1f2328','#1f2328','#2f5fa0','#f2f0ea']);addGeo(flatMat(col),GEO.cyl8,M4(x,y+2.2,z,0,1.8,4.4,1.8));}
// a low Lagos house or shop: rendered walls under a rusty zinc roof, or a flat roof with a water tank
function lowHouse(x,z,w,d,ang,zone){
 const tall=zone==='lagos'||zone==='market'?rnd()<.55:rnd()<.16;
 let h=tall?rr(9,20):rr(5,8.5);if(zone==='far')h=rr(4,7);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const col=rnd()<.12?pick(PAL.wallBright):pick(PAL.wallLow);
 obox(wallMat(rnd()<.6?'louvre':'plain',col),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const r=rnd();
 if(r<(zone==='far'?.9:.64)){// zinc roof: gable or hip, rust or bare zinc
  const mat=rustMat(rnd()<.84?pick(PAL.rust):pick(PAL.roofZinc));
  const along=w>d;const rh=rr(2.6,4.4);
  if(rnd()<.6)addGeo(mat,GEO.gable,M4(x,h,z,ang+(along?Math.PI/2:0),(along?d:w)+1.2,rh,(along?w:d)+1.2));
  else addGeo(mat,GEO.hip,M4(x,h,z,ang,w+1.2,rh,d+1.2));
 }else{// flat concrete roof: parapet, a water tank, sometimes a stair hut
  const c=Math.cos(ang),s=Math.sin(ang);
  obox(flatMat('#cfc8bb'),flatMat('#cfc8bb'),x,h,z,w,1,d,ang);
  const tx=rr(-.3,.3)*w,tz=rr(-.3,.3)*d;waterTank(x+tx*c+tz*s,h,z-tx*s+tz*c);
  if(rnd()<.35){const ux=-tx*.6,uz=-tz*.6;obox(wallMat('plain',col),flatMat('#bdb6a8'),x+ux*c+uz*s,h,z-ux*s+uz*c,4,3.5,4,ang);}
 }
 // a shop awning on the street side
 if((zone==='lagos'||zone==='market'||rnd()<.25)&&rnd()<.5){const c=Math.cos(ang),s=Math.sin(ang);addGeo(flatMat(pick(['#2f8ce0','#e2558f','#f2b705','#3fa36b','#e04e2f','#8a5cd6'])),GEO.boxg,M4(x+(d/2+1.2)*s,3.4,z+(d/2+1.2)*c,ang,w*.85,.5,2.4));}
}
// a villa in a walled compound: Ikoyi, Banana Island and the Lekki estates
function villa(x,z,w,d,ang,zone){
 let h=rr(7.5,11.5);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const col=pick(['#f8f5ee','#f2ece0','#efe7d8','#e9e4dc','#f5efe4','#e7ddd0']);
 const c=Math.cos(ang),s=Math.sin(ang);
 const hw=w*.72,hd=d*.62,ox=0,oz=-d*.12;const X=x+ox*c+oz*s,Z=z-ox*s+oz*c;
 obox(wallMat('plain',col),flatMat('#d8d0c2'),X,0,Z,hw,h,hd,ang);
 const rc=pick(PAL.roofTile);
 if(rnd()<.55)addGeo(flatMat(rc),GEO.hip,M4(X,h,Z,ang,hw+1.6,rr(3,4.5),hd+1.6));
 else{obox(flatMat('#d8d0c2'),flatMat('#e8e2d6'),X,h,Z,hw+1,1,hd+1,ang);if(rnd()<.5)obox(wallMat('glass','#dfeef5'),flatMat('#e8e2d6'),X+hw*.15*c,h+1,Z-hw*.15*s,hw*.5,4,hd*.6,ang);}
 // compound wall and the gate
 const wc=flatMat(pick(['#efe9df','#e6dfd2','#d9d1c4']));
 for(const [u,v,ww,dd] of [[0,-d/2,w,1],[0,d/2,w,1],[-w/2,0,1,d],[w/2,0,1,d]])obox(wc,wc,x+u*c+v*s,0,z-u*s+v*c,ww,2.6,dd,ang);
 if(rnd()<.22){const u=-w*.25,v=d*.32;obox(new THREE.MeshStandardMaterial({color:'#3fc3e6',roughness:.08}),null,x+u*c+v*s,.1,z-u*s+v*c,w*.3,.5,d*.18,ang);}
 if(rnd()<.18)tree(x+(w*.35)*c+(d*.3)*s,z-(w*.35)*s+(d*.3)*c,rr(.55,.8));
}
function midBlock(x,z,w,d,ang,zone){
 let h=zone==='vi'?rr(18,46):zone==='marina'?rr(24,60):rr(14,30);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<6)return;
 const glass=rnd()<(zone==='vi'?.4:.2),col=glass?pick(PAL.tower):pick(PAL.mid);
 obox(wallMat(glass?'glass':'plain',col),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const c=Math.cos(ang),s=Math.sin(ang);
 for(let i=0;i<2;i++){const u=rr(-.3,.3)*w,v=rr(-.3,.3)*d;obox(flatMat('#b9bcc2'),flatMat('#a9adb3'),x+u*c+v*s,h,z-u*s+v*c,rr(3,6),rr(2,4),rr(3,6),ang);}
 if(rnd()<.6)waterTank(x+w*.2*c,h,z-w*.2*s);
}
function tower(x,z,w,d,ang,zone,o={}){
 let h=o.h||(zone==='eko'?rr(50,115):zone==='marina'?rr(50,120):zone==='vi'?rr(40,110):rr(40,80));
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<10)return midBlock(x,z,w,d,ang,zone);
 const glass=rnd()<.78,col=glass?pick(PAL.tower):pick(PAL.mid);const wm=wallMat(glass?'glass':'plain',col),roof=flatMat(pick(PAL.flat));
 const c=Math.cos(ang),s=Math.sin(ang);
 // podium, then the shaft with a setback or two
 obox(wallMat('glass','#e4eef2'),roof,x,0,z,w+4,8,d+4,ang);
 let top=8,tw=w,td=d;obox(wm,roof,x,top,z,tw,h-top,td,ang);top=h;
 if(h>70&&rnd()<.6){tw*=.72;td*=.72;const hh=rr(10,26);obox(wm,roof,x,top,z,tw,hh,td,ang);top+=hh;}
 if(rnd()<.35){obox(flatMat('#e9edf0'),flatMat('#d9dde0'),x,top,z,tw*.5,rr(4,8),td*.5,ang);top+=4;}
 if(top>110&&rnd()<.6)addGeo(flatMat('#d8dde4',{metalness:.6,roughness:.3}),GEO.cyl8,M4(x,top+12,z,0,.8,24,.8));
 if(NIGHT&&top>80)addGeo(glow('#ff3b3b',3),GEO.sphere,M4(x,top+1,z,0,1.2,1.2,1.2));
 if(o.crane)crane(x+(w/2+6)*c,z-(w/2+6)*s,top+20,ang);
}
function crane(x,z,h,ang){
 const y=flatMat('#f2b705');addGeo(y,GEO.boxg,M4(x,h/2,z,ang,2.4,h,2.4));
 const c=Math.cos(ang+.7),s=Math.sin(ang+.7);addGeo(y,GEO.boxg,M4(x+c*14,h,z-s*14,ang+.7,46,1.6,1.6));
 addGeo(flatMat('#3a3a3a'),GEO.boxg,M4(x-c*8,h-1.5,z+s*8,ang+.7,6,3,3));
}
// lots along every road, then fill what's left between them
const ZONE_LOT={
 mainW:{w:[10,17],d:[10,16],set:1.2,gap:[.6,1.6],kind:'low'},
 mainC:{w:[10,16],d:[10,15],set:1,gap:[.5,1.4],kind:'low'},
 mainE:{w:[10,17],d:[10,16],set:1.2,gap:[.6,1.6],kind:'low'},
 lagos:{w:[7,12],d:[8,13],set:.5,gap:[.2,.8],kind:'low'},
 market:{w:[5,8],d:[5,8],set:.4,gap:[.6,1.4],kind:'stall'},
 marina:{w:[20,30],d:[20,28],set:3,gap:[3,6],kind:'tower'},
 ikoyi:{w:[22,30],d:[22,28],set:2,gap:[1,2],kind:'villa'},
 banana:{w:[24,32],d:[22,30],set:2,gap:[1,2],kind:'villa'},
 vi:{w:[20,30],d:[18,28],set:2.4,gap:[2,5],kind:'vi'},
 lekki:{w:[18,24],d:[18,24],set:2,gap:[.8,1.6],kind:'lekki'},
 eko:{w:[24,32],d:[24,32],set:6,gap:[40,80],kind:'tower'},
 far:{w:[9,15],d:[9,14],set:1,gap:[1,4],kind:'low'},
};
function placeBuilding(x,z,w,d,ang,zone){
 const L=ZONE_LOT[zone];if(!L)return;
 switch(L.kind){
  case 'low':return lowHouse(x,z,w,d,ang,zone);
  case 'stall':return stall(x,z,w,d,ang);
  case 'villa':return rnd()<(zone==='ikoyi'?.16:.06)?(rnd()<.5?tower(x,z,w*.9,d*.9,ang,zone):midBlock(x,z,w,d,ang,zone)):villa(x,z,w,d,ang,zone);
  case 'vi':return rnd()<.22?tower(x,z,w,d,ang,zone):midBlock(x,z,w,d,ang,zone);
  case 'lekki':return rnd()<.1?midBlock(x,z,w,d,ang,zone):villa(x,z,w,d,ang,zone);
  case 'tower':if(zone==='eko'){if(rnd()<.62)return ekoSite(x,z,w,d,ang);return tower(x,z,w,d,ang,zone,{crane:rnd()<.35});}return rnd()<.45?tower(x,z,w,d,ang,zone):midBlock(x,z,w,d,ang,zone);
 }
}
// Eko Atlantic is still filling in: fenced sites, foundations and a crane
function ekoSite(x,z,w,d,ang){
 const c=Math.cos(ang),s=Math.sin(ang);const f=flatMat('#2f6fb0');
 for(const [u,v,ww,dd] of [[0,-d/2,w,.6],[0,d/2,w,.6],[-w/2,0,.6,d],[w/2,0,.6,d]])obox(f,f,x+u*c+v*s,0,z-u*s+v*c,ww,2.2,dd,ang);
 if(rnd()<.6){const h=rr(6,24);obox(flatMat('#b9b4aa'),flatMat('#a9a49a'),x,0,z,w*.7,h,d*.7,ang);if(rnd()<.6)crane(x+w*.3*c,z-w*.3*s,h+rr(24,40),ang);}
}
// Balogun-style market: a tight patchwork of stalls under bright umbrellas and tarps
function stall(x,z,w,d,ang){
 const col=pick(['#e2558f','#f2b705','#2f8ce0','#3fa36b','#e04e2f','#ffffff','#8a5cd6','#ff9a3c','#1aa6b7']);
 if(rnd()<.45){addGeo(flatMat(col),new THREE.ConeGeometry(w*.6,1.6,8),M4(x,4.6,z,rnd()));addGeo(WHITE,GEO.cyl8,M4(x,2.2,z,0,.2,4.4,.2));}
 else{obox(flatMat(pick(PAL.wallLow)),flatMat(col),x,0,z,w,rr(3,4.5),d,ang);addGeo(rustMat(pick(PAL.rust)),GEO.gable,M4(x,4.4,z,ang,w+.8,1.6,d+.8));}
}
function buildCity(){
 LRECTS=landmarkRects();
 const zoneAt=(x,z)=>zoneOf(gm(x,z));
 // frontage along roads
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
     const cx_=px+ux*w/2-uz*side*off*-1,cz_=pz+uz*w/2+ux*side*off*-1;
     // the normal to the right of travel is (-uz,ux); side picks which kerb
     const nx=-uz*side,nz=ux*side,bxx=px+ux*w/2+nx*off,bzz=pz+uz*w/2+nz*off;
     if(zoneAt(bxx,bzz)===zone&&inFrame(gm(bxx,bzz),90)&&rectFree(bxx,bzz,w+.8,d+.8,ang)){rectTake(bxx,bzz,w+.4,d+.4,ang);placeBuilding(bxx,bzz,w,d,side>0?ang+Math.PI:ang,zone);}
     t+=w+rr(...L.gap);
    }
   }
  }
 }
 // infill between the streets: buildings take the district's angle
 for(let k=0;k<240000;k++){
  const mx=rr(-90,2090),my=rr(-90,1180);const zone=zoneOf({x:mx,y:my}),L=ZONE_LOT[zone];if(!L||zone==='eko'||zone==='vi'&&rnd()<.4)continue;const zz=zone==='marina'?'lagos':zone;
  const D=DIST[STREET_GROUP[zone]||zone],ang=(D?D.ang:0)*Math.PI/180+(rnd()<.2?rr(-.15,.15):0);
  const p=W([mx,my]);
  for(const f of [1,.75,.55]){const LL=ZONE_LOT[zz],w=rr(...LL.w)*f,d=rr(...LL.d)*f;if(w<5||d<5)break;
   if(rectFree(p[0],p[1],w+1.2,d+1.2,ang)){rectTake(p[0],p[1],w+.6,d+.6,ang);placeBuilding(p[0],p[1],w,d,ang,zz);break;}}
 }
}
// ---------- special districts ----------
function buildPort(){
 // Apapa: container stacks, gantry cranes on the quay, warehouses and a tank farm
 const ang=Math.atan2(-(m2w(352,860).z-m2w(362,702).z),(m2w(352,860).x-m2w(362,702).x));
 const qa=W([362,702]),qb=W([340,900]);const ux=(qb[0]-qa[0]),uz=(qb[1]-qa[1]),L=Math.hypot(ux,uz);const u=[ux/L,uz/L],n=[-u[1],u[0]];// n points away from the water? check sign below
 const toLand=(()=>{const t=[qa[0]+n[0]*30,qa[1]+n[1]*30];return landAt(gm(...t))?1:-1;})();
 const N=[n[0]*toLand,n[1]*toLand],a=Math.atan2(-u[1],u[0]);
 const at=(s,o)=>[qa[0]+u[0]*s+N[0]*o,qa[1]+u[1]*s+N[1]*o];
 const cols=['#c8432f','#2f6fb0','#e2a82f','#3f8f5a','#d06a2a','#7a8a99','#b8352b','#2a8a8f','#e6e2d8','#5a4a8a'];
 const grid=document.createElement('canvas');
 // apron
 const g=groundCanvas.getContext('2d');g.fillStyle='#b8b4ab';g.beginPath();[[0,0],[L+40,0],[L+40,230],[0,230]].forEach(([s,o],i)=>{const p=at(s,o);i?g.lineTo(cx(p[0]),cz(p[1])):g.moveTo(cx(p[0]),cz(p[1]));});g.fill();
 g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=.8*cs;for(let s=0;s<L+40;s+=28){worldPath(g,[at(s,40),at(s,200)]);g.stroke();}
 for(let s=20;s<L;s+=34)for(let o=48;o<190;o+=22){if(rnd()<.18)continue;const n2=Math.floor(rr(1,4));const p=at(s,o);if(!rectFree(p[0],p[1],30,10,a))continue;rectTake(p[0],p[1],30,10,a);
  for(let lv=0;lv<n2;lv++)for(let q=0;q<2;q++){const pp=at(s+q*12-6,o);obox(flatMat(pick(cols)),flatMat(pick(cols)),pp[0],lv*2.9,pp[1],11.6,2.8,4.6,a);}
 }
 // gantry cranes on the quay
 for(let s=30;s<L;s+=62){const p=at(s,10);const red=flatMat('#c8432f'),wht=flatMat('#eeeeea');
  for(const q of [-5,5])for(const o of [-6,6]){const pp=at(s+q,10+o);addGeo(red,GEO.boxg,M4(pp[0],20,pp[1],a,1.6,40,1.6));}
  const b0=at(s,-34),b1=at(s,30);addGeo(wht,GEO.boxg,M4((b0[0]+b1[0])/2,41,(b0[1]+b1[1])/2,a+Math.PI/2,64,3,3));
  addGeo(red,GEO.boxg,M4(p[0],44,p[1],a,8,6,10));
 }
 // ships alongside
 for(let s=40;s<L-40;s+=150)ship(at(s+50,-26),a,rr(.9,1.1),true);
 // warehouses and the tank farm further in
 for(let s=10;s<L;s+=40){const p=at(s,214);if(rectFree(p[0],p[1],34,22,a)){rectTake(p[0],p[1],34,22,a);obox(flatMat(pick(['#d9d2c4','#cfc7b8','#e4dccd','#c7cdd2'])),rustMat(pick(['#9fa6ad','#a7acb2','#8d4f33'])),p[0],0,p[1],34,rr(10,16),22,a);}}
 for(let i=0;i<10;i++){const p=at(30+(i%5)*26,260+Math.floor(i/5)*26);if(!rectFree(p[0],p[1],20,20,a))continue;rectTake(p[0],p[1],20,20,a);addGeo(flatMat('#efefea'),GEO.cyl,M4(p[0],5,p[1],0,9,10,9));}
}
function ship(p,a,s=1,docked=false){
 const hullCol=pick(['#2b2f3a','#8a2a24','#1f3d5a','#3b3f48']);const c=Math.cos(a),sn=Math.sin(a);
 const hull=new THREE.Shape();hull.moveTo(-50,-9);hull.lineTo(36,-9);hull.quadraticCurveTo(54,-4,58,0);hull.quadraticCurveTo(54,4,36,9);hull.lineTo(-50,9);hull.lineTo(-50,-9);
 const hg=new THREE.ExtrudeGeometry(hull,{depth:8,bevelEnabled:false});hg.rotateX(-Math.PI/2);
 addGeo(flatMat(hullCol),hg,M4(p[0],-2,p[1],a,s,s,s));
 addGeo(flatMat('#a33a2a'),GEO.boxg,M4(p[0],-1.2,p[1],a,108*s,1.6,18.6*s));
 // bridge house at the stern, containers on deck
 const at=(u,v)=>[p[0]+(u*c+v*sn)*s,p[1]+(-u*sn+v*c)*s];
 const bh=at(-42,0);obox(wallMat('plain','#f2f2ee'),flatMat('#dcdcd6'),bh[0],6*s,bh[1],10*s,14*s,16*s,a);
 const fn=at(-46,0);addGeo(flatMat('#c8432f'),GEO.boxg,M4(fn[0],22*s,fn[1],a,4*s,6*s,4*s));
 const cols=['#c8432f','#2f6fb0','#e2a82f','#3f8f5a','#d06a2a','#7a8a99'];
 for(let u=-30;u<34;u+=12.4)for(let v=-6;v<=6;v+=6)for(let lv=0;lv<Math.floor(rr(1,3.5));lv++){const q=at(u,v);obox(flatMat(pick(cols)),flatMat(pick(cols)),q[0],(6+lv*2.8)*s,q[1],12*s,2.7*s,5.6*s,a);}
 if(NIGHT){const l=at(-42,0);addGeo(glow('#ffe8a8',2.5),GEO.sphere,M4(l[0],22*s,l[1],0,1.2,1.2,1.2));}
}
// Makoko: houses on stilts over the lagoon, joined by water lanes, with canoes everywhere
function buildMakoko(){
 const a=0.15;
 for(let k=0;k<1400;k++){
  const mx=rr(700,880),my=rr(310,490),m={x:mx,y:my};if(!inPoly(m,MAKOKO)||landAt(m))continue;
  // leave lanes of water
  if(Math.abs(Math.sin(mx/14+my/40))<.18||Math.abs(Math.sin(my/12-mx/60))<.12)continue;
  const p=W([mx,my]),w=rr(5,8),d=rr(5,8),aa=a+rr(-.25,.25);
  if(!rectFree(p[0],p[1],w+2,d+2,aa))continue;rectTake(p[0],p[1],w+2,d+2,aa);
  obox(flatMat(pick(['#8a6a4a','#7a5a3c','#9b7b55','#6f553e','#a88a64'])),flatMat('#7a5a3c'),p[0],2.2,p[1],w,rr(2.6,3.6),d,aa);
  const c=Math.cos(aa),s=Math.sin(aa);for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]])addGeo(flatMat('#5a4632'),GEO.cyl8,M4(p[0]+(u*w/2*c+v*d/2*s)*.9,1.1,p[1]+(-u*w/2*s+v*d/2*c)*.9,0,.3,3,.3));
  addGeo(rustMat(pick(PAL.rust)),GEO.gable,M4(p[0],2.2+3.2,p[1],aa,w+.8,rr(1.6,2.4),d+.8));
  if(rnd()<.5)canoe(p[0]+rr(-6,6),p[1]+rr(-6,6),rnd()*3);
 }
}
function canoe(x,z,ry,s=1){addGeo(flatMat(pick(['#6b4a2a','#5a3f28','#7a5534'])),new THREE.CapsuleGeometry(1,7,3,6).rotateX(Math.PI/2).scale(1,.4,1),M4(x,.3,z,ry,s,s,s));}
function buildWaterLife(){
 // bamboo fish fences out in the lagoon, in rows and pens, and the wakes of the boats
 const g=groundCanvas.getContext('2d');
 for(let k=0;k<26;k++){const mx=rr(1150,2000),my=rr(170,600),m={x:mx,y:my};if(!isWater(m,40))continue;const a=rr(-.6,.6),len=rr(40,110),n=Math.floor(len/5);
  const w0=W([mx,my]),dir=[Math.cos(a),Math.sin(a)];
  g.strokeStyle='rgba(60,50,35,.5)';g.lineWidth=.8*cs;worldPath(g,[w0,[w0[0]+dir[0]*len,w0[1]+dir[1]*len]]);g.stroke();
  for(let i=0;i<=n;i++)addGeo(flatMat('#6b5a3c'),GEO.cyl8,M4(w0[0]+dir[0]*i*5,1,w0[1]+dir[1]*i*5,0,.25,2.4,.25));
  if(rnd()<.5){const r=rr(6,12),c=[w0[0]+dir[0]*len,w0[1]+dir[1]*len];for(let i=0;i<14;i++){const t=i/14*Math.PI*2;addGeo(flatMat('#6b5a3c'),GEO.cyl8,M4(c[0]+Math.cos(t)*r,1,c[1]+Math.sin(t)*r,0,.25,2.4,.25));}g.beginPath();g.arc(cx(c[0]),cz(c[1]),r*cs,0,7);g.stroke();}}
 const wake=(x,z,ry,len)=>{g.save();g.translate(cx(x),cz(z));g.rotate(-ry);g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=1*cs;g.beginPath();g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,-len*.25*cs);g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,len*.25*cs);g.stroke();g.restore();};
 for(let i=0;i<14;i++){const mx=rr(1100,2050),my=rr(150,620),m={x:mx,y:my};if(!isWater(m,20))continue;const p=W([mx,my]),ry=rnd()*6;
  addGeo(WHITE,new THREE.CapsuleGeometry(1.6,6,4,8).rotateX(Math.PI/2).scale(1,.5,1),M4(p[0],.5,p[1],ry+Math.PI/2));wake(p[0],p[1],ry,30);}
 // sand dredgers with their heaps
 for(let i=0;i<4;i++){const mx=rr(1200,1900),my=rr(250,560),m={x:mx,y:my};if(!isWater(m,40))continue;const p=W([mx,my]),a=rnd()*3;obox(flatMat('#4a4f57'),flatMat('#4a4f57'),p[0],0,p[1],12,2,32,a);addGeo(flatMat('#e8d29c'),new THREE.ConeGeometry(7,6,10),M4(p[0],5,p[1]));}
 // canoes and ferries on the lagoon, ships at anchor offshore waiting for the port
 for(let i=0;i<120;i++){const mx=rr(600,2100),my=rr(80,640),m={x:mx,y:my};if(isWater(m,14)){const p=W([mx,my]);canoe(p[0],p[1],rnd()*3,rr(.9,1.2));}}
 for(let i=0;i<9;i++){const mx=rr(1150,2000),my=rr(150,560),m={x:mx,y:my};if(!isWater(m,30))continue;const p=W([mx,my]),a=rnd()*3;
  addGeo(WHITE,new THREE.CapsuleGeometry(3,14,4,8).rotateX(Math.PI/2).scale(1,.55,1),M4(p[0],.8,p[1],a));
  obox(flatMat('#2f6fb0'),flatMat('#f2f2ee'),p[0],1.6,p[1],10,3,4.4,a+Math.PI/2);}
 for(let i=0;i<7;i++){const mx=rr(80,2000),my=rr(1090,1260),m={x:mx,y:my};if(!isWater(m,60)||my<coastY(mx)+60)continue;ship(W([mx,my]),rr(-.3,.3)+YAW,rr(.8,1.05));}
 // sand barges and a few boats in the harbour
 for(let i=0;i<10;i++){const mx=rr(380,640),my=rr(640,980),m={x:mx,y:my};if(!isWater(m,16))continue;const p=W([mx,my]);addGeo(WHITE,new THREE.CapsuleGeometry(2.4,9,4,8).rotateX(Math.PI/2).scale(1,.6,1),M4(p[0],.6,p[1],rnd()*3));}
}
function buildBridges(){
 for(const r of roads){if(!r.bridge)continue;
  const B=r.bridge,pts=r.pts,n=pts.length;let total=0;const acc=[0];for(let i=1;i<n;i++){total+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc.push(total);}
  const ramp=Math.min(50,total*.2);const H=t=>B.h*smooth(0,ramp,t)*smooth(0,ramp,total-t);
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
  for(let t=8;t<total-4;t+=r.name==='third'?16:12){const p=pointAt(pts,acc,t),h=H(t);if(h<2)continue;const m=gm(p[0],p[1]);
   if(isWater(m)){addGeo(pier,GEO.cyl8,M4(p[0],(h-1)/2-1,p[1],0,2.2,h+1,2.2));}
  }
  for(let t=10;t<total-6;t+=22){const p=pointAt(pts,acc,t),q=pointAt(pts,acc,t+1),ang=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),h=H(t);
   for(const sgn of [-1,1]){const nx=Math.sin(ang)*sgn*(w/2+.6),nz=Math.cos(ang)*sgn*(w/2+.6);addGeo(flatMat('#9aa0a6'),GEO.cyl8,M4(p[0]+nx,h+4,p[1]+nz,0,.25,7,.25));
    const lamp=NIGHT?glow(r.name==='link'?pick(['#c86bff','#4fd8ff','#ff5fb8']):'#ffcf7a',3):flatMat('#e8e4da');addGeo(lamp,GEO.boxg,M4(p[0]+nx*.92,h+7.6,p[1]+nz*.92,ang,2.2,.6,1));}}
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
// special buildings that make the skyline read as Lagos
function buildIcons(){
 const place=(mp,fn,fw=30,fd=30,ang=0)=>{const p=W(mp);rectTake(p[0],p[1],fw,fd,ang);fn(p[0],p[1]);};
 // the telecom tower block on Lagos Island: a tall slab with a mast
 place([826,708],(x,z)=>{obox(wallMat('plain','#e9e4da'),flatMat('#cfc8bb'),x,0,z,18,150,26,.25);obox(flatMat('#c43252'),flatMat('#c43252'),x,150,z,12,8,18,.25);addGeo(flatMat('#d8dde4',{metalness:.6}),GEO.cyl8,M4(x,180,z,0,.9,52,.9));if(NIGHT)addGeo(glow('#ff3b3b',3),GEO.sphere,M4(x,206,z,0,1.4,1.4,1.4));},22,30,.25);
 // the central mosque: green and gold domes with four minarets
 place([808,600],(x,z)=>{obox(wallMat('plain','#f3efe6'),flatMat('#e8e2d6'),x,0,z,56,18,56,.24);const gm2=NIGHT?glow('#2a9a60',.5):flatMat('#2a8a5a',{roughness:.4});
  addGeo(flatMat('#f3efe6'),GEO.cyl,M4(x,21,z,0,19,6,19));addGeo(gm2,GEO.dome,M4(x,24,z,0,19,22,19));addGeo(GOLD,GEO.cyl8,M4(x,49,z,0,.8,8,.8));addGeo(GOLD,GEO.sphere,M4(x,46,z,0,1.6,1.6,1.6));
  for(const [u,v] of [[-27,-27],[27,-27],[-27,27],[27,27]]){const c=Math.cos(.24),s=Math.sin(.24),X=x+u*c+v*s,Z=z-u*s+v*c;addGeo(WHITE,GEO.cyl,M4(X,30,Z,0,2.6,60,2.6));addGeo(gm2,GEO.dome,M4(X,60,Z,0,3.2,5,3.2));addGeo(flatMat('#e8e2d6'),GEO.cyl8,M4(X,46,Z,0,3.8,1.4,3.8));addGeo(GOLD,GEO.cyl8,M4(X,66,Z,0,.3,3,.3));}
  for(const [u,v] of [[-17,-17],[17,-17],[-17,17],[17,17]]){const c=Math.cos(.24),s=Math.sin(.24);addGeo(gm2,GEO.dome,M4(x+u*c+v*s,18,z-u*s+v*c,0,6,7,6));}},64,64,.24);
 // the cathedral on the Marina: a grey stone nave and a tall spire
 place([620,742],(x,z)=>{obox(wallMat('plain','#cfc9be'),flatMat('#8d8a86'),x,0,z,18,18,46,.24);addGeo(flatMat('#8d8a86'),GEO.gable,M4(x,18,z,.24,19,10,47));
  const tz=z+20;obox(wallMat('plain','#cfc9be'),flatMat('#8d8a86'),x+5,0,tz,10,34,10,.24);addGeo(flatMat('#8d8a86'),GEO.hip,M4(x+5,34,tz,.24,11,26,11));},22,50,.24);
 // the civic centre on Victoria Island's lagoon front: a curved glass block
 place([930,806],(x,z)=>{const g=new THREE.CylinderGeometry(30,30,34,32,1,false,-.4,2.4);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*126/5/TILE,uv.getY(i)*34/4.4/TILE);
  addGeo(wallMat('glass','#cfe6f2'),g,M4(x,17,z,.3));addGeo(flatMat('#e6eaec'),new THREE.CylinderGeometry(30,30,1.4,32,1,false,-.4,2.4),M4(x,34.7,z,.3));},50,40);
 // the toll plaza on the Lekki expressway
 {const r=roads.find(q=>q.name==='lekki');const acc=[0];for(let i=1;i<r.pts.length;i++)acc.push(acc[i-1]+Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));
  const t=acc.at(-1)*.56,p=pointAt(r.pts,acc,t),q=pointAt(r.pts,acc,t+1),ang=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),c=Math.cos(ang),s=Math.sin(ang);
  addGeo(WHITE,GEO.boxg,M4(p[0],10,p[1],ang,14,1.6,r.w+18));
  for(const v of [-1,1])for(const u of [-6,6])addGeo(flatMat(NGREEN),GEO.boxg,M4(p[0]+u*c+v*(r.w/2+6)*s,5,p[1]-u*s+v*(r.w/2+6)*c,ang,1.4,10,1.4));
  for(let k=-2;k<=2;k++){const v=k*5;obox(flatMat('#f2f2ee'),flatMat(NGREEN),p[0]+v*s,0,p[1]+v*c,4,4,2,ang);}
  if(NIGHT)addGeo(glow('#bfffd8',2),GEO.boxg,M4(p[0],9.1,p[1],ang,13,.3,r.w+16));}
 // the big LAGOS letters on the Eko Atlantic beachfront
 {const word='LAGOS',cols=['#0f8a4a','#f2b705','#e2558f','#2f8ce0','#ff7a2f'];
  for(let i=0;i<word.length;i++){const mx=1186+i*34,mp=[mx,coastY(mx)-12],p=W(mp);const geo=new TextGeometry(word[i],{font:FONT,size:24,depth:4,curveSegments:3,bevelEnabled:false});geo.computeBoundingBox();geo.translate(-geo.boundingBox.max.x/2,0,0);
   const o=new THREE.Mesh(geo,NIGHT?glow(cols[i],1.4):flatMat(cols[i]));o.position.set(p[0],1,p[1]);o.rotation.y=YAW;o.castShadow=o.receiveShadow=true;scene.add(o);rectTake(p[0],p[1],34,30,YAW);}}
}
function buildBeach(){
 // umbrellas, thatched huts and beach bars behind the surf
 for(let i=0;i<160;i++){const mx=rr(1000,2100),my=coastY(mx)-rr(6,24),m={x:mx,y:my};if(landAt(m)!=='south')continue;const w=W([mx,my]);
  if(rnd()<.2){addGeo(flatMat('#b89b64'),new THREE.ConeGeometry(5,3.4,8),M4(w[0],4.6,w[1]));addGeo(flatMat('#7a5a3a'),GEO.cyl8,M4(w[0],1.6,w[1],0,.4,3.2,.4));continue;}
  addGeo(flatMat(pick(['#e2558f','#f2b705','#2f8ce0','#ffffff','#0f8a4a','#ff7a4a'])),new THREE.ConeGeometry(3.6,1.4,8),M4(w[0],4.6,w[1]));addGeo(WHITE,GEO.cyl8,M4(w[0],2.3,w[1],0,.2,4.6,.2));}
 // palms along the coast road and the lagoon front, not everywhere
 for(const name of ['coast','lekki']){const r=roads.find(q=>q.name===name);for(let i=0;i<r.pts.length-1;i++){if(rnd()<(name==='coast'?.55:.3))continue;const [x,z]=r.pts[i],[x2,z2]=r.pts[i+1],dx=x2-x,dz=z2-z,L=Math.hypot(dx,dz)||1;for(const s of [-1,1]){const px=x-dz/L*s*(r.w/2+5),pz=z+dx/L*s*(r.w/2+5);if(!occ(px,pz)||!isWater(gm(px,pz))&&landAt(gm(px,pz))&&rnd()<.6)palm(px,pz,rr(.9,1.1));}}}
 // the conservation forest: the one deliberate patch of trees
 for(let i=0;i<70;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());const m={x:CONSERVE.x+Math.cos(a)*r*CONSERVE.rx*.9,y:CONSERVE.y+Math.sin(a)*r*CONSERVE.ry*.9};const w=W([m.x,m.y]);rectTake(w[0],w[1],4,4,0);tree(w[0],w[1],rr(.8,1.1));}
 // a little shade on Ikoyi's streets
 for(const s of streetPieces){if(s.d!=='ikoyi'&&s.d!=='banana')continue;for(let i=0;i<s.pts.length;i+=9){if(rnd()<.75)continue;const [x,z]=s.pts[i];const px=x+rr(-7,7),pz=z+rr(-7,7);if(!occ(px,pz))tree(px,pz,rr(.6,.85));}}
}
function streetLights(){
 if(!NIGHT)return;
 const pts=[];
 for(const r of roads){if(r.kind==='dirt'||r.kind==='st'&&rnd()<.55)continue;const acc=[0];for(let i=1;i<r.pts.length;i++)acc.push(acc[i-1]+Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));
  const stepL=r.kind==='st'?44:26;for(let t=rr(0,stepL);t<acc.at(-1);t+=stepL){const p=pointAt(r.pts,acc,t),q=pointAt(r.pts,acc,t+1),m=gm(p[0],p[1]);if(!inFrame(m,30)||r.bridge)continue;if(isWater(m))continue;const nx=-(q[1]-p[1]),nz=q[0]-p[0],L=Math.hypot(nx,nz)||1,o=r.w/2+2;pts.push([p[0]+nx/L*o,p[1]+nz/L*o,r.kind]);}}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:'#ffd99a'}),pts.length);const m=new THREE.Matrix4();
 pts.forEach(([x,z],i)=>{m.makeTranslation(x,8,z);im.setMatrixAt(i,m);});scene.add(im);
 const g=groundCanvas.getContext('2d');g.globalCompositeOperation='lighter';
 for(const [x,z,k] of pts){const r=(k==='st'?15:22)*cs,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),r);gr.addColorStop(0,'rgba(255,180,100,.75)');gr.addColorStop(1,'rgba(255,180,100,0)');g.fillStyle=gr;g.fillRect(cx(x)-r,cz(z)-r,r*2,r*2);}
 // the bridges throw their light on the water
 for(const r of roads){if(!r.bridge)continue;for(let i=0;i<r.pts.length;i+=2){const [x,z]=r.pts[i];const rad=26*cs,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),rad);const col=r.name==='link'?'180,110,255':'255,190,110';gr.addColorStop(0,`rgba(${col},.3)`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(cx(x)-rad,cz(z)-rad,rad*2,rad*2);}}
 g.globalCompositeOperation='source-over';
}

// ---------- traffic: the app's cars drive these routes, out along a road in one lane and back in the other ----------
// Heading h (0..15) faces h/16 of a turn from +x toward +z; it is also the column in the car sprite sheet.
const HEADS=16,CAR_COLORS=['#f4f4f4','#222831','#c43252','#3b6fd1','#9aa3ad','#2f9e8f','#7a2a2a'];// the last row is the yellow danfo bus
const headingOf=(dx,dz)=>((Math.round(Math.atan2(dz,dx)/(Math.PI*2/HEADS))%HEADS)+HEADS)%HEADS;
function trafficRoutes(visible){
 const routes=[];
 for(const r of roads){
  if(!(r.kind==='exp'||r.kind==='art')||r.name==='far')continue;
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
// The car sprite sheet the app drives: one row per paint colour (the last is a danfo), one column per heading, from the map's camera.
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
 // the danfo: a yellow minibus with black stripes and a roof rack
 const bus=new THREE.Group();{const tex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#f2b705';g.fillRect(0,0,w,h);g.fillStyle='#1a1a1a';g.fillRect(0,h*.4,w,h*.09);g.fillRect(0,h*.58,w,h*.05);},false);
  const b=new THREE.Mesh(new THREE.BoxGeometry(5.4,4.6,12.6).translate(0,2.7,0),new THREE.MeshStandardMaterial({map:tex,roughness:.5}));b.castShadow=true;bus.add(b);
  bus.add(new THREE.Mesh(new THREE.BoxGeometry(5.5,1.3,9).translate(0,3.6,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5})));
  bus.add(new THREE.Mesh(new THREE.BoxGeometry(4.4,.5,7).translate(0,5.25,-1),flatMat('#3a3a3a')));lights(bus,12.6);}
 if(NIGHT)hemi.intensity=1.1;
 scene.add(car,bus);
 for(let row=0;row<ROWS;row++){const danfo=row===ROWS-1;car.visible=!danfo;bus.visible=danfo;if(!danfo)bodyMat.color.set(CAR_COLORS[row]);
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
 landmark('arena',150,105,buildArena,{surface:'#cfd3c8',s:1.2});
 landmark('events',80,80,buildGrandHall,{surface:'#e6dcc8',s:1.35});
 landmark('label',52,48,buildPeach,{surface:'#efd9cf'});
 landmark('court',56,48,buildCourt,{surface:'#e6dcc8',s:1.35});
 landmark('police',50,52,buildPolice,{surface:'#cfd3da',s:1.35});
 landmark('club',44,48,buildClub,{surface:'#3e3250'});
 landmark('studio',50,42,buildStudio,{surface:'#d6dbe4',s:1.4});
 landmark('backlot',110,86,buildBacklot,{surface:'#d9cfbd',s:1.25});
 landmark('jet',100,60,g=>{buildJet(g);buildAirfield(g);},{surface:'#c9cdbf',s:1.4});
 landmark('yacht',1,1,buildYacht,{noPlot:true,s:1.4});
 landmark('home',60,46,buildHome,{surface:'#e3dccd',s:1.3});
 {const h=LANDMARKS.home.w;for(const [dx,dz] of [[-70,-50],[-70,50],[72,-50],[40,50],[-36,-56]])palm(h.x+dx,h.z+dz,1.05);}
 mainRoads();districtStreets();finishStreets();
 initOcc();
 paintRoads();paintCoast();paintPlots();
 // Eko Atlantic's marina for the yacht
 {const y=LANDMARKS.yacht.w,wood=flatMat('#b98d5e');for(let k=-2;k<=2;k++){if(!k)continue;box(wood,wood,y.x+k*30,.2,y.z-40,3,1,40);}box(wood,wood,y.x,.2,y.z-62,150,1,4);}
 buildBridges();buildIcons();buildPort();buildMakoko();buildCity();buildBeach();buildWaterLife();streetLights();
 addTrees();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 // render
 let view=cam;
 if(DEBUG){const c=WB;view=new THREE.OrthographicCamera(-(c.x1-c.x0)/2,(c.x1-c.x0)/2,(c.z1-c.z0)/2,-(c.z1-c.z0)/2,1,8000);view.position.set((c.x0+c.x1)/2,3000,(c.z0+c.z1)/2);view.up.set(0,0,-1);view.lookAt((c.x0+c.x1)/2,0,(c.z0+c.z1)/2);}
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,view));
 if(AO&&!DEBUG){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT)composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.6,.45,.85));
 composer.addPass(new OutputPass());
 composer.render();
 // metadata: each landmark's box on the map, and the roads cars can drive along (polylines, in map units)
 const meta={pins:{},traffic:[],runway:null};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 if(!DEBUG)meta.traffic=trafficRoutes(groundMask(ground));
 const j=LANDMARKS.jet.w;meta.runway=[gm(j.x-380,j.z+71),gm(j.x+150,j.z+71)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 // water routes for boats: the lagoon, the harbour and out at sea
 meta.boats=[[[1180,300],[1700,420]],[[1450,180],[1950,260]],[[420,760],[560,960]],[[150,1150],[700,1180]],[[1300,1110],[1900,1090]]];
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
