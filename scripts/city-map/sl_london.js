// Streamer Life's London map. Builds the city in three.js, renders it from the same fixed 3/4 camera as every Classic
// city and writes the image plus metadata (pin boxes, road paths) the app overlays animations on.
// This is north and east London, where the UK's creators actually live and film: Regent's Canal runs through Camden
// Lock and King's Cross to Hackney Wick, the Lea comes down past the Marshes and the Olympic Park to the Royal Docks,
// and the Thames and the South Bank sit along the bottom. Every place in strategy/stream-cities/sl_london.js has its own
// building here with its real name on it. Day only.
// Streets are traced along a direction field that follows the water and the main roads, so blocks bend and meet at odd
// angles the way London's do. (The street, fabric and traffic machinery is shared with scripts/city-map/london.js.)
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
// Where each place sits on the map (map units). Same eleven places as every city.
// Where each place sits on the map (map units).
const PLACES={primrose:[205,330],camden:[432,312],kingscross:[745,392],soho:[640,800],piccadilly:[560,895],hydepark:[262,880],southbank:[720,1095],wembley:[150,235],highgate:[700,190],chicken:[1035,300],boxpark:[1140,660],bricklane:[1215,770],studio:[1440,495],marshes:[1390,190],stadium:[1700,630],westfield:[1880,510],excel:[1900,890],airport:[1880,1035]};

// ---------- random ----------
let seed=20261111;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const noise=(x,z)=>Math.sin(x*.011+1.3)*Math.cos(z*.013-.7)+.5*Math.sin(x*.027+z*.019+2.1)+.25*Math.cos(x*.05-z*.043);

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
const WB={x0:Math.min(...corners.map(c=>c.x))-200,x1:Math.max(...corners.map(c=>c.x))+200,z0:Math.min(...corners.map(c=>c.z))-160,z1:Math.max(...corners.map(c=>c.z))+300};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;
const inFrameW=(x,z,pad=0)=>inFrame(gm(x,z),pad);

// ---------- curves ----------
function crSample(pts,n=10){
 const out=[],P=[pts[0],...pts,pts.at(-1)];
 for(let i=1;i<P.length-2;i++){const p0=P[i-1],p1=P[i],p2=P[i+1],p3=P[i+2];
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;out.push([0,1].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)));}}
 out.push(pts.at(-1));return out;
}
const toW=pts=>pts.map(([mx,my])=>{const w=m2w(mx,my);return [w.x,w.z];});
function resample(pts,step){
 const out=[pts[0]];let carry=0;
 for(let i=1;i<pts.length;i++){const [ax,az]=pts[i-1],[bx,bz]=pts[i];const L=Math.hypot(bx-ax,bz-az);let t=step-carry;
  while(t<=L){out.push([ax+(bx-ax)*t/L,az+(bz-az)*t/L]);t+=step;}carry=L-(t-step);}
 if(Math.hypot(out.at(-1)[0]-pts.at(-1)[0],out.at(-1)[1]-pts.at(-1)[1])>step*.3)out.push(pts.at(-1));return out;
}
const curveW=(mapPts,step=4)=>resample(toW(crSample(mapPts)),step);
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/L));return Math.hypot(px-ax-dx*t,pz-az-dz*t);}
function offsetLine(pts,off){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [p[0]-dz/L*off,p[1]+dx/L*off];});}

// segments in a spatial hash, for nearest-distance queries
class SegIndex{
 constructor(cell=40){this.c=cell;this.m=new Map();}
 add(pts,data){for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],c=this.c;
  for(let x=Math.floor(Math.min(a[0],b[0])/c);x<=Math.floor(Math.max(a[0],b[0])/c);x++)for(let z=Math.floor(Math.min(a[1],b[1])/c);z<=Math.floor(Math.max(a[1],b[1])/c);z++){const k=x*73856+z;let l=this.m.get(k);if(!l)this.m.set(k,l=[]);l.push({a,b,data});}}}
 near(px,pz,r){let best={d:1e9,s:null};const c=this.c;
  for(let x=Math.floor((px-r)/c);x<=Math.floor((px+r)/c);x++)for(let z=Math.floor((pz-r)/c);z<=Math.floor((pz+r)/c);z++){const l=this.m.get(x*73856+z);if(!l)continue;for(const s of l){const d=segDist(px,pz,s.a[0],s.a[1],s.b[0],s.b[1]);if(d<best.d)best={d,s};}}
  return best;}
 each(px,pz,r,fn){const c=this.c,seen=new Set();
  for(let x=Math.floor((px-r)/c);x<=Math.floor((px+r)/c);x++)for(let z=Math.floor((pz-r)/c);z<=Math.floor((pz+r)/c);z++){const l=this.m.get(x*73856+z);if(!l)continue;for(const s of l){if(seen.has(s))continue;seen.add(s);const d=segDist(px,pz,s.a[0],s.a[1],s.b[0],s.b[1]);if(d<r)fn(s,d);}}}
}

// ---------- geography (map space, turned into world curves) ----------
// The Thames runs low across the frame with the South Bank under it. Regent's Canal is the spine: in at Little
// Venice, round the top of Regent's Park, through Camden Lock and King's Cross, then east to Hackney Wick, where it meets
// the River Lea coming down past the Marshes and the Olympic Park to the Royal Docks.
const RIVER_M=[[-90,1046],[120,1030],[330,1000],[520,985],[680,1000],[820,1032],[960,1040],[1100,1030],[1240,1018],[1360,1036],[1440,1078],[1470,1130],[1520,1168],[1610,1172],[1700,1150],[1790,1166],[1900,1200],[2110,1210]];
const RIVER=curveW(RIVER_M,6),RIVER_W=62;
const riverIdx=new SegIndex(60);riverIdx.add(RIVER);
const CANAL_M=[[-90,500],[60,486],[150,452],[250,412],[350,376],[430,352],[520,372],[610,410],[700,444],[790,452],[900,436],[1010,452],[1120,470],[1230,470],[1330,452],[1430,440],[1515,430]];
const CANAL=curveW(CANAL_M,5);
const LEA=curveW([[1520,-60],[1500,120],[1512,260],[1515,430],[1540,560],[1580,700],[1600,820],[1640,930],[1700,1010],[1740,1110],[1790,1166]],5);
const canalIdx=new SegIndex(60);canalIdx.add(CANAL);canalIdx.add(LEA);
const SERP=curveW([[30,858],[70,840],[120,832],[165,838],[195,854]],4);
const BOATING=curveW([[236,592],[262,612],[300,618],[330,604]],4);
const lakeIdx=new SegIndex(40);lakeIdx.add(SERP);lakeIdx.add(BOATING);
// parks (map-space ellipses): Regent's Park, Primrose Hill, Hyde Park, Hampstead Heath's edge, Victoria Park, the Marshes
const PARKS=[{x:290,y:590,rx:150,ry:74,name:'Regent\'s Park'},{x:205,y:350,rx:84,ry:44,name:'Primrose Hill'},{x:175,y:850,rx:150,ry:62,name:'Hyde Park'},
 {x:430,y:60,rx:210,ry:70,name:'Hampstead Heath'},{x:1290,y:575,rx:96,ry:40,name:'Victoria Park'},{x:1390,y:190,rx:118,ry:84,name:'Hackney Marshes'},
 {x:1700,y:640,rx:92,ry:52,name:'Olympic Park'}];
const mapEll=(m,p,pad=0)=>((m.x-p.x)/(p.rx+pad))**2+((m.y-p.y)/(p.ry+pad))**2<1;
const inParkM=(m,pad=0)=>PARKS.some(p=>mapEll(m,p,pad));
const inParkW=(x,z,pad=0)=>inParkM(gm(x,z),pad);
// the Royal Victoria Dock beside ExCeL, and the King George V dock under the City Airport runway
const DOCK=[[1730,930],[2110,920],[2110,960],[1750,968]];
const DOCK2=[[1660,1080],[2110,1062],[2110,1090],[1672,1108]];
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
const isRiverW=(x,z,pad=0)=>riverIdx.near(x,z,RIVER_W/2+pad+1).d<RIVER_W/2+pad;
const isWaterW=(x,z,pad=0)=>isRiverW(x,z,pad)||canalIdx.near(x,z,6+pad).d<5+pad||lakeIdx.near(x,z,12+pad).d<10+pad||inPoly(gm(x,z),DOCK)||inPoly(gm(x,z),DOCK2);
function riverAngleAt(mx,my){const w=m2w(mx,my),s=riverIdx.near(w.x,w.z,400).s;return Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]);}
// the West End and Soho: stone and stucco blocks; the City and Canary Wharf: towers; Hackney Wick and the docks:
// warehouses; the Nash terraces round Regent's Park and Primrose Hill: stucco; everywhere else: brick terraces
function zoneOf(m){
 if(Math.hypot((m.x-1030)/1.2,m.y-900)<110)return 'city';
 if(Math.hypot((m.x-1580)/1.1,m.y-1050)<70)return 'wharf';
 if(Math.hypot((m.x-560)/2.0,(m.y-820)/1.15)<150)return 'central';
 if((m.x>1380&&m.x<1500&&m.y>400&&m.y<540)||(m.x>1720&&m.y>860&&m.y<1080))return 'docks';
 return 'inner';
}
const stuccoAt=m=>(m.x<480&&m.y>280&&m.y<720)||(m.x<360&&m.y>720&&m.y<960);


// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.12:1.04;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0b1426':'#9cc6dc');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const hemi=new THREE.HemisphereLight(NIGHT?'#5a6cab':'#cfe0f5',NIGHT?'#221d3a':'#cbb89e',NIGHT?0.85:0.7);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#9fb4ff':'#fff1dc',NIGHT?0.5:2.8);
sun.position.set(-1300,1900,850);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);scene.add(sun);

// ---------- textures ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;
// kinds: glass (curtain wall), stone (Portland stone, tall sashes), brick (London stock, sashes), plain (render)
function windowTex(kind,lit){
 return canvasTex(512,512,(g,w)=>{
  const s=w/TILE;
  if(!lit&&kind==='brick'){g.fillStyle='#fff';g.fillRect(0,0,w,w);for(let y=0;y<w;y+=4){g.fillStyle=`rgba(0,0,0,${y%8?.05:.09})`;g.fillRect(0,y,w,1);}for(let i=0;i<5000;i++){g.fillStyle=`rgba(${rnd()<.5?0:255},${rnd()<.5?0:200},0,.06)`;g.fillRect(rnd()*w,rnd()*w,6,3);}}
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(lit){g.fillStyle='#000';g.fillRect(x,y,s,s);if(rnd()<(kind==='glass'?.45:.38)){g.fillStyle=pick(['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#ffdca0','#cfe4ff']);if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else g.fillRect(x+s*.3,y+s*.16,s*.4,s*.62);}continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#c9e2ee');gr.addColorStop(.55,'#6f9fbd');gr.addColorStop(1,'#46708f');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else{
    if(kind!=='brick'){g.fillStyle=kind==='stone'?'#f6f1e6':'#f4efe8';g.fillRect(x,y,s,s);}
    if(kind==='stone'){g.fillStyle='rgba(0,0,0,.06)';g.fillRect(x,y+s-5,s,3);}
    // tall sash window with a white frame
    g.fillStyle='rgba(255,255,255,.9)';g.fillRect(x+s*.26,y+s*.12,s*.48,s*.68);
    const gr=g.createLinearGradient(x,y+s*.15,x+s*.5,y+s*.8);gr.addColorStop(0,'#a3c3d8');gr.addColorStop(1,'#3e5b78');
    g.fillStyle=gr;g.fillRect(x+s*.3,y+s*.15,s*.4,s*.62);
    g.fillStyle='rgba(255,255,255,.85)';g.fillRect(x+s*.3,y+s*.45,s*.4,s*.04);
    if(kind==='brick'){g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x+s*.24,y+s*.8,s*.52,s*.05);}
   }
  }
 });
}
const TEX={plain:windowTex('plain'),glass:windowTex('glass'),stone:windowTex('stone'),brick:windowTex('brick')};
if(NIGHT){TEX.plainLit=windowTex('plain',true);TEX.glassLit=windowTex('glass',true);TEX.stoneLit=windowTex('stone',true);TEX.brickLit=windowTex('brick',true);}
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.88,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEX[kind+'Lit'];m.emissiveIntensity=glass?.75:.85;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){const k='g'+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.4,roughness:.5});}
// lights that only switch on at night
function lamp(color,i=2){const k='l'+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(NIGHT?color:'#e8e4da'),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i:0,roughness:.5});}

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
function quad(b,p0,p1,p2,p3,n,u,v){b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);b.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);}
// a box turned to angle a (radians, in the ground plane): w along the street, d across it
function obox(wall,roof,cx,cz,a,w,h,d,y0=0,mw=5,mh=4.4){
 const W=bucket(wall),R=bucket(roof||wall),c=Math.cos(a),s=Math.sin(a),y1=y0+h;
 const P=(u,v,y)=>[cx+u*c-v*s,y,cz+u*s+v*c];
 const U=x=>x/mw/TILE,V=x=>x/mh/TILE,hw=w/2,hd=d/2;
 const faces=[[[-hw,hd],[hw,hd],[-s,c],w],[[hw,hd],[hw,-hd],[c,s],d],[[hw,-hd],[-hw,-hd],[s,-c],w],[[-hw,-hd],[-hw,hd],[-c,-s],d]];
 for(const [[u0,v0],[u1,v1],[nx,nz],L] of faces)quad(W,P(u0,v0,y0),P(u1,v1,y0),P(u1,v1,y1),P(u0,v0,y1),[nx,0,nz],U(L),V(h));
 quad(R,P(-hw,hd,y1),P(hw,hd,y1),P(hw,-hd,y1),P(-hw,-hd,y1),[0,1,0],1,1);
}
const box=(wall,roof,cx,y0,cz,w,h,d,mw,mh)=>obox(wall,roof,cx,cz,0,w,h,d,y0,mw,mh);
function addGeo(mat,geo,matrix){
 const g=geo.index?geo.toNonIndexed():geo.clone();if(matrix)g.applyMatrix4(matrix);
 const b=bucket(mat),p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;
 for(let i=0;i<p.length;i++){b.pos.push(p[i]);b.nor.push(n[i]);}
 for(let i=0;i<p.length/3;i++){b.uv.push(uv?uv[i*2]:0,uv?uv[i*2+1]:0);}
}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
function flush(){for(const b of buckets.values()){if(!b.pos.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));const m=new THREE.Mesh(g,b.mat);m.castShadow=m.receiveShadow=!b.mat.noShadow;scene.add(m);}}
const GEO={
 cyl:new THREE.CylinderGeometry(1,1,1,16),cyl8:new THREE.CylinderGeometry(1,1,1,8),
 gable:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,.5);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;})(),
 hip:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0),
 // mansard: a box whose top is pulled in, like a slate roof storey
 mansard:(()=>{const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>.5){p.setX(i,p.getX(i)*.72);p.setZ(i,p.getZ(i)*.6);}g.computeVertexNormals();return g;})(),
 sphere:new THREE.SphereGeometry(1,24,16),dome:new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),
 boxg:new THREE.BoxGeometry(1,1,1),
};

// ---------- landmark helpers ----------
const LANDMARKS={},EXTRAS={},plots=[];
function placeGroup(at,build,o={}){
 const w=m2w(at[0],at[1]),S=o.s||1.4,grp=new THREE.Group();build(grp);grp.scale.setScalar(S);grp.position.set(w.x,o.y||0,w.z);grp.rotation.y=o.ry||0;
 grp.traverse(x=>{if(x.isMesh){x.castShadow=x.receiveShadow=true;}});scene.add(grp);return {grp,w,S};
}
// a landmark: its group, plus an oriented plot of ground that streets and other buildings keep off
function landmark(id,hx,hz,build,o={}){
 const at=PLACES[id]||o.at,{grp,w,S}=placeGroup(at,build,o);
 const plot={cx:w.x,cz:w.z,ry:o.ry||0,hx:hx*S,hz:hz*S,id,surface:o.surface||'#d9d3c7'};
 if(hx>1)plots.push(plot);
 (PLACES[id]?LANDMARKS:EXTRAS)[id]={grp,plot,w};
}
function inPlotW(x,z,pad=0){for(const p of plots){const dx=x-p.cx,dz=z-p.cz,c=Math.cos(p.ry),s=Math.sin(p.ry);const lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<p.hx+pad&&Math.abs(lz)<p.hz+pad)return p;}return null;}
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{const o=mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d);g.add(o);return o;};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d,mw=5,mh=4.4){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/mw/TILE,uv.getY(i)*dims[f][1]/mh/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
function pinnacle(g,mat,x,y,z,h=8,r=1){g.add(mesh(GEO.cyl8,mat,x,y+h*.35,z,r,h*.7,r));g.add(mesh(new THREE.ConeGeometry(r*1.2,h*.45,4),mat,x,y+h*.7+h*.2,z));}
function person(g,x,z,col){g.add(mesh(GEO.cyl8,flatMat(col),x,1.3,z,.7,2.6,.7));g.add(mesh(GEO.sphere,flatMat('#e6c3a3'),x,3,z,.55,.55,.55));}

const WHITE=flatMat('#f6f2ea'),STONE=flatMat('#ece3d0'),PORTLAND=flatMat('#e9e2d2'),GOLD=flatMat('#f0c04e',{metalness:.35,roughness:.3}),DARK=flatMat('#2f2c38'),SLATE=flatMat('#5f6872'),LEAD=flatMat('#8d979e',{metalness:.3,roughness:.5}),COPPER=flatMat('#7fb5a2'),BRICKR=flatMat('#a9583f'),BLACK=flatMat('#1d1d22'),BUSRED=flatMat('#d0202e',{roughness:.45});
const UK_RED='#c8102e',UK_BLUE='#012169';

// ---------- London's places ----------
const NEON=(c,i=2.2)=>glow(c,i);
const CROWD=['#1d1d22','#2f4b7a','#7a1f2b','#f4f4f4','#3f6b4a','#c8a050','#5a4a6a','#d9d4cc','#9a3f2f'];
function crowd(g,n,x0,x1,z0,z1){for(let i=0;i<n;i++)person(g,rr(x0,x1),rr(z0,z1),pick(CROWD));}
function sign(g,str,size,bg,fg,x,y,z,w,ry=0){const S=new THREE.Group();S.position.set(x,y,z);S.rotation.y=ry;bx(S,flatMat(bg),0,0,0,w,size*1.7,.8);text(S,str,size,flatMat(fg),0,size*.35,.45,0,.4,w*.9);g.add(S);return S;}
function awning(g,x,z,w,col){g.add(mesh(GEO.gable,flatMat(col),x,4.2,z,w+2,2.6,7,Math.PI/2));bx(g,flatMat('#6b4a2a'),x,0,z,w,3,5);}

// Primrose Hill: the grassy dome with the view, a path up to the top, benches and people on the summit
function buildPrimrose(g){
 const RX=62,RY=16,RZ=46,top=(x,z)=>RY*Math.sqrt(Math.max(0,1-(x/RX)**2-(z/RZ)**2));
 g.add(mesh(GEO.dome,flatMat('#8fb766',{roughness:.95}),0,0,0,RX,RY,RZ));
 // the path that winds up from the gate to the summit
 for(let i=0;i<=60;i++){const t=i/60,a=-2.2+t*3.4,r=(1-t)*.9;const x=Math.cos(a)*RX*r,z=Math.sin(a)*RZ*r+((1-t)*8);bx(g,flatMat('#ede5d0'),x,top(x,z)-.2,z,2.6,.6,2.6);}
 bx(g,flatMat('#ede5d0'),0,RY-.4,0,12,.6,9);
 for(const x of [-4.5,0,4.5])bx(g,flatMat('#5a4632'),x,RY,-3.6,3.4,1,1);
 crowd(g,14,-8,8,-2,4);for(let i=0;i<14;i++){const c=g.children.at(-1-i);if(c)c.position.y+=RY-0.4;}
 // trees round the foot of the hill, people on the grass
 for(let i=0;i<26;i++){const a=rnd()*Math.PI*2,r=rr(.72,.98),x=Math.cos(a)*RX*r,z=Math.sin(a)*RZ*r;if(z>RZ*.55&&Math.abs(x)<20)continue;const s=rr(3.4,5);
  g.add(mesh(new THREE.IcosahedronGeometry(1,1),flatMat(pick(['#5e8f45','#6a9a4c','#7aa656'])),x,top(x,z)+s*1.1,z,s,s*1.15,s));g.add(mesh(GEO.cyl8,flatMat('#7a6a55'),x,top(x,z)+1,z,.4,2.4,.4));}
 for(let i=0;i<18;i++){const a=rnd()*Math.PI*2,r=rr(.2,.6),x=Math.cos(a)*RX*r,z=Math.sin(a)*RZ*r;const p=new THREE.Group();person(p,0,0,pick(CROWD));p.position.set(x,top(x,z)-.2,z);g.add(p);}
}

// Camden Lock: the black-and-white lock gates on the canal, the iron rail bridge with CAMDEN LOCK on it,
// the Stables Market's brick arches and a yard of food stalls under striped awnings
function buildCamden(g){
 // the lock: stone sides, water, two pairs of black gates with white tips and balance beams
 bx(g,flatMat('#bdb4a2'),0,0,30,110,1.2,22);bx(g,flatMat('#5d93a3'),0,.4,30,110,1.2,12);
 for(const x of [-20,20])for(const s of [-1,1]){bx(g,BLACK,x,0,30+s*3,1.4,4,6);const beam=mesh(GEO.boxg,WHITE,x+s*5,4.2,30+s*7,12,.8,.8);beam.rotation.y=s*.5;g.add(beam);}
 // the iron rail bridge over Chalk Farm Road, CAMDEN LOCK across it in white
 bx(g,flatMat('#2a2b30'),-36,11,14,46,4,6);for(const x of [-58,-14])bx(g,flatMat('#1d1d22'),x,0,14,4,11,5);
 sign(g,'CAMDEN LOCK',3.4,'#1d1d22','#f6f2ea',-36,11.6,17.2,40);
 // Stables Market: long brick ranges with arched openings
 for(let i=0;i<3;i++){const z=-30-i*18;boxWin(g,'brick','#8e4a35','#5f6872',20,0,z,90,12,12,4,4);g.add(mesh(GEO.gable,SLATE,20,12,z,13,5,90,Math.PI/2));
  for(let k=0;k<8;k++)bx(g,flatMat('#2a1c18'),-20+k*11.4,0,z+6.2,6,7,.4);}
 // the yard: stalls with awnings and a crowd, a horse statue at the gate
 const cols=['#e2558f','#f2c14e','#2f8ce0','#3fa36b','#d63c3c','#7a4fd6'];
 for(let i=0;i<10;i++)awning(g,-6+(i%5)*12,6+Math.floor(i/5)*10,8,cols[i%cols.length]);
 crowd(g,26,-14,58,0,22);
 bx(g,STONE,58,0,10,6,3,6);bx(g,flatMat('#3f4448'),58,3,10,3,5,8);
 sign(g,'CAMDEN MARKET',3,'#f2c14e','#1d1d22',20,13,-23.2,40);
}

// Coal Drops Yard and the gasholders: two Victorian coal sheds whose roofs bend to kiss in the middle, the three
// iron gasholder rings with flats inside, and the long glass office block along the tracks
function buildKingsCross(g){
 for(const s of [-1,1]){boxWin(g,'brick','#a8603f','#5f6872',s*22,0,0,24,12,80,4,4);g.add(mesh(GEO.gable,SLATE,s*22,12,0,26,6,80));}
 // the kissing roofs: two slate wings rising to meet over the yard
 for(const s of [-1,1]){const w=mesh(GEO.boxg,SLATE,s*7,18,0,16,1.2,30);w.rotation.z=s*-.42;g.add(w);}
 bx(g,flatMat('#c9c1b1'),0,0,0,18,.3,80);crowd(g,16,-7,7,-36,36);
 sign(g,'COAL DROPS YARD',2.8,'#1d1d22','#f0c04e',0,6,40.6,30);
 // gasholders: cast-iron columns in rings, flats of different heights inside
 const iron=flatMat('#3b4652');
 for(const [x,z,r,h] of [[62,-10,15,26],[78,8,14,22],[58,22,12,18]]){
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;g.add(mesh(GEO.cyl8,iron,x+Math.cos(a)*r,h/2,z+Math.sin(a)*r,.5,h,.5));}
  for(const y of [h*.5,h])g.add(mesh(new THREE.TorusGeometry(r,.35,4,32),iron,x,y,z).rotateX(Math.PI/2));
  boxWin(g,'glass','#d8dde0','#9aa3ad',x,0,z,r*1.1,h*.82,r*1.1);}
 // the long glass office along the tracks, a garden on the roof
 boxWin(g,'glass','#cfe0ea','#aab3ba',-40,0,-60,130,26,20,5,4.4);bx(g,flatMat('#8fb766'),-40,26,-60,128,1.4,18);
 for(let i=0;i<10;i++)g.add(mesh(new THREE.IcosahedronGeometry(1,1),flatMat('#6a9a4c'),-96+i*12,29,-60+rr(-5,5),2.6,2.6,2.6));
 // Granary Square fountains in front
 for(let i=0;i<20;i++)bx(g,flatMat('#bfe3f0',{roughness:.1}),-30+(i%10)*3,0,52+Math.floor(i/10)*4,1,rr(1,3),1);
}

// Bar Italia on Frith Street: a narrow Soho frontage, the red neon name and clock over the door, tables on the pavement,
// colourful Soho buildings either side and Ronnie Scott's across the road
function buildSoho(g){
 const fronts=[['#2f4b3a',18],['#7a1f2b',14],['#efe9de',16],['#1d3a5f',14],['#c8a050',16]];
 let x=-38;for(const [c,w] of fronts){boxWin(g,'stone',c==='#efe9de'?c:pick(PAL.stucco),'#5f6872',x+w/2,0,0,w-.4,rr(18,24),22,4,4);bx(g,flatMat(c),x+w/2,0,11.3,w-1.2,5,.6);x+=w;}
 // Bar Italia itself, the third front
 const bx0=-38+18+14+8;
 bx(g,flatMat('#1d1d22'),bx0,5,11.6,15,3,.8);text(g,'BAR ITALIA',2.2,NEON('#ff2b2b',2.6),bx0,5.7,12.1,0,.4,14);
 g.add(mesh(new THREE.CylinderGeometry(1.8,1.8,.4,20),flatMat('#fbf6e6'),bx0+6,10,12.2).rotateX(Math.PI/2));
 bx(g,flatMat('#2a7a3a'),bx0-4,0,14.5,1,3.4,1);bx(g,flatMat('#2a7a3a'),bx0+4,0,14.5,1,3.4,1);
 for(let i=0;i<4;i++){bx(g,flatMat('#c9c1b1'),bx0-6+i*4,0,17,2,2.2,2);person(g,bx0-6+i*4+1.4,18.2,pick(CROWD));}
 // across Frith Street
 boxWin(g,'brick','#3a2a2a','#5f6872',0,0,40,60,16,16,4,4);
 sign(g,'RONNIE SCOTT\'S',2.2,'#1d1d22','#f0c04e',0,6,31.6,24);
 crowd(g,12,-36,36,22,28);
}

// Piccadilly Circus: the curved corner of screens over the circus and the statue on its fountain steps
function buildPiccadilly(g){
 for(let i=0;i<9;i++){const a=-.1+i*.17;const x=Math.cos(a)*44-44,z=-Math.sin(a)*44;boxWin(g,'stone','#e9e2d2','#cfc6b4',x,0,z,10,30,16).rotation.y=a;}
 const scr=canvasTex(512,128,(c,w,h)=>{const cols=['#1d1d22','#d0202e','#2f6bd8','#f2c14e','#1aa673','#f4f4f4','#7a4fd6'];let x=0;while(x<w){const ww=rr(46,120),bg=pick(cols);c.fillStyle=bg;c.fillRect(x,0,ww,h);c.fillStyle=bg==='#f4f4f4'?'#1d1d22':'#ffffff';c.font='bold 28px sans-serif';c.fillText(pick(['LIVE','WATCH','LDN','NOW ON','SALE','●']),x+8,h/2+10);x+=ww+3;}},false);
 const sm=new THREE.MeshStandardMaterial({map:scr,emissive:new THREE.Color('#ffffff'),emissiveMap:scr,emissiveIntensity:.55,side:THREE.DoubleSide});
 g.add(mesh(new THREE.CylinderGeometry(45,45,13,24,1,true,Math.PI/2-.15,1.6),sm,-44,12,0));
 for(let i=0;i<3;i++)g.add(mesh(new THREE.CylinderGeometry(7-i*1.6,7.6-i*1.6,1,20),STONE,-6,i,28));
 g.add(mesh(GEO.cyl8,flatMat('#3f5a52'),-6,6,28,.6,5,.6));g.add(mesh(GEO.sphere,flatMat('#3f5a52'),-6,9.4,28,.9,.9,.9));
 crowd(g,22,-20,8,22,36);
}

// Hyde Park in December: Winter Wonderland's big wheel, a carousel, rows of wooden chalets and a skating rink
function buildHyde(g){
 const R=26,hub=R+4,W=new THREE.Group();
 W.add(mesh(new THREE.TorusGeometry(R,.8,6,64),flatMat('#f4f4f4'),0,hub,0));
 for(let i=0;i<20;i++){const a=i/20*Math.PI*2;const sp=mesh(GEO.boxg,flatMat('#dfe3e8'),Math.cos(a)*R/2,hub+Math.sin(a)*R/2,0,.2,R,.2);sp.rotation.z=a-Math.PI/2;W.add(sp);
  W.add(mesh(new THREE.CapsuleGeometry(1.3,1.6,3,8),flatMat(['#d0202e','#f2c14e','#2f8ce0','#3fa36b'][i%4]),Math.cos(a)*(R+1.6),hub+Math.sin(a)*(R+1.6),0));}
 for(const s of [-1,1]){const leg=mesh(GEO.boxg,flatMat('#c9ced8'),s*8,hub/2,0,1.2,hub*1.05,1.2);leg.rotation.z=s*.28;W.add(leg);}
 W.rotation.y=YAW;W.position.set(-30,0,-10);g.add(W);
 // carousel: striped canopy over a ring of horses
 g.add(mesh(new THREE.CylinderGeometry(10,10,1.2,24),flatMat('#c8a050'),14,1,-12));
 g.add(mesh(new THREE.ConeGeometry(12,6,24),flatMat('#d0202e'),14,10,-12));
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;g.add(mesh(GEO.cyl8,GOLD,14+Math.cos(a)*8,4.4,-12+Math.sin(a)*8,.25,7,.25));}
 // chalets
 for(let i=0;i<12;i++){const x=-44+(i%6)*12,z=14+Math.floor(i/6)*12;bx(g,flatMat('#8a5a34'),x,0,z,9,5,7);g.add(mesh(GEO.gable,flatMat('#f4f4f4'),x,5,z,8,3.4,10,Math.PI/2));}
 // the rink
 bx(g,flatMat('#dff1f7',{roughness:.15}),36,0,18,30,.5,20);bx(g,WHITE,36,0,28.2,30,1.2,.5);crowd(g,10,24,48,10,26);
 crowd(g,24,-44,30,-2,30);
 sign(g,'WINTER WONDERLAND',2.8,'#1d3a5f','#f4f4f4',-4,9,40,40);
 for(const x of [-26,18])g.add(mesh(GEO.cyl8,flatMat('#1d3a5f'),x,4.5,40,.5,9,.5));
}

// The South Bank: the concrete Southbank Centre on its riverside walk, the painted undercroft under it full of skaters,
// and the second-hand book stalls under Waterloo Bridge
function buildSouthbank(g){
 const conc=wallMat('plain','#cfcac0'),cflat=flatMat('#c4beb3');
 obox(conc,cflat,0,-14,0,80,20,34,8);
 bx(g,flatMat('#bdb6aa'),0,0,-14,80,1,34);
 for(const x of [-36,-20,-4,12,28])bx(g,cflat,x,0,4,3,8,3);
 // the undercroft: the painted walls under the overhang
 const graf=canvasTex(512,128,(c,w,h)=>{c.fillStyle='#d9d4cc';c.fillRect(0,0,w,h);const cols=['#e2558f','#2f8ce0','#f2c14e','#3fa36b','#d63c3c','#7a4fd6','#1d1d22','#ff8a3b'];for(let i=0;i<70;i++){c.fillStyle=pick(cols);c.beginPath();c.ellipse(rnd()*w,rnd()*h,rr(8,40),rr(6,24),rnd()*3,0,Math.PI*2);c.fill();}c.strokeStyle='#1d1d22';c.lineWidth=4;for(let i=0;i<20;i++){c.beginPath();c.moveTo(rnd()*w,rnd()*h);c.bezierCurveTo(rnd()*w,rnd()*h,rnd()*w,rnd()*h,rnd()*w,rnd()*h);c.stroke();}},false);
 const gm_=new THREE.MeshStandardMaterial({map:graf,roughness:.8});
 g.add(mesh(new THREE.PlaneGeometry(64,7.6),gm_,0,3.8,-4.6));
 for(const x of [-30,30])g.add(mesh(new THREE.PlaneGeometry(14,7.6),gm_,x,3.8,-11,1,1,1,x<0?Math.PI/2:-Math.PI/2));
 bx(g,flatMat('#9a9a9a'),0,0,2,60,.3,10);
 for(let i=0;i<8;i++)person(g,-28+i*8,rr(0,5),pick(CROWD));
 sign(g,'SOUTHBANK CENTRE',2.6,'#1d1d22','#f4f4f4',0,22,3.6,40);
 // riverside walk, lamp standards, book tables
 bx(g,flatMat('#d9d3c7'),0,0,20,120,.3,14);
 for(let i=0;i<8;i++)g.add(mesh(GEO.cyl8,flatMat('#2f3640'),-56+i*16,4,26,.4,8,.4));
 for(let i=0;i<6;i++)bx(g,flatMat('#6b4a2a'),40+i*5,0,16,4,2.2,3);
 crowd(g,22,-56,60,14,26);
}

// Wembley Park: OVO Arena Wembley's long blue-glass front with the name, and the stadium's arch rising behind it
function buildWembley(g){
 boxWin(g,'glass','#7fa8d6','#cfd3da',0,0,10,96,26,46,5,4.4);bx(g,flatMat('#e6e6ea'),0,26,10,100,3,50);
 g.add(mesh(new THREE.CylinderGeometry(50,50,8,48,1,false,0,Math.PI),flatMat('#e8e8ec'),0,29,10,1,1,.46).rotateY(Math.PI/2));
 bx(g,flatMat('#1d3a5f'),0,10,33.6,70,7,.8);text(g,'OVO ARENA WEMBLEY',3.6,flatMat('#f4f4f4'),0,11.7,34.2,0,.4,66);
 for(let i=0;i<3;i++)bx(g,STONE,0,0,40+i*4,90-i*10,2.4-i*.7,4);
 crowd(g,28,-40,40,38,54);
 // the stadium bowl and its arch behind
 const S=new THREE.Group();S.position.set(30,0,-110);
 const bowl=new THREE.LatheGeometry([new THREE.Vector2(44,0),new THREE.Vector2(44,3),new THREE.Vector2(56,10),new THREE.Vector2(72,24),new THREE.Vector2(76,26),new THREE.Vector2(76,0)],48);
 S.add(mesh(bowl,flatMat('#ece9e4'),0,0,0,1.25,1,1));
 S.add(mesh(new THREE.LatheGeometry([new THREE.Vector2(46,3.2),new THREE.Vector2(56,10.4),new THREE.Vector2(71,23.4)],48),flatMat('#c8202e',{side:THREE.DoubleSide}),0,.4,0,1.25,1,1));
 S.add(mesh(new THREE.CylinderGeometry(44,44,1,48),flatMat('#4c8a46'),0,.6,0,1.25,1,1));
 const ring=new THREE.Mesh(new THREE.TorusGeometry(76,2,8,72),WHITE);ring.rotation.x=Math.PI/2;ring.scale.set(1.25,1,1);ring.position.y=26;S.add(ring);
 const pts=[];for(let i=0;i<=40;i++){const t=i/40*2-1;pts.push(new THREE.Vector3(t*110,(1-t*t)*118,0));}
 const arch=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,2.6,10),WHITE);arch.rotation.x=-.42;arch.position.y=6;S.add(arch);
 g.add(S);
}

// The Highgate House: a big Victorian villa on the hill where a group of creators live and film, with a glass extension,
// a pool, a garden pitch with two goals and the cars on the gravel drive
function buildHighgate(g){
 boxWin(g,'brick','#b07a5a','#4f5862',0,0,-6,56,24,30,4,4);
 g.add(mesh(GEO.hip,SLATE,0,24,-6,58,9,32));
 for(const x of [-18,18]){boxWin(g,'brick','#b07a5a','#4f5862',x,0,10,14,20,6,4,4);g.add(mesh(GEO.gable,SLATE,x,20,10,6,6,14));}
 boxWin(g,'glass','#d6e8f2','#e6e6ea',38,0,-2,22,9,24);
 bx(g,flatMat('#6fc7e4',{roughness:.1}),40,0,24,20,.6,10);bx(g,WHITE,40,0,24,22,.4,12);
 // garden pitch
 bx(g,flatMat('#7fb35a'),-34,0,-40,40,.3,26);bx(g,WHITE,-34,.35,-40,.4,.1,26);
 for(const x of [-52,-16]){bx(g,WHITE,x,0,-44,.4,3,.4);bx(g,WHITE,x,0,-36,.4,3,.4);bx(g,WHITE,x,3,-40,.4,.4,8.4);}
 // drive and cars
 bx(g,flatMat('#e3dccb'),-10,0,24,30,.3,14);
 bx(g,flatMat('#1d1d22',{metalness:.4,roughness:.3}),-18,0,24,5,3,10);bx(g,flatMat('#f4f4f4',{metalness:.4,roughness:.3}),-8,0,24,5,3,10);bx(g,flatMat('#c8202e',{metalness:.4,roughness:.3}),2,0,24,5,3,10);
 bx(g,flatMat('#2f3640'),0,0,34,60,2.4,.6);
 sign(g,'THE HIGHGATE HOUSE',2.2,'#1d1d22','#f0c04e',-24,2.6,34.6,26);
 for(let i=0;i<16;i++)g.add(mesh(new THREE.IcosahedronGeometry(1,1),flatMat(pick(['#5e8f45','#6a9a4c','#4f7d3c'])),rr(-60,60),rr(5,9),rr(-60,-50)*(rnd()<.5?1:-.2),rr(4,7),rr(5,8),rr(4,7)));
 crowd(g,5,-44,-24,-46,-34);
}

// Sam's Chicken on Kingsland Road: a red-and-white chicken shop on the corner of a brick parade, a bus stop and a queue
function buildChicken(g){
 for(let i=0;i<5;i++){const x=-36+i*15;boxWin(g,'brick',pick(['#a9583f','#b5654a','#c48a63']),'#5f6872',x,0,0,14.6,16,18,4,4);g.add(mesh(GEO.gable,SLATE,x,16,0,18,5,14.6,Math.PI/2));}
 const x0=-6;bx(g,flatMat('#d0202e'),x0,0,9.4,14.4,5,.6);bx(g,flatMat('#fbfaf6'),x0,5,9.6,14.4,3.4,.8);
 text(g,'SAM\'S CHICKEN',1.9,flatMat('#d0202e'),x0,5.8,10.1,0,.4,13);
 bx(g,flatMat('#ffe9a8'),x0,1,9.8,10,3,.2);
 for(const [i,c] of [[0,'#f2c14e'],[1,'#1d3a5f'],[3,'#3fa36b']]){const x=-36+i*15*(i===3?1:1)+(i===3?15:0);bx(g,flatMat(c),x,4.4,9.6,13,2,.6);}
 for(let i=0;i<7;i++)person(g,x0+8+i*2.6,13+rr(-.5,.5),pick(CROWD));
 bx(g,flatMat('#c8202e'),30,0,15,1,6,1);bx(g,flatMat('#2f3640'),24,0,16,10,6.4,.3);
 bx(g,BUSRED,8,0,22,24,9,5.6);for(const y of [3.9,7.3])bx(g,flatMat('#2d3440'),8,y-.8,22,22,1.6,5.8);
}

// Boxpark Shoreditch: two storeys of black shipping containers with the name across the top, a terrace bar upstairs and a
// big screen in the yard for the football
function buildBoxpark(g){
 const blk=flatMat('#1f2024'),edge=flatMat('#3a3c42');
 for(let r=0;r<2;r++)for(let i=0;i<8;i++){const x=-42+i*12;bx(g,i%3===1&&r===0?flatMat('#2a2b30'):blk,x,r*7,-8,11.6,6.8,14);bx(g,edge,x,r*7+6.6,-8,11.8,.4,14.2);}
 for(let i=0;i<8;i++)bx(g,flatMat(pick(['#ffe2a8','#f4f4f4','#ffd27a'])),-42+i*12,1,-0.8,8,4,.2);
 sign(g,'BOXPARK',4.4,'#1d1d22','#f4f4f4',0,14.6,-1,46);
 for(let i=0;i<8;i++)g.add(mesh(GEO.cyl8,flatMat('#3fa36b'),-40+i*11,15,-12,1.6,2,1.6));
 // the yard screen
 bx(g,flatMat('#1d1d22'),30,0,22,2,10,2);
 const pitch=canvasTex(256,144,(c,w,h)=>{c.fillStyle='#2f7a3a';c.fillRect(0,0,w,h);c.strokeStyle='#e8f4e0';c.lineWidth=3;c.strokeRect(10,10,w-20,h-20);c.beginPath();c.moveTo(w/2,10);c.lineTo(w/2,h-10);c.stroke();c.beginPath();c.arc(w/2,h/2,22,0,7);c.stroke();c.fillStyle='#fff';c.fillRect(0,0,w,18);c.fillStyle='#1d1d22';c.font='bold 14px sans-serif';c.fillText('ENG 1 - 0',8,14);},false);
 g.add(mesh(new THREE.PlaneGeometry(22,12.4),new THREE.MeshStandardMaterial({map:pitch,emissive:new THREE.Color('#ffffff'),emissiveMap:pitch,emissiveIntensity:.5}),30,16,23.2));
 for(let i=0;i<6;i++)bx(g,flatMat('#6b4a2a'),-30+i*9,0,16,6,2,3);
 crowd(g,30,-40,40,10,32);
}

// Brick Lane: Beigel Bake's white sign on its little shopfront, the Truman Brewery chimney with the name down it, and the
// Sunday market stalls along the street
function buildBrickLane(g){
 boxWin(g,'brick','#8e4a35','#5f6872',-20,0,-16,50,18,30,4,4);g.add(mesh(GEO.mansard,SLATE,-20,18,-16,50,4,30));
 g.add(mesh(new THREE.CylinderGeometry(2.6,3.6,62,12),flatMat('#9b5a42'),-36,31,-24));
 for(const [y,ch] of [[50,'T'],[44,'R'],[38,'U'],[32,'M'],[26,'A'],[20,'N']])text(g,ch,3.2,WHITE,-36,y,-20.4,0,.4);
 sign(g,'THE OLD TRUMAN BREWERY',2,'#1d1d22','#f4f4f4',-14,9,-0.6,34);
 for(let i=0;i<4;i++){const x=14+i*11;boxWin(g,'brick',pick(['#a9583f','#c48a63','#b5654a']),'#5f6872',x,0,0,10.6,14,16,4,4);g.add(mesh(GEO.gable,SLATE,x,14,0,16,4,10.6,Math.PI/2));}
 bx(g,flatMat('#1d1d22'),25,0,8.4,10,4.4,.6);sign(g,'BEIGEL BAKE',1.6,'#fbfaf6','#1d1d22',25,4.6,8.8,10);
 for(let i=0;i<6;i++)person(g,22+rr(-3,6),11+i*1.6,pick(CROWD));
 const cols=['#e2558f','#f2c14e','#2f8ce0','#3fa36b','#d63c3c'];
 for(let i=0;i<6;i++)awning(g,-40+i*10,18,7,cols[i%cols.length]);
 crowd(g,22,-44,40,12,26);
}

// Hackney Wick Studio: your unit in a painted canal-side warehouse, roll-up door open on the camera rig, a ring light,
// the boat moored outside and the creative studios next door
function buildStudio(g){
 boxWin(g,'brick','#8e5a42','#4f5862',0,0,0,46,16,30,4,5);
 for(let i=0;i<4;i++)g.add(mesh(GEO.gable,flatMat('#5f6872'),-17.25+i*11.5,16,0,30,4,11.5));
 const graf=canvasTex(256,96,(c,w,h)=>{c.fillStyle='#8e5a42';c.fillRect(0,0,w,h);const cols=['#ff4fb0','#2fd3ff','#f2c14e','#7a4fd6','#3fe08a','#ffffff'];for(let i=0;i<40;i++){c.fillStyle=pick(cols);c.beginPath();c.ellipse(rnd()*w,rnd()*h,rr(6,26),rr(4,16),rnd()*3,0,Math.PI*2);c.fill();}},false);
 g.add(mesh(new THREE.PlaneGeometry(46,9),new THREE.MeshStandardMaterial({map:graf}),0,4.5,15.05));
 bx(g,flatMat('#1d1d22'),-8,0,15.2,12,8,.3);bx(g,flatMat('#f4efe2'),-8,1,15.1,10,6,.2);
 g.add(mesh(new THREE.TorusGeometry(1.6,.3,6,20),glow('#ffffff',2),-8,5,15.4));
 sign(g,'HACKNEY WICK STUDIO',1.8,'#1d1d22','#f4f4f4',10,9.6,15.4,22);
 // the canal edge, a narrowboat, the neighbouring unit with a roof terrace
 bx(g,flatMat('#bdb4a2'),0,0,26,60,1,6);
 boxWin(g,'brick','#a65f45','#4f5862',38,0,2,26,20,26,4,5);bx(g,flatMat('#6b4a2a'),38,20,2,24,1,24);for(let i=0;i<5;i++)person(g,30+i*4,8,pick(CROWD));
 for(let i=0;i<5;i++)person(g,-20+i*6,21,pick(CROWD));
}

// Hackney Marshes: dozens of football pitches marked out on the grass, goals at both ends, and the changing pavilion
function buildMarshes(g){
 for(let r=0;r<3;r++)for(let c=0;c<5;c++){const x=-80+c*40,z=-44+r*32;
  bx(g,flatMat((r+c)%2?'#86b35e':'#7caa55'),x,0,z,34,.25,24);
  const L=flatMat('#f4f8ee');bx(g,L,x,.26,z-11.8,34,.06,.5);bx(g,L,x,.26,z+11.8,34,.06,.5);bx(g,L,x-16.8,.26,z,.5,.06,24);bx(g,L,x+16.8,.26,z,.5,.06,24);bx(g,L,x,.26,z,.4,.06,24);
  for(const s of [-1,1]){bx(g,WHITE,x+s*17,0,z-3,.3,2.4,.3);bx(g,WHITE,x+s*17,0,z+3,.3,2.4,.3);bx(g,WHITE,x+s*17,2.4,z,.3,.3,6.3);}
  if(rnd()<.7)for(let i=0;i<10;i++)person(g,x+rr(-14,14),z+rr(-9,9),i<5?'#d0202e':'#1d3a5f');}
 boxWin(g,'brick','#c48a63','#5f6872',0,0,58,70,7,12,4,4);bx(g,flatMat('#5f6872'),0,7,58,74,1,16);
 sign(g,'HACKNEY MARSHES',2.4,'#2f6b4a','#f4f4f4',0,3,64.6,30);
}

// The Olympic Park: London Stadium's bowl under its ring roof, the red ArcelorMittal Orbit looping up beside it
function buildStadium(g){
 const bowl=new THREE.LatheGeometry([new THREE.Vector2(40,0),new THREE.Vector2(40,3),new THREE.Vector2(56,14),new THREE.Vector2(64,20),new THREE.Vector2(64,0)],48);
 g.add(mesh(bowl,flatMat('#ecebe7'),0,0,0,1.3,1,1));
 g.add(mesh(new THREE.LatheGeometry([new THREE.Vector2(42,3),new THREE.Vector2(56,13.6)],48),flatMat('#7a2f5f',{side:THREE.DoubleSide}),0,.3,0,1.3,1,1));
 g.add(mesh(new THREE.CylinderGeometry(40,40,1,48),flatMat('#4c8a46'),0,.6,0,1.3,1,1));
 g.add(mesh(new THREE.LatheGeometry([new THREE.Vector2(48,26),new THREE.Vector2(68,24)],48),flatMat('#f4f2ee',{side:THREE.DoubleSide,transparent:true,opacity:.92}),0,0,0,1.3,1,1));
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const m=mesh(GEO.cyl8,flatMat('#dcdcdc'),Math.cos(a)*70*1.3,15,Math.sin(a)*70,.8,30,.8);m.rotation.z=Math.cos(a)*-.3;m.rotation.x=Math.sin(a)*.3;g.add(m);}
 text(g,'LONDON STADIUM',4,flatMat('#7a2f5f'),0,1,74,0,.6);
 // the Orbit: a red tube that twists up a tall loop, a viewing deck near the top
 const O=new THREE.Group();O.position.set(110,0,10);const pts=[];
 for(let i=0;i<=80;i++){const t=i/80,a=t*Math.PI*5;pts.push(new THREE.Vector3(Math.cos(a)*(10-6*t),t*110,Math.sin(a)*(10-6*t)+Math.sin(t*9)*3));}
 O.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),200,1.6,8),flatMat('#c8202e',{roughness:.4})));
 O.add(mesh(new THREE.CylinderGeometry(5,5,6,16),flatMat('#9aa3ad'),0,96,0));
 g.add(O);
 crowd(g,20,-50,50,62,80);
}

// Westfield Stratford City: the long glass mall front with its name, the canopy and the plaza full of shoppers
function buildWestfield(g){
 boxWin(g,'glass','#d6e2ea','#d5d9e0',0,0,0,110,20,48,5,4.4);bx(g,flatMat('#e6e6ea'),0,20,0,112,2,50);
 bx(g,flatMat('#b9c2ca'),0,8,26,50,1.2,10);for(const x of [-22,22])bx(g,flatMat('#9aa3ad'),x,0,30,1,8,1);
 bx(g,flatMat('#1d1d22'),0,12,24.6,46,5,.6);text(g,'WESTFIELD',3.4,flatMat('#f4f4f4'),0,12.8,25.1,0,.4,40);
 boxWin(g,'glass','#cfe0ea','#aab3ba',-40,20,-6,24,40,20,5,4.4);
 bx(g,flatMat('#ddd8cc'),0,0,44,120,.3,30);crowd(g,34,-54,54,32,56);
}

// ExCeL London: the long exhibition halls with their yellow roof masts, the main entrance and banners for whatever's on,
// on the north side of the Royal Victoria Dock
function buildExcel(g){
 boxWin(g,'plain','#e8e6e0','#cfd3da',0,0,0,170,18,44,6,6);
 g.add(mesh(new THREE.CylinderGeometry(22,22,170,32).rotateZ(Math.PI/2),flatMat('#dcdcdc',{metalness:.3,roughness:.4}),0,18,0,1,.35,1));
 for(let i=0;i<8;i++){const x=-72+i*20.6;g.add(mesh(GEO.cyl8,flatMat('#f2c14e'),x,30,0,.8,26,.8));for(const s of [-1,1]){const c=mesh(GEO.cyl8,flatMat('#7a7a7a'),x,26,s*12,.15,26,.15);c.rotation.x=s*.9;g.add(c);}}
 bx(g,flatMat('#1d3a5f'),0,6,22.6,60,8,.8);text(g,'ExCeL LONDON',3.8,flatMat('#f4f4f4'),0,8,23.2,0,.4,56);
 for(let i=0;i<6;i++){const x=-70+i*28;bx(g,flatMat(['#d0202e','#7a4fd6','#f2c14e','#2f8ce0','#3fa36b','#e2558f'][i]),x,4,22.6,8,12,.4);}
 crowd(g,30,-60,60,26,40);
}

// London City Airport: the low terminal, the control tower and a jet on the stand by the runway between the docks
function buildAirport(g){
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-30,0,-26,70,12,20);bx(g,WHITE,-30,12,-26,74,1.6,24);
 text(g,'LONDON CITY AIRPORT',3.4,flatMat('#4a3a8a'),-30,5,-15.6,0,.4,66);
 g.add(mesh(GEO.cyl,WHITE,20,14,-30,3,28,3));g.add(mesh(new THREE.CylinderGeometry(7,5,6,12),flatMat('#4b7396',{roughness:.2,metalness:.4}),20,31,-30));g.add(mesh(new THREE.CylinderGeometry(8,8,1.4,12),WHITE,20,34.6,-30));
 const J=new THREE.Group();J.position.set(-6,0,4);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(3.2,30,8,16),WHITE);body.rotation.z=Math.PI/2;body.position.y=5.4;J.add(body);
 bx(J,flatMat('#4a3a8a'),0,4.2,0,32,.8,6.6);
 const wing=new THREE.Shape();wing.moveTo(-5,0);wing.lineTo(5,0);wing.lineTo(-3,18);wing.lineTo(-8,18);wing.lineTo(-5,0);
 for(const s of [1,-1]){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(wing,{depth:.8,bevelEnabled:false}),WHITE);m.rotation.x=s*Math.PI/2;m.position.set(0,4.2,0);J.add(m);}
 const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(8,0);fin.lineTo(5,11);fin.lineTo(1,11);
 const f=new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{depth:.8,bevelEnabled:false}),flatMat('#4a3a8a'));f.position.set(12,7,-.4);J.add(f);
 g.add(J);
 bx(g,flatMat('#cfcfcf'),-6,0,4,40,.2,26);
}
// ---------- the sights ----------
function buildBTTower(g){
 g.add(mesh(new THREE.CylinderGeometry(6,7,110,24),flatMat('#dfe3e6'),0,55,0));
 for(let i=0;i<6;i++)g.add(mesh(new THREE.CylinderGeometry(8,8,4,24),flatMat('#9aa3ad'),0,82+i*7,0));
 g.add(mesh(new THREE.CylinderGeometry(7,7,3,24),flatMat('#3c4552'),0,124,0));
 g.add(mesh(new THREE.CylinderGeometry(3,5,16,16),flatMat('#dfe3e6'),0,134,0));g.add(mesh(GEO.cyl8,flatMat('#c9ced3'),0,148,0,.4,14,.4));
 bx(g,flatMat('#c9c4bb'),0,0,0,26,8,26);
}
function buildStPancras(g){
 boxWin(g,'brick','#b0533c','#5f6872',0,0,10,110,22,18,4,4.4);g.add(mesh(GEO.mansard,SLATE,0,22,10,110,7,18));
 for(let i=0;i<8;i++)pinnacle(g,flatMat('#c9b9a0'),-50+i*14,22,19,7,.6);
 boxWin(g,'brick','#b0533c','#5f6872',-52,0,10,14,56,14,3,4);g.add(mesh(GEO.hip,SLATE,-52,56,10,14,22,14));
 const sh=new THREE.Mesh(new THREE.CylinderGeometry(28,28,90,24,1,false,-Math.PI/2,Math.PI),flatMat('#8fa3b4',{metalness:.4,roughness:.35}));sh.rotation.x=Math.PI/2;sh.scale.set(1,1,.55);sh.position.set(10,0,-44);g.add(sh);
}
function buildShard(g){
 const glass=wallMat('glass','#dfeaf2');const body=new THREE.CylinderGeometry(4,30,200,8,12,false);
 const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*30/5/TILE*1.5,uv.getY(i)*200/4.4/TILE);
 g.add(mesh(body,glass,0,100,0));
 for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/8;const sh=mesh(new THREE.ConeGeometry(2.6,26,3),flatMat('#cfe0ea',{metalness:.5,roughness:.2}),Math.cos(a)*2.4,206,Math.sin(a)*2.4);sh.rotation.z=Math.cos(a)*.08;sh.rotation.x=Math.sin(a)*.08;g.add(sh);}
 bx(g,flatMat('#d6d9dd'),0,0,0,70,6,60);
}
function buildCityCluster(g){
 // the Gherkin, the Cheesegrater, the Walkie-Talkie and their neighbours
 const prof=[];for(let i=0;i<=24;i++){const t=i/24;const r=Math.sin(Math.min(1,t*1.08)*Math.PI*.92)*18+(t<.1?4:0);prof.push(new THREE.Vector2(Math.max(.5,i===24?0:r),t*120));}
 const tex=canvasTex(256,256,(c,w)=>{c.fillStyle='#5f8fae';c.fillRect(0,0,w,w);for(let k=-8;k<16;k++){c.fillStyle='#24384f';c.save();c.translate(k*32,0);c.rotate(.5);c.fillRect(0,-50,12,500);c.restore();}c.fillStyle='rgba(255,255,255,.18)';for(let y=0;y<w;y+=8)c.fillRect(0,y,w,1);});tex.repeat.set(3,6);
 g.add(mesh(new THREE.LatheGeometry(prof,32),new THREE.MeshStandardMaterial({map:tex,roughness:.25,metalness:.35,envMap:ENV,envMapIntensity:.3}),30,0,-30));
 const s=new THREE.Shape();s.moveTo(-18,0);s.lineTo(18,0);s.lineTo(18,8);s.lineTo(-18,150);s.closePath();
 const geo=new THREE.ExtrudeGeometry(s,{depth:30,bevelEnabled:false});geo.translate(0,0,-15);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 g.add(mesh(geo,wallMat('glass','#c9dbe6'),-24,0,-40,1,1,1,Math.PI/2));
 const w=new THREE.CylinderGeometry(1,1,1,4,10).rotateY(Math.PI/4);const p=w.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)+.5;const k=1+.55*t*t;p.setX(i,p.getX(i)*k*24);p.setZ(i,p.getZ(i)*18);p.setY(i,t*120);}w.computeVertexNormals();
 const wu=w.attributes.uv;for(let i=0;i<wu.count;i++)wu.setXY(i,wu.getX(i)*6,wu.getY(i)*3.6);
 g.add(mesh(w,wallMat('glass','#d4e2ea'),-10,0,30));g.add(mesh(GEO.dome,flatMat('#8fbf7a',{roughness:.3}),-10,120,30,22,7,14));
 for(const [x,z,h] of [[60,10,96],[64,-50,80],[-60,10,88],[10,60,70]])boxWin(g,'glass',pick(PAL.glass),'#b9bec4',x,0,z,20,h,20,5,4.4);
}
function buildEye(g){
 const W=new THREE.Group(),R=50,hub=R+6;
 const rim=new THREE.Mesh(new THREE.TorusGeometry(R,1.2,8,96),WHITE);rim.position.y=hub;W.add(rim);const rim2=rim.clone();rim2.position.z=-3;W.add(rim2);
 for(let i=0;i<32;i++){const a=i/32*Math.PI*2;const sp=new THREE.Mesh(GEO.boxg,flatMat('#dfe3e8'));sp.scale.set(.25,R,.25);sp.position.set(Math.cos(a)*R/2,hub+Math.sin(a)*R/2,-1.5);sp.rotation.z=a-Math.PI/2;W.add(sp);
  const pod=new THREE.Mesh(new THREE.CapsuleGeometry(1.6,3,4,8),flatMat('#eef4f8',{roughness:.2,metalness:.3}));pod.rotation.x=Math.PI/2;pod.position.set(Math.cos(a)*(R+2.2),hub+Math.sin(a)*(R+2.2),-1.5);W.add(pod);}
 for(const s of [-1,1]){const leg=new THREE.Mesh(GEO.boxg,WHITE);leg.scale.set(1.6,hub*1.05,1.6);leg.position.set(0,hub/2,-1.5-s*14);leg.rotation.x=s*.24;W.add(leg);}
 W.rotation.y=YAW;g.add(W);bx(g,flatMat('#d9d3c7'),0,0,0,30,1,40);
}
function buildCanary(g){
 boxWin(g,'glass','#c9d3db','#aab3ba',0,0,0,26,170,26,5,4.4);g.add(mesh(GEO.hip,flatMat('#cfd6dc',{metalness:.7,roughness:.25}),0,170,0,26,18,26));
 boxWin(g,'glass','#b7cfe0','#aab3ba',-34,0,22,24,120,22,5,4.4);boxWin(g,'glass','#cde0ea','#aab3ba',34,0,22,24,124,22,5,4.4);
 boxWin(g,'glass','#d6e2ea','#aab3ba',-30,0,-30,22,90,20,5,4.4);boxWin(g,'glass','#bcd2df','#aab3ba',36,0,-28,20,104,24,5,4.4);
 bx(g,flatMat('#d9d6cf'),0,0,0,110,.5,100);
}

// ---------- roads ----------
// main roads in map space; side streets are traced later
const MAJOR=[
 {w:17,pts:[[-90,700],[140,692],[300,682],[460,668],[600,600],[760,520],[900,530],[1000,570],[1110,630],[1300,690],[1500,700],[1700,740],[2110,760]]},// Marylebone and Euston Road, City Road, Mile End
 {w:17,pts:[[-90,770],[300,770],[460,760],[640,752],[800,800],[950,850],[1100,890],[1300,930],[1440,975],[1560,1000],[1660,1010]]},// Oxford Street to Cheapside and Commercial Road
 {w:15,pts:[[330,700],[340,800],[330,900],[360,985],[400,1100],[420,1260]]},// Park Lane, over Vauxhall way
 {w:14,pts:[[460,668],[500,760],[560,895],[640,962]]},// Regent Street
 {w:15,pts:[[600,600],[640,752],[680,880],[720,975],[760,1120],[780,1260]]},// Tottenham Court Road, over Waterloo Bridge
 {w:15,pts:[[600,600],[520,470],[440,330],[400,200],[380,-60]]},// Camden High Street to Chalk Farm
 {w:13,pts:[[440,330],[560,236],[650,150],[700,-60]]},// Kentish Town and Highgate Road
 {w:14,pts:[[760,520],[780,380],[800,200],[820,-60]]},// York Way
 {w:16,pts:[[1100,-60],[1090,100],[1085,300],[1095,450],[1110,630],[1100,760],[1060,900],[1020,1000],[1010,1120],[1000,1260]]},// Kingsland Road, Bishopsgate, London Bridge
 {w:13,pts:[[1180,650],[1200,450],[1220,250],[1230,-60]]},// Mare Street
 {w:14,pts:[[1085,300],[1250,345],[1450,330],[1620,300],[2110,280]]},// Lea Bridge Road
 {w:15,pts:[[1500,700],[1620,724],[1800,580],[1900,450],[2110,400]]},// Stratford High Street
 {w:14,pts:[[1100,760],[1300,800],[1500,840],[1700,880],[2110,880]]},// Whitechapel and the Commercial Road
 {w:14,pts:[[140,692],[60,560],[20,420],[60,260],[-90,180]]},// Edgware Road and the Westway
 {w:13,pts:[[300,516],[320,420],[340,300],[330,150]]},// Wellington Road past Primrose Hill
 {w:14,pts:[[900,530],[930,350],[950,150],[960,-60]]},// Upper Street and Holloway Road
 {w:13,pts:[[650,150],[820,170],[950,150],[1090,100],[1230,80],[1500,40],[2110,20]]},// Archway, Stoke Newington, the Marshes' north edge
 {w:13,pts:[[-90,250],[60,250],[220,272],[330,300]]},// out to Wembley
 {w:13,pts:[[1450,330],[1470,450],[1500,700]]},// Hackney Wick to the Olympic Park
 {w:13,pts:[[1800,580],[1840,700],[1860,820],[1860,880]]},// Stratford to the Royal Docks
 {w:13,pts:[[640,962],[560,975],[460,980],[360,985]]},// Pall Mall and the Mall's corner
];
const MAJ=MAJOR.map(r=>({w:r.w,pts:curveW(r.pts,5),major:true}));
// both embankments, where they're on screen
for(const s of [-1,1]){const off=offsetLine(RIVER,s*(RIVER_W/2+12));MAJ.push({w:13,pts:off,major:true,embank:true});}
const ROADS=[...MAJ];// side streets get added by trace()
const roadIdx=new SegIndex(50);for(const r of MAJ)roadIdx.add(r.pts,r);


// ---------- side streets: streamlines of a direction field shaped by the river and the main roads ----------
const FR=10,FW=Math.ceil((WB.x1-WB.x0)/FR),FH=Math.ceil((WB.z1-WB.z0)/FR),FIELD=new Float32Array(FW*FH);
function buildField(){
 const guide=new SegIndex(60);for(const r of MAJ)guide.add(r.pts,r.embank?3:1);guide.add(RIVER,3);
 for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){const x=WB.x0+i*FR,z=WB.z0+j*FR;let cx_=0,sz=0;
  guide.each(x,z,240,(s,d)=>{const a=Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]),w=s.data*Math.exp(-d/55);cx_+=Math.cos(2*a)*w;sz+=Math.sin(2*a)*w;});
  const na=noise(x*.7,z*.7)*1.2;cx_+=Math.cos(2*na)*.02;sz+=Math.sin(2*na)*.02;
  FIELD[j*FW+i]=Math.atan2(sz,cx_)/2;}
}
function fieldAngle(x,z){const fi=Math.max(0,Math.min(FW-2,(x-WB.x0)/FR)),fj=Math.max(0,Math.min(FH-2,(z-WB.z0)/FR));const i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j;
 // blend as doubled-angle vectors so 0 and pi agree
 let cx_=0,sz=0;for(const [di,dj,w] of [[0,0,(1-u)*(1-v)],[1,0,u*(1-v)],[0,1,(1-u)*v],[1,1,u*v]]){const a=FIELD[(j+dj)*FW+i+di];cx_+=Math.cos(2*a)*w;sz+=Math.sin(2*a)*w;}
 return Math.atan2(sz,cx_)/2;}
class PtHash{constructor(c){this.c=c;this.m=new Map();}add(x,z,id){const k=Math.floor(x/this.c)*73856+Math.floor(z/this.c);let l=this.m.get(k);if(!l)this.m.set(k,l=[]);l.push([x,z,id]);}
 near(x,z,r,skip=-1){let best=null,bd=r;const c=this.c;for(let i=Math.floor((x-r)/c);i<=Math.floor((x+r)/c);i++)for(let j=Math.floor((z-r)/c);j<=Math.floor((z+r)/c);j++){const l=this.m.get(i*73856+j);if(!l)continue;for(const p of l){if(p[2]===skip)continue;const d=Math.hypot(p[0]-x,p[1]-z);if(d<bd){bd=d;best=p;}}}return best?{d:bd,p:best}:null;}}
const ALL=new PtHash(20);// every street point, for snapping dead ends onto the street they reach
const FAM=[new PtHash(30),new PtHash(30)];
const dsepAt=(x,z)=>{const m=gm(x,z),zn=zoneOf(m);return zn==='central'||zn==='city'?50:zn==='wharf'?56:58;};
const blocked=(x,z)=>!inFrameW(x,z,60)||isWaterW(x,z,3)||inParkW(x,z,-2)||inPlotW(x,z,4);
let lineId=0;
function trace(sx,sz,fam){
 const dsep=dsepAt(sx,sz),dtest=dsep*.62,id=++lineId,h=3;
 if(blocked(sx,sz))return null;
 const fn=FAM[fam].near(sx,sz,dsep*.9);if(fn)return null;
 const halves=[];
 for(const sgn of [1,-1]){
  let x=sx,z=sz,px=null,pz=null,len=0;const pts=[];
  let a=fieldAngle(x,z)+fam*Math.PI/2;px=Math.cos(a)*sgn;pz=Math.sin(a)*sgn;
  let end=null;
  for(let k=0;k<400;k++){
   a=fieldAngle(x,z)+fam*Math.PI/2;let dx=Math.cos(a),dz=Math.sin(a);if(dx*px+dz*pz<0){dx=-dx;dz=-dz;}
   const mx=x+dx*h/2,mz=z+dz*h/2;a=fieldAngle(mx,mz)+fam*Math.PI/2;let ex=Math.cos(a),ez=Math.sin(a);if(ex*dx+ez*dz<0){ex=-ex;ez=-ez;}
   const nx=x+ex*h,nz=z+ez*h;
   if(blocked(nx,nz)){end='stop';break;}
   const nb=FAM[fam].near(nx,nz,dtest);if(nb){end='snap';break;}
   x=nx;z=nz;px=ex;pz=ez;len+=h;pts.push([x,z]);
   if(len>520)break;
  }
  // a street that ends close to another runs on to meet it
  if(pts.length){const [lx,lz]=pts.at(-1);const s=ALL.near(lx,lz,dsep*.75);if(s&&end!==null){pts.push([s.p[0],s.p[1]]);}else{const r=roadIdx.near(lx,lz,dsep*.6);if(r.s){const {a:A_,b:B_}=r.s;const dx=B_[0]-A_[0],dz=B_[1]-A_[1],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((lx-A_[0])*dx+(lz-A_[1])*dz)/L));pts.push([A_[0]+dx*t,A_[1]+dz*t]);}}}
  halves.push(pts);
 }
 const pts=[...halves[1].reverse(),[sx,sz],...halves[0]];
 let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
 if(L<dsep*1.3)return null;
 const line=resample(pts,4);
 for(const [x,z] of line){FAM[fam].add(x,z,id);ALL.add(x,z,id);}
 return {pts:line,fam,dsep};
}
function traceStreets(){
 for(const r of MAJ)for(const [x,z] of r.pts){FAM[0].add(x,z,-1);FAM[1].add(x,z,-1);ALL.add(x,z,-1);}
 // seeds: off the main roads, then off each new street, working outward
 const queue=[];
 for(const r of MAJ){const P=r.pts;for(let i=4;i<P.length-4;i+=7){const [x,z]=P[i],[x2,z2]=P[i+1],dx=x2-x,dz=z2-z,L=Math.hypot(dx,dz)||1;const ang=Math.atan2(dz,dx),fa=fieldAngle(x,z);const along=Math.abs(Math.cos(ang-fa))>.7?0:1;
  for(const s of [-1,1]){const d=r.w/2+16;queue.push([x-dz/L*d*s,z+dx/L*d*s,1-along]);queue.push([x-dz/L*(d+14)*s,z+dx/L*(d+14)*s,along]);}}}
 let qi=0,made=0;
 while(qi<queue.length&&made<4200){const [x,z,f]=queue[qi++];const l=trace(x,z,f);if(!l)continue;made++;ROADS.push({w:8.5,pts:l.pts});roadIdx.add(l.pts,null);
  const P=l.pts;for(let i=3;i<P.length-3;i+=Math.max(4,Math.round(l.dsep/4))){const [px,pz]=P[i],[qx,qz]=P[i+1],dx=qx-px,dz=qz-pz,L=Math.hypot(dx,dz)||1;
   queue.push([px,pz,1-f]);for(const s of [-1,1])queue.push([px-dz/L*l.dsep*s,pz+dx/L*l.dsep*s,f]);}}
}

// ---------- occupancy, so buildings sit between the streets ----------
const OR=2,OW=Math.ceil((WB.x1-WB.x0)/OR),OH=Math.ceil((WB.z1-WB.z0)/OR),OCC=new Uint8Array(OW*OH);
const oi=(x,z)=>{const i=Math.floor((x-WB.x0)/OR),j=Math.floor((z-WB.z0)/OR);return (i<0||j<0||i>=OW||j>=OH)?-1:j*OW+i;};
const occAt=(x,z)=>{const k=oi(x,z);return k<0?9:OCC[k];};
function occDisc(x,z,r,v){const i0=Math.floor((x-r-WB.x0)/OR),i1=Math.floor((x+r-WB.x0)/OR),j0=Math.floor((z-r-WB.z0)/OR),j1=Math.floor((z+r-WB.z0)/OR);
 for(let j=Math.max(0,j0);j<=Math.min(OH-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(OW-1,i1);i++){const cx_=WB.x0+(i+.5)*OR,cz_=WB.z0+(j+.5)*OR;if((cx_-x)**2+(cz_-z)**2<=r*r&&!OCC[j*OW+i])OCC[j*OW+i]=v;}}
function occRect(cx_,cz_,a,w,d,v){const c=Math.cos(a),s=Math.sin(a);for(let u=-w/2;u<=w/2;u+=OR*.7)for(let t=-d/2;t<=d/2;t+=OR*.7){const k=oi(cx_+u*c-t*s,cz_+u*s+t*c);if(k>=0&&!OCC[k])OCC[k]=v;}}
function rectFree(cx_,cz_,a,w,d){const c=Math.cos(a),s=Math.sin(a);for(let u=-w/2;u<=w/2;u+=2.5)for(let t=-d/2;t<=d/2;t+=2.5){if(occAt(cx_+u*c-t*s,cz_+u*s+t*c))return false;}return true;}
function fillOcc(){
 for(const r of ROADS){const rad=r.w/2+3.4;for(const [x,z] of resample(r.pts,2))occDisc(x,z,rad,1);}
 for(const r of RAILS){for(const [x,z] of resample(r,2))occDisc(x,z,9,6);}
 for(let j=0;j<OH;j++)for(let i=0;i<OW;i++){if(OCC[j*OW+i])continue;const x=WB.x0+(i+.5)*OR,z=WB.z0+(j+.5)*OR;
  if(isWaterW(x,z,5))OCC[j*OW+i]=2;else if(inParkW(x,z,2))OCC[j*OW+i]=3;else if(inPlotW(x,z,3))OCC[j*OW+i]=4;}
}

// railways into St Pancras and Waterloo
// the main lines into King's Cross from the north, and the line out east through Stratford
const RAILS=[curveW([[790,505],[772,350],[760,150],[750,-60]],4),curveW([[1090,850],[1250,790],[1420,770],[1560,745],[1700,700],[1860,640],[2110,600]],4)];

// ---------- ground painting ----------
const CW=8192,cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0);
const cx=x=>(x-WB.x0)*cs,cz=z=>(z-WB.z0)*cs;
let groundCanvas;
function strokeW(g,pts,width,color,dash){g.strokeStyle=color;g.lineWidth=width*cs;g.lineCap='round';g.lineJoin='round';if(dash)g.setLineDash(dash.map(d=>d*cs));g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.stroke();if(dash)g.setLineDash([]);}
function mapPath(g,pts){g.beginPath();pts.forEach(([mx,my],i)=>{const w=m2w(mx,my);i?g.lineTo(cx(w.x),cz(w.z)):g.moveTo(cx(w.x),cz(w.z));});g.closePath();}
function mapEllipse(g,p,pad=0){const pts=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2;pts.push([p.x+Math.cos(a)*(p.rx+pad),p.y+Math.sin(a)*(p.ry+pad)]);}mapPath(g,pts);}
function paintBase(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d');
 g.fillStyle='#d3cdc0';g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<70000;i++){g.fillStyle=`rgba(${rnd()<.5?255:110},${rnd()<.5?245:105},${rnd()<.5?235:95},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 // parks: mown green with paths
 for(const p of PARKS){g.fillStyle='#a3c27a';mapEllipse(g,p,6);g.fill();g.fillStyle='#97bd6c';mapEllipse(g,p);g.fill();}
 const rp=PARKS[0];g.save();mapEllipse(g,rp);g.clip();
 strokeW(g,curveW([...Array(25)].map((_,i)=>[rp.x+28+Math.cos(i/24*Math.PI*2)*46,rp.y-6+Math.sin(i/24*Math.PI*2)*24]),4),4,'#e9e1cc');
 for(const path of [[[rp.x-rp.rx,rp.y+20],[rp.x-40,rp.y+40],[rp.x+40,rp.y+50],[rp.x+rp.rx,rp.y+30]],[[rp.x+90,rp.y-rp.ry],[rp.x+60,rp.y],[rp.x+100,rp.y+rp.ry]]])strokeW(g,curveW(path,4),4,'#e9e1cc');
 g.restore();
 const hp=PARKS[2];g.save();mapEllipse(g,hp);g.clip();
 for(const path of [[[hp.x-hp.rx,hp.y+30],[hp.x-30,hp.y+10],[hp.x+40,hp.y-30],[hp.x+hp.rx,hp.y-40]],[[hp.x+20,hp.y-hp.ry],[hp.x+10,hp.y+hp.ry]]])strokeW(g,curveW(path,4),4,'#e9e1cc');
 g.restore();
 // the Heath and the Marshes are rougher, longer grass
 for(const p of [PARKS[3],PARKS[5]]){g.save();mapEllipse(g,p);g.clip();for(let i=0;i<2500;i++){g.fillStyle=`rgba(${rnd()<.5?120:170},${rnd()<.5?150:180},${rnd()<.5?80:100},.12)`;const m={x:p.x+rr(-p.rx,p.rx),y:p.y+rr(-p.ry,p.ry)},w=m2w(m.x,m.y);g.fillRect(cx(w.x),cz(w.z),rr(4,14)*cs,rr(4,14)*cs);}g.restore();} g.restore();
}
function paintWater(){
 const g=groundCanvas.getContext('2d');
 // embankment walls, then the river with a lighter channel
 strokeW(g,RIVER,RIVER_W+7,'#bdb4a2');
 strokeW(g,RIVER,RIVER_W,'#4f8ea6');
 strokeW(g,RIVER,RIVER_W*.62,'#5a9bb2');
 strokeW(g,RIVER,RIVER_W*.22,'#66a7bd');
 for(let i=0;i<700;i++){const k=Math.floor(rnd()*(RIVER.length-1)),[x,z]=RIVER[k],[x2,z2]=RIVER[k+1],a=Math.atan2(z2-z,x2-x),o=rr(-.4,.4)*RIVER_W;g.save();g.translate(cx(x-Math.sin(a)*o),cz(z+Math.cos(a)*o));g.rotate(a);g.fillStyle=`rgba(255,255,255,${rr(.08,.25)})`;g.fillRect(0,0,rr(6,16)*cs,1.1*cs);g.restore();}
 for(const c of [CANAL,LEA]){strokeW(g,c,13,'#bdb4a2');strokeW(g,c,9,'#5d93a3');}
 for(const l of [SERP,BOATING]){strokeW(g,l,22,'#cfe0d6');strokeW(g,l,19,'#62a9c2');}
 for(const D of [DOCK,DOCK2]){g.fillStyle='#bdb4a2';mapPath(g,D.map(([x,y],i)=>[x+(i==0||i==3?-3:3),y+(i<2?-3:3)]));g.fill();g.fillStyle='#4f8ea6';mapPath(g,D);g.fill();}
}
function paintRails(){
 const g=groundCanvas.getContext('2d');
 for(const r of RAILS){strokeW(g,r,16,'#b7ad9b');strokeW(g,r,12,'#8d877c');for(const o of [-3.2,3.2])strokeW(g,offsetLine(r,o),.9,'#5f5a52');}
}
function paintRoads(){
 const g=groundCanvas.getContext('2d');
 const minors=ROADS.filter(r=>!r.major),majors=ROADS.filter(r=>r.major);
 for(const r of minors)strokeW(g,r.pts,r.w+6,'#e6e1d6');
 for(const r of majors)strokeW(g,r.pts,r.w+7,'#e6e1d6');
 for(const r of minors)strokeW(g,r.pts,r.w,'#696c74');
 for(const r of majors)strokeW(g,r.pts,r.w,'#5d6069');
 // white lane dashes on main roads, a red route on the Mall, double yellows on side streets
 for(const r of majors)strokeW(g,r.pts,.8,'#f2f0ea',[6,8]);
 for(const r of minors.filter((_,i)=>i%3===0))for(const o of [-3.3,3.3])strokeW(g,offsetLine(r.pts,o),.45,'#e8c64a');
}
let zebra=null;
function paintPlots(){
 const g=groundCanvas.getContext('2d');
 for(const p of plots){g.save();g.translate(cx(p.cx),cz(p.cz));g.rotate(-p.ry);g.fillStyle='#e6e1d6';g.fillRect((-p.hx-3)*cs,(-p.hz-3)*cs,(p.hx*2+6)*cs,(p.hz*2+6)*cs);g.fillStyle=p.surface;g.fillRect(-p.hx*cs,-p.hz*cs,p.hx*2*cs,p.hz*2*cs);g.restore();}
 // the City Airport runway on the strip between the docks, east-west in map space
 const RW=[[1700,1022],[2110,1012]],rw=toW(RW);strokeW(g,rw,22,'#4b4e57');strokeW(g,rw,1.2,'#f4f1ea',[10,12]);
}

// ---------- the city fabric ----------
const PAL={
 brick:['#c9a878','#bf9a6a','#d1b386','#b5654a','#a9583f','#c48a63','#d7c09a'],
 stucco:['#efe9de','#f3eee4','#e9e2d4','#f6f1e8'],
 door:['#1d1d22','#2b4a7a','#7a1f2b','#2f6b4a','#e2c04e'],
 stone:['#ece5d6','#e5dccb','#efe8da','#ded5c3','#e9dfcc'],
 glass:['#cfe0ea','#d9e6ee','#c6d6e2','#dfe7ec','#bfd3df'],
 slate:['#5f6872','#68717b','#566069','#6e7680'],
 tile:['#a65a45','#9a523f','#b36a50'],
};
let LRECTS=[];
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
function hidesLandmark(cx_,cz_,r,h){
 const top=w2m(cx_,h,cz_),foot=gm(cx_,cz_);
 return LRECTS.some(L=>top.x>L.x0-r&&top.x<L.x1+r&&top.y<L.y1&&foot.y>L.foot.y+4&&foot.y-r*.8<L.y1+30);
}
// a terrace: a row of narrow houses under one ridge, chimney stacks on the party walls
function terrace(cx_,cz_,a,w,d,stucco){
 const n=Math.max(1,Math.round(w/7)),hw=w/n,c=Math.cos(a),s=Math.sin(a);
 const roofc=pick(PAL.slate),h=rr(10,13.5),base=stucco?pick(PAL.stucco):pick(PAL.brick);
 for(let i=0;i<n;i++){const u=-w/2+hw*(i+.5),hx=cx_+u*c,hz=cz_+u*s;
  const col=stucco?(rnd()<.2?pick(['#f2e1d0','#e4ece6','#f1e6c8','#e8e0ee']):base):base;
  obox(wallMat(stucco?'stone':'brick',col),flatMat(roofc),hx,hz,a,hw-.15,h,d,0,3.2,3.6);
 }
 addGeo(flatMat(roofc),GEO.gable,M4(cx_,h,cz_,Math.PI/2-a,d+.8,rr(5,7),w));
 for(let i=0;i<=n;i++){if(rnd()<.35)continue;const u=-w/2+hw*i,hx=cx_+u*c,hz=cz_+u*s;obox(flatMat(stucco?'#e9e2d4':pick(['#b5654a','#a9583f','#c9a878'])),null,hx,hz,a,1.6,3.6,3,h+2.4);
  for(const t of [-.8,0,.8])addGeo(flatMat('#c46a43'),GEO.cyl8,M4(hx+t*c,h+6.6,hz+t*s,0,.35,1.2,.35));}
}
function mansion(cx_,cz_,a,w,d,zone){
 let h=zone==='central'?rr(20,34):rr(16,24);if(hidesLandmark(cx_,cz_,Math.max(w,d)/2,h+8))h=Math.min(h,12);
 const stone=rnd()<(zone==='central'?.65:.35);const col=stone?pick(PAL.stone):pick(['#b8664c','#a95c45','#c48a63','#c9a878']);
 obox(wallMat(stone?'stone':'brick',col),flatMat(pick(PAL.slate)),cx_,cz_,a,w,h,d);
 addGeo(flatMat(pick(PAL.slate)),GEO.mansard,M4(cx_,h,cz_,-a,w,rr(4,6),d));
 if(stone&&rnd()<.5)obox(flatMat('#f4efe4'),null,cx_+Math.cos(a)*0,cz_,a,w+.6,1,d+.6,h-1.6);
 if(rnd()<.12&&w>18){const c=Math.cos(a),s=Math.sin(a),hx=cx_+c*w/2,hz=cz_+s*w/2;addGeo(flatMat('#efe8da'),GEO.cyl,M4(hx,0,hz,0,4,h+4,4).multiply(new THREE.Matrix4().makeTranslation(0,.5,0)));addGeo(COPPER,GEO.dome,M4(hx,h+4,hz,0,4,5,4));}
 // ground-floor shops on the main roads
 if(zone==='central'&&rnd()<.5){const c=Math.cos(a),s=Math.sin(a);obox(flatMat(pick(['#1d3a5f','#7a1f2b','#2f6b4a','#1d1d22','#c8a050'])),null,cx_+(-s)*(d/2+.4),cz_+c*(d/2+.4),a,w*.9,.6,1.4,4.2);}
}
function tower(cx_,cz_,a,w,d,zone){
 let h=zone==='wharf'?rr(70,130):rr(40,120);if(rnd()<.18)h*=1.3;
 let tries=0;while(hidesLandmark(cx_,cz_,Math.max(w,d)/2,h)&&tries<5){h*=.65;tries++;}
 const glass=rnd()<.8,col=glass?pick(PAL.glass):pick(PAL.stone);
 obox(wallMat(glass?'glass':'stone',col),flatMat('#b9bec4'),cx_,cz_,a,w,h,d);
 if(h>60&&rnd()<.6){const h2=rr(12,30);obox(wallMat(glass?'glass':'stone',col),flatMat('#b9bec4'),cx_,cz_,a,w*.7,h2,d*.7,h);h+=h2;}
 for(let i=0;i<2;i++)obox(flatMat('#a9adb3'),null,cx_+rr(-.2,.2)*w,cz_+rr(-.2,.2)*d,a,rr(3,6),rr(2,4),rr(3,6),h);
}
function estate(cx_,cz_,a,w,d){
 // a post-war tower block: concrete with balcony bands
 let h=rr(40,64);if(hidesLandmark(cx_,cz_,10,h))return mansion(cx_,cz_,a,w,d,'inner');
 obox(wallMat('plain','#d9d6cf'),flatMat('#a9adb3'),cx_,cz_,a,Math.min(w,18),h,Math.min(d,16));
 for(let y=6;y<h;y+=6)obox(flatMat('#bfbab0'),null,cx_,cz_,a,Math.min(w,18)+1.2,.8,Math.min(d,16)+1.2,y);
}
function warehouse(cx_,cz_,a,w,d){
 const h=rr(14,22);obox(wallMat('brick',pick(['#9b5a42','#a65f45','#b8775a'])),flatMat(pick(PAL.slate)),cx_,cz_,a,w,h,d,0,4,5);
 if(rnd()<.5)for(let i=0;i<3;i++)obox(flatMat('#2f3640'),null,cx_+Math.cos(a)*(i-1)*w/3,cz_+Math.sin(a)*(i-1)*w/3,a,2,8,d+1.2,h-10);
}
// walk every street and line both sides with buildings that face it
function buildFabric(){
 LRECTS=[...Object.values(LANDMARKS),...Object.values(EXTRAS)].map(L=>screenRect(new THREE.Box3().setFromObject(L.grp)));
 const streets=[...ROADS].sort((p,q)=>(q.major?1:0)-(p.major?1:0));
 const g=groundCanvas.getContext('2d');
 for(const r of streets){
  const P=resample(r.pts,2),side=r.w/2+3.6;
  for(const sgn of [1,-1]){
   let i=0;
   while(i<P.length-2){
    const [x,z]=P[i];const m=gm(x,z);if(!inFrame(m,90)){i+=6;continue;}
    const zone=zoneOf(m);
    const terr=zone==='inner';
    let w=terr?rr(16,36):zone==='city'||zone==='wharf'?rr(18,30):rr(16,32),d=terr?rr(10,13):zone==='city'||zone==='wharf'?rr(16,26):rr(14,22);
    const k=Math.min(P.length-1,i+Math.round(w/2));const [x2,z2]=P[k];
    const a=Math.atan2(z2-z,x2-x),c=Math.cos(a),s=Math.sin(a);
    const mx=(x+x2)/2,mz=(z+z2)/2,nx=-s*sgn,nz=c*sgn;
    const off=side+d/2+(terr?rr(1,3):.6);
    const bx_=mx+nx*off,bz_=mz+nz*off;
    if(rectFree(bx_,bz_,a,w+1.5,d+1)){
     occRect(bx_,bz_,a,w+1.5,d+1,5);
     if(zone==='inner'){
      const m2=gm(bx_,bz_);
      if(rnd()<.03)estate(bx_,bz_,a,w,d);
      else terrace(bx_,bz_,a,w,d,stuccoAt(m2));
      // back gardens: mostly paved yards, some green
      const gx_=bx_+nx*(d/2+5),gz_=bz_+nz*(d/2+5);g.save();g.translate(cx(gx_),cz(gz_));g.rotate(a);g.fillStyle=rnd()<.4?pick(['#aac283','#b2c78d']):pick(['#cfc8ba','#c9c1b1','#d8d1c3']);g.fillRect(-w/2*cs,-4.5*cs,w*cs,9*cs);g.restore();
     }else if(zone==='docks')warehouse(bx_,bz_,a,w,d);
     else if(zone==='city'||zone==='wharf'){if(rnd()<.7)tower(bx_,bz_,a,w,d,zone);else mansion(bx_,bz_,a,w,d,'central');}
     else mansion(bx_,bz_,a,w,d,zone);
     i=k+1;
    }else i+=2;
   }
  }
 }
 // fill the backs of central blocks so they read as solid
 for(let z=WB.z0;z<WB.z1;z+=7)for(let x=WB.x0;x<WB.x1;x+=7){const m=gm(x,z);if(!inFrame(m,40))continue;const zone=zoneOf(m);if(zone==='docks')continue;if(occAt(x,z))continue;
  if(zone==='inner'){if(rnd()<.5)continue;const a=fieldAngle(x,z),w=rr(14,22),d=rr(10,12);if(rectFree(x,z,a,w+3,d+6)){occRect(x,z,a,w+3,d+6,5);terrace(x,z,a,w,d,stuccoAt(m));}continue;}
  const a=fieldAngle(x,z);for(const [w,d] of [[22,18],[16,14],[11,10]]){if(!rectFree(x,z,a,w+2,d+2))continue;occRect(x,z,a,w+2,d+2,5);
   if(zone==='city'||zone==='wharf')tower(x,z,a,w,d,zone);else mansion(x,z,a,w,d,zone);break;}}
}

// ---------- trees (London planes, kept sparse), vehicles, boats ----------
const trees=[];
function tree(x,z,s=1){trees.push({x,z,s});}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const cols=['#6a9a4c','#5e8f45','#7aa656','#6f9b52','#87ab5c'];
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),trees.length),trunk=new THREE.InstancedMesh(trunkG,flatMat('#7a6a55'),trees.length);
 const m=new THREE.Matrix4(),c=new THREE.Color();
 trees.forEach((t,i)=>{const s=t.s*rr(5,7);m.compose(new THREE.Vector3(t.x,s*1.25+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.85,1.05),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(cols)).offsetHSL(0,0,rr(-.04,.04)));m.compose(new THREE.Vector3(t.x,s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(i,m);});
 for(const o of [crown,trunk]){o.castShadow=o.receiveShadow=true;o.userData.noMask=true;scene.add(o);}
}
function plantTrees(){
 for(const p of PARKS){const n=Math.round(p.rx*p.ry/70);for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());const m={x:p.x+Math.cos(a)*r*p.rx*.95,y:p.y+Math.sin(a)*r*p.ry*.95};const w=m2w(m.x,m.y);if(isWaterW(w.x,w.z,4)||inPlotW(w.x,w.z,8))continue;if(rnd()<.35)continue;tree(w.x,w.z,rr(.85,1.2));}}
 // planes along the embankments and a few main roads
 for(const r of MAJ){if(!(r.embank||r.w>=16))continue;const P=resample(r.pts,22);for(let i=0;i<P.length-1;i++){if(rnd()<.45)continue;const [x,z]=P[i],[x2,z2]=P[i+1],a=Math.atan2(z2-z,x2-x);for(const s of [-1,1]){const tx=x-Math.sin(a)*(r.w/2+2.6)*s,tz=z+Math.cos(a)*(r.w/2+2.6)*s;if(!isWaterW(tx,tz,1)&&occAt(tx,tz)!==5&&!inPlotW(tx,tz)&&inFrameW(tx,tz,20))tree(tx,tz,rr(.6,.75));}}}
}
const vehicles=[];
function placeTraffic(){
 for(const r of ROADS){if(!r.major&&rnd()<.6)continue;const P=resample(r.pts,r.major?rr(26,40):rr(40,70));
  for(let i=1;i<P.length-1;i++){if(rnd()<(r.major?.35:.6))continue;const [x,z]=P[i],[x2,z2]=P[i+1],a=Math.atan2(z2-z,x2-x),lane=rnd()<.5?1:-1,o=r.major?r.w*.24:2.2;
   const vx=x-Math.sin(a)*o*lane,vz=z+Math.cos(a)*o*lane;if(isWaterW(vx,vz)&&!r.major)continue;if(inPlotW(vx,vz)||!inFrameW(vx,vz,20))continue;
   const roll=rnd(),kind=r.major&&roll<.22?'bus':roll<.5?'cab':'car';vehicles.push({x:vx,z:vz,a:lane>0?a:a+Math.PI,kind});}}
}
function addTraffic(){
 const m=new THREE.Matrix4(),c=new THREE.Color(),q=new THREE.Quaternion(),e=new THREE.Euler();
 const add=(geo,mat,list,colorFn)=>{if(!list.length)return;const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((v,i)=>{m.compose(new THREE.Vector3(v.x,0,v.z),q.setFromEuler(e.set(0,-v.a+Math.PI/2,0)),new THREE.Vector3(1,1,1));im.setMatrixAt(i,m);if(colorFn)im.setColorAt(i,c.set(colorFn(v)));});im.castShadow=im.receiveShadow=true;scene.add(im);};
 // double-decker: red body, two dark window bands, light roof
 const bus=mergeGeometries([new THREE.BoxGeometry(5.6,9,22).translate(0,4.9,0).toNonIndexed()]);
 const busWin=mergeGeometries([new THREE.BoxGeometry(5.8,1.6,20).translate(0,4.2,0).toNonIndexed(),new THREE.BoxGeometry(5.8,1.6,20.4).translate(0,7.6,0).toNonIndexed()]);
 const buses=vehicles.filter(v=>v.kind==='bus'),cabs=vehicles.filter(v=>v.kind==='cab'),cars=vehicles.filter(v=>v.kind==='car');
 add(bus,BUSRED,buses);add(busWin,NIGHT?glow('#ffe2a8',.9):flatMat('#2d3440'),buses);
 // black cab: rounded body with a raised cabin
 const cab=mergeGeometries([new THREE.BoxGeometry(5,2.4,10).translate(0,1.4,0).toNonIndexed(),new THREE.BoxGeometry(4.6,2.2,6).translate(0,3.6,-.4).toNonIndexed()]);
 add(cab,new THREE.MeshStandardMaterial({color:'#1b1c20',roughness:.3,metalness:.4}),cabs);
 add(new THREE.BoxGeometry(1.4,.6,.8).translate(0,4.9,.6),NIGHT?glow('#ffb43a',2):flatMat('#f2b33a'),cabs);
 const car=mergeGeometries([new THREE.BoxGeometry(5,2.3,9.6).translate(0,1.4,0).toNonIndexed(),new THREE.BoxGeometry(4.4,1.8,5).translate(0,3.4,-.6).toNonIndexed()]);
 add(car,new THREE.MeshStandardMaterial({roughness:.35,metalness:.3}),cars,()=>pick(['#f4f4f4','#c9ccd1','#9aa3ad','#2c3340','#1f3550','#7a1f2b','#f4f4f4','#3b5f8a']));
 if(NIGHT){const hl=new THREE.InstancedMesh(new THREE.BoxGeometry(4.2,.8,.4),new THREE.MeshBasicMaterial({color:'#fff4c8'}),vehicles.length);vehicles.forEach((v,i)=>{const L=v.kind==='bus'?11.1:5.1;m.compose(new THREE.Vector3(v.x+Math.cos(v.a)*L,1.8,v.z+Math.sin(v.a)*L),q.setFromEuler(e.set(0,-v.a+Math.PI/2,0)),new THREE.Vector3(1,1,1));hl.setMatrixAt(i,m);});scene.add(hl);}
}
function riverBoats(){
 // tour boats and a tug with barges on the Thames, narrowboats on the canal
 for(let i=0;i<9;i++){const k=Math.floor(rr(.05,.95)*(RIVER.length-2)),[x,z]=RIVER[k],[x2,z2]=RIVER[k+1];if(!inFrameW(x,z,-30))continue;const a=Math.atan2(z2-z,x2-x),o=rr(-.25,.25)*RIVER_W,px=x-Math.sin(a)*o,pz=z+Math.cos(a)*o;
  if(i%3===2){for(let b=0;b<3;b++)obox(flatMat('#5a4a3a'),flatMat('#8a7a5a'),px-Math.cos(a)*b*16,pz-Math.sin(a)*b*16,a,14,2.4,6,-.6);obox(flatMat(UK_RED),WHITE,px+Math.cos(a)*14,pz+Math.sin(a)*14,a,8,4,5,-.6);}
  else{obox(WHITE,WHITE,px,pz,a,30,3,8,-.6);obox(wallMat('glass','#dfeaf0'),flatMat('#e9edf0'),px-Math.cos(a)*2,pz-Math.sin(a)*2,a,22,3.2,6.6,2.4);}}
 for(let i=0;i<12;i++){const k=Math.floor(rnd()*(CANAL.length-1)),[x,z]=CANAL[k],[x2,z2]=CANAL[k+1];if(!inFrameW(x,z,-20))continue;const a=Math.atan2(z2-z,x2-x);obox(flatMat(pick(['#2f6b4a','#7a1f2b','#1d3a5f','#c8a050'])),flatMat('#c9b48a'),x-Math.sin(a)*2.4,z+Math.cos(a)*2.4,a,16,2,3.2,-.3);}
}
function bridges(){
 // where main roads cross the river: a deck, stone piers, parapets
 for(const r of MAJ){if(r.embank)continue;const P=resample(r.pts,2);let run=[];
  const flushRun=()=>{if(run.length<4){run=[];return;}const [x0,z0]=run[0],[x1,z1]=run.at(-1),a=Math.atan2(z1-z0,x1-x0),L=Math.hypot(x1-x0,z1-z0)+12,mx=(x0+x1)/2,mz=(z0+z1)/2;
   const deck=flatMat('#6a6d75'),side=flatMat('#d2cab9'),par=flatMat('#e3ddd0');
   deck.isDeck=side.isDeck=true;obox(side,deck,mx,mz,a,L,1.6,r.w+6,.4);
   for(const s of [-1,1])obox(par,null,mx-Math.sin(a)*(r.w/2+2.6)*s,mz+Math.cos(a)*(r.w/2+2.6)*s,a,L,1.6,.9,2);
   for(let t=-L/2+L/6;t<L/2;t+=L/4)obox(flatMat('#cfc7b5'),flatMat('#cfc7b5'),mx+Math.cos(a)*t,mz+Math.sin(a)*t,a,4,1.2,r.w+7,-.8);
   if(NIGHT)for(let t=-L/2;t<=L/2;t+=10)for(const s of [-1,1])addGeo(glow('#ffd99a',3),GEO.sphere,M4(mx+Math.cos(a)*t-Math.sin(a)*(r.w/2+2.6)*s,6,mz+Math.sin(a)*t+Math.cos(a)*(r.w/2+2.6)*s,0,.8,.8,.8));
   run=[];};
  for(const [x,z] of P){if(isRiverW(x,z,4))run.push([x,z]);else flushRun();}flushRun();}
}
function streetLights(){
 if(!NIGHT)return;const pts=[];
 for(const r of ROADS){const P=resample(r.pts,r.major?22:34);for(let i=0;i<P.length-1;i++){const [x,z]=P[i],[x2,z2]=P[i+1],a=Math.atan2(z2-z,x2-x),s=i%2?1:-1;const lx=x-Math.sin(a)*(r.w/2+2)*s,lz=z+Math.cos(a)*(r.w/2+2)*s;if(!inFrameW(lx,lz,20)||isWaterW(lx,lz))continue;pts.push([lx,lz]);}}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.9,8,6),new THREE.MeshBasicMaterial({color:'#ffd99a'}),pts.length);const m=new THREE.Matrix4();
 pts.forEach(([x,z],i)=>{m.makeTranslation(x,7,z);im.setMatrixAt(i,m);});scene.add(im);
 const g=groundCanvas.getContext('2d');g.globalCompositeOperation='lighter';
 for(const [x,z] of pts){const r=20*cs,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),r);gr.addColorStop(0,'rgba(255,190,110,.62)');gr.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=gr;g.fillRect(cx(x)-r,cz(z)-r,r*2,r*2);}
 // the river catches the lights along the embankments
 for(const s of [-1,1]){const off=resample(offsetLine(RIVER,s*(RIVER_W/2-4)),9);for(const [x,z] of off){const gr=g.createLinearGradient(cx(x),cz(z),cx(x),cz(z)+10*cs);gr.addColorStop(0,'rgba(255,200,120,.35)');gr.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gr;g.fillRect(cx(x)-.6*cs,cz(z),1.2*cs,10*cs);}}
 g.globalCompositeOperation='source-over';
}

// ---------- traffic: there-and-back loops along the main roads for the app's moving cars ----------
// London drives on the left. Each loop runs one way in the left lane and comes back in the other, turning round off screen.
const HEADS=16;
const headOf=(dx,dz)=>((Math.round(Math.atan2(dz,dx)/(Math.PI*2/HEADS))%HEADS)+HEADS)%HEADS;
function trafficRoutes(visible){
 const routes=[],onScreen=(x,z)=>inFrameW(x,z,-30);
 for(const r of MAJ){
  // split each main road into stretches that stay on land and off the landmarks' plots
  const P=resample(r.pts,6);let cur=[];const runs=[];
  for(const p of P){const ok=!inPlotW(p[0],p[1],2)&&inFrameW(p[0],p[1],160);if(ok)cur.push(p);else{if(cur.length>1)runs.push(cur);cur=[];}}if(cur.length>1)runs.push(cur);
  for(const run of runs){
   const vis=run.filter(([x,z])=>onScreen(x,z)).length*6;if(vis<260)continue;
   // both ends must turn round off screen or where the road meets a plot (hidden by the fade)
   const lw=r.w*.24,go=offsetLine(run,-lw),back=offsetLine([...run].reverse(),-lw);
   const pts=[...go,...back,go[0]];
   const cum=[0];for(let n=1;n<pts.length;n++)cum.push(cum[n-1]+Math.hypot(pts[n][0]-pts[n-1][0],pts[n][1]-pts[n-1][1]));
   const L=cum.at(-1),T=c=>+(c/L).toFixed(5);
   const dir=[];let last=-1;for(let n=0;n<pts.length-1;n++){const h=headOf(pts[n+1][0]-pts[n][0],pts[n+1][1]-pts[n][1]);if(h!==last){dir.push([n===0?0:T(cum[n]),h]);last=h;}}
   const hide=[];let from=null;
   for(let n=0;n<pts.length;n++){const [x,z]=pts[n],v=visible(x,z)&&onScreen(x,z);if(!v&&from===null)from=cum[n];if(v&&from!==null){if(cum[n]-from>3)hide.push([T(Math.max(0,from-4)),T(Math.min(L,cum[n]+4))]);from=null;}}
   if(from!==null)hide.push([T(Math.max(0,from-4)),1]);
   const gap=14/L;for(let n=hide.length-1;n>0;n--)if(hide[n][0]<=hide[n-1][1]+gap){hide[n-1][1]=Math.max(hide[n-1][1],hide[n][1]);hide.splice(n,1);}
   const hidden=hide.reduce((a,[x,y])=>a+(y-x),0);if(hidden>.7)continue;
   // keep the point list light: every other point on gentle stretches
   const keep=pts.map((p,n)=>n===0||n===pts.length-1||n%2===0);
   routes.push({len:Math.round(L),pts:pts.map((p,n)=>[n,p]).filter(([n])=>keep[n]).map(([n,p])=>{const m=gm(...p);return [T(cum[n]),+m.x.toFixed(1),+m.y.toFixed(1)];}),dir,hide});
  }
 }
 return routes;
}
// Which ground points the camera actually sees: render the city with the ground (and bridge decks) black and everything standing on it white.
function groundMask(ground){
 const W=MW,H=MH,rt=new THREE.WebGLRenderTarget(W,H),black=new THREE.MeshBasicMaterial({color:'#000'}),white=new THREE.MeshBasicMaterial({color:'#fff'});
 const saved=[];scene.traverse(o=>{if(o.isMesh||o.isInstancedMesh){saved.push([o,o.material]);o.material=o===ground||o.material.isDeck||o.userData.noMask?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#000');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,px);renderer.setRenderTarget(null);
 for(const [o,m] of saved)o.material=m;scene.background=bg;
 return (x,z)=>{const m=gm(x,z),u=Math.round(m.x),v=Math.round(H-1-m.y);if(u<0||v<0||u>=W||v>=H)return true;return px[(v*W+u)*4]<40;};
}
// The car sprite sheet: 16 headings across, one row per vehicle: a red double-decker, black cabs and cars.
const SHEET_ROWS=['bus','cab','car:#f4f4f4','cab','car:#2c3340','car:#9aa3ad','car:#1f3550','car:#7a1f2b'];
function vehicleGroup(kind){
 const g=new THREE.Group();
 if(kind==='bus'){
  g.add(mesh(GEO.boxg,BUSRED,0,5,0,5.4,8.4,20));g.add(mesh(GEO.boxg,flatMat('#d9454f'),0,9.35,0,5.2,.3,19.6));
  for(const y of [3.9,7.3])g.add(mesh(GEO.boxg,NIGHT?glow('#ffe2a8',.7):flatMat('#2d3440',{roughness:.2,metalness:.4}),0,y,0,5.6,1.6,18.6));
  g.add(mesh(GEO.boxg,flatMat('#1d1d22'),0,.9,0,5.6,1.2,20.2));
 }else if(kind==='cab'){
  const m=new THREE.MeshStandardMaterial({color:'#18191d',roughness:.3,metalness:.45});
  g.add(mesh(GEO.boxg,m,0,1.5,0,4.8,2.4,10));g.add(mesh(GEO.boxg,m,0,3.6,-.5,4.4,2.2,6));
  g.add(mesh(GEO.boxg,flatMat('#2e3a4c',{roughness:.2,metalness:.5}),0,3.6,-.5,4.5,1.2,5.4));
  g.add(mesh(GEO.boxg,NIGHT?new THREE.MeshBasicMaterial({color:'#ffb43a'}):flatMat('#f2b33a'),0,4.95,1.6,1.6,.7,.8));
 }else{
  const m=new THREE.MeshStandardMaterial({color:kind.split(':')[1],roughness:.35,metalness:.3});
  g.add(mesh(GEO.boxg,m,0,1.4,0,5,2.4,9.6));g.add(mesh(GEO.boxg,m,0,3.4,-.6,4.4,1.8,5));
  g.add(mesh(GEO.boxg,flatMat(NIGHT?'#2a3550':'#3b4d63',{roughness:.2,metalness:.5}),0,3.3,-.6,4.5,1.2,5.1));
 }
 const len=kind==='bus'?10.1:5.05;
 if(NIGHT){
  const lampM=new THREE.MeshBasicMaterial({color:'#fff7d6'}),tail=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  for(const sx of [-1.7,1.7]){g.add(mesh(GEO.boxg,lampM,sx,1.9,len,1.4,.8,.3));g.add(mesh(GEO.boxg,tail,sx,1.9,-len,1.2,.7,.3));}
  const tex=canvasTex(128,256,(c,w,h)=>{const gr=c.createRadialGradient(w/2,0,4,w/2,0,h);gr.addColorStop(0,'rgba(255,238,180,.75)');gr.addColorStop(.5,'rgba(255,228,160,.3)');gr.addColorStop(1,'rgba(255,220,140,0)');c.fillStyle=gr;c.beginPath();c.moveTo(w*.3,0);c.lineTo(0,h);c.lineTo(w,h);c.lineTo(w*.7,0);c.closePath();c.fill();},false);
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,13).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));beam.position.set(0,.05,len+6.5);g.add(beam);
 }
 g.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)o.castShadow=true;});
 return g;
}
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||128);
 renderer.setSize(CELL*HEADS,CELL*SHEET_ROWS.length);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1300,1900,850).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.28}));floor.receiveShadow=true;scene.add(floor);
 if(NIGHT)hemi.intensity=1.1;
 SHEET_ROWS.forEach((kind,row)=>{const car=vehicleGroup(kind);scene.add(car);
  for(let h=0;h<HEADS;h++){const a=h*Math.PI*2/HEADS,dx=Math.cos(a),dz=Math.sin(a);car.rotation.y=Math.atan2(dx,dz);
   const y=(SHEET_ROWS.length-1-row)*CELL;renderer.setViewport(h*CELL,y,CELL,CELL);renderer.setScissor(h*CELL,y,CELL,CELL);renderer.render(scene,c);}
  scene.remove(car);});
 renderer.setScissorTest(false);
}

// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){carSheet();window.META={cell:+(Q.get('cell')||128),span:44,colors:SHEET_ROWS.length,headings:HEADS};window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 const rAt=(id)=>{const p=PLACES[id];return -riverAngleAt(p[0],p[1]);};
 // the places
 landmark('primrose',62,46,buildPrimrose,{surface:'#8fb766',s:1.25});
 landmark('camden',64,48,buildCamden,{surface:'#d4cab8',s:1.3});
 landmark('kingscross',96,66,buildKingsCross,{surface:'#d8d0c0',s:1.2});
 landmark('soho',44,44,buildSoho,{surface:'#d9d2c4',s:1.35});
 landmark('piccadilly',40,36,buildPiccadilly,{surface:'#ddd5c4',s:1.25,ry:-.35});
 landmark('hydepark',52,42,buildHyde,{surface:'#b9c99a',s:1.3});
 landmark('southbank',62,30,buildSouthbank,{surface:'#d9d3c7',s:1.3,ry:rAt('southbank')});
 landmark('wembley',56,40,buildWembley,{surface:'#d9d4cc',s:1.15});
 {const w=LANDMARKS.wembley.w;plots.push({cx:w.x+34.5,cz:w.z-126.5,ry:0,hx:112,hz:90,id:'wembley-stadium',surface:'#d9d4cc'});}
 landmark('highgate',62,62,buildHighgate,{surface:'#b9c99a',s:1.25});
 landmark('chicken',44,26,buildChicken,{surface:'#d9d2c4',s:1.3});
 landmark('boxpark',50,36,buildBoxpark,{surface:'#d4ccbd',s:1.3});
 landmark('bricklane',48,30,buildBrickLane,{surface:'#d4ccbd',s:1.3});
 landmark('studio',52,30,buildStudio,{surface:'#cfc8ba',s:1.35});
 landmark('marshes',104,72,buildMarshes,{surface:'#9fc27a',s:1.1});
 landmark('stadium',92,80,buildStadium,{surface:'#d9d6cf',s:1.05});
 landmark('westfield',62,58,buildWestfield,{surface:'#ddd8cc',s:1.2});
 landmark('excel',90,30,buildExcel,{surface:'#d9d6cf',s:1.15});
 landmark('airport',50,36,buildAirport,{surface:'#c9cdbf',s:1.3});
 // the runway strip between the docks keeps streets and houses off it
 {const a0=m2w(1690,1020),a1=m2w(2120,1010),a=Math.atan2(a1.z-a0.z,a1.x-a0.x);plots.push({cx:(a0.x+a1.x)/2,cz:(a0.z+a1.z)/2,ry:-a,hx:Math.hypot(a1.x-a0.x,a1.z-a0.z)/2,hz:16,id:'runway',surface:'#c9cdbf'});}
 // the sights
 const extra=(id,at,hx,hz,fn,o={})=>landmark(id,hx,hz,fn,{...o,at});
 extra('bttower',[470,705],13,13,buildBTTower,{surface:'#c9c4bb',s:1});
 extra('stpancras',[835,560],56,36,buildStPancras,{surface:'#d4ccbd',s:1.1});
 extra('city',[1030,905],70,60,buildCityCluster,{surface:'#d6d9dd',s:1});
 extra('shard',[985,1105],34,30,buildShard,{surface:'#d6d9dd',s:.9});
 extra('eye',[860,1085],12,16,buildEye,{surface:'#d9d3c7',s:1.1});
 extra('canary',[1580,1060],56,52,buildCanary,{surface:'#d9d6cf',s:.9});
 buildField();traceStreets();
 paintBase();
 fillOcc();
 paintRails();paintRoads();paintWater();paintPlots();
 buildFabric();bridges();riverBoats();
 plantTrees();streetLights();
 addTrees();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,cam));
 if(AO){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 composer.addPass(new OutputPass());
 composer.render();
 // metadata: each place's drawn box, the loops the app's cars drive, the runway
 const meta={pins:{},traffic:[],runway:null,carSheet:true};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 meta.traffic=trafficRoutes(groundMask(ground));
 meta.runway=[[1720,1021],[2060,1013]];
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
