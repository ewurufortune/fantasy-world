// New York city map renderer. Builds Manhattan, the Hudson and East rivers, Brooklyn, Queens and the Jersey shore in
// three.js, renders them from the same fixed 3/4 camera as Poppywood and writes the image plus metadata for the app.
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
const SCALE=+(Q.get('scale')||1), NIGHT=Q.get('night')==='1', AO=Q.get('ao')!=='0', DEBUG=Q.get('debug')==='1';
const MW=2000,MH=1200;

// ---------- random ----------
let seed=19011898;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;

// ---------- camera and the map<->ground mapping (same camera as every city) ----------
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
const WB={x0:Math.min(...corners.map(c=>c.x))-300,x1:Math.max(...corners.map(c=>c.x))+300,z0:Math.min(...corners.map(c=>c.z))-260,z1:Math.max(...corners.map(c=>c.z))+420};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;

// ---------- the Manhattan frame ----------
// s runs up the island from the Battery, p runs across it toward the East River, both in world units.
// Avenues run along s, streets along p, so the whole grid sits at Manhattan's slant to the camera.
// Manhattan's grid runs about 29 degrees off true north; 20 degrees here keeps the island on screen and gives the
// streets a different slant from Poppywood's.
const TH=20*Math.PI/180,TIP=m2w(430,1105);
const AX={x:Math.sin(TH),z:-Math.cos(TH)},NX={x:Math.cos(TH),z:Math.sin(TH)};
const F=(s,p)=>({x:TIP.x+AX.x*s+NX.x*p,z:TIP.z+AX.z*s+NX.z*p});
const toSP=(x,z)=>{const dx=x-TIP.x,dz=z-TIP.z;return {s:dx*AX.x+dz*AX.z,p:dx*NX.x+dz*NX.z};};
const spm=(s,p)=>{const w=F(s,p);return gm(w.x,w.z);};// island frame -> map
const ANG=Math.atan2(AX.x,AX.z);// rotation.y that points local +z up the island
// frame corners in island coords, for loops
const SPC=[[0,0],[MW,0],[0,MH],[MW,MH]].map(([mx,my])=>{const w=m2w(mx,my);return toSP(w.x,w.z);});
const SR={s0:Math.min(...SPC.map(c=>c.s))-260,s1:Math.max(...SPC.map(c=>c.s))+260,p0:Math.min(...SPC.map(c=>c.p))-260,p1:Math.max(...SPC.map(c=>c.p))+260};
const spInFrame=(s,p,pad=0)=>inFrame(spm(s,p),pad);

// ---------- geography, in island coords ----------
// Manhattan's shores: west (Hudson) and east (East River) edges as functions of s, a rounded tip at the Battery.
function westEdge(s){return -288+10*Math.sin(s/90)+5*Math.sin(s/31+1)-(s<300?(300-s)*.08:0)+(s>1500?(s-1500)*.05:0);}
function eastEdge(s){return 364+38*Math.exp(-(((s-470)/170)**2))+8*Math.sin(s/70+2)-(s<260?(260-s)*.42:0)-(s>900?Math.min(26,(s-900)*.06):0);}
const TIPR=110;// the Battery's rounding
function inManhattan(s,p,pad=0){
 if(s<-pad)return false;
 const w=westEdge(Math.max(s,0)),e=eastEdge(Math.max(s,0));
 if(p<w-pad||p>e+pad)return false;
 if(s<TIPR){const c=(w+e)/2,hw=(e-w)/2,t=1-s/TIPR;const lim=hw*Math.sqrt(Math.max(0,1-t*t));return Math.abs(p-c)<lim+pad;}
 return true;
}
// Jersey shore, across the Hudson; it swings west below Exchange Place.
function njShore(s){return westEdge(s)-205-12*Math.sin(s/120)-(s<120?(120-s)*1.15:0);}
// Brooklyn and Queens shore, across the East River; Brooklyn swings east toward Red Hook.
function bkShore(s){return eastEdge(s)+150+10*Math.sin(s/95)+(s<230?(230-s)*1.05:0)+(s>860?Math.min(70,(s-860)*.2):0);}
// Roosevelt Island, a sliver in the East River.
const RI={s0:960,s1:1500};
function inRoosevelt(s,p,pad=0){if(s<RI.s0-pad||s>RI.s1+pad)return false;const c=(eastEdge(s)+bkShore(s))/2+6,t=(s-RI.s0)/(RI.s1-RI.s0),hw=26*Math.sin(Math.PI*Math.min(1,Math.max(0,t)))**.5;return Math.abs(p-c)<hw+pad;}
const inNJ=(s,p,pad=0)=>p<njShore(s)+pad;
const inBK=(s,p,pad=0)=>p>bkShore(s)-pad;
// Liberty Island and Governors Island in the harbour
const LIB={s:-190,p:-235,r:30},GOV={s:-150,p:190,r:70};
const inLiberty=(s,p,pad=0)=>Math.hypot(s-LIB.s,p-LIB.p)<LIB.r+pad;
const inGovernors=(s,p,pad=0)=>((s-GOV.s)/(GOV.r*1.25+pad))**2+((p-GOV.p)/(GOV.r*.8+pad))**2<1;
const isLand=(s,p,pad=0)=>inManhattan(s,p,pad)||inNJ(s,p,pad)||inBK(s,p,pad)||inRoosevelt(s,p,pad)||inLiberty(s,p,pad)||inGovernors(s,p,pad);
const isWater=(s,p,pad=0)=>!isLand(s,p,-pad);
// Central Park, between Fifth and Eighth, from 59th Street up past the top of the map
const CP={s0:1000,s1:1760,p0:-18,p1:118};
const inCP=(s,p,pad=0)=>s>CP.s0-pad&&s<CP.s1+pad&&p>CP.p0-pad&&p<CP.p1+pad;
const RESERVOIR={s:1470,p:52,rs:110,rp:56},LAKE=[[1130,10],[1150,40],[1190,70],[1215,52],[1205,24],[1240,6],[1235,-8],[1185,-6],[1160,-14]];
function inPolySP(s,p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [si,pi]=poly[i],[sj,pj]=poly[j];if(((pi>p)!==(pj>p))&&(s<(sj-si)*(p-pi)/(pj-pi)+si))c=!c;}return c;}
// small parks
const SQUARES=[
 {id:'wsp',s:470,p:40,rs:28,rp:30,name:'Washington Square'},
 {id:'union',s:540,p:198,rs:22,rp:22},
 {id:'bryant',s:832,p:104,rs:14,rp:22},
 {id:'battery',s:40,p:20,rs:46,rp:70},
 {id:'madison',s:640,p:160,rs:18,rp:16},
];
const inSquare=(s,p,pad=0)=>SQUARES.some(q=>((s-q.s)/(q.rs+pad))**2+((p-q.p)/(q.rp+pad))**2<1);
// the Palisades rise behind the Jersey shore uptown
const palisade=(s,p)=>{if(!inNJ(s,p))return 0;const t=smooth(1014,1030,s),d=njShore(s)-p;return t*smooth(26,64,d)*(48+6*Math.sin(s/40));};
// the town on top of the Palisades: a street grid of its own, painted on the plateau and kept clear of buildings
const PG={s:1300,p:-560,a:-.16,uv(s,p){const c=Math.cos(this.a),n=Math.sin(this.a),ds=s-this.s,dp=p-this.p;return [ds*c+dp*n,-ds*n+dp*c];}};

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
const hemi=new THREE.HemisphereLight(NIGHT?'#4a5f9e':'#c8dcff',NIGHT?'#1a1630':'#cdb79c',NIGHT?0.55:0.62);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#9fb6ff':'#fff0da',NIGHT?0.55:3.0);
sun.position.set(-1300,2000,800);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);scene.add(sun);

// ---------- facade textures ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;// window modules per texture
const LITC=['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#cfe4ff','#ffdca0'];
function windowTex(kind,lit){
 return canvasTex(512,512,(g,w)=>{
  const s=w/TILE;
  if(lit){g.fillStyle='#000';g.fillRect(0,0,w,w);}
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(lit){const on=rnd()<(kind==='glass'?.5:.4);if(!on)continue;g.fillStyle=pick(LITC);
    if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else if(kind==='deco')g.fillRect(x+s*.32,y+s*.14,s*.36,s*.7);else g.fillRect(x+s*.22,y+s*.24,s*.56,s*.5);continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#c6e6f3');gr.addColorStop(.55,'#6aa2c6');gr.addColorStop(1,'#41709a');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else if(kind==='deco'){// limestone piers with tall recessed windows
    g.fillStyle='#f4efe6';g.fillRect(x,y,s,s);g.fillStyle='rgba(0,0,0,.08)';g.fillRect(x+s*.28,y,s*.44,s);
    const gr=g.createLinearGradient(x,y,x,y+s);gr.addColorStop(0,'#8fb4cc');gr.addColorStop(1,'#3e5f7c');g.fillStyle=gr;g.fillRect(x+s*.33,y+s*.12,s*.34,s*.72);
    g.fillStyle='rgba(255,255,255,.6)';g.fillRect(x+s*.33,y+s*.8,s*.34,s*.05);
   }else if(kind==='brick'){// brick with white-trimmed sash windows and a sill line
    g.fillStyle='#f2ece4';g.fillRect(x,y,s,s);
    g.fillStyle='rgba(0,0,0,.05)';for(let k=0;k<s;k+=8)g.fillRect(x,y+k,s,1.5);
    g.fillStyle='#fbf8f2';g.fillRect(x+s*.2,y+s*.16,s*.6,s*.64);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.5,y+s*.8);gr.addColorStop(0,'#9cc0d6');gr.addColorStop(1,'#3c5d7a');g.fillStyle=gr;g.fillRect(x+s*.25,y+s*.2,s*.5,s*.54);
    g.fillStyle='#fbf8f2';g.fillRect(x+s*.25,y+s*.45,s*.5,s*.04);g.fillRect(x+s*.15,y+s*.8,s*.7,s*.06);
   }else{
    g.fillStyle='#f4efe8';g.fillRect(x,y,s,s);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.6,y+s*.75);gr.addColorStop(0,'#a9cde2');gr.addColorStop(1,'#46698a');
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x+s*.18,y+s*.2,s*.64,s*.58);g.fillStyle=gr;g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);
    g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+s*.2,y+s*.72,s*.6,s*.06);
   }
  }
 });
}
const KINDS=['plain','glass','brick','deco'];
const TEX={},TEXL={};for(const k of KINDS){TEX[k]=windowTex(k);if(NIGHT)TEXL[k]=windowTex(k,true);}
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.85,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEXL[kind];m.emissiveIntensity=glass?.75:.85;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){const k='g'+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.45,roughness:.5});}

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
// A prism over a footprint (world [x,z] points): walls get window modules, the top gets the roof material.
function prism(wall,roof,pts,y0,h,mw=5,mh=4.4){
 let area=0;for(let i=0;i<pts.length;i++){const [x1,z1]=pts[i],[x2,z2]=pts[(i+1)%pts.length];area+=x1*z2-x2*z1;}
 if(area>0)pts=pts.slice().reverse();
 const W=bucket(wall),y1=y0+h,V=h/mh/TILE;let u=0;
 for(let i=0;i<pts.length;i++){const [ax,az]=pts[i],[bx_,bz]=pts[(i+1)%pts.length],L=Math.hypot(bx_-ax,bz-az);if(L<1e-6)continue;
  const nx=(bz-az)/L*-1,nz=(bx_-ax)/L;// (B-A) x up
  const u0=u/mw/TILE,u1=(u+L)/mw/TILE;u+=L;
  W.pos.push(ax,y0,az,bx_,y0,bz,bx_,y1,bz,ax,y0,az,bx_,y1,bz,ax,y1,az);for(let k=0;k<6;k++)W.nor.push(nx,0,nz);
  W.uv.push(u0,y0/mh/TILE,u1,y0/mh/TILE,u1,y1/mh/TILE,u0,y0/mh/TILE,u1,y1/mh/TILE,u0,y1/mh/TILE);}
 if(roof===false)return;
 const R=bucket(roof||wall);
 for(let i=1;i<pts.length-1;i++){R.pos.push(pts[0][0],y1,pts[0][1],pts[i][0],y1,pts[i][1],pts[i+1][0],y1,pts[i+1][1]);for(let k=0;k<3;k++)R.nor.push(0,1,0);R.uv.push(0,0,1,0,1,1);}
}
// rectangle footprints: in island coords (centre s,p; size ls along s, lp along p; extra twist a)
function spRect(s,p,ls,lp,a=0){const c=Math.cos(a),sn=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const ds=i*ls/2,dp=j*lp/2;const w=F(s+ds*c-dp*sn,p+ds*sn+dp*c);return [w.x,w.z];});}
function sbox(wall,roof,s,p,y0,ls,lp,h,a=0,mw,mh){prism(wall,roof,spRect(s,p,ls,lp,a),y0,h,mw,mh);}
function wRect(x,z,w,d){return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];}
function box(wall,roof,cx,y0,cz,w,h,d,mw,mh){prism(wall,roof,wRect(cx,cz,w,d),y0,h,mw,mh);}
function addGeo(mat,geo,matrix){
 const g=geo.index?geo.toNonIndexed():geo.clone();if(matrix)g.applyMatrix4(matrix);
 const b=bucket(mat),p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;
 for(let i=0;i<p.length;i++){b.pos.push(p[i]);b.nor.push(n[i]);}
 for(let i=0;i<p.length/3;i++){b.uv.push(uv?uv[i*2]:0,uv?uv[i*2+1]:0);}
}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
function flush(){for(const b of buckets.values()){if(!b.pos.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));const m=new THREE.Mesh(g,b.mat);m.castShadow=m.receiveShadow=true;scene.add(m);}}
const GEO={
 cyl:new THREE.CylinderGeometry(1,1,1,16),cyl8:new THREE.CylinderGeometry(1,1,1,8),
 gable:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,.5);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;})(),
 hip:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0),
 sphere:new THREE.SphereGeometry(1,24,16),dome:new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),
 boxg:new THREE.BoxGeometry(1,1,1),cone:new THREE.ConeGeometry(1,1,12),
};
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
const WHITE=flatMat('#f6f2ea'),STONE=flatMat('#e9e0cf'),GOLD=flatMat('#f0c04e',{metalness:.25,roughness:.35}),DARK=flatMat('#3a3446'),GLASSD=flatMat('#4b7396',{roughness:.2,metalness:.4}),STEEL=flatMat('#c9ced6',{metalness:.55,roughness:.35});

// ---------- outlines ----------
function manhattanPoly(inset=0){const W=[],E=[];
 for(let s=0;s<=SR.s1+40;s+=6){const w=westEdge(Math.max(s,0)),e=eastEdge(Math.max(s,0));let a=w,b=e;
  if(s<TIPR){const c=(w+e)/2,hw=(e-w)/2,t=1-s/TIPR,lim=hw*Math.sqrt(Math.max(0,1-t*t));a=c-lim;b=c+lim;}
  if(b-a<inset*2+1){continue;}W.push([s+(s<TIPR?inset*.6:0),a+inset]);E.push([s+(s<TIPR?inset*.6:0),b-inset]);}
 return [...W,...E.reverse()];}
function shorePoly(fn,side){const pts=[];for(let s=SR.s0-200;s<=SR.s1+200;s+=8)pts.push([s,fn(s)]);const far=side<0?SR.p0-900:SR.p1+900;pts.push([SR.s1+200,far],[SR.s0-200,far]);return pts;}
function roosPoly(){const L=[],R=[];for(let s=RI.s0;s<=RI.s1;s+=6){const c=(eastEdge(s)+bkShore(s))/2+6,t=(s-RI.s0)/(RI.s1-RI.s0),hw=26*Math.sin(Math.PI*t)**.5;L.push([s,c-hw]);R.push([s,c+hw]);}return [...L,...R.reverse()];}
function ellipsePoly(s,p,rs,rp,n=40){const o=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;o.push([s+Math.cos(a)*rs,p+Math.sin(a)*rp]);}return o;}
const LAND=[manhattanPoly(),shorePoly(njShore,-1),shorePoly(bkShore,1),roosPoly(),ellipsePoly(LIB.s,LIB.p,LIB.r,LIB.r),ellipsePoly(GOV.s,GOV.p,GOV.r*1.25,GOV.r*.8)];

// ---------- the ground painting and the build mask ----------
// Both canvases draw in island coords. The mask marks where buildings can't go (water, roads, parks, landmark plots).
const CW=8192,cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0),MS=1;
let groundCanvas,G,maskCanvas,K;
function toSPctx(g,scale){g.setTransform(scale,0,0,scale,-WB.x0*scale,-WB.z0*scale);g.transform(AX.x,AX.z,NX.x,NX.z,TIP.x,TIP.z);}
function poly(g,pts,close=true){g.beginPath();pts.forEach(([s,p],i)=>i?g.lineTo(s,p):g.moveTo(s,p));if(close)g.closePath();}
function both(fn){fn(G,false);fn(K,true);}
function initCanvases(){
 groundCanvas=document.createElement('canvas');groundCanvas.width=CW;groundCanvas.height=Math.ceil((WB.z1-WB.z0)*cs);G=groundCanvas.getContext('2d');
 maskCanvas=document.createElement('canvas');maskCanvas.width=Math.ceil((WB.x1-WB.x0)*MS);maskCanvas.height=Math.ceil((WB.z1-WB.z0)*MS);K=maskCanvas.getContext('2d');
 K.fillStyle='#fff';K.fillRect(0,0,maskCanvas.width,maskCanvas.height);
 toSPctx(G,cs);toSPctx(K,MS);G.lineCap=K.lineCap='round';G.lineJoin=K.lineJoin='round';
}
const LANDC='#d7d1c6',WALK='#e9e4db',ASPH='#5a5e68',LINE='#f3d36b',PLAZA='#e3d9c7';
function paintLand(){
 // water, with a deeper channel down the middle of each river
 G.save();G.setTransform(1,0,0,1,0,0);const gr=G.createLinearGradient(0,0,groundCanvas.width,groundCanvas.height);gr.addColorStop(0,'#3a9cc6');gr.addColorStop(1,'#2a7cb0');G.fillStyle=gr;G.fillRect(0,0,groundCanvas.width,groundCanvas.height);G.restore();
 G.strokeStyle='rgba(20,70,120,.18)';G.lineWidth=90;poly(G,Array.from({length:120},(_,i)=>{const s=SR.s0+i*(SR.s1-SR.s0)/119;return [s,(westEdge(Math.max(0,s))+njShore(s))/2];}),false);G.stroke();
 poly(G,Array.from({length:120},(_,i)=>{const s=SR.s0+i*(SR.s1-SR.s0)/119;return [s,(eastEdge(Math.max(0,s))+bkShore(s))/2];}),false);G.lineWidth=60;G.stroke();
 // shallows hug the shores, then bulkheads
 for(const pl of LAND){G.strokeStyle='rgba(150,225,235,.45)';G.lineWidth=26;poly(G,pl);G.stroke();}
 for(const pl of LAND){G.strokeStyle='#bdb7ab';G.lineWidth=7;poly(G,pl);G.stroke();G.fillStyle=LANDC;poly(G,pl);G.fill();}
 K.fillStyle='#000';for(const pl of LAND){poly(K,pl);K.fill();}
 K.strokeStyle='#fff';K.lineWidth=14;for(const pl of LAND){poly(K,pl);K.stroke();}// keep buildings off the water's edge
 // speckle
 G.save();G.setTransform(1,0,0,1,0,0);for(let i=0;i<70000;i++){G.fillStyle=`rgba(${rnd()<.5?255:110},${rnd()<.5?250:105},${rnd()<.5?240:100},.045)`;G.fillRect(rnd()*groundCanvas.width,rnd()*groundCanvas.height,3,3);}G.restore();
 // ripples on the water
 for(let i=0;i<2600;i++){const s=rr(SR.s0,SR.s1),p=rr(SR.p0,SR.p1);if(!isWater(s,p,10)||!spInFrame(s,p,60))continue;G.fillStyle=`rgba(255,255,255,${rr(.1,.3)})`;const L=rr(5,16);G.save();G.translate(s,p);G.rotate(rr(-.2,.2));G.fillRect(-L/2,-.6,L,1.2);G.restore();}
}
// roads: a strip of asphalt with sidewalks, drawn in island coords. Also blocks the mask.
const roadLog=[];// polylines for the app's traffic: {pts:[[s,p]...], w}
function road(pts,w,o={}){
 const walk=o.walk??3;
 both((g,m)=>{g.strokeStyle=m?'#fff':WALK;g.lineCap=o.cap||'butt';g.lineWidth=w+walk*2+(m?2:0);poly(g,pts,false);g.stroke();});
 if(o.queue!==false)roadLog.push({pts,w,kind:o.kind||'street'});
}
function asphalt(pts,w,o={}){G.strokeStyle=o.color||ASPH;G.lineCap=o.cap||'butt';G.lineWidth=w;poly(G,pts,false);G.stroke();}
function markings(pts,w,o={}){
 G.save();G.lineCap='butt';
 if(o.median){G.strokeStyle=o.median;G.lineWidth=o.medianW||3;poly(G,pts,false);G.stroke();}
 else if(w>=10){G.strokeStyle=LINE;G.lineWidth=.9;G.setLineDash([]);G.save();poly(G,pts,false);G.lineWidth=2.4;G.stroke();G.strokeStyle=ASPH;G.lineWidth=.9;G.stroke();G.restore();}
 if(w>=10){G.strokeStyle='rgba(255,255,255,.75)';G.lineWidth=.5;G.setLineDash([4,6]);for(const off of [-w/4,w/4]){poly(G,offset(pts,off),false);G.stroke();}}
 else{G.strokeStyle='rgba(243,211,107,.85)';G.lineWidth=.45;G.setLineDash([4,5]);poly(G,pts,false);G.stroke();}
 G.restore();
}
function offset(pts,d){return pts.map((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const ds=b[0]-a[0],dp=b[1]-a[1],l=Math.hypot(ds,dp)||1;return [q[0]-dp/l*d,q[1]+ds/l*d];});}
const roadsDrawn=[];function R(pts,w,o={}){road(pts,w,o);roadsDrawn.push([pts,w,o,CLIP]);}
let CLIP=null;// the current clip: land outlines plus an optional [s,p,ls,lp] rectangle
function applyClip(g,c){g.beginPath();for(const pl of c.polys){pl.forEach(([s,p],i)=>i?g.lineTo(s,p):g.moveTo(s,p));g.closePath();}g.clip('nonzero');if(c.rect){g.beginPath();g.rect(...c.rect);g.clip();}}
function clipTo(polys,rect){CLIP={polys,rect};both(g=>{g.save();applyClip(g,CLIP);});}
function unclip(){both(g=>g.restore());CLIP=null;}
function paintAsphalt(){
 for(const pass of ['asphalt','marks']){let cur;
  for(const [pts,w,o,c] of roadsDrawn){if(c!==cur){if(cur)G.restore();cur=c;if(c){G.save();applyClip(G,c);}}
   if(pass==='asphalt')asphalt(pts,w,o);else if(!o.noMark)markings(pts,w,o);}
  if(cur)G.restore();}
}

// ---------- the street network ----------
// Manhattan avenues: 12th Avenue on the Hudson side across to 1st Avenue on the East River side.
const AVES=[[-238,11,'12th'],[-186,10,'11th'],[-134,10,'10th'],[-82,10,'9th'],[-30,11,'8th'],[22,11,'7th'],[74,11,'6th'],[126,11,'5th'],[160,8,'Madison'],[194,14,'Park'],[230,9,'Lexington'],[266,10,'3rd'],[302,10,'2nd'],[338,10,'1st']].map(([p,w,n])=>({p,w,n}));
const AVE=n=>AVES.find(a=>a.n===n).p;
const gridStart=p=>p<90?560:430;
const STREET=24,S_HOUSTON=430,S_CANAL=300;
const STREETS=[];for(let s=S_HOUSTON;s<SR.s1;s+=STREET)STREETS.push(s);
const wideStreet=s=>Math.round((s-S_HOUSTON)/STREET)%5===0;
const BROADWAY=[[18,-2],[150,6],[300,16],[420,44],[500,140],[548,170],[660,128],[740,74],[850,20],[1000,-30],[1200,-84],[1500,-128],[2000,-150]];
const TIMES_SQ={s:858,p:30};
const rectSP=(s0,s1,p0,p1)=>[[s0,p0],[s1,p0],[s1,p1],[s0,p1]];
// a loosely regular street grid in a rotated local frame, with jittered, sometimes broken lines (the older neighbourhoods)
function organicGrid(o){
 const c=Math.cos(o.ang),sn=Math.sin(o.ang),T=(u,v)=>[o.s+u*c-v*sn,o.p+u*sn+v*c];
 for(let v=-o.ev;v<=o.ev;v+=o.pv*rr(.75,1.25)){const a=rr(-o.eu,-o.eu*.3),b=rr(o.eu*.3,o.eu),j=rr(-1,1)*o.jit;
  const full=rnd()<.7;const u0=full?-o.eu:a,u1=full?o.eu:b;const pts=[];for(let u=u0;u<=u1+1;u+=(u1-u0)/6)pts.push(T(u,v+j*(u-u0)/(u1-u0)+Math.sin(u/50+v)*o.wob));R(pts,o.wv,{kind:'street'});}
 for(let u=-o.eu;u<=o.eu;u+=o.pu*rr(.75,1.3)){const full=rnd()<.6,j=rr(-1,1)*o.jit;const v0=full?-o.ev:rr(-o.ev,-o.ev*.2),v1=full?o.ev:rr(o.ev*.2,o.ev);
  const pts=[];for(let v=v0;v<=v1+1;v+=(v1-v0)/6)pts.push(T(u+j*(v-v0)/(v1-v0)+Math.sin(v/45+u)*o.wob,v));R(pts,o.wu,{kind:'street'});}
}
function buildNetwork(){
 const MAN=manhattanPoly(16);
 // the regular grid north of Houston Street
 clipTo([MAN]);
 for(const s of STREETS){const w=wideStreet(s)?9:6;
  const segs=[];const p0=s<gridStart(-999)?90:-400,p1=400;
  if(s>CP.s0-3&&s<CP.s1){segs.push([p0,CP.p0-1],[CP.p1+1,p1]);}else segs.push([p0,p1]);
  for(const [a,b] of segs)R([[s,a],[s,b]],w,{kind:wideStreet(s)?'crosstown':'street'});}
 for(const a of AVES){const s0=gridStart(a.p)-(a.p<90?0:0),s1=(a.p>CP.p0&&a.p<CP.p1)?CP.s0:SR.s1;R([[s0,a.p],[s1,a.p]],a.w,{kind:'avenue',median:a.n==='Park'?'#8fbf6a':null,medianW:3,name:a.n});}
 unclip();
 // downtown: older, crooked streets
 clipTo([MAN],[-200,-600,S_CANAL+200,1200]);
 organicGrid({s:150,p:40,ang:-.32,eu:260,ev:320,pu:44,pv:34,wu:7,wv:6,jit:6,wob:2});unclip();
 clipTo([MAN],[S_CANAL,-600,S_HOUSTON-S_CANAL+(130),600+90]);
 organicGrid({s:470,p:-120,ang:.48,eu:260,ev:260,pu:40,pv:30,wu:6,wv:6,jit:5,wob:1.5});unclip();
 clipTo([MAN],[S_CANAL,90,S_HOUSTON-S_CANAL,500]);
 organicGrid({s:365,p:250,ang:-.1,eu:120,ev:240,pu:36,pv:40,wu:6,wv:7,jit:4,wob:1});unclip();
 clipTo([MAN]);
 R([[S_CANAL,-400],[S_CANAL,400]],9,{kind:'crosstown'});R([[S_HOUSTON,-400],[S_HOUSTON,400]],10,{kind:'crosstown'});
 R(BROADWAY,10,{kind:'broadway'});
 unclip();
 // the highways along both shores
 const wsh=[],fdr=[];for(let s=70;s<SR.s1;s+=10){wsh.push([s,westEdge(s)+12]);}for(let s=150;s<SR.s1;s+=10){fdr.push([s,eastEdge(s)-11]);}
 clipTo([manhattanPoly(0)]);R(wsh,15,{kind:'highway',median:'#cfc8b8',medianW:1.6,walk:2});R(fdr,12,{kind:'highway',median:'#cfc8b8',medianW:1.2,walk:2});unclip();
 // Brooklyn and Queens
 const BK=shorePoly(bkShore,1);
 clipTo([BK],[-900,-200,NEWTOWN.s+890,2400]);
 organicGrid({s:260,p:bkShore(260)+300,ang:.3,eu:700,ev:420,pu:56,pv:42,wu:7,wv:6,jit:2,wob:0});
 R([[300,bkShore(300)+10],[200,bkShore(300)+200],[40,bkShore(300)+420],[-200,bkShore(300)+600]],11,{kind:'avenue',name:'Flatbush'});
 unclip();
 clipTo([BK],[NEWTOWN.s+12,-200,2400,2400]);
 organicGrid({s:1180,p:bkShore(1180)+280,ang:.62,eu:600,ev:420,pu:58,pv:46,wu:7,wv:7,jit:2,wob:0});
 R(QUEENS_EL,13,{kind:'avenue',name:'Queens Boulevard'});
 unclip();
 const bqe=[];for(let s=-120;s<SR.s1;s+=10){if(Math.abs(s-NEWTOWN.s)<22)continue;bqe.push([s,bkShore(s)+14]);}
 clipTo([BK]);R(bqe.filter(([s])=>s<NEWTOWN.s),12,{kind:'highway',median:'#cfc8b8',medianW:1.2,walk:2});R(bqe.filter(([s])=>s>NEWTOWN.s),12,{kind:'highway',median:'#cfc8b8',medianW:1.2,walk:2});unclip();
 // the Jersey shore
 const NJ=shorePoly(njShore,-1);
 clipTo([NJ],[-900,-1800,1890,1800]);
 organicGrid({s:500,p:njShore(500)-420,ang:-.16,eu:1000,ev:640,pu:60,pv:42,wu:7,wv:6,jit:2,wob:0});
 const njw=[];for(let s=-300;s<1000;s+=10)njw.push([s,njShore(s)-13]);R(njw,11,{kind:'highway',walk:2});
 unclip();
}
// Newtown Creek splits Brooklyn from Queens; the 7 train rides an elevated track up Queens Boulevard.
const NEWTOWN={s:850,w:24};
const QUEENS_EL=[];{const p0=bkShore(1010)+20;for(let k=0;k<=12;k++){QUEENS_EL.push([1010+k*14,p0+k*40]);}}
function paintCreek(){
 const pts=[];for(let k=0;k<=14;k++){const p=bkShore(NEWTOWN.s)-10+k*60;pts.push([NEWTOWN.s+Math.sin(k*.9)*12+k*6,p]);}
 G.strokeStyle='#bdb7ab';G.lineWidth=NEWTOWN.w+7;poly(G,pts,false);G.stroke();G.strokeStyle='#3591bd';G.lineWidth=NEWTOWN.w;G.stroke();
 K.strokeStyle='#fff';K.lineWidth=NEWTOWN.w+16;poly(K,pts,false);K.stroke();
 return pts;
}

// ---------- landmarks ----------
// Landmarks are built in a local frame where +x runs up the island and +z faces east, toward the camera.
const LRY=Math.atan2(NX.x,NX.z);
const LANDMARKS={},plots=[];
function landmark(id,s,p,hs,hp,build,o={}){
 const grp=new THREE.Group();build(grp);const w=F(s,p);grp.position.set(w.x,o.y||0,w.z);grp.rotation.y=LRY+(o.turn||0);
 grp.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;}});scene.add(grp);
 const plot={s,p,hs,hp,id,surface:o.surface===undefined?'#d9d3c7':o.surface,turn:o.turn||0};
 if(o.plot!==false)plots.push(plot);LANDMARKS[id]={grp,plot,w,s,p,pin:o.pin!==false};
}
const BRICK=['#bd6e56','#b06450','#c98466','#a65d49','#c47a5f','#d19473','#c9a58a','#b9a48e'],LIMESTONE=['#e7ddc8','#ddd0b7','#efe6d3','#d8cbb2'],BROWNSTONE=['#8c5c46','#7d513f','#956a52','#a4735a'];

function buildGarden(g){// Madison Square Garden: an oval drum over Penn Station, LED ring and a ribbed roof
 bx(g,flatMat('#cfc8bb'),0,0,0,66,2,44);
 const drum=new THREE.CylinderGeometry(1,1,1,64,1,true);
 g.add(mesh(drum,wallMat('glass','#dfe7f0'),0,15,0,31,26,20.5));
 g.add(mesh(new THREE.CylinderGeometry(1,1,1,64),flatMat('#ece8e2'),0,2.5,0,32,5,21.5));// base
 g.add(mesh(new THREE.CylinderGeometry(1,1,1,64),flatMat('#e7e3dc'),0,28.5,0,32.5,3,22));
 const roof=new THREE.SphereGeometry(1,48,12,0,Math.PI*2,0,Math.PI/2);g.add(mesh(roof,flatMat('#d9d6d0'),0,30,0,31,5,20.5));
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;const r=new THREE.Mesh(GEO.boxg,flatMat('#bfbab2'));r.scale.set(30,.8,.8);r.position.set(Math.cos(a)*15.5,32.2,Math.sin(a)*10.2);r.rotation.y=-a;r.rotation.z=Math.sin(a)*.0;g.add(r);}
 const led=new THREE.Mesh(new THREE.TorusGeometry(1,.035,6,96),glow('#ff4fb0',2.6));led.rotation.x=Math.PI/2;led.scale.set(32.6,21.9,1);led.position.y=26;g.add(led);
 const led2=led.clone();led2.material=glow('#7a4fd6',2.4);led2.position.y=6;g.add(led2);
 // the 7th Avenue entrance with its marquee screens
 bx(g,flatMat('#2d2f38'),-34,0,0,6,9,26);bx(g,glow('#4fe3ff',2),-37.2,9,0,.6,6,24);bx(g,glow('#ff4fb0',2),-37.4,3,-12,.5,6,.5);bx(g,glow('#ff4fb0',2),-37.4,3,12,.5,6,.5);
 text(g,'THE GARDEN',3.4,WHITE,-37.6,10.4,0,-Math.PI/2,.4);
 // Penn Plaza's office slab up the block
 boxWin(g,'glass','#c9d6e2','#c2c8cf',44,0,0,12,64,36);
}
function buildPeach(g){// Peach Records on Times Square: a podium wrapped in screens, a rose-glass tower and the peach
 const W=36,D=32;
 boxWin(g,'glass','#ffd9c9','#e9d6cc',0,0,0,W+4,20,D+4);
 bx(g,flatMat('#e2558f'),0,20,0,W+6,1.6,D+6);
 // billboards on the podium, facing the square
 const ads=[['#ff4fb0','#ffd56b'],['#4fe3ff','#7a4fd6'],['#ffd56b','#ff6a3d']];
 ads.forEach(([a,b],i)=>{bx(g,adMat(a,b,i),-W/2-2.4,3+i*0,(-D/2+6)+i*11,.6,15,10);});
 bx(g,adMat('#7a4fd6','#ff4fb0',5),-6,4,D/2+2.4,22,14,.6);
 const s=new THREE.Shape();const R=6,w=W/2-3,d=D/2-3;s.moveTo(-w+R,-d);s.lineTo(w-R,-d);s.quadraticCurveTo(w,-d,w,-d+R);s.lineTo(w,d-R);s.quadraticCurveTo(w,d,w-R,d);s.lineTo(-w+R,d);s.quadraticCurveTo(-w,d,-w,d-R);s.lineTo(-w,-d+R);s.quadraticCurveTo(-w,-d,-w+R,-d);
 const body=new THREE.ExtrudeGeometry(s,{depth:150,bevelEnabled:false,curveSegments:6});body.rotateX(-Math.PI/2);
 const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 g.add(mesh(body,[flatMat('#f1d6ca'),wallMat('glass','#ffe0d2')],0,21.6,0));
 for(let i=1;i<=5;i++)bx(g,flatMat('#fbe9df'),0,21.6+i*25,0,W-5,1.2,D-5);
 bx(g,flatMat('#f1d6ca'),0,171.6,0,W-10,5,D-10);
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.8:.12}));peach.position.set(0,188,0);peach.scale.set(13,12,13);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(5,201,0);leaf.scale.set(7,1.8,3.5);leaf.rotation.z=.5;g.add(leaf);
 g.add(mesh(GEO.cyl8,flatMat('#6b4a2a'),1,199,0,.8,4,.8));
 text(g,'UNIVERSAL RECORDS',3.6,glow('#ff5f9e',2),0,13,D/2+2.3,0,.6,42.6);
}
// billboard art: bold gradients and shapes, no words
const AD={};
function adMat(a,b,k){const key=a+b+k;if(AD[key])return AD[key];const t=canvasTex(128,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,.85)';if(k%3===0){g.beginPath();g.arc(w*.35,h*.5,w*.22,0,7);g.fill();}else if(k%3===1){g.fillRect(w*.15,h*.6,w*.7,h*.12);g.fillRect(w*.15,h*.3,w*.45,h*.12);}else{g.beginPath();g.moveTo(w*.2,h*.8);g.lineTo(w*.5,h*.2);g.lineTo(w*.8,h*.8);g.fill();}
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,h*.88,w,h*.12);},false);
 return AD[key]=new THREE.MeshStandardMaterial({map:t,emissive:new THREE.Color('#ffffff'),emissiveMap:t,emissiveIntensity:NIGHT?1.5:.35,roughness:.4});}
function buildMet(g){// the Met on Fifth Avenue: Beaux-Arts front, paired columns, banners, the steps and the carpet
 const L=104,D=30;
 boxWin(g,'deco','#efe7d6','#d9cfbd',0,0,-4,L,22,D);
 bx(g,STONE,0,22,-4,L+2,2.2,D+2);
 // central block, a little taller, with three tall arches
 boxWin(g,'deco','#f2ead9','#d9cfbd',0,0,12,40,28,8);bx(g,STONE,0,28,12,42,3,9);
 for(const x of [-12,0,12]){const a=new THREE.Mesh(new THREE.CylinderGeometry(4,4,1,24,1,false,0,Math.PI),flatMat('#3e5f7c'));a.rotation.x=Math.PI/2;a.rotation.z=Math.PI/2;a.position.set(x,18,16.2);a.scale.set(1,.6,1);g.add(a);bx(g,flatMat('#3e5f7c'),x,6,16.1,8,12,.4);}
 for(const x of [-18,-16,-6.5,-5.5,5.5,6.5,16,18])g.add(mesh(GEO.cyl,WHITE,x,14,17.6,1.1,28,1.1));
 // banners
 const bc=['#c43252','#2f6fd1','#f2c14e'];for(let i=0;i<3;i++)bx(g,flatMat(bc[i]),-6+i*6,16,16.6,3.4,9,.3);
 // the steps across the front, with the carpet up the middle
 for(let i=0;i<5;i++)bx(g,STONE,0,0,16+i*2.4,62-i*2,3.2-i*.6,2.4);
 bx(g,flatMat('#c43252'),0,0,22,7,3.4,13);bx(g,flatMat('#c43252'),0,0,32,7,.3,10);
 // the big screen beside the steps
 g.add(mesh(GEO.cyl8,DARK,30,6,30,.5,12,.5));bx(g,adMat('#ff4fb0','#7a4fd6',4),30,10,30,14,8,.6);
 // the glass wing reaching back into the park
 const wing=new THREE.Shape();wing.moveTo(0,0);wing.lineTo(26,0);wing.lineTo(26,10);wing.lineTo(0,18);
 const wg=new THREE.ExtrudeGeometry(wing,{depth:30,bevelEnabled:false});wg.translate(0,0,-15);g.add(mesh(wg,flatMat('#9fc6dc',{roughness:.15,metalness:.3}),36,0,-32,1,1,1,Math.PI/2));
 for(const x of [-52,52]){boxWin(g,'deco','#ebe2cf','#d4c9b6',x,0,-4,12,26,D+4);}
}
function buildCourt(g){// the county courthouse on Foley Square: a hexagon behind a Corinthian portico
 const hex=[];for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.PI/6;hex.push([Math.cos(a)*34,Math.sin(a)*30]);}
 const sh=new THREE.Shape(hex.map(([x,z])=>new THREE.Vector2(x,z)));const geo=new THREE.ExtrudeGeometry(sh,{depth:24,bevelEnabled:false});geo.rotateX(Math.PI/2);geo.translate(0,24,0);
 const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 g.add(new THREE.Mesh(geo,[flatMat('#d9cfbd'),wallMat('deco','#efe5d1')]));
 bx(g,STONE,0,24,0,36,3,30);
 // portico
 bx(g,STONE,0,0,30,52,4,14);for(let i=0;i<4;i++)bx(g,STONE,0,0,38+i*2.4,48-i*2,3.4-i*.8,2.4);
 columns(g,WHITE,-21,21,33,4,20,10,1.5);
 bx(g,STONE,0,24,31,50,3,9);g.add(mesh(GEO.gable,STONE,0,27,31,50,12,9));
 g.add(mesh(GEO.cyl8,WHITE,-30,16,42,.4,32,.4));bx(g,flatMat('#2f4f8c'),-26.5,28,42,7,4.4,.3);
}
function buildPrecinct(g){// a Midtown precinct house: limestone, green lamps, cruisers out front
 boxWin(g,'deco','#ece4d4','#cfc6b6',0,0,-2,46,22,20);
 bx(g,STONE,0,22,-2,48,2,22);bx(g,flatMat('#2f4f8c'),0,8,8.3,46,2.4,.6);
 text(g,'PRECINCT',3,flatMat('#2f4f8c'),0,13,8.4,0,.4);
 for(const x of [-6,6]){g.add(mesh(GEO.cyl8,DARK,x,2.5,10,.3,5,.3));g.add(mesh(GEO.sphere,glow('#4fdc84',2.4),x,5.6,10,1,1,1));}
 for(let i=0;i<4;i++){const x=-17+i*11.5,z=14;bx(g,flatMat('#f8f8fb'),x,0,z,9,3.2,4.6);bx(g,flatMat('#2f4f8c'),x,1.2,z,9.1,.8,4.7);bx(g,flatMat('#1d2333'),x+.6,3.2,z,4.6,1.8,4.2);bx(g,glow(i%2?'#ff3b3b':'#3b7bff',3),x+.6,5,z,1.2,.6,3.6);}
 g.add(mesh(GEO.cyl8,flatMat('#9aa3b2'),-18,30,-8,.5,16,.5));
}
function buildClub(g){// Velour, a converted Lower East Side warehouse with neon and a rooftop
 boxWin(g,'brick','#5c3c74','#3f2a52',0,0,0,40,18,30);
 bx(g,flatMat('#2a1d38'),0,18,0,42,1.6,32);
 const neon=glow('#ff3fd0',3),neon2=glow('#4fe3ff',3);
 bx(g,neon,0,17.4,15.2,40,.8,.5);bx(g,neon,20.2,17.4,0,.5,.8,30);bx(g,neon2,0,2.4,15.2,40,.5,.5);
 text(g,'HALCYON',6.4,neon,0,7,15.3,0,1);
 bx(g,flatMat('#b3123f'),0,0,21,7,.3,12);for(let i=0;i<5;i++){g.add(mesh(GEO.cyl8,GOLD,-4.5,1.5,16.5+i*2.6,.3,3,.3));g.add(mesh(GEO.cyl8,GOLD,4.5,1.5,16.5+i*2.6,.3,3,.3));}
 bx(g,flatMat('#7fd4e8',{roughness:.1}),-9,19.6,-5,14,.6,10);
 for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,flatMat('#ffd56b',{emissive:new THREE.Color('#ffd56b'),emissiveIntensity:NIGHT?2:.2}),6+i*3.5,20.4,-8,.9,.9,.9));
 waterTower(g,10,19.6,6,.9);
}
function buildStudio(g){// Starlight Studios in Chelsea: glass and a gold star
 boxWin(g,'glass','#d7e6f7','#cfd6e2',0,0,0,34,26,32);
 boxWin(g,'brick','#3a4560','#2b3346',10,0,6,16,16,18);
 bx(g,flatMat('#f6f2ea'),-6,26,0,18,8,16);
 const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?6:14,a=i*Math.PI/5-Math.PI/2;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:3,bevelEnabled:true,bevelSize:.8,bevelThickness:.8}),new THREE.MeshStandardMaterial({color:'#ffd24a',metalness:.6,roughness:.25,emissive:new THREE.Color('#ffb81a'),emissiveIntensity:NIGHT?1.4:.2}));
 star.position.set(-6,50,0);g.add(star);g.add(mesh(GEO.cyl8,DARK,-6,38,-1,.8,8,.8));
 text(g,'HUDSON SOUND',3.4,flatMat('#22304a'),-4,27,8.2,0,.6,30.7);
 g.add(mesh(new THREE.SphereGeometry(5,16,8,0,Math.PI*2,0,1.1),WHITE,10,17,4).rotateX(-.9));
}
function buildBacklot(g){// film stages in Queens, with a water tower and the gate
 const cream=flatMat('#f1e7d2'),roof=flatMat('#cfc4ad');
 [[-40,-24],[0,-24],[40,-24],[-40,24],[0,24]].forEach(([x,z],i)=>{bx(g,cream,x,0,z,32,20,38);const r=new THREE.Mesh(new THREE.CylinderGeometry(16,16,38,24,1,false,0,Math.PI),roof);r.rotation.z=Math.PI/2;r.rotation.y=Math.PI/2;r.position.set(x,20,z);r.scale.set(1,1,.42);g.add(r);
  text(g,String(i+1),9,flatMat('#c85a2e'),x,4,z+19.2,0,.5);});
 for(const [dx,dz] of [[-5,-5],[5,-5],[-5,5],[5,5]])g.add(mesh(GEO.cyl8,flatMat('#8a8f99'),44+dx,15,24+dz,.7,30,.7));
 g.add(mesh(new THREE.CylinderGeometry(10,10,15,24),flatMat('#e8e2d4'),44,37,24));g.add(mesh(new THREE.ConeGeometry(11,7,24),flatMat('#c85a2e'),44,48,24));
 text(g,'NY',7,flatMat('#c85a2e'),44,33,34.2,0,.5);
 bx(g,cream,-26,0,58,5,15,5);bx(g,cream,26,0,58,5,15,5);bx(g,flatMat('#c85a2e'),0,15,58,58,5,5);
 text(g,'QUEENS STUDIO LOT',3.6,WHITE,0,15.6,60.6,0,.4,58);
 for(let i=0;i<4;i++)bx(g,WHITE,78,0,-36+i*14,7,5,18);
}
function buildYacht(g){
 const hull=new THREE.Shape();hull.moveTo(-34,-9);hull.lineTo(22,-9);hull.quadraticCurveTo(40,-6,46,0);hull.quadraticCurveTo(40,6,22,9);hull.lineTo(-34,9);hull.lineTo(-34,-9);
 const h=new THREE.ExtrudeGeometry(hull,{depth:7,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2});h.rotateX(-Math.PI/2);
 g.add(mesh(h,WHITE,0,-1,0));bx(g,flatMat('#1f3550'),5,4,0,74,1.6,18.6);
 const deck=(x,y,w,d,hh)=>{const s=new THREE.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2-6,-d/2);s.quadraticCurveTo(w/2,0,w/2-6,d/2);s.lineTo(-w/2,d/2);const e=new THREE.ExtrudeGeometry(s,{depth:hh,bevelEnabled:false});e.rotateX(-Math.PI/2);g.add(mesh(e,WHITE,x,y,0));bx(g,flatMat('#1f3550'),x+1,y+hh*.35,0,w-8,hh*.45,d+.4);};
 deck(-2,6,52,15,5);deck(-6,11,36,12,4.4);deck(-10,15.4,20,9,3.6);
 g.add(mesh(GEO.cyl8,WHITE,-8,22,0,.6,6,.6));bx(g,flatMat('#7fd4e8',{roughness:.1}),-24,6.1,0,8,.4,8);
 // helipad on the bow
 g.add(mesh(new THREE.CylinderGeometry(6,6,.5,24),flatMat('#3c4250'),26,6.2,0));
}
function buildJet(g){
 const w=WHITE,trim=flatMat('#5872a8');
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
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-30,0,-48,70,14,22);bx(g,WHITE,-30,14,-48,74,2,26);
 const h=new THREE.Mesh(new THREE.CylinderGeometry(22,22,44,24,1,false,0,Math.PI),flatMat('#c9ced8'));h.rotation.z=Math.PI/2;h.rotation.y=Math.PI/2;h.position.set(52,0,-46);g.add(h);
 text(g,'JFK',5,flatMat('#5872a8'),-30,6,-36.8,0,.5);
 g.add(mesh(GEO.cyl,WHITE,-82,16,-40,4,32,4));g.add(mesh(new THREE.CylinderGeometry(8,6,7,12),GLASSD,-82,35,-40));g.add(mesh(new THREE.CylinderGeometry(9,9,1.5,12),WHITE,-82,39,-40));
}
function buildHome(g){// your home: a pencil-thin tower on Billionaires' Row, the penthouse lit up at the top
 const W=16,D=24;
 boxWin(g,'deco','#d9c2a8','#c9b49a',0,0,0,W+16,16,D+10);
 bx(g,flatMat('#b08a5e',{metalness:.4,roughness:.4}),0,16,0,W+17,1.2,D+11);
 const tw=(y0,h,w,d)=>{boxWin(g,'deco','#e9d8c2','#d8c4aa',0,y0,0,w,h,d);for(const sx of [-1,1])bx(g,flatMat('#b08a5e',{metalness:.45,roughness:.35}),sx*(w/2+.3),y0,0,.6,h,d*.6);};
 tw(17,190,W,D);tw(207,50,W,D-5);tw(257,30,W,D-10);tw(287,16,W,D-14);
 bx(g,new THREE.MeshStandardMaterial({color:'#ffe9b5',emissive:new THREE.Color('#ffd27a'),emissiveIntensity:NIGHT?2.2:.25,roughness:.3}),0,288,0,W+.3,12,D-13.7);
 bx(g,flatMat('#b08a5e',{metalness:.45,roughness:.35}),0,303,0,W,2,D-14);
 // a terrace pool on the podium
 bx(g,new THREE.MeshStandardMaterial({color:'#3fc3e6',roughness:.08,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.2:.12}),0,17.3,D/2+2.5,W+8,.4,3.5);
}
function waterTower(g,x,y,z,s=1){// the wooden water tank on a steel stand that tops so many New York roofs
 const wood=flatMat('#8a6b52'),dark=flatMat('#5a4636');
 for(const [dx,dz] of [[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]])g.add(mesh(GEO.cyl8,dark,x+dx*s,y+2*s,z+dz*s,.25*s,4*s,.25*s));
 g.add(mesh(GEO.cyl,wood,x,y+6.5*s,z,2.6*s,5*s,2.6*s));g.add(mesh(GEO.cone,dark,x,y+10*s,z,2.9*s,2.2*s,2.9*s));
}

// ---------- plots, parks and plazas on the ground ----------
function paintPlots(){
 for(const p of plots){const r=spRectSP(p.s,p.p,p.hs*2,p.hp*2,p.turn);
  if(p.surface){G.fillStyle=WALK;poly(G,spRectSP(p.s,p.p,p.hs*2+5,p.hp*2+5,p.turn));G.fill();G.fillStyle=p.surface;poly(G,r);G.fill();}
  K.fillStyle='#fff';poly(K,spRectSP(p.s,p.p,p.hs*2+4,p.hp*2+4,p.turn));K.fill();}
}
function spRectSP(s,p,ls,lp,a=0){const c=Math.cos(a),sn=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const ds=i*ls/2,dp=j*lp/2;return [s+ds*c-dp*sn,p+ds*sn+dp*c];});}
const parkTrees=[];
function paintParks(){
 // Central Park: lawns, the Lake, the Reservoir, ball fields, a loop drive and winding paths
 const cpr=rectSP(CP.s0,CP.s1,CP.p0,CP.p1);
 G.fillStyle='#d2cbbb';poly(G,rectSP(CP.s0-3,CP.s1+3,CP.p0-3,CP.p1+3));G.fill();
 G.fillStyle='#9fc878';poly(G,cpr);G.fill();
 K.fillStyle='#fff';poly(K,rectSP(CP.s0-4,CP.s1+4,CP.p0-4,CP.p1+4));K.fill();
 G.save();poly(G,cpr);G.clip();
 G.fillStyle='#b5d58c';poly(G,ellipsePoly(1062,26,40,34));G.fill();// Sheep Meadow
 poly(G,ellipsePoly(1330,60,70,46));G.fill();// the Great Lawn
 G.fillStyle='#d8b98a';for(const [s,p] of [[1300,30],[1300,90],[1360,30],[1360,90]]){G.beginPath();G.moveTo(s-9,p);G.lineTo(s,p-9);G.lineTo(s+9,p);G.lineTo(s,p+9);G.closePath();G.fill();}
 // the drive
 G.strokeStyle='#a9a8a6';G.lineWidth=5;poly(G,spRectSP((CP.s0+CP.s1)/2,(CP.p0+CP.p1)/2,CP.s1-CP.s0-24,CP.p1-CP.p0-22),true);G.stroke();
 // winding paths
 G.strokeStyle='#efe6d2';G.lineWidth=2.4;
 for(let k=0;k<26;k++){const s0=rr(CP.s0,CP.s1),p0=rr(CP.p0,CP.p1);const pts=[[s0,p0]];let a=rr(0,7);for(let n=0;n<8;n++){a+=rr(-.7,.7);const q=pts.at(-1);pts.push([q[0]+Math.cos(a)*22,q[1]+Math.sin(a)*14]);}
  G.beginPath();G.moveTo(...pts[0]);for(let n=1;n<pts.length-1;n++){const m=[(pts[n][0]+pts[n+1][0])/2,(pts[n][1]+pts[n+1][1])/2];G.quadraticCurveTo(pts[n][0],pts[n][1],m[0],m[1]);}G.stroke();}
 // the Mall and Bethesda Terrace
 G.strokeStyle='#e9dfc9';G.lineWidth=5;poly(G,[[1035,72],[1112,56]],false);G.stroke();G.fillStyle='#e3d8c2';poly(G,ellipsePoly(1122,50,10,9));G.fill();
 // water
 G.fillStyle='#4aa7cf';poly(G,LAKE);G.fill();G.strokeStyle='#d8ccb0';G.lineWidth=1.4;G.stroke();
 G.strokeStyle='#d9c49a';G.lineWidth=5;poly(G,ellipsePoly(RESERVOIR.s,RESERVOIR.p,RESERVOIR.rs+4,RESERVOIR.rp+4));G.stroke();
 G.fillStyle='#3e9cc8';poly(G,ellipsePoly(RESERVOIR.s,RESERVOIR.p,RESERVOIR.rs,RESERVOIR.rp));G.fill();
 G.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<60;i++){const a=rnd()*7,r=Math.sqrt(rnd())*.9;G.fillRect(RESERVOIR.s+Math.cos(a)*r*RESERVOIR.rs,RESERVOIR.p+Math.sin(a)*r*RESERVOIR.rp,rr(4,9),.8);}
 // grey rock outcrops
 G.fillStyle='#b8b3a8';for(let i=0;i<22;i++){const s=rr(CP.s0+10,CP.s1-10),p=rr(CP.p0+8,CP.p1-8);if(inPolySP(s,p,LAKE)||Math.hypot((s-RESERVOIR.s)/RESERVOIR.rs,(p-RESERVOIR.p)/RESERVOIR.rp)<1.1)continue;poly(G,ellipsePoly(s,p,rr(3,7),rr(2,5),8));G.fill();}
 G.restore();
 // trees: clumps around the edges and between the lawns, never on the water or the big lawns
 for(let i=0;i<900;i++){const s=rr(CP.s0+5,CP.s1-5),p=rr(CP.p0+4,CP.p1-4);
  if(inPolySP(s,p,LAKE)||Math.hypot((s-RESERVOIR.s)/(RESERVOIR.rs+8),(p-RESERVOIR.p)/(RESERVOIR.rp+8))<1)continue;
  if(Math.hypot((s-1062)/42,(p-26)/36)<1||Math.hypot((s-1330)/74,(p-60)/50)<1)continue;
  const clump=.5+.5*Math.sin(s/37)*Math.cos(p/23+s/90);if(rnd()>clump*.9+.1)continue;
  parkTrees.push([s,p,rr(.75,1.1)]);}
 // the small squares
 for(const q of SQUARES){G.fillStyle='#d2cbbb';poly(G,ellipsePoly(q.s,q.p,q.rs+2,q.rp+2));G.fill();G.fillStyle=q.id==='union'||q.id==='wsp'?'#c9c0ae':'#a3c97c';poly(G,ellipsePoly(q.s,q.p,q.rs,q.rp));G.fill();
  K.fillStyle='#fff';poly(K,ellipsePoly(q.s,q.p,q.rs+3,q.rp+3));K.fill();
  if(q.id==='union'||q.id==='wsp'){G.fillStyle='#a3c97c';for(const [ds,dp] of [[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){poly(G,ellipsePoly(q.s+ds*q.rs*.9,q.p+dp*q.rp*.9,q.rs*.38,q.rp*.36));G.fill();}
   G.fillStyle='#e7dfcf';poly(G,ellipsePoly(q.s,q.p,7,7));G.fill();G.fillStyle='#6fc3e0';poly(G,ellipsePoly(q.s,q.p,4,4));G.fill();}
  const n=Math.round(q.rs*q.rp/70);for(let i=0;i<n;i++){const a=rnd()*7,r=Math.sqrt(rnd())*.85;if(r<.35&&(q.id==='union'||q.id==='wsp'))continue;parkTrees.push([q.s+Math.cos(a)*r*q.rs,q.p+Math.sin(a)*r*q.rp,rr(.7,.95)]);}}
 // Times Square: the pedestrian plazas between Broadway and Seventh Avenue
 G.fillStyle='#c9b9a6';poly(G,[[820,24],[858,12],[900,24],[858,34]]);G.fill();
 G.fillStyle='#c8463f';poly(G,spRectSP(872,24,8,10));G.fill();
}
// ---------- the build mask: read once, then mark buildings as they go up ----------
let MASK,OCC,MWID,MHGT;
function readMask(){MWID=maskCanvas.width;MHGT=maskCanvas.height;MASK=K.getImageData(0,0,MWID,MHGT).data;OCC=new Uint8Array(MWID*MHGT);}
const mIdx=(x,z)=>{const u=Math.floor((x-WB.x0)*MS),v=Math.floor((z-WB.z0)*MS);if(u<0||v<0||u>=MWID||v>=MHGT)return -1;return v*MWID+u;};
function spFree(s,p){const w=F(s,p),i=mIdx(w.x,w.z);return i>=0&&MASK[i*4]<100&&!OCC[i];}
function rectFree(s,p,ls,lp,a=0){const c=Math.cos(a),sn=Math.sin(a);for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const ds=(i/4-.5)*ls,dp=(j/4-.5)*lp;if(!spFree(s+ds*c-dp*sn,p+ds*sn+dp*c))return false;}return true;}
function occupy(s,p,ls,lp,a=0){const c=Math.cos(a),sn=Math.sin(a);for(let ds=-ls/2;ds<=ls/2;ds+=.7)for(let dp=-lp/2;dp<=lp/2;dp+=.7){const w=F(s+ds*c-dp*sn,p+ds*sn+dp*c),i=mIdx(w.x,w.z);if(i>=0)OCC[i]=1;}}

// ---------- generic buildings ----------
const PAL={
 roofFlat:['#cfc9bf','#c4beb4','#d8d2c8','#b9bfc3','#d3c9bb','#bdb4a6'],
 glass:['#c9dbe8','#d4e3ec','#b9cad8','#dfe6ea','#cfd8de','#e7dcd0'],
 tar:['#8f9196','#9a9a9a','#86888e'],
};
let LRECTS=[];
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
function landmarkRects(){const r=[];for(const id in LANDMARKS){if(!LANDMARKS[id].pin)continue;const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);r.push({...screenRect(b),id});}return r;}
// would a building this tall here hide a landmark people need to tap?
function hidesLandmark(s,p,ls,lp,h){
 const pts=spRect(s,p,ls,lp);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,z] of pts)for(const y of [0,h]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}
 const foot=spm(s,p).y;return LRECTS.some(L=>x1>L.x0-4&&x0<L.x1+4&&y1>L.y0-26&&y0<L.y1-10&&foot>L.foot.y+4);
}
const buildingsLog=[];// for night lights and rooftop details
function zoneAt(s,p){
 if(inManhattan(s,p)){
  if(s<290)return Math.hypot(s-150,p+10)<230?'fidi':'old';
  if(s<640)return (Math.hypot(s-540,p-150)<60)?'mid':'village';
  if(s<700)return 'mid';
  if(s<990)return 'midtown';
  return 'uptown';
 }
 if(inNJ(s,p)){{const d=njShore(s)-p;if(s>1000&&d>64)return 'palis';if(s>1012&&d>22)return 'none';}if(s<330&&p>njShore(s)-260)return 'jctowers';return 'nj';}
 if(inBK(s,p)){
  if(s>NEWTOWN.s){if(s<1250&&p<bkShore(s)+170)return 'lic';return 'queens';}
  if(s>140&&s<340&&p<bkShore(s)+110)return 'dumbo';
  if(s>130&&s<420&&p>bkShore(s)+110&&p<bkShore(s)+330)return 'bkdown';
  return 'brownstone';
 }
 return 'none';
}
function heightFor(zone,s,p){
 switch(zone){
  case 'fidi':{const t=1-Math.hypot(s-150,p+10)/230;return rr(40,90)+t*rr(40,170);}
  case 'old':return rr(22,50);
  case 'village':return rnd()<.12?rr(45,80):rr(16,40);
  case 'mid':return rnd()<.25?rr(70,130):rr(30,70);
  case 'midtown':{const t=Math.max(0,1-Math.hypot((s-860)/180,(p-90)/260));return rr(45,90)+t*rr(40,170)*(rnd()<.6?1:.4);}
  case 'uptown':{const park=(p>CP.p0-40&&p<CP.p0)||(p>CP.p1&&p<CP.p1+40);return rnd()<.08?rr(70,110):park?rr(36,70):rnd()<.5?rr(16,30):rr(28,48);}
  case 'jctowers':return rnd()<.55?rr(70,170):rr(24,50);
  case 'nj':return rnd()<.06?rr(30,48):rr(8,14);
  case 'palis':{const d=njShore(s)-p;return d<100&&rnd()<.35?rr(60,120):rnd()<.1?rr(18,30):rr(7,11);}
  case 'roosevelt':return rr(18,40);
  case 'dumbo':return rr(20,38);
  case 'bkdown':return rnd()<.4?rr(60,130):rr(24,50);
  case 'brownstone':return rnd()<.06?rr(26,40):rr(9,14);
  case 'lic':return rnd()<.6?rr(70,150):rr(18,36);
  case 'queens':return rnd()<.08?rr(28,46):rr(8,13);
 }
 return 12;
}
function styleFor(zone,h){
 if(zone==='brownstone')return {kind:'brick',col:rnd()<.55?pick(BROWNSTONE):pick(BRICK)};
 if(zone==='dumbo')return {kind:'brick',col:pick(BRICK)};
 if(h>90&&rnd()<.62)return {kind:'glass',col:pick(PAL.glass)};
 if((zone==='uptown'&&rnd()<.45)||((zone==='midtown'||zone==='fidi')&&rnd()<.5))return {kind:'deco',col:pick(LIMESTONE)};
 if(rnd()<.18)return {kind:'glass',col:pick(PAL.glass)};
 return {kind:rnd()<.72?'brick':'plain',col:rnd()<.72?pick(BRICK):pick(LIMESTONE)};
}
function building(s,p,ls,lp,a,zone){
 let h=heightFor(zone,s,p);const big=['midtown','fidi','jctowers','lic','bkdown','mid'].includes(zone)&&ls*lp>300;h=Math.min(h,Math.min(ls,lp)*(big?10:4.2)+(big?30:14));
 const low=['nj','queens','brownstone'].includes(zone)||(zone==='palis'&&h<20);if(low)h=Math.min(h,Math.min(ls,lp)*1.3+4);if(['lic','bkdown','jctowers'].includes(zone)&&ls*lp<300)h=Math.min(h,rr(12,24),Math.min(ls,lp)*1.6+6);
 const base=zone==='palis'?palisade(s,p)-1:0;
 let tries=0;while(hidesLandmark(s,p,ls,lp,h)&&tries<6){h*=.65;tries++;}
 if(hidesLandmark(s,p,ls,lp,h)){if(h<9)return;h=Math.min(h,9);}
 const st=styleFor(zone,h),wm=wallMat(st.kind,st.col),roof=flatMat(st.kind==='glass'?pick(PAL.roofFlat):pick([...PAL.roofFlat,...PAL.tar]));
 const W=ls-1.2,D=lp-1.2;
 sbox(wm,roof,s,p,base,W,D,h,a);
 let top=h+base,tw=W,td=D;
 // wedding-cake setbacks on the tall ones
 if(h>70&&rnd()<.8){const n=1+Math.floor(rnd()*3);for(let i=0;i<n&&tw>8&&td>8;i++){tw*=rr(.68,.86);td*=rr(.68,.86);const hh=rr(12,36);sbox(wm,roof,s,p,top,tw,td,hh,a);top+=hh;}
  if(top>140&&rnd()<.45)addGeo(STEEL,GEO.cyl8,M4(F(s,p).x,top+10,F(s,p).z,0,.7,20,.7));}
 else if(st.kind!=='glass'&&h>14)sbox(flatMat('#e8e0d0'),flatMat('#e8e0d0'),s,p,top,W+.8,D+.8,1.1,a);// cornice
 // roofs: water towers, plant boxes, the odd garden
 const w=F(s,p);
 if(st.kind!=='glass'&&h<80&&h>13&&zone!=='palis'&&rnd()<.42){const g=new THREE.Group();waterTower(g,0,0,0,rr(.75,1.05));g.position.set(w.x+rr(-.25,.25)*W*AX.x,top,w.z+rr(-.25,.25)*W*AX.z);g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)addGeo(o.material,o.geometry,o.matrixWorld);});}
 const nb=Math.floor(rr(0,3));for(let i=0;i<nb;i++){const sz=rr(2,4.5);sbox(flatMat('#b9bcc2'),flatMat('#a9adb3'),s+rr(-.3,.3)*tw,p+rr(-.3,.3)*td,top,sz,sz,rr(1.5,3),a);}
 if(st.kind!=='glass'&&h<60&&rnd()<.1)sbox(flatMat('#8fbe6a'),flatMat('#8fbe6a'),s,p,top,tw*.6,td*.6,.5,a);
 // shop awnings on the low streets
 if((zone==='village'||zone==='brownstone'||zone==='old'||zone==='mid')&&rnd()<.35){const c=pick(['#2f6f4f','#8a2b2b','#2f4f8c','#d8a028','#3a3a3a','#c2523c']);const q=spRect(s,p+D/2+.9,W*.75,1.8,a);prism(flatMat(c),flatMat(c),q,4,.6);}
 buildingsLog.push({s,p,ls:W,lp:D,a,h:top,kind:st.kind});
 occupy(s,p,ls,lp,a);
}
// pack lots along a rotated lattice; a lot that doesn't fit is split and tried again
function pack(o){
 const c=Math.cos(o.ang),sn=Math.sin(o.ang);
 for(let u=-o.eu;u<=o.eu;u+=o.cu)for(let v=-o.ev;v<=o.ev;v+=o.cv){
  const s=o.s+u*c-v*sn,p=o.p+u*sn+v*c;if(!spInFrame(s,p,170))continue;if(o.where&&!o.where(s,p))continue;
  tryLot(s,p,o.cu,o.cv,o.ang,0,o);
 }
}
function tryLot(s,p,ls,lp,a,depth,o){
 const zone=o.zone?o.zone(s,p):zoneAt(s,p);if(zone==='none')return;
 const gap=o.gap??1.5;
 if(rectFree(s,p,ls-gap,lp-gap,a)){building(s,p,ls-gap,lp-gap,a,zone);return;}
 if(depth>=(o.deep||2)||ls<7||lp<7)return;
 const c=Math.cos(a),sn=Math.sin(a);
 for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const ds=i*ls/4,dp=j*lp/4;tryLot(s+ds*c-dp*sn,p+ds*sn+dp*c,ls/2,lp/2,a,depth+1,o);}
}
function buildCity(){
 LRECTS=landmarkRects();
 // Manhattan's grid: each block between two avenues and two streets, split into lots across it
 for(let i=0;i<AVES.length-1;i++)for(const s0 of STREETS){
  const a0=AVES[i],a1=AVES[i+1],s1=s0+STREET;
  const p0=a0.p+a0.w/2+4.6,p1=a1.p-a1.w/2-4.6,q0=s0+(wideStreet(s0)?4.5:3)+4.6,q1=s1-(wideStreet(s1)?4.5:3)-4.6;
  if(!spInFrame((q0+q1)/2,(p0+p1)/2,170)||q0<gridStart((p0+p1)/2))continue;
  const up=(q0+q1)/2>990;const n=Math.max(1,Math.round((p1-p0)/(up?rr(17,34):rr(13,22))));const tall=zoneAt((q0+q1)/2,(p0+p1)/2)==='midtown'&&rnd()<.22;
  if(tall){tryLot((q0+q1)/2,(p0+p1)/2,q1-q0,p1-p0,0,1,{});continue;}
  const cuts=[p0];for(let k=1;k<n;k++)cuts.push(p0+(p1-p0)*k/n+rr(-2,2));cuts.push(p1);
  for(let k=0;k<n;k++)tryLot((q0+q1)/2,(cuts[k]+cuts[k+1])/2,q1-q0,cuts[k+1]-cuts[k],0,1,{gap:.4});
 }
 // the blocks west of Twelfth Avenue and east of First
 pack({s:900,p:-262,ang:0,eu:900,ev:24,cu:20,cv:16,where:(s,p)=>s>gridStart(p)});
 pack({s:900,p:356,ang:0,eu:900,ev:20,cu:20,cv:16,where:(s,p)=>s>gridStart(p)});
 // downtown's crooked blocks
 pack({s:150,p:30,ang:-.32,eu:300,ev:340,cu:20,cv:18,where:(s,p)=>s<S_CANAL+4});
 pack({s:470,p:-120,ang:.48,eu:300,ev:300,cu:17,cv:15,where:(s,p)=>s>=S_CANAL-4&&s<560&&p<92});
 pack({s:365,p:250,ang:-.1,eu:140,ev:260,cu:16,cv:18,where:(s,p)=>s>=S_CANAL-4&&s<S_HOUSTON+4&&p>=88});
 // Brooklyn brownstones and Queens
 pack({s:260,p:bkShore(260)+300,ang:.3,eu:720,ev:440,cu:9,cv:8,gap:1,deep:2,where:(s,p)=>s<NEWTOWN.s});
 pack({s:1180,p:bkShore(1180)+280,ang:.62,eu:620,ev:440,cu:10,cv:9,gap:1,deep:2,where:(s,p)=>s>NEWTOWN.s});
 // the Jersey shore
 pack({s:500,p:njShore(500)-420,ang:-.16,eu:1000,ev:640,cu:9,cv:8,gap:1,deep:2,where:(s,p)=>s<=1012||njShore(s)-p<22});
 pack({s:PG.s,p:PG.p,ang:PG.a,eu:696,ev:605,cu:12,cv:11,zone:()=>'palis',gap:1.5,deep:1,where:(s,p)=>{if(!(s>1030&&njShore(s)-p>66))return false;const [u,v]=PG.uv(s,p),iu=Math.round(u/12),iv=Math.round(v/11);return iu%5!==0&&iv%4!==0;}});
 // Roosevelt Island
 pack({s:1230,p:(eastEdge(1230)+bkShore(1230))/2+6,ang:0,eu:270,ev:20,cu:26,cv:16,zone:()=>'roosevelt',where:(s,p)=>inRoosevelt(s,p,-3)});
}

// ---------- skyline icons (scenery, no pins) ----------
function placeGroup(build,s,p,o={}){const g=new THREE.Group();build(g);const w=F(s,p);g.position.set(w.x,0,w.z);g.rotation.y=LRY+(o.turn||0);g.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});scene.add(g);if(o.plot)plots.push({s,p,hs:o.plot[0],hp:o.plot[1],surface:o.surface??null,turn:o.turn||0});return g;}
function buildEmpire(g){
 const lime=wallMat('deco','#e6dccb'),r=flatMat('#cfc5b2');
 const tier=(y,h,w,d)=>{const o=boxWin(g,'deco','#e6dccb','#cfc5b2',0,y,0,w,h,d);return y+h;};
 let y=tier(0,22,46,24);y=tier(y,12,36,20);y=tier(y,150,26,17);y=tier(y,14,20,13);y=tier(y,12,15,10);y=tier(y,9,11,8);
 // the mast and antenna, lit at night
 g.add(mesh(new THREE.CylinderGeometry(3.2,4,22,8),flatMat('#dcd4c4'),0,y+11,0));
 g.add(mesh(new THREE.CylinderGeometry(4.2,4.2,5,8),glow(NIGHT?'#ff7ac8':'#e9e2d2',NIGHT?1.8:.2),0,y+8,0));
 g.add(mesh(new THREE.ConeGeometry(2.6,10,8),flatMat('#cfc6b5'),0,y+27,0));g.add(mesh(GEO.cyl8,STEEL,0,y+46,0,.5,30,.5));
 for(let i=0;i<4;i++)bx(g,flatMat('#cfc5b2'),0,60+i*30,8.6,.8,28,.4);
}
function buildChrysler(g){
 const steel=new THREE.MeshStandardMaterial({color:'#dfe3e8',metalness:.85,roughness:.22,envMap:ENV,envMapIntensity:.9});
 boxWin(g,'deco','#ece6da','#d8d0c2',0,0,0,40,30,24);boxWin(g,'deco','#ece6da','#d8d0c2',0,30,0,22,140,20);
 let y=170;
 for(let i=0;i<6;i++){const r=10-i*1.55,h=7-i*.4;
  const arch=new THREE.CylinderGeometry(r*.92,r,h,4,1);arch.rotateY(Math.PI/4);g.add(mesh(arch,steel,0,y+h/2,0));
  // the sunburst windows: little lit triangles on each face
  for(let f=0;f<4;f++){const a=f*Math.PI/2;const tri=new THREE.Mesh(new THREE.ConeGeometry(1.2,2.6,3),glow(NIGHT?'#fff1b8':'#3c4e66',NIGHT?2:.05));tri.position.set(Math.sin(a)*(r*.72),y+h*.55,Math.cos(a)*(r*.72));g.add(tri);}
  y+=h;}
 g.add(mesh(new THREE.ConeGeometry(2.2,34,8),steel,0,y+17,0));
 for(const [x,z] of [[11,10.5],[-11,10.5],[11,-10.5],[-11,-10.5]])g.add(mesh(GEO.sphere,steel,x,170,z,1.4,1.4,1.4));
}
function buildWTC(g){// One World Trade Center: a square base twisting up into a tapered glass prism, then the spire
 const glass=new THREE.MeshStandardMaterial({color:'#bcd4e6',metalness:.55,roughness:.15,envMap:ENV,envMapIntensity:NIGHT?.1:.8});
 boxWin(g,'glass','#cfdfea','#c9d1d8',0,0,0,30,30,30);
 const body=new THREE.CylinderGeometry(14.5,21.2,270,4,6);body.rotateY(Math.PI/4);
 const pos=body.attributes.position;for(let i=0;i<pos.count;i++){const yy=pos.getY(i),t=(yy+135)/270,a=t*Math.PI/4,x=pos.getX(i),z=pos.getZ(i);pos.setXYZ(i,x*Math.cos(a)-z*Math.sin(a),yy,x*Math.sin(a)+z*Math.cos(a));}body.computeVertexNormals();
 const b=mesh(body,glass,0,30+135,0);g.add(b);
 if(NIGHT){const lit=new THREE.Mesh(body,new THREE.MeshBasicMaterial({color:'#ffe9b5',map:TEXL.glass,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false}));lit.position.copy(b.position);lit.scale.setScalar(1.002);g.add(lit);}
 bx(g,flatMat('#dfe3e8'),0,300,0,20,3,20);g.add(mesh(GEO.cyl8,STEEL,0,325,0,1.2,48,1.2));g.add(mesh(GEO.sphere,glow('#ffffff',2),0,350,0,1.4,1.4,1.4));
}
function buildMemorial(g){// the two memorial pools, side by side in a grove
 for(const x of [-26,26]){bx(g,flatMat('#2b2f36'),x,0,40,26,1,26);bx(g,flatMat('#3a6f99',{roughness:.1,metalness:.2}),x,.2,40,22,1,22);bx(g,flatMat('#1d2229'),x,.3,40,6,1,6);}
}
function buildFlatiron(g){// the wedge where Broadway crosses Fifth
 const pts=[[-24,-7],[22,-1.5],[22.6,0],[22,1.5],[-24,7]];
 const sh=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,z)));const geo=new THREE.ExtrudeGeometry(sh,{depth:84,bevelEnabled:false});geo.rotateX(Math.PI/2);geo.translate(0,84,0);
 const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4/TILE,uv.getY(i)/4.4/TILE);
 g.add(new THREE.Mesh(geo,[flatMat('#cfc3ad'),wallMat('deco','#e7dcc6')]));
 const top=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x*1.04,z*1.12))),{depth:2.4,bevelEnabled:false});top.rotateX(Math.PI/2);top.translate(0,86.4,0);g.add(new THREE.Mesh(top,flatMat('#ddd2bb')));
}
function buildArch(g){// Washington Square Arch
 const m=flatMat('#f1ece2');bx(g,m,-6,0,0,4,14,4);bx(g,m,6,0,0,4,14,4);bx(g,m,0,14,0,16,6,4.2);bx(g,flatMat('#e5ded1'),0,20,0,16.6,1,4.6);
}
function buildVessel(g){// the honeycomb stair sculpture at Hudson Yards
 const cop=new THREE.MeshStandardMaterial({color:'#c9774a',metalness:.6,roughness:.35});
 g.add(mesh(new THREE.CylinderGeometry(9,4,16,12,4,true),cop,0,8,0));g.add(mesh(new THREE.CylinderGeometry(9.2,4.2,16,12,4,true),new THREE.MeshStandardMaterial({color:'#8f4f2e',wireframe:true}),0,8,0));
}
function buildGrandCentral(g){// Grand Central Terminal with the slab tower behind it straddling Park Avenue
 boxWin(g,'deco','#efe6d2','#a3b8a6',0,0,0,24,18,40);
 for(const z of [-10,0,10]){const a=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,1,20,1,false,0,Math.PI),flatMat('#3e5f7c'));a.rotation.x=Math.PI/2;a.rotation.z=-Math.PI/2;a.position.set(-12.2,12,z);a.scale.set(1,.6,1);g.add(a);bx(g,flatMat('#3e5f7c'),-12.15,3,z,.4,9,7);}
 g.add(mesh(GEO.cyl,glow('#fff2c0',1),-12.6,19,0,2.4,.6,2.4).rotateZ(Math.PI/2));bx(g,flatMat('#7da38f'),0,18,0,22,3,38);
 const t=new THREE.Shape();t.moveTo(-14,-24);t.lineTo(14,-24);t.lineTo(18,0);t.lineTo(14,24);t.lineTo(-14,24);t.lineTo(-18,0);
 const geo=new THREE.ExtrudeGeometry(t,{depth:170,bevelEnabled:false});geo.rotateX(-Math.PI/2);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 g.add(mesh(geo,[flatMat('#c9c3b9'),wallMat('plain','#d9d4cc')],26,0,0,.62,1,.9));
}
function buildLiberty(g){// the Statue of Liberty on her star-shaped fort
 const st=[];for(let i=0;i<22;i++){const r=i%2?13:20,a=i/22*Math.PI*2;st.push(new THREE.Vector2(Math.cos(a)*r,Math.sin(a)*r));}
 const fort=new THREE.ExtrudeGeometry(new THREE.Shape(st),{depth:5,bevelEnabled:false});fort.rotateX(-Math.PI/2);g.add(mesh(fort,flatMat('#cfc4ad')));
 bx(g,flatMat('#ddd1ba'),0,5,0,14,10,14);bx(g,flatMat('#d4c8b0'),0,15,0,10,16,10);bx(g,flatMat('#e3d8c2'),0,31,0,11.4,2,11.4);
 const cu=new THREE.MeshStandardMaterial({color:'#7fc4a8',roughness:.55});
 g.add(mesh(new THREE.CylinderGeometry(2.6,4.4,22,12),cu,0,44,0));// robe
 g.add(mesh(new THREE.CylinderGeometry(2.2,2.6,4,10),cu,0,57,0));
 g.add(mesh(GEO.sphere,cu,0,61,0,2,2.3,2));
 for(let i=0;i<7;i++){const a=-Math.PI/2+(i-3)*.42;const sp=new THREE.Mesh(new THREE.ConeGeometry(.35,3.2,4),cu);sp.position.set(Math.sin(a)*2.1,63.2,Math.cos(a)*2.1);sp.rotation.set(Math.cos(a)*.9,0,-Math.sin(a)*.9);g.add(sp);}
 const arm=new THREE.Mesh(new THREE.CylinderGeometry(.75,.9,12,8),cu);arm.position.set(-1.2,63,2.2);arm.rotation.x=-.25;g.add(arm);
 g.add(mesh(new THREE.CylinderGeometry(1.1,.6,2,8),cu,-1.2,69.5,3.6));g.add(mesh(GEO.sphere,glow('#ffd56b',3),-1.2,71.4,3.6,1.3,1.6,1.3));
 const tab=new THREE.Mesh(GEO.boxg,cu);tab.scale.set(1,4,2.6);tab.position.set(1.6,50,2.6);tab.rotation.x=.3;g.add(tab);
}
// ---------- bridges ----------
const BRIDGES=[];
function bridgeEnds(sA,sB,extra=40){const a={s:sA,p:eastEdge(sA)-extra},b={s:sB,p:bkShore(sB)+extra};return [a,b];}
function cable(g,mat,a,b,sag,r=.35,n=18){const pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push(new THREE.Vector3(lerp(a.x,b.x,t),lerp(a.y,b.y,t)-Math.sin(Math.PI*t)*sag,lerp(a.z,b.z,t)));}const c=new THREE.CatmullRomCurve3(pts);g.add(new THREE.Mesh(new THREE.TubeGeometry(c,n*2,r,5,false),mat));}
// A bridge built in its own frame: +x from the Manhattan end to the far end, deck at height H.
function bridge(kind,A,B,o={}){
 const wa=F(A.s,A.p),wb=F(B.s,B.p),L=Math.hypot(wb.x-wa.x,wb.z-wa.z),ang=Math.atan2(-(wb.z-wa.z),wb.x-wa.x);
 const g=new THREE.Group();g.position.set(wa.x,0,wa.z);g.rotation.y=ang;
 const H=o.h||13,Wd=o.w||16,deck=flatMat('#6a6d75'),side=flatMat(o.side||'#c9c2b4');
 // ramps down to the street at both ends
 const ramp=24;const dg=new THREE.Shape();dg.moveTo(0,0);dg.lineTo(ramp,H);dg.lineTo(L-ramp,H);dg.lineTo(L,0);dg.lineTo(L,-1);dg.lineTo(L-ramp,H-2);dg.lineTo(ramp,H-2);dg.lineTo(0,-1);
 const dgeo=new THREE.ExtrudeGeometry(dg,{depth:Wd,bevelEnabled:false});dgeo.translate(0,0,-Wd/2);g.add(new THREE.Mesh(dgeo,side));
 bx(g,deck,L/2,H,0,L-ramp*2,.4,Wd-2);
 const t1=(o.towers||[.3,.7])[0]*L,t2=(o.towers||[.3,.7])[1]*L;
 if(kind==='brooklyn'){// granite towers with twin gothic arches, a fan of cables
  for(const x of [t1,t2]){bx(g,flatMat('#cdbfa6'),x,0,0,9,H+46,Wd+6);for(const z of [-4.2,4.2]){bx(g,flatMat('#5c5048'),x,H+12,z,9.6,22,3.6);}
   bx(g,flatMat('#bfb199'),x,H+46,0,10,3,Wd+7);}
  const cm=flatMat('#e7e1d6');
  for(const z of [-Wd/2+1,-1.5,1.5,Wd/2-1]){const y=H+44;cable(g,cm,{x:t1,y,z},{x:t2,y,z},30,.35);cable(g,cm,{x:0,y:H+2,z},{x:t1,y,z},2,.3,8);cable(g,cm,{x:t2,y,z},{x:L,y:H+2,z},2,.3,8);}
  for(const z of [-Wd/2+1,Wd/2-1])for(let x=t1+6;x<t2;x+=6){const t=(x-t1)/(t2-t1);const yc=H+44-Math.sin(Math.PI*t)*30;g.add(mesh(GEO.cyl8,cm,x,(H+yc)/2,z,.12,yc-H,.12));}
  if(NIGHT){const lm=new THREE.MeshBasicMaterial({color:'#fff1c4'});for(const z of [-Wd/2+1,Wd/2-1])for(let i=0;i<=24;i++){const t=i/24,x=lerp(t1,t2,t),y=H+44-Math.sin(Math.PI*t)*30;g.add(mesh(GEO.sphere,lm,x,y,z,.7,.7,.7));}}
 }else if(kind==='suspension'){// steel towers, a single sweep of cable each side
  const sm=flatMat(o.color||'#7f9fc0',{metalness:.3,roughness:.5});
  for(const x of [t1,t2]){for(const z of [-Wd/2+1,Wd/2-1])bx(g,sm,x,0,z,3,H+48,3);for(const y of [H+14,H+30,H+46])bx(g,sm,x,y,0,2.6,2.4,Wd);}
  for(const z of [-Wd/2+1,Wd/2-1]){const y=H+46;cable(g,sm,{x:t1,y,z},{x:t2,y,z},34,.5);cable(g,sm,{x:ramp,y:H+1,z},{x:t1,y,z},3,.45,8);cable(g,sm,{x:t2,y,z},{x:L-ramp,y:H+1,z},3,.45,8);
   for(let x=t1+7;x<t2;x+=7){const t=(x-t1)/(t2-t1),yc=y-Math.sin(Math.PI*t)*34;g.add(mesh(GEO.cyl8,sm,x,(H+yc)/2,z,.12,yc-H,.12));}}
  if(NIGHT){const lm=new THREE.MeshBasicMaterial({color:'#dbe9ff'});for(const z of [-Wd/2+1,Wd/2-1])for(let i=0;i<=20;i++){const t=i/20;g.add(mesh(GEO.sphere,lm,lerp(t1,t2,t),H+46-Math.sin(Math.PI*t)*34,z,.6,.6,.6));}}
 }else if(kind==='cantilever'){// the Queensboro: steel trusses with pointed tops over each pier
  const sm=flatMat('#8b8f94',{metalness:.3,roughness:.55});
  const piers=o.piers||[.18,.42,.62,.86];
  for(const z of [-Wd/2+.8,Wd/2-.8]){
   const pts=[[0,H+2]];for(const f of piers){const x=f*L;pts.push([x-22,H+6],[x,H+34],[x+22,H+6]);}pts.push([L,H+2]);
   for(let i=0;i<pts.length-1;i++){const [x0,y0]=pts[i],[x1,y1]=pts[i+1];const len=Math.hypot(x1-x0,y1-y0);const m=new THREE.Mesh(GEO.boxg,sm);m.scale.set(len,1.4,1.2);m.position.set((x0+x1)/2,(y0+y1)/2,z);m.rotation.z=Math.atan2(y1-y0,x1-x0);g.add(m);}
   for(let x=6;x<L-4;x+=8){let top=H+2;for(let i=0;i<pts.length-1;i++)if(x>=pts[i][0]&&x<=pts[i+1][0]){const t=(x-pts[i][0])/(pts[i+1][0]-pts[i][0]);top=lerp(pts[i][1],pts[i+1][1],t);}g.add(mesh(GEO.boxg,sm,x,(H+top)/2,z,.6,top-H,.6));}
  }
  for(const f of piers){bx(g,flatMat('#b9b0a0'),f*L,0,0,8,H,Wd+4);for(const z of [-Wd/2+.8,Wd/2-.8])bx(g,sm,f*L,H,z,2.2,34,2.2);}
  if(NIGHT){const lm=new THREE.MeshBasicMaterial({color:'#fff1c4'});for(let x=8;x<L;x+=10)for(const z of [-Wd/2+.8,Wd/2-.8])g.add(mesh(GEO.sphere,lm,x,H+2.4,z,.5,.5,.5));}
 }
 g.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});scene.add(g);
 // deck lanes in map units, at deck height, for traffic
 const lane=(off,dir)=>{const pts=[];for(let i=0;i<=10;i++){const t=i/10,x=t*L,y=x<ramp?H*x/ramp:x>L-ramp?H*(L-x)/ramp:H;const v=new THREE.Vector3(x,y,off).applyAxisAngle(new THREE.Vector3(0,1,0),ang);const m=w2m(wa.x+v.x,y,wa.z+v.z);pts.push([+m.x.toFixed(1),+m.y.toFixed(1)]);}return dir>0?pts:pts.reverse();};
 BRIDGES.push({kind,A,B,lanes:[lane(Wd/4,1),lane(-Wd/4,-1)]});
 // the street approaches stay clear of buildings
 both((c,m)=>{c.strokeStyle=m?'#fff':WALK;c.lineWidth=Wd+4;poly(c,[[A.s,A.p],[B.s,B.p]],false);c.stroke();});
 roadsDrawn.push([[[A.s,A.p],[B.s,B.p]],Wd-2,{kind:'bridge',noMark:false},null]);
}

// ---------- waterfront details ----------
function piers(){
 const wood=flatMat('#c9bfae'),roofP=flatMat('#9aa3ad');
 // Hudson piers: long sheds jutting into the river, Chelsea Piers by the yacht
 for(const s of [380,430,520,560,640,700,760,940]){const p0=westEdge(s);sbox(wood,wood,s,p0-34,0,14,64,1.6);if(rnd()<.75)sbox(wallMat('plain','#e9e4da'),roofP,s,p0-36,1.6,10,50,rr(6,10));}
 // the aircraft carrier museum
 {const s=1030,p=westEdge(1030)-46;const g=new THREE.Group();const grey=flatMat('#8d949c'),deck=flatMat('#5f656d');
  bx(g,grey,0,0,0,78,7,16);bx(g,deck,0,7,0,82,1,20);bx(g,grey,10,8,-7,10,12,4);bx(g,grey,10,20,-7,6,6,3);
  for(let i=0;i<4;i++){bx(g,flatMat('#b9c0c8'),-24+i*12,8,3,7,1,6);}
  const w=F(s,p);g.position.set(w.x,0,w.z);g.rotation.y=LRY-Math.PI/2;g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);
  sbox(wood,wood,s+26,westEdge(s)-20,0,10,40,1.4);}
 // South Street Seaport on the East River, with a tall ship
 for(const s of [170,230]){sbox(wood,wood,s,eastEdge(s)+18,0,16,40,1.6);}
 {const s=200,p=eastEdge(200)+30,w=F(s,p);const hull=new THREE.CapsuleGeometry(3,22,4,8).rotateZ(Math.PI/2).scale(1,.7,1);addGeo(flatMat('#2b2f36'),hull,M4(w.x,1.5,w.z,LRY-Math.PI/2));
  for(const dx of [-8,0,8]){const m=F(s+dx,p);addGeo(flatMat('#6b4a2a'),GEO.cyl8,M4(m.x,14,m.z,0,.3,26,.3));addGeo(flatMat('#f4efe2',{side:THREE.DoubleSide}),new THREE.PlaneGeometry(9,7),M4(m.x,16,m.z,LRY));}}
 // Brooklyn Bridge Park piers
 for(const s of [250,310,370]){const p=bkShore(s);sbox(wood,wood,s,p-26,0,16,48,1.4);sbox(flatMat('#9fc878'),flatMat('#9fc878'),s,p-28,1.4,12,36,.6);}
}
function highLine(){// the elevated park on the old freight line along the West Side
 const pts=[];for(let s=560;s<=780;s+=10)pts.push([s,-212+Math.sin(s/40)*3]);
 const steel=flatMat('#6f6a64'),plant=flatMat('#9cbf73'),walk=flatMat('#d9d0bf');
 for(let i=0;i<pts.length-1;i++){const [s0,p0]=pts[i],[s1,p1]=pts[i+1],sm=(s0+s1)/2,pm=(p0+p1)/2,a=Math.atan2(p1-p0,s1-s0),L=Math.hypot(s1-s0,p1-p0)+.4;
  sbox(steel,flatMat('#7a756e'),sm,pm,8,L,9,1.4,a);sbox(walk,walk,sm,pm,9.4,L,4,.2,a);sbox(plant,plant,sm,pm+2.8,9.4,L,2.4,.7,a);sbox(plant,plant,sm,pm-2.9,9.4,L,1.8,.9,a);
  if(i%2===0)for(const dp of [-3.5,3.5])sbox(steel,steel,s0,p0+dp,0,1.2,1.2,8,a);}
 for(const [s,p] of pts)K&&both((c,m)=>{if(!m)return;c.fillStyle='#fff';poly(c,spRectSP(s,p,12,12));c.fill();});
 for(let i=0;i<pts.length;i+=2)parkTrees.push([pts[i][0],pts[i][1]+2.6,.42,9.6]);
}
// ---------- the Palisades: cliffs along the Jersey side uptown ----------
function buildPalisades(){
 const s0=980,s1=SR.s1+100,p0=-1300,p1=-260;
 const nS=180,nP=90,geo=new THREE.PlaneGeometry(1,1,nS,nP);const pos=geo.attributes.position,col=[],c=new THREE.Color();
 for(let i=0;i<pos.count;i++){const u=pos.getX(i)+.5,v=pos.getY(i)+.5,s=lerp(s0,s1,u),p=lerp(p0,p1,v),h=palisade(s,p),w=F(s,p);
  pos.setXYZ(i,w.x,h>0.5?h:-3,w.z);
  }
 geo.computeVertexNormals();
 // paint the cliff face and the town's streets into one texture laid over the terrain
 const TW=2048,TH2=1024,tc=document.createElement('canvas');tc.width=TW;tc.height=TH2;const tg=tc.getContext('2d'),img=tg.createImageData(TW,TH2),D=img.data;
 const hex=x=>[parseInt(x.slice(1,3),16),parseInt(x.slice(3,5),16),parseInt(x.slice(5,7),16)];
 const FACE=hex('#a6a283'),FACE2=hex('#8e8f6e'),TOP=hex('#cfcac0'),ROAD=hex('#8e8d8b'),WALKC=hex('#dcd6cb'),LINE=hex('#e9e2c9');
 for(let Y=0;Y<TH2;Y++){const p=lerp(p0,p1,1-(Y+.5)/TH2);for(let X=0;X<TW;X++){const s=lerp(s0,s1,(X+.5)/TW),h=palisade(s,p);let col=TOP;
   if(h>.5&&h<44){const n=Math.sin(s*.31+p*.07)*.5+Math.sin(s*.9-p*.4)*.3;col=n>.25?FACE2:FACE;}
   else if(h>=44&&s>1030&&njShore(s)-p>66){const [u,v]=PG.uv(s,p),du=Math.abs(u-Math.round(u/60)*60),dv=Math.abs(v-Math.round(v/44)*44),dd=Math.min(du,dv);
    if(dd<4)col=(dd<.35&&(du<.35?Math.floor(v/3)%2:Math.floor(u/3)%2))?LINE:ROAD;else if(dd<5.6)col=WALKC;}
   const k=(Y*TW+X)*4;D[k]=col[0];D[k+1]=col[1];D[k+2]=col[2];D[k+3]=255;}}
 tg.putImageData(img,0,0);const ptex=new THREE.CanvasTexture(tc);ptex.colorSpace=THREE.SRGBColorSpace;ptex.anisotropy=16;
 if(geo.attributes.normal.getY(0)<0){for(let i=0;i<geo.index.count;i+=3){const a=geo.index.getX(i+1);geo.index.setX(i+1,geo.index.getX(i+2));geo.index.setX(i+2,a);}geo.computeVertexNormals();}
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:ptex,roughness:.95}));m.castShadow=m.receiveShadow=true;scene.add(m);
 // sparse trees and a few houses on top
 // a ragged line of trees along the cliff edge
 for(let i=0;i<500;i++){const s=rr(s0,s1),p=rr(p0,p1),h=palisade(s,p);if(h<6||h>46||!spInFrame(s,p,40))continue;if(rnd()<.5)parkTrees.push([s,p,rr(.6,.9),h]);}
}
// ---------- trees ----------
const trees=[];
function addTrees(){
 for(const [s,p,sc,y] of parkTrees){const w=F(s,p);trees.push({x:w.x,z:w.z,s:sc,y:y||0});}
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const cols=['#5d9e45','#6fae4c','#4f8f3d','#7cb850','#88b94f','#5a9a52','#9cc35b'];
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),trees.length),trunk=new THREE.InstancedMesh(trunkG,flatMat('#7a5a3a'),trees.length);
 const m=new THREE.Matrix4(),c=new THREE.Color();
 trees.forEach((t,i)=>{const s=t.s*rr(5,7);m.compose(new THREE.Vector3(t.x,t.y+s*1.2+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.85,1.1),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(cols)).offsetHSL(0,0,rr(-.04,.04)));m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(i,m);});
 for(const o of [crown,trunk]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}
// a few street trees on the brownstone blocks only
function streetTrees(){
 for(const b of buildingsLog){if(rnd()>.05)continue;const z=zoneAt(b.s,b.p);if(z!=='brownstone'&&z!=='village')continue;const c=Math.cos(b.a),sn=Math.sin(b.a),dp=b.lp/2+3;const s=b.s-dp*sn,p=b.p+dp*c;if(spFree(s,p))continue;parkTrees.push([s,p,rr(.55,.7)]);}
}
// ---------- night lights ----------
function nightLights(){
 if(!NIGHT)return;
 const pts=[];for(const [pts_,w,o] of roadsDrawn){if(!['avenue','highway','broadway','crosstown','bridge'].includes(o.kind))continue;
  for(let i=0;i<pts_.length-1;i++){const [s0,p0]=pts_[i],[s1,p1]=pts_[i+1],L=Math.hypot(s1-s0,p1-p0);for(let d=0;d<L;d+=26){const t=d/L,s=lerp(s0,s1,t),p=lerp(p0,p1,t);if(!isLand(s,p)||!spInFrame(s,p,30))continue;const nx=-(p1-p0)/L,np=(s1-s0)/L;pts.push([s+nx*(w/2+1.5),p+np*(w/2+1.5)]);}}}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.8,8,6),new THREE.MeshBasicMaterial({color:'#ffd99a'}),pts.length);const m=new THREE.Matrix4();
 pts.forEach(([s,p],i)=>{const w=F(s,p);m.makeTranslation(w.x,7,w.z);im.setMatrixAt(i,m);});scene.add(im);
 G.save();G.globalCompositeOperation='lighter';
 for(const [s,p] of pts){const r=14,gr=G.createRadialGradient(s,p,0,s,p,r);gr.addColorStop(0,'rgba(255,190,110,.5)');gr.addColorStop(1,'rgba(255,190,110,0)');G.fillStyle=gr;G.fillRect(s-r,p-r,r*2,r*2);}
 // Times Square glows
 const gr=G.createRadialGradient(TIMES_SQ.s,TIMES_SQ.p,0,TIMES_SQ.s,TIMES_SQ.p,70);gr.addColorStop(0,'rgba(255,120,200,.55)');gr.addColorStop(.5,'rgba(120,200,255,.25)');gr.addColorStop(1,'rgba(0,0,0,0)');G.fillStyle=gr;G.fillRect(TIMES_SQ.s-70,TIMES_SQ.p-70,140,140);
 G.restore();
}
// billboards on the buildings around Times Square
function timesSquareSigns(){
 const cols=[['#ff4fb0','#ffd56b'],['#4fe3ff','#2f6fd1'],['#ffd56b','#ff6a3d'],['#7a4fd6','#ff4fb0'],['#3fdc84','#2f9e8f'],['#ff3b3b','#ffd56b']];
 for(const b of buildingsLog){const d=Math.hypot(b.s-TIMES_SQ.s,b.p-TIMES_SQ.p);if(d>95||b.h<16)continue;
  const n=2+Math.floor(rnd()*3);for(let i=0;i<n;i++){const [a,c]=pick(cols);const hh=rr(8,18),y=rr(6,Math.min(40,b.h-hh));const face=pick([0,1,2]);
   const q=face===0?spRect(b.s-b.ls/2-.4,b.p,.4,b.lp*.9,b.a):face===1?spRect(b.s,b.p+b.lp/2+.4,b.ls*.9,.4,b.a):spRect(b.s+b.ls/2+.4,b.p,.4,b.lp*.9,b.a);
   prism(adMat(a,c,Math.floor(rnd()*6)),flatMat('#222'),q,y,hh,hh*1.2,hh);}}
}
// ---------- traffic: loops on Manhattan's grid for the app's cars ----------
const HEADS=16;
function headingOf(dx,dz){const a=Math.atan2(dz,dx);return ((Math.round(a/(Math.PI*2/HEADS))%HEADS)+HEADS)%HEADS;}
function trafficRoutes(visible){
 const aves=AVES.filter(a=>a.n!=='Madison');
 const nodeOk=(i,j)=>{const a=aves[i],s=STREETS[j];if(s<gridStart(a.p)+1)return false;if(!inManhattan(s,a.p,-22))return false;if(inCP(s,a.p,-2))return false;
  if(plots.some(q=>Math.abs(s-q.s)<q.hs+2&&Math.abs(a.p-q.p)<q.hp+2))return false;return spInFrame(s,a.p,70);};
 const edgeOk=(s0,p0,s1,p1)=>{for(let t=0;t<=1;t+=.1){const s=lerp(s0,s1,t),p=lerp(p0,p1,t);if(!inManhattan(s,p,-20)||inCP(s,p,-3)||plots.some(q=>Math.abs(s-q.s)<q.hs+1&&Math.abs(p-q.p)<q.hp+1))return false;}return true;};
 const key=(i,j)=>i+','+j,adj=new Map(),link=(a,b,d)=>{if(!adj.has(a))adj.set(a,[]);adj.get(a)[d]=b;};
 // graph dirs: 0 +s, 1 +p, 2 -s, 3 -p
 for(let i=0;i<aves.length;i++)for(let j=0;j<STREETS.length;j++){if(!nodeOk(i,j))continue;const s=STREETS[j],p=aves[i].p;
  if(j+1<STREETS.length&&nodeOk(i,j+1)&&edgeOk(s,p,STREETS[j+1],p)){link(key(i,j),key(i,j+1),0);link(key(i,j+1),key(i,j),2);}
  if(i+1<aves.length&&nodeOk(i+1,j)&&edgeOk(s,p,s,aves[i+1].p)){link(key(i,j),key(i+1,j),1);link(key(i+1,j),key(i,j),3);}}
 const nodes=[...adj.keys()].filter(k=>adj.get(k).filter(Boolean).length>=2),step=(k,d)=>adj.get(k)?.[d];
 function loop(){
  const start=pick(nodes);let d=pick([0,1,2,3].filter(x=>step(start,x)));if(d===undefined)return null;
  const path=[[start,d]];let at=step(start,d);const len=6+Math.floor(rnd()*8);
  for(let n=0;n<len;n++){const opts=[0,1,2,3].filter(x=>x!==(d+2)%4&&step(at,x));if(!opts.length)return null;d=opts.includes(d)&&rnd()<.6?d:pick(opts);path.push([at,d]);at=step(at,d);}
  const first=path[0][1],prev=new Map(),q=[[at,d]];prev.set(at+'|'+d,null);let goal=null;
  while(q.length){const [k,dd]=q.shift();if(k===start&&dd!==(first+2)%4){goal=k+'|'+dd;break;}
   for(let x=0;x<4;x++){if(x===(dd+2)%4)continue;const nk=step(k,x);if(!nk)continue;const id=nk+'|'+x;if(prev.has(id))continue;prev.set(id,k+'|'+dd);q.push([nk,x]);}}
  if(!goal)return null;
  const back=[];for(let id=goal;prev.get(id);id=prev.get(id)){const [,x]=id.split('|');back.unshift([prev.get(id).split('|')[0],+x]);}
  const all=path.concat(back);if(all.length>30)return null;const seen=new Set();for(const [k,x] of all){if(seen.has(k+x))return null;seen.add(k+x);}return all;
 }
 const ij=k=>k.split(',').map(Number),SP=[[1,0],[0,1],[-1,0],[0,-1]];
 const laneW=(k,d)=>{const [i,j]=ij(k);return d%2===0?Math.max(2.4,aves[i].w/4):(wideStreet(STREETS[j])?2.2:1.6);};
 // world point of node k, offset to the right-hand lane for travel in graph dir d (and dir d2 for the cross road)
 const W=(s,p)=>F(s,p),dirW=d=>{const [ds,dp]=SP[d];return {x:AX.x*ds+NX.x*dp,z:AX.z*ds+NX.z*dp};};
 const nodeSP=k=>{const [i,j]=ij(k);return [STREETS[j],aves[i].p];};
 const routes=[];
 for(let tries=0;routes.length<40&&tries<9000;tries++){
  const r=loop();if(!r)continue;const pts=[],dirs=[],Rc=3;
  const lanePt=(k,d,f)=>{const [s0,p0]=nodeSP(k),[s1,p1]=nodeSP(step(k,d)),v=dirW(d),w=laneW(k,d),a=W(lerp(s0,s1,f),lerp(p0,p1,f));return [a.x-v.z*w,a.z+v.x*w];};
  pts.push(lanePt(...r[0],.5));dirs.push([0,headingOf(dirW(r[0][1]).x,dirW(r[0][1]).z)]);
  for(let n=0;n<r.length;n++){const [k,d]=r[n],[k2,d2]=r[(n+1)%r.length];if(d===d2)continue;
   const c=W(...nodeSP(k2)),v=dirW(d),e=dirW(d2),wi=laneW(k,d),wo=laneW(k2,d2);
   const cx=c.x-v.z*wi-e.z*wo,cz=c.z+v.x*wi+e.x*wo;pts.push([cx-v.x*Rc,cz-v.z*Rc],[cx+e.x*Rc,cz+e.z*Rc]);dirs.push([pts.length-1.5,headingOf(e.x,e.z)]);}
  pts.push(pts[0]);
  const cum=[0];for(let n=1;n<pts.length;n++)cum.push(cum[n-1]+Math.hypot(pts[n][0]-pts[n-1][0],pts[n][1]-pts[n-1][1]));
  const L=cum.at(-1),T=c=>+(c/L).toFixed(5);
  const at=f=>{let n=1;while(n<pts.length-1&&cum[n]<f)n++;const u=(f-cum[n-1])/((cum[n]-cum[n-1])||1);return [lerp(pts[n-1][0],pts[n][0],u),lerp(pts[n-1][1],pts[n][1],u)];};
  const hide=[];let from=null;for(let c=0;c<=L;c+=2){const [x,z]=at(c),v=visible(x,z);if(!v&&from===null)from=c;if(v&&from!==null){if(c-from>3)hide.push([T(Math.max(0,from-4)),T(Math.min(L,c+4))]);from=null;}}
  if(from!==null)hide.push([T(Math.max(0,from-4)),1]);
  for(let n=hide.length-1;n>0;n--)if(hide[n][0]<=hide[n-1][1]){hide[n-1][1]=hide[n][1];hide.splice(n,1);}
  if(hide.reduce((a,[x,y])=>a+(y-x),0)>.5)continue;
  if(pts.filter(([x,z])=>inFrame(gm(x,z),-40)).length<2)continue;
  routes.push({len:Math.round(L),pts:pts.map((p,n)=>{const m=gm(...p);return [T(cum[n]),+m.x.toFixed(1),+m.y.toFixed(1)];}),dir:dirs.map(([n,d])=>[n===0?0:T((cum[Math.floor(n)]+cum[Math.ceil(n)])/2),d]),hide});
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
// ---------- the car sprite sheet: 16 headings, eight paints, three of them taxi yellow ----------
const CAR_COLORS=['#f6c21c','#f4f4f4','#f6c21c','#222831','#3b6fd1','#f6c21c','#c43252','#9aa3ad'];
const carGeo=()=>{const body=new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0),cab=new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6);return mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()]);};
function carSheet(){
 const FS=44,CELL=+(Q.get('cell')||176);
 renderer.setSize(CELL*HEADS,CELL*CAR_COLORS.length);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1300,2000,800).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-FS/2;c.right=FS/2;c.top=FS/2;c.bottom=-FS/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.28}));floor.receiveShadow=true;scene.add(floor);
 const car=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3});
 const body=new THREE.Mesh(carGeo(),bodyMat);body.castShadow=true;car.add(body);
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.7,1.2,5.1).translate(0,3.3,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5})));
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.6,.3,4.4).translate(0,4.35,-.8),bodyMat));
 const sign=new THREE.Mesh(new THREE.BoxGeometry(2.6,.9,.9).translate(0,4.95,-.6),new THREE.MeshStandardMaterial({color:'#fff6d8',emissive:new THREE.Color('#fff1b0'),emissiveIntensity:NIGHT?2:.3}));car.add(sign);
 const check=new THREE.Mesh(new THREE.BoxGeometry(5.26,.5,4).translate(0,1.9,.8),flatMat('#222'));car.add(check);
 if(NIGHT){
  const lamp=new THREE.MeshBasicMaterial({color:'#fff7d6'}),tail=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  for(const sx of [-1.7,1.7]){car.add(mesh(GEO.boxg,lamp,sx,1.9,5.05,1.4,.8,.3));car.add(mesh(GEO.boxg,tail,sx,1.9,-5.05,1.2,.7,.3));}
  const tex=canvasTex(128,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,0,4,w/2,0,h);gr.addColorStop(0,'rgba(255,238,180,.75)');gr.addColorStop(.5,'rgba(255,228,160,.3)');gr.addColorStop(1,'rgba(255,220,140,0)');g.fillStyle=gr;g.beginPath();g.moveTo(w*.3,0);g.lineTo(0,h);g.lineTo(w,h);g.lineTo(w*.7,0);g.closePath();g.fill();},false);
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,13).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));beam.position.set(0,.05,11.5);car.add(beam);
  const halo=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,90,80,.7)');gr.addColorStop(1,'rgba(255,90,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);
  const glowT=new THREE.Mesh(new THREE.PlaneGeometry(7,3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}));glowT.position.set(0,.05,-6);car.add(glowT);
  hemi.intensity=1.1;
 }
 scene.add(car);
 CAR_COLORS.forEach((col,row)=>{bodyMat.color.set(col);const taxi=col==='#f6c21c';sign.visible=check.visible=taxi;
  for(let h=0;h<HEADS;h++){const a=h*Math.PI*2/HEADS;car.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
   const y=(CAR_COLORS.length-1-row)*CELL;renderer.setViewport(h*CELL,y,CELL,CELL);renderer.setScissor(h*CELL,y,CELL,CELL);renderer.render(scene,c);}});
 renderer.setScissorTest(false);
}

// ---------- assemble ----------
const NAMES={};
async function main(){
 if(Q.get('cars')){carSheet();window.META={cell:+(Q.get('cell')||176),span:44,colors:CAR_COLORS.length,headings:HEADS};window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 initCanvases();paintLand();paintCreek();
 // the eleven places
 landmark('arena',700,-4,58,22,buildGarden,{surface:'#d8d2c8'});
 landmark('label',886,48,22,20,buildPeach,{surface:'#e9d4cb'});
 landmark('events',1250,88,58,30,buildMet,{surface:'#e6dcc8'});
 landmark('court',215,128,36,46,buildCourt,{surface:'#e3dac8'});
 landmark('police',908,284,28,13.5,buildPrecinct,{surface:'#cfd3da'});
 landmark('club',372,250,24,26,buildClub,{surface:'#4a3a58'});
 landmark('studio',600,-212,20,20,buildStudio,{surface:'#d6dbe4'});
 landmark('backlot',1180,bkShore(1180)+150,90,72,buildBacklot,{surface:'#d9cfbd'});
 landmark('yacht',850,westEdge(850)-82,1,1,buildYacht,{surface:null,plot:false});
 landmark('jet',1010,880,110,60,g=>{buildJet(g);buildAirfield(g);},{surface:'#c9cdbf'});
 landmark('home',984,48,18,20,buildHome,{surface:'#d9cdbd'});
 // skyline icons
 placeGroup(buildEmpire,760,144,{plot:[24,12.5],surface:'#d8d2c8'});
 placeGroup(buildChrysler,820,248,{plot:[21,13],surface:'#d8d2c8'});
 placeGroup(g=>{buildWTC(g);buildMemorial(g);},150,-40,{plot:[50,54],surface:'#cfd2cf'});
 placeGroup(buildFlatiron,598,141,{turn:.18});
 placeGroup(buildArch,492,40,{turn:Math.PI/2});
 placeGroup(buildVessel,780,-160,{plot:[12,12],surface:'#d9cfbd'});
 placeGroup(buildGrandCentral,818,194,{});plots.push({s:832,p:194,hs:26,hp:22,surface:'#d8d2c8',turn:0});
 placeGroup(g=>{buildLiberty(g);g.scale.setScalar(1.35);},LIB.s,LIB.p,{});
 buildNetwork();
 bridge('brooklyn',{s:214,p:eastEdge(214)-46},{s:176,p:bkShore(176)+40},{h:13,w:16,towers:[.27,.73]});
 bridge('suspension',{s:300,p:eastEdge(300)-46},{s:286,p:bkShore(286)+40},{h:14,w:17,color:'#7f9fc0',towers:[.25,.75]});
 bridge('suspension',{s:470,p:eastEdge(470)-46},{s:500,p:bkShore(500)+40},{h:14,w:17,color:'#a3a9b0',towers:[.26,.74]});
 bridge('cantilever',{s:1012,p:eastEdge(1012)-46},{s:1012,p:bkShore(1012)+40},{h:14,w:16});
 paintAsphalt();paintParks();paintPlots();
 // the runway beside the jet, in Queens
 {const j=LANDMARKS.jet;G.fillStyle='#bfc7b0';poly(G,spRectSP(j.s-40,j.p+70,520,70));G.fill();G.fillStyle='#4b4e57';poly(G,spRectSP(j.s-40,j.p+72,500,30));G.fill();
  G.fillStyle='#f4f1ea';for(let s=j.s-270;s<j.s+180;s+=26)G.fillRect(s,j.p+71.2,14,1.6);K.fillStyle='#fff';poly(K,spRectSP(j.s-40,j.p+70,524,74));K.fill();}
 highLine();piers();
 readMask();
 buildCity();timesSquareSigns();streetTrees();buildPalisades();nightLights();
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
 const meta={pins:{},traffic:[],runway:null};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 meta.traffic=trafficRoutes(groundMask(ground));
 const j=LANDMARKS.jet;meta.runway=[spm(j.s+170,j.p+72),spm(j.s-100,j.p+72)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 // boat lanes on the rivers and the harbour, for the app's ferries
 meta.boats=[[spm(-120,-120),spm(-260,-380)],[spm(500,westEdge(500)-110),spm(900,westEdge(900)-110)],[spm(700,(eastEdge(700)+bkShore(700))/2),spm(400,(eastEdge(400)+bkShore(400))/2)]].map(l=>l.map(p=>[Math.round(p.x),Math.round(p.y)]));
 if(DEBUG)console.log('LOG',JSON.stringify({pins:meta.pins,traffic:meta.traffic.length,buildings:buildingsLog.length}));
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
