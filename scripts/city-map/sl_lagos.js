// Lagos for Streamer Life (city id sl_lagos). Builds the city in three.js from the same fixed 3/4 camera as every
// Classic city and writes the day image plus metadata (pin boxes, traffic loops) the app overlays.
// Its own layout, closer in than Popstar's Lagos: Yaba on the mainland at the top left, with the Third Mainland Bridge
// sweeping out over the lagoon past Makoko; Lagos Island's market streets, Freedom Park and the Marina; Ikoyi across
// the canal with Banana Island off its north shore; the Lekki-Ikoyi Link Bridge; Victoria Island along the Atlantic;
// Eko Atlantic on the reclaimed sand to the west; and Lekki Phase 1 running east to the conservation forest.
// Every place a player can visit has its own building, with its real name on it.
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
// Where each place's building stands, in map units (the same pins as strategy/stream-cities/sl_lagos.js).
export const PLACES={
 'lg-yaba':[318,212],'lg-balogun':[452,512],'lg-freedom':[604,628],'lg-onikan':[772,630],'lg-cms':[520,676],
 'lg-banana':[1262,318],'lg-civic':[900,790],'lg-quilox':[1012,850],'lg-eko':[1196,912],'lg-landmark':[1362,1000],
 'lg-atlantic':[580,950],'lg-admiralty':[1660,770],'lg-nike':[1812,664],'lg-lcc':[1916,900],home:[1740,900],
};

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
const coastY=x=>1038-(x-1000)*.014+5*Math.sin(x/83)+3*Math.sin(x/29);
const MAINLAND=chaikin(wob([[-260,-260],[830,-260],[812,-160],[780,-60],[730,40],[668,130],[600,214],[530,282],[456,334],[372,372],[280,398],[170,416],[60,432],[-260,462]],4));
const FARSHORE=chaikin(wob([[1120,-260],[2300,-260],[2300,250],[2150,268],[1980,236],[1820,196],[1660,150],[1520,100],[1400,40],[1260,-40]],5));
// Lagos Island and Ikoyi, split by the MacGregor canal
const ISLAND=chaikin(wob([[342,640],[338,560],[358,492],[408,448],[486,430],[574,440],[660,468],[740,504],[806,540],[870,546],[962,514],[1070,498],[1190,496],[1300,514],[1384,552],[1414,598],[1388,640],[1300,670],[1180,688],[1060,700],[950,710],[860,712],[790,716],[712,726],[620,736],[520,742],[432,736],[374,712]],3));
const CANAL=[[842,520],[846,600],[850,680],[852,740]];
const BANANA=chaikin(wob([[1060,330],[1090,272],[1170,238],[1270,228],[1370,238],[1440,268],[1462,320],[1424,366],[1330,392],[1220,396],[1120,384]],3),3);
// Victoria Island, Oniru and Lekki on the Atlantic, with Eko Atlantic built out on the sand at the west end
const EKO=[[384,884],[520,866],[640,858],[704,850],[760,880],[786,960],[790,1060],[760,1110],[680,1134],[540,1142],[430,1122],[388,1072]];
const SOUTH=(()=>{const n=wob([[704,850],[722,800],[800,772],[900,754],[1000,748],[1100,746],[1200,742],[1300,732],[1380,716],[1440,694],[1500,672],[1580,652],[1700,636],[1850,624],[2000,616],[2300,606]],4);
 const s=[];for(let x=2300;x>=792;x-=24)s.push([x,coastY(x)]);
 return [...chaikin(n,3,false),[2300,1060],...s,[790,1060],[760,1110],[680,1134],[540,1142],[430,1122],[388,1072],[384,884],[520,866],[640,858]];})();
const MAKOKO=[[560,300],[610,268],[680,252],[730,292],[722,350],[670,388],[600,384],[566,350]];
const MARKET=[[392,476],[470,456],[530,488],[528,552],[462,572],[398,548]];
const CONSERVE={x:1916,y:900,rx:84,ry:46};
function landAt(m){
 if(inPoly(m,ISLAND))return lineDist(m,CANAL)<5?null:'island';
 if(inPoly(m,BANANA))return 'banana';
 if(inPoly(m,SOUTH))return 'south';
 if(inPoly(m,MAINLAND))return 'main';
 if(inPoly(m,FARSHORE))return 'far';
 return null;
}
const isWater=(m,pad=0)=>!landAt(m)||(pad>0&&[[pad,0],[-pad,0],[0,pad],[0,-pad]].some(([dx,dy])=>!landAt({x:m.x+dx,y:m.y+dy})));
const MARINA_EDGE=chaikin([[400,728],[520,738],[640,730],[760,716],[840,712]],2,false);
function zoneOf(m){
 const L=landAt(m);
 if(!L)return 'water';
 if(L==='far')return 'far';
 if(L==='banana')return 'banana';
 if(L==='main')return 'yaba';
 if(L==='island'){
  if(inPoly(m,MARKET))return 'market';
  if(m.x<848)return lineDist(m,MARINA_EDGE)<30?'marina':'lagos';
  return 'ikoyi';
 }
 if(inPoly(m,EKO))return 'eko';
 if(((m.x-CONSERVE.x)/CONSERVE.rx)**2+((m.y-CONSERVE.y)/CONSERVE.ry)**2<1)return 'forest';
 if(m.x<1290)return 'vi';
 return 'lekki';
}
// the streets each district gets: angle (deg), pitch along and across, how much the streets wander, and how many stretches drop out
const DIST={
 yaba:{ang:-12,sp:[66,56],warp:10,gaps:.18,c:[318,212]},
 lagos:{ang:16,sp:[46,40],warp:8,gaps:.2,c:[600,600]},
 ikoyi:{ang:-6,sp:[92,76],warp:14,gaps:.24,c:[1130,600]},
 banana:{ang:-4,sp:[58,52],warp:8,gaps:.25,c:[1262,318]},
 vi:{ang:2,sp:[74,62],warp:4,gaps:.12,c:[1000,880]},
 lekki:{ang:-8,sp:[72,82],warp:16,gaps:.3,c:[1700,840]},
 eko:{ang:-4,sp:[100,86],warp:0,gaps:.05,c:[590,1000]},
 far:{ang:-8,sp:[96,96],warp:12,gaps:.38,c:[1700,-100]},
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
scene.background=new THREE.Color(NIGHT?'#0a1428':'#94d6ea');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
// warm tropical light, a touch of haze
const hemi=new THREE.HemisphereLight(NIGHT?'#4a5f9e':'#cfe2ff',NIGHT?'#1a1630':'#d6b48e',NIGHT?0.6:0.68);scene.add(hemi);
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

const NGREEN='#0f8a4a';// the flag's green
const INK=flatMat('#23262d'),CREAM=flatMat('#f3ecdf'),OCHRE=flatMat('#d9a441'),TERRA=flatMat('#c4643f'),INDIGO=flatMat('#2f3f7a'),WOOD=flatMat('#a77a4e'),THATCH=flatMat('#c2a26a'),GRASS=flatMat('#8fbf6a'),POOL=new THREE.MeshStandardMaterial({color:'#47c6e4',roughness:.08,metalness:.1,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:.1});
const BRIGHT=['#e2558f','#f2b705','#2f8ce0','#3fa36b','#e04e2f','#ffffff','#8a5cd6','#ff9a3c','#1aa6b7'];
// small props that live inside a landmark's group (local units)
function shrub(g,x,z,s=1,y=0){g.add(mesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:pick(['#4f8f3d','#5d9e45','#5a9a52','#6aa04a']),roughness:.9,flatShading:true}),x,y+s*5.6,z,s*4.4,s*3.8,s*4.4));g.add(mesh(GEO.cyl8,flatMat('#7a5a3a'),x,y+s*1.8,z,s*.5,s*3.6,s*.5));}
const FROND=(()=>{const f=[];for(let i=0;i<8;i++){const c=new THREE.ConeGeometry(.9,7,4);c.translate(0,3.5,0);c.rotateZ(-1.95);c.rotateY(i*Math.PI/4);c.scale(1,.5,1);f.push(c.toNonIndexed());}return mergeGeometries(f);})();
function gpalm(g,x,z,s=1,y=0){const h=s*rr(13,17);g.add(mesh(new THREE.CylinderGeometry(.35,.55,1,6),flatMat('#9c7a52'),x,y+h/2,z,s,h,s));g.add(mesh(FROND,flatMat(pick(['#4f9a3c','#5aa844','#468a36'])),x,y+h,z,s*1.2,s*1.2,s*1.2,rnd()*6));}
function umbrella(g,x,z,col,r=3.6,y=0){g.add(mesh(new THREE.ConeGeometry(r,1.4,8),flatMat(col),x,y+4.6,z));g.add(mesh(GEO.cyl8,WHITE,x,y+2.3,z,.2,4.6,.2));}
const DANFO_TEX=canvasTex(64,64,(c,w,h)=>{c.fillStyle='#f2b705';c.fillRect(0,0,w,h);c.fillStyle='#1a1a1a';c.fillRect(0,h*.42,w,h*.08);c.fillRect(0,h*.58,w,h*.05);},false);
function danfo(g,x,z,ry=0){const o=new THREE.Group();o.add(mesh(GEO.boxg,new THREE.MeshStandardMaterial({map:DANFO_TEX,roughness:.5}),0,2.5,0,5.2,4.4,11.6));o.add(mesh(GEO.boxg,GLASSD,0,3.4,0,5.3,1.2,8.4));o.add(mesh(GEO.boxg,DARK,0,4.9,-.6,4.2,.5,6.4));o.position.set(x,0,z);o.rotation.y=ry;g.add(o);}
function brt(g,x,z,ry=0){const o=new THREE.Group();o.add(mesh(GEO.boxg,flatMat('#2c55a6'),0,3,0,5.6,5,22));o.add(mesh(GEO.boxg,flatMat('#c8102e'),0,1.4,0,5.7,1.2,22.1));o.add(mesh(GEO.boxg,GLASSD,0,3.9,0,5.75,1.6,20));o.position.set(x,0,z);o.rotation.y=ry;g.add(o);}
function carG(g,x,z,ry=0,col=pick(['#f4f4f4','#222831','#9aa3ad','#2f4f7a','#7a2a2a','#c9c3b5'])){const o=new THREE.Group();o.add(mesh(GEO.boxg,flatMat(col,{metalness:.3,roughness:.35}),0,1.3,0,4.6,2.2,9.6));o.add(mesh(GEO.boxg,GLASSD,0,3,-.4,4.2,1.6,4.8));o.position.set(x,0,z);o.rotation.y=ry;g.add(o);}
function sign(g,str,size,x,y,z,{bg='#23262d',fg=WHITE,w=0,pad=1.6,ry=0,depth=.5}={}){
 const geo=new TextGeometry(str,{font:FONT,size,depth:.3,curveSegments:3,bevelEnabled:false});geo.computeBoundingBox();const tw=Math.min(w||1e9,geo.boundingBox.max.x-geo.boundingBox.min.x);
 const o=new THREE.Group();o.position.set(x,y,z);o.rotation.y=ry;g.add(o);
 if(bg)o.add(mesh(GEO.boxg,flatMat(bg),0,size*.5,-depth/2,tw+pad*2,size+pad*1.6,depth));
 text(o,str,size,fg,0,0,0,0,.4,w||0);return o;}
function railing(g,x0,x1,z,y,mat=WHITE){g.add(mesh(GEO.boxg,mat,(x0+x1)/2,y+1.1,z,x1-x0,.25,.25));for(let x=x0;x<=x1+.01;x+=2.4)g.add(mesh(GEO.boxg,mat,x,y+.55,z,.18,1.1,.18));}

// Yaba Creator Loft: an old print works by the railway, now studios. Brick, steel windows, a sawtooth roof, a glass
// annex for the podcast rooms, and a yard with a food truck where the creators hang out between shoots.
function buildLoft(g){
 bx(g,flatMat('#d8d1c3'),0,0,0,100,.4,76);
 boxWin(g,'plain','#c46a4c','#8d4a36',-8,0,-10,70,24,44);
 for(let i=0;i<5;i++)g.add(mesh(GEO.gable,flatMat(i%2?'#7d8790':'#8d969e'),-36+i*14+5,24,-10,14,10,44));
 bx(g,flatMat('#f1ece2'),-8,24,-31,70,4,2);
 bx(g,INK,-8,13.4,12.4,64,7,1);text(g,'YABA CREATOR LOFT',4,WHITE,-8,15,13,0,.4,58);
 boxWin(g,'glass','#cfe6ef','#ece7de',34,0,2,22,16,34);bx(g,flatMat('#2f9e6b'),34,16,2,23,1.2,35);
 // the yard: food truck, tables under umbrellas, a few cars
 const truck=new THREE.Group();truck.add(mesh(GEO.boxg,flatMat('#2f9e6b'),0,3.2,0,12,5.6,5.4));truck.add(mesh(GEO.boxg,flatMat('#f3ecdf'),0,4,2.8,7,2.4,.3));truck.add(mesh(GEO.boxg,flatMat('#f2b705'),0,5.6,3.6,8,.3,2.2));truck.position.set(-30,0,26);g.add(truck);
 for(const [x,z,c] of [[-10,26,'#f2b705'],[2,30,'#ffffff'],[14,26,'#2f9e6b']]){umbrella(g,x,z,c,3.4);bx(g,WOOD,x,0,z,3,1.6,3);}
 carG(g,30,30,Math.PI/2);carG(g,42,30,Math.PI/2,'#f4f4f4');
 shrub(g,-46,-30,.8);shrub(g,46,-28,.7);
}
// Balogun Market: the four-storey market hall with a shutter for every trader, under a yellow sign, and the stalls,
// umbrellas and tarps that spill out round it.
function buildBalogun(g){
 bx(g,flatMat('#cdbfa8'),0,0,0,112,.4,84);
 boxWin(g,'louvre','#efe2c8','#d4cab6',-10,0,-18,66,24,34);
 for(let f=0;f<3;f++)for(let i=0;i<10;i++)bx(g,flatMat(pick(BRIGHT)),-10-29.7+i*6.6,1+f*7.2,-.6,4.8,4.2,.4);
 bx(g,flatMat('#f2c230'),-10,24,-.4,50,6.4,1.2);text(g,'BALOGUN MARKET',3.8,INK,-10,25.3,.3,0,.4,46);
 bx(g,flatMat('#d4cab6'),-10,24,-18,68,1.2,36);
 for(let i=0;i<4;i++)bx(g,flatMat('#2f6fb0'),-34+i*16,25.2,-24,6,3,6);// water tanks on the roof
 // stalls along the front and the east side
 for(let i=0;i<11;i++)for(let j=0;j<2;j++){const x=-48+i*8.6,z=14+j*12;if(rnd()<.55)umbrella(g,x,z,pick(BRIGHT),3.8);else{bx(g,flatMat(pick(['#efe2c8','#e9d6b8','#f4ecdc'])),x,0,z,6.6,3.2,6.6);g.add(mesh(GEO.boxg,flatMat(pick(BRIGHT)),x,3.6,z,7.6,.3,7.6));}
  bx(g,flatMat(pick(['#e2558f','#2f8ce0','#f2b705','#3fa36b','#ffffff'])),x+rr(-1,1),0,z+3,2,1.2,1.6);}
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)umbrella(g,36+j*8,-30+i*9,pick(BRIGHT),3.6);
 danfo(g,40,30,Math.PI/2);
}
// Freedom Park: the old colonial prison on Broad Street, now a park for the arts. Laterite walls, the gatehouse, an
// open-air amphitheatre with a white canopy over the stage, a pond and a lot of shade.
function buildFreedom(g){
 bx(g,GRASS,0,0,0,104,.5,80);
 const wall=flatMat('#b4664a');
 for(const [x,z,w,d] of [[0,-40,104,2],[-52,0,2,80],[52,0,2,80],[-31,40,42,2],[31,40,42,2]])bx(g,wall,x,0,z,w,6,d);
 // the gatehouse
 bx(g,wall,-14,0,40,6,12,6);bx(g,wall,14,0,40,6,12,6);bx(g,flatMat('#9a5238'),0,12,40,34,4,6);
 sign(g,'FREEDOM PARK',3.2,0,12.4,43.4,{bg:'#23262d',w:30});
 // amphitheatre: stepped seats round a stage
 const steps=[];for(let k=0;k<6;k++){steps.push(new THREE.Vector2(12+k*3.4,k*1.1),new THREE.Vector2(12+k*3.4+3.4,k*1.1));}steps.push(new THREE.Vector2(32.4,0));
 const amph=new THREE.LatheGeometry([new THREE.Vector2(12,0),...steps],48,Math.PI*.5,Math.PI);g.add(mesh(amph,flatMat('#ddd3c2',{side:THREE.DoubleSide}),-14,0,-10));
 bx(g,flatMat('#c9bfae'),-14,0,-10,20,1.4,14);
 const canopy=new THREE.Mesh(new THREE.ConeGeometry(16,5,4,1,true),flatMat('#fbfaf6',{side:THREE.DoubleSide}));canopy.position.set(-14,13,-12);canopy.rotation.y=Math.PI/4;canopy.scale.set(1,1,.7);g.add(canopy);
 for(const [x,z] of [[-25,-20],[-3,-20],[-25,-3],[-3,-3]])g.add(mesh(GEO.cyl8,WHITE,x,5.5,z,.4,11,.4));
 // the pond, the café pavilion and the trees
 g.add(mesh(new THREE.CylinderGeometry(9,9,.6,24),POOL,30,.4,12,1.4,1,1));
 bx(g,CREAM,30,0,-22,22,6,12);g.add(mesh(GEO.hip,flatMat('#9a5238'),30,6,-22,25,4,15));
 for(const [x,z] of [[-42,24],[-30,28],[42,30],[44,-6],[12,-30],[-44,-30],[16,24],[-40,8]])shrub(g,x,z,rr(.8,1.1));
}
// Mobolaji Johnson Arena at Onikan: the small stadium on the Island where the football and the concerts happen.
function buildOnikan(g){
 bx(g,flatMat('#c9cdc4'),0,0,0,100,.4,70);
 bx(g,flatMat('#b75a3c'),0,0,0,82,.6,52);bx(g,flatMat('#3f8f3f'),0,.1,0,66,.7,38);
 for(let i=0;i<6;i++)bx(g,flatMat(i%2?'#46994a':'#3f8f3f'),-27.5+i*11,.15,0,11,.7,38);
 bx(g,WHITE,0,.2,0,.4,.72,38);
 // stands on both long sides, the main stand under a roof
 for(const s of [-1,1]){for(let k=0;k<5;k++)bx(g,flatMat(k%2?'#f4f4ef':NGREEN),0,0,s*(29+k*2.2),80,1.6+k*1.6,2.2);}
 bx(g,flatMat('#eef0ee'),0,0,-41,84,10,2);
 bx(g,flatMat('#f6f6f2'),0,17,-34,86,1.2,18);for(const x of [-40,-14,14,40])g.add(mesh(GEO.cyl8,WHITE,x,8.5,-41,.6,17,.6));
 bx(g,flatMat(NGREEN),0,14.6,-25.4,70,3.6,.6);text(g,'MOBOLAJI JOHNSON ARENA',2.4,WHITE,0,15.2,-25,0,.3,66);
 for(const [x,z] of [[-46,-32],[46,-32],[-46,32],[46,32]]){g.add(mesh(GEO.cyl8,flatMat('#c9ced4'),x,15,z,.7,30,.7));bx(g,flatMat('#fdfbe8'),x,29,z,7,4,2);}
}
// CMS Bus Terminal on the Marina: the BRT terminal's long white roof, buses in their bays, danfos lined up outside,
// and the footbridge over the road. The cathedral it's named for stands just behind.
function buildCMS(g){
 bx(g,flatMat('#c9c6be'),0,0,0,108,.4,66);
 for(let i=0;i<3;i++)bx(g,flatMat('#dedad0'),-6,0,-14+i*14,84,.9,4);
 const roof=new THREE.Mesh(new THREE.CylinderGeometry(40,40,90,32,1,true,-.5,1),flatMat('#f6f5f0',{side:THREE.DoubleSide}));roof.rotation.z=Math.PI/2;roof.position.set(-6,-26,0);g.add(roof);
 for(let x=-48;x<=36;x+=12)for(const z of [-18,18])g.add(mesh(GEO.cyl8,flatMat('#c43252'),x,6.5,z,.6,13,.6));
 brt(g,-24,-7,Math.PI/2);brt(g,8,7,Math.PI/2);brt(g,30,-7,Math.PI/2);
 for(let i=0;i<7;i++)danfo(g,-44+i*9,26,0);
 // the CMS pylon sign
 bx(g,flatMat('#c43252'),46,0,18,8,24,3);text(g,'CMS',4.6,WHITE,46,16,19.6,0,.4,7);
 sign(g,'CMS BUS TERMINAL',2.6,-6,12.6,-20.4,{bg:'#c43252',w:34});
 // footbridge over the road out front
 bx(g,flatMat('#e8e4da'),-6,9,36,110,1.2,4);for(const x of [-54,42])bx(g,flatMat('#e8e4da'),x,0,36,4,9,4);
}
// The Banana Island House: the creator mansion on the lagoon. Stacked white boxes, a lot of glass, an infinity pool
// over the water and a jetty with the house speedboat.
function buildBananaHouse(g){
 bx(g,flatMat('#e6dfd0'),0,0,0,118,.6,84);
 bx(g,GRASS,-34,0,-12,40,.7,40);
 boxWin(g,'glass','#e9f2f6','#efebe3',-4,.6,-12,64,12,32);
 boxWin(g,'plain','#fbfaf7','#efebe3',10,12.6,-16,54,11,30);bx(g,flatMat('#f8f6f0'),10,23.6,-16,58,1.4,34);
 boxWin(g,'glass','#e9f2f6','#efebe3',-18,23.6,-22,22,9,18);bx(g,flatMat('#f8f6f0'),-18,32.6,-22,25,1.2,21);
 bx(g,flatMat('#2b2f36'),30,25,-10,16,.6,16);// rooftop deck
 for(let i=0;i<3;i++)umbrella(g,26+i*6,-6,'#ffffff',2.6,25);
 bx(g,flatMat('#d9cdb7'),-4,0,18,82,1,24);bx(g,POOL,-6,.5,20,56,1,13);
 for(let i=0;i<5;i++)bx(g,WHITE,-30+i*7,1,31,3,1,5.4);
 // jetty and the boat
 bx(g,WOOD,46,0,30,6,1,36);bx(g,WOOD,46,0,46,20,1,5);
 g.add(mesh(new THREE.CapsuleGeometry(2.6,13,4,8).rotateX(Math.PI/2).scale(1,.5,1),WHITE,56,.8,38));bx(g,flatMat('#1f3550'),56,1.4,38,3.4,1.6,6);
 for(const [x,z,w,d] of [[0,-42,118,1.6],[-59,0,1.6,84],[59,-14,1.6,56]])bx(g,flatMat('#f1ece2'),x,0,z,w,4,d);
 carG(g,44,-26,0,'#222831');carG(g,50,-26,0,'#f4f4f4');
}
// Civic Towers on Ozumba Mbadiwe: the glass tower with the raked top over the lagoon, and the Civic Centre's long
// curved hall beside it, where the launches and the award nights happen.
function buildCivic(g){
 bx(g,flatMat('#d7dbdc'),0,0,0,96,.4,64);
 // the hall: a long curved glass front
 const hall=new THREE.CylinderGeometry(46,46,14,40,1,true,-.62,1.24);{const uv=hall.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*57/5/TILE,uv.getY(i)*14/4.4/TILE);}
 g.add(mesh(hall,wallMat('glass','#d6ecf4'),-6,7,-30));
 bx(g,flatMat('#eef0f0'),-6,0,-8,58,14,26);g.add(mesh(new THREE.CylinderGeometry(46,46,1.6,40,1,false,-.62,1.24),flatMat('#eef0f0'),-6,14.8,-30));
 sign(g,'CIVIC CENTRE',2.6,-6,9.4,16.4,{bg:'',fg:flatMat('#2c4a6e'),w:30});
 // the tower: a slim glass shaft cut at an angle on top
 boxWin(g,'glass','#bfe0ee','#dfe6ea',30,0,-14,24,82,22);
 const rake=new THREE.Mesh(new THREE.BoxGeometry(24,16,22),wallMat('glass','#bfe0ee'));rake.position.set(30,82,-14);g.add(rake);
 const cut=new THREE.Shape();cut.moveTo(-12,0);cut.lineTo(12,0);cut.lineTo(12,14);cut.lineTo(-12,0);const cg=new THREE.ExtrudeGeometry(cut,{depth:22.4,bevelEnabled:false});cg.translate(0,0,-11.2);
 g.add(mesh(cg,wallMat('glass','#9fcfe2'),30,90,-14));
 bx(g,flatMat('#2c4a6e'),30,30,-2.6,25,3,.6);text(g,'CIVIC TOWERS',2.4,WHITE,30,30.4,-2.2,0,.3,22);
 bx(g,flatMat('#2c4a6e'),30,0,-2.8,26,8,1);
 for(const x of [-40,-28,-16,-4,8])gpalm(g,x,22,.8);
}
// Quilox: the club on Ozumba Mbadiwe. Black stone, gold fins and the name in gold over the door, with the cars of
// whoever is inside parked out front.
function buildQuilox(g){
 bx(g,flatMat('#cfc9bd'),0,0,0,84,.4,62);
 boxWin(g,'plain','#2a2730','#1d1b22',0,0,-8,64,20,36);
 bx(g,flatMat('#17151b'),0,20,-8,66,2,38);
 const gold=flatMat('#d8b04c',{metalness:.55,roughness:.3});
 for(let i=0;i<13;i++)bx(g,gold,-30+i*5,1,10.3,.7,18,.8);
 bx(g,flatMat('#17151b'),0,8,12.4,34,8,1.2);text(g,'QUILOX',5.2,gold,0,9.2,13,0,.6,30);
 bx(g,gold,0,0,18,24,.3,8);bx(g,flatMat('#2a2730'),0,6.5,17,26,.6,10);
 for(const x of [-8,8])for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,gold,x,1.4,20+i*2.2,.3,2.8,.3));
 // rooftop lounge
 bx(g,WOOD,-10,22,-14,30,.4,18);for(let i=0;i<3;i++)umbrella(g,-20+i*10,-14,'#f3ecdf',3,22);
 for(const [x,c] of [[24,'#17151b'],[32,'#f4f4f4'],[-26,'#7a1d2e']])carG(g,x,26,0,c);
 gpalm(g,-36,18,.8);gpalm(g,36,12,.8);
}
// Eko Hotel and the Eko Convention Centre: the white hotel slabs over Victoria Island and the big hall next door,
// where every concert, wedding and award show in December ends up.
function buildEko(g){
 bx(g,flatMat('#d9d6cc'),0,0,0,128,.4,96);
 // the hotel tower with its blue bands, and the name on top
 boxWin(g,'plain','#f6f4ee','#e3dfd6',-30,0,-26,56,54,18);
 for(let f=1;f<11;f++)bx(g,flatMat('#4f86b8'),-30,f*4.8,-16.6,56.4,.7,.6);
 bx(g,flatMat('#f6f4ee'),-30,54,-26,30,8,14);sign(g,'EKO HOTEL',3.6,-30,55.2,-18.4,{bg:'',fg:flatMat('#1f4f86'),w:26});
 boxWin(g,'plain','#f6f4ee','#e3dfd6',-50,0,-6,18,30,22);
 // the convention centre: a wide hall under a folded roof
 bx(g,flatMat('#ece8de'),26,0,-8,62,16,52);
 for(let i=0;i<6;i++){const p=new THREE.Mesh(GEO.boxg,flatMat(i%2?'#e2ddd2':'#d6d0c3'));p.scale.set(11,1.2,56);p.position.set(26-27.5+i*11,19,-8);p.rotation.z=i%2?.28:-.28;g.add(p);}
 boxWin(g,'glass','#d6ecf4','#ece8de',26,0,19,56,10,4);
 bx(g,flatMat('#c9a227'),26,10.4,21.4,56,3.4,.6);text(g,'EKO CONVENTION CENTRE',2.2,INK,26,10.9,21.8,0,.3,52);
 // the forecourt: fountain, flags, palms and the pool on the garden side
 g.add(mesh(new THREE.CylinderGeometry(7,7,.8,24),POOL,26,.4,36));
 for(let i=0;i<5;i++){const x=6+i*10;g.add(mesh(GEO.cyl8,WHITE,x,7,44,.25,14,.25));bx(g,flatMat(i%2?'#ffffff':NGREEN),x+1.6,11,44,3,2,.2);}
 bx(g,POOL,-36,.4,22,30,.8,16);bx(g,flatMat('#e6dccb'),-36,0,22,38,.5,24);
 for(const [x,z] of [[-56,34],[-16,36],[-58,10],[-14,8],[60,40],[60,-30]])gpalm(g,x,z,.9);
}
// Landmark Beach in Oniru: the beach club. Boardwalks over the sand, thatched cabanas in rows, the restaurant
// pavilion and an arch over the way in.
function buildLandmark(g){
 bx(g,flatMat('#efd9a6'),0,0,0,108,.3,58);
 bx(g,WOOD,0,.3,-18,100,.6,6);for(let i=0;i<5;i++)bx(g,WOOD,-40+i*20,.3,0,4,.6,34);
 for(let i=0;i<8;i++)for(let j=0;j<2;j++){const x=-44+i*12.6,z=-4+j*16;bx(g,WOOD,x,0,z,6,.8,6);g.add(mesh(new THREE.ConeGeometry(5.2,3.4,4),THATCH,x,6.4,z,1,1,1,Math.PI/4));for(const [dx,dz] of [[-2.4,-2.4],[2.4,-2.4],[-2.4,2.4],[2.4,2.4]])g.add(mesh(GEO.cyl8,WOOD,x+dx,2.4,z+dz,.25,4.8,.25));}
 bx(g,CREAM,0,0,-28,36,6,10);g.add(mesh(GEO.gable,flatMat('#fbfaf6'),0,6,-28,38,8,12));
 bx(g,flatMat('#1aa6b7'),-30,0,-30,4,10,3);bx(g,flatMat('#1aa6b7'),30,0,-30,4,10,3);bx(g,flatMat('#1aa6b7'),0,10,-30,64,3.4,3);
 text(g,'LANDMARK BEACH',2.4,WHITE,0,10.5,-28.4,0,.3,58);
 for(let i=0;i<10;i++)umbrella(g,-46+i*10.2,24,pick(['#f2b705','#ffffff','#1aa6b7','#e2558f']),3.2);
 for(const x of [-52,-36,36,52])gpalm(g,x,-24,.9);
}
// Eko Atlantic: the new city on the sand. Two glass towers over the boulevard, the marina promenade, and the city's
// name standing on the waterfront.
function buildAtlantic(g){
 bx(g,flatMat('#e6e1d6'),0,0,0,112,.4,84);
 boxWin(g,'glass','#e4eef2','#dfe6ea',-4,0,-20,60,10,30);
 for(const [x,h] of [[-18,118],[14,96]]){boxWin(g,'glass','#bcdced','#dfe6ea',x,10,-22,20,h,20);bx(g,flatMat('#e9edf0'),x,10+h,-22,14,4,14);g.add(mesh(GEO.cyl8,flatMat('#d8dde4',{metalness:.6}),x,10+h+10,-22,.6,16,.6));
  for(let f=1;f<h/12;f++)bx(g,flatMat('#eef3f5'),x,10+f*12,-22,20.6,.8,20.6);}
 // promenade, the name in letters on it, and the marina
 bx(g,flatMat('#d6cdbb'),0,0,22,108,.6,22);
 {const word='EKO ATLANTIC';let x=-44;const mat=flatMat('#1aa6b7');for(const ch of word){if(ch===' '){x+=4;continue;}const geo=new TextGeometry(ch,{font:FONT,size:6.4,depth:1.6,curveSegments:3,bevelEnabled:false});const o=new THREE.Mesh(geo,ch==='E'||ch==='K'||ch==='O'?flatMat('#f2b705'):mat);o.position.set(x,.6,24);g.add(o);x+=7.6;}}
 for(let i=0;i<9;i++)gpalm(g,-48+i*12,14,.8);
 for(let k=-2;k<=2;k++)bx(g,WOOD,k*18,0,40,2.4,.8,10);
 for(const k of [-1,1])g.add(mesh(new THREE.CapsuleGeometry(2,10,4,8).rotateX(Math.PI/2).scale(1,.5,1),WHITE,k*9,.6,42));
}
// Admiralty Way: Lekki's restaurant strip. Three-storey blocks of grills, lounges and cafés with awnings and roof
// terraces, and the street sign on its gantry.
function buildAdmiralty(g){
 bx(g,flatMat('#d9d2c4'),0,0,0,104,.4,62);
 const fronts=['#f3ecdf','#e9dccb','#f6efe6','#dfe6e2','#efe0d0'];const aw=['#d9534f','#2f9e6b','#f2b705','#2f6fb0','#8a4fb8'];
 for(let i=0;i<5;i++){const x=-40+i*20,h=rr(14,20);boxWin(g,'plain',fronts[i],'#d4ccbe',x,0,-12,18,h,28);
  bx(g,flatMat(aw[i]),x,6,3.6,17,.5,5);bx(g,flatMat(aw[i]),x,h-5,2.4,14,3,.6);
  bx(g,WOOD,x,h,-14,16,.4,22);umbrella(g,x-4,-12,'#ffffff',2.4,h);umbrella(g,x+4,-18,aw[i],2.4,h);
  for(let k=0;k<3;k++){bx(g,WOOD,x-5+k*5,0,8,2.4,1.4,2.4);}}
 // the gantry with the street name
 for(const x of [-50,50])bx(g,flatMat('#2c3a4a'),x,0,22,1.6,12,1.6);bx(g,flatMat('#2c3a4a'),0,12,22,102,4,1.2);
 text(g,'ADMIRALTY WAY',2.8,WHITE,0,12.6,22.7,0,.3,40);
 for(let i=0;i<24;i++)g.add(mesh(GEO.sphere,flatMat('#ffe9b5',{emissive:new THREE.Color('#ffd27a'),emissiveIntensity:.2}),-46+i*4,11+Math.sin(i*.8)*.6,10,.4,.4,.4));
 carG(g,-30,28,Math.PI/2);carG(g,-12,28,Math.PI/2,'#222831');danfo(g,12,28,Math.PI/2);carG(g,34,28,Math.PI/2);
}
// Nike Art Gallery: five floors of ochre walls patterned in indigo adire, the biggest gallery in West Africa, with
// sculptures out front.
const ADIRE=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#2f3f7a';c.fillRect(0,0,w,h);c.strokeStyle='#e9e2d0';c.lineWidth=5;
 for(let y=0;y<h;y+=64)for(let x=0;x<w;x+=64){c.beginPath();c.arc(x+32,y+32,18,0,7);c.stroke();c.beginPath();c.moveTo(x+8,y+8);c.lineTo(x+56,y+56);c.moveTo(x+56,y+8);c.lineTo(x+8,y+56);c.stroke();c.fillStyle='#e9e2d0';c.fillRect(x+29,y+29,6,6);}},true);
function buildNike(g){
 bx(g,flatMat('#d6cdbb'),0,0,0,84,.4,66);
 boxWin(g,'plain','#d9a441','#b98a36',0,0,-8,50,34,36);
 for(let f=0;f<5;f++)bx(g,flatMat('#b98a36'),0,f*6.8,10.2,51,.8,.6);
 const pan=new THREE.MeshStandardMaterial({map:ADIRE,roughness:.85});
 for(const x of [-17,17])g.add(mesh(GEO.boxg,pan,x,17,10.4,12,30,.4));
 g.add(mesh(GEO.boxg,pan,25.2,17,-8,.4,30,30));
 bx(g,flatMat('#e9dcc0'),0,34,-8,52,1.4,38);bx(g,flatMat('#b98a36'),0,35.4,-8,52,.8,1);bx(g,flatMat('#b98a36'),0,35.4,10.4,52,.8,1);
 bx(g,INK,0,24,10.6,22,5,.6);text(g,'NIKE ART',2.8,flatMat('#d9a441'),0,25.4,11,0,.3,19);
 bx(g,INK,0,2,10.6,22,4,.6);text(g,'GALLERY',2.4,flatMat('#d9a441'),0,2.8,11,0,.3,19);
 for(const [x,z,h] of [[-26,22,8],[-14,26,10],[24,24,7]]){g.add(mesh(GEO.cyl8,flatMat('#6b4a2a'),x,h/2,z,1.4,h,1.4));g.add(mesh(GEO.sphere,flatMat('#4a3220'),x,h+1.6,z,1.8,2.2,1.8));}
 shrub(g,34,22,.8);shrub(g,-36,-24,.7);
}
// Lekki Conservation Centre: the forest at the end of Lekki with the canopy walkway zigzagging through the treetops
// and the thatched visitor centre at the gate.
function buildLCC(g){
 const deck=WOOD,post=flatMat('#6b4a2a');
 const pts=[[-50,20],[-30,-6],[-6,14],[16,-12],[38,8],[54,-16]];
 for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1],L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(-(z1-z0),x1-x0),y=14+i*1.5;
  const s=new THREE.Mesh(GEO.boxg,deck);s.scale.set(L,.5,2.2);s.position.set((x0+x1)/2,y,(z0+z1)/2);s.rotation.y=a;g.add(s);
  for(const k of [-1,1]){const r=new THREE.Mesh(GEO.boxg,flatMat('#c9a77a'));r.scale.set(L,.2,.2);r.position.set((x0+x1)/2-Math.sin(a)*k*1.1,y+1.4,(z0+z1)/2-Math.cos(a)*k*1.1);r.rotation.y=a;g.add(r);}
  g.add(mesh(GEO.cyl8,post,x0,y/2,z0,.5,y,.5));bx(g,deck,x0,y-.2,z0,4,.6,4);}
 g.add(mesh(GEO.cyl8,post,54,11,-16,.5,22,.5));
 // the visitor centre and the gate
 bx(g,flatMat('#e9dcc2'),-40,0,40,26,6,14);g.add(mesh(new THREE.ConeGeometry(18,7,4),THATCH,-40,9.5,40,1,1,.62,Math.PI/4));
 for(const x of [-14,14])bx(g,flatMat('#6b4a2a'),x+20,0,50,2.4,10,2.4);bx(g,flatMat('#3f8f3f'),20,10,50,32,4,1.4);
 text(g,'LEKKI CONSERVATION CENTRE',1.9,WHITE,20,10.7,50.8,0,.3,30);
}
// Your Lekki flat: a four-storey block with deep balconies on a quiet street in Phase 1, the generator house round
// the back and a guard at the gate.
function buildHomeFlat(g){
 bx(g,flatMat('#ddd6c8'),0,0,0,70,.4,56);
 boxWin(g,'plain','#f4eee4','#d9d2c4',0,0,-6,46,26,26);
 for(let f=1;f<4;f++)for(const x of [-14,0,14]){bx(g,flatMat('#f8f5ef'),x,f*6.5-.4,8.6,11,.6,4.6);railing(g,x-5.4,x+5.4,10.8,f*6.5,flatMat('#4a4f57'));}
 bx(g,flatMat('#c4643f'),0,26,-6,48,1.2,28);boxWin(g,'glass','#dfeef5','#e8e2d6',-10,27.2,-10,18,5,14);
 for(const x of [12,18])g.add(mesh(GEO.cyl8,flatMat('#2f6fb0'),x,30,-14,1.8,4.4,1.8));
 bx(g,flatMat('#8d969e'),26,0,-20,10,6,8);// generator house
 for(const [x,z,w,d] of [[0,-28,70,1.4],[-35,0,1.4,56],[35,0,1.4,56],[-20,28,30,1.4],[24,28,22,1.4]])bx(g,flatMat('#efe9df'),x,0,z,w,3.4,d);
 bx(g,flatMat('#2c3340'),4,0,28,10,3.6,.6);bx(g,flatMat('#e6dfd2'),-2,0,24,4,4,4);
 carG(g,-16,16,0,'#f4f4f4');shrub(g,26,16,.7);shrub(g,-28,-18,.6);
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
 // Herbert Macaulay Way down through Yaba to Carter Bridge
 mapRoad([[300,-120],[326,0],[348,120],[372,240],[392,320],[402,346]],'art',{name:'herbert'});
 mapRoad([[402,346],[422,398],[446,456]],'art',{bridge:{h:7},name:'carter'});
 mapRoad([[446,456],[452,470]],'art',{name:'carter-land',smooth:0});
 // Ikorodu Road in from the top, then Third Mainland Bridge out over the lagoon, past Makoko, onto the Island
 mapRoad([[540,-120],[610,-84],[690,-40]],'exp',{name:'ikorodu'});
 mapRoad([[690,-40],[760,10],[818,90],[842,200],[818,320],[762,418],[712,474],[694,506]],'exp',{bridge:{h:9},name:'third'});
 mapRoad([[694,506],[688,540],[686,560]],'art',{name:'third-land',smooth:0});
 // Eko Bridge from Ebute Metta onto the west of the Island
 mapRoad([[90,300],[160,346],[204,376]],'art',{name:'ebute'});
 mapRoad([[204,376],[276,444],[350,512]],'exp',{bridge:{h:9},name:'eko'});
 // Yaba's cross streets
 mapRoad([[-120,176],[100,186],[250,196],[350,200],[470,186],[590,148],[700,88]],'art',{name:'yaba-x'});
 mapRoad([[-120,330],[60,334],[160,346]],'art',{name:'yaba-s'});
 mapRoad([[150,-120],[160,60],[170,200],[170,320],[160,346]],'art',{name:'yaba-w'});
 mapRoad([[350,200],[450,250],[520,282]],'st',{name:'yaba-e',w:12});
 // Broad Street and the Marina across the Island, then Kingsway and Awolowo Road through Ikoyi to the Link Bridge
 mapRoad([[350,512],[400,560],[500,566],[600,556],[686,560],[790,572],[860,594],[960,580],[1080,568],[1200,566],[1310,580],[1392,600]],'art',{name:'broad'});
 mapRoad([[400,560],[404,640],[424,708],[520,716],[620,714],[720,704],[820,692],[900,686],[1000,686],[1080,680],[1200,668],[1310,640],[1392,600]],'art',{name:'marina'});
 // Lekki-Ikoyi Link Bridge
 mapRoad([[1392,600],[1440,614],[1492,634],[1540,662]],'art',{bridge:{h:11,pylon:.5},name:'link',smooth:1});
 mapRoad([[1540,662],[1564,696],[1580,722]],'art',{name:'link-land',smooth:1});
 // Falomo Bridge onto Victoria Island
 mapRoad([[1080,680],[1084,720],[1088,782]],'art',{bridge:{h:6},name:'falomo',smooth:1});
 // Banana Island's causeway
 mapRoad([[1262,390],[1260,448],[1258,504]],'st',{bridge:{h:3},name:'banana',w:12,smooth:1});
 // Ozumba Mbadiwe along Victoria Island's lagoon front, then the Lekki-Epe Expressway down the peninsula
 mapRoad([[700,872],[790,846],[900,830],[1000,816],[1088,806],[1200,798],[1320,780],[1430,748],[1580,722],[1720,724],[1880,714],[2160,704]],'exp',{name:'lekki'});
 // Akin Adesola and Adeola Odeku through Victoria Island
 mapRoad([[1088,806],[1092,880],[1096,950],[1100,998]],'art',{name:'akin'});
 mapRoad([[790,900],[900,894],[1000,890],[1092,884],[1200,880],[1290,870]],'art',{name:'adeola'});
 // the coast road behind the beach, round the back of Landmark
 mapRoad([[790,1000],[900,1002],[1100,1000],[1230,994],[1290,960],[1440,956],[1500,988],[1700,984],[1900,978],[2160,972]],'art',{name:'coast'});
 // Eko Atlantic's boulevards
 mapRoad([[420,1012],[560,1004],[680,1000],[790,1000]],'art',{name:'eko-blvd'});
 mapRoad([[704,872],[740,920],[760,960],[790,1000]],'art',{name:'eko-link'});
 // Admiralty Way: off the expressway into Lekki Phase 1, and the road east toward the forest
 mapRoad([[1580,722],[1588,800],[1600,880],[1620,984]],'art',{name:'admiralty'});
 mapRoad([[1592,836],[1760,834],[1900,826],[2160,820]],'art',{name:'admiralty-e'});
 // the far shore across the lagoon
 mapRoad([[1330,-20],[1480,50],[1660,110],[1840,160],[2000,190],[2200,200]],'art',{name:'far'});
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
  const dirt=(s.d==='yaba'||s.d==='far')&&rnd()<.3;
  const w=s.d==='lagos'?7:s.d==='eko'?16:s.d==='vi'?11:s.d==='marina'?10:s.d==='banana'?8:s.d==='yaba'||s.d==='far'?8:9;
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
const LAND_COL={main:'#e2d3b8',far:'#d9cdb6',island:'#e6d9c0',banana:'#ebe4d6',south:'#e8dfcb'};
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d');
 // the lagoon: clear green-teal, deepening toward the harbour
 const lag=g.createLinearGradient(0,0,c.width,c.height);lag.addColorStop(0,'#55c0bf');lag.addColorStop(.6,'#4bb6bb');lag.addColorStop(1,'#3fa6b8');
 g.fillStyle=lag;g.fillRect(0,0,c.width,c.height);
 // the Atlantic: south of the coast and round Eko Atlantic, out through the harbour mouth
 const oc=[];for(let x=792;x<=2400;x+=20)oc.push([x,coastY(x)]);
 const o0=m2w(0,980),o1=m2w(0,1400);const og=g.createLinearGradient(0,cz(o0.z),0,cz(o1.z+300));og.addColorStop(0,'#3fb9cf');og.addColorStop(.25,'#2a9cc4');og.addColorStop(1,'#1a6aa0');
 g.fillStyle=og;mapPath(g,[[-400,900],[200,940],[384,1000],[500,1160],[790,1100],...oc,[2400,1500],[-400,1500]]);g.fill();
 g.save();g.globalAlpha=.5;const hb=g.createRadialGradient(cx(m2w(260,900).x),cz(m2w(260,900).z),0,cx(m2w(260,900).x),cz(m2w(260,900).z),260*cs);hb.addColorStop(0,'#3aaccc');hb.addColorStop(1,'rgba(58,172,204,0)');g.fillStyle=hb;g.fillRect(0,0,c.width,c.height);g.restore();
 for(let i=0;i<5000;i++){const mx=rr(-100,2200),my=rr(-100,1300);const m={x:mx,y:my};if(landAt(m))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.05,.15)})`;g.fillRect(cx(w.x),cz(w.z),rr(4,14)*cs,1*cs);}
 // land: a pale wet edge, a sandy rim, then the land
 const lands=[[MAINLAND,'main'],[FARSHORE,'far'],[ISLAND,'island'],[BANANA,'banana'],[SOUTH,'south']];
 for(const [poly] of lands){g.lineWidth=18*cs;g.strokeStyle='rgba(150,220,215,.45)';mapPath(g,poly);g.stroke();}
 for(const [poly] of lands){g.strokeStyle='#e6d6ad';g.lineWidth=7*cs;mapPath(g,poly);g.stroke();}
 for(const [poly,k] of lands){g.fillStyle=LAND_COL[k];mapPath(g,poly);g.fill();}
 g.save();for(const [poly] of lands){mapPath(g,poly);}g.clip();
 for(let i=0;i<7000;i++){const mx=rr(-100,2200),my=rr(-100,1250);const w=m2w(mx,my);g.fillStyle=`rgba(${pick(['190,130,90','170,150,120','225,212,190','150,165,120'])},${rr(.03,.07)})`;g.beginPath();g.ellipse(cx(w.x),cz(w.z),rr(6,30)*cs,rr(4,18)*cs,rnd()*3,0,7);g.fill();}
 for(let i=0;i<50000;i++){g.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?248:105},${rnd()<.5?235:90},.045)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 g.restore();
 // the MacGregor canal between the Island and Ikoyi
 g.lineCap='round';g.lineJoin='round';
 g.strokeStyle='#d6c8a2';g.lineWidth=14*cs;mapPath(g,CANAL,false);g.stroke();g.strokeStyle='#4bb6bb';g.lineWidth=9*cs;g.stroke();
 // Eko Atlantic is new, pale reclaimed sand
 g.fillStyle='#eee6d2';mapPath(g,EKO);g.fill();
 // the conservation forest's floor
 g.fillStyle='#7fae5e';mapEllipse(g,CONSERVE);g.fill();g.fillStyle='#6f9f52';mapEllipse(g,{...CONSERVE,rx:CONSERVE.rx*.7,ry:CONSERVE.ry*.7});g.fill();
}
function paintCoast(){
 const g=groundCanvas.getContext('2d');
 // the beach from Victoria Island to Lekki, and the seawall round Eko Atlantic
 const sand=[];for(let x=792;x<=2400;x+=12)sand.push([x,coastY(x)-30-4*Math.sin(x/37)]);for(let x=2400;x>=792;x-=12)sand.push([x,coastY(x)+3]);
 g.fillStyle='#f3e2b4';mapPath(g,sand);g.fill();
 g.strokeStyle='#9a9c9e';g.lineWidth=9*cs;mapPath(g,[[790,1062],[760,1110],[680,1134],[540,1142],[430,1122],[388,1072],[384,884]],false);g.stroke();
 g.strokeStyle='#c6c6c2';g.lineWidth=4*cs;g.stroke();
 // the harbour mole off the west of Eko Atlantic
 // surf
 g.save();const sea=[[792,1000],...Array.from({length:140},(_,i)=>{const x=792+i*12;return [x,coastY(x)];}),[2400,1500],[792,1500]];mapPath(g,sea);g.clip();
 for(let k=0;k<5;k++){g.strokeStyle=`rgba(255,255,255,${[.9,.55,.38,.24,.16][k]})`;g.lineWidth=[2.6,2,1.6,1.4,1.2][k]*cs;const line=[];for(let x=792;x<=2400;x+=10)line.push([x,coastY(x)+2+k*9+3*Math.sin(x/(17+k*3)+k)]);mapPath(g,line,false);g.stroke();}
 g.strokeStyle='rgba(170,240,235,.45)';g.lineWidth=22*cs;const sh=[];for(let x=792;x<=2400;x+=10)sh.push([x,coastY(x)+6]);mapPath(g,sh,false);g.stroke();
 g.restore();
 for(let i=0;i<1200;i++){const mx=rr(-200,2300),my=rr(900,1500);if(landAt({x:mx,y:my})||(mx>790&&my<coastY(mx)+30))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.12,.3)})`;g.fillRect(cx(w.x),cz(w.z),rr(6,18)*cs,1.2*cs);}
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
 for(const p of plots){g.fillStyle='#ece5d8';g.fillRect(cx(p.x0-3),cz(p.z0-3),(p.x1-p.x0+6)*cs,(p.z1-p.z0+6)*cs);g.fillStyle=p.surface;g.fillRect(cx(p.x0),cz(p.z0),(p.x1-p.x0)*cs,(p.z1-p.z0)*cs);}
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
 rust:['#b0603f','#c06a45','#a85a3c','#c27a52','#9a5a40','#b8704a','#8f5a44','#c9845a','#a8653f','#b67250'],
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
 const tall=zone==='lagos'||zone==='market'?rnd()<.55:zone==='yaba'?rnd()<.3:rnd()<.16;
 let h=tall?rr(9,20):rr(5,8.5);if(zone==='far')h=rr(4,7);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const col=rnd()<.12?pick(PAL.wallBright):pick(PAL.wallLow);
 obox(wallMat(rnd()<.6?'louvre':'plain',col),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const r=rnd();
 if(r<(zone==='far'?.9:.64)){// zinc roof: gable or hip, rust or bare zinc
  const mat=rustMat(rnd()<.78?pick(PAL.rust):pick(PAL.roofZinc));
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
 yaba:{w:[10,16],d:[10,15],set:1,gap:[.5,1.4],kind:'low'},
 lagos:{w:[7,12],d:[8,13],set:.5,gap:[.2,.8],kind:'low'},
 market:{w:[5,8],d:[5,8],set:.4,gap:[.6,1.4],kind:'stall'},
 marina:{w:[20,30],d:[20,28],set:3,gap:[3,6],kind:'tower'},
 ikoyi:{w:[22,30],d:[22,28],set:2,gap:[1,2],kind:'villa'},
 banana:{w:[24,32],d:[22,30],set:2,gap:[1,2],kind:'villa'},
 vi:{w:[20,30],d:[18,28],set:2.4,gap:[2,5],kind:'vi'},
 lekki:{w:[18,24],d:[18,24],set:2,gap:[.8,1.6],kind:'lekki'},
 eko:{w:[24,32],d:[24,32],set:6,gap:[12,26],kind:'tower'},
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
  case 'tower':if(zone==='eko'){if(rnd()<.14)return ekoSite(x,z,w,d,ang);return tower(x,z,w,d,ang,zone,{crane:rnd()<.35});}return rnd()<.45?tower(x,z,w,d,ang,zone):midBlock(x,z,w,d,ang,zone);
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
// Makoko: houses on stilts in the lagoon under the Third Mainland Bridge, joined by water lanes, canoes everywhere
const THIRD_LINE=[[818,90],[842,200],[818,320],[762,418]];
function buildMakoko(){
 const a=0.15,stilts=[];
 for(let k=0;k<1100;k++){
  const mx=rr(556,736),my=rr(248,392),m={x:mx,y:my};if(!inPoly(m,MAKOKO)||landAt(m))continue;
  if(Math.abs(Math.sin(mx/14+my/40))<.18||Math.abs(Math.sin(my/12-mx/60))<.12)continue;
  const p=W([mx,my]),w=rr(5,8),d=rr(5,8),aa=a+rr(-.25,.25);
  if(stilts.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<9.5)||lineDist(m,THIRD_LINE)<16)continue;stilts.push(p);
  obox(flatMat(pick(['#8a6a4a','#7a5a3c','#9b7b55','#6f553e','#a88a64'])),flatMat('#7a5a3c'),p[0],2.2,p[1],w,rr(2.6,3.6),d,aa);
  const c=Math.cos(aa),s=Math.sin(aa);for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]])addGeo(flatMat('#5a4632'),GEO.cyl8,M4(p[0]+(u*w/2*c+v*d/2*s)*.9,1.1,p[1]+(-u*w/2*s+v*d/2*c)*.9,0,.3,3,.3));
  addGeo(rustMat(pick(PAL.rust)),GEO.gable,M4(p[0],2.2+3.2,p[1],aa,w+.8,rr(1.6,2.4),d+.8));
  if(rnd()<.5)canoe(p[0]+rr(-6,6),p[1]+rr(-6,6),rnd()*3);
 }
}
function buildWaterLife(){
 const g=groundCanvas.getContext('2d');
 // bamboo fish fences out in the open lagoon
 for(let k=0;k<22;k++){const mx=rr(1420,2000),my=rr(90,560),m={x:mx,y:my};if(!isWater(m,40))continue;const a=rr(-.6,.6),len=rr(40,100),n=Math.floor(len/5);
  const w0=W([mx,my]),dir=[Math.cos(a),Math.sin(a)];
  g.strokeStyle='rgba(60,50,35,.45)';g.lineWidth=.8*cs;worldPath(g,[w0,[w0[0]+dir[0]*len,w0[1]+dir[1]*len]]);g.stroke();
  for(let i=0;i<=n;i++)addGeo(flatMat('#6b5a3c'),GEO.cyl8,M4(w0[0]+dir[0]*i*5,1,w0[1]+dir[1]*i*5,0,.25,2.4,.25));}
 const wake=(x,z,ry,len)=>{g.save();g.translate(cx(x),cz(z));g.rotate(-ry);g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=1*cs;g.beginPath();g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,-len*.25*cs);g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,len*.25*cs);g.stroke();g.restore();};
 // speedboats with their wakes, canoes, and the yellow-and-white lagoon ferries
 for(let i=0;i<16;i++){const mx=rr(880,2050),my=rr(80,640),m={x:mx,y:my};if(!isWater(m,24))continue;const p=W([mx,my]),ry=rnd()*6;
  addGeo(WHITE,new THREE.CapsuleGeometry(1.6,6,4,8).rotateX(Math.PI/2).scale(1,.5,1),M4(p[0],.5,p[1],ry+Math.PI/2));wake(p[0],p[1],ry,30);}
 for(let i=0;i<80;i++){const mx=rr(560,2100),my=rr(60,640),m={x:mx,y:my};if(isWater(m,14)){const p=W([mx,my]);canoe(p[0],p[1],rnd()*3,rr(.9,1.2));}}
 for(let i=0;i<8;i++){const mx=rr(900,2000),my=rr(100,600),m={x:mx,y:my};if(!isWater(m,30))continue;const p=W([mx,my]),a=rnd()*3;
  addGeo(WHITE,new THREE.CapsuleGeometry(3,14,4,8).rotateX(Math.PI/2).scale(1,.55,1),M4(p[0],.8,p[1],a));
  obox(flatMat('#f2b705'),flatMat('#f2f2ee'),p[0],1.6,p[1],10,3,4.4,a+Math.PI/2);}
 // ships waiting offshore, and boats in the harbour and the creek
 for(let i=0;i<7;i++){const mx=rr(60,2000),my=rr(1110,1270),m={x:mx,y:my};if(!isWater(m,60)||(mx>790&&my<coastY(mx)+70))continue;ship(W([mx,my]),rr(-.3,.3)+YAW,rr(.8,1.05));}
 for(let i=0;i<12;i++){const mx=rr(60,700),my=rr(500,860),m={x:mx,y:my};if(!isWater(m,16))continue;const p=W([mx,my]),ry=rnd()*3;addGeo(WHITE,new THREE.CapsuleGeometry(2.4,9,4,8).rotateX(Math.PI/2).scale(1,.6,1),M4(p[0],.6,p[1],ry));if(rnd()<.5)wake(p[0],p[1],ry-Math.PI/2,24);}
 for(let i=0;i<3;i++){const mx=rr(80,300),my=rr(560,860),m={x:mx,y:my};if(!isWater(m,50))continue;ship(W([mx,my]),rr(-.4,.4)+YAW+1.2,rr(.8,.95));}
}
// buildings that make the skyline read as Lagos
function buildIcons(){
 const place=(mp,fn,fw=30,fd=30,ang=0)=>{const p=W(mp);rectTake(p[0],p[1],fw,fd,ang);fn(p[0],p[1]);};
 // NECOM House on the Marina: the old telecom slab with its mast
 place([690,676],(x,z)=>{obox(wallMat('plain','#e9e4da'),flatMat('#cfc8bb'),x,0,z,16,128,22,.25);obox(flatMat('#c43252'),flatMat('#c43252'),x,128,z,10,7,15,.25);addGeo(flatMat('#d8dde4',{metalness:.6}),GEO.cyl8,M4(x,156,z,0,.8,46,.8));},20,26,.25);
 // the Central Mosque by Idumota: green and gold domes, four minarets
 place([624,486],(x,z)=>{obox(wallMat('plain','#f3efe6'),flatMat('#e8e2d6'),x,0,z,46,15,46,.24);const gm2=flatMat('#2a8a5a',{roughness:.4});
  addGeo(flatMat('#f3efe6'),GEO.cyl,M4(x,17.5,z,0,15,5,15));addGeo(gm2,GEO.dome,M4(x,20,z,0,15,18,15));addGeo(GOLD,GEO.cyl8,M4(x,41,z,0,.7,7,.7));
  for(const [u,v] of [[-22,-22],[22,-22],[-22,22],[22,22]]){const c=Math.cos(.24),s=Math.sin(.24),X=x+u*c+v*s,Z=z-u*s+v*c;addGeo(WHITE,GEO.cyl,M4(X,25,Z,0,2.2,50,2.2));addGeo(gm2,GEO.dome,M4(X,50,Z,0,2.8,4.4,2.8));addGeo(flatMat('#e8e2d6'),GEO.cyl8,M4(X,38,Z,0,3.2,1.2,3.2));}},52,52,.24);
 // the toll plaza at the Admiralty end of the expressway
 {const r=roads.find(q=>q.name==='lekki');const acc=[0];for(let i=1;i<r.pts.length;i++)acc.push(acc[i-1]+Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));
  const t=acc.at(-1)*.66,p=pointAt(r.pts,acc,t),q=pointAt(r.pts,acc,t+1),ang=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),c=Math.cos(ang),s=Math.sin(ang);
  addGeo(WHITE,GEO.boxg,M4(p[0],10,p[1],ang,14,1.6,r.w+18));
  for(const v of [-1,1])for(const u of [-6,6])addGeo(flatMat(NGREEN),GEO.boxg,M4(p[0]+u*c+v*(r.w/2+6)*s,5,p[1]-u*s+v*(r.w/2+6)*c,ang,1.4,10,1.4));
  for(let k=-2;k<=2;k++){const v=k*5;obox(flatMat('#f2f2ee'),flatMat(NGREEN),p[0]+v*s,0,p[1]+v*c,4,4,2,ang);}}
}
function buildBeach(){
 // umbrellas and thatched huts behind the surf
 for(let i=0;i<170;i++){const mx=rr(800,2100),my=coastY(mx)-rr(6,24),m={x:mx,y:my};if(landAt(m)!=='south'||inPoly(m,EKO))continue;const w=W([mx,my]);if(occ(w[0],w[1]))continue;
  if(rnd()<.2){addGeo(THATCH,new THREE.ConeGeometry(5,3.4,8),M4(w[0],4.6,w[1]));addGeo(flatMat('#7a5a3a'),GEO.cyl8,M4(w[0],1.6,w[1],0,.4,3.2,.4));continue;}
  addGeo(flatMat(pick(['#e2558f','#f2b705','#2f8ce0','#ffffff','#0f8a4a','#ff7a4a'])),new THREE.ConeGeometry(3.6,1.4,8),M4(w[0],4.6,w[1]));addGeo(WHITE,GEO.cyl8,M4(w[0],2.3,w[1],0,.2,4.6,.2));}
 // palms along the coast road, the lagoon front and Eko Atlantic's boulevard
 for(const name of ['coast','lekki','eko-blvd','marina']){const r=roads.find(q=>q.name===name);for(let i=0;i<r.pts.length-1;i++){if(rnd()<(name==='marina'?.8:.5))continue;const [x,z]=r.pts[i],[x2,z2]=r.pts[i+1],dx=x2-x,dz=z2-z,L=Math.hypot(dx,dz)||1;for(const s of [-1,1]){const px=x-dz/L*s*(r.w/2+5),pz=z+dx/L*s*(r.w/2+5);const m=gm(px,pz);if(landAt(m)&&!occ(px,pz)){palm(px,pz,rr(.9,1.1));rectTake(px,pz,3,3,0);}}}}
 // the conservation forest, thick round the canopy walkway
 for(let i=0;i<150;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());const m={x:CONSERVE.x+Math.cos(a)*r*CONSERVE.rx*.92,y:CONSERVE.y+Math.sin(a)*r*CONSERVE.ry*.92};const w=W([m.x,m.y]);
  const L=LANDMARKS['lg-lcc'].w;if(Math.hypot(w[0]-(L.x-52),w[1]-(L.z+60))<30)continue;if(occ(w[0],w[1]))continue;tree(w[0],w[1],rr(1,1.5));}
 // shade on Ikoyi's and Lekki's streets
 for(const s of streetPieces){if(s.d!=='ikoyi'&&s.d!=='banana'&&s.d!=='lekki')continue;for(let i=0;i<s.pts.length;i+=9){if(rnd()<.75)continue;const [x,z]=s.pts[i];const px=x+rr(-7,7),pz=z+rr(-7,7);if(!occ(px,pz))tree(px,pz,rr(.6,.85));}}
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
function canoe(x,z,ry,s=1){addGeo(flatMat(pick(['#6b4a2a','#5a3f28','#7a5534'])),new THREE.CapsuleGeometry(1,7,3,6).rotateX(Math.PI/2).scale(1,.4,1),M4(x,.3,z,ry,s,s,s));}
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
   {const grp=new THREE.Group();const hb=new THREE.Mesh(GEO.boxg,WHITE);hb.scale.set(w+8,PH,6);hb.position.set(p[0],h+PH/2,p[1]);hb.visible=false;grp.add(hb);scene.add(grp);LANDMARKS['lg-link']={grp,plot:null,w:{x:p[0],z:p[1]}};}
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
 landmark('lg-yaba',50,38,buildLoft,{surface:'#d8d1c3',s:1.3});
 landmark('lg-balogun',56,42,buildBalogun,{surface:'#cdbfa8',s:1.25});
 landmark('lg-freedom',52,40,buildFreedom,{surface:'#8fbf6a',s:1.25});
 landmark('lg-onikan',50,35,buildOnikan,{surface:'#c9cdc4',s:1.15});
 landmark('lg-cms',54,33,buildCMS,{surface:'#c9c6be',s:1.2});
 landmark('lg-banana',59,42,buildBananaHouse,{surface:'#e6dfd0',s:1.2});
 landmark('lg-civic',48,32,buildCivic,{surface:'#d7dbdc',s:1.25});
 landmark('lg-quilox',42,31,buildQuilox,{surface:'#cfc9bd',s:1.25});
 landmark('lg-eko',64,48,buildEko,{surface:'#d9d6cc',s:1.2});
 landmark('lg-landmark',54,29,buildLandmark,{surface:'#efd9a6',s:1.25});
 landmark('lg-atlantic',56,42,buildAtlantic,{surface:'#e6e1d6',s:1.25});
 landmark('lg-admiralty',52,31,buildAdmiralty,{surface:'#d9d2c4',s:1.2});
 landmark('lg-nike',42,33,buildNike,{surface:'#d6cdbb',s:1.3});
 landmark('lg-lcc',60,50,buildLCC,{noPlot:true,s:1.3});
 landmark('home',35,28,buildHomeFlat,{surface:'#ddd6c8',s:1.3});
 {const h=LANDMARKS['lg-banana'].w;for(const [dx,dz] of [[-74,-52],[-74,40],[74,-40],[30,52],[-20,-56]])palm(h.x+dx,h.z+dz,1.05);}
 mainRoads();districtStreets();finishStreets();
 initOcc();
 paintRoads();paintCoast();paintPlots();
 buildBridges();buildIcons();buildMakoko();buildCity();buildBeach();buildWaterLife();streetLights();
 addTrees();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 let view=cam;
 if(DEBUG){const c=WB;view=new THREE.OrthographicCamera(-(c.x1-c.x0)/2,(c.x1-c.x0)/2,(c.z1-c.z0)/2,-(c.z1-c.z0)/2,1,8000);view.position.set((c.x0+c.x1)/2,3000,(c.z0+c.z1)/2);view.up.set(0,0,-1);view.lookAt((c.x0+c.x1)/2,0,(c.z0+c.z1)/2);}
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,view));
 if(AO&&!DEBUG){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.8;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT)composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.6,.45,.85));
 composer.addPass(new OutputPass());
 composer.render();
 // metadata: each landmark's box on the map, the roads cars drive, and water routes for boats
 const meta={pins:{},traffic:[],runway:null};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 if(!DEBUG)meta.traffic=trafficRoutes(groundMask(ground));
 meta.boats=[[[900,180],[1600,120]],[[1000,430],[1840,400]],[[1500,560],[2000,520]],[[420,800],[700,800]],[[80,560],[300,900]],[[900,1130],[1750,1110]]];
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
