// Poppywood city map renderer. Builds the city in three.js, renders it from a fixed 3/4 camera and
// writes the image plus metadata (pin heights, road paths) the app overlays animations on.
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
const PLACES={label:[989.4,458.4],arena:[1000,199.9],studio:[1294.9,687],club:[676.9,691.4],events:[1305.5,343.2],backlot:[1579.1,541.4],yacht:[632.3,1074.4],jet:[1657.6,966.3],police:[222.9,556],court:[502.2,506.6],home:[676.9,249.8],wellness:[1790,295],lantern:[965,885]};

// ---------- random ----------
let seed=20261110;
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
// ground affine, for speed
const g0=w2m(0,0,0),gx=w2m(1,0,0),gz=w2m(0,0,1);
const A={a:gx.x-g0.x,b:gz.x-g0.x,c:gx.y-g0.y,d:gz.y-g0.y,e:g0.x,f:g0.y};
const gm=(x,z)=>({x:A.a*x+A.b*z+A.e,y:A.c*x+A.d*z+A.f});

// world bounds: the frame on the ground, plus margin (tall things south of the frame poke into it)
const corners=[m2w(0,0),m2w(MW,0),m2w(0,MH),m2w(MW,MH)];
const WB={x0:Math.min(...corners.map(c=>c.x))-260,x1:Math.max(...corners.map(c=>c.x))+260,z0:Math.min(...corners.map(c=>c.z))-200,z1:Math.max(...corners.map(c=>c.z))+380};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;

// ---------- regions, in map space ----------
function coastY(x){const base=1004+16*Math.sin(x/115)+7*Math.sin(x/41+1);const t=smooth(1330,1500,x);return base*(1-t)+(1162+8*Math.sin(x/70))*t;}
const RIVER=[[862,1060],[848,960],[868,860],[838,760],[862,640],[828,540],[846,420],[806,310],[826,200],[790,90],[800,-40]];
const RIVER_W=40;
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function riverDist(m){let d=1e9;for(let i=0;i<RIVER.length-1;i++)d=Math.min(d,segDist(m.x,m.y,...RIVER[i],...RIVER[i+1]));return d;}
const HILLS=[[-60,-60],[600,-60],[585,30],[540,110],[470,170],[380,215],[270,262],[150,290],[-60,300]];
const HILLS2=[[1540,-60],[2100,-60],[2100,215],[1990,240],[1860,205],[1760,150],[1660,100],[1580,50]];
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
const PARKS=[{x:1135,y:560,rx:92,ry:58,name:'Peach Park'},{x:398,y:700,rx:78,ry:52},{x:1510,y:330,rx:60,ry:40}];
const inPark=(m,pad=0)=>PARKS.some(p=>((m.x-p.x)/(p.rx+pad))**2+((m.y-p.y)/(p.ry+pad))**2<1);
const isBay=(m,pad=0)=>m.y>coastY(m.x)-pad;
const isRiver=(m,pad=0)=>riverDist(m)<RIVER_W/2+pad&&m.y<coastY(m.x)+40;
const isWater=(m,pad=0)=>isBay(m,pad)||isRiver(m,pad);
const isHills=(m,pad=0)=>inPoly(m,HILLS)||inPoly(m,HILLS2)||(pad>0&&[[pad,0],[-pad,0],[0,pad],[0,-pad]].some(([dx,dy])=>inPoly({x:m.x+dx,y:m.y+dy},HILLS)));
const isBeach=m=>m.x>880&&m.x<1390&&m.y>coastY(m.x)-34&&!isBay(m);
// the coastal boulevard follows the shore
const BLVD=[];for(let x=-80;x<=1460;x+=20)BLVD.push([x,coastY(x)-52+(x>1300?(x-1300)*.05:0)]);
const nearBlvd=m=>{let d=1e9;for(let i=0;i<BLVD.length-1;i++)d=Math.min(d,segDist(m.x,m.y,...BLVD[i],...BLVD[i+1]));return d;};

// ---------- street grid, in world space ----------
const BX=120,BZ=104; // block pitch
const gridX=[],gridZ=[];
for(let x=Math.floor(WB.x0/BX)*BX;x<=WB.x1;x+=BX)gridX.push(x+30);
for(let z=Math.floor(WB.z0/BZ)*BZ;z<=WB.z1;z+=BZ)gridZ.push(z+10);
const avenue=i=>i%3===0;
// Places added after the city was laid out (the Linden Wellness Centre, the Lantern) take over a block, or half of one,
// without moving anything else: the generic city is still generated in full, so the seeded random stream runs the
// same, and whatever would have stood on these plots is simply not drawn.
const NEW_PLOTS=[];
const inNew=(x,z,pad=0)=>NEW_PLOTS.some(p=>x>p.x0-pad&&x<p.x1+pad&&z>p.z0-pad&&z<p.z1+pad);
const ROAD_W=14,AVE_W=22,SIDEWALK=5;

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

const hemi=new THREE.HemisphereLight(NIGHT?'#4a5f9e':'#c4ddff',NIGHT?'#1a1630':'#d0b496',NIGHT?0.55:0.62);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#9fb6ff':'#fff0da',NIGHT?0.55:3.0);
// light comes from the south-west: x<0, z>0
sun.position.set(-1300,2000,800);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);
scene.add(sun);

// ---------- textures ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;// window modules per texture
function windowTex(kind,lit){
 return canvasTex(512,512,(g,w,h)=>{
  const s=w/TILE;
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(lit){g.fillStyle='#000';g.fillRect(x,y,s,s);const on=rnd()<.42;if(on){g.fillStyle=pick(['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#cfe4ff']);if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);}continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#bfe3f3');gr.addColorStop(.55,'#5f9bc2');gr.addColorStop(1,'#3d6f99');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);
    g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else{
    g.fillStyle='#f4efe8';g.fillRect(x,y,s,s);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.6,y+s*.75);gr.addColorStop(0,'#a9cde2');gr.addColorStop(1,'#46698a');
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x+s*.18,y+s*.2,s*.64,s*.58);
    g.fillStyle=gr;g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);
    g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+s*.2,y+s*.72,s*.6,s*.06);
    if(kind==='shop'&&j===TILE-1){}
   }
  }
 });
}
const TEX={plain:windowTex('plain'),glass:windowTex('glass'),plainLit:NIGHT?windowTex('plain',true):null,glassLit:NIGHT?windowTex('glass',true):null};
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:glass?TEX.glass:TEX.plain,color:new THREE.Color(color),roughness:glass?.25:.85,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=glass?TEX.glassLit:TEX.plainLit;m.emissiveIntensity=glass?.75:.9;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){return new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.45,roughness:.5});}

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
function quad(b,p0,p1,p2,p3,n,u,v){// p0 bottom-left, p1 bottom-right, p2 top-right, p3 top-left
 b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);
 b.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);
}
// axis-aligned box: walls get window modules, the top gets the roof material
function box(wall,roof,cx,y0,cz,w,h,d,mw=5,mh=4.4){
 if(inNew(cx,cz,3))return;
 const x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2,y1=y0+h,W=bucket(wall),R=bucket(roof||wall);
 const U=a=>a/mw/TILE,V=a=>a/mh/TILE;
 quad(W,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],U(w),V(h));// south
 quad(W,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],U(d),V(h));// east
 quad(W,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],U(w),V(h));// north
 quad(W,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],U(d),V(h));// west
 quad(R,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],1,1);// top
}
function addGeo(mat,geo,matrix){
 if(matrix&&inNew(matrix.elements[12],matrix.elements[14],3))return;
 const g=geo.index?geo.toNonIndexed():geo.clone();if(matrix)g.applyMatrix4(matrix);
 const b=bucket(mat),p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;
 for(let i=0;i<p.length;i++){b.pos.push(p[i]);b.nor.push(n[i]);}
 for(let i=0;i<p.length/3;i++){b.uv.push(uv?uv[i*2]:0,uv?uv[i*2+1]:0);}
}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
function flush(){for(const b of buckets.values()){if(!b.pos.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));const m=new THREE.Mesh(g,b.mat);m.castShadow=m.receiveShadow=true;scene.add(m);}}

// shared shape geometry
const GEO={
 cyl:new THREE.CylinderGeometry(1,1,1,16),cyl8:new THREE.CylinderGeometry(1,1,1,8),
 gable:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,.5);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;})(),
 hip:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0),
 sphere:new THREE.SphereGeometry(1,24,16),dome:new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),
 boxg:new THREE.BoxGeometry(1,1,1),
};

// ---------- landmarks ----------
const LANDMARKS={};// id -> {group, hx, hz, plot}
const plots=[];// world rects kept clear of generic buildings
function landmark(id,hx,hz,build,opts={}){
 const m=PLACES[id],w=m2w(m[0],m[1]+(opts.dy||0));
 const S=opts.s||1.5;hx*=S;hz*=S;const grp=new THREE.Group();build(grp);grp.scale.setScalar(S);grp.position.set(w.x,0,w.z);if(opts.ry)grp.rotation.y=opts.ry;
 grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 scene.add(grp);
 const plot={x0:w.x-hx,x1:w.x+hx,z0:w.z-hz,z1:w.z+hz,id,surface:opts.surface||'#d9d3c7'};
 plots.push(plot);LANDMARKS[id]={grp,plot,w};
}
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 // per-face window repeat: faces px,nx,py,ny,pz,nz
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}

const WHITE=flatMat('#f6f2ea'),STONE=flatMat('#e9e0cf'),GOLD=flatMat('#f0c04e',{metalness:.25,roughness:.35}),DARK=flatMat('#3a3446'),GLASSD=flatMat('#4b7396',{roughness:.2,metalness:.4});

function buildArena(g){
 // oval bowl: lathe the stands, squash into an oval
 const prof=[[0,0],[62,0],[62,2],[70,4],[92,22],[96,26],[97,26],[97,0]].map(([r,y])=>new THREE.Vector2(r,y));
 const bowl=new THREE.LatheGeometry([new THREE.Vector2(60,0),new THREE.Vector2(60,3),new THREE.Vector2(72,8),new THREE.Vector2(94,26),new THREE.Vector2(100,28),new THREE.Vector2(100,0)],64);
 g.add(mesh(bowl,flatMat('#ece6f4'),0,0,0,1.25,1,1));
 // seat rings in color
 const seats=new THREE.LatheGeometry([new THREE.Vector2(63,3.2),new THREE.Vector2(72,8.4),new THREE.Vector2(93,25.6)],64);
 g.add(mesh(seats,flatMat('#7a4fd6',{side:THREE.DoubleSide}),0,.4,0,1.25,1,1));
 // pitch
 const pitch=mesh(new THREE.CylinderGeometry(60,60,1,64),flatMat('#3b3350'),0,.6,0,1.25,1,1);g.add(pitch);
 // the crowd on the floor
 {const n=900,im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshStandardMaterial({roughness:.8}),n),mm=new THREE.Matrix4(),c=new THREE.Color();
  for(let i=0;i<n;i++){let x,z;do{x=rr(-70,58);z=rr(-56,56);}while((x/72)**2+(z/58)**2>1);mm.makeTranslation(x,2,z);im.setMatrixAt(i,mm);im.setColorAt(i,c.set(pick(['#ffffff','#ff7ab6','#ffd56b','#7fd4e8','#c9a0ff','#f4f4f4'])));}g.add(im);}
 // stage at one end, with screens and truss
 bx(g,DARK,-62,0,0,22,5,58);bx(g,flatMat('#2a2433'),-74,5,0,4,24,62);
 bx(g,glow('#ff4fb0',2.2),-71.8,9,-18,.6,14,20);bx(g,glow('#7a4fd6',2.2),-71.8,9,18,.6,14,20);bx(g,glow('#4fe3ff',2),-71.8,12,0,.6,10,12);
 bx(g,flatMat('#cfd3da',{metalness:.5,roughness:.4}),-60,28,0,24,1.4,62);
 
 // roof ring with LED band
 const ring=new THREE.Mesh(new THREE.TorusGeometry(100,3.4,8,96),WHITE);ring.rotation.x=Math.PI/2;ring.scale.set(1.25,1,1);ring.position.y=30;g.add(ring);
 const led=new THREE.Mesh(new THREE.TorusGeometry(101.5,1.2,6,96),glow('#ff4fb0',2.5));led.rotation.x=Math.PI/2;led.scale.set(1.25,1,1);led.position.y=24;g.add(led);
 // light masts
 for(const [x,z] of [[-118,-72],[118,-72],[-118,72],[118,72]]){g.add(mesh(GEO.cyl8,WHITE,x,25,z,1.4,50,1.4));bx(g,flatMat('#fdfbe8',{emissive:new THREE.Color('#fff6c8'),emissiveIntensity:NIGHT?3:.3}),x,48,z,10,6,3);}
}
function buildGrandHall(g){
 bx(g,STONE,0,0,0,120,6,82);// podium
 for(let i=0;i<4;i++)bx(g,STONE,0,0,44+i*3,70-i*2,6-i*1.5,3);// steps
 bx(g,flatMat('#c43252'),0,0,58,14,.6,30);// red carpet
 boxWin(g,'plain','#f3ead8','#e2d8c4',0,6,-8,104,30,56);
 columns(g,WHITE,-46,46,24,6,26,10,2);
 bx(g,STONE,0,32,22,104,4,10);
 const ped=mesh(GEO.gable,STONE,0,36,22,104,22,10);g.add(ped);
 g.add(mesh(new THREE.CylinderGeometry(20,20,12,32),STONE,0,36,-8));
 g.add(mesh(GEO.dome,GOLD,0,48,-8,21,15,21));
 g.add(mesh(GEO.cyl8,GOLD,0,68,-8,1,8,1));
 for(const x of [-30,30]){g.add(mesh(GEO.cyl8,WHITE,x,6+14,62,.5,28,.5));bx(g,flatMat('#e2558f'),x+3.5,28,62,7,5,.4);}
 // searchlights
 for(const x of [-52,52]){bx(g,DARK,x,6,40,5,3,5);}
}
function buildPeach(g){
 const s=new THREE.Shape();const R=8,W=26;s.moveTo(-W+R,-W);s.lineTo(W-R,-W);s.quadraticCurveTo(W,-W,W,-W+R);s.lineTo(W,W-R);s.quadraticCurveTo(W,W,W-R,W);s.lineTo(-W+R,W);s.quadraticCurveTo(-W,W,-W,W-R);s.lineTo(-W,-W+R);s.quadraticCurveTo(-W,-W,-W+R,-W);
 // podium
 boxWin(g,'glass','#ffd9c9','#e9d6cc',0,0,0,92,16,80);
 bx(g,flatMat('#e2558f'),0,16,0,94,1.5,82);
 const body=new THREE.ExtrudeGeometry(s,{depth:150,bevelEnabled:false,curveSegments:6});body.rotateX(-Math.PI/2);
 const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 const t=new THREE.Mesh(body,[flatMat('#f1d6ca'),wallMat('glass','#ffe0d2')]);t.position.y=17.5;g.add(t);
 for(let i=1;i<=5;i++)bx(g,flatMat('#fbe9df'),0,17.5+i*25,0,54,1.4,54);
 bx(g,flatMat('#f1d6ca'),0,167,0,44,6,44);
 // the peach
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.8:.12}));peach.position.set(0,186,0);peach.scale.set(15,14,15);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(6,201,0);leaf.scale.set(8,2,4);leaf.rotation.z=.5;g.add(leaf);
 g.add(mesh(GEO.cyl8,flatMat('#6b4a2a'),1,199,0,.9,5,.9));
 // sign
 text(g,'UNIVERSAL RECORDS',6,glow('#ff5f9e',2),0,6,40.5,0,.8,71);
}
function buildCourt(g){
 bx(g,STONE,0,0,0,96,5,70);
 for(let i=0;i<3;i++)bx(g,STONE,0,0,37+i*3,50-i*3,5-i*1.6,3);
 boxWin(g,'plain','#efe4cf','#d7cbb3',0,5,-6,90,24,52);
 columns(g,WHITE,-24,24,24,5,20,6,1.8);
 bx(g,STONE,0,25,23,58,3,8);g.add(mesh(GEO.gable,STONE,0,28,23,58,14,8));
 // clock tower
 boxWin(g,'plain','#efe4cf','#d7cbb3',0,29,-8,20,30,20);
 bx(g,STONE,0,59,-8,23,3,23);
 g.add(mesh(new THREE.CylinderGeometry(5,5,1,24),WHITE,0,50,2.6,1,1,1).rotateX(Math.PI/2));
 g.add(mesh(GEO.hip,flatMat('#6f8a8e'),0,62,-8,24,18,24));
 g.add(mesh(GEO.cyl8,WHITE,-38,20,30,.5,40,.5));bx(g,flatMat('#3557a8'),-34,34,30,8,5,.4);
}
function buildPolice(g){
 boxWin(g,'plain','#f7f8fb','#c9cfd8',0,0,-6,80,26,50);
 bx(g,flatMat('#3557a8'),0,10,19.5,81,4,1);bx(g,flatMat('#3557a8'),40.2,10,-6,1,4,50);
 boxWin(g,'glass','#cfe0f2','#c9cfd8',-26,0,22,26,12,10);
 // helipad
 const pad=canvasTex(256,256,(c,w)=>{c.fillStyle='#3c4250';c.fillRect(0,0,w,w);c.strokeStyle='#f4d34a';c.lineWidth=10;c.beginPath();c.arc(w/2,w/2,w*.4,0,7);c.stroke();c.fillStyle='#fff';c.font='bold 150px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('H',w/2,w/2+8);},false);
 g.add(mesh(new THREE.CylinderGeometry(16,16,1,32),new THREE.MeshStandardMaterial({map:pad,roughness:.8}),10,26.6,-8));
 g.add(mesh(GEO.cyl8,flatMat('#9aa3b2'),-30,36,-20,.6,20,.6));
 text(g,'POLICE',6,flatMat('#3557a8'),18,14.5,19.6,0,.6);
 // cruisers in the lot
 for(let i=0;i<5;i++){const x=-34+i*13,z=40;bx(g,flatMat('#f8f8fb'),x,0,z,6,3.4,11);bx(g,flatMat('#1d2333'),x,3.4,z+1,5.4,2.2,6);bx(g,glow(i%2?'#ff3b3b':'#3b7bff',3),x,5.6,z+1,4.6,.8,1.4);}
}
function buildClub(g){
 boxWin(g,'plain','#5c3c74','#3f2a52',0,0,0,74,22,54);
 bx(g,flatMat('#2a1d38'),0,22,0,76,2,56);
 const neon=glow('#ff3fd0',3),neon2=glow('#4fe3ff',3);
 bx(g,neon,0,21,27.6,74,1,.6);bx(g,neon,37.6,21,0,.6,1,54);bx(g,neon2,0,2.5,27.6,74,.6,.6);
 text(g,'NIGHTINGALE',9,neon,0,9,27.8,0,1.2,64.9);
 bx(g,flatMat('#b3123f'),0,0,40,12,.4,24);// carpet
 for(let i=0;i<6;i++){g.add(mesh(GEO.cyl8,GOLD,-8,1.8,30+i*4,.4,3.6,.4));g.add(mesh(GEO.cyl8,GOLD,8,1.8,30+i*4,.4,3.6,.4));}
 // rooftop lounge
 bx(g,flatMat('#7fd4e8',{roughness:.1}),-18,24,-8,22,.8,16);
 for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,flatMat('#ffd56b',{emissive:new THREE.Color('#ffd56b'),emissiveIntensity:NIGHT?2:.2}),14+i*5,25,-12,1.2,1.2,1.2));
 // searchlights
 const beamMat=new THREE.MeshBasicMaterial({color:'#e9d8ff',transparent:true,opacity:NIGHT?.22:.08,depthWrite:false,blending:THREE.AdditiveBlending});
 if(NIGHT)for(const [x,ang] of [[-28,.35],[28,-.35]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(9,1,160,16,1,true),beamMat);b.position.set(x,24+70,10);b.rotation.z=ang;b.rotation.x=-.2;b.castShadow=false;g.add(b);}
}
function buildStudio(g){
 boxWin(g,'glass','#d7e6f7','#cfd6e2',0,0,0,84,28,56);
 boxWin(g,'plain','#22304a','#2b3346',22,0,10,40,18,40);
 bx(g,flatMat('#f6f2ea'),-14,28,0,40,10,30);
 // gold star on the roof
 const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?7.5:18,a=i*Math.PI/5-Math.PI/2;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:4,bevelEnabled:true,bevelSize:1,bevelThickness:1}),new THREE.MeshStandardMaterial({color:'#ffd24a',metalness:.6,roughness:.25,emissive:new THREE.Color('#ffb81a'),emissiveIntensity:NIGHT?1.4:.2}));
 star.position.set(-14,58,0);g.add(star);g.add(mesh(GEO.cyl8,DARK,-14,43,-1,1,10,1));
 text(g,'CANYON SOUND',6,flatMat('#22304a'),-16,30,15.6,0,.8,54.2);
 // dish
 g.add(mesh(new THREE.SphereGeometry(7,16,8,0,Math.PI*2,0,1.1),WHITE,26,22,8).rotateX(-.9));
}
function buildBacklot(g){
 const cream=flatMat('#f1e7d2'),roof=flatMat('#cfc4ad');
 const stages=[[-50,-30],[0,-30],[50,-30],[-50,30],[0,30]];
 stages.forEach(([x,z],i)=>{bx(g,cream,x,0,z,40,22,46);const r=new THREE.Mesh(new THREE.CylinderGeometry(20,20,46,24,1,false,0,Math.PI),roof);r.rotation.z=Math.PI/2;r.rotation.y=Math.PI/2;r.position.set(x,22,z);r.scale.set(1,1,.45);g.add(r);
  text(g,String(i+1),11,flatMat('#c85a2e'),x,4,z+23.2,0,.5);});
 // water tower
 for(const [dx,dz] of [[-6,-6],[6,-6],[-6,6],[6,6]])g.add(mesh(GEO.cyl8,flatMat('#8a8f99'),52+dx,18,30+dz,.8,36,.8));
 g.add(mesh(new THREE.CylinderGeometry(12,12,18,24),flatMat('#e8e2d4'),52,44,30));
 g.add(mesh(new THREE.ConeGeometry(13,8,24),flatMat('#c85a2e'),52,57,30));
 text(g,'PW',8,flatMat('#c85a2e'),52,40,42.2,0,.5);
 // gate arch
 bx(g,cream,-30,0,72,6,18,6);bx(g,cream,30,0,72,6,18,6);bx(g,flatMat('#c85a2e'),0,18,72,70,6,6);
 text(g,'THE BACKLOT',4.2,WHITE,0,18.8,75.2,0,.4);
 // trailers
 for(let i=0;i<4;i++)bx(g,WHITE,96,0,-40+i*16,8,6,22);
}
function buildJet(g){
 const w=WHITE,trim=flatMat('#5872a8');
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(4,44,8,16),w);body.rotation.z=Math.PI/2;body.position.y=7;g.add(body);
 bx(g,trim,0,5.6,0,46,1,8.2);
 const wing=new THREE.Shape();wing.moveTo(-6,0);wing.lineTo(6,0);wing.lineTo(-4,26);wing.lineTo(-10,26);wing.lineTo(-6,0);
 for(const sgn of [1,-1]){const geo=new THREE.ExtrudeGeometry(wing,{depth:1,bevelEnabled:false});const m=new THREE.Mesh(geo,w);m.rotation.x=sgn*Math.PI/2;m.position.set(0,5.5,0);m.scale.set(1,1,1);g.add(m);}
 const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(10,0);fin.lineTo(6,14);fin.lineTo(1,14);
 const f=new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{depth:1,bevelEnabled:false}),trim);f.position.set(17,9,-.5);g.add(f);
 for(const sgn of [1,-1])g.add(mesh(GEO.cyl,flatMat('#c9ced8'),12,9,sgn*6,2.4,8,2.4).rotateZ(Math.PI/2));
 bx(g,flatMat('#c43252'),-12,0,14,4,.3,16);// carpet to the stairs
}
function buildAirfield(g){
 // terminal and hangar sit behind the jet
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-30,0,-48,70,14,22);
 bx(g,WHITE,-30,14,-48,74,2,26);
 const h=new THREE.Mesh(new THREE.CylinderGeometry(22,22,44,24,1,false,0,Math.PI),flatMat('#c9ced8'));h.rotation.z=Math.PI/2;h.rotation.y=Math.PI/2;h.position.set(52,0,-46);g.add(h);
 text(g,'POPPYWOOD INT\'L',5,flatMat('#5872a8'),-30,6,-36.8,0,.5,64);
 // control tower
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
function buildHome(g){
 bx(g,flatMat('#9bc76f'),0,0,0,112,.6,86);// lawn
 boxWin(g,'glass','#e7f1f7','#ece8e0',-12,.6,-14,58,13,30);
 boxWin(g,'plain','#fbfaf7','#ece8e0',4,13.6,-10,62,12,36);
 bx(g,flatMat('#f8f6f0'),4,25.6,-10,66,1.6,40);
 bx(g,flatMat('#d9cdb7'),-10,0,18,70,1,26);// terrace
 bx(g,new THREE.MeshStandardMaterial({color:'#3fc3e6',roughness:.08,metalness:.1,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.2:.12}),-10,.4,20,44,1,14);// pool
 for(let i=0;i<4;i++)bx(g,WHITE,-28+i*8,1,30,3,1,6);// loungers
 bx(g,flatMat('#cfc6b4'),44,0,8,14,.8,70);// driveway
 bx(g,flatMat('#2c3340'),44,0,-22,12,4,6);
 for(let i=0;i<10;i++)bx(g,flatMat('#4f8f3a'),-54+i*12,0,42,10,4,3);// hedge
}

// ---------- places that came later: they take a whole block (or its seaward half) of the generated city ----------
const LATE={};
function blockAt(mx,my){
 const w=m2w(mx,my),i=gridX.findIndex((x,k)=>x<=w.x&&gridX[k+1]>w.x),j=gridZ.findIndex((z,k)=>z<=w.z&&gridZ[k+1]>w.z);
 return {x0:gridX[i]+(avenue(i)?AVE_W:ROAD_W)/2+SIDEWALK+1,x1:gridX[i+1]-(avenue(i+1)?AVE_W:ROAD_W)/2-SIDEWALK-1,
  z0:gridZ[j]+(avenue(j)?AVE_W:ROAD_W)/2+SIDEWALK+1,z1:gridZ[j+1]-(avenue(j+1)?AVE_W:ROAD_W)/2-SIDEWALK-1};
}
function lateLandmark(id,build,{half,surface}){
 const b=blockAt(...PLACES[id]);if(half)b.z0=(b.z0+b.z1)/2+5;// the half that faces the camera and the sea
 const W=b.x1-b.x0,D=b.z1-b.z0,grp=new THREE.Group();build(grp,W,D);grp.position.set((b.x0+b.x1)/2,0,(b.z0+b.z1)/2);
 grp.traverse(o=>{if(o.isMesh&&!o.userData.noShadow){o.castShadow=o.receiveShadow=true;}});scene.add(grp);
 const plot={...b,id,surface};NEW_PLOTS.push(plot);LATE[id]={grp,plot,w:{x:grp.position.x,z:grp.position.z}};
}
function paintLate(){
 const g=groundCanvas.getContext('2d');
 for(const p of NEW_PLOTS){g.fillStyle='#ece6d9';worldRect(g,p.x0-3,p.z0-3,p.x1+3,p.z1+3);g.fillStyle=p.surface;worldRect(g,p.x0,p.z0,p.x1,p.z1);}
 // the Linden: stone paths from the gate to the doors and round the tree
 const L=LATE.wellness;if(L){const {x,z}=L.w,p=L.plot;g.fillStyle='#e4dccb';worldRect(g,x-4,z+8,x+4,p.z1);worldRect(g,x-30,z+4,x+26,z+11);
  g.beginPath();g.arc(cx(x-6),cz(z+16),14*cs,0,Math.PI*2);g.fill();g.fillStyle='#d8ccb4';worldRect(g,x+30,p.z1-14,p.x1,p.z1);}
 // the Lantern: a brick-paved yard out front
 const N=LATE.lantern;if(N){const p=N.plot;g.fillStyle='#c79a7a';worldRect(g,p.x0+2,p.z1-17,p.x1-2,p.z1-1);g.fillStyle='rgba(120,60,40,.18)';
  for(let x=p.x0+2;x<p.x1-2;x+=3)worldRect(g,x,p.z1-17,x+.4,p.z1-1);}
}
// The Linden Wellness Centre: a low white clinic with a planted roof, a residential wing, and a courtyard round an old linden tree.
function buildWellness(g,W,D){
 const wall='#f1efe6',wood=flatMat('#b88a5e'),green=flatMat('#8fb27a'),hedge=flatMat('#4f8f3a'),stone=flatMat('#ddd3c0');
 const back=-D/2+12;
 // the main house: two storeys along the back, timber fins on its face
 boxWin(g,'glass',wall,'#9dbb83',-6,0,back,W*.66,13,22);
 for(let i=0;i<14;i++)bx(g,wood,-6-W*.33+2+i*(W*.66-4)/13,0,back+11.2,.7,13,.7);
 bx(g,green,-6,13,back,W*.66-2,.8,20);// planted roof
 for(let i=0;i<9;i++)g.add(mesh(GEO.sphere,flatMat(i%2?'#7aa363':'#9cc27f'),-6-W*.28+i*W*.07,14,back+(i%3-1)*5,2.2,1.3,2.2));
 // the residential wing down the east side, quieter, behind its own hedge
 boxWin(g,'plain','#e9dcc6','#a7c08c',W/2-12,0,4,20,9,D*.5);
 bx(g,green,W/2-12,9,4,18,.6,D*.5-2);
 bx(g,hedge,W/2-23.5,0,4,1.6,3.2,D*.5);
 // courtyard: the linden in a stone circle, with a bench round it
 const tx=-6,tz=back+28;
 g.add(mesh(GEO.cyl,stone,tx,.5,tz,9,1,9));
 g.add(mesh(GEO.cyl,flatMat('#7a5a3a'),tx,6,tz,1.4,12,1.4));
 for(const [dx,dy,dz,r] of [[0,15,0,9],[-5,13,3,6.5],[5,13.5,-2,6.5],[2,18,2,6],[-3,17.5,-3,5.5]])g.add(mesh(new THREE.IcosahedronGeometry(1,1),flatMat('#78a957',{flatShading:true}),tx+dx,dy,tz+dz,r,r*.85,r));
 // the pergola over the training mats, to the west
 const px=-W/2+12,pz=tz+2;
 for(const [dx,dz] of [[-7,-8],[7,-8],[-7,8],[7,8]])bx(g,wood,px+dx,0,pz+dz,1,7,1);
 for(let i=0;i<7;i++)bx(g,wood,px-8+i*2.7,7,pz,.8,.6,18);
 bx(g,flatMat('#6d8aa0'),px-3,0,pz,5,.5,12);bx(g,flatMat('#7e9db1'),px+3,0,pz,5,.5,12);
 // olive trees in pots along the front
 for(const x of [-W/2+6,-14,10]){g.add(mesh(GEO.cyl8,flatMat('#c98f63'),x,1.2,D/2-6,1.8,2.4,1.8));g.add(mesh(GEO.sphere,flatMat('#8da86a'),x,5,D/2-6,3,2.6,3));}
 // the front wall with the gate gap, and the name on it
 const wallM=flatMat('#e8e1d2');
 bx(g,wallM,-W/4-3,0,D/2-1.2,W/2-10,4,2);bx(g,wallM,W/4+3,0,D/2-1.2,W/2-10,4,2);
 bx(g,hedge,-W/4-3,4,D/2-1.2,W/2-10,1.2,1.6);
 text(g,'THE LINDEN',2.6,flatMat('#2f5a44'),W/4+3,.9,D/2-.1,0,.4,W/2-14);
 // lamps by the gate, warm at night
 for(const x of [-5,5]){bx(g,DARK,x,0,D/2-1.2,.5,5,.5);g.add(mesh(GEO.sphere,glow('#ffe1a6',1.2),x,5.4,D/2-1.2,.8,.8,.8));}
}
// The Lantern: an old brick print shop by the boardwalk, with a saw-tooth roof, string lights over the yard and a paper lantern over the door.
function buildLantern(g,W,D){
 const brick=flatMat('#9e4f37'),trim=flatMat('#2d2622'),bw=Math.min(46,W-16),bd=D-20,bz=-D/2+bd/2+1;
 bx(g,brick,0,0,bz,bw,12,bd);
 bx(g,flatMat('#6b3524'),0,12,bz,bw+1,.8,bd+1);
 // saw-tooth roof: the north lights that the printers worked under
 const tooth=new THREE.Shape();tooth.moveTo(0,0);tooth.lineTo(1,0);tooth.lineTo(0,1);tooth.lineTo(0,0);
 const tg=new THREE.ExtrudeGeometry(tooth,{depth:1,bevelEnabled:false});tg.rotateY(-Math.PI/2);
 const n=4,tw=bd/n;for(let i=0;i<n;i++){const o=new THREE.Mesh(tg,flatMat('#8a817a'));o.scale.set(bw-2,4.2,tw);o.position.set((bw-2)/2,12.8,bz-bd/2+i*tw);g.add(o);
  bx(g,flatMat('#9fc2d6',{roughness:.2,metalness:.3}),0,12.8,bz-bd/2+i*tw+.15,bw-3,3.9,.3);}
 // shopfront: dark frame, big lit windows, a door with the lantern over it
 bx(g,trim,0,0,bz+bd/2+.3,bw-4,9,.6);
 for(const x of [-bw/2+8,bw/2-8])bx(g,glow('#ffc978',.9),x,1.4,bz+bd/2+.7,bw/2-12,6,.3);
 bx(g,flatMat('#5c2f22'),0,0,bz+bd/2+.7,5,7,.4);
 bx(g,trim,0,9.4,bz+bd/2+1.4,bw-2,2.6,2.8);// sign board
 text(g,'THE LANTERN',1.9,glow('#ffb347',2.4),0,9.7,bz+bd/2+2.85,0,.3,bw-8);
 bx(g,trim,0,7.5,bz+bd/2+2.4,.4,.4,4);
 g.add(mesh(GEO.sphere,glow('#ff9a3c',2.2),0,6.1,bz+bd/2+4.2,1.5,1.9,1.5));// the paper lantern
 // ghost sign of the old print shop, on the side that faces the street
 bx(g,flatMat('#b9785c'),bw/2+.15,4,bz,.2,5,bd*.7);
 // the yard: string lights between poles, mismatched chairs round little tables
 const yz=D/2-9,poles=[[-W/2+3,yz-7],[W/2-3,yz-7],[-W/2+3,D/2-2],[W/2-3,D/2-2]];
 for(const [x,z] of poles)bx(g,flatMat('#3a3028'),x,0,z,.5,8,.5);
 const bulb=glow('#ffd58a',2);
 for(const [[ax,az],[bx_,bz_]] of [[poles[0],poles[3]],[poles[1],poles[2]],[poles[0],poles[1]]])for(let k=1;k<12;k++){const t=k/12;g.add(mesh(GEO.sphere,bulb,ax+(bx_-ax)*t,8-Math.sin(t*Math.PI)*2.2,az+(bz_-az)*t,.45,.45,.45));}
 const chairs=['#d9822b','#3f7f8c','#e8d9b8','#a8483a','#6b8e4e'];
 [[-14,yz-2],[-4,yz+2],[8,yz-1],[17,yz+2]].forEach(([x,z],i)=>{g.add(mesh(GEO.cyl8,flatMat('#4a3b30'),x,1.6,z,1.6,.4,1.6));g.add(mesh(GEO.cyl8,flatMat('#4a3b30'),x,.8,z,.25,1.6,.25));
  for(const [dx,dz] of [[-2.6,0],[2.6,0]])bx(g,flatMat(chairs[(i+(dx>0?2:0))%5]),x+dx,0,z+dz,1.4,1.2,1.4);});
 // the chalkboard by the door
 bx(g,flatMat('#2c3a33'),5.5,0,bz+bd/2+3,2.4,3.4,.4);
}

// ---------- trees ----------
const trees=[],palms=[];
function tree(x,z,s=1,y=0,dry=false){trees.push({x,z,s,y,dry,gone:inNew(x,z,6)});}
function palm(x,z,s=1,y=0){palms.push({x,z,s,y,gone:inNew(x,z,6)});}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const cols=['#5d9e45','#6fae4c','#4f8f3d','#7cb850','#88b94f','#5a9a52','#9cc35b'];
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),trees.length),trunk=new THREE.InstancedMesh(trunkG,flatMat('#7a5a3a'),trees.length);
 const m=new THREE.Matrix4(),c=new THREE.Color();
 trees.forEach((t,i)=>{const s=t.s*rr(5,7.5)*(t.gone?1e-4:1);m.compose(new THREE.Vector3(t.x,t.y+s*1.2+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.85,1.1),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(t.dry?pick(['#6f8a45','#7d9150','#62803f','#8a9a58']):pick(cols)).offsetHSL(0,0,rr(-.04,.04)));m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(i,m);});
 // palm: tall trunk + drooping fronds
 const fronds=[];for(let i=0;i<7;i++){const f=new THREE.ConeGeometry(.9,7,4);f.translate(0,3.5,0);f.rotateZ(-1.9);f.rotateY(i*Math.PI*2/7);f.scale(1,.5,1);fronds.push(f.toNonIndexed());}
 const frondG=mergeGeometries(fronds);
 const pc=new THREE.InstancedMesh(frondG,new THREE.MeshStandardMaterial({color:'#4f9a3c',roughness:.8,flatShading:true}),palms.length),pt=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.55,1,6),flatMat('#9c7a52'),palms.length);
 palms.forEach((p,i)=>{const h=p.s*rr(14,20)*(p.gone?1e-4:1),k=p.gone?1e-4:1;m.compose(new THREE.Vector3(p.x,p.y+h,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(p.s*1.3*k,p.s*1.3*k,p.s*1.3*k));pc.setMatrixAt(i,m);pc.setColorAt(i,c.set(pick(['#4f9a3c','#5aa844','#468a36'])));m.compose(new THREE.Vector3(p.x,p.y+h/2,p.z),new THREE.Quaternion(),new THREE.Vector3(p.s*k,h,p.s*k));pt.setMatrixAt(i,m);});
 for(const o of [crown,trunk,pc,pt]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}
// ---------- cars ----------
const cars=[];
const carGeo=()=>{const body=new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0),cab=new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6);return mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()]);};
const CAR_COLORS=['#f4f4f4','#222831','#c43252','#3b6fd1','#f2c14e','#9aa3ad','#e2558f','#2f9e8f'];
function addCars(){
 // Cars on the roads are drawn and driven by the app (meta.traffic + the car sprite sheets), so the art has none.
 // The placement loop in buildCity still runs so the rest of the random layout stays put.
 if(Q.get('parked')!=='1')return;
 const geo=carGeo();
 const im=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:.35,metalness:.3}),cars.length);
 const m=new THREE.Matrix4(),c=new THREE.Color();
 cars.forEach((k,i)=>{m.compose(new THREE.Vector3(k.x,0,k.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,k.ry,0)),new THREE.Vector3(1,1,1));im.setMatrixAt(i,m);im.setColorAt(i,c.set(pick(['#f4f4f4','#f4f4f4','#222831','#c43252','#3b6fd1','#f2c14e','#9aa3ad','#e2558f','#2f9e8f'])));});
 im.castShadow=im.receiveShadow=true;scene.add(im);
 if(NIGHT){// headlights as tiny glows
  const hl=new THREE.InstancedMesh(new THREE.BoxGeometry(4.4,.8,.4),new THREE.MeshBasicMaterial({color:'#fff4c8'}),cars.length);
  cars.forEach((k,i)=>{const v=new THREE.Vector3(0,1.8,5.1).applyEuler(new THREE.Euler(0,k.ry,0));m.compose(new THREE.Vector3(k.x+v.x,v.y,k.z+v.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,k.ry,0)),new THREE.Vector3(1,1,1));hl.setMatrixAt(i,m);});scene.add(hl);
 }
}

// ---------- terrain for the hills ----------
function hillHeight(m){
 const poly=inPoly(m,HILLS)?HILLS:inPoly(m,HILLS2)?HILLS2:null;if(!poly)return 0;
 let d=1e9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];d=Math.min(d,segDist(m.x,m.y,...a,...b));}
 const n=Math.sin(m.x/60)*Math.cos(m.y/45)*14+Math.sin(m.x/23+m.y/31)*5;
 const peak=poly===HILLS?80:60;
 return Math.max(0,Math.min(1,d/110))**1.3*(peak+n)+Math.min(d,30)*.2;
}
function buildHills(){
 const x0=WB.x0,x1=WB.x1,z0=WB.z0,z1=m2w(MW,300).z+80;
 const geo=new THREE.PlaneGeometry(x1-x0,z1-z0,320,200);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2);
 const p=geo.attributes.position,col=[];const c=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),m=gm(x,z);const h=hillHeight(m);p.setY(i,h>0?h:-2);c.set('#b9b07a').lerp(new THREE.Color('#a8965f'),Math.min(1,Math.max(0,(h-30)/60))*.6).lerp(new THREE.Color('#93a663'),Math.max(0,.45-h/110)).offsetHSL(0,0,(Math.sin(x*.3)*Math.cos(z*.27))*.03);col.push(c.r,c.g,c.b);}
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 const mm=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:false}));mm.receiveShadow=mm.castShadow=true;scene.add(mm);
 // trees across the hills, thinner near the top
 for(let i=0;i<1800;i++){const mx=rr(-40,2080),my=rr(-40,320),m={x:mx,y:my};if(!isHills(m))continue;if(Math.hypot(m.x-1850,m.y-60)<70)continue;const h=hillHeight(m);if(h<3||rnd()<h/110)continue;const w=m2w(mx,my);tree(w.x,w.z,rr(.55,.95),h-1,true);}
 // observatory on the north-east ridge
 {const w=m2w(1850,60),h=hillHeight({x:1850,y:60})-2,g=new THREE.Group();g.position.set(w.x,h,w.z);
  bx(g,STONE,0,-6,0,90,8,46);bx(g,WHITE,0,2,0,70,14,24);for(const [x,r] of [[0,13],[-30,8],[30,8]]){g.add(mesh(new THREE.CylinderGeometry(r,r,8,24),WHITE,x,20,0));g.add(mesh(GEO.dome,flatMat('#b9c3cc',{metalness:.6,roughness:.3}),x,24,0,r,r,r));}
  g.scale.setScalar(1.3);g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);}
 // the sign
 const sm=flatMat('#fbfbf6');const word='POPPYWOOD';
 for(let i=0;i<word.length;i++){const mx=120+i*42,my=205-i*14+Math.sin(i)*4;const w=m2w(mx,my);const h=hillHeight({x:mx,y:my});
  const geo=new TextGeometry(word[i],{font:FONT,size:36,depth:1.5,curveSegments:3,bevelEnabled:false});geo.computeBoundingBox();geo.translate(-geo.boundingBox.max.x/2,0,0);
  const o=new THREE.Mesh(geo,sm);o.position.set(w.x,h-2,w.z);o.rotation.y=YAW;o.castShadow=true;scene.add(o);
  for(const dx of [-6,6]){const leg=mesh(GEO.cyl8,flatMat('#9aa0a6'),w.x+dx*Math.cos(YAW),h+4,w.z-dx*Math.sin(YAW)-1.5,.4,14,.4);leg.castShadow=true;scene.add(leg);}
 }
}

// ---------- the ground painting ----------
const CW=8192,cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0);
const cx=x=>(x-WB.x0)*cs,cz=z=>(z-WB.z0)*cs;
function mapPath(g,pts,close=true){g.beginPath();pts.forEach(([mx,my],i)=>{const w=m2w(mx,my);i?g.lineTo(cx(w.x),cz(w.z)):g.moveTo(cx(w.x),cz(w.z));});if(close)g.closePath();}
function worldRect(g,x0,z0,x1,z1){g.fillRect(cx(x0),cz(z0),(x1-x0)*cs,(z1-z0)*cs);}
function mapEllipse(g,p,pad=0){const pts=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2;pts.push([p.x+Math.cos(a)*(p.rx+pad),p.y+Math.sin(a)*(p.ry+pad)]);}mapPath(g,pts);}
const bayPoly=()=>{const pts=[];for(let x=-400;x<=2400;x+=10)pts.push([x,coastY(x)]);pts.push([2400,2400],[-400,2400]);return pts;};
let groundCanvas;
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d');
 g.fillStyle='#d8d1c3';g.fillRect(0,0,c.width,c.height);
 // speckle
 for(let i=0;i<60000;i++){g.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?250:110},${rnd()<.5?240:100},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 // residential lawns: per block, later
 // parks
 for(const p of PARKS){g.fillStyle='#a9cf7d';mapEllipse(g,p,8);g.fill();g.fillStyle='#9ccb6f';mapEllipse(g,p);g.fill();}
 // park paths (curvy) and pond
 g.strokeStyle='#efe6d2';g.lineWidth=5*cs;g.lineCap='round';
 for(const p of PARKS){mapPath(g,[[p.x-p.rx,p.y],[p.x-p.rx*.5,p.y-p.ry*.3],[p.x,p.y+p.ry*.2],[p.x+p.rx*.5,p.y-p.ry*.1],[p.x+p.rx,p.y+p.ry*.1]],false);g.stroke();mapPath(g,[[p.x-p.rx*.2,p.y-p.ry],[p.x,p.y+p.ry*.2],[p.x+p.rx*.15,p.y+p.ry]],false);g.stroke();}
 const P0=PARKS[0];g.fillStyle='#5fb7d6';mapEllipse(g,{x:P0.x+40,y:P0.y+18,rx:26,ry:14});g.fill();g.strokeStyle='#e9f6f8';g.lineWidth=1.5*cs;g.stroke();
}
function paintRiver(){
 const g=groundCanvas.getContext('2d');
 // river
 g.lineJoin='round';g.lineCap='round';
 g.strokeStyle='#c8b98f';g.lineWidth=(RIVER_W+10)*cs*1.25;mapPath(g,RIVER,false);g.stroke();
 g.strokeStyle='#4aa7cf';g.lineWidth=RIVER_W*cs*1.25;mapPath(g,RIVER,false);g.stroke();
 g.strokeStyle='#5cb6da';g.lineWidth=RIVER_W*cs*.6;mapPath(g,RIVER,false);g.stroke();
 // bridges carry the avenues over
 const seg=(x0,z0,x1,z1,w,vert)=>{g.fillStyle='#ece6d9';vert?worldRect(g,x0-w/2-SIDEWALK,z0,x0+w/2+SIDEWALK,z1):worldRect(g,x0,z0-w/2-SIDEWALK,x1,z0+w/2+SIDEWALK);g.fillStyle='#5d606b';vert?worldRect(g,x0-w/2,z0,x0+w/2,z1):worldRect(g,x0,z0-w/2,x1,z0+w/2);g.fillStyle='#f3d36b';vert?worldRect(g,x0-.8,z0,x0+.8,z1):worldRect(g,x0,z0-.8,x1,z0+.8);};
 gridX.forEach((x,i)=>{if(!avenue(i))return;for(let z=WB.z0;z<WB.z1;z+=2)if(isRiver(gm(x,z),14)&&!isBay(gm(x,z)))seg(x,z,x,z+2.2,AVE_W,true);});
 gridZ.forEach((z,i)=>{if(!avenue(i))return;for(let x=WB.x0;x<WB.x1;x+=2)if(isRiver(gm(x,z),14)&&!isBay(gm(x,z)))seg(x,z,x+2.2,z,AVE_W,false);});
}
function paintRoads(){
 const g=groundCanvas.getContext('2d');
 const roadX=(x,w)=>{g.fillStyle='#ece6d9';worldRect(g,x-w/2-SIDEWALK,WB.z0,x+w/2+SIDEWALK,WB.z1);};
 // sidewalks first, then asphalt, then markings
 gridX.forEach((x,i)=>{const w=avenue(i)?AVE_W:ROAD_W;g.fillStyle='#ece6d9';worldRect(g,x-w/2-SIDEWALK,WB.z0,x+w/2+SIDEWALK,WB.z1);});
 gridZ.forEach((z,i)=>{const w=avenue(i)?AVE_W:ROAD_W;g.fillStyle='#ece6d9';worldRect(g,WB.x0,z-w/2-SIDEWALK,WB.x1,z+w/2+SIDEWALK);});
 gridX.forEach((x,i)=>{const w=avenue(i)?AVE_W:ROAD_W;g.fillStyle='#5d606b';worldRect(g,x-w/2,WB.z0,x+w/2,WB.z1);});
 gridZ.forEach((z,i)=>{const w=avenue(i)?AVE_W:ROAD_W;g.fillStyle='#5d606b';worldRect(g,WB.x0,z-w/2,WB.x1,z+w/2);});
 // lane markings
 g.fillStyle='#f3d36b';
 gridX.forEach((x,i)=>{for(let z=WB.z0;z<WB.z1;z+=14){if(gridZ.some(zz=>Math.abs(zz-z)<16))continue;worldRect(g,x-(avenue(i)?.8:.4),z,x+(avenue(i)?.8:.4),z+7);}});
 gridZ.forEach((z,i)=>{for(let x=WB.x0;x<WB.x1;x+=14){if(gridX.some(xx=>Math.abs(xx-x)<16))continue;worldRect(g,x,z-(avenue(i)?.8:.4),x+7,z+(avenue(i)?.8:.4));}});
 // crosswalks
 g.fillStyle='#f4f1ea';
 gridX.forEach((x,i)=>gridZ.forEach((z,j)=>{const wx=avenue(i)?AVE_W:ROAD_W,wz=avenue(j)?AVE_W:ROAD_W;
  for(let k=-wx/2+1;k<wx/2-1;k+=3){worldRect(g,x+k,z-wz/2-5,x+k+1.6,z-wz/2-1);worldRect(g,x+k,z+wz/2+1,x+k+1.6,z+wz/2+5);}
  for(let k=-wz/2+1;k<wz/2-1;k+=3){worldRect(g,x-wx/2-5,z+k,x-wx/2-1,z+k+1.6);worldRect(g,x+wx/2+1,z+k,x+wx/2+5,z+k+1.6);}
 }));
}
function paintCoast(){
 const g=groundCanvas.getContext('2d');
 // hills cover the grid
 g.fillStyle='#b5ad78';mapPath(g,HILLS);g.fill();mapPath(g,HILLS2);g.fill();
 // winding hill road
 g.strokeStyle='#ece6d9';g.lineWidth=20*cs;g.lineCap='round';g.lineJoin='round';
 const hr=[[600,250],[520,230],[470,180],[400,200],[330,150],[250,190],[170,120],[90,160],[20,90]];
 mapPath(g,hr,false);g.stroke();g.strokeStyle='#5d606b';g.lineWidth=12*cs;g.stroke();
 // coastal boulevard
 g.strokeStyle='#ece6d9';g.lineWidth=34*cs;mapPath(g,BLVD,false);g.stroke();
 g.strokeStyle='#5d606b';g.lineWidth=24*cs;g.stroke();
 g.strokeStyle='#a9cf7d';g.lineWidth=3*cs;g.stroke();// median
 // beach and water
 g.fillStyle='#f2dfae';const sand=[];for(let x=-400;x<=2400;x+=10)sand.push([x,coastY(x)-30-6*Math.sin(x/37)]);for(let x=2400;x>=-400;x-=10)sand.push([x,coastY(x)+4]);mapPath(g,sand);g.fill();
 const top=m2w(0,980),bot=m2w(0,1300);
 const gr=g.createLinearGradient(0,cz(top.z),0,cz(bot.z+400));gr.addColorStop(0,'#3fb6d3');gr.addColorStop(.2,'#2a93c4');gr.addColorStop(1,'#16568f');
 g.fillStyle=gr;mapPath(g,bayPoly());g.fill();
 // shallows and foam
 g.save();mapPath(g,bayPoly());g.clip();
 g.strokeStyle='rgba(140,225,235,.55)';g.lineWidth=26*cs;const shore=[];for(let x=-400;x<=2400;x+=10)shore.push([x,coastY(x)]);mapPath(g,shore,false);g.stroke();
 g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2.2*cs;g.stroke();
 g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1.4*cs;const s2=shore.map(([x,y])=>[x,y+8+2*Math.sin(x/19)]);mapPath(g,s2,false);g.stroke();
 // wave glints
 for(let i=0;i<900;i++){const mx=rr(-200,2300),my=rr(1000,1500);if(!isBay({x:mx,y:my},-14))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.12,.35)})`;g.fillRect(cx(w.x),cz(w.z),rr(6,18)*cs,1.2*cs);}
 g.restore();
}
function paintPlots(){
 const g=groundCanvas.getContext('2d');
 for(const p of plots){g.fillStyle='#ece6d9';worldRect(g,p.x0-3,p.z0-3,p.x1+3,p.z1+3);g.fillStyle=p.surface;worldRect(g,p.x0,p.z0,p.x1,p.z1);}
 // arena parking stripes
 const a=LANDMARKS.arena.plot;g.fillStyle='#4b4e57';worldRect(g,a.x0+6,a.z1-34,a.x1-6,a.z1-6);g.fillStyle='#f4f1ea';for(let x=a.x0+10;x<a.x1-10;x+=8)worldRect(g,x,a.z1-34,x+.8,a.z1-22);
 // airfield runway
 const j=LANDMARKS.jet.w;g.fillStyle='#bfc7b0';worldRect(g,j.x-330,j.z+30,j.x+170,j.z+110);g.fillStyle='#4b4e57';worldRect(g,j.x-320,j.z+56,j.x+160,j.z+86);
 g.fillStyle='#f4f1ea';for(let x=j.x-300;x<j.x+140;x+=26)worldRect(g,x,j.z+70.2,x+14,j.z+71.8);
 for(let k=0;k<8;k++){worldRect(g,j.x-316,j.z+59+k*3.4,j.x-300,j.z+60.6+k*3.4);worldRect(g,j.x+140,j.z+59+k*3.4,j.x+156,j.z+60.6+k*3.4);}
 g.fillStyle='#4b4e57';worldRect(g,j.x-60,j.z+20,j.x-44,j.z+56);
}

// ---------- the generic city ----------
const placed=[];// building screen boxes for occlusion checks
const PALETTE={
 res:['#f7d9c4','#f3c6b6','#fbe7c6','#d8e8d8','#cfe0ee','#f6efe2','#ead7ef','#ffe1a8','#f2b8a2'],
 mid:['#efe4d4','#e9d2c2','#d8dde6','#f2e8da','#e3d3e8','#f6dcc8','#d6e6e2'],
 tower:['#cfe4f2','#d9e8f0','#f2d7cc','#e8e2f2','#dde9e3'],
 roofHouse:['#c8664a','#b8573f','#d58a5c','#8a6a5a','#6f8a8e','#5d6f8e'],
 roofFlat:['#d4cfc6','#c9c4bb','#dcd6cc','#bfc6c9','#d9cfc2'],
};
function landmarkRects(){
 const rects=[];for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);rects.push(screenRect(b));}return rects;
}
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
let LRECTS=[];
function blocksView(x0,z0,x1,z1,h){// would a box here hide a landmark?
 const r=screenRect({min:{x:x0,y:0,z:z0},max:{x:x1,y:h,z:z1}});
 const footY=gm((x0+x1)/2,z1).y;
 return LRECTS.some(L=>r.x1>L.x0-6&&r.x0<L.x1+6&&r.y1>L.y0-30&&r.y0<L.y1&&footY>L.foot.y);
}
function lotClear(x0,z0,x1,z1,pad=0){
 for(const p of plots)if(x1>p.x0-pad&&x0<p.x1+pad&&z1>p.z0-pad&&z0<p.z1+pad)return false;
 for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1],[(x0+x1)/2,(z0+z1)/2]]){const m=gm(x,z);if(isWater(m,4)||isHills(m,4)||inPark(m,6)||isBeach(m)||nearBlvd(m)<24)return false;}
 return true;
}
function zoneOf(m){
 if(m.x>1440&&m.y>640&&m.y<820&&m.x<1760)return 'industrial';
 const dt=Math.hypot((m.x-1120)/1.2,m.y-470);
 if(dt<210)return 'downtown';
 if(dt<420&&m.y<900)return 'mid';
 return 'res';
}
function house(x0,z0,x1,z1){
 const w=x1-x0,d=z1-z0,cx_=(x0+x1)/2,cz_=(z0+z1)/2;
 const hw=Math.min(w-6,rr(14,22)),hd=Math.min(d-6,rr(12,18)),h=rr(7,11);
 const col=pick(PALETTE.res),roofc=pick(PALETTE.roofHouse);
 const ox=cx_+rr(-1,1)*(w-hw)/2*.5,oz=cz_-(d-hd)/2*.3;
 box(wallMat('plain',col),flatMat(roofc),ox,0,oz,hw,h,hd,5,4.4);
 if(rnd()<.6)addGeo(flatMat(roofc),GEO.gable,M4(ox,h,oz,hw>hd?Math.PI/2:0,hw>hd?hd+1.5:hw+1.5,rr(7,10),hw>hd?hw+1.5:hd+1.5));
 else addGeo(flatMat(roofc),GEO.hip,M4(ox,h,oz,0,hw+1.5,rr(5,7),hd+1.5));
 if(rnd()<.35&&d>30){addGeo(flatMat('#41b8dd',{roughness:.1}),GEO.boxg,M4(ox+rr(-3,3),.2,oz+hd/2+7,0,10,.6,6));}
 if(rnd()<.32)(rnd()<.15?palm:tree)(x0+3+rnd()*(w-6),z1-3,rr(.7,1));
 if(rnd()<.18)tree(x0+3+rnd()*(w-6),z0+3,rr(.7,1));
}
function midrise(x0,z0,x1,z1,zone){
 const w=x1-x0,d=z1-z0,cx_=(x0+x1)/2,cz_=(z0+z1)/2;
 const tall=zone==='downtown';
 let h=tall?rr(55,150):rr(16,48);
 if(tall&&rnd()<.25)h=rr(150,190);
 let kind=tall&&rnd()<.7?'glass':(rnd()<.2?'glass':'plain');
 const col=pick(kind==='glass'?PALETTE.tower:PALETTE.mid),roof=flatMat(pick(PALETTE.roofFlat));
 // don't hide landmarks
 let tries=0;while(blocksView(x0,z0,x1,z1,h)&&tries<6){h*=.6;tries++;}
 if(blocksView(x0,z0,x1,z1,h)){if(h<8)return;h=Math.min(h,10);}
 const wm=wallMat(kind,col);
 const bw=w-2,bd=d-2;
 box(wm,roof,cx_,0,cz_,bw,h,bd);
 let top=h,tw=bw,td=bd;
 // setbacks
 if(h>60&&rnd()<.75){const n=1+Math.floor(rnd()*2);for(let i=0;i<n;i++){tw*=rr(.65,.85);td*=rr(.65,.85);const hh=rr(14,40);box(wm,roof,cx_,top,cz_,tw,hh,td);top+=hh;}}
 if(top>120&&rnd()<.6){addGeo(flatMat('#d8dde4',{metalness:.6,roughness:.3}),GEO.cyl8,M4(cx_,top+12,cz_,0,.8,24,.8));}
 // roof clutter
 const nb=Math.floor(rr(1,4));for(let i=0;i<nb;i++){const s=rr(3,7);box(flatMat('#b9bcc2'),flatMat('#a9adb3'),cx_+rr(-.35,.35)*tw,top,cz_+rr(-.35,.35)*td,s,rr(2,4),s);}
 if(!tall&&rnd()<.35)addGeo(flatMat('#8a6b52'),GEO.cyl,M4(cx_+tw*.25,top+5,cz_-td*.2,0,3,6,3));
 if(!tall&&rnd()<.2)box(flatMat('#86b85e'),flatMat('#86b85e'),cx_,top,cz_,tw*.6,.6,td*.6);
 if(!tall&&rnd()<.15)box(flatMat('#45bde0',{roughness:.1}),flatMat('#45bde0',{roughness:.1}),cx_-tw*.15,top,cz_+td*.15,tw*.35,.5,td*.3);
 // awnings at street level
 if(!tall&&rnd()<.5)box(flatMat(pick(['#e2558f','#2f8ce0','#d8a028','#3fa36b','#c23fd1'])),null,cx_,4.4,z1+.3,bw*.8,.8,2.4);
}
function warehouse(x0,z0,x1,z1){
 const w=x1-x0,d=z1-z0,h=rr(10,18),cx_=(x0+x1)/2,cz_=(z0+z1)/2;
 box(flatMat(pick(['#d9d2c4','#cfc7b8','#e4dccd','#c7cdd2'])),flatMat(pick(['#a7acb2','#b9b2a5','#9fa6ad'])),cx_,0,cz_,w-3,h,d-3);
 for(let i=0;i<3;i++)box(flatMat('#9aa0a6'),null,cx_+rr(-.3,.3)*w,h,cz_+rr(-.3,.3)*d,4,2,4);
}
function buildCity(){
 LRECTS=landmarkRects();
 for(let i=0;i<gridX.length-1;i++)for(let j=0;j<gridZ.length-1;j++){
  const x0=gridX[i]+(avenue(i)?AVE_W:ROAD_W)/2+SIDEWALK+1,x1=gridX[i+1]-(avenue(i+1)?AVE_W:ROAD_W)/2-SIDEWALK-1;
  const z0=gridZ[j]+(avenue(j)?AVE_W:ROAD_W)/2+SIDEWALK+1,z1=gridZ[j+1]-(avenue(j+1)?AVE_W:ROAD_W)/2-SIDEWALK-1;
  const mc=gm((x0+x1)/2,(z0+z1)/2);
  if(!inFrame(gm(x0,z1),160)&&!inFrame(gm(x1,z0),160))continue;
  const zone=zoneOf(mc);
  // split into lots
  const lots=[];
  const nx=zone==='res'?Math.round(rr(3,5)):zone==='industrial'?Math.round(rr(1,3)):Math.round(rr(2,4)),nz=zone==='res'?2:Math.round(rr(1,3));
  const xs=[x0];for(let k=1;k<nx;k++)xs.push(x0+(x1-x0)*k/nx+rr(-4,4));xs.push(x1);
  const zs=[z0];for(let k=1;k<nz;k++)zs.push(z0+(z1-z0)*k/nz+rr(-4,4));zs.push(z1);
  for(let a=0;a<nx;a++)for(let b=0;b<nz;b++)lots.push([xs[a],zs[b],xs[a+1],zs[b+1]]);
  const g=groundCanvas.getContext('2d');
  for(const [lx0,lz0,lx1,lz1] of lots){
   if(!lotClear(lx0,lz0,lx1,lz1,2)){// leftover land near water/parks: lawn and trees
    const m=gm((lx0+lx1)/2,(lz0+lz1)/2);
    if(!isWater(m,2)&&!isHills(m)&&!isBeach(m)&&!plots.some(p=>lx1>p.x0&&lx0<p.x1&&lz1>p.z0&&lz0<p.z1)&&nearBlvd(m)>20){g.fillStyle=rnd()<.45?'#b3c98a':pick(['#ddd5c5','#d6cdb9']);worldRect(g,lx0,lz0,lx1,lz1);if(rnd()<.3)tree((lx0+lx1)/2+rr(-5,5),(lz0+lz1)/2+rr(-5,5),rr(.8,1.1));}
    continue;
   }
   if(zone==='res'){const paved=rnd()<.45;g.fillStyle=paved?pick(['#e3dccd','#ddd3c1','#e8dfcf','#d8cdb9']):pick(['#b3cb86','#bccf8e','#adc580']);worldRect(g,lx0+.5,lz0+.5,lx1-.5,lz1-.5);
    if(!paved){g.fillStyle='#d7d0c2';const dx=lx0+(lx1-lx0)*rr(.2,.7);worldRect(g,dx,(lz0+lz1)/2,dx+5,lz1-.5);}
    house(lx0,lz0,lx1,lz1);}
   else if(zone==='industrial')warehouse(lx0,lz0,lx1,lz1);
   else{if(zone==='mid'&&rnd()<.08){g.fillStyle='#a9cf7d';worldRect(g,lx0,lz0,lx1,lz1);tree((lx0+lx1)/2,(lz0+lz1)/2,1.1);continue;}midrise(lx0,lz0,lx1,lz1,zone);}
  }
  // street trees
  if(zone!=='industrial'&&rnd()<(zone==='res'?.45:.7))for(let x=x0+6;x<x1;x+=rr(26,40)){const m=gm(x,z1+3);if(!isWater(m,4)&&!isHills(m)&&!plots.some(p=>x>p.x0&&x<p.x1&&z1+3>p.z0&&z1+3<p.z1))tree(x,z1+3.5,zone==='res'?rr(.7,.9):rr(.6,.8));}
 }
 // cars on the grid
 gridX.forEach((x,i)=>{for(let z=WB.z0;z<WB.z1;z+=rr(40,110)){const m=gm(x,z);if(isWater(m)||isHills(m)||!inFrame(m,40)||plots.some(p=>x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1))continue;const lane=rnd()<.5?1:-1;cars.push({x:x+lane*(avenue(i)?6:3.4),z,ry:lane>0?0:Math.PI});}});
 gridZ.forEach((z,i)=>{for(let x=WB.x0;x<WB.x1;x+=rr(40,110)){const m=gm(x,z);if(isWater(m)||isHills(m)||!inFrame(m,40)||plots.some(p=>x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1))continue;const lane=rnd()<.5?1:-1;cars.push({x,z:z+lane*(avenue(i)?6:3.4),ry:lane>0?Math.PI/2:-Math.PI/2});}});
 // palms along the boulevard
 for(let i=0;i<BLVD.length-1;i++){const [ax,ay]=BLVD[i];for(const off of [-20,20]){const w=m2w(ax,ay+off*.7);if(!isWater(gm(w.x,w.z),3))palm(w.x,w.z,rr(.9,1.1));}}
 // park trees
 for(const p of PARKS)for(let i=0;i<160;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());const m={x:p.x+Math.cos(a)*r*p.rx*.95,y:p.y+Math.sin(a)*r*p.ry*.95};if(Math.abs(m.y-p.y-p.ry*.0)<6&&rnd()<.6)continue;if(p===PARKS[0]&&((m.x-p.x-40)/30)**2+((m.y-p.y-18)/18)**2<1)continue;const w=m2w(m.x,m.y);tree(w.x,w.z,rr(.8,1.25));}
}
// beach, pier and ferris wheel, marina
function buildWaterfront(){
 const g=new THREE.Group();
 // pier
 const pm=m2w(1180,coastY(1180)-6);g.position.set(pm.x,0,pm.z);
 const wood=flatMat('#b98d5e');
 bx(g,wood,0,1.6,40,22,1.4,100);for(let i=0;i<10;i++){g.add(mesh(GEO.cyl8,flatMat('#7a5a3a'),-9,0,0+i*10,.8,3.2,.8));g.add(mesh(GEO.cyl8,flatMat('#7a5a3a'),9,0,0+i*10,.8,3.2,.8));}
 // ferris wheel, facing the camera
 const fw=new THREE.Group();fw.position.set(0,3,62);fw.rotation.y=YAW;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(26,1,8,48),flatMat('#f6f2ea'));ring.position.y=30;fw.add(ring);
 const ring2=ring.clone();ring2.position.z=-3;fw.add(ring2);
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const sp=new THREE.Mesh(GEO.boxg,WHITE);sp.scale.set(.5,26,.5);sp.position.set(Math.cos(a)*13,30+Math.sin(a)*13,-1.5);sp.rotation.z=a-Math.PI/2;fw.add(sp);
  const cab=new THREE.Mesh(GEO.boxg,glow(['#e2558f','#2f8ce0','#f2c14e','#3fa36b'][i%4],1.2));cab.scale.set(4,4,4);cab.position.set(Math.cos(a)*26,30+Math.sin(a)*26-3,-1.5);fw.add(cab);}
 for(const sx of [-1,1]){const leg=new THREE.Mesh(GEO.boxg,WHITE);leg.scale.set(1.2,34,1.2);leg.position.set(sx*9,15,-1.5);leg.rotation.z=sx*.28;fw.add(leg);}
 g.add(fw);
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);
 // beach umbrellas
 for(let i=0;i<70;i++){const mx=rr(900,1380),my=coastY(mx)-rr(6,26);if(isBay({x:mx,y:my},2))continue;const w=m2w(mx,my);const col=pick(['#e2558f','#f2c14e','#2f8ce0','#ffffff','#3fa36b','#ff7a4a']);
  addGeo(flatMat(col),new THREE.ConeGeometry(4,1.6,8),M4(w.x,5,w.z));addGeo(WHITE,GEO.cyl8,M4(w.x,2.5,w.z,0,.2,5,.2));
  if(rnd()<.6)addGeo(flatMat(pick(['#ffffff','#7fd4e8','#ffd56b'])),GEO.boxg,M4(w.x+3,.15,w.z+2,rnd(),2,.3,4.6));}
 // lifeguard tower
 {const w=m2w(1040,coastY(1040)-16);box(flatMat('#ff7a4a'),flatMat('#f6f2ea'),w.x,5,w.z,7,5,7);for(const [dx,dz] of [[-3,-3],[3,-3],[-3,3],[3,3]])addGeo(WHITE,GEO.cyl8,M4(w.x+dx,2.5,w.z+dz,0,.3,5,.3));}
 // marina docks around the yacht
 const y=LANDMARKS.yacht.w;
 for(let k=-3;k<=3;k++){if(k===0)continue;const dx=k*26;box(wood,wood,y.x+dx-60,.2,y.z-34,3,1,46);
  for(const s of [-1,1]){if(rnd()<.8){const bxp=y.x+dx-60+s*7,bz=y.z-30+rr(-6,10);addGeo(WHITE,new THREE.CapsuleGeometry(2.2,9,4,8).rotateX(Math.PI/2).scale(1,.6,1),M4(bxp,1,bz));
   const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(7,0);sail.lineTo(0,16);addGeo(flatMat('#fbfaf6',{side:THREE.DoubleSide}),new THREE.ShapeGeometry(sail),M4(bxp,3,bz-3,Math.PI/2+YAW*0));addGeo(WHITE,GEO.cyl8,M4(bxp,10,bz-3,0,.2,18,.2));}}}
 box(wood,wood,y.x-60,.2,y.z-58,170,1,4);
 // lighthouse on the breakwater
 const lw=m2w(330,1150);box(flatMat('#9aa0a6'),flatMat('#9aa0a6'),lw.x+30,0,lw.z,80,2,6);
 addGeo(WHITE,new THREE.CylinderGeometry(3.4,5,30,12),M4(lw.x,15,lw.z));addGeo(flatMat('#c43252'),new THREE.CylinderGeometry(3.6,4.2,6,12),M4(lw.x,20,lw.z));
 addGeo(glow('#fff3b0',3),new THREE.CylinderGeometry(3,3,4,12),M4(lw.x,32,lw.z));addGeo(flatMat('#c43252'),new THREE.ConeGeometry(4,4,12),M4(lw.x,36,lw.z));
 // bridges over the river: low parapets where the grid crosses
 gridX.forEach((x,i)=>{if(avenue(i))for(let z=WB.z0;z<WB.z1;z+=2){const m=gm(x,z);if(isRiver(m,4)&&!isBay(m)){const w=AVE_W/2+SIDEWALK;box(flatMat('#e9e3d8'),null,x-w,0,z,1.2,2,2.2);box(flatMat('#e9e3d8'),null,x+w,0,z,1.2,2,2.2);}}});
 gridZ.forEach((z,i)=>{if(avenue(i))for(let x=WB.x0;x<WB.x1;x+=2){const m=gm(x,z);if(isRiver(m,4)&&!isBay(m)){const w=AVE_W/2+SIDEWALK;box(flatMat('#e9e3d8'),null,x,0,z-w,2.2,2,1.2);box(flatMat('#e9e3d8'),null,x,0,z+w,2.2,2,1.2);}}});
 // boats out in the bay
 for(let i=0;i<14;i++){const mx=rr(-50,2100),my=rr(coastY(mx)+60,1290);if(!isBay({x:mx,y:my},40))continue;const w=m2w(mx,my);const ry=rnd()*Math.PI;addGeo(WHITE,new THREE.CapsuleGeometry(2.6,10,4,8).rotateX(Math.PI/2).scale(1,.6,1),M4(w.x,.6,w.z,ry));if(rnd()<.5){const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(7,0);sail.lineTo(0,18);addGeo(flatMat('#fbfaf6',{side:THREE.DoubleSide}),new THREE.ShapeGeometry(sail),M4(w.x,2,w.z,ry+Math.PI/2));}}
}
// street lights for the night version
function streetLights(){
 if(!NIGHT)return;
 const pts=[];
 gridX.forEach((x,i)=>{for(let z=WB.z0;z<WB.z1;z+=30){const m=gm(x,z);if(isWater(m)||isHills(m)||!inFrame(m,30))continue;pts.push([x+(avenue(i)?AVE_W:ROAD_W)/2+2,z]);}});
 gridZ.forEach((z,i)=>{for(let x=WB.x0;x<WB.x1;x+=30){const m=gm(x,z);if(isWater(m)||isHills(m)||!inFrame(m,30))continue;pts.push([x,z+(avenue(i)?AVE_W:ROAD_W)/2+2]);}});
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:'#ffd99a'}),pts.length);const m=new THREE.Matrix4();
 pts.forEach(([x,z],i)=>{m.makeTranslation(x,8,z);im.setMatrixAt(i,m);});scene.add(im);
 const g=groundCanvas.getContext('2d');g.globalCompositeOperation='lighter';
 for(const [x,z] of pts){const r=18*cs,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),r);gr.addColorStop(0,'rgba(255,190,110,.55)');gr.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=gr;g.fillRect(cx(x)-r,cz(z)-r,r*2,r*2);}
 g.globalCompositeOperation='source-over';
}


// ---------- traffic: looping routes along the street grid for the app's moving cars ----------
// Heading index, also the column in the car sprite sheet: 0 +x, 1 +z, 2 -x, 3 -z.
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
const laneOff=i=>(avenue(i)?6:3.4);// lane centre, from the road's middle
function trafficRoutes(visible){
 const roadOk=(x,z)=>{const m=gm(x,z);return !isBay(m)&&!isHills(m,3)&&!plots.some(p=>x>p.x0-2&&x<p.x1+2&&z>p.z0-2&&z<p.z1+2);};
 const nodeOk=(i,j)=>{const x=gridX[i],z=gridZ[j],m=gm(x,z);return inFrame(m,70)&&!isWater(m,4)&&roadOk(x,z);};
 // an edge runs along gridX[i] (vertical, between j and j+1) or gridZ[j] (horizontal, between i and i+1)
 const edgeOk=(x0,z0,x1,z1,ave)=>{const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/4);for(let s=0;s<=n;s++){const x=x0+(x1-x0)*s/n,z=z0+(z1-z0)*s/n,m=gm(x,z);
  if(!roadOk(x,z))return false;if(isRiver(m)&&!ave)return false;}return true;};
 const key=(i,j)=>i+','+j,adj=new Map();
 const link=(a,b,d)=>{if(!adj.has(a))adj.set(a,[]);adj.get(a)[d]=b;};
 for(let i=0;i<gridX.length;i++)for(let j=0;j<gridZ.length;j++){if(!nodeOk(i,j))continue;
  if(i+1<gridX.length&&nodeOk(i+1,j)&&edgeOk(gridX[i],gridZ[j],gridX[i+1],gridZ[j],avenue(j))){link(key(i,j),key(i+1,j),0);link(key(i+1,j),key(i,j),2);}
  if(j+1<gridZ.length&&nodeOk(i,j+1)&&edgeOk(gridX[i],gridZ[j],gridX[i],gridZ[j+1],avenue(i))){link(key(i,j),key(i,j+1),1);link(key(i,j+1),key(i,j),3);}}
 const nodes=[...adj.keys()].filter(k=>adj.get(k).filter(Boolean).length>=2);
 const step=(k,d)=>adj.get(k)?.[d];
 // a closed loop: wander without U-turns, then take the shortest way home that doesn't U-turn either
 function loop(){
  const start=pick(nodes);let d=pick([0,1,2,3].filter(x=>step(start,x)));if(d===undefined)return null;
  const path=[[start,d]];let at=step(start,d);const len=6+Math.floor(rnd()*7);
  for(let n=0;n<len;n++){const opts=[0,1,2,3].filter(x=>x!==(d+2)%4&&step(at,x));if(!opts.length)return null;
   d=opts.includes(d)&&rnd()<.55?d:pick(opts);path.push([at,d]);at=step(at,d);}
  const first=path[0][1],prev=new Map(),q=[[at,d]];prev.set(at+'|'+d,null);let goal=null;
  while(q.length){const [k,dd]=q.shift();if(k===start&&dd!==(first+2)%4){goal=k+'|'+dd;break;}
   for(let x=0;x<4;x++){if(x===(dd+2)%4)continue;const nk=step(k,x);if(!nk)continue;const id=nk+'|'+x;if(prev.has(id))continue;prev.set(id,k+'|'+dd);q.push([nk,x]);}}
  if(!goal)return null;
  const back=[];for(let id=goal;prev.get(id);id=prev.get(id)){const [,x]=id.split('|');back.unshift([prev.get(id).split('|')[0],+x]);}
  const all=path.concat(back);if(all.length>28)return null;
  const seen=new Set();for(const [k,x] of all){if(seen.has(k+x))return null;seen.add(k+x);}
  return all;
 }
 const ij=k=>k.split(',').map(Number);
 const lanePt=(k,d,f)=>{// a point f of the way along edge (k,d), in its right-hand lane
  const [i,j]=ij(k),x0=gridX[i],z0=gridZ[j],[dx,dz]=DIRS[d],[i1,j1]=ij(step(k,d)),x1=gridX[i1],z1=gridZ[j1];
  const w=dx?laneOff(j):laneOff(i);return [x0+(x1-x0)*f-dz*w,z0+(z1-z0)*f+dx*w];};
 const routes=[];
 for(let tries=0;routes.length<36&&tries<8000;tries++){
  const r=loop();if(!r)continue;
  // world-space polyline from the middle of the first edge, round the loop and back; corners cut a little
  const pts=[],dirs=[];const R=4;
  pts.push(lanePt(...r[0],.5));dirs.push([0,r[0][1]]);
  for(let n=0;n<r.length;n++){const [k,d]=r[n],[k2,d2]=r[(n+1)%r.length];if(d===d2)continue;
   const [i,j]=ij(k2),[dx,dz]=DIRS[d],[ex,ez]=DIRS[d2],wi=dx?laneOff(j):laneOff(i),wo=ex?laneOff(j):laneOff(i);
   const cx=gridX[i]-dz*wi-ez*wo,cz=gridZ[j]+dx*wi+ex*wo;
   pts.push([cx-dx*R,cz-dz*R],[cx+ex*R,cz+ez*R]);dirs.push([pts.length-1.5,d2]);}
  pts.push(pts[0]);
  // cumulative world length, so cars keep a steady ground speed whichever way they face
  const cum=[0];for(let n=1;n<pts.length;n++)cum.push(cum[n-1]+Math.hypot(pts[n][0]-pts[n-1][0],pts[n][1]-pts[n-1][1]));
  const L=cum.at(-1);const T=c=>+(c/L).toFixed(5);
  const at=f=>{let n=1;while(n<pts.length-1&&cum[n]<f)n++;const u=(f-cum[n-1])/((cum[n]-cum[n-1])||1);return [pts[n-1][0]+(pts[n][0]-pts[n-1][0])*u,pts[n-1][1]+(pts[n][1]-pts[n-1][1])*u];};
  // stretches hidden behind buildings and trees
  const hide=[];let from=null;for(let c=0;c<=L;c+=2){const [x,z]=at(c),v=visible(x,z);if(!v&&from===null)from=c;if(v&&from!==null){if(c-from>3)hide.push([T(Math.max(0,from-4)),T(Math.min(L,c+4))]);from=null;}}
  if(from!==null)hide.push([T(Math.max(0,from-4)),1]);
  for(let n=hide.length-1;n>0;n--)if(hide[n][0]<=hide[n-1][1]){hide[n-1][1]=hide[n][1];hide.splice(n,1);}// the car's body pokes out past its centre
  const hidden=hide.reduce((a,[x,y])=>a+(y-x),0);if(hidden>.45)continue;
  const onScreen=pts.filter(([x,z])=>inFrame(gm(x,z),-40)).length;if(onScreen<2)continue;
  routes.push({len:Math.round(L),pts:pts.map((p,n)=>{const m=gm(...p);return [T(cum[n]),+m.x.toFixed(1),+m.y.toFixed(1)];}),
   dir:dirs.map(([n,d])=>[n===0?0:T((cum[Math.floor(n)]+cum[Math.ceil(n)])/2),d]),hide});
 }
 return routes;
}
// Which ground points the camera actually sees: render the city with the ground black and everything standing on it white.
function groundMask(ground){
 const W=MW,H=MH,rt=new THREE.WebGLRenderTarget(W,H),black=new THREE.MeshBasicMaterial({color:'#000'}),white=new THREE.MeshBasicMaterial({color:'#fff'});
 const saved=[];scene.traverse(o=>{if(o.isMesh){saved.push([o,o.material]);o.material=o===ground?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#000');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,px);renderer.setRenderTarget(null);
 for(const [o,m] of saved)o.material=m;scene.background=bg;
 return (x,z)=>{const m=gm(x,z),u=Math.round(m.x),v=Math.round(H-1-m.y);if(u<0||v<0||u>=W||v>=H)return true;return px[(v*W+u)*4]<40;};
}
// The car sprite sheet the app drives: one row per paint colour, one column per heading, drawn from the map's own camera.
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||176);// F map units across each cell
 renderer.setSize(CELL*4,CELL*CAR_COLORS.length);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1300,2000,800).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.28}));floor.receiveShadow=true;scene.add(floor);
 const car=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3});
 const body=new THREE.Mesh(carGeo(),bodyMat);body.castShadow=true;car.add(body);
 const glass=new THREE.Mesh(new THREE.BoxGeometry(4.7,1.2,5.1).translate(0,3.3,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5}));car.add(glass);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(4.6,.3,4.4).translate(0,4.35,-.8),bodyMat);car.add(roof);
 if(NIGHT){
  const lamp=new THREE.MeshBasicMaterial({color:'#fff7d6'}),tail=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  for(const sx of [-1.7,1.7]){car.add(mesh(GEO.boxg,lamp,sx,1.9,5.05,1.4,.8,.3));car.add(mesh(GEO.boxg,tail,sx,1.9,-5.05,1.2,.7,.3));}
  // headlight beams on the road ahead
  const tex=canvasTex(128,256,(g,w,h)=>{// the canvas top lands next to the car
   const gr=g.createRadialGradient(w/2,0,4,w/2,0,h);gr.addColorStop(0,'rgba(255,238,180,.75)');gr.addColorStop(.5,'rgba(255,228,160,.3)');gr.addColorStop(1,'rgba(255,220,140,0)');
   g.fillStyle=gr;g.beginPath();g.moveTo(w*.3,0);g.lineTo(0,h);g.lineTo(w,h);g.lineTo(w*.7,0);g.closePath();g.fill();},false);
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,13).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));beam.position.set(0,.05,5+6.5);car.add(beam);
  const halo=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,90,80,.7)');gr.addColorStop(1,'rgba(255,90,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);
  const glowT=new THREE.Mesh(new THREE.PlaneGeometry(7,3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}));glowT.position.set(0,.05,-6);car.add(glowT);
  hemi.intensity=1.1;
 }
 scene.add(car);
 CAR_COLORS.forEach((col,row)=>{bodyMat.color.set(col);DIRS.forEach(([dx,dz],d)=>{car.rotation.y=Math.atan2(dx,dz);
  const y=(CAR_COLORS.length-1-row)*CELL;renderer.setViewport(d*CELL,y,CELL,CELL);renderer.setScissor(d*CELL,y,CELL,CELL);renderer.render(scene,c);});});
 renderer.setScissorTest(false);
}

// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){carSheet();window.META={cell:+(Q.get('cell')||176),span:44,colors:CAR_COLORS.length};window.DONE=true;return;}
 if(Q.get('sprite')){// a top-down jet for the app's take-off animation
  renderer.setSize(256,256);scene.background=null;scene.remove(sun);const l=new THREE.DirectionalLight('#ffffff',2.4);l.position.set(-30,100,40);scene.add(l);
  const g=new THREE.Group();buildJet(g);g.rotation.y=0;g.children.filter(o=>o.scale.y<.5&&o.position.y<1).forEach(o=>o.visible=false);scene.add(g);
  const c=new THREE.OrthographicCamera(-30,30,30,-30,1,500);c.position.set(0,200,0);c.up.set(0,0,-1);c.lookAt(0,0,0);renderer.render(scene,c);window.META={};window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 paintGround();
 landmark('arena',150,105,buildArena,{surface:'#d4cdd8',s:1.2});
 landmark('events',70,60,buildGrandHall,{surface:'#e6dcc8'});
 landmark('label',52,48,buildPeach,{surface:'#efd9cf'});
 landmark('court',56,48,buildCourt,{surface:'#e6dcc8'});
 landmark('police',50,52,buildPolice,{surface:'#cfd3da'});
 landmark('club',44,48,buildClub,{surface:'#4a3a58'});
 landmark('studio',50,42,buildStudio,{surface:'#d6dbe4'});
 landmark('backlot',110,86,buildBacklot,{surface:'#d9cfbd',s:1.25});
 landmark('jet',100,60,g=>{buildJet(g);buildAirfield(g);},{surface:'#c9cdbf',s:1.4});
 landmark('yacht',1,1,buildYacht,{surface:'rgba(0,0,0,0)'});
 landmark('home',60,46,buildHome,{surface:'#9bc76f'});
 // home's palms
 {const h=LANDMARKS.home.w;for(const [dx,dz] of [[-50,-38],[-50,38],[52,-38],[30,36],[-30,-40]])palm(h.x+dx,h.z+dz,1.1);}
 lateLandmark('wellness',buildWellness,{surface:'#a9cc84'});
 lateLandmark('lantern',buildLantern,{half:true,surface:'#d8cdb9'});
 paintRoads();paintRiver();paintCoast();paintPlots();
 buildCity();paintLate();Object.assign(LANDMARKS,LATE);plots.push(...NEW_PLOTS);buildHills();buildWaterfront();streetLights();
 addTrees();addCars();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 // render
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,cam));
 if(AO){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT){composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.55,.45,.86));}
 composer.addPass(new OutputPass());
 composer.render();
 // metadata: where each landmark's top sits on the map, and the loops the app's cars drive
 const meta={pins:{},roads:[],runway:null};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 // the visible stretches of the avenues
 const seg=(pts)=>{const out=[];let cur=[];for(const p of pts){const m=gm(p[0],p[1]);const ok=inFrame(m,-4)&&!isWater(m,2)&&!isHills(m,4)&&!plots.some(q=>p[0]>q.x0&&p[0]<q.x1&&p[1]>q.z0&&p[1]<q.z1);if(ok)cur.push([Math.round(m.x),Math.round(m.y)]);else{if(cur.length>1)out.push(cur);cur=[];}}if(cur.length>1)out.push(cur);return out.filter(s=>Math.hypot(s[0][0]-s.at(-1)[0],s[0][1]-s.at(-1)[1])>250).map(s=>[s[0],s.at(-1)]);};
 gridX.forEach((x,i)=>{if(!avenue(i))return;for(const lane of [-6,6]){const pts=[];for(let z=WB.z0;z<WB.z1;z+=6)pts.push([x+lane,z]);meta.roads.push(...seg(pts).map(s=>lane>0?s:s.reverse()));}});
 gridZ.forEach((z,i)=>{if(!avenue(i))return;for(const lane of [-6,6]){const pts=[];for(let x=WB.x0;x<WB.x1;x+=6)pts.push([x,z+lane]);meta.roads.push(...seg(pts).map(s=>lane<0?s:s.reverse()));}});
 meta.traffic=trafficRoutes(groundMask(ground));
 meta.blvd=BLVD.filter(([x])=>x>0&&x<1400).map(([x,y])=>[Math.round(x),Math.round(y)]);
 const j=LANDMARKS.jet.w;meta.runway=[gm(j.x-300,j.z+71),gm(j.x+150,j.z+71)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
