// London city map renderer. Builds the city in three.js, renders it from the same fixed 3/4 camera as Poppywood and
// writes the image plus metadata (pin boxes, road paths) the app overlays animations on.
// Streets are traced along a direction field that follows the Thames and the main roads, so blocks bend and
// meet at odd angles the way London's do, instead of sitting on a grid.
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
const PLACES={arena:[235,175],studio:[525,250],club:[1010,178],home:[655,470],events:[1000,577],court:[1150,432],police:[690,835],label:[450,840],backlot:[175,955],yacht:[1508,738],jet:[1440,1052]};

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
const RIVER_M=[[-90,652],[100,666],[260,698],[400,733],[540,752],[640,742],[712,706],[752,652],[810,626],[900,638],[1010,660],[1130,671],[1260,667],[1370,681],[1480,713],[1555,774],[1585,868],[1640,953],[1750,984],[1850,950],[1902,866],[1962,794],[2110,764]];
const RIVER=curveW(RIVER_M,6),RIVER_W=66;
const riverIdx=new SegIndex(60);riverIdx.add(RIVER);
const CANAL=curveW([[380,322],[520,305],[680,290],[820,262],[930,238],[1010,246],[1120,252],[1300,240],[1500,262],[1700,250],[2110,276]],5);
const canalIdx=new SegIndex(60);canalIdx.add(CANAL);
const SERP=curveW([[318,478],[360,462],[410,458],[452,468],[480,484]],4);
const lakeIdx=new SegIndex(40);lakeIdx.add(SERP);
const STJ=curveW([[575,615],[612,606],[650,604]],4);lakeIdx.add(STJ);
// parks (map-space ellipses): kept few, so the green that's there means something
const PARKS=[{x:398,y:470,rx:126,ry:66,name:'Hyde Park'},{x:612,y:608,rx:52,ry:18},{x:712,y:1010,rx:70,ry:34},{x:1128,y:388,rx:16,ry:10}];
const mapEll=(m,p,pad=0)=>((m.x-p.x)/(p.rx+pad))**2+((m.y-p.y)/(p.ry+pad))**2<1;
const inParkM=(m,pad=0)=>PARKS.some(p=>mapEll(m,p,pad));
const inParkW=(x,z,pad=0)=>inParkM(gm(x,z),pad);
const DOCK=[[1335,1000],[1555,1000],[1555,1022],[1335,1022]];// royal dock beside the airfield runway
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
const isRiverW=(x,z,pad=0)=>riverIdx.near(x,z,RIVER_W/2+pad+1).d<RIVER_W/2+pad;
const isWaterW=(x,z,pad=0)=>isRiverW(x,z,pad)||canalIdx.near(x,z,6+pad).d<5+pad||lakeIdx.near(x,z,12+pad).d<10+pad||inPoly(gm(x,z),DOCK);
function riverAngleAt(mx,my){const w=m2w(mx,my),s=riverIdx.near(w.x,w.z,400).s;return Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]);}
// central London: stone and stucco blocks; the City and Canary Wharf: towers; elsewhere: terraces
function zoneOf(m){
 if(Math.hypot((m.x-1270)/1.25,m.y-480)<120)return 'city';
 if(Math.hypot((m.x-1715)/1.1,m.y-865)<75)return 'wharf';
 if(Math.hypot((m.x-860)/2.3,(m.y-520)/1.25)<200)return 'central';
 if(m.x>1440&&m.x<1700&&m.y>560&&m.y<700)return 'docks';
 return 'inner';
}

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

// ---------- the eleven places ----------
function buildWembley(g){
 const bowl=new THREE.LatheGeometry([new THREE.Vector2(58,0),new THREE.Vector2(58,3),new THREE.Vector2(70,9),new THREE.Vector2(92,27),new THREE.Vector2(98,30),new THREE.Vector2(98,0)],64);
 g.add(mesh(bowl,flatMat('#ece9e4'),0,0,0,1.22,1,1));
 const seats=new THREE.LatheGeometry([new THREE.Vector2(61,3.2),new THREE.Vector2(70,9.4),new THREE.Vector2(91,26.6)],64);
 g.add(mesh(seats,flatMat('#c8202e',{side:THREE.DoubleSide}),0,.4,0,1.22,1,1));
 g.add(mesh(new THREE.CylinderGeometry(58,58,1,64),flatMat('#4c8a46'),0,.6,0,1.22,1,1));
 // the crowd on the pitch and the stage
 {const n=900,im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshStandardMaterial({roughness:.8}),n),mm=new THREE.Matrix4(),c=new THREE.Color();
  for(let i=0;i<n;i++){let x,z;do{x=rr(-66,50);z=rr(-52,52);}while((x/70)**2+(z/56)**2>1);mm.makeTranslation(x,2,z);im.setMatrixAt(i,mm);im.setColorAt(i,c.set(pick(['#ffffff','#ff7ab6','#ffd56b','#7fd4e8','#c9a0ff','#f4f4f4'])));}g.add(im);}
 bx(g,DARK,-58,0,0,22,5,56);bx(g,flatMat('#2a2433'),-70,5,0,4,24,60);
 bx(g,glow('#ff4fb0',2.2),-67.8,9,-18,.6,14,20);bx(g,glow('#4fe3ff',2.2),-67.8,9,18,.6,14,20);
 // roof over the stands
 const roof=new THREE.LatheGeometry([new THREE.Vector2(72,34),new THREE.Vector2(100,31)],64);
 g.add(mesh(roof,flatMat('#f4f2ee',{side:THREE.DoubleSide,roughness:.6}),0,0,0,1.22,1,1));
 const ring=new THREE.Mesh(new THREE.TorusGeometry(100,2.4,8,96),WHITE);ring.rotation.x=Math.PI/2;ring.scale.set(1.22,1,1);ring.position.y=31;g.add(ring);
 // the arch, leaning back over the north stand
 const pts=[];for(let i=0;i<=40;i++){const t=i/40*2-1;pts.push(new THREE.Vector3(t*142,0,0).add(new THREE.Vector3(0,(1-t*t)*150,0)));}
 const arch=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,3.2,10),NIGHT?glow('#f4f0ff',1.2):WHITE);arch.rotation.x=-.42;arch.position.y=8;g.add(arch);
 for(const x of [-142,142])bx(g,STONE,x,0,0,10,8,10);
 // forecourt steps and the name
 for(let i=0;i<3;i++)bx(g,STONE,0,0,108+i*4,80-i*8,3-i,4);
 text(g,'WEMBLEY',7,flatMat('#c8202e'),0,4,118,0,.8);
}
function buildAbbey(g){
 // white stucco Georgian villa behind black railings
 boxWin(g,'stone','#fbfaf6','#d8d4cc',0,0,-6,62,22,30);
 g.add(mesh(GEO.hip,SLATE,0,22,-6,64,6,32));
 boxWin(g,'stone','#fbfaf6','#d8d4cc',36,0,-2,18,15,22);
 for(let i=0;i<3;i++)bx(g,STONE,0,0,10+i*2.5,18-i*3,3-i,2.5);
 columns(g,WHITE,-6,6,11,3,10,2,1.2);bx(g,WHITE,0,13,11,16,2,6);
 bx(g,BLACK,0,0,20,72,3.6,.5);
 bx(g,flatMat('#cfc8b9'),-22,0,8,22,.4,18);// little car park
 bx(g,flatMat('#22252e'),-26,0,8,5,3,9);bx(g,flatMat('#9aa3ad'),-18,0,8,5,3,9);
 text(g,'ABBEY ROW STUDIOS',3.4,BLACK,0,16.4,8.6,0,.4);
 // fans' graffiti wall
 bx(g,WHITE,34,0,18,30,5,1.2);
 for(let i=0;i<14;i++)bx(g,flatMat(pick(['#e2558f','#2f8ce0','#f2c14e','#3fa36b','#c23fd1','#ff7a4a'])),22+rnd()*24,1+rnd()*3,18.7,rr(1.5,4),rr(.4,1),.3);
}
function buildCamden(g){
 // a row of loud shopfronts with giant signs, the club at the end, the lock and market behind
 const cols=['#e2558f','#7a4fd6','#2fb3a6','#f2c14e','#d63c3c','#2f8ce0'];
 for(let i=0;i<5;i++){const x=-58+i*20;boxWin(g,'brick',cols[i],'#5f6872',x,0,6,19,16,22);g.add(mesh(GEO.gable,SLATE,x,16,6,22,6,19,Math.PI/2));bx(g,flatMat('#1d1d22'),x,0,17.3,17,4,.6);}
 // giant boot, star and lightbulb over the doors
 bx(g,BLACK,-58,9,19.5,4,6,3);bx(g,BLACK,-56,9,22,8,2.4,6);
 const st=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?2.6:6,a=i*Math.PI/5-Math.PI/2;i?st.lineTo(Math.cos(a)*r,-Math.sin(a)*r):st.moveTo(Math.cos(a)*r,-Math.sin(a)*r);}
 g.add(mesh(new THREE.ExtrudeGeometry(st,{depth:1.5,bevelEnabled:false}),glow('#ffd24a',1.4),-38,11,18));
 g.add(mesh(GEO.sphere,glow('#fff3b0',1.6),-18,11.5,19,3,3.6,3));
 // Velour: black brick, a neon sign and a queue
 boxWin(g,'brick','#3a2f44','#26202e',46,0,2,36,20,30);
 const neon=glow('#ff3fd0',3),neon2=glow('#4fe3ff',3);
 text(g,'THE VAULTS',6.5,neon,46,8,17.2,0,1,46.9);bx(g,neon2,46,19,17.3,36,.6,.4);bx(g,neon,64.2,19,2,.4,.6,30);
 bx(g,flatMat('#b3123f'),46,0,24,10,.3,12);
 for(let i=0;i<6;i++){g.add(mesh(GEO.cyl8,GOLD,40,1.6,20+i*2.4,.35,3.2,.35));}
 for(let i=0;i<9;i++)person(g,36-i*3.2,26+rnd()*2,pick(['#1d1d22','#e2558f','#7a4fd6','#f4f4f4','#2f8ce0']));
 // market stalls with striped awnings
 for(let i=0;i<10;i++){const x=-60+(i%5)*16,z=-24-Math.floor(i/5)*14;bx(g,flatMat('#6b4a2a'),x,0,z,10,3,6);const aw=pick(['#e2558f','#f2c14e','#2f8ce0','#3fa36b','#d63c3c']);g.add(mesh(GEO.gable,flatMat(aw),x,4.2,z,12,3,8,Math.PI/2));}
 bx(g,flatMat('#e8e0cf'),10,0,-26,26,.3,30);
}
function buildMayfair(g){
 // red brick and stone with a slate mansard, a copper corner dome and a rooftop pool
 const brick=wallMat('brick','#b8664c'),stone=flatMat('#efe7d8');
 boxWin(g,'brick','#b8664c','#5f6872',0,0,0,84,32,40);
 bx(g,stone,0,0,20.4,84,5,.8);bx(g,stone,0,31,0,86,1.6,42);
 g.add(mesh(GEO.mansard,SLATE,0,32.6,0,84,8,40));
 for(let i=0;i<8;i++){const x=-36+i*10.3;bx(g,flatMat('#f4efe6'),x,34,13,4,4,3);}
 boxWin(g,'brick','#b8664c','#5f6872',-48,0,8,14,34,24);
 g.add(mesh(new THREE.CylinderGeometry(8,8,6,24),stone,-48,37,8));g.add(mesh(GEO.dome,COPPER,-48,40,8,8,10,8));g.add(mesh(GEO.cyl8,GOLD,-48,52,8,.5,6,.5));
 // pool deck on the roof's east end
 bx(g,flatMat('#d9cfbd'),22,40,0,30,.6,20);
 bx(g,new THREE.MeshStandardMaterial({color:'#3fc3e6',roughness:.08,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.2:.12}),22,40.4,0,22,.6,10);
 for(let i=0;i<4;i++)bx(g,WHITE,13+i*6,40.6,8,2.4,.8,4);
 // canopy, doorman, flags, and a Rolls and a cab at the kerb
 bx(g,GOLD,0,8,26,22,1,10);for(const x of [-10,10])g.add(mesh(GEO.cyl8,GOLD,x,4,30,.4,8,.4));
 bx(g,flatMat('#7a1f2b'),0,0,30,8,.3,16);person(g,6,30,'#1d3a5f');
 for(const x of [-30,-14,14,30]){g.add(mesh(GEO.cyl8,WHITE,x,40,22,.3,16,.3));bx(g,flatMat(x<0?UK_BLUE:'#7a1f2b'),x+3,44,22,6,4,.3);}
 bx(g,flatMat('#2a2f3a',{metalness:.4,roughness:.3}),-18,0,38,12,4,5.6);bx(g,BLACK,18,0,38,10,4.4,5);
 text(g,'THE MAYFAIR GRAND',3.4,GOLD,0,9.2,31.2,0,.4);
}
function buildLFW(g){
 // a stone quadrangle off the Strand; the catwalk runs down the courtyard between the front-row benches
 const w='#efe8d8',r='#cfc6b4';
 boxWin(g,'stone',w,r,0,0,-34,110,22,16);// north wing
 boxWin(g,'stone',w,r,0,0,34,110,18,16);// river wing
 boxWin(g,'stone',w,r,-50,0,0,14,20,52);boxWin(g,'stone',w,r,50,0,0,14,20,52);
 for(const z of [-34,34])g.add(mesh(GEO.mansard,SLATE,0,z<0?22:18,z,110,4,16));
 g.add(mesh(new THREE.CylinderGeometry(7,7,6,20),STONE,0,18,34));g.add(mesh(GEO.dome,LEAD,0,24,34,7,7,7));
 columns(g,WHITE,-14,14,42.4,0,16,6,1.2);
 bx(g,flatMat('#e3dccb'),0,0,0,86,.4,52);// courtyard
 bx(g,BLACK,0,.4,2,7,1.2,46);// catwalk
 for(const x of [-9,9])for(let k=0;k<2;k++)bx(g,WHITE,x+(x<0?-k*3:k*3),.4,2,2,1.4+k*.8,44);
 for(let i=0;i<10;i++){person(g,-12-((i%2)*3),-18+i*4,pick(['#1d1d22','#f4f4f4','#c43252']));person(g,12+((i%2)*3),-16+i*4,pick(['#1d1d22','#f4f4f4','#d8a028']));}
 person(g,0,-10,'#f4f4f4');
 // lights over the runway and photographers at the end
 for(let i=0;i<5;i++){bx(g,DARK,0,16,-18+i*9,30,.6,.6);for(const x of [-12,12])bx(g,lamp('#fff2c8',4),x,15,-18+i*9,2,1,1.5);}
 for(let i=0;i<6;i++)person(g,-8+i*3.2,27,'#2b2b33');
 // white show tent in the corner and flags
 g.add(mesh(GEO.gable,flatMat('#fbfaf6'),-30,0,-14,18,10,20));bx(g,flatMat('#fbfaf6'),-30,0,-14,18,4,20);
 for(const x of [-40,40]){g.add(mesh(GEO.cyl8,WHITE,x,30,-34,.3,18,.3));bx(g,flatMat('#111'),x+3,35,-34,6,4,.3);}
 text(g,'LONDON FASHION WEEK',3.6,BLACK,0,10,42.6,0,.4);
}
function buildOldBailey(g){
 boxWin(g,'stone','#efe7d6','#cfc6b4',0,0,0,84,22,52);
 bx(g,STONE,0,22,0,86,2,54);g.add(mesh(GEO.mansard,SLATE,0,24,0,80,5,48));
 columns(g,WHITE,-14,14,27,4,14,6,1.4);bx(g,STONE,0,18,27,34,4,6);g.add(mesh(GEO.gable,STONE,0,22,27,34,8,6));
 for(let i=0;i<3;i++)bx(g,STONE,0,0,30+i*2.5,26-i*3,3-i,2.5);
 // drum, dome and Lady Justice in gold with her sword and scales
 g.add(mesh(new THREE.CylinderGeometry(13,13,12,24),STONE,0,30,-2));
 columns(g,WHITE,-1,1,-2,0,0,0);
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;g.add(mesh(GEO.cyl8,WHITE,Math.cos(a)*13.4,30,-2+Math.sin(a)*13.4,.7,12,.7));}
 g.add(mesh(GEO.dome,COPPER,0,36,-2,13,14,13));g.add(mesh(new THREE.CylinderGeometry(2.4,3,6,12),STONE,0,52,-2));
 const J=new THREE.Group();J.position.set(0,55,-2);
 J.add(mesh(new THREE.ConeGeometry(2.2,8,10),GOLD,0,4,0));J.add(mesh(GEO.sphere,GOLD,0,9,0,1.2,1.3,1.2));
 J.add(mesh(GEO.boxg,GOLD,0,7,0,9,.6,.6));J.add(mesh(GEO.boxg,GOLD,4.3,9.6,0,.4,6,.4));
 for(const z of [-.01]){J.add(mesh(GEO.cyl8,GOLD,-4.3,5.6,z,.12,3,.12));J.add(mesh(GEO.cyl8,GOLD,-4.3,4,z,1.6,.3,1.6));}
 J.rotation.y=-.5;g.add(J);
 text(g,'THE OLD BAILEY',3,BLACK,0,13.5,30.4,0,.4);
}
function buildYard(g){
 // white stone and glass, the turning sign out front and the blue lamp
 boxWin(g,'stone','#f2efe8','#c9cfd8',0,0,-8,74,26,36);
 boxWin(g,'glass','#cfe0f2','#c9cfd8',0,0,12,58,10,6);
 bx(g,flatMat('#e9e5dc'),0,26,-8,76,1.4,38);
 const sign=new THREE.Group();sign.position.set(-24,0,26);
 sign.add(mesh(GEO.cyl8,flatMat('#9aa3b2'),0,4,0,.5,8,.5));
 const tri=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.2,5,3),flatMat('#d8dde4',{metalness:.7,roughness:.25}));tri.position.y=10.5;tri.rotation.y=.4;sign.add(tri);
 g.add(sign);
 text(g,'SCOTLAND YARD',3.2,flatMat('#1d3a7a'),14,16,9.2,0,.4);
 g.add(mesh(GEO.cyl8,DARK,8,4,24,.4,8,.4));bx(g,glow('#3b6fff',2.2),8,8,24,2,2,2);
 // marked cars in the yard: white with blue and yellow check
 const chk=canvasTex(64,16,(c)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?'#1e48c8':'#f7d117';c.fillRect(i*8,0,8,8);c.fillStyle=i%2?'#f7d117':'#1e48c8';c.fillRect(i*8,8,8,8);}},false);
 const side=new THREE.MeshStandardMaterial({map:chk,roughness:.5}),wht=flatMat('#f8f8fb');
 for(let i=0;i<4;i++){const x=-28+i*13;const car=new THREE.Mesh(GEO.boxg,[side,side,wht,wht,side,side]);car.position.set(x,1.7,34);car.scale.set(6,3.4,11);g.add(car);bx(g,flatMat('#1d2333'),x,3.4,35,5.4,2,6);bx(g,glow(i%2?'#3b7bff':'#ff3b3b',3),x,5.4,35,4.6,.8,1.4);}
}
function buildBattersea(g){
 // the label lives in the old brick power station: four white chimneys, glass halls on the riverside
 const brick='#9b5a42';
 boxWin(g,'brick',brick,'#7f4a37',0,0,0,92,34,68,6,5);
 boxWin(g,'brick',brick,'#7f4a37',0,0,0,44,48,72,6,5);
 for(const [x,z] of [[-46,-34],[46,-34],[-46,34],[46,34]]){
  bx(g,flatMat('#8a4d38'),x,0,z,12,46,12);
  g.add(mesh(new THREE.CylinderGeometry(4.4,5.6,62,24),WHITE,x,46+31,z));
  for(const y of [56,100])g.add(mesh(new THREE.CylinderGeometry(5.6,5.6,1.4,24),flatMat('#d8d2c6'),x,y,z));
  if(NIGHT)g.add(mesh(new THREE.CylinderGeometry(4.6,4.6,2,24),glow('#ff9ac2',1.4),x,108,z));
 }
 boxWin(g,'glass','#d8e6ef','#cfd6dc',0,0,48,80,10,18);
 // the peach on the riverside facade
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.9:.12}));peach.position.set(0,58,30);peach.scale.set(10,9.5,10);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(4,68,30);leaf.scale.set(5,1.4,2.6);leaf.rotation.z=.5;g.add(leaf);
 text(g,'UNIVERSAL RECORDS',5.4,glow('#ff5f9e',2),0,24,36.4,0,.6,63.9);
}
function buildBacklot(g){
 const cream=flatMat('#ece3d0'),roof=flatMat('#c9c0ac');
 [[-50,-30],[0,-30],[50,-30],[-50,30]].forEach(([x,z],i)=>{bx(g,cream,x,0,z,40,22,46);const r=new THREE.Mesh(new THREE.CylinderGeometry(20,20,46,24,1,false,0,Math.PI),roof);r.rotation.z=Math.PI/2;r.rotation.y=Math.PI/2;r.position.set(x,22,z);r.scale.set(1,1,.45);g.add(r);
  text(g,String(i+1),11,flatMat('#2f6f9e'),x,4,z+23.2,0,.5);});
 // a London street set: a terrace front, a phone box and a bus
 for(let i=0;i<5;i++){const x=-8+i*12;boxWin(g,'brick',pick(['#b5654a','#c9a878','#efe9de']),'#5f6872',x,0,22,11,14,4);}
 bx(g,BUSRED,28,0,40,4,8,4);bx(g,flatMat('#dfe9f2'),28,3,42.1,3,4,.2);
 bx(g,BUSRED,6,0,42,26,11,7);bx(g,flatMat('#2d3440'),6,3.4,45.6,24,2.4,.2);bx(g,flatMat('#2d3440'),6,7.6,45.6,24,2.4,.2);
 // gantry crane and the gate
 for(const x of [70,96])g.add(mesh(GEO.boxg,flatMat('#e0a020'),x,20,10,2,40,2));bx(g,flatMat('#e0a020'),83,38,10,30,3,3);
 bx(g,cream,-30,0,72,6,18,6);bx(g,cream,30,0,72,6,18,6);bx(g,flatMat('#2f6f9e'),0,18,72,70,6,6);
 text(g,'THAMESIDE STUDIOS',4.2,WHITE,0,18.8,75.2,0,.4,58);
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
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-30,0,-48,70,14,22);bx(g,WHITE,-30,14,-48,74,2,26);
 const h=new THREE.Mesh(new THREE.CylinderGeometry(22,22,44,24,1,false,0,Math.PI),flatMat('#c9ced8'));h.rotation.z=Math.PI/2;h.rotation.y=Math.PI/2;h.position.set(52,0,-46);g.add(h);
 text(g,'HEATHROW',5,flatMat('#5872a8'),-30,6,-36.8,0,.5,64);
 g.add(mesh(GEO.cyl,WHITE,-82,16,-40,4,32,4));g.add(mesh(new THREE.CylinderGeometry(8,6,7,12),flatMat('#4b7396',{roughness:.2,metalness:.4}),-82,35,-40));g.add(mesh(new THREE.CylinderGeometry(9,9,1.5,12),WHITE,-82,39,-40));
}
function buildYacht(g){
 const hull=new THREE.Shape();hull.moveTo(-34,-9);hull.lineTo(22,-9);hull.quadraticCurveTo(40,-6,46,0);hull.quadraticCurveTo(40,6,22,9);hull.lineTo(-34,9);hull.lineTo(-34,-9);
 const h=new THREE.ExtrudeGeometry(hull,{depth:7,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2});h.rotateX(-Math.PI/2);
 g.add(mesh(h,WHITE,0,-1,0));bx(g,flatMat('#1f3550'),5,4,0,74,1.6,18.6);
 const deck=(x,y,w,d,hh)=>{const s=new THREE.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2-6,-d/2);s.quadraticCurveTo(w/2,0,w/2-6,d/2);s.lineTo(-w/2,d/2);const e=new THREE.ExtrudeGeometry(s,{depth:hh,bevelEnabled:false});e.rotateX(-Math.PI/2);g.add(mesh(e,WHITE,x,y,0));bx(g,flatMat('#1f3550'),x+1,y+hh*.35,0,w-8,hh*.45,d+.4);};
 deck(-2,6,52,15,5);deck(-6,11,36,12,4.4);deck(-10,15.4,20,9,3.6);
 g.add(mesh(GEO.cyl8,WHITE,-8,22,0,.6,6,.6));bx(g,flatMat('#7fd4e8',{roughness:.1}),-24,6.1,0,8,.4,8);
}

// ---------- the sights that make it London ----------
function buildParliament(g){
 const sand='#dcc596',m=flatMat(sand),win=wallMat('stone',sand);
 boxWin(g,'stone',sand,'#5f6872',0,0,0,140,20,26,4,4.4);
 g.add(mesh(GEO.mansard,SLATE,0,20,0,140,6,26));
 for(let i=0;i<=14;i++){const x=-70+i*10;pinnacle(g,m,x,20,13.4,9,.7);pinnacle(g,m,x,20,-13.4,9,.7);}
 // central lantern
 g.add(mesh(new THREE.CylinderGeometry(6,7,20,8),m,0,36,0));g.add(mesh(new THREE.ConeGeometry(6,16,8),m,0,54,0));
 // Victoria Tower at the south end
 boxWin(g,'stone',sand,'#5f6872',-74,0,0,22,82,22,4,4.4);
 for(const [x,z] of [[-84,-10],[-64,-10],[-84,10],[-64,10]])pinnacle(g,m,x,82,z,12,1.4);
 g.add(mesh(GEO.hip,flatMat('#4a5560'),-74,82,0,22,8,22));
 g.add(mesh(GEO.cyl8,WHITE,-74,98,0,.3,16,.3));bx(g,flatMat(UK_RED),-71,102,0,6,4,.3);
 // the clock tower at the north end, by the bridge
 const T=new THREE.Group();T.position.set(80,0,6);
 boxWin(T,'stone',sand,'#5f6872',0,0,0,12,62,12,3,4);
 bx(T,m,0,62,0,14,14,14);
 for(const [nx,nz,ry] of [[0,7.1,0],[7.1,0,Math.PI/2]]){const face=mesh(new THREE.CylinderGeometry(4.8,4.8,.6,24),new THREE.MeshStandardMaterial({color:'#fbf6e6',emissive:new THREE.Color('#ffe6a0'),emissiveIntensity:NIGHT?1.6:.05}),nx,69,nz);face.rotation.x=Math.PI/2;face.rotation.z=ry;T.add(face);
  const hand=mesh(GEO.boxg,BLACK,nx*1.02,69.6,nz*1.02,ry?.2:.6,3.6,ry?.6:.2);T.add(hand);}
 bx(T,m,0,76,0,13,6,13);for(const [x,z] of [[-6,-6],[6,-6],[-6,6],[6,6]])pinnacle(T,GOLD,x,76,z,8,.6);
 T.add(mesh(GEO.hip,flatMat('#3f4a54'),0,82,0,13,22,13));T.add(mesh(GEO.cyl8,GOLD,0,106,0,.4,6,.4));
 g.add(T);
 // terrace on the river side
 bx(g,STONE,0,0,18,150,2,8);
}
function buildEye(g){
 // facing the camera across the river
 const W=new THREE.Group();W.position.set(0,0,0);
 const R=54,hub=R+6;
 const rim=new THREE.Mesh(new THREE.TorusGeometry(R,1.2,8,96),NIGHT?glow('#6ab8ff',1.4):WHITE);rim.position.y=hub;W.add(rim);
 const rim2=rim.clone();rim2.position.z=-3;W.add(rim2);
 for(let i=0;i<32;i++){const a=i/32*Math.PI*2;const sp=new THREE.Mesh(GEO.boxg,flatMat('#dfe3e8'));sp.scale.set(.25,R,.25);sp.position.set(Math.cos(a)*R/2,hub+Math.sin(a)*R/2,-1.5);sp.rotation.z=a-Math.PI/2;W.add(sp);
  const pod=new THREE.Mesh(new THREE.CapsuleGeometry(1.6,3,4,8),NIGHT?glow('#c9e6ff',1):flatMat('#eef4f8',{roughness:.2,metalness:.3}));pod.rotation.x=Math.PI/2;pod.position.set(Math.cos(a)*(R+2.2),hub+Math.sin(a)*(R+2.2),-1.5);W.add(pod);}
 W.add(mesh(GEO.cyl,flatMat('#c9ced8'),0,hub,-1.5,3,8,3).rotateX(Math.PI/2));
 for(const s of [-1,1]){const leg=new THREE.Mesh(GEO.boxg,WHITE);leg.scale.set(1.6,hub*1.05,1.6);leg.position.set(s*0,hub/2,-1.5-s*14);leg.rotation.x=s*.24;W.add(leg);}
 W.rotation.y=YAW;g.add(W);
 bx(g,flatMat('#d9d3c7'),0,0,0,30,1,40);
}
function buildStPauls(g){
 boxWin(g,'stone','#ece4d2','#c9c0ac',0,0,0,110,22,30);// nave
 boxWin(g,'stone','#ece4d2','#c9c0ac',10,0,0,30,22,74);// transepts
 g.add(mesh(GEO.gable,LEAD,0,22,0,30,8,110,Math.PI/2));g.add(mesh(GEO.gable,LEAD,10,22,0,30,8,74));
 // west front: portico and twin towers
 columns(g,WHITE,-62,-62,0,0,0,0);
 for(const z of [-11,11]){boxWin(g,'stone','#ece4d2','#c9c0ac',-50,22,z,10,20,10);g.add(mesh(new THREE.CylinderGeometry(3.6,4.4,10,12),STONE,-50,47,z));g.add(mesh(GEO.dome,LEAD,-50,52,z,3.6,6,3.6));pinnacle(g,GOLD,-50,57,z,4,.4);}
 bx(g,STONE,-58,0,0,8,24,26);g.add(mesh(GEO.gable,STONE,-58,24,0,26,8,8,Math.PI/2));
 // drum ringed with columns, the great dome, lantern and gold cross
 g.add(mesh(new THREE.CylinderGeometry(20,20,16,32),STONE,10,30,0));
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;g.add(mesh(GEO.cyl8,WHITE,10+Math.cos(a)*20.6,30,Math.sin(a)*20.6,.8,14,.8));}
 g.add(mesh(new THREE.CylinderGeometry(18,18,6,32),STONE,10,41,0));
 g.add(mesh(GEO.dome,LEAD,10,44,0,18,22,18));
 g.add(mesh(new THREE.CylinderGeometry(3,3.6,9,12),STONE,10,70,0));g.add(mesh(GEO.sphere,GOLD,10,76.5,0,1.6,1.6,1.6));
 bx(g,GOLD,10,77.5,0,.6,6,.6);bx(g,GOLD,10,80.5,0,3,.6,.6);
}
function buildShard(g){
 // eight leaning glass shards that don't quite meet at the top
 const glass=wallMat('glass','#dfeaf2');
 const body=new THREE.CylinderGeometry(4,30,200,8,12,false);
 const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*30/5/TILE*1.5,uv.getY(i)*200/4.4/TILE);
 g.add(mesh(body,glass,0,100,0));
 for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/8;const sh=mesh(new THREE.ConeGeometry(2.6,26,3),flatMat('#cfe0ea',{metalness:.5,roughness:.2}),Math.cos(a)*2.4,206,Math.sin(a)*2.4);sh.rotation.z=Math.cos(a)*.08;sh.rotation.x=Math.sin(a)*.08;g.add(sh);}
 if(NIGHT)g.add(mesh(new THREE.CylinderGeometry(3.4,4.2,12,8),glow('#cfe6ff',1.6),0,196,0));
 bx(g,flatMat('#d6d9dd'),0,0,0,70,6,60);
}
function buildGherkin(g){
 const prof=[];for(let i=0;i<=24;i++){const t=i/24;const r=Math.sin(Math.min(1,t*1.08)*Math.PI*.92)*18+(t<.1?4:0);prof.push(new THREE.Vector2(Math.max(.5,i===24?0:r),t*120));}
 const tex=canvasTex(256,256,(c,w)=>{c.fillStyle='#5f8fae';c.fillRect(0,0,w,w);for(let k=-8;k<16;k++){c.fillStyle='#24384f';c.save();c.translate(k*32,0);c.rotate(.5);c.fillRect(0,-50,12,500);c.restore();}c.fillStyle='rgba(255,255,255,.18)';for(let y=0;y<w;y+=8)c.fillRect(0,y,w,1);});
 tex.repeat.set(3,6);
 const m=new THREE.MeshStandardMaterial({map:tex,roughness:.25,metalness:.35,envMap:ENV,envMapIntensity:.3,emissive:new THREE.Color(NIGHT?'#ffd99a':'#000'),emissiveIntensity:NIGHT?.25:0});
 g.add(mesh(new THREE.LatheGeometry(prof,32),m,0,0,0));
}
function buildWalkie(g){
 // top-heavy curved tower with a sky garden
 const geo=new THREE.CylinderGeometry(1,1,1,4,10).rotateY(Math.PI/4);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)+.5;const k=1+.55*t*t;p.setX(i,p.getX(i)*k*26);p.setZ(i,p.getZ(i)*20);p.setY(i,t*130);}geo.computeVertexNormals();
 const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*6,uv.getY(i)*3.6);
 g.add(mesh(geo,wallMat('glass','#d4e2ea'),0,0,0));g.add(mesh(GEO.dome,flatMat('#8fbf7a',{roughness:.3}),0,130,0,24,8,16));
}
function buildCheese(g){
 const s=new THREE.Shape();s.moveTo(-18,0);s.lineTo(18,0);s.lineTo(18,8);s.lineTo(-18,150);s.closePath();
 const geo=new THREE.ExtrudeGeometry(s,{depth:30,bevelEnabled:false});geo.translate(0,0,-15);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 g.add(mesh(geo,wallMat('glass','#c9dbe6'),0,0,0,1,1,1,Math.PI/2));
}
function buildTowerBridge(g){
 // two stone towers on piers, the high walkways and the blue suspension chains, deck across the river
 const L=RIVER_W/2.6+14;
 bx(g,flatMat('#6a6f78'),0,0,0,L*2,3.4,18);// deck
 bx(g,flatMat('#9fb8d6'),0,3.4,9.4,L*2,2.2,.8);bx(g,flatMat('#9fb8d6'),0,3.4,-9.4,L*2,2.2,.8);
 for(const s of [-1,1]){const T=new THREE.Group();T.position.set(s*L*.42,0,0);
  bx(T,STONE,0,-2,0,22,4,26);// pier
  boxWin(T,'stone','#d9d0bd','#6b7580',0,0,0,16,58,20,3,4);
  for(const [x,z] of [[-8,-10],[8,-10],[-8,10],[8,10]]){T.add(mesh(new THREE.CylinderGeometry(2.4,2.4,64,12),flatMat('#d9d0bd'),x,32,z));T.add(mesh(new THREE.ConeGeometry(3,8,12),SLATE,x,68,z));}
  T.add(mesh(GEO.hip,SLATE,0,58,0,16,14,20));T.add(mesh(GEO.cyl8,GOLD,0,74,0,.4,4,.4));
  g.add(T);
  // chains down to the banks
  const pts=[new THREE.Vector3(s*L*.42,52,0),new THREE.Vector3(s*L*.7,30,0),new THREE.Vector3(s*L*1.02,10,0)];
  for(const z of [-9,9]){const c=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),20,1.1,6),flatMat('#6f9ccc'));c.position.z=z;g.add(c);}
 }
 // high walkways
 for(const z of [-6,6])bx(g,flatMat('#7fa6d0'),0,50,z,L*.84-16,4,4);
 if(NIGHT)for(const s of [-1,1])g.add(mesh(new THREE.CylinderGeometry(7,1,60,12,1,true),new THREE.MeshBasicMaterial({color:'#ffe6b0',transparent:true,opacity:.12,depthWrite:false,blending:THREE.AdditiveBlending}),s*L*.42,30,14));
}
function buildTower(g){
 // the White Tower inside its curtain walls, on a green moat
 bx(g,flatMat('#9fbf74'),0,0,0,96,.4,88);
 const wall=flatMat('#d8cfbb');
 for(const [x,z,w,d] of [[0,-38,80,4],[0,38,80,4],[-38,0,4,80],[38,0,4,80]])bx(g,wall,x,0,z,w,8,d);
 for(const [x,z] of [[-38,-38],[38,-38],[-38,38],[38,38],[0,38],[0,-38],[-38,0],[38,0]]){g.add(mesh(new THREE.CylinderGeometry(4.6,4.6,11,12),wall,x,5.5,z));}
 bx(g,flatMat('#cfc6b2'),0,0,0,70,.4,70);
 boxWin(g,'stone','#efeadc','#a9adb3',0,0,0,30,24,26,4,4.4);
 for(const [x,z] of [[-15,-13],[15,-13],[-15,13],[15,13]]){g.add(mesh(new THREE.CylinderGeometry(2.6,2.6,30,12),flatMat('#efeadc'),x,15,z));g.add(mesh(GEO.dome,LEAD,x,30,z,2.8,4,2.8));pinnacle(g,GOLD,x,33,z,3,.25);}
 g.add(mesh(GEO.cyl8,WHITE,0,30,0,.3,12,.3));bx(g,flatMat(UK_RED),3,33,0,6,4,.3);
}
function buildPalace(g){
 boxWin(g,'stone','#eee8da','#cfc6b4',0,0,0,120,22,30);
 boxWin(g,'stone','#eee8da','#cfc6b4',-54,0,-26,12,22,28);boxWin(g,'stone','#eee8da','#cfc6b4',54,0,-26,12,22,28);
 columns(g,WHITE,-16,16,15.4,4,16,6,1.2);bx(g,STONE,0,20,16,36,2,4);g.add(mesh(GEO.gable,STONE,0,22,16,36,6,4));
 bx(g,flatMat('#c43252'),0,9,16.4,10,.4,2);// balcony drape
 g.add(mesh(GEO.cyl8,WHITE,0,30,0,.4,16,.4));bx(g,flatMat(UK_RED),4,35,0,8,5,.3);
 bx(g,flatMat('#d9cfbd'),0,0,30,130,.4,30);// forecourt
 for(let i=0;i<=26;i++)bx(g,BLACK,-65+i*5,0,44,.5,4,.5);bx(g,GOLD,0,3.6,44,130,.4,.6);
 for(const x of [-30,30])for(let k=0;k<2;k++){bx(g,flatMat('#2a2a2a'),x+k*4,0,47,2,4,2);bx(g,flatMat(UK_RED),x+k*4,4,47,2.4,3,2.4);g.add(mesh(GEO.cyl8,BLACK,x+k*4,8,47,1,3,1));}
 // Victoria Memorial in front, gold on white
 g.add(mesh(new THREE.CylinderGeometry(16,18,3,32),WHITE,0,1.5,70));g.add(mesh(new THREE.CylinderGeometry(6,8,18,8),WHITE,0,12,70));
 g.add(mesh(GEO.sphere,GOLD,0,23,70,2.4,3,2.4));const wg=mesh(GEO.boxg,GOLD,0,25,70,8,.6,1.6);g.add(wg);
}
function buildTrafalgar(g){
 bx(g,flatMat('#ddd5c4'),0,0,0,70,.5,50);
 for(const x of [-18,18]){g.add(mesh(new THREE.CylinderGeometry(7,7,1.6,24),STONE,x,.8,8));g.add(mesh(new THREE.CylinderGeometry(6,6,1.8,24),flatMat('#6fb8d6',{roughness:.1}),x,1,8));g.add(mesh(GEO.cyl8,WHITE,x,3,8,.6,5,.6));}
 bx(g,STONE,0,0,0,10,8,10);g.add(mesh(new THREE.CylinderGeometry(2.4,2.8,64,16),flatMat('#d8cfba'),0,40,0));
 bx(g,STONE,0,72,0,5,3,5);g.add(mesh(GEO.cyl8,flatMat('#5b5e60'),0,77,0,1.1,6,1.1));g.add(mesh(GEO.sphere,flatMat('#5b5e60'),0,81,0,1,1,1));
 for(const [x,z] of [[-8,-8],[8,-8],[-8,8],[8,8]])bx(g,flatMat('#3f4448'),x,0,z,3,3,6);
 // the gallery on the north side
 boxWin(g,'stone','#eee6d4','#cfc6b4',0,0,-36,90,16,16);columns(g,WHITE,-10,10,-27,2,12,6,1);g.add(mesh(GEO.gable,STONE,0,14,-27,24,6,4));
 g.add(mesh(new THREE.CylinderGeometry(5,5,4,16),STONE,0,16,-36));g.add(mesh(GEO.dome,LEAD,0,20,-36,5,6,5));
}
function buildPiccadilly(g){
 // the curved corner of lit screens over the circus, and the winged archer on his fountain
 const seg=10;for(let i=0;i<seg;i++){const a0=-.15+i*.17;const x=Math.cos(a0)*40-40,z=-Math.sin(a0)*40;boxWin(g,'stone','#e9e2d2','#cfc6b4',x,0,z,9,26,14).rotation.y=a0;}
 const scr=canvasTex(512,128,(c,w,h)=>{const cols=['#ff3b6b','#3bb2ff','#ffd23b','#7a4fd6','#23d18b','#ff8a3b','#e6e6e6'];let x=0;while(x<w){const ww=rr(40,110);c.fillStyle=pick(cols);c.fillRect(x,0,ww,h);c.fillStyle='rgba(255,255,255,.75)';c.font='bold 30px sans-serif';c.fillText(pick(['POP','LIVE','NEW','★','TOUR','#1']),x+8,h/2+10);x+=ww+3;}},false);
 const sm=new THREE.MeshStandardMaterial({map:scr,emissive:new THREE.Color('#ffffff'),emissiveMap:scr,emissiveIntensity:NIGHT?1.4:.5,side:THREE.DoubleSide});
 const curve=new THREE.CylinderGeometry(41,41,12,24,1,true,Math.PI/2-.2,1.7);
 g.add(mesh(curve,sm,-40,10,0));
 g.add(mesh(new THREE.CylinderGeometry(4,5,3,16),STONE,-8,1.5,26));g.add(mesh(GEO.cyl8,flatMat('#3f5a52'),-8,5,26,.5,5,.5));g.add(mesh(GEO.sphere,flatMat('#3f5a52'),-8,8.4,26,.8,.8,.8));
}
function buildBTTower(g){
 g.add(mesh(new THREE.CylinderGeometry(6,7,110,24),flatMat('#dfe3e6'),0,55,0));
 for(let i=0;i<6;i++)g.add(mesh(new THREE.CylinderGeometry(8,8,4,24),flatMat('#9aa3ad'),0,82+i*7,0));
 g.add(mesh(new THREE.CylinderGeometry(7,7,3,24),NIGHT?glow('#8fd3ff',1.6):flatMat('#3c4552'),0,124,0));
 g.add(mesh(new THREE.CylinderGeometry(3,5,16,16),flatMat('#dfe3e6'),0,134,0));g.add(mesh(GEO.cyl8,flatMat('#c9ced3'),0,148,0,.4,14,.4));
 bx(g,flatMat('#c9c4bb'),0,0,0,26,8,26);
}
function buildStPancras(g){
 // red-brick gothic: the hotel front, a clock tower and the train shed's arched roof behind
 boxWin(g,'brick','#b0533c','#5f6872',0,0,10,110,22,18,4,4.4);
 g.add(mesh(GEO.mansard,SLATE,0,22,10,110,7,18));
 for(let i=0;i<8;i++)pinnacle(g,flatMat('#c9b9a0'),-50+i*14,22,19,7,.6);
 boxWin(g,'brick','#b0533c','#5f6872',-52,0,10,14,56,14,3,4);g.add(mesh(GEO.hip,SLATE,-52,56,10,14,22,14));
 const face=mesh(new THREE.CylinderGeometry(3.6,3.6,.6,20),new THREE.MeshStandardMaterial({color:'#fbf6e6',emissive:new THREE.Color('#ffe6a0'),emissiveIntensity:NIGHT?1.4:0}),-52,46,17.2);face.rotation.x=Math.PI/2;g.add(face);
 const shed=new THREE.Mesh(new THREE.CylinderGeometry(30,30,100,24,1,false,0,Math.PI),flatMat('#8fa3b4',{metalness:.4,roughness:.35}));shed.rotation.z=Math.PI/2;shed.rotation.y=Math.PI/2;shed.position.set(10,0,-50);shed.scale.set(1,1,.5);
 shed.rotation.set(Math.PI/2,0,0);shed.rotation.order='YXZ';
 const sh=new THREE.Mesh(new THREE.CylinderGeometry(28,28,90,24,1,false,-Math.PI/2,Math.PI),flatMat('#8fa3b4',{metalness:.4,roughness:.35}));sh.rotation.x=Math.PI/2;sh.scale.set(1,1,.55);sh.position.set(10,0,-44);
 const shg=new THREE.Group();shg.add(sh);g.add(shg);
}
function buildCanary(g){
 // One Canada Square with its pyramid cap, and its neighbours
 boxWin(g,'glass','#c9d3db','#aab3ba',0,0,0,26,170,26,5,4.4);
 g.add(mesh(GEO.hip,flatMat('#cfd6dc',{metalness:.7,roughness:.25}),0,170,0,26,18,26));
 if(NIGHT)g.add(mesh(GEO.sphere,glow('#ff3b3b',3),0,189,0,1,1,1));
 boxWin(g,'glass','#b7cfe0','#aab3ba',-34,0,22,24,120,22,5,4.4);boxWin(g,'glass','#cde0ea','#aab3ba',34,0,22,24,124,22,5,4.4);
 boxWin(g,'glass','#d6e2ea','#aab3ba',-30,0,-30,22,90,20,5,4.4);boxWin(g,'glass','#bcd2df','#aab3ba',36,0,-28,20,104,24,5,4.4);
 bx(g,flatMat('#d9d6cf'),0,0,0,110,.5,100);
 bx(g,flatMat('#6fb8d6',{roughness:.1}),0,.5,48,90,.4,6);
}
function buildO2(g){
 g.add(mesh(GEO.dome,flatMat('#f3f1ec',{roughness:.6}),0,0,0,60,20,60));
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const mast=mesh(GEO.cyl8,flatMat('#f2c14e'),Math.cos(a)*44,24,Math.sin(a)*44,1,40,1);mast.rotation.z=Math.cos(a)*.18;mast.rotation.x=-Math.sin(a)*.18;g.add(mast);}
 if(NIGHT)g.add(mesh(new THREE.TorusGeometry(58,1,6,64),glow('#8f6bff',1.4),0,4,0).rotateX(Math.PI/2));
}

// ---------- roads ----------
// main roads in map space; side streets are traced later
const MAJOR=[
 {w:17,pts:[[-90,282],[150,302],[380,362],[600,350],[800,343],[1000,333],[1200,322],[1400,335],[1650,350],[2110,330]]},
 {w:17,pts:[[-90,395],[250,394],[520,412],[700,424],[860,432],[1000,442],[1070,470],[1150,492],[1240,470],[1330,452],[1450,440],[1650,450],[2110,430]]},
 {w:15,pts:[[522,412],[470,340],[400,265],[340,205],[300,80],[270,-60]]},
 {w:15,pts:[[528,410],[538,470],[545,535]]},
 {w:14,pts:[[545,535],[660,522],[770,482],[860,432]]},
 {w:13,pts:[[700,424],[738,456],[772,480],[795,512],[858,548]]},
 {w:16,pts:[[556,592],[700,580],[858,548]]},
 {w:16,pts:[[858,548],[800,595],[748,630],[790,700],[830,770],[900,870],[950,1000],[1000,1260]]},
 {w:14,pts:[[858,548],[960,536],[1060,526],[1110,503],[1150,492]]},
 {w:15,pts:[[905,540],[915,612],[930,700],[960,800],[1040,880]]},
 {w:15,pts:[[1060,526],[1072,600],[1085,700],[1078,800],[1040,880]]},
 {w:15,pts:[[1238,472],[1226,600],[1222,700],[1210,800],[1160,900],[1100,1050],[1080,1260]]},
 {w:16,pts:[[1450,440],[1442,560],[1436,640],[1428,710],[1420,760],[1400,850],[1330,940],[1250,1050],[1200,1260]]},
 {w:14,pts:[[560,620],[580,700],[600,790],[612,900],[600,1050],[580,1260]]},
 {w:14,pts:[[250,560],[255,690],[262,800],[300,900],[340,1000],[360,1260]]},
 {w:14,pts:[[-90,540],[200,545],[400,548],[545,535]]},
 {w:13,pts:[[800,343],[830,270],[900,226],[880,120],[900,-60]]},
 {w:15,pts:[[-90,1092],[300,1112],[500,1062],[700,1062],[900,1060],[1100,1040],[1250,1060],[1290,1150],[1350,1260]]},
 {w:13,pts:[[600,790],[450,960],[300,1112]]},
 {w:15,pts:[[1442,560],[1600,600],[1800,640],[2110,620]]},
 {w:13,pts:[[1600,600],[1650,700],[1688,790]]},
 {w:13,pts:[[1330,452],[1350,330],[1380,200],[1400,-60]]},
 {w:13,pts:[[1000,333],[1110,240],[1150,-60]]},
 {w:13,pts:[[1040,880],[1200,950],[1330,940]]},
 {w:13,pts:[[1650,1100],[1850,1052],[1980,1000],[2110,980]]},
 {w:13,pts:[[1650,350],[1700,200],[1750,-60]]},
 {w:13,pts:[[1800,640],[1850,500],[1900,330],[1950,100],[1970,-60]]},
 {w:13,pts:[[-90,880],[100,860],[262,800]]},
 {w:13,pts:[[-90,170],[100,175],[150,302]]},
 {w:13,pts:[[1960,800],[1990,700],[2110,640]]},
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
const RAILS=[curveW([[925,265],[905,150],[885,-60]],4),curveW([[905,718],[835,800],[770,905],[600,965],[420,1004],[200,1094],[-90,1172]],4),curveW([[1238,712],[1300,760],[1420,800],[1600,830]],4)];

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
 const hp=PARKS[0];g.save();mapEllipse(g,hp);g.clip();
 for(const path of [[[hp.x-hp.rx,hp.y-30],[hp.x-40,hp.y-10],[hp.x+30,hp.y-40],[hp.x+hp.rx,hp.y-50]],[[hp.x-60,hp.y+hp.ry],[hp.x-20,hp.y+20],[hp.x+70,hp.y+10],[hp.x+hp.rx,hp.y+40]],[[hp.x+80,hp.y-hp.ry],[hp.x+95,hp.y+hp.ry]]])strokeW(g,curveW(path,4),4,'#e9e1cc');
 g.restore();
}
function paintWater(){
 const g=groundCanvas.getContext('2d');
 // embankment walls, then the river with a lighter channel
 strokeW(g,RIVER,RIVER_W+7,'#bdb4a2');
 strokeW(g,RIVER,RIVER_W,'#4f8ea6');
 strokeW(g,RIVER,RIVER_W*.62,'#5a9bb2');
 strokeW(g,RIVER,RIVER_W*.22,'#66a7bd');
 for(let i=0;i<700;i++){const k=Math.floor(rnd()*(RIVER.length-1)),[x,z]=RIVER[k],[x2,z2]=RIVER[k+1],a=Math.atan2(z2-z,x2-x),o=rr(-.4,.4)*RIVER_W;g.save();g.translate(cx(x-Math.sin(a)*o),cz(z+Math.cos(a)*o));g.rotate(a);g.fillStyle=`rgba(255,255,255,${rr(.08,.25)})`;g.fillRect(0,0,rr(6,16)*cs,1.1*cs);g.restore();}
 strokeW(g,CANAL,13,'#bdb4a2');strokeW(g,CANAL,9,'#5d93a3');
 for(const l of [SERP,STJ]){strokeW(g,l,22,'#cfe0d6');strokeW(g,l,19,'#62a9c2');}
 g.fillStyle='#bdb4a2';mapPath(g,DOCK.map(([x,y],i)=>[x+(i==0||i==3?-3:3),y+(i<2?-2:2)]));g.fill();g.fillStyle='#4f8ea6';mapPath(g,DOCK);g.fill();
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
 const mall=MAJ[6];strokeW(g,mall.pts,mall.w,'#b9614f');strokeW(g,offsetLine(mall.pts,mall.w/2+5),3.5,'#e9e1cc');
 // Abbey Row's zebra crossing
 const sw=m2w(PLACES.studio[0],PLACES.studio[1]+34);const near=roadIdx.near(sw.x,sw.z,80);
 if(near.s){const {a,b}=near.s,ang=Math.atan2(b[1]-a[1],b[0]-a[0]);const t=.5,px=a[0]+(b[0]-a[0])*t,pz=a[1]+(b[1]-a[1])*t;g.save();g.translate(cx(px),cz(pz));g.rotate(ang);for(let k=-3;k<=3;k++){g.fillStyle='#fbfaf6';g.fillRect((k*2.4-.8)*cs,-5*cs,1.4*cs,10*cs);}g.restore();zebra={x:px,z:pz,a:ang};}
}
let zebra=null;
function paintPlots(){
 const g=groundCanvas.getContext('2d');
 for(const p of plots){g.save();g.translate(cx(p.cx),cz(p.cz));g.rotate(-p.ry);g.fillStyle='#e6e1d6';g.fillRect((-p.hx-3)*cs,(-p.hz-3)*cs,(p.hx*2+6)*cs,(p.hz*2+6)*cs);g.fillStyle=p.surface;g.fillRect(-p.hx*cs,-p.hz*cs,p.hx*2*cs,p.hz*2*cs);g.restore();}
 // the airfield runway beside the dock
 const j=LANDMARKS.jet.w;g.fillStyle='#4b4e57';g.fillRect(cx(j.x-310),cz(j.z+52),(470)*cs,30*cs);
 g.fillStyle='#f4f1ea';for(let x=j.x-290;x<j.x+140;x+=26)g.fillRect(cx(x),cz(j.z+66.2),14*cs,1.6*cs);
 for(let k=0;k<8;k++){g.fillRect(cx(j.x-306),cz(j.z+55+k*3.4),16*cs,1.6*cs);g.fillRect(cx(j.x+138),cz(j.z+55+k*3.4),16*cs,1.6*cs);}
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
      else terrace(bx_,bz_,a,w,d,m2.x<560&&m2.y<650);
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
  if(zone==='inner'){if(rnd()<.5)continue;const a=fieldAngle(x,z),w=rr(14,22),d=rr(10,12);if(rectFree(x,z,a,w+3,d+6)){occRect(x,z,a,w+3,d+6,5);terrace(x,z,a,w,d,m.x<560&&m.y<650);}continue;}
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
 for(const p of PARKS){const n=Math.round(p.rx*p.ry/70);for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());const m={x:p.x+Math.cos(a)*r*p.rx*.95,y:p.y+Math.sin(a)*r*p.ry*.95};const w=m2w(m.x,m.y);if(isWaterW(w.x,w.z,4))continue;if(rnd()<.35)continue;tree(w.x,w.z,rr(.85,1.2));}}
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
  if(Math.hypot(px-LANDMARKS.yacht.w.x,pz-LANDMARKS.yacht.w.z)<70)continue;
  if(i%3===2){for(let b=0;b<3;b++)obox(flatMat('#5a4a3a'),flatMat('#8a7a5a'),px-Math.cos(a)*b*16,pz-Math.sin(a)*b*16,a,14,2.4,6,-.6);obox(flatMat(UK_RED),WHITE,px+Math.cos(a)*14,pz+Math.sin(a)*14,a,8,4,5,-.6);}
  else{obox(WHITE,WHITE,px,pz,a,30,3,8,-.6);obox(wallMat('glass','#dfeaf0'),flatMat('#e9edf0'),px-Math.cos(a)*2,pz-Math.sin(a)*2,a,22,3.2,6.6,2.4);}}
 for(let i=0;i<12;i++){const k=Math.floor(rnd()*(CANAL.length-1)),[x,z]=CANAL[k],[x2,z2]=CANAL[k+1];if(!inFrameW(x,z,-20))continue;const a=Math.atan2(z2-z,x2-x);obox(flatMat(pick(['#2f6b4a','#7a1f2b','#1d3a5f','#c8a050'])),flatMat('#c9b48a'),x-Math.sin(a)*2.4,z+Math.cos(a)*2.4,a,16,2,3.2,-.3);}
}
function bridges(){
 // where main roads cross the river: a deck, stone piers, parapets
 for(const r of MAJ){if(r.embank)continue;const P=resample(r.pts,2);let run=[];
  const flushRun=()=>{if(run.length<4){run=[];return;}const [x0,z0]=run[0],[x1,z1]=run.at(-1),a=Math.atan2(z1-z0,x1-x0),L=Math.hypot(x1-x0,z1-z0)+12,mx=(x0+x1)/2,mz=(z0+z1)/2;
   if(r===TOWER_BRIDGE){run=[];return;}
   const deck=flatMat('#6a6d75'),side=flatMat('#d2cab9'),par=r===WESTMINSTER?flatMat('#5f8f6e'):flatMat('#e3ddd0');
   deck.isDeck=side.isDeck=true;obox(side,deck,mx,mz,a,L,1.6,r.w+6,.4);
   for(const s of [-1,1])obox(par,null,mx-Math.sin(a)*(r.w/2+2.6)*s,mz+Math.cos(a)*(r.w/2+2.6)*s,a,L,1.6,.9,2);
   for(let t=-L/2+L/6;t<L/2;t+=L/4)obox(flatMat('#cfc7b5'),flatMat('#cfc7b5'),mx+Math.cos(a)*t,mz+Math.sin(a)*t,a,4,1.2,r.w+7,-.8);
   if(NIGHT)for(let t=-L/2;t<=L/2;t+=10)for(const s of [-1,1])addGeo(glow('#ffd99a',3),GEO.sphere,M4(mx+Math.cos(a)*t-Math.sin(a)*(r.w/2+2.6)*s,6,mz+Math.sin(a)*t+Math.cos(a)*(r.w/2+2.6)*s,0,.8,.8,.8));
   run=[];};
  for(const [x,z] of P){if(isRiverW(x,z,4))run.push([x,z]);else flushRun();}flushRun();}
}
let TOWER_BRIDGE=null,WESTMINSTER=null;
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
 // the eleven places
 landmark('arena',150,115,buildWembley,{surface:'#d9d4cc',s:1.15});
 landmark('studio',46,30,buildAbbey,{surface:'#e0dbd0',s:1.35});
 landmark('club',72,40,buildCamden,{surface:'#cfc4b6',s:1.35});
 landmark('home',58,34,buildMayfair,{surface:'#ddd5c6',s:1.35});
 landmark('events',60,46,buildLFW,{surface:'#e3dccb',s:1.35,ry:rAt('events')});
 landmark('court',46,34,buildOldBailey,{surface:'#e3dccb',s:1.35});
 landmark('police',42,42,buildYard,{surface:'#cfd3da',s:1.3});
 landmark('label',62,62,buildBattersea,{surface:'#d8cfc0',s:1.45,ry:rAt('label')});
 landmark('backlot',105,84,buildBacklot,{surface:'#d9cfbd',s:1.15});
 landmark('jet',110,64,g=>{buildJet(g);buildAirfield(g);},{surface:'#c9cdbf',s:1.35});
 landmark('yacht',1,1,buildYacht,{ry:rAt('yacht')+Math.PI,y:0});
 // the sights
 const extra=(id,at,hx,hz,fn,o={})=>landmark(id,hx,hz,fn,{...o,at});
 const parlRy=-riverAngleAt(668,676);
 extra('parliament',[668,676],80,16,buildParliament,{surface:'#d9cfbd',s:1.25,ry:parlRy});
 extra('eye',[858,682],12,16,buildEye,{surface:'#d9d3c7',s:1.25});
 extra('stpauls',[1158,560],62,40,buildStPauls,{surface:'#e0d9c8',s:1.25});
 extra('shard',[1300,775],34,30,buildShard,{surface:'#d6d9dd',s:1});
 extra('gherkin',[1295,500],20,20,buildGherkin,{surface:'#d6d9dd',s:1});
 extra('walkie',[1222,560],22,18,buildWalkie,{surface:'#d6d9dd',s:1});
 extra('cheese',[1262,455],20,20,buildCheese,{surface:'#d6d9dd',s:1});
 extra('tower',[1372,606],48,44,buildTower,{surface:'#9fbf74',s:1.15});
 extra('palace',[490,598],66,40,buildPalace,{surface:'#d9cfbd',s:1.2});
 extra('trafalgar',[880,560],36,26,buildTrafalgar,{surface:'#ddd5c4',s:1.1});
 extra('piccadilly',[805,470],1,1,buildPiccadilly,{s:1.15,ry:-.4});
 extra('bttower',[718,385],13,13,buildBTTower,{surface:'#c9c4bb',s:1});
 extra('stpancras',[925,295],56,36,buildStPancras,{surface:'#d4ccbd',s:1.15});
 extra('canary',[1718,878],56,52,buildCanary,{surface:'#d9d6cf',s:1});
 extra('o2',[1990,905],62,62,buildO2,{surface:'#d9d6cf',s:1});
 // Tower Bridge across the river by the Tower
 {const at=[1432,700],a=riverAngleAt(at[0],at[1]);TOWER_BRIDGE=MAJ[12];WESTMINSTER=MAJ[7];
  const {grp}=placeGroup(at,buildTowerBridge,{s:1.3,ry:-(a+Math.PI/2)});EXTRAS.towerbridge={grp,w:m2w(...at)};}
 // at night the sights are floodlit
 if(NIGHT)for(const L of [...Object.values(LANDMARKS),...Object.values(EXTRAS)])L.grp.traverse(o=>{if(!o.isMesh)return;const fl=m=>{if(!m.isMeshStandardMaterial||m.emissiveMap||m.emissiveIntensity>0)return m;const c=m.clone();c.emissive=m.color.clone().lerp(new THREE.Color('#ffd9a0'),.35);c.emissiveIntensity=.2;return c;};o.material=Array.isArray(o.material)?o.material.map(fl):fl(o.material);});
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
 if(AO){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT)composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.55,.45,.86));
 composer.addPass(new OutputPass());
 composer.render();
 // metadata: each place's drawn box, the loops the app's cars drive, the runway
 const meta={pins:{},traffic:[],runway:null,carSheet:true};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 meta.traffic=trafficRoutes(groundMask(ground));
 const j=LANDMARKS.jet.w;meta.runway=[gm(j.x-290,j.z+67),gm(j.x+140,j.z+67)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
