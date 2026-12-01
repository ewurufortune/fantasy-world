// Streamer Life's Miami map: a different city from Vice City's. Builds the mainland side of Biscayne Bay in three.js,
// renders it from its own 3/4 camera (looking up the bay from the south-west) and writes the image plus metadata (pin
// boxes, traffic loops, the Metromover loop, the runway) the app overlays its animations on.
// The bay fills the top-right corner, with Watson Island (Jungle Island and the Island Gardens marina), Virginia Key and
// Key Biscayne out in the water. The Miami River cuts through downtown; the Metromover loops round its towers. North
// of it are Edgewater, Midtown, the Design District and Overtown; south of it Little Havana, the Gables, the Grove,
// Westchester, the airport, and the speedway out in Homestead's fields.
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
// Where each place's building stands, in map units. Shared places first (the club, the awards venue, the court, the
// police, your yacht and your home), then Streamer Life's own.
export const PLACES={
 club:[600,330],events:[960,280],court:[380,470],police:[700,580],yacht:[1345,292],home:[700,215],
 designdistrict:[370,120],edgewater:[880,150],frost:[1070,385],bayfront:[1165,455],metromover:[920,420],worldcenter:[770,460],
 knightcenter:[1060,520],gym:[520,610],mia:[150,720],versailles:[320,880],loandepot:[580,960],birdbowl:[300,1090],
 venetianpool:[880,890],umiami:[1110,1030],vizcaya:[1270,710],grovehouse:[1450,800],crandon:[1960,300],jungleisland:[1195,215],
 speedway:[1790,1030],
};

// ---------- random ----------
let seed=20261129;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---------- camera and the map<->ground mapping ----------
const YAW=-34*Math.PI/180, ELEV=47*Math.PI/180;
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
// Map x runs roughly north-east, map y south-west: the bay fills the top-right corner, the mainland the rest.
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function lineDist(m,pts){let d=1e9;for(let i=0;i<pts.length-1;i++)d=Math.min(d,segDist(m.x,m.y,...pts[i],...pts[i+1]));return d;}
function chaikin(pts,n=3,closed=true){let p=pts;for(let k=0;k<n;k++){const o=[];const L=p.length;for(let i=0;i<(closed?L:L-1);i++){const a=p[i],b=p[(i+1)%L];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}if(!closed){o.unshift(p[0]);o.push(p[L-1]);}p=o;}return p;}
const wob=(pts,amp=5)=>pts.map(([x,y],i)=>[x+amp*Math.sin(i*1.7+x/37),y+amp*Math.cos(i*1.3+y/29)]);
const ell=(x,y,rx,ry,n=40,rot=0)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;const u=Math.cos(a)*rx*(1+.06*Math.sin(a*3)),v=Math.sin(a)*ry*(1+.05*Math.cos(a*2));return [x+u*Math.cos(rot)-v*Math.sin(rot),y+u*Math.sin(rot)+v*Math.cos(rot)];});
// Biscayne Bay's western shore: Edgewater and downtown up top, the Grove and the Gables' shore running off to the right
const SHORE=chaikin(wob([[560,-260],[640,-120],[730,0],[810,110],[880,190],[950,255],[1030,320],[1100,372],[1160,420],[1205,470],[1240,505],[1300,540],[1400,574],[1520,606],[1640,640],[1760,676],[1900,712],[2060,746],[2300,790]],4),3,false);
const MAINLAND=[...SHORE,[2300,1500],[-300,1500],[-300,-260]];
// the Miami River, out of the Everglades to the bay at downtown
const RIVER=chaikin([[1250,508],[1170,536],[1080,556],[990,576],[905,604],[820,634],[730,664],[630,694],[520,726],[400,756],[260,786],[80,824],[-300,880]],3,false);
const RIVER_W=13;
// islands: Watson Island (Jungle Island and the superyacht marina), Virginia Key, Key Biscayne, a few spoil islands
const WATSON=ell(1215,232,118,44,44,-.12);
const VKEY=chaikin(wob([[1430,400],[1520,360],[1610,350],[1650,380],[1610,420],[1520,440],[1450,440]],4),3);
const KEY=chaikin(wob([[1640,300],[1720,240],[1820,200],[1940,190],[2060,210],[2140,250],[2120,320],[2040,380],[1940,420],[1840,440],[1740,430],[1670,390]],5),3);
const SPOIL=[ell(1050,180,26,12),ell(1330,140,30,13),ell(1110,90,22,10)];
const ISLETS=[['watson',WATSON],['vkey',VKEY],['key',KEY],...SPOIL.map(p=>['spoil',p])];
function landAt(m){
 if(inPoly(m,MAINLAND)){if(lineDist(m,RIVER)<RIVER_W/2)return null;return 'main';}
 for(const [k,p] of ISLETS)if(inPoly(m,p))return k;
 return null;
}
const isWater=(m,pad=0)=>!landAt(m)||(pad>0&&[[pad,0],[-pad,0],[0,pad],[0,-pad]].some(([dx,dy])=>!landAt({x:m.x+dx,y:m.y+dy})));
// The Metromover's downtown loop, in map units (a rounded rectangle through the towers).
const LOOP=[[840,360],[1010,330],[1090,400],[1100,480],[990,520],[860,540],[800,470]];
// Districts
function zoneOf(m){
 const L=landAt(m);
 if(!L)return 'water';
 if(L==='key')return m.x>1900?'keypark':'keyvillage';
 if(L==='vkey'||L==='spoil'||L==='watson')return 'islandpark';
 const below=m.y>(()=>{let best=1e9,bd=1e9;for(const p of RIVER){const d=Math.abs(p[0]-m.x);if(d<bd){bd=d;best=p[1];}}return best;})();
 if(m.x<330&&m.y>560&&m.y<930)return 'airport';
 if(m.x>1640&&m.y>880)return 'farm';
 if(!below){
  if(m.x>860&&m.y>250)return 'downtown';
  if(m.x>720&&m.y<330)return 'edgewater';
  if(m.y<260)return 'design';
  return 'overtown';
 }
 if(m.x>1000&&m.y<700&&m.x<1300)return 'southbay';
 if(m.x>1260&&m.y<930)return 'grove';
 if(m.x>720&&m.y>760)return 'gables';
 if(m.y>900)return 'westchester';
 return 'havana';
}
// the streets each district gets: angle (deg), pitch along and across, how much the streets wander, and how many stretches drop out
const DIST={
 design:{ang:6,sp:[70,52],warp:2,gaps:.1,c:[420,120]},
 edgewater:{ang:6,sp:[64,56],warp:0,gaps:.12,c:[860,200]},
 downtown:{ang:6,sp:[52,46],warp:0,gaps:.06,c:[960,430]},
 overtown:{ang:6,sp:[60,48],warp:2,gaps:.12,c:[560,440]},
 southbay:{ang:-18,sp:[70,56],warp:2,gaps:.12,c:[1120,620]},
 havana:{ang:6,sp:[54,42],warp:2,gaps:.1,c:[480,860]},
 gables:{ang:-10,sp:[86,70],warp:16,gaps:.24,c:[980,960]},
 grove:{ang:-24,sp:[90,78],warp:22,gaps:.3,c:[1460,780]},
 westchester:{ang:6,sp:[70,60],warp:3,gaps:.16,c:[360,1060]},
 keyvillage:{ang:-20,sp:[64,60],warp:8,gaps:.3,c:[1800,330]},
};
const STREET_GROUP={};
// ---------- three setup ----------
const DEBUG=Q.get('debug')==='1';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.0:1.04;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0b1630':'#8fd8ef');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
// bright subtropical light; at night a purple sky over the neon
const hemi=new THREE.HemisphereLight(NIGHT?'#4a6fae':'#d6ecff',NIGHT?'#13223c':'#e8cfa8',NIGHT?0.62:0.66);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#9fc4ff':'#fff3dc',NIGHT?0.45:3.1);
sun.position.set(900,2100,1100);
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
   }else if(kind==='louvre'){// Art Deco: a wide window under a deep 'eyebrow' ledge, with racing stripes between floors
    g.fillStyle='#fbf8f2';g.fillRect(x,y,s,s);
    g.fillStyle='rgba(0,0,0,.16)';g.fillRect(x+s*.08,y+s*.3,s*.84,s*.46);
    const gr=g.createLinearGradient(x,y+s*.3,x,y+s*.76);gr.addColorStop(0,'#9fd8e6');gr.addColorStop(1,'#3f7f9c');
    g.fillStyle=gr;g.fillRect(x+s*.1,y+s*.32,s*.8,s*.42);
    g.fillStyle='rgba(255,255,255,.85)';g.fillRect(x+s*.36,y+s*.32,s*.02,s*.42);g.fillRect(x+s*.62,y+s*.32,s*.02,s*.42);
    g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x+s*.04,y+s*.26,s*.92,s*.05);
    g.fillStyle='rgba(255,255,255,.9)';g.fillRect(x+s*.04,y+s*.22,s*.92,s*.05);
    g.fillStyle='rgba(0,0,0,.06)';g.fillRect(x,y+s*.88,s,s*.04);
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
// barrel clay tile, the roof of every Mediterranean-revival house from Coral Gables to the Beach
const CORR=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=10){const gr=g.createLinearGradient(x,0,x+10,0);gr.addColorStop(0,'rgba(0,0,0,.22)');gr.addColorStop(.5,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=gr;g.fillRect(x,0,10,h);}
 for(let y=0;y<h;y+=12){g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,y,w,2);}});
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
const TEAL='#1fb8b0',PINK='#ff5fa8',DECO=['#ffb8d2','#a8ecd2','#ffe78f','#a6e4f4','#d4b8f4','#ffc9a0','#fbf6ee','#ffc2b0','#b4f0de','#fbf6ee'];
const neonPink=()=>glow('#ff4fb0',3),neonCyan=()=>glow('#3fe6ff',3);
const PURPLE='#9146ff',MINT='#2fd0c4',CORAL='#ff6b5e',SUN='#ffc93c';
const pool=()=>new THREE.MeshStandardMaterial({color:'#3fc8e6',roughness:.08,metalness:.1,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.1:.1});
const grass=()=>flatMat('#8fc46a');
// an LED screen: a canvas texture that glows at night and still reads by day
function screenMat(draw,w=256,h=128){const t=canvasTex(w,h,draw,false);return new THREE.MeshStandardMaterial({map:t,emissive:new THREE.Color('#ffffff'),emissiveMap:t,emissiveIntensity:NIGHT?1.6:.55,roughness:.4});}
const streamScreen=(label,bg=PURPLE)=>screenMat((c,w,h)=>{const gr=c.createLinearGradient(0,0,w,h);gr.addColorStop(0,bg);gr.addColorStop(1,'#1b1340');c.fillStyle=gr;c.fillRect(0,0,w,h);
 c.fillStyle='#ff3b3b';c.fillRect(10,10,52,22);c.fillStyle='#fff';c.font='bold 16px sans-serif';c.fillText('LIVE',18,27);
 c.font='bold 30px sans-serif';c.textAlign='center';c.fillText(label,w/2,h*.62);c.font='14px sans-serif';c.fillText('48.2K watching',w/2,h*.85);});
function stringLights(g,x0,x1,z0,z1,y,n=6){const m=glow('#ffd98a',2.2);for(let i=0;i<n;i++){const z=z0+(z1-z0)*i/(n-1);for(let k=0;k<10;k++)g.add(mesh(GEO.sphere,m,x0+(x1-x0)*(k+.5)/10,y-Math.sin((k+.5)/10*Math.PI)*1.2,z,.5,.5,.5));}}
function umbrella(g,x,z,col,y=0){g.add(mesh(new THREE.ConeGeometry(3.2,1.2,8),flatMat(col),x,y+4.6,z));g.add(mesh(GEO.cyl8,WHITE,x,y+2.3,z,.2,4.6,.2));}
function lpalm(g,x,z,s=1){g.add(mesh(GEO.cyl8,flatMat('#9c7a52'),x,8*s,z,.5*s,16*s,.5*s));for(let i=0;i<7;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(.9*s,7*s,4),flatMat('#4f9a3c'));f.position.set(x,16*s,z);f.rotation.set(0,i*.9,-1.9);f.geometry.translate(0,3.5*s,0);f.scale.set(1,1,.5);g.add(f);}}

// Design District: luxury boutiques with gold screens, the Fly's Eye Dome in the plaza and a palm courtyard.
function buildDesign(g){
 bx(g,flatMat('#e9e4da'),0,0,0,120,.6,90);
 boxWin(g,'glass','#f3efe6','#e7e1d6',-30,.6,-24,52,16,30);bx(g,GOLD,-30,16.6,-24,54,1.6,32);
 boxWin(g,'plain','#1d1d22','#2a2a30',28,.6,-26,44,20,28);
 const perf=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#d8b36a';c.fillRect(0,0,w,h);c.fillStyle='rgba(60,40,10,.45)';for(let y=4;y<h;y+=10)for(let x=(y/10)%2*5+4;x<w;x+=10){c.beginPath();c.arc(x,y,2.2,0,7);c.fill();}});
 bx(g,new THREE.MeshStandardMaterial({map:perf,metalness:.5,roughness:.35}),28,.6,-11.4,44,20,.8);
 // the dome: a geodesic ball on the plaza
 const dome=new THREE.Mesh(new THREE.IcosahedronGeometry(14,1),new THREE.MeshStandardMaterial({color:'#e8f4fb',roughness:.15,metalness:.4,transparent:true,opacity:.85,flatShading:true}));dome.position.set(-6,14.6,22);g.add(dome);
 g.add(mesh(new THREE.IcosahedronGeometry(14.3,1),new THREE.MeshBasicMaterial({color:NIGHT?'#c9a7ff':'#5f6d78',wireframe:true}),-6,14.6,22));
 for(const [x,z] of [[30,18],[44,30],[18,36],[-46,30]])lpalm(g,x,z,.8);
 bx(g,DARK,0,0,44,70,6,2);text(g,'DESIGN DISTRICT',4.6,glow(SUN,2.2),0,1,45.2,0,.6,66);
}
// Your home in Midtown: a white mid-rise with balconies, a rooftop pool and your name in lights over the lobby.
function buildHome(g){
 bx(g,flatMat('#e3dccd'),0,0,0,70,.6,60);
 boxWin(g,'plain','#f7f5f0','#e8e2d6',0,.6,-6,52,46,34);
 for(let i=1;i<9;i++)bx(g,flatMat('#ffffff'),0,.6+i*5,11.6,54,.6,3);
 for(let i=1;i<9;i++)bx(g,flatMat('#9fb6c4',{metalness:.3,roughness:.2}),0,1.8+i*5,13,54,1.2,.3);
 bx(g,flatMat('#f1ede4'),0,46.6,-6,54,1.2,36);bx(g,pool(),-10,47.8,-8,22,.6,12);
 for(let i=0;i<4;i++)bx(g,WHITE,8+i*4,47.8,-14,2.4,.6,5);umbrella(g,14,0,PURPLE,47.8);
 bx(g,flatMat('#2a2433'),0,.6,13,24,9,2);text(g,'MIDTOWN LOFTS',2.8,glow('#ffffff',1.8),0,5.5,14.2,0,.4,22);
 for(const [x,z] of [[-30,22],[30,22]])lpalm(g,x,z,.9);
}
// Club Space: a black warehouse downtown with the famous open-air Terrace on the roof, string lights and palms up there.
function buildClub(g){
 bx(g,flatMat('#cfcac0'),0,0,0,90,.6,74);
 boxWin(g,'plain','#2c2a33','#3a3842',0,.6,-4,72,20,48);
 bx(g,flatMat('#1b1a20'),0,20.6,-4,74,1.4,50);
 // the terrace: wooden deck, a pergola, palms in planters
 bx(g,flatMat('#b88a5a'),0,22,-4,66,.6,42);
 for(const x of [-28,-14,0,14,28])for(const z of [-22,14])g.add(mesh(GEO.cyl8,flatMat('#1b1a20'),x,28,z,.6,12,.6));
 stringLights(g,-30,30,-22,14,34,6);
 for(const [x,z] of [[-24,-14],[22,-16],[-20,8],[24,8]])lpalm(g,x,z,.6);
 bx(g,glow('#ff3b8b',2.4),0,22.6,-2,14,.8,10);
 // the door and the name
 bx(g,flatMat('#0f0e12'),0,.6,20.2,26,10,1.2);text(g,'CLUB SPACE',4.6,glow('#ffffff',2.6),0,11.6,21,0,.8,34);
 bx(g,flatMat('#b3123f'),0,.6,30,8,.3,18);
 if(NIGHT){const beam=new THREE.MeshBasicMaterial({color:'#ffc4f0',transparent:true,opacity:.2,depthWrite:false,blending:THREE.AdditiveBlending});for(const [x,a] of [[-20,.3],[20,-.3]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(8,1,150,16,1,true),beam);b.position.set(x,95,-4);b.rotation.z=a;g.add(b);}}
}
// The Arsht Center: two white halls on Biscayne Boulevard, a glass lobby, a colonnade and the awards carpet.
function buildArsht(g){
 bx(g,flatMat('#ddd6c9'),0,0,0,130,.6,96);
 for(const [x,w,h] of [[-34,50,30],[32,56,38]]){boxWin(g,'plain','#f4f1ea','#e9e4da',x,.6,-14,w,h,44);
  bx(g,flatMat('#ffffff'),x,h+.6,-14,w+4,2,48);}
 boxWin(g,'glass','#cfe7f0','#e4e0d8',0,.6,14,110,14,10);
 columns(g,WHITE,-50,50,22,.6,16,11,1.3);bx(g,WHITE,0,16.6,18,114,2,14);
 text(g,'ARSHT CENTER',5,glow(SUN,2.2),0,18.8,25.2,0,.6,70);
 bx(g,flatMat('#c43252'),0,.6,38,14,.3,30);
 for(let i=0;i<6;i++){g.add(mesh(GEO.cyl8,GOLD,-9,2.4,26+i*5,.4,3.6,.4));g.add(mesh(GEO.cyl8,GOLD,9,2.4,26+i*5,.4,3.6,.4));}
 if(NIGHT){const beam=new THREE.MeshBasicMaterial({color:'#e9d8ff',transparent:true,opacity:.2,depthWrite:false,blending:THREE.AdditiveBlending});for(const [x,a] of [[-50,.4],[50,-.4]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(9,1,170,16,1,true),beam);b.position.set(x,95,10);b.rotation.z=a;g.add(b);}}
}
// Edgewater Loft: your rented studio, the top floors of a slim glass tower with a purple crown and a ring-light glow.
function buildEdgewater(g){
 bx(g,flatMat('#dfe3e4'),0,0,0,60,.6,56);
 boxWin(g,'glass','#e4f2f2','#d6dde2',0,.6,0,40,10,36);
 const t=new THREE.Mesh(new THREE.CylinderGeometry(16,18,150,6),wallMat('glass','#cfe1f2'));t.position.y=85;t.rotation.y=Math.PI/6;g.add(t);
 for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.CylinderGeometry(16.4,16.4,1.2,6),glow(i===3?PURPLE:'#bfe6ff',i===3?2.6:1));r.position.y=128+i*7;r.rotation.y=Math.PI/6;g.add(r);}
 const crown=new THREE.Mesh(new THREE.CylinderGeometry(8,16,16,6),glow(PURPLE,1.8));crown.position.y=168;crown.rotation.y=Math.PI/6;g.add(crown);
 g.add(mesh(GEO.cyl8,flatMat('#9aa3b2'),0,184,0,.6,18,.6));
 bx(g,DARK,0,.6,19,30,6,1.2);text(g,'EDGEWATER LOFT',3.2,glow('#ffffff',2),0,2.2,19.8,0,.5,28);
}
// Frost Science: the white museum in Museum Park, its cone-shaped aquarium and the planetarium's sphere.
function buildFrost(g){
 bx(g,flatMat('#e7e2d8'),0,0,0,110,.6,84);
 boxWin(g,'plain','#fbfaf6','#efebe3',-20,.6,-14,60,18,44);
 const cone=new THREE.Mesh(new THREE.CylinderGeometry(20,10,26,40,1,true),new THREE.MeshStandardMaterial({color:'#2f8fb8',roughness:.1,metalness:.2,side:THREE.DoubleSide,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?.9:.1}));cone.position.set(30,13.6,-6);g.add(cone);
 g.add(mesh(new THREE.TorusGeometry(20,1,8,48).rotateX(Math.PI/2),WHITE,30,26.6,-6));
 g.add(mesh(GEO.sphere,flatMat('#f6f4ef',{roughness:.35}),-34,30,-10,14,14,14));
 bx(g,flatMat('#d9d4ca'),-34,18.6,-10,22,2,22);
 text(g,'FROST SCIENCE',4.4,glow(MINT,2),0,1,30,0,.6,60);bx(g,DARK,0,0,29,62,6.4,1.4);
 for(const [x,z] of [[-50,30],[50,30],[52,-30]])lpalm(g,x,z,.8);
}
// Bayfront Park: the lawn on the bay, the white sail canopy of the amphitheatre, a fountain and palms.
function buildBayfront(g){
 bx(g,grass(),0,0,0,120,.5,100);
 for(let i=0;i<5;i++){const sail=new THREE.Mesh(new THREE.ConeGeometry(14,14,3,1,true),flatMat('#fbfaf6',{side:THREE.DoubleSide}));sail.position.set(-28+i*14,12,-22);sail.rotation.set(0,i*.6,0);g.add(sail);}
 bx(g,flatMat('#d9d2c4'),-0,.5,-14,70,1.6,18);
 for(let r=0;r<4;r++)bx(g,flatMat('#cbc4b6'),0,.5,-2+r*5,60-r*4,.8,3);
 g.add(mesh(new THREE.CylinderGeometry(10,11,1.6,32),flatMat('#e6e0d4'),26,1.3,26));g.add(mesh(new THREE.CylinderGeometry(9,9,.6,32),pool(),26,2.2,26));
 g.add(mesh(GEO.cyl8,new THREE.MeshStandardMaterial({color:'#dff6ff',transparent:true,opacity:.7,emissive:new THREE.Color('#9fe6ff'),emissiveIntensity:NIGHT?1:.1}),26,6,26,1.2,8,1.2));
 for(const [x,z] of [[-50,-40],[-50,0],[-50,40],[50,-40],[50,0],[-20,44],[0,44]])lpalm(g,x,z,.9);
 bx(g,flatMat('#2a2433'),-20,0,48,50,5,1.4);text(g,'BAYFRONT PARK',3.8,glow(SUN,2),-20,.6,49.2,0,.5,46);
}
// The Metromover station: a canopy over the platform, an escalator tower and a waiting car (the loop itself is built
// across downtown in buildMetromover).
function buildStation(g){
 bx(g,flatMat('#d6d2c8'),0,0,0,56,.6,40);
 for(const x of [-20,0,20])g.add(mesh(GEO.cyl8,flatMat('#cfd4d8'),x,9,0,1.6,18,1.6));
 bx(g,flatMat('#bfc5c9'),0,18,0,50,2.4,22);
 const roof=new THREE.Mesh(new THREE.CylinderGeometry(14,14,52,24,1,false,0,Math.PI),flatMat('#eef1f3',{metalness:.3,roughness:.4}));roof.rotation.z=Math.PI/2;roof.position.y=20.4;roof.scale.set(1,1,.5);g.add(roof);
 boxWin(g,'glass','#d6ecf6','#d6dde2',-22,.6,14,10,22,10);
 bx(g,DARK,10,.6,18,30,5.4,1.2);text(g,'METROMOVER',3.4,glow(MINT,2.2),10,1.6,18.8,0,.5,28);
}
// Miami Worldcenter: a tower over a shopping street whose whole corner is a giant LED screen.
function buildWorldcenter(g){
 bx(g,flatMat('#d8d4cc'),0,0,0,90,.6,80);
 boxWin(g,'glass','#d9eaf2','#d6dde2',-18,.6,-18,40,110,30);bx(g,flatMat('#eef2f4'),-18,110.6,-18,30,6,22);
 boxWin(g,'plain','#f2efe8','#e6e1d8',18,.6,-4,44,22,50);
 bx(g,flatMat('#1b1a20'),18,22.6,21.6,44,22,1);bx(g,streamScreen('WORLDCENTER',PURPLE),18,23.2,22.2,42,20,.4);
 bx(g,flatMat('#1b1a20'),40.6,22.6,-4,1,22,46);bx(g,screenMat((c,w,h)=>{const gr=c.createLinearGradient(0,0,w,0);gr.addColorStop(0,MINT);gr.addColorStop(1,PURPLE);c.fillStyle=gr;c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='bold 40px sans-serif';c.textAlign='center';c.fillText('GO LIVE',w/2,h*.62);}),41.2,23.2,-4,.4,20,44);
 bx(g,DARK,-18,.6,-1.8,40,6,1.2);text(g,'MIAMI WORLDCENTER',3.2,glow('#ffffff',2),-18,2,-1,0,.5,38);
}
// The Knight Center: a round convention hall on the river under the hotel tower, TwitchCon banners down the front.
function buildKnight(g){
 bx(g,flatMat('#d5d0c6'),0,0,0,100,.6,80);
 const hall=new THREE.Mesh(new THREE.CylinderGeometry(30,32,18,40),wallMat('glass','#dfe8ef'));hall.position.set(-14,9.6,4);g.add(hall);
 g.add(mesh(new THREE.CylinderGeometry(32,30,4,40),flatMat('#f2efe8'),-14,20.6,4));
 g.add(mesh(new THREE.TorusGeometry(31,.8,6,64).rotateX(Math.PI/2),glow(PURPLE,2.2),-14,16,4));
 boxWin(g,'glass','#c6dce8','#d6dde2',28,.6,-18,30,120,26);bx(g,flatMat('#f1f4f5'),28,120.6,-18,24,8,20);
 for(let i=0;i<4;i++)bx(g,flatMat(i%2?PURPLE:'#ffffff'),-40+i*12,4,34.6,7,14,.4);
 bx(g,DARK,-14,.6,37,40,5,1.2);text(g,'KNIGHT CENTER',3.4,glow('#ffffff',2),-14,1.5,37.8,0,.5,38);
}
// Overtown Boxing Club: a red-brick gym, roll-up doors open on the ring, a giant glove over the door.
function buildGym(g){
 bx(g,flatMat('#cfc9bd'),0,0,0,70,.6,56);
 const brick=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#9c3f2c';c.fillRect(0,0,w,h);c.fillStyle='#7a2f22';for(let y=0;y<h;y+=8)for(let x=(y/8)%2*8;x<w;x+=16)c.fillRect(x,y,15,7);});
 const bm=new THREE.MeshStandardMaterial({map:brick,roughness:.9});
 const b=new THREE.Mesh(new THREE.BoxGeometry(56,16,38),[bm,bm,flatMat('#5a5c62'),flatMat('#5a5c62'),bm,bm]);b.position.set(0,8.6,-4);g.add(b);
 for(const x of [-16,0,16])bx(g,flatMat('#2b2a2e'),x,.6,15.2,11,10,.6);
 bx(g,glow('#ffe1a8',1.4),0,.6,15.6,10,9,.3);
 const glove=new THREE.Mesh(GEO.sphere,flatMat('#d7263d',{roughness:.4}));glove.position.set(0,22,10);glove.scale.set(6,5,4);g.add(glove);
 g.add(mesh(GEO.cyl8,WHITE,0,17,10,3,3,3));
 bx(g,DARK,0,16.6,15.4,44,4.6,1);text(g,'OVERTOWN BOXING',3,glow('#ffd56b',2),0,17.4,16.1,0,.5,42);
}
// Miami Police headquarters: a grey-blue block with a band of windows, the badge over the door and squad cars out front.
function buildPolice(g){
 bx(g,flatMat('#cfd3da'),0,0,0,84,.6,66);
 boxWin(g,'plain','#dde3ea','#c9cfd8',0,.6,-8,70,30,40);
 bx(g,flatMat('#1e3f78'),0,24,12.4,71,6,.8);text(g,'MIAMI POLICE',4,flatMat('#ffffff'),0,25,12.9,0,.4,50);
 g.add(mesh(new THREE.CylinderGeometry(4,4,.6,8).rotateX(Math.PI/2),GOLD,26,15,12.6));
 for(let i=0;i<4;i++){const x=-24+i*14,z=28;bx(g,flatMat(i%2?'#1e3f78':'#f8f8fb'),x,.6,z,6,3.4,11);bx(g,flatMat('#1d2333'),x,4,z+1,5.4,2.2,6);bx(g,glow(i%2?'#ff3b3b':'#3b7bff',3),x,6.2,z+1,4.6,.8,1.4);}
 g.add(mesh(GEO.cyl8,flatMat('#9aa3b2'),-34,20,14,.5,40,.5));bx(g,flatMat('#c8102e'),-31.6,34,14,4.6,3,.4);
}
// The Gerstein Justice Building: a tall modern courthouse, all vertical fins, with wide steps and a fountain.
function buildCourt(g){
 bx(g,flatMat('#e6dcc8'),0,0,0,80,.6,70);
 for(let i=0;i<4;i++)bx(g,STONE,0,.6,24+i*3,50-i*4,4-i,3);
 boxWin(g,'plain','#ece4d2','#d8cdb6',0,.6,-6,56,70,40);
 for(let i=0;i<12;i++)bx(g,flatMat('#f6f0e2'),-26+i*4.7,.6,14.6,1.4,70,1.6);
 bx(g,flatMat('#d8cdb6'),0,70.6,-6,60,3,44);
 bx(g,DARK,0,.6,18,44,5,1);text(g,'JUSTICE BUILDING',3.2,flatMat('#f6f0e2'),0,1.4,18.6,0,.4,42);
 g.add(mesh(new THREE.CylinderGeometry(8,8,1.4,24),flatMat('#d9d2c2'),-30,1.3,30));g.add(mesh(new THREE.CylinderGeometry(7,7,.5,24),pool(),-30,2,30));
}
// Miami International: the terminal's wave roof, the control tower and a jet at the gate.
function buildMIA(g){
 bx(g,flatMat('#c9cdbf'),0,0,0,150,.5,90);
 boxWin(g,'glass','#d2e6f5','#d5d9e0',0,.5,-26,130,14,26);
 for(let i=0;i<5;i++){const r=new THREE.Mesh(new THREE.CylinderGeometry(12,12,26,20,1,false,0,Math.PI),flatMat('#f2f4f5',{metalness:.2}));r.rotation.x=Math.PI/2;r.rotation.z=Math.PI/2;r.position.set(-52+i*26,14.5,-26);r.scale.set(.5,1,1);g.add(r);}
 g.add(mesh(GEO.cyl,WHITE,58,22,-40,3.4,44,3.4));g.add(mesh(new THREE.CylinderGeometry(8,6,7,12),GLASSD,58,47,-40));g.add(mesh(new THREE.CylinderGeometry(9,9,1.5,12),WHITE,58,51,-40));
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(4.6,46,8,16),WHITE);body.rotation.z=Math.PI/2;body.position.set(-10,6,16);g.add(body);
 const wing=new THREE.Shape();wing.moveTo(-6,0);wing.lineTo(8,0);wing.lineTo(-6,24);wing.lineTo(-12,24);wing.lineTo(-6,0);
 for(const sgn of [1,-1]){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(wing,{depth:1,bevelEnabled:false}),WHITE);m.rotation.x=sgn*Math.PI/2;m.position.set(-10,5,16);g.add(m);}
 const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(10,0);fin.lineTo(6,14);fin.lineTo(1,14);const f=new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{depth:1,bevelEnabled:false}),flatMat(MINT));f.position.set(8,8,15.5);g.add(f);
 bx(g,flatMat('#cfd4d8'),-10,6,-6,4,4,20);
 bx(g,DARK,-20,.5,-12.4,70,6,1);text(g,'MIAMI INTERNATIONAL',3.6,glow('#ffffff',2),-20,1.6,-11.6,0,.5,66);
}
// Versailles: the white Cuban restaurant on its corner, mirrored windows, the sign in gold and the ventanita queue.
function buildVersailles(g){
 bx(g,flatMat('#ddd6c8'),0,0,0,70,.6,56);
 boxWin(g,'plain','#f8f5ee','#e8e2d6',0,.6,-6,56,10,36);
 bx(g,flatMat('#bfe0d2',{metalness:.6,roughness:.15}),0,3,12.4,54,5,.4);
 bx(g,flatMat('#2e6b4f'),0,10.6,12,58,4.6,2);text(g,'VERSAILLES',4,glow(SUN,2.2),0,11.2,13.2,0,.5,40);
 bx(g,flatMat('#2e6b4f'),24,6,16,10,.6,6);bx(g,glow('#ffe6b0',1.6),24,2,12.8,8,3.6,.3);
 for(let i=0;i<5;i++)bx(g,flatMat(pick(['#e04e2f','#2f8ce0','#f2b705','#3fa36b','#ffffff'])),18-i*3.6,.6,22,1.6,3.6,1.2);
 for(const [x,z] of [[-30,20],[30,24]])lpalm(g,x,z,.8);
}
// loanDepot park: the ballpark with its retractable roof half open over the diamond and the plaza out front.
function buildBallpark(g){
 bx(g,flatMat('#d8d2c6'),0,0,0,150,.6,130);
 const bowl=new THREE.Mesh(new THREE.CylinderGeometry(58,62,20,48,1,true),wallMat('glass','#e8f0f4'));bowl.position.set(0,10.6,-4);g.add(bowl);
 g.add(mesh(new THREE.CylinderGeometry(58,58,.6,48),flatMat('#3f9b47'),0,1.2,-4));
 const dirt=new THREE.Mesh(new THREE.CylinderGeometry(20,20,.3,4),flatMat('#c98a52'));dirt.position.set(0,1.6,6);dirt.rotation.y=Math.PI/4;g.add(dirt);
 for(let r=0;r<4;r++){const t=new THREE.Mesh(new THREE.CylinderGeometry(56-r*5,58-r*5,3,48,1,true,Math.PI*.2,Math.PI*1.6),flatMat(r%2?'#1e88c8':'#16a5d8',{side:THREE.DoubleSide}));t.position.set(0,4+r*3.6,-4);g.add(t);}
 // the roof: three white panels slid back over the north stand, on their tall rails
 for(let i=0;i<3;i++)bx(g,flatMat(i%2?'#eef1f3':'#f7f8f9',{metalness:.3,roughness:.35}),0,24+i*2.4,-50-i*7,104-i*10,1.6,18);
 for(const x of [-54,54])bx(g,flatMat('#e6e8ea'),x,.6,-56,5,30,24);
 bx(g,flatMat('#ff6b2c'),0,.6,60,60,6,1.4);text(g,'LOANDEPOT PARK',4.4,glow('#ffffff',2),0,1.4,61.2,0,.5,56);
 if(NIGHT)for(const x of [-60,60]){bx(g,glow('#fffbe6',3),x,40,-20,8,3,2);}
}
// Bird Bowl: the 1950s bowling alley in Westchester, a giant pin on the roof and neon down the front.
function buildBowl(g){
 bx(g,flatMat('#d8d2c6'),0,0,0,80,.6,60);
 boxWin(g,'plain','#f4e8d0','#e2d6be',0,.6,-6,66,12,40);
 bx(g,flatMat(MINT),0,9,14.2,67,2,.6);bx(g,flatMat(CORAL),0,6,14.2,67,1.2,.6);
 const pin=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[3,0],[4,4],[3.4,8],[2,11],[2.6,14],[2,17],[0,18]].map(([x,y])=>new THREE.Vector2(x,y)),16),flatMat('#ffffff'));pin.position.set(-22,12.6,0);g.add(pin);
 g.add(mesh(new THREE.TorusGeometry(2.6,.5,6,16).rotateX(Math.PI/2),flatMat('#d7263d'),-22,25.8,0));
 bx(g,flatMat('#2a2433'),10,12.6,10,40,9,2);text(g,'BIRD BOWL',5,glow(CORAL,2.6),10,14.2,11.2,0,.5,36);
 for(let i=0;i<6;i++)bx(g,flatMat(pick(['#c43252','#2f6fd8','#f4f4f4','#ffd56b'])),-24+i*9,.6,24,5,3,9);
}
// Venetian Pool: the coral-rock lagoon in the Gables, its waterfall grotto, the striped loggia towers and palms.
function buildVenetian(g){
 bx(g,flatMat('#e8dcc4'),0,0,0,100,.6,84);
 const lagoon=new THREE.Mesh(new THREE.CylinderGeometry(30,30,.8,40),pool());lagoon.scale.set(1.3,1,.9);lagoon.position.set(4,1,6);g.add(lagoon);
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;g.add(mesh(new THREE.DodecahedronGeometry(3+rnd()*2),flatMat('#d8c39a',{flatShading:true}),4+Math.cos(a)*38,1.5,6+Math.sin(a)*27));}
 g.add(mesh(new THREE.DodecahedronGeometry(9),flatMat('#cdb48a',{flatShading:true}),-26,5,-16));
 for(const x of [-34,34]){boxWin(g,'plain','#f3e2c0','#c8643c',x,.6,-30,12,18,12);g.add(mesh(GEO.hip,rustMat('#c8643c'),x,18.6,-30,13,6,13));}
 bx(g,flatMat('#f3e2c0'),0,.6,-32,56,9,6);for(let i=0;i<6;i++)bx(g,flatMat('#e4c79a'),-25+i*10,.6,-28.6,4,7,.4);
 for(const [x,z] of [[-44,10],[44,10],[-40,34],[40,34],[0,-14]])lpalm(g,x,z,.9);
 bx(g,DARK,0,.6,40,46,5,1.2);text(g,'VENETIAN POOL',3.6,glow(SUN,2),0,1.4,40.8,0,.5,42);
}
// The University of Miami: a lake, a tall stone tower, lecture halls round a green quad, orange and green banners.
function buildCampus(g){
 bx(g,grass(),0,0,0,140,.5,110);
 const lake=new THREE.Mesh(new THREE.CylinderGeometry(20,20,.6,32),pool());lake.scale.set(1.4,1,.8);lake.position.set(36,.8,18);g.add(lake);
 for(const [x,z,w,d] of [[-40,-30,40,24],[0,-38,34,20],[-48,14,22,34]]){boxWin(g,'plain','#f2ead8','#c8643c',x,.5,z,w,14,d);g.add(mesh(GEO.hip,rustMat('#c8643c'),x,14.5,z,w+1.6,5,d+1.6));}
 boxWin(g,'plain','#efe4cc','#d8cdb6',22,.5,-30,14,56,14);g.add(mesh(GEO.hip,rustMat('#b9573a'),22,56.5,-30,15,10,15));
 for(let i=0;i<5;i++){g.add(mesh(GEO.cyl8,WHITE,-20+i*10,6,10,.3,12,.3));bx(g,flatMat(i%2?'#f47321':'#005030'),-18+i*10,8,10,3.6,4,.2);}
 bx(g,DARK,-6,.5,48,60,5.4,1.2);text(g,'UNIVERSITY OF MIAMI',3.4,glow('#ffffff',2),-6,1.4,48.8,0,.5,56);
}
// Vizcaya: the Italian villa on the bay with its formal gardens and the stone barge in the water.
function buildVizcaya(g){
 bx(g,flatMat('#bcd69a'),0,0,0,120,.5,96);
 boxWin(g,'plain','#efe2c6','#c8643c',0,.5,-24,60,18,36);
 for(const x of [-26,26])boxWin(g,'plain','#efe2c6','#c8643c',x,.5,-24,12,24,12);
 g.add(mesh(GEO.hip,rustMat('#c8643c'),0,18.5,-24,62,6,38));for(const x of [-26,26])g.add(mesh(GEO.hip,rustMat('#b9573a'),x,24.5,-24,13,5,13));
 // parterres: low hedges in a grid, a fountain in the middle
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)bx(g,flatMat('#4f8f3d'),-36+i*24,.5,10+j*18,18,2,12);
 g.add(mesh(new THREE.CylinderGeometry(5,5,1.6,24),STONE,0,1.3,19));g.add(mesh(GEO.cyl8,STONE,0,4,19,.8,6,.8));
 bx(g,STONE,0,.5,44,50,3,8);
 bx(g,DARK,0,.5,38,30,5,1);text(g,'VIZCAYA',4,glow(SUN,2),0,1.2,38.8,0,.5,28);
 for(const [x,z] of [[-54,-40],[54,-40],[-54,30],[54,30]])lpalm(g,x,z,.9);
}
// The Grove House: the creator mansion in Coconut Grove, glass boxes stacked over a pool, a giant LED name on the lawn.
function buildGroveHouse(g){
 bx(g,flatMat('#e3dccd'),0,0,0,100,.6,80);bx(g,grass(),-30,.6,10,36,.4,40);
 boxWin(g,'glass','#e7f1f7','#ece8e0',-6,.6,-18,56,13,30);
 boxWin(g,'plain','#fbfaf7','#ece8e0',10,13.6,-14,58,12,34);bx(g,flatMat('#f8f6f0'),10,25.6,-14,62,1.6,38);
 bx(g,flatMat('#d9cdb7'),6,.6,14,62,1,26);bx(g,pool(),6,1,16,40,1,14);
 for(let i=0;i<5;i++)bx(g,WHITE,-12+i*8,1.4,27,3,1,6);
 g.add(mesh(new THREE.TorusGeometry(3,.5,8,24),glow('#ffffff',2.6),36,8,16));g.add(mesh(GEO.cyl8,DARK,36,3,16,.3,6,.3));
 bx(g,glow(PURPLE,2.4),-30,.6,36,42,7,1.6);text(g,'GROVE HOUSE',4,flatMat('#ffffff'),-30,1.6,37.2,0,.6,38);
 for(const [x,z] of [[-46,-34],[46,-34],[46,32],[-48,0]])lpalm(g,x,z,1);
}
// Crandon Park Beach on Key Biscayne: palms, cabanas, a boardwalk and the beach's own name board.
function buildCrandon(g){
 bx(g,flatMat('#f6e8c4'),0,0,0,130,.5,90);
 for(let i=0;i<5;i++){const x=-44+i*22;bx(g,flatMat(pick([CORAL,MINT,SUN,'#ffffff'])),x,.5,-30,12,6,8);g.add(mesh(GEO.hip,flatMat('#fbf8f2'),x,6.5,-30,13,3,9));}
 bx(g,flatMat('#c9a27a'),0,.5,-14,120,.8,6);
 for(let i=0;i<16;i++)umbrella(g,-56+rnd()*112,-2+rnd()*40,pick([CORAL,MINT,SUN,PURPLE,'#ffffff']),.5);
 for(let i=0;i<8;i++)lpalm(g,-60+i*17,-44+rnd()*6,.9);
 bx(g,DARK,0,.5,46,46,5,1.2);text(g,'CRANDON PARK',3.6,glow(SUN,2),0,1.3,46.8,0,.5,42);
}
// Jungle Island: a jungle of palms and banyans, a big thatched dome, the zip-line tower and the flamingo lagoon.
function buildJungle(g){
 bx(g,flatMat('#a9c98a'),0,0,0,120,.5,80);
 const dome=new THREE.Mesh(GEO.dome,flatMat('#c49a5a',{roughness:.95}));dome.scale.set(22,14,22);dome.position.set(-14,.5,-10);g.add(dome);
 g.add(mesh(GEO.cyl8,flatMat('#8a6a46'),30,16,-14,1.6,32,1.6));bx(g,flatMat('#7a5a3a'),30,32,-14,10,1,10);
 for(let i=0;i<8;i++)g.add(mesh(GEO.cyl8,flatMat('#333'),30-i*7,30-i*3.4,-14+i*4,.15,.3,.15));
 const lag=new THREE.Mesh(new THREE.CylinderGeometry(12,12,.6,24),pool());lag.position.set(24,.8,18);g.add(lag);
 for(let i=0;i<9;i++){const x=16+rnd()*16,z=12+rnd()*12;g.add(mesh(GEO.cyl8,flatMat('#ff8fb0'),x,2.4,z,.2,3,.2));g.add(mesh(GEO.sphere,flatMat('#ff7aa2'),x,4.4,z,1,.8,1.4));}
 for(let i=0;i<14;i++){const x=-56+rnd()*112,z=-36+rnd()*72;if(Math.hypot(x+14,z+10)<24||Math.hypot(x-24,z-18)<14)continue;i%2?lpalm(g,x,z,.8):g.add(mesh(new THREE.IcosahedronGeometry(7,1),flatMat(pick(['#3f8a3a','#4f9a3c','#2f7a35']),{flatShading:true}),x,8,z));}
 bx(g,DARK,-14,.5,36,40,5,1.2);text(g,'JUNGLE ISLAND',3.4,glow(SUN,2),-14,1.3,36.8,0,.5,38);
}
// Your superyacht at Island Gardens, the marina on Watson Island.
function buildYacht(g){
 const hull=new THREE.Shape();hull.moveTo(-34,-9);hull.lineTo(22,-9);hull.quadraticCurveTo(40,-6,46,0);hull.quadraticCurveTo(40,6,22,9);hull.lineTo(-34,9);hull.lineTo(-34,-9);
 const h=new THREE.ExtrudeGeometry(hull,{depth:7,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2});h.rotateX(-Math.PI/2);g.add(mesh(h,flatMat('#1b1d26'),0,-1,0));
 const deck=(x,y,w,d,hh,col)=>{const s=new THREE.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2-6,-d/2);s.quadraticCurveTo(w/2,0,w/2-6,d/2);s.lineTo(-w/2,d/2);const e=new THREE.ExtrudeGeometry(s,{depth:hh,bevelEnabled:false});e.rotateX(-Math.PI/2);g.add(mesh(e,flatMat(col),x,y,0));bx(g,flatMat('#2a3442'),x+1,y+hh*.3,0,w-8,hh*.45,d+.4);};
 deck(-2,6,52,15,5,'#f6f6f2');deck(-6,11,36,12,4.4,'#f6f6f2');deck(-10,15.4,20,9,3.6,'#f6f6f2');
 bx(g,glow(PURPLE,1.6),-24,6.1,0,8,.4,8);g.add(mesh(new THREE.CylinderGeometry(6,6,.4,16),flatMat('#3a3d46'),26,7,0));
}
// Homestead-Miami Speedway: the oval with its grandstand, the infield and the pit garages.
function buildSpeedway(g){
 bx(g,flatMat('#9fbf7a'),0,0,0,170,.4,110);
 const shape=new THREE.Shape();const RX=70,RZ=40;shape.absellipse(0,0,RX,RZ,0,Math.PI*2);const hole=new THREE.Path();hole.absellipse(0,0,RX-12,RZ-12,0,Math.PI*2,true);shape.holes.push(hole);
 const track=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}),flatMat('#4b4e57'));track.rotation.x=-Math.PI/2;track.position.y=.4;g.add(track);
 const line=new THREE.Mesh(new THREE.RingGeometry(RX-6.2,RX-5.6,96),flatMat('#f4f1ea'));line.rotation.x=-Math.PI/2;line.scale.set(1,RZ/RX*1.08,1);line.position.y=1.5;g.add(line);
 for(let i=0;i<6;i++)bx(g,flatMat(i%2?'#ffffff':'#d7263d'),-30+i*12,1.4,-RZ-2,12,.2,3);
 // grandstand along the front straight
 for(let r=0;r<5;r++)bx(g,flatMat(r%2?'#c8ced6':'#d7263d'),0,.4+r*2.6,RZ+6+r*3,110,2.6,3);
 bx(g,flatMat('#eef1f3'),0,13.4,RZ+19,112,1.6,10);
 for(let i=0;i<8;i++)bx(g,flatMat('#e6e3dc'),-35+i*10,.4,-4,8,4,8);
 for(let i=0;i<6;i++)bx(g,flatMat(pick(['#d7263d','#2f6fd8','#ffd56b','#1b1b1f'])),-50+i*20,1.4,-RZ+6,3,1.6,6);
 bx(g,DARK,0,15,RZ+24,90,6,1.2);text(g,'HOMESTEAD-MIAMI SPEEDWAY',3.4,glow('#ffffff',2),0,16,RZ+24.8,0,.5,86);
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
 // I-95 down from the north, over the river and on south-west as US-1 toward Homestead
 mapRoad([[600,-140],[628,120],[648,320],[676,500],[706,622]],'exp',{name:'i95n'});
 mapRoad([[706,622],[716,650],[730,690]],'exp',{bridge:{h:9},name:'i95river',smooth:1});
 mapRoad([[730,690],[800,790],[930,900],[1100,980],[1300,1040],[1600,1096],[1900,1136],[2300,1180]],'exp',{name:'us1'});
 // the Dolphin Expressway past the airport
 mapRoad([[-300,598],[100,604],[400,596],[600,566],[684,540]],'exp',{name:'836'});
 // Biscayne Boulevard along the bay, then the bridge over the river mouth onto the bayside drive south to the Grove
 mapRoad([[700,-140],[784,56],[862,164],[942,240],[1016,302],[1086,352],[1140,398],[1168,440]],'art',{name:'biscayne'});
 mapRoad([[1168,440],[1184,490],[1200,556]],'art',{bridge:{h:4},name:'brickellbridge',smooth:1});
 mapRoad([[1200,556],[1300,596],[1420,636],[1540,668],[1660,706],[1800,746],[2000,792],[2300,846]],'art',{name:'bayshore'});
 // east-west roads: 36th Street, the Tamiami Trail, Coral Way, Bird Road
 mapRoad([[-300,236],[300,228],[640,212],[790,196]],'art',{name:'36th'});
 mapRoad([[-300,836],[200,826],[500,806],[740,782],[900,760],[1060,710],[1200,560]],'art',{name:'tamiami'});
 mapRoad([[-300,968],[300,956],[700,934],[1000,906],[1200,866],[1340,820]],'art',{name:'coralway'});
 mapRoad([[-300,1110],[400,1096],[800,1088],[1200,1118],[1600,1150]],'art',{name:'bird'});
 // north-south: 27th Avenue, 57th Avenue, LeJeune Road
 mapRoad([[470,-140],[480,300],[500,600],[520,900],[540,1340]],'art',{name:'27th'});
 mapRoad([[230,-140],[236,400],[248,560]],'art',{name:'57th'});
 mapRoad([[360,930],[380,1100],[400,1340]],'art',{name:'lejeune'});
 // MacArthur Causeway over Watson Island to the Beach, Rickenbacker Causeway to Virginia Key and Key Biscayne
 mapRoad([[1016,302],[1080,276],[1140,252],[1240,214],[1310,168],[1380,90],[1452,-140]],'exp',{bridge:{h:8},name:'macarthur',smooth:2});
 mapRoad([[1330,606],[1380,540],[1440,470],[1520,420],[1600,392],[1690,356]],'art',{bridge:{h:7,pylon:.42},name:'rickenbacker',smooth:2});
 mapRoad([[1690,356],[1780,326],[1880,306],[1980,300],[2100,290]],'art',{name:'crandonblvd'});
}
// streets: each district gets its own warped grid, clipped to the district (kept from the shared city renderer)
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
  const w=s.d==='downtown'||s.d==='southbay'?11:s.d==='edgewater'?11:s.d==='keyvillage'?7:s.d==='grove'||s.d==='gables'?8:9;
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
const LAND_COL={main:'#e7dfcb',watson:'#e3dcc7',vkey:'#e6dcc2',key:'#e9e0c8',spoil:'#dcd6c0'};
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d');
 // Biscayne Bay: clear green-blue in the shallows, deeper blue out toward the keys
 const a=m2w(900,300),b=m2w(2000,0);const bay=g.createLinearGradient(cx(a.x),cz(a.z),cx(b.x),cz(b.z));bay.addColorStop(0,'#5cc8c0');bay.addColorStop(.5,'#3cb0c8');bay.addColorStop(1,'#2a86b8');
 g.fillStyle=bay;g.fillRect(0,0,c.width,c.height);
 const lands=[[MAINLAND,'main'],...ISLETS.map(([k,p])=>[p,k])];
 // grass flats and pale shallows round the shores
 for(const [poly] of lands){g.strokeStyle='rgba(180,240,220,.5)';g.lineWidth=30*cs;mapPath(g,poly);g.stroke();}
 for(let i=0;i<4000;i++){const mx=rr(500,2300),my=rr(-200,900);if(landAt({x:mx,y:my}))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.04,.12)})`;g.fillRect(cx(w.x),cz(w.z),rr(4,14)*cs,1*cs);}
 // seawalls, then the land
 for(const [poly] of lands){g.strokeStyle='#f1ebdc';g.lineWidth=6*cs;mapPath(g,poly);g.stroke();}
 for(const [poly,k] of lands){g.fillStyle=LAND_COL[k];mapPath(g,poly);g.fill();}
 g.save();for(const [poly] of lands)mapPath(g,poly);g.clip();
 for(let i=0;i<7000;i++){const mx=rr(-200,2300),my=rr(-200,1300);const w=m2w(mx,my);g.fillStyle=`rgba(${pick(['160,190,120','205,195,165','236,230,214','140,175,105'])},${rr(.03,.08)})`;g.beginPath();g.ellipse(cx(w.x),cz(w.z),rr(6,30)*cs,rr(4,18)*cs,rnd()*3,0,7);g.fill();}
 for(let i=0;i<50000;i++){g.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?250:130},${rnd()<.5?240:100},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 g.restore();
 // green districts: the Gables and the Grove under their tree canopy, the keys' parkland
 g.save();mapPath(g,MAINLAND);g.clip();
 g.fillStyle='rgba(130,175,95,.32)';mapPath(g,chaikin([[700,780],[1300,700],[1700,720],[1650,900],[1300,1100],[700,1300]],2));g.fill();
 // the farmland and nurseries round Homestead: a patchwork of fields
 for(let i=0;i<600;i++){const mx=rr(1500,2300),my=rr(840,1400),m={x:mx,y:my};if(zoneOf(m)!=='farm')continue;const w=m2w(mx,my);g.save();g.translate(cx(w.x),cz(w.z));g.rotate(rr(-.1,.1));g.fillStyle=pick(['#b9c98a','#a7c27a','#c9c68e','#9fbf74','#d4c694']);g.fillRect(-rr(30,60)*cs,-rr(20,40)*cs,rr(60,120)*cs,rr(40,80)*cs);
  g.strokeStyle='rgba(90,120,60,.25)';g.lineWidth=1*cs;for(let k=-40;k<40;k+=5){g.beginPath();g.moveTo(k*cs,-30*cs);g.lineTo(k*cs,30*cs);g.stroke();}g.restore();}
 g.restore();
 for(const [k,p] of ISLETS)if(k!=='spoil'){g.fillStyle=k==='key'?'#b9d494':'#acd08a';mapPath(g,p);g.fill();}
 for(const p of SPOIL){g.fillStyle='#bcd69a';mapPath(g,p);g.fill();}
 // the river: a darker, greener channel with its own quay walls
 g.strokeStyle='#efe8d8';g.lineWidth=(RIVER_W+4)*cs;mapPath(g,RIVER,false);g.stroke();
 g.strokeStyle='#2f8f9c';g.lineWidth=RIVER_W*cs;mapPath(g,RIVER,false);g.stroke();
 g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1*cs;mapPath(g,RIVER.map(([x,y])=>[x,y-2]),false);g.stroke();
}
// Crandon's beach along the Key's ocean side, and a strip of sand on Virginia Key
function paintCoast(){
 const g=groundCanvas.getContext('2d');
 g.save();mapPath(g,KEY);g.clip();g.strokeStyle='#f6e8c4';g.lineWidth=34*cs;mapPath(g,KEY);g.stroke();g.restore();
 g.save();mapPath(g,VKEY);g.clip();g.strokeStyle='#f3e4bd';g.lineWidth=16*cs;mapPath(g,VKEY);g.stroke();g.restore();
 for(const p of [KEY,VKEY]){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2*cs;mapPath(g,p.map(([x,y])=>[x+(x-1880)*.02,y+(y-320)*.04]));g.stroke();}
}
function paintPlots(){
 const g=groundCanvas.getContext('2d');
 for(const p of plots){g.fillStyle='#f1ebdf';g.fillRect(cx(p.x0-3),cz(p.z0-3),(p.x1-p.x0+6)*cs,(p.z1-p.z0+6)*cs);g.fillStyle=p.surface;g.fillRect(cx(p.x0),cz(p.z0),(p.x1-p.x0)*cs,(p.z1-p.z0)*cs);}
 // MIA's runways: two long strips with their markings, taxiways and the grass between
 const j=LANDMARKS.mia.w;
 g.fillStyle='#bac49a';g.fillRect(cx(j.x-260),cz(j.z+70),420*cs,170*cs);
 for(const dz of [100,190]){g.fillStyle='#4b4e57';g.fillRect(cx(j.x-250),cz(j.z+dz),400*cs,26*cs);g.fillStyle='#f4f1ea';for(let x=j.x-230;x<j.x+130;x+=24)g.fillRect(cx(x),cz(j.z+dz+12.2),12*cs,1.6*cs);
  for(let k=0;k<6;k++){g.fillRect(cx(j.x-246),cz(j.z+dz+3+k*3.6),14*cs,1.6*cs);g.fillRect(cx(j.x+130),cz(j.z+dz+3+k*3.6),14*cs,1.6*cs);}}
 g.fillStyle='#5a5d64';g.fillRect(cx(j.x-200),cz(j.z+40),12*cs,60*cs);g.fillRect(cx(j.x+60),cz(j.z+40),12*cs,60*cs);g.fillRect(cx(j.x-200),cz(j.z+150),12*cs,40*cs);
}

// ---------- the generic city: lots along every road, then fill what's left ----------
function aptTower(x,z,w,d,ang,zone){
 let h=zone==='edgewater'?rr(70,150):rr(50,110);h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<12)return midBlock(x,z,w,d,ang,zone);
 const c=Math.cos(ang),s=Math.sin(ang);
 obox(wallMat('plain','#fbfaf7'),flatMat('#e8e4dc'),x,0,z,w,h,d,ang);
 // balcony bands with blue-green glass railings, wrapping the two faces the camera sees
 for(let y=6;y<h-2;y+=5){obox(flatMat('#ffffff'),flatMat('#f4f2ec'),x+(d/2+.9)*s,y,z+(d/2+.9)*c,w,.5,1.8,ang);obox(flatMat('#8fc6c8',{roughness:.2,metalness:.3}),null,x+(d/2+1.7)*s,y+.5,z+(d/2+1.7)*c,w,1,.3,ang);}
 if(rnd()<.5)obox(new THREE.MeshStandardMaterial({color:'#3fd0e6',roughness:.08}),null,x,h,z,w*.5,.6,d*.4,ang);
 if(NIGHT&&rnd()<.4)obox(glow(pick(['#9146ff','#2fd0c4','#ffffff']),2),null,x,h-1.5,z,w+.4,1,d+.4,ang);
}
function stripMall(x,z,w,d,ang){
 let h=rr(5,7);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const c=Math.cos(ang),s=Math.sin(ang);obox(wallMat('plain',pick(['#f1e6d2','#e9efe9','#f6efe2'])),flatMat('#dcd8cf'),x,0,z,w,h,d,ang);
 obox(flatMat(pick(['#2fd0c4','#ff6b5e','#9146ff','#ffc93c','#2f6fd8'])),null,x+(d/2+.3)*s,h-1.6,z+(d/2+.3)*c,w*.95,1.4,.4,ang);
}
function gallery(x,z,w,d,ang){
 let h=rr(7,14);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const dark=rnd()<.4;obox(wallMat(rnd()<.4?'glass':'plain',dark?'#2a2a30':pick(['#ffffff','#f4f1ea','#e9e6e0'])),flatMat('#d9d6cf'),x,0,z,w,h,d,ang);
 if(rnd()<.35){const c=Math.cos(ang),s=Math.sin(ang);obox(GOLD,null,x+(d/2+.15)*s,h*.2,z+(d/2+.15)*c,w*.6,h*.6,.3,ang);}
}
const ZONE_LOT={
 design:{w:[16,26],d:[16,24],set:1.5,gap:[1,3],kind:'gallery'},
 edgewater:{w:[22,30],d:[20,28],set:3,gap:[4,8],kind:'apt'},
 downtown:{w:[20,30],d:[18,28],set:2,gap:[1.5,4],kind:'tower'},
 overtown:{w:[14,22],d:[14,22],set:1.6,gap:[1,3],kind:'mid'},
 southbay:{w:[22,30],d:[20,28],set:3,gap:[3,7],kind:'apt'},
 havana:{w:[10,15],d:[10,15],set:1.4,gap:[.8,2],kind:'low'},
 gables:{w:[22,30],d:[22,30],set:3,gap:[3,6],kind:'villa'},
 grove:{w:[20,28],d:[20,28],set:3,gap:[4,8],kind:'villa'},
 westchester:{w:[11,15],d:[11,15],set:2,gap:[2,4],kind:'suburb'},
 keyvillage:{w:[22,30],d:[22,30],set:3,gap:[3,6],kind:'villa'},
};
function placeBuilding(x,z,w,d,ang,zone){
 const L=ZONE_LOT[zone];if(!L)return;
 switch(L.kind){
  case 'gallery':return rnd()<.2?midBlock(x,z,w,d,ang,zone):gallery(x,z,w,d,ang);
  case 'apt':return rnd()<.65?aptTower(x,z,w,d,ang,zone):tower(x,z,w,d,ang,zone);
  case 'tower':return rnd()<.6?tower(x,z,w,d,ang,zone,{crane:rnd()<.06}):midBlock(x,z,w,d,ang,zone);
  case 'mid':return rnd()<.25?stripMall(x,z,w,d,ang):midBlock(x,z,w,d,ang,zone);
  case 'low':return rnd()<.15?stripMall(x,z,w*1.4,d,ang):lowHouse(x,z,w,d,ang,zone);
  case 'villa':return villa(x,z,w,d,ang,zone);
  case 'suburb':return rnd()<.12?stripMall(x,z,w*2,d*1.2,ang):lowHouse(x,z,w,d,ang,zone);
 }
}
function paintRoads(){
 const g=groundCanvas.getContext('2d');g.lineCap='round';g.lineJoin='round';
 const order=['dirt','st','art','exp'];
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;if(SIDE[k]){g.strokeStyle=k==='st'?'#ece4d6':'#f1ebdf';g.lineWidth=(r.w+SIDE[k]*2)*cs;worldPath(g,r.pts);g.stroke();}}
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;g.strokeStyle=k==='st'?'#6a6c72':'#5a5d64';g.lineWidth=r.w*cs;worldPath(g,r.pts);g.stroke();}
 for(const r of roads){if(r.bridge||r.kind==='st'||r.kind==='dirt')continue;
  if(r.kind==='exp'){g.strokeStyle='#cfd1cf';g.lineWidth=1.8*cs;worldPath(g,r.pts);g.stroke();g.strokeStyle='#f4f1ea';g.setLineDash([5*cs,7*cs]);for(const off of [-6,6]){g.lineWidth=.7*cs;worldPath(g,offsetLine(r.pts,off));g.stroke();}g.setLineDash([]);}
  else{g.strokeStyle='#f3d36b';g.lineWidth=.9*cs;g.setLineDash([7*cs,7*cs]);worldPath(g,r.pts);g.stroke();g.setLineDash([]);}
 }
 // palm-lined medians on the boulevards
 for(const name of ['biscayne','collins','fifth']){const r=roads.find(q=>q.name===name);if(!r)continue;g.strokeStyle='#8fbf6a';g.lineWidth=2.2*cs;worldPath(g,r.pts);g.stroke();}
}
function offsetLine(pts,off){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [p[0]-dz/L*off,p[1]+dx/L*off];});}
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
 deco:DECO,
 havana:['#f6d7a7','#f2b8a0','#bfe3d0','#f8e9b0','#a8d8e8','#f4c6c6','#e7d3f0','#fdf3e1','#ffcf9e','#c7e8b4'],
 tile:['#c8643c','#b9573a','#d27a4a','#a84f34','#cf6d43'],
 flat:['#e6e1d8','#ddd8cf','#efeae1','#d4d8db','#e9e2d6'],
 tower:['#cfe8f2','#d9eef4','#e2f2f0','#d6ecf6','#e8f4f4','#c4e2ee','#bfe6e2'],
 mid:['#fbf6ee','#f2ebe0','#e9eef2','#f6efe4','#fde6da','#e0f0ec','#efe6f4'],
 mural:['#ff5fa8','#ffd23f','#3fe6ff','#7a5cff','#2ed47a','#ff7a2f','#f4f1ea','#14213d'],
};
function waterTank(x,y,z){addGeo(flatMat('#e8e6e0'),GEO.cyl8,M4(x,y+1.6,z,0,1.6,3.2,1.6));}
// a pastel Deco block: flat roof, a stepped parapet, an eyebrow band; at night a neon stripe along the top
function decoHouse(x,z,w,d,ang,zone){
 let h=zone==='sobe'?rr(10,22):rr(8,15);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const col=pick(PAL.deco),c=Math.cos(ang),s=Math.sin(ang);
 obox(wallMat('louvre',col),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 obox(flatMat('#fbf8f2'),flatMat('#efe9de'),x,h,z,w+.6,1.2,d+.6,ang);
 if(rnd()<.55){const fw=Math.min(w*.3,6);obox(flatMat('#fbf8f2'),flatMat('#efe9de'),x+(d/2-1)*s,h,z+(d/2-1)*c,fw,rr(3,7),2,ang);}
 if(NIGHT&&zone==='sobe'&&rnd()<.7)obox(glow(pick(['#ff4fb0','#3fe6ff','#ffd56b','#b06bff']),2.4),null,x+(d/2+.2)*s,h-1.4,z+(d/2+.2)*c,w*.9,.5,.4,ang);
 if(zone==='sobe'&&rnd()<.35)addGeo(flatMat(pick(['#ff5fa8','#1fb8b0','#ffd56b','#ffffff'])),GEO.boxg,M4(x+(d/2+1.4)*s,3.2,z+(d/2+1.4)*c,ang,w*.85,.4,2.6));
}
// a low Little Havana or Grove house: pastel walls under clay tile
function lowHouse(x,z,w,d,ang,zone){
 let h=zone==='havana'&&rnd()<.3?rr(8,13):rr(5,8);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);
 obox(wallMat('plain',pick(PAL.havana)),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const mat=rustMat(pick(PAL.tile)),along=w>d,rh=rr(2.2,3.6);
 if(rnd()<.7){if(rnd()<.5)addGeo(mat,GEO.gable,M4(x,h,z,ang+(along?Math.PI/2:0),(along?d:w)+1.2,rh,(along?w:d)+1.2));else addGeo(mat,GEO.hip,M4(x,h,z,ang,w+1.2,rh,d+1.2));}
 else obox(flatMat('#f1ece2'),flatMat('#e6e0d4'),x,h,z,w,1,d,ang);
 if(zone==='havana'&&rnd()<.3){const c=Math.cos(ang),s=Math.sin(ang);addGeo(flatMat(pick(['#e04e2f','#2f8ce0','#f2b705','#3fa36b'])),GEO.boxg,M4(x+(d/2+1.2)*s,3.2,z+(d/2+1.2)*c,ang,w*.85,.4,2.4));}
 if(zone==='grove'&&rnd()<.4)tree(x+rr(-w,w)*.6,z+rr(-d,d)*.6,rr(.7,1));
}
// a Wynwood warehouse: low and wide, one wall painted
function warehouse(x,z,w,d,ang){
 let h=rr(6,11);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 obox(flatMat(pick(PAL.mural)),flatMat(pick(['#d9d4ca','#cfd6dc','#e3e6e8'])),x,0,z,w,h,d,ang);
 if(rnd()<.6){const c=Math.cos(ang),s=Math.sin(ang);obox(flatMat(pick(PAL.mural)),null,x+(d/2+.1)*s,0,z+(d/2+.1)*c,w*rr(.3,.8),h*rr(.4,.9),.3,ang);}
}
// a walled villa with a pool: Star Island, the Venetian Islands, Fisher Island, the Grove
function villa(x,z,w,d,ang,zone){
 let h=rr(7.5,11.5);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const col=pick(['#fbf8f2','#f6efe4','#f2ece0','#fde6da','#e9f2ee','#f8f5ee']);
 const c=Math.cos(ang),s=Math.sin(ang);
 const hw=w*.72,hd=d*.6,ox=0,oz=-d*.14;const X=x+ox*c+oz*s,Z=z-ox*s+oz*c;
 obox(wallMat(rnd()<.5?'glass':'plain',col),flatMat('#e8e2d6'),X,0,Z,hw,h,hd,ang);
 if(rnd()<.5)addGeo(rustMat(pick(PAL.tile)),GEO.hip,M4(X,h,Z,ang,hw+1.6,rr(3,4.5),hd+1.6));
 else obox(flatMat('#efeae1'),flatMat('#f6f2ea'),X,h,Z,hw+1.6,.8,hd+1.6,ang);
 const wc=flatMat('#f4efe6');
 for(const [u,v,ww,dd] of [[0,-d/2,w,1],[-w/2,0,1,d],[w/2,0,1,d]])obox(wc,wc,x+u*c+v*s,0,z-u*s+v*c,ww,2.2,dd,ang);
 if(rnd()<.7){const u=-w*.15,v=d*.3;obox(new THREE.MeshStandardMaterial({color:'#3fd0e6',roughness:.08,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1:.1}),null,x+u*c+v*s,.1,z-u*s+v*c,w*.4,.5,d*.2,ang);}
 for(let i=0;i<2;i++)if(rnd()<.6)palm(x+rr(-.45,.45)*w*c+(d*.4)*s,z-rr(-.45,.45)*w*s+(d*.4)*c,rr(.7,.95));
}
function midBlock(x,z,w,d,ang,zone){
 let h=zone==='downtown'?rr(20,50):zone==='brickell'?rr(26,60):zone==='hotels'?rr(24,50):rr(14,28);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<6)return;
 const glass=rnd()<(zone==='brickell'?.6:.3),col=glass?pick(PAL.tower):pick(PAL.mid);
 obox(wallMat(glass?'glass':(zone==='midbeach'||zone==='hotels'?'louvre':'plain'),col),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const c=Math.cos(ang),s=Math.sin(ang);
 for(let i=0;i<2;i++){const u=rr(-.3,.3)*w,v=rr(-.3,.3)*d;obox(flatMat('#d9dcdf'),flatMat('#c9cdd1'),x+u*c+v*s,h,z-u*s+v*c,rr(3,6),rr(2,4),rr(3,6),ang);}
 if(rnd()<.3){const u=rr(-.2,.2)*w;obox(new THREE.MeshStandardMaterial({color:'#3fd0e6',roughness:.08}),null,x+u*c,h,z-u*s,w*.4,.6,d*.3,ang);}
}
// a slim glass tower: Brickell and downtown, and the hotel towers on the Beach (white, with balconies)
function tower(x,z,w,d,ang,zone,o={}){
 let h=o.h||(zone==='brickell'?rr(90,200):zone==='downtown'?rr(70,170):zone==='hotels'?rr(50,110):rr(40,80));
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<10)return midBlock(x,z,w,d,ang,zone);
 const hotel=zone==='hotels',glass=!hotel&&rnd()<.85,col=glass?pick(PAL.tower):pick(PAL.mid);const wm=wallMat(glass?'glass':'louvre',col),roof=flatMat(pick(PAL.flat));
 const c=Math.cos(ang),s=Math.sin(ang);
 obox(wallMat('glass','#e4f2f2'),roof,x,0,z,w+4,8,d+4,ang);
 let top=8,tw=w,td=d;obox(wm,roof,x,top,z,tw,h-top,td,ang);top=h;
 if(h>90&&rnd()<.6){tw*=.74;td*=.74;const hh=rr(10,26);obox(wm,roof,x,top,z,tw,hh,td,ang);top+=hh;}
 if(rnd()<.35){obox(flatMat('#f1f4f5'),flatMat('#e2e6e8'),x,top,z,tw*.5,rr(4,8),td*.5,ang);top+=4;}
 if(NIGHT&&!hotel&&rnd()<.45)obox(glow(pick(['#3fe6ff','#ff4fb0','#b06bff','#ffffff']),2.2),null,x,top-2,z,tw+.4,1.2,td+.4,ang);
 if(top>150&&rnd()<.6)addGeo(flatMat('#d8dde4',{metalness:.6,roughness:.3}),GEO.cyl8,M4(x,top+12,z,0,.8,24,.8));
 if(NIGHT&&top>90)addGeo(glow('#ff3b3b',3),GEO.sphere,M4(x,top+1,z,0,1.2,1.2,1.2));
 if(o.crane)crane(x+(w/2+6)*c,z-(w/2+6)*s,top+20,ang);
}
function crane(x,z,h,ang){
 const y=flatMat('#f2b705');addGeo(y,GEO.boxg,M4(x,h/2,z,ang,2.4,h,2.4));
 const c=Math.cos(ang+.7),s=Math.sin(ang+.7);addGeo(y,GEO.boxg,M4(x+c*14,h,z-s*14,ang+.7,46,1.6,1.6));
 addGeo(flatMat('#3a3a3a'),GEO.boxg,M4(x-c*8,h-1.5,z+s*8,ang+.7,6,3,3));
}
// lots along every road, then fill what's left between them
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
  for(let t=8;t<total-4;t+=r.kind==='exp'?16:12){const p=pointAt(pts,acc,t),h=H(t);if(h<2)continue;const m=gm(p[0],p[1]);
   if(isWater(m)){addGeo(pier,GEO.cyl8,M4(p[0],(h-1)/2-1,p[1],0,2.2,h+1,2.2));}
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
 for(const r of roads){if(!r.bridge)continue;for(let i=0;i<r.pts.length;i+=2){const [x,z]=r.pts[i];const rad=26*cs,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),rad);const col=r.name==='macarthur'||r.name==='venetian'?'200,110,255':'255,190,110';gr.addColorStop(0,`rgba(${col},.3)`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(cx(x)-rad,cz(z)-rad,rad*2,rad*2);}}
 g.globalCompositeOperation='source-over';
}

// ---------- traffic: the app's cars drive these routes, out along a road in one lane and back in the other ----------
// Heading h (0..15) faces h/16 of a turn from +x toward +z; it is also the column in the car sprite sheet.
const HEADS=16,CAR_COLORS=['#f4f4f4','#222831','#ff5fa8','#1fb8b0','#9aa3ad','#ffd56b','#c43252'];// the last row is the city bus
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
 sunTarget.position.set(0,0,0);sun.position.set(900,2100,1100).normalize().multiplyScalar(400);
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
 const bus=new THREE.Group();{const tex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#f6f6f2';g.fillRect(0,0,w,h);g.fillStyle='#1fb8b0';g.fillRect(0,h*.4,w,h*.09);g.fillStyle='#ff5fa8';g.fillRect(0,h*.58,w,h*.05);},false);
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

// ---------- the Metromover: an elevated guideway looping round downtown, with its little cars ----------
let RAIL=[];
function buildMetromover(){
 const pts=chaikin(LOOP,4,true).map(W);
 // resample every ~5 units
 const out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/5));for(let k=0;k<n;k++)out.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
 RAIL=out;const H=16,deck=flatMat('#e9ecef'),pier=flatMat('#d2cec5');
 for(let i=0;i<RAIL.length;i++){const p=RAIL[i],q=RAIL[(i+1)%RAIL.length];const L=Math.hypot(q[0]-p[0],q[1]-p[1]),ang=Math.atan2(-(q[1]-p[1]),q[0]-p[0]);
  addGeo(deck,GEO.boxg,M4((p[0]+q[0])/2,H,(p[1]+q[1])/2,ang,L+.4,2.2,7));
  addGeo(NIGHT?glow('#2fd0c4',1.6):flatMat('#2fd0c4'),GEO.boxg,M4((p[0]+q[0])/2,H+1.3,(p[1]+q[1])/2,ang,L+.4,.4,7.4));
  if(i%7===0)addGeo(pier,GEO.cyl8,M4(p[0],H/2,p[1],0,1.6,H,1.6));}
 // a few cars baked in (the app runs the moving ones)
 const car=canvasTex(64,32,(c,w,h)=>{c.fillStyle='#f4f6f7';c.fillRect(0,0,w,h);c.fillStyle='#2fd0c4';c.fillRect(0,h*.62,w,h*.16);c.fillStyle='#34495e';for(let x=4;x<w;x+=12)c.fillRect(x,h*.18,8,h*.34);},false);
 const carMat=new THREE.MeshStandardMaterial({map:car,roughness:.4});
 for(const f of [.1,.55]){const i=Math.floor(f*RAIL.length),p=RAIL[i],q=RAIL[(i+1)%RAIL.length],ang=Math.atan2(-(q[1]-p[1]),q[0]-p[0]);addGeo(carMat,new THREE.BoxGeometry(12,5,5.4),M4(p[0],H+3.8,p[1],ang));}
 // meta for the app's moving cars: the loop's centreline in map units, on top of the deck
 const loop=RAIL.map(([x,z])=>{const m=w2m(x,H+3,z);return [Math.round(m.x),Math.round(m.y)];});
 const thin=[loop[0]];for(const p of loop.slice(1)){const q=thin.at(-1);if(Math.hypot(p[0]-q[0],p[1]-q[1])>=12)thin.push(p);}
 thin.push(thin[0]);
 return thin;
}
// keep the guideway's footprint free of buildings
function takeRail(){for(const p of RAIL)rectTake(p[0],p[1],10,10,0);}

// ---------- greenery: palms along the boulevards and the bayshore, shade trees in the Gables and the Grove ----------
function buildGreens(){
 for(const name of ['biscayne','bayshore','coralway','crandonblvd','tamiami']){const r=roads.find(q=>q.name===name);if(!r)continue;
  for(let i=0;i<r.pts.length-1;i++){const [x,z]=r.pts[i],[x2,z2]=r.pts[i+1],dx=x2-x,dz=z2-z,L=Math.hypot(dx,dz)||1;
   for(let t=0;t<L;t+=name==='biscayne'||name==='bayshore'?12:20){if(rnd()<.3)continue;const px=x+dx/L*t,pz=z+dz/L*t;for(const s of [-1,1]){const qx=px-dz/L*s*(r.w/2+3.5),qz=pz+dx/L*s*(r.w/2+3.5);if(!occ(qx,qz)&&landAt(gm(qx,qz)))palm(qx,qz,rr(.9,1.15));}}}}
 // the canopy: dense trees in the Gables and the Grove, scattered elsewhere, parkland on the keys
 for(let k=0;k<26000;k++){const mx=rr(-100,2200),my=rr(-100,1300),m={x:mx,y:my},z=zoneOf(m);
  const p=z==='grove'?.5:z==='gables'?.32:z==='keyvillage'||z==='keypark'||z==='islandpark'?.4:z==='westchester'?.12:z==='havana'?.05:z==='farm'?.03:0;
  if(rnd()>p)continue;const w=W([mx,my]);if(occ(w[0],w[1]))continue;
  if((z==='keypark'||z==='islandpark')&&rnd()<.5)palm(w[0],w[1],rr(.8,1.1));else tree(w[0],w[1],rr(.75,1.15));}
 // the shore: palms along the bay from Edgewater to the Grove
 for(let i=0;i<SHORE.length;i+=2){const [x,y]=SHORE[i];if(x<640||rnd()<.35)continue;const w=W([x-10,y+14]);if(!occ(w[0],w[1]))palm(w[0],w[1],rr(.9,1.1));}
}
// ---------- the bay: sailboats, speedboats, a cruise ship heading out past the keys, marinas along the Grove ----------
function canoe(x,z,ry,s=1){addGeo(WHITE,new THREE.CapsuleGeometry(1.4,7,3,6).rotateX(Math.PI/2).scale(1,.45,1),M4(x,.4,z,ry,s,s,s));}
function buildWaterLife(){
 const g=groundCanvas.getContext('2d');
 const wake=(x,z,ry,len)=>{g.save();g.translate(cx(x),cz(z));g.rotate(-ry);g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1.1*cs;g.beginPath();g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,-len*.25*cs);g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,len*.25*cs);g.stroke();g.restore();};
 for(let i=0;i<22;i++){const mx=rr(900,2200),my=rr(-100,700),m={x:mx,y:my};if(!isWater(m,24))continue;const p=W([mx,my]),ry=rnd()*6;
  addGeo(flatMat(pick(['#ffffff','#2fd0c4','#ff6b5e','#ffc93c','#9146ff'])),new THREE.CapsuleGeometry(1.8,8,4,8).rotateX(Math.PI/2).scale(1,.5,1),M4(p[0],.6,p[1],ry+Math.PI/2));wake(p[0],p[1],ry,40);}
 for(let i=0;i<34;i++){const mx=rr(900,2200),my=rr(-100,700),m={x:mx,y:my};if(!isWater(m,18))continue;const p=W([mx,my]),ry=rnd()*6;
  canoe(p[0],p[1],ry,1.2);const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(7,0);sail.lineTo(0,16);addGeo(flatMat('#fdfcf7',{side:THREE.DoubleSide}),new THREE.ShapeGeometry(sail),M4(p[0],1.2,p[1],ry));}
 // marinas: rows of boats tied up along the Grove's shore and the river
 for(let i=0;i<220;i++){const mx=rr(1240,1900),my=rr(500,780),m={x:mx,y:my};if(isWater(m,4)&&!isWater(m,26)){const p=W([mx,my]);canoe(p[0],p[1],YAW+Math.PI/2+rr(-.1,.1),rr(.9,1.3));}}
 for(let i=0;i<RIVER.length-1;i+=3){const [x,y]=RIVER[i];if(rnd()<.5)continue;const p=W([x,y+3]);canoe(p[0],p[1],rnd()*3,.8);}
 // a cruise ship sailing out past Virginia Key
 {const p=W([1560,250]),a=YAW+.9;const c=Math.cos(a),sn=Math.sin(a);const hull=new THREE.Shape();hull.moveTo(-62,-12);hull.lineTo(46,-12);hull.quadraticCurveTo(68,-6,74,0);hull.quadraticCurveTo(68,6,46,12);hull.lineTo(-62,12);hull.lineTo(-62,-12);
  const hg=new THREE.ExtrudeGeometry(hull,{depth:10,bevelEnabled:false});hg.rotateX(-Math.PI/2);addGeo(WHITE,hg,M4(p[0],-2,p[1],a));addGeo(flatMat('#1f3a6a'),GEO.boxg,M4(p[0],-1,p[1],a,134,1.6,24.4));
  for(let k=0;k<5;k++){obox(wallMat('glass','#f4fbfb'),flatMat('#f6f6f2'),p[0]-(6+k*2)*c,8+k*4,p[1]+(6+k*2)*sn,100-k*12,4,22-k*1.6,a);}
  addGeo(flatMat('#9146ff'),GEO.boxg,M4(p[0]+34*c,34,p[1]-34*sn,a,10,8,6));wake(p[0]-70*c,p[1]+70*sn,a,120);}
 // the marina pier at Island Gardens, for your yacht
 {const y=LANDMARKS.yacht.w,wood=flatMat('#c9a27a');box(wood,wood,y.x,.2,y.z-36,150,1,4);for(let k=-2;k<=2;k++){if(!k)continue;box(wood,wood,y.x+k*30,.2,y.z-22,3,1,28);}
  for(let k=0;k<4;k++){const p=[y.x-60+k*40,y.z-56];canoe(p[0],p[1],0,2.2);}}
}
// ---------- the airport's apron: parked jets, hangars ----------
function buildAirport(){
 const j=LANDMARKS.mia.w;
 for(let k=0;k<4000;k++){const mx=rr(-120,330),my=rr(540,940),m={x:mx,y:my};if(zoneOf(m)!=='airport')continue;const p=W([mx,my]);const w=rr(24,46),d=rr(18,30);
  if(rectFree(p[0],p[1],w+6,d+6,YAW*0)){rectTake(p[0],p[1],w+4,d+4,0);const h=maxHeight(p[0],p[1],w*.6,rr(8,14));obox(flatMat(pick(['#e4e6e8','#d8dce0','#eceae4'])),flatMat(pick(['#c9ced4','#d7dade'])),p[0],0,p[1],w,h,d,0);}}
 for(let i=0;i<3;i++)obox(flatMat('#d8dce0'),flatMat('#cfd4d8'),j.x-150+i*44,0,j.z-10,34,12,30,0);
 for(let i=0;i<5;i++){const x=j.x-120+i*36,z=j.z+52;const body=new THREE.CapsuleGeometry(2.6,24,6,10).rotateZ(Math.PI/2);addGeo(WHITE,body,M4(x,3.4,z,Math.PI/2));
  const wing=new THREE.BoxGeometry(30,.6,5);addGeo(WHITE,wing,M4(x,3,z+1));addGeo(flatMat(pick(['#2fd0c4','#ff6b5e','#2f6fd8'])),new THREE.BoxGeometry(.6,7,5),M4(x,7,z+12));}
}

// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){window.META=carSheet();window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 paintGround();
 landmark('designdistrict',62,48,buildDesign,{surface:'#ece7dd',s:1.4});
 landmark('home',38,32,buildHome,{surface:'#e8e2d4',s:1.5});
 landmark('club',48,40,buildClub,{surface:'#d3cec5',s:1.5});
 landmark('events',66,50,buildArsht,{surface:'#e2dbcf',s:1.25});
 landmark('edgewater',32,30,buildEdgewater,{surface:'#e3e6e7',s:1.2});
 landmark('frost',56,44,buildFrost,{surface:'#ebe6dc',s:1.15});
 landmark('bayfront',62,52,buildBayfront,{surface:'#9cc976',s:1.1});
 landmark('metromover',30,22,buildStation,{surface:'#dcd8cf',s:1.4});
 landmark('worldcenter',46,42,buildWorldcenter,{surface:'#dcd8d0',s:1.25});
 landmark('knightcenter',52,42,buildKnight,{surface:'#dad5cb',s:1.2});
 landmark('gym',36,30,buildGym,{surface:'#d3cdc2',s:1.5});
 landmark('police',44,36,buildPolice,{surface:'#d3d7de',s:1.4});
 landmark('court',42,38,buildCourt,{surface:'#e8dfcc',s:1.35});
 landmark('mia',78,48,buildMIA,{surface:'#cdd1c4',s:1.4});
 landmark('versailles',36,30,buildVersailles,{surface:'#e0d9cc',s:1.6});
 landmark('loandepot',78,68,buildBallpark,{surface:'#ddd7cb',s:1.2});
 landmark('birdbowl',42,32,buildBowl,{surface:'#dcd6ca',s:1.5});
 landmark('venetianpool',52,44,buildVenetian,{surface:'#ebe0c9',s:1.35});
 landmark('umiami',72,58,buildCampus,{surface:'#a5cf80',s:1.2});
 landmark('vizcaya',62,50,buildVizcaya,{surface:'#c2da9f',s:1.3});
 landmark('grovehouse',52,42,buildGroveHouse,{surface:'#e6dfd0',s:1.4});
 landmark('crandon',66,46,buildCrandon,{surface:'#f6e8c4',s:1.3});
 landmark('jungleisland',62,42,buildJungle,{surface:'#acd08a',s:1.2});
 landmark('yacht',1,1,buildYacht,{noPlot:true,s:1.6});
 landmark('speedway',88,58,buildSpeedway,{surface:'#a5c27f',s:1.3});
 mainRoads();districtStreets();finishStreets();
 initOcc();
 const rail=buildMetromover();takeRail();
 paintRoads();paintCoast();paintPlots();
 buildBridges();buildAirport();buildCity();buildGreens();buildWaterLife();streetLights();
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
 const meta={pins:{},traffic:[],runway:null,rail};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 if(!DEBUG)meta.traffic=trafficRoutes(groundMask(ground));
 const j=LANDMARKS.mia.w;meta.runway=[gm(j.x-240,j.z+113),gm(j.x+140,j.z+113)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 meta.boats=[[[1300,60],[1600,200]],[[1500,520],[1760,560]],[[1900,520],[2000,420]],[[980,120],[1120,40]]];
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
