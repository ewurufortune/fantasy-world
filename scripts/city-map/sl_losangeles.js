// Los Angeles map renderer (Streamer Life). Builds the city in three.js, renders it from the same fixed 3/4 camera as
// every other map and writes the image plus metadata (pin boxes, road paths) the app overlays animations on.
// The layout follows LA, squeezed onto one screen: the Pacific to the west, Santa Monica and its pier, Venice Beach and
// the canals, Marina del Rey's basins and LAX at the foot of the bay; the Santa Monica Mountains and the Hollywood Hills
// along the top with the Sign, Griffith Observatory, Runyon Canyon and the creator houses on the ridges; Beverly Hills,
// West Hollywood and Hollywood in the flats below; Koreatown, Downtown's towers, the Arts District and the concrete
// LA River to the east; Inglewood and SoFi Stadium to the south. The freeways run where they really do: the 10 out to
// the beach, the 405 over the Sepulveda Pass, the 101 through the Cahuenga Pass and the 110 south from Downtown.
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
// Where each place's building stands, in map units. The ids are the city's places in strategy/stream-cities/sl_losangeles.js.
export const PLACES={
 'la-smpier':[250,372],'la-venice':[372,612],'la-erewhon':[540,560],
 'la-creatorhouse':[880,128],'la-runyon':[1040,236],'la-hollywoodsign':[1196,138],'la-griffith':[1580,150],
 'la-comedystore':[930,352],'la-rodeo':[790,470],'la-walkoffame':[1240,330],'la-pinks':[1130,452],'la-melrose':[1000,522],
 'la-paramount':[1380,520],'la-thegrove':[1080,604],'la-koreatown':[1530,660],'la-cryptoarena':[1730,830],'la-artsdistrict':[1920,700],
 'la-sofi':[1160,1010],'la-lax':[660,1100],
 // the shared places LA keeps: its club, its events venue and your apartment
 club:[1352,374],events:[1316,1074],home:[1700,392],
};

// ---------- random ----------
let seed=20261129;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// value noise for the hills, repeatable
const hash=(i,j)=>{let h=(i*374761393+j*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
const fbm=(x,y)=>vnoise(x,y)*.55+vnoise(x*2.1+7,y*2.1+3)*.28+vnoise(x*4.3+1,y*4.3+9)*.17;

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
const WB={x0:Math.min(...corners.map(c=>c.x))-260,x1:Math.max(...corners.map(c=>c.x))+260,z0:Math.min(...corners.map(c=>c.z))-420,z1:Math.max(...corners.map(c=>c.z))+380};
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
// Santa Monica Bay: the shore runs south-east from the Palisades and bows inland round Venice
const coastX=y=>205+.27*y-28*Math.sin(Math.PI*(y+150)/1500)+3*Math.sin(y/41)+1.5*Math.sin(y/13);
const BEACH_W=34;// the wide LA sand between the bike path and the surf
const MAINLAND=(()=>{const e=[];for(let y=1500;y>=-500;y-=16)e.push([coastX(y),y]);return [[2600,-500],[2600,1500],...e];})();
// Marina del Rey: a channel from the sea and fingers of boat basins
const MARINA=chaikin([[coastX(806)-30,794],[coastX(800)+70,790],[coastX(780)+110,742],[coastX(770)+150,726],[coastX(790)+178,748],[coastX(810)+150,792],[coastX(822)+186,812],[coastX(842)+170,858],[coastX(842)+90,846],[coastX(830)+40,826],[coastX(826)-30,822]],2);
// the Venice canals: a little grid of water behind the beach
const CANALS=[[0,0,120,7],[0,30,120,7],[0,60,120,7],[0,0,7,67],[56,0,7,67],[113,0,7,67]].map(([x,y,w,h])=>{const X=coastX(652)+86+x,Y=640+y;return [[X,Y],[X+w,Y],[X+w,Y+h],[X,Y+h]];});
const ell=(x,y,rx,ry,n=40)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return [x+Math.cos(a)*rx*(1+.06*Math.sin(a*3)),y+Math.sin(a)*ry*(1+.05*Math.cos(a*2))];});
const LAKE=ell(1232,982,42,16);// Lake Park by the stadium
function landAt(m){
 if(!inPoly(m,MAINLAND))return null;
 if(inPoly(m,MARINA)||inPoly(m,LAKE))return null;
 for(const c of CANALS)if(inPoly(m,c))return null;
 return 'main';
}
const isWater=(m,pad=0)=>!landAt(m)||(pad>0&&[[pad,0],[-pad,0],[0,pad],[0,-pad]].some(([dx,dy])=>!landAt({x:m.x+dx,y:m.y+dy})));
const onSand=m=>landAt(m)&&m.x<coastX(m.y)+BEACH_W&&!(m.y>1000);
// The foot of the mountains: north of this line it's the Santa Monica Mountains and the Hollywood Hills.
const HILL_FOOT=[[-300,90],[200,96],[330,128],[480,150],[600,186],[760,206],[900,212],[1000,236],[1100,252],[1240,240],[1360,252],[1480,240],[1600,226],[1700,198],[1780,150],[1860,108],[2000,84],[2400,60]];
function hillY(x){let i=1;while(i<HILL_FOOT.length-1&&HILL_FOOT[i][0]<x)i++;const [x0,y0]=HILL_FOOT[i-1],[x1,y1]=HILL_FOOT[i];const t=Math.max(0,Math.min(1,(x-x0)/(x1-x0)));return y0+(y1-y0)*t+10*Math.sin(x/53)+6*Math.sin(x/23+1);}
// the passes the freeways climb through, and the canyon the 101 shares with Cahuenga
const PASS405=[[600,-200],[612,0],[628,140],[640,240]],PASS101=[[1290,-200],[1300,0],[1330,120],[1360,220],[1420,300]];
// level pads cut into the slope for the buildings up there (filled in as the hill landmarks are placed)
const PADS=[];
/** Ground height (world units) at a map point: the mountains rise behind the foot line, cut by the two passes. */
function hAtMap(m){
 const h0=hillH(m);let h=h0;
 for(const p of PADS){const d=Math.hypot((m.x-p.x)/p.rx,(m.y-p.y)/p.ry);if(d<1.7)h=h+(p.level-h)*(1-smooth(1,1.7,d));}
 return h;
}
function hillH(m){
 if(!landAt(m))return 0;
 const d=hillY(m.x)-m.y;if(d<=0)return 0;
 const n=fbm(m.x/150,m.y/120),r=1-Math.abs(fbm(m.x/90+20,m.y/70+5)*2-1);
 let h=smooth(0,60,d)*(18+34*n+34*r*smooth(30,160,d)+40*smooth(80,320,d));
 h*=smooth(12,46,lineDist(m,PASS405))*smooth(12,44,lineDist(m,PASS101));
 h*=smooth(-4,40,m.x-coastX(m.y));// the bluffs drop to the sand
 return h;
}
const hAt=(x,z)=>hAtMap(gm(x,z));
function zoneOf(m){
 const L=landAt(m);
 if(!L)return 'water';
 if(onSand(m))return 'sand';
 if(m.y<hillY(m.x)-6)return 'hills';
 if(m.y>1006&&m.x<785)return 'airport';
 if(m.x>1870&&m.y>560&&m.y<960)return 'arts';
 if(m.x>1660&&m.y>420&&m.y<900)return 'downtown';
 if(m.x<coastX(m.y)+260&&m.y<540)return 'santamonica';
 if(m.x<coastX(m.y)+230&&m.y<1010)return 'venice';
 if(m.x<980&&m.y<570)return 'beverly';
 if(m.x<1180&&m.y<640)return 'weho';
 if(m.x<1660&&m.y<580)return 'hollywood';
 if(m.x<1680&&m.y<800&&m.x>1330)return 'ktown';
 return 'south';
}
// the streets each district gets: angle (deg), pitch along and across, how much the streets wander, and how many stretches drop out
const DIST={
 santamonica:{ang:-38,sp:[64,52],warp:1,gaps:.1,c:[420,420]},
 venice:{ang:-30,sp:[54,44],warp:3,gaps:.14,c:[520,700]},
 beverly:{ang:-10,sp:[92,70],warp:16,gaps:.2,c:[800,420]},
 weho:{ang:0,sp:[62,46],warp:2,gaps:.1,c:[1060,460]},
 hollywood:{ang:0,sp:[66,48],warp:1,gaps:.1,c:[1400,420]},
 ktown:{ang:0,sp:[56,44],warp:0,gaps:.08,c:[1520,700]},
 downtown:{ang:-36,sp:[50,42],warp:0,gaps:.06,c:[1780,660]},
 arts:{ang:-36,sp:[74,56],warp:1,gaps:.12,c:[1930,760]},
 south:{ang:0,sp:[60,46],warp:2,gaps:.12,c:[1300,900]},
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
scene.background=new THREE.Color(NIGHT?'#140b30':'#8fd8ef');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
// bright subtropical light; at night a purple sky over the neon
const hemi=new THREE.HemisphereLight(NIGHT?'#6a4fae':'#d6ecff',NIGHT?'#24123a':'#e8cfa8',NIGHT?0.62:0.66);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#b49fff':'#fff3dc',NIGHT?0.45:3.1);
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
 const S=opts.s||1.5;hx*=S;hz*=S;const grp=new THREE.Group();grp.userData.palms=[];build(grp);grp.scale.setScalar(S);
 // a landmark up in the hills sits on the lowest ground under its footprint, on a foundation
 let y=opts.y||0;
 if(opts.hill==='centre')y=hAt(w.x,w.z)-2;
 else if(opts.hill){y=hAt(w.x,w.z);const r=Math.max(hx,hz)*1.15;PADS.push({x:m[0],y:m[1]+(opts.dy||0),rx:r,ry:r*.75,level:y});}
 grp.position.set(w.x,y,w.z);if(opts.ry)grp.rotation.y=opts.ry;
 grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 scene.add(grp);grp.updateMatrixWorld(true);
 for(const o of grp.userData.drape||[]){const v=o.getWorldPosition(new THREE.Vector3());o.position.y+=(hAt(v.x,v.z)-1.5-y)/S;}
 for(const [px,pz,s] of grp.userData.palms){const v=grp.localToWorld(new THREE.Vector3(px,0,pz));palm(v.x,v.z,s,v.y);}
 const plot={x0:w.x-hx,x1:w.x+hx,z0:w.z-hz,z1:w.z+hz,id,surface:opts.surface||'#d9d3c7'};
 if(!opts.noPlot)plots.push(plot);LANDMARKS[id]={grp,plot,w};
}
const lpalm=(g,x,z,s=1)=>g.userData.palms.push([x,z,s]);
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
const WHITE=flatMat('#f6f2ea'),STONE=flatMat('#e9e0cf'),GOLD=flatMat('#f0c04e',{metalness:.25,roughness:.35}),DARK=flatMat('#2e2b33'),GLASSD=flatMat('#4b7396',{roughness:.2,metalness:.4});
const RED='#d8322f',CREAM='#f3e7cf',STUCCO=['#f4ead8','#efe2cc','#f6efe3','#ead9c0','#f2e6d6'];
const neon=(c,i=3)=>glow(c,i);
const people=(g,n,x0,x1,z0,z1,y=0,s=1)=>{for(let i=0;i<n;i++){const x=rr(x0,x1),z=rr(z0,z1),c=pick(['#f4f1ea','#222831','#ff7a5c','#3a6ad8','#ffd56b','#2fbf8f','#e86fa8','#9a7bd8']);g.add(mesh(GEO.cyl8,flatMat(c),x,y+1.6*s,z,.7*s,3.2*s,.7*s));g.add(mesh(GEO.sphere,flatMat(pick(['#e8c39e','#a8774f','#6b4630','#f0d2b4'])),x,y+3.7*s,z,.65*s,.65*s,.65*s));}};
const umbrella=(g,x,z,c,y=0,r=3.4)=>{g.add(mesh(new THREE.ConeGeometry(r,1.3,8),flatMat(c),x,y+4.4,z));g.add(mesh(GEO.cyl8,WHITE,x,y+2.2,z,.2,4.4,.2));};
const car=(g,x,z,c,ry=0,y=0)=>{const o=new THREE.Group();o.add(mesh(GEO.boxg,flatMat(c,{metalness:.5,roughness:.3}),0,1.5,0,5,2.6,10));o.add(mesh(GEO.boxg,flatMat('#1d2333',{roughness:.2}),0,3.4,-.5,4.4,1.6,5));o.position.set(x,y,z);o.rotation.y=ry;g.add(o);};
function sign(g,str,size,mat,x,y,z,bg='#1b1b22',maxW=0,pad=1.6){const t=text(g,str,size,mat,x,y+pad*.6,z+.6,0,.6,maxW);const bb=new THREE.Box3().setFromObject(t);bx(g,flatMat(bg),x,y,z,bb.max.x-bb.min.x+pad*2,size+pad*1.4,.8);return t;}

// Santa Monica Pier: the wooden pier out over the surf, the blue arch at its foot, the carousel's hippodrome, and Pacific
// Park at the end with the solar Ferris wheel and the red roller coaster.
function buildPier(g){
 const wood=flatMat('#b8946a'),pile=flatMat('#8a6c4c');
 bx(g,wood,-80,6,0,170,1.6,30);bx(g,wood,-150,6,0,44,1.6,64);
 for(let x=-168;x<=4;x+=10)for(const z of [-13,13])g.add(mesh(GEO.cyl8,pile,x,3,z,.9,6,.9));
 for(let x=-170;x<=-130;x+=10)for(const z of [-30,30])g.add(mesh(GEO.cyl8,pile,x,3,z,.9,6,.9));
 for(const z of [-15,15])bx(g,flatMat('#f1ebdf'),-80,7.6,z,170,1.6,.4);
 // the arch over the ramp, blue with its neon name
 const arch=new THREE.Mesh(new THREE.TorusGeometry(13,1.1,8,40,Math.PI),flatMat('#2a6fd1'));arch.position.set(12,7,0);arch.rotation.y=Math.PI/2;g.add(arch);
 sign(g,'SANTA MONICA',3.4,neon('#ffd56b',2.4),12,17,0,'#1d4fa8',30,1);
 bx(g,wood,22,0,0,30,7,18);
 // the carousel's hippodrome: a little Moorish barn with corner turrets
 boxWin(g,'plain','#f2e8d8','#d8c8b0',-20,7.6,-4,26,12,18);for(const [x,z] of [[-33,-13],[-7,-13],[-33,5],[-7,5]]){g.add(mesh(GEO.cyl8,flatMat('#f2e8d8'),x,13.6,z,2.2,12,2.2));g.add(mesh(new THREE.ConeGeometry(2.6,4,8),flatMat('#3f8f7a'),x,21.6,z));}
 g.add(mesh(new THREE.ConeGeometry(14,6,8),flatMat('#c8643c'),-20,22.6,-4));
 // the arcade and food stands along the deck
 for(let i=0;i<5;i++)boxWin(g,'plain',pick(['#fbe8c8','#d8f0f0','#fce0e6','#e6f2d8']),'#e8e2d6',-56-i*14,7.6,10,12,7,8);
 // Pacific Park: the Ferris wheel (facing the camera) and the coaster
 const wx=-150,wy=36,wz=-12;
 const wheel=new THREE.Group();wheel.position.set(wx,wy,wz);wheel.rotation.y=YAW;g.add(wheel);
 const rim=NIGHT?neon('#ff6fd0',2.6):flatMat('#f4f4f4');
 wheel.add(new THREE.Mesh(new THREE.TorusGeometry(24,.9,8,64),rim));wheel.add(new THREE.Mesh(new THREE.TorusGeometry(21,.5,6,64),NIGHT?neon('#5fd8ff',2.2):flatMat('#e8e8e8')));
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const s=new THREE.Mesh(GEO.boxg,flatMat('#dcdcdc'));s.scale.set(.4,24,.4);s.position.set(Math.cos(a)*12,Math.sin(a)*12,0);s.rotation.z=a-Math.PI/2;wheel.add(s);
  const c=new THREE.Mesh(GEO.boxg,flatMat(['#ff5f5f','#ffd23f','#2fd0c4','#3a6ad8','#ff7ab0','#7fd47a'][i%6]));c.scale.set(3,3.4,3);c.position.set(Math.cos(a)*24,Math.sin(a)*24-2,0);wheel.add(c);}
 wheel.add(mesh(GEO.cyl8,flatMat('#cfcfcf'),0,0,0,2,3,2));
 for(const s of [-1,1]){const leg=new THREE.Mesh(GEO.boxg,flatMat('#e4e4e4'));leg.scale.set(1.2,40,1.2);leg.position.set(wx+s*9*Math.cos(YAW),wy-18,wz-s*9*Math.sin(YAW));leg.rotation.z=s*.24;g.add(leg);}
 const pts=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2;pts.push(new THREE.Vector3(-150+Math.cos(a)*18,9+6+6*Math.sin(a*3)+5*Math.cos(a),14+Math.sin(a)*12));}
 const track=new THREE.CatmullRomCurve3(pts,true);g.add(new THREE.Mesh(new THREE.TubeGeometry(track,120,.9,6,true),flatMat('#d8322f')));
 for(let i=0;i<24;i+=2){const p=track.getPoint(i/24);g.add(mesh(GEO.cyl8,flatMat('#f4f4f4'),p.x,(p.y+7.6)/2,p.z,.35,p.y-7.6,.35));}
 people(g,26,-140,10,-10,10,7.6,.8);
 if(NIGHT)for(let x=-160;x<0;x+=8)bx(g,neon(pick(['#ffd56b','#ff6fd0','#5fd8ff']),2),x,8.4,-15.4,1,.6,.6);
}
// Venice Beach: the boardwalk shops, the VENICE sign strung over Windward, the skatepark bowls, the courts, and Muscle
// Beach's open-air gym on the sand.
function buildVenice(g){
 const conc=flatMat('#d6d1c7');
 // boardwalk shops along the inland edge
 for(let i=0;i<8;i++){const c=pick(['#ffb8a0','#a8e0d8','#ffe08f','#c8b8f0','#f6efe3','#ff9fb8','#9fd0ff']);boxWin(g,'plain',c,'#e6e0d4',70,0,-60+i*16,14,rr(7,12),14);bx(g,flatMat(pick(['#ff5fa8','#2fd0c4','#ffd23f','#3a6ad8'])),62.4,4,-60+i*16,.6,1.2,12);}
 // the VENICE sign on its cables between two rooftops
 boxWin(g,'plain','#f2d8b8','#e0d0b8',72,0,-84,16,16,14);boxWin(g,'plain','#d8e8f0','#e0d0b8',72,0,-30,16,16,14);
 for(const z of [-77,-37])g.add(mesh(GEO.cyl8,DARK,64,18,z,.3,6,.3));
 bx(g,DARK,64,20.4,-57,.3,.3,40);
 const t=text(g,'VENICE',6,NIGHT?neon('#ff9a3a',3):flatMat('#f6efe3'),64,13.6,-57,Math.PI/2,1,34);t.rotation.y=YAW;
 // the boardwalk itself
 bx(g,flatMat('#cfc6b4'),52,0,-20,14,.4,150);
 // the skatepark: a concrete plaza with bowls and a snake run
 bx(g,conc,10,0,-50,56,.6,40);
 for(const [x,z,r] of [[-2,-58,9],[22,-56,7],[8,-40,6]]){g.add(mesh(new THREE.CylinderGeometry(r,r*.7,1.2,24),flatMat('#a8a49c'),x,.1,z));g.add(mesh(new THREE.TorusGeometry(r,.5,6,32).rotateX(Math.PI/2),flatMat('#ece8e0'),x,.7,z));}
 // basketball courts
 for(let i=0;i<2;i++){const z=-4+i*22;bx(g,flatMat('#3f8f6a'),14,0,z,40,.5,20);bx(g,flatMat('#c96a3a'),14,.05,z,32,.5,14);for(const s of [-1,1]){g.add(mesh(GEO.cyl8,flatMat('#eaeaea'),14+s*17,3,z,.3,6,.3));bx(g,WHITE,14+s*16.6,5.6,z,.3,2.4,3.4);}}
 // Muscle Beach: a fenced square of sand with pull-up frames and rings
 bx(g,flatMat('#ecdcb4'),12,0,46,36,.5,30);
 for(const [u,v,w,d] of [[0,-15,36,.4],[0,15,36,.4],[-18,0,.4,30],[18,0,.4,30]])bx(g,flatMat('#4a7fa8'),12+u,0,46+v,w,3,d);
 for(let i=0;i<4;i++){const x=-1+i*8;for(const s of [-3,3])g.add(mesh(GEO.cyl8,flatMat('#c9ced8'),x+s,4,46,.3,8,.3));bx(g,flatMat('#c9ced8'),x,8,46,7,.4,.4);}
 const ms=text(g,'MUSCLE BEACH',3,flatMat('#ffd23f'),12,3.6,61.4,0,.4,30);
 for(const [x,z] of [[40,-80],[40,-30],[40,20],[40,70],[-20,-80],[-20,10]])lpalm(g,x,z,1.35);
 people(g,40,-20,60,-80,80,.5,.9);
}
// Erewhon on Abbot Kinney: the cream market with its black awning, the smoothie window and a car park of Teslas and G-Wagons.
function buildErewhon(g){
 boxWin(g,'glass','#f6f0e4','#e8e2d6',0,0,-10,64,12,38);
 bx(g,flatMat('#f3ecdf'),0,12,-10,66,2.4,40);
 bx(g,DARK,0,8,9.6,64,1.2,3);
 sign(g,'EREWHON',4.6,flatMat('#f6efe3'),0,13,9.4,'#1c1c1c',40,1.2);
 for(let i=0;i<4;i++)umbrella(g,-24+i*12,20,'#f4f0e6',0,3.6);
 for(let r=0;r<2;r++)for(let i=0;i<6;i++)car(g,-28+i*11,36+r*14,pick(['#f4f4f4','#1b1b1f','#9aa3ad','#2b3a55','#c8c2b8']));
 for(const x of [-34,34])lpalm(g,x,24,1.3);
 people(g,10,-28,28,12,26,0,.9);
}
// A creator house up in the Hills: a white glass box cantilevered over the canyon, an infinity pool, the ring-lit studio
// room, supercars in the drive and the whole basin below.
function buildCreatorHouse(g){
 bx(g,flatMat('#d8d2c4'),0,-6,0,90,6,70);
 boxWin(g,'glass','#eef6f8','#f2efe8',-8,0,-8,60,13,34);
 boxWin(g,'plain','#fbfaf7','#ecebe6',6,13,-4,56,11,40);
 bx(g,flatMat('#f6f4ee'),6,24,-4,60,1.4,44);
 bx(g,new THREE.MeshStandardMaterial({color:'#3fc8ea',roughness:.06,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.3:.1}),-4,.4,22,52,1.2,12);
 bx(g,flatMat('#ece6da'),-4,0,22,56,.6,16);
 for(let i=0;i<5;i++)bx(g,WHITE,-24+i*10,.8,32,3,1,6);
 if(NIGHT)bx(g,neon('#b06bff',2.6),6,12.4,18.2,56,.8,.6);
 car(g,34,-20,'#ff3b30',0);car(g,34,-6,'#f4f4f4',0);car(g,34,8,'#111',0);
 for(const [x,z] of [[-44,-30],[-44,30],[44,30]])lpalm(g,x,z,1.2);
}
// Runyon Canyon's south gate on Fuller Avenue: stone pillars, the park sign and the fire road heading up.
function buildRunyon(g){
 for(const x of [-8,8]){bx(g,flatMat('#c9b49a'),x,0,0,4,8,4);g.add(mesh(new THREE.ConeGeometry(3,2,4).rotateY(Math.PI/4),flatMat('#a89070'),x,9,0));}
 bx(g,DARK,0,6,0,12,.6,.6);
 sign(g,'RUNYON CANYON',2.6,flatMat('#f4ecd8'),0,9,2.4,'#5a3f2a',26,1);
 bx(g,flatMat('#c8ad86'),0,0,-16,10,.4,28);
 people(g,8,-6,6,-30,6,0,.8);
}
// The Hollywood Sign on Mount Lee: nine white letters on their scaffolds, facing the city.
function buildSign(g){
 const mat=new THREE.MeshStandardMaterial({color:'#fbfbf8',roughness:.6,emissive:new THREE.Color('#ffffff'),emissiveIntensity:NIGHT?.9:.02});
 const L='HOLLYWOOD';let x=-L.length*7.6/2;
 g.userData.drape=[];
 for(const ch of L){const part=new THREE.Group();part.position.x=x+3.8;g.add(part);g.userData.drape.push(part);
  const t=text(part,ch,13,mat,0,0,0,0,1.2);t.rotation.x=-.12;x+=8.6;
  for(const s of [-2.4,2.4])part.add(mesh(GEO.cyl8,flatMat('#8a8a8a'),s,1,-2,.25,6,.25));}
}
// Griffith Observatory on its ridge: the white Art Deco hall, the copper domes, the lawn and the Astronomers Monument.
function buildGriffith(g){
 bx(g,flatMat('#d8cfbc'),0,0,8,110,.6,56);
 boxWin(g,'plain','#f4f0e6','#e6dfd2',0,0,-6,70,12,22);
 g.add(mesh(new THREE.CylinderGeometry(13,13,8,32),flatMat('#f4f0e6'),0,16,-6));
 g.add(mesh(GEO.dome,flatMat('#6f8f7f',{metalness:.5,roughness:.4}),0,20,-6,13.6,11,13.6));
 for(const x of [-36,36]){boxWin(g,'plain','#f4f0e6','#e6dfd2',x,0,-6,14,10,14);g.add(mesh(GEO.dome,flatMat('#6f8f7f',{metalness:.5,roughness:.4}),x,10,-6,6.4,5.4,6.4));}
 bx(g,flatMat('#9bc76f'),0,0,24,60,.7,20);
 g.add(mesh(GEO.boxg,flatMat('#f0ece2'),0,10,24,2.4,20,2.4));g.add(mesh(new THREE.ConeGeometry(1.7,3,4),flatMat('#f0ece2'),0,21.4,24));
 people(g,14,-40,40,10,34,0,.8);
 if(NIGHT){bx(g,neon('#ffe9b0',1.4),0,4,5.2,60,3,.4);}
}
// The Comedy Store on Sunset: the black club with the names painted down its side and the white lettering on the wall.
function buildComedyStore(g){
 boxWin(g,'plain','#1b1a1e','#2a2830',0,0,0,46,14,30);
 bx(g,flatMat('#141316'),0,14,0,48,1.4,32);
 const t=text(g,'THE COMEDY STORE',3.4,NIGHT?neon('#ff3b3b',2.6):flatMat('#f6f2ea'),0,7,15.2,0,.4,40);
 for(let i=0;i<6;i++)text(g,pick(['ROGAN','PRYOR','CHAPPELLE','BURR','SEGURA','KINISON','MANDEL','IZZARD']),1.4,flatMat('#f6f2ea'),23.4,2+i*2,-10+i*3,Math.PI/2,.2,10);
 bx(g,flatMat('#c43252'),0,0,22,10,.4,14);
 people(g,12,-14,14,18,30,0,.9);
 car(g,-30,20,'#f4f4f4',Math.PI/2);
}
// Rodeo Drive: a block of the boutiques under tall palms, gold awnings and Via Rodeo's cobbled curve.
function buildRodeo(g){
 bx(g,flatMat('#e8e0d0'),0,0,0,22,.4,120);
 const fronts=['#f6f1e7','#efe7d8','#e9e2d4','#f4ece0','#dcd4c6','#f8f4ec'];
 for(let i=0;i<6;i++){const z=-50+i*20;for(const s of [-1,1]){const x=s*22,h=rr(10,16);boxWin(g,i%2?'glass':'plain',fronts[(i+(s>0?3:0))%6],'#e6e0d4',x,0,z,20,h,18);
  bx(g,flatMat(pick(['#1b1b1b','#c8a24a','#f4f0e6','#2b3a55'])),x-s*10.4,6,z,.6,1.6,14);}}
 for(let z=-56;z<=56;z+=16)for(const s of [-1,1])lpalm(g,s*10*Math.cos(0),z,1.55);
 sign(g,'RODEO DRIVE',3,flatMat('#f6efe3'),0,10,62,'#20301f',24,1);
 g.add(mesh(GEO.cyl8,flatMat('#2b2b2b'),0,5,62,.3,10,.3));
 for(let i=0;i<4;i++)car(g,pick([-5,5]),-40+i*26,pick(['#111','#f4f4f4','#c8102e','#d8c08a']),0);
 people(g,20,-30,30,-56,56,0,.85);
}
// Hollywood Boulevard at the Walk of Fame: the Chinese Theatre's red pagoda, its forecourt of handprints and the pink
// stars all down the pavement.
function buildWalk(g){
 bx(g,flatMat('#c9b9a4'),0,0,10,140,.5,20);
 const stars=canvasTex(512,64,(c,w,h)=>{c.fillStyle='#4a4a4f';c.fillRect(0,0,w,h);for(let i=0;i<16;i++){const x=16+i*32,y=h/2;c.fillStyle='#e9a3b4';c.beginPath();for(let k=0;k<10;k++){const r=k%2?5:13,a=k*Math.PI/5-Math.PI/2;k?c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}c.fill();}},false);
 g.add(mesh(new THREE.PlaneGeometry(140,8).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:stars,roughness:.6}),0,.55,16));
 // the theatre: forecourt, two red columns, the green-bronze pagoda roof in tiers
 bx(g,flatMat('#b8a78e'),0,0,-6,40,.6,24);
 for(const x of [-10,10]){g.add(mesh(GEO.cyl8,flatMat('#b3262a'),x,9,-4,1.3,18,1.3));}
 boxWin(g,'plain','#c8402f','#8a2a20',0,0,-22,34,16,16);
 for(let i=0;i<3;i++){const r=new THREE.Mesh(GEO.hip,flatMat(i===1?'#2f6f5a':'#7a2a20'));r.scale.set(40-i*10,6,26-i*6);r.position.set(0,16+i*7,-18);g.add(r);}
 g.add(mesh(GEO.cyl8,GOLD,0,38,-18,.6,6,.6));
 bx(g,flatMat('#2b1a14'),0,18,-4,30,2.4,1);
 // neighbours on the boulevard, neon blades at night
 for(const [x,c] of [[-50,'#f2e0c8'],[-32,'#e8d8f0'],[34,'#d8ecf2'],[54,'#f6e8d0']]){boxWin(g,'plain',c,'#e2dacd',x,0,-14,16,rr(14,24),20);if(NIGHT)bx(g,neon(pick(['#ff4fb0','#3fe6ff','#ffd56b']),2.6),x+8.2,8,-6,.5,10,2);}
 sign(g,'HOLLYWOOD BLVD',2.6,flatMat('#f4f4f4'),-60,10,22,'#1f5f3a',28,1);g.add(mesh(GEO.cyl8,flatMat('#2b2b2b'),-60,5,22,.3,10,.3));
 people(g,44,-66,66,4,20,.5,.85);
}
// Pink's on La Brea: the white hot-dog stand with its red script sign, picnic tables and the line out the door.
function buildPinks(g){
 boxWin(g,'plain','#fbf8f2','#e8e2d6',0,0,0,26,8,16);
 bx(g,flatMat('#d8322f'),0,8,0,28,1.4,18);
 sign(g,"PINK'S",4,flatMat('#ffffff'),0,10,8.6,'#d8322f',20,1);
 for(let i=0;i<4;i++){bx(g,flatMat('#d8322f'),-12+i*8,0,18,6,2.4,3);umbrella(g,-12+i*8,18,'#f4f0e6',0,2.6);}
 for(let i=0;i<10;i++)people(g,1,14+i*2.2,15+i*2.2,9,10,0,.85);
}
// Melrose Avenue: the pink wall everyone shoots against, the thrift and sneaker shops, and the murals on the side streets.
function buildMelrose(g){
 bx(g,flatMat('#ff4f9a',{roughness:.7}),0,0,0,48,14,22);
 bx(g,flatMat('#ff6aaa'),0,14,0,48.4,.6,22.4);
 for(let i=0;i<5;i++){const x=-72+i*16;if(Math.abs(x)<30)continue;boxWin(g,'plain',pick(['#2fd0c4','#ffd23f','#f6efe3','#1b1b3a','#ff7a2f','#c8b8f0']),'#e2dacd',x,0,0,14,rr(8,12),18);}
 const mural=canvasTex(256,128,(c,w,h)=>{const cols=['#ff5fa8','#ffd23f','#3fe6ff','#7a5cff','#2ed47a','#ff7a2f','#14213d'];for(let i=0;i<30;i++){c.fillStyle=pick(cols);c.beginPath();c.ellipse(rnd()*w,rnd()*h,rr(10,50),rr(8,30),rnd()*3,0,7);c.fill();}},false);
 const mw=new THREE.Mesh(new THREE.PlaneGeometry(26,10),new THREE.MeshStandardMaterial({map:mural,roughness:.9}));mw.position.set(52,5.5,9.2);g.add(mw);
 bx(g,flatMat('#ddd5c6'),52,0,0,30,11,18);
 sign(g,'MELROSE AVE',2.6,flatMat('#f4f4f4'),-40,10,16,'#1f5f3a',24,1);g.add(mesh(GEO.cyl8,flatMat('#2b2b2b'),-40,5,16,.3,10,.3));
 people(g,18,-20,20,12,20,0,.85);
}
// Paramount's lot on Melrose: the Bronson Gate, the water tower, rows of sound stages and the blue-sky tank.
function buildParamount(g){
 bx(g,flatMat('#d8d2c4'),0,0,0,150,.4,110);
 for(let r=0;r<2;r++)for(let i=0;i<4;i++){const x=-50+i*30,z=-34+r*36;boxWin(g,'plain','#e9dfcc','#d8ccb6',x,.4,z,26,20,26);text(g,String(r*4+i+11),5,flatMat('#7a5a3a'),x,10,z+13.2,0,.4);}
 // the blue-sky tank: a huge painted sky wall over an empty pool
 const sky=canvasTex(256,128,(c,w,h)=>{const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5aa8e8');gr.addColorStop(1,'#cfe8f8');c.fillStyle=gr;c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<6;i++){c.beginPath();c.ellipse(rnd()*w,rr(20,90),rr(20,40),rr(8,14),0,0,7);c.fill();}},false);
 const sw=new THREE.Mesh(new THREE.PlaneGeometry(50,24),new THREE.MeshStandardMaterial({map:sky,roughness:.9}));sw.position.set(48,13,-46);g.add(sw);bx(g,flatMat('#cfc8b8'),48,0,-47,52,26,1.4);
 bx(g,flatMat('#9fc8d8'),48,.4,-36,40,.6,16);
 // the water tower
 for(const [u,v] of [[-4,-4],[4,-4],[-4,4],[4,4]])g.add(mesh(GEO.cyl8,flatMat('#8a8a8a'),62+u,14,30+v,.5,28,.5));
 g.add(mesh(new THREE.CylinderGeometry(9,9,12,24),flatMat('#ece6d8'),62,34,30));g.add(mesh(new THREE.ConeGeometry(10,5,24),flatMat('#b8b0a0'),62,42.5,30));
 const wt=text(g,'PARAMOUNT',2.6,flatMat('#2b4f8f'),62,33,39.2,0,.3,17);
 // the gate on the Melrose side
 for(const x of [-12,12])bx(g,flatMat('#f2ead8'),x,0,56,6,14,6);
 const a=new THREE.Mesh(new THREE.TorusGeometry(12,1.6,8,32,Math.PI),flatMat('#f2ead8'));a.position.set(0,14,56);g.add(a);
 bx(g,flatMat('#2b2b2b'),0,0,56,18,9,.4);
 text(g,'PARAMOUNT PICTURES',2.4,flatMat('#2b4f8f'),0,15,59.2,0,.3,40);
 people(g,10,-20,20,50,60,.4,.85);
}
// The Grove: pastel shopfronts round the lawn, the dancing fountain, the green trolley and the Farmers Market clock tower.
function buildGrove(g){
 bx(g,flatMat('#e6dccb'),0,0,0,130,.4,90);
 bx(g,flatMat('#8fbf6a'),-6,.4,4,40,.4,26);
 g.add(mesh(new THREE.CylinderGeometry(9,10,1.6,32),flatMat('#e8e2d6'),-6,.4,4));
 g.add(mesh(new THREE.CylinderGeometry(8,8,.6,32),new THREE.MeshStandardMaterial({color:'#5fd0e6',roughness:.05,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1:.1}),-6,1.6,4));
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.add(mesh(GEO.cyl8,new THREE.MeshStandardMaterial({color:'#e8fbff',transparent:true,opacity:.7}),-6+Math.cos(a)*5,4,4+Math.sin(a)*5,.25,6,.25));}
 g.add(mesh(GEO.cyl8,new THREE.MeshStandardMaterial({color:'#e8fbff',transparent:true,opacity:.7}),-6,7,4,.5,12,.5));
 const cols=['#f6e8d0','#e8f0e0','#f8dcd0','#e0e8f4','#f4ecd8','#efe0f0'];
 for(let i=0;i<6;i++){boxWin(g,'plain',cols[i],'#d8c8b0',-52+i*20,.4,-34,18,rr(14,20),16);boxWin(g,'plain',cols[(i+3)%6],'#d8c8b0',-52+i*20,.4,40,18,rr(12,16),12);}
 // trolley on its rails
 bx(g,flatMat('#8a8a8a'),0,.4,24,120,.2,3);bx(g,flatMat('#2f6f4a'),20,.6,24,16,6,5);bx(g,flatMat('#f2e6c8'),20,6.6,24,17,1,6);bx(g,flatMat('#c8402f'),20,2.4,26.6,16,.8,.3);
 // the clock tower
 boxWin(g,'plain','#fbf8f2','#e6dfd2',52,.4,-6,8,30,8);g.add(mesh(GEO.hip,flatMat('#2f6f4a'),52,30.4,-6,10,5,10));
 g.add(mesh(new THREE.CylinderGeometry(2.6,2.6,.4,24).rotateX(Math.PI/2),flatMat('#ffffff'),52,25,-1.8));
 text(g,'FARMERS MARKET',1.6,flatMat('#2f6f4a'),52,20,-1.8,0,.2,8);
 sign(g,'THE GROVE',3,flatMat('#f6efe3'),-40,10,48,'#2f4f3a',22,1);
 if(NIGHT)for(let x=-60;x<=60;x+=6)bx(g,neon('#ffe2a0',1.8),x,14,-24,.8,.6,.6);
 people(g,36,-58,58,-20,36,.4,.85);
}
// Koreatown on Wilshire: the Wiltern's teal Deco tower and marquee, and the stacked signs of the karaoke and barbecue blocks.
function buildKtown(g){
 boxWin(g,'louvre','#5fb8a8','#3f8f80',0,0,-8,40,18,28);
 bx(g,flatMat('#5fb8a8'),12,0,-12,12,46,12);for(let i=0;i<4;i++)bx(g,flatMat('#4a9a8c'),12,46+i*3,-12,10-i*2,3,10-i*2);
 bx(g,flatMat('#1b1b22'),-4,10,7,30,4,4);bx(g,neon('#ffe08a',2.2),-4,10,9.2,30,4,.3);
 text(g,'THE WILTERN',2.4,flatMat('#1b1b22'),-4,10.6,9.6,0,.3,26);
 for(const [x,h] of [[-44,26],[-26,34],[34,30],[52,22]]){boxWin(g,'plain',pick(['#e8e2d8','#d8dce0','#f0e8dc']),'#cfc8bc',x,0,-6,16,h,20);
  for(let k=0;k<3;k++){const c=pick(['#ff4f6a','#3fe6ff','#ffd23f','#7cff8a','#ff9a3a','#b06bff']);bx(g,NIGHT?neon(c,2.8):flatMat(c),x,6+k*6,4.2,12,3.4,.4);}}
 people(g,24,-56,60,6,18,0,.85);
}
// Crypto.com Arena and L.A. Live: the oval bowl with its glass front and LED ribbon, the plaza screen and the hotel tower.
function buildCryptoArena(g){
 const drum=new THREE.CylinderGeometry(52,54,26,64,1,true);{const uv=drum.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*340/5/TILE,uv.getY(i)*26/4.4/TILE);}
 g.add(mesh(drum,wallMat('glass','#c8dce8'),0,13,0,1.35,1,1));
 g.add(mesh(new THREE.CylinderGeometry(50,53,4,64),flatMat('#ecebe6'),0,28,0,1.35,1,1));
 g.add(mesh(new THREE.CylinderGeometry(38,50,5,64),flatMat('#dedcd6'),0,32,0,1.35,1,1));
 g.add(mesh(new THREE.TorusGeometry(53,1,6,96).rotateX(Math.PI/2),neon('#6f5cff',2.2),0,26,0,1.35,1,1));
 bx(g,flatMat('#d0cbc0'),0,0,74,140,.5,40);
 bx(g,DARK,-30,0,70,40,22,3);bx(g,neon('#ffd23f',2),-30,6,71.8,36,14,.4);
 text(g,'CRYPTO.COM ARENA',4,neon('#f4f4f4',1.6),0,22,54,0,.6,70);
 boxWin(g,'glass','#cfe4f0','#d8dde2',70,0,-30,30,120,26);if(NIGHT)bx(g,neon('#3fe6ff',2),70,118,-30,30.4,1.4,26.4);
 people(g,30,-60,60,60,90,.5,.9);
}
// Your loft in the Arts District: a red-brick warehouse with steel windows, a mural down one side and string lights on the roof.
function buildArts(g){
 const brick=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#9a4a32';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let x=(y/8%2)*8;x<w;x+=16){c.fillStyle=`rgba(${rr(120,180)|0},${rr(50,80)|0},${rr(40,60)|0},1)`;c.fillRect(x+1,y+1,14,6);}
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){c.fillStyle='#1d262e';c.fillRect(i*64+12,j*64+16,40,34);c.strokeStyle='#5a6670';c.lineWidth=2;for(let k=1;k<4;k++){c.beginPath();c.moveTo(i*64+12+k*10,j*64+16);c.lineTo(i*64+12+k*10,j*64+50);c.stroke();}}});
 brick.repeat.set(3,1);
 const bm=new THREE.MeshStandardMaterial({map:brick,roughness:.9});
 if(NIGHT){bm.emissive=new THREE.Color('#ffc070');bm.emissiveIntensity=.25;bm.emissiveMap=brick;}
 const o=new THREE.Mesh(new THREE.BoxGeometry(70,22,40),[bm,bm,flatMat('#6a6560'),flatMat('#6a6560'),bm,bm]);o.position.y=11;g.add(o);
 for(let i=0;i<4;i++){const r=new THREE.Mesh(GEO.gable,flatMat('#8a8f94'));r.scale.set(16,6,40);r.position.set(-26+i*17.4,22,0);g.add(r);}
 const mural=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#1b1b3a';c.fillRect(0,0,w,h);const cols=['#ff5fa8','#ffd23f','#3fe6ff','#9146ff','#2ed47a'];for(let i=0;i<22;i++){c.fillStyle=pick(cols);c.beginPath();c.ellipse(rnd()*w,rnd()*h,rr(10,40),rr(8,26),rnd()*3,0,7);c.fill();}},false);
 const mw=new THREE.Mesh(new THREE.PlaneGeometry(38,20),new THREE.MeshStandardMaterial({map:mural,roughness:.9}));mw.position.set(35.2,11,0);mw.rotation.y=Math.PI/2;g.add(mw);
 sign(g,'ARTS DISTRICT',2.6,flatMat('#f4ecd8'),-14,16,20.4,'#1b1b1f',26,1);
 // the roof terrace: a satellite dish, an umbrella and string lights
 g.add(mesh(GEO.dome,flatMat('#e8e8e8'),24,22,-12,3,1.4,3));
 for(let i=0;i<8;i++)bx(g,NIGHT?neon('#ffd99a',2):flatMat('#f0e6c8'),-30+i*8,25,14,.6,.6,.6);
 car(g,-20,30,'#1b1b1f',Math.PI/2);car(g,4,30,'#c8c2b8',Math.PI/2);
}
// SoFi Stadium: the bowl dug into the ground under a vast translucent roof on slim columns, with the screen ring inside
// and the lake beside it.
function buildSofi(g){
 g.add(mesh(new THREE.CylinderGeometry(70,62,8,64),flatMat('#d8d4cc'),0,4,0,1.4,1,1));
 g.add(mesh(new THREE.CylinderGeometry(54,48,1,64),flatMat('#3f8f4a'),0,8.2,0,1.4,1,1));
 const roof=new THREE.Mesh(new THREE.CylinderGeometry(92,92,2,72),new THREE.MeshStandardMaterial({color:'#f2f4f6',roughness:.25,metalness:.2,transparent:true,opacity:.86}));roof.scale.set(1.45,1,1);roof.position.set(0,30,-6);roof.rotation.x=.04;g.add(roof);
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;g.add(mesh(GEO.cyl8,flatMat('#e8e8e8'),Math.cos(a)*86*1.45,15,-6+Math.sin(a)*86,.9,30,.9));}
 g.add(mesh(new THREE.CylinderGeometry(30,30,7,48,1,true),neon(NIGHT?'#7fd0ff':'#33384a',1.4),0,22,-6,1.4,1,1));
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;bx(g,flatMat('#bfbab0'),Math.cos(a)*96*1.45,0,-6+Math.sin(a)*96,3,.3,3);}
 text(g,'SOFI STADIUM',6,flatMat('#2b2b33'),0,32,84,0,.6,80);
 people(g,30,-100,100,70,96,0,1);
}
// LAX: the horseshoe of terminals, the Theme Building's arches, the control tower and the giant LAX letters on Century.
function buildLAX(g){
 bx(g,flatMat('#c9c6be'),0,0,0,190,.4,120);
 for(const [x,z,w,d] of [[-80,-10,24,90],[80,-10,24,90],[0,-52,160,22]])boxWin(g,'glass','#d8e8f2','#e2e4e6',x,.4,z,w,12,d);
 // the Theme Building: a white saucer on two crossed parabolic arches
 for(const r of [0,Math.PI/2]){const a=new THREE.Mesh(new THREE.TorusGeometry(16,1.3,8,40,Math.PI),WHITE);a.position.set(0,.4,4);a.rotation.y=r+.5;a.scale.set(1,1.5,1);g.add(a);}
 g.add(mesh(new THREE.CylinderGeometry(9,7,3,32),WHITE,0,14,4));g.add(mesh(GEO.cyl8,WHITE,0,8,4,1.8,14,1.8));
 if(NIGHT)g.add(mesh(new THREE.TorusGeometry(16,.6,6,40,Math.PI),neon('#b06bff',2.4),0,.6,4));
 // the control tower
 g.add(mesh(new THREE.CylinderGeometry(3,4.4,46,8),flatMat('#e8e4dc'),50,23,26));g.add(mesh(new THREE.CylinderGeometry(7,5.6,7,8),GLASSD,50,49,26));g.add(mesh(new THREE.CylinderGeometry(7.4,7.4,1.2,8),WHITE,50,53,26));
 // the LAX letters
 const t=text(g,'LAX',12,NIGHT?neon('#ff9ad8',2.6):flatMat('#f8f8f6'),-50,.4,52,0,3);
 for(let r=0;r<3;r++)for(let i=0;i<10;i++)car(g,-60+i*13,10+r*14,pick(['#f4f4f4','#1b1b1f','#9aa3ad','#ffd23f','#2b3a55']),Math.PI/2);
 people(g,20,-70,70,-36,-24,.4,.9);
}
// Avalon Hollywood on Vine: the old cream Deco theatre, its blade sign and marquee, and the line down the block.
function buildAvalon(g){
 boxWin(g,'louvre','#f2ead8','#e2d8c4',0,0,-6,44,18,32);
 for(let i=0;i<3;i++)bx(g,flatMat('#f6f0e2'),0,18+i*4,-4+i*.6,20-i*5,4,26-i*6);
 bx(g,flatMat('#f6f0e2'),14,0,11,6,36,3);
 const blade=text(g,'AVALON',3,NIGHT?neon('#ff4fb0',3):flatMat('#c43252'),14,12,12.8,0,.4);blade.rotation.z=Math.PI/2;blade.position.set(14,20,12.8);
 bx(g,flatMat('#1b1a22'),-4,8,12,30,4,6);bx(g,neon('#ffe08a',2),-4,8,15.2,30,4,.3);text(g,'TONIGHT',2.4,flatMat('#1b1a22'),-4,8.8,15.6,0,.3,24);
 bx(g,flatMat('#b3123f'),-4,0,22,8,.4,16);
 for(let i=0;i<14;i++)people(g,1,-22-i*0+rr(-1,1),-21,14+i*1.8,15+i*1.8,0,.85);
}
// YouTube Theater at Hollywood Park: the dark angled hall beside the stadium, its red ribbon of light and the plaza.
function buildYTTheater(g){
 const s=new THREE.Shape();s.moveTo(-34,-20);s.lineTo(34,-20);s.lineTo(40,20);s.lineTo(-40,20);
 const body=new THREE.ExtrudeGeometry(s,{depth:20,bevelEnabled:false});body.rotateX(-Math.PI/2);g.add(mesh(body,flatMat('#2a2a30',{roughness:.4,metalness:.3}),0,0,0));
 bx(g,flatMat('#3a3a42'),0,20,0,78,2,38);
 bx(g,neon('#ff2a2a',NIGHT?2.4:1.2),0,12,20.4,78,1.4,.4);
 boxWin(g,'glass','#cfe0ea','#d8dde2',0,0,22,50,10,6);
 text(g,'YOUTUBE THEATER',3.6,flatMat('#f6f6f6'),0,15,20.8,0,.4,60);
 bx(g,flatMat('#d0cbc0'),0,0,40,90,.4,30);
 people(g,26,-40,40,30,52,.4,.9);
}
// Your first LA apartment: a two-storey stucco dingbat in Silver Lake, the carport underneath, a pool in the courtyard.
function buildApartment(g){
 bx(g,flatMat('#d8d2c6'),0,0,0,54,.4,40);
 for(const z of [-8,8]){boxWin(g,'plain','#f4e8d0','#e6dccb',0,6,z-4,44,10,14);}
 for(let i=0;i<5;i++)g.add(mesh(GEO.cyl8,flatMat('#e8e0d0'),-20+i*10,3,10,.5,6,.5));
 car(g,-12,8,'#c8402f',Math.PI/2,0);car(g,6,8,'#9aa3ad',Math.PI/2,0);
 bx(g,new THREE.MeshStandardMaterial({color:'#5fd0e6',roughness:.06}),0,.4,-6,18,.6,6);
 text(g,'THE SILVER PALMS',2,flatMat('#2f6f8a'),12,13,4.2,0,.3,22);
 lpalm(g,-26,14,1.4);lpalm(g,26,-14,1.3);
}

// ---------- trees (kept sparse: palms on the coast, a few shade trees) ----------
const trees=[],palms=[];
function tree(x,z,s=1,y=0,c=null){trees.push({x,z,s,y,c});}
function palm(x,z,s=1,y=0){palms.push({x,z,s,y});}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const cols=['#4f8f3d','#5d9e45','#5a9a52','#6aa04a','#467f38'];
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),Math.max(1,trees.length)),trunk=new THREE.InstancedMesh(trunkG,flatMat('#7a5a3a'),Math.max(1,trees.length));
 const m=new THREE.Matrix4(),c=new THREE.Color();crown.count=trunk.count=trees.length;
 trees.forEach((t,i)=>{const s=t.s*rr(5,7.5);m.compose(new THREE.Vector3(t.x,t.y+s*1.2+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.8,1),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(t.c||pick(cols)).offsetHSL(0,0,rr(-.04,.04)));m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(i,m);});
 const fronds=[];for(let i=0;i<8;i++){const f=new THREE.ConeGeometry(.9,7,4);f.translate(0,3.5,0);f.rotateZ(-1.95);f.rotateY(i*Math.PI*2/8);f.scale(1,.5,1);fronds.push(f.toNonIndexed());}
 const frondG=mergeGeometries(fronds);
 const pc=new THREE.InstancedMesh(frondG,new THREE.MeshStandardMaterial({color:'#4f9a3c',roughness:.8,flatShading:true}),Math.max(1,palms.length)),pt=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.55,1,6),flatMat('#9c7a52'),Math.max(1,palms.length));
 pc.count=pt.count=palms.length;
 palms.forEach((p,i)=>{const h=p.s*rr(14,20);m.compose(new THREE.Vector3(p.x,p.y+h,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(p.s*1.3,p.s*1.3,p.s*1.3));pc.setMatrixAt(i,m);pc.setColorAt(i,c.set(pick(['#4f9a3c','#5aa844','#468a36','#6a9a3a'])));m.compose(new THREE.Vector3(p.x,p.y+h/2,p.z),new THREE.Quaternion(),new THREE.Vector3(p.s,h,p.s));pt.setMatrixAt(i,m);});
 for(const o of [crown,trunk,pc,pt]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}

// ---------- the road network ----------
// Each road is a world-space polyline. kind: exp (freeway), art (boulevard), st (street), dirt (fire road).
const roads=[];
const ROADW={exp:24,art:16,st:10,dirt:6};
const SIDE={exp:3,art:4,st:2.4,dirt:0};
function addRoad(pts,kind,o={}){roads.push({pts,kind,w:o.w||ROADW[kind],bridge:o.bridge||null,name:o.name||'',cars:o.cars??(kind!=='st'&&kind!=='dirt')});}
const mapRoad=(pts,kind,o={})=>addRoad(chaikin(pts,o.smooth??3,false).map(W),kind,o);
// the freeways and boulevards, laid along the real ones
function mainRoads(){
 // the 10 from Downtown out to the beach, then the PCH up the coast and down past the Marina
 mapRoad([[2200,880],[1860,846],[1720,828],[1500,790],[1200,716],[900,620],[640,520],[coastX(452)+60,452]],'exp',{name:'i10'});
 {const c=[];for(let y=-120;y<=480;y+=40)c.push([coastX(y)+BEACH_W+10,y]);c.push([coastX(540)+BEACH_W+60,540],[coastX(600)+BEACH_W+150,600]);mapRoad(c,'art',{name:'pch',smooth:1});}
 // the 405 over the Sepulveda Pass and down past LAX; the 101 through the Cahuenga Pass into Downtown; the 110 south
 mapRoad([[606,-200],[612,0],[628,140],[650,300],[700,520],[740,760],[790,980],[812,1300]],'exp',{name:'i405'});
 mapRoad([[1290,-200],[1300,0],[1330,120],[1380,250],[1470,340],[1620,470],[1760,560],[1900,640],[2200,660]],'exp',{name:'us101'});
 mapRoad([[1760,830],[1740,960],[1720,1300]],'exp',{name:'i110'});
 // Sunset Boulevard snaking from the coast through Beverly Hills and the Strip to Downtown
 mapRoad([[coastX(260)+50,262],[480,250],[640,300],[760,322],[880,340],[1000,360],[1180,380],[1380,394],[1560,440],[1700,500],[1860,580]],'art',{name:'sunset'});
 mapRoad([[1000,296],[1200,300],[1420,306],[1560,320]],'art',{name:'hollywood'});
 mapRoad([[coastX(420)+50,420],[640,430],[860,436],[1060,444],[1300,460],[1560,476]],'art',{name:'santamonica'});
 mapRoad([[coastX(470)+50,470],[620,500],[800,544],[1000,580],[1300,626],[1560,650],[1760,690],[1880,720]],'art',{name:'wilshire'});
 mapRoad([[960,506],[1200,508],[1500,512]],'art',{name:'melrose'});
 mapRoad([[coastX(640)+40,640],[700,690],[1000,740],[1300,776],[1600,786]],'art',{name:'venice'});
 mapRoad([[1120,270],[1124,500],[1128,800],[1134,1260]],'art',{name:'labrea'});
 mapRoad([[coastX(360)+120,330],[coastX(600)+128,600],[coastX(780)+200,760],[coastX(1000)+130,1000]],'art',{name:'lincoln'});
 mapRoad([[960,920],[1300,940],[1640,960]],'art',{name:'century'});
 mapRoad([[880,1000],[1000,1010],[1100,1060],[1400,1080]],'art',{name:'manchester'});
 mapRoad([[1560,260],[1570,560],[1580,860],[1600,1260]],'art',{name:'vermont'});
}
// streets: each district gets its own warped grid, clipped to the district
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
  const w=s.d==='downtown'||s.d==='brickell'?11:s.d==='hotels'?11:s.d==='estate'?7:s.d==='grove'?8:9;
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
const LAND_COL={main:'#e6dcc6'};
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d');
 // the Pacific: aqua over the shelf, deep blue further out
 const o0=m2w(560,600),o1=m2w(-300,600);const og=g.createLinearGradient(cx(o0.x),0,cx(o1.x),0);og.addColorStop(0,'#3fb6cf');og.addColorStop(.2,'#2a97c4');og.addColorStop(1,'#16609e');
 g.fillStyle=og;g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<6000;i++){const mx=rr(-400,900),my=rr(-300,1500);if(landAt({x:mx,y:my}))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.04,.12)})`;g.fillRect(cx(w.x),cz(w.z),rr(4,14)*cs,1*cs);}
 // the land, with a warm dry LA tint and lawns where the money is
 g.fillStyle='rgba(170,240,230,.5)';g.lineWidth=30*cs;g.strokeStyle='rgba(150,225,225,.55)';mapPath(g,MAINLAND);g.stroke();
 g.fillStyle=LAND_COL.main;mapPath(g,MAINLAND);g.fill();
 g.save();mapPath(g,MAINLAND);g.clip();
 for(let i=0;i<9000;i++){const mx=rr(-100,2200),my=rr(-300,1300);const w=m2w(mx,my);g.fillStyle=`rgba(${pick(['190,170,120','210,196,160','236,226,206','160,165,110'])},${rr(.03,.08)})`;g.beginPath();g.ellipse(cx(w.x),cz(w.z),rr(6,30)*cs,rr(4,18)*cs,rnd()*3,0,7);g.fill();}
 for(let i=0;i<50000;i++){g.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?250:130},${rnd()<.5?240:100},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 // Beverly Hills and the Westside are green; the airport has its grass
 g.fillStyle='rgba(150,190,110,.4)';mapPath(g,chaikin([[620,200],[980,230],[980,570],[640,560]],2));g.fill();
 g.fillStyle='#bfc596';mapPath(g,chaikin([[coastX(1020)+40,1006],[785,1006],[785,1500],[coastX(1500)+40,1500]],1));g.fill();
 g.restore();
 // the marina basins and the canals: seawalls and water
 for(const p of [MARINA,LAKE,...CANALS]){g.strokeStyle='#efe8d8';g.lineWidth=4*cs;mapPath(g,p);g.stroke();g.fillStyle='#3aa6c4';mapPath(g,p);g.fill();}
 g.fillStyle='#5fc0d0';mapPath(g,LAKE);g.fill();
}
function paintCoast(){
 const g=groundCanvas.getContext('2d');
 // the beach: a wide band of pale sand from the Palisades to the Marina and on past LAX
 const sand=[];for(let y=-400;y<=1500;y+=12)sand.push([coastX(y)+BEACH_W+2*Math.sin(y/37),y]);for(let y=1500;y>=-400;y-=12)sand.push([coastX(y)-2,y]);
 g.fillStyle='#f4e6c2';mapPath(g,sand);g.fill();
 // the Marina's channel cuts through the sand to the sea
 g.fillStyle='#3aa6c4';mapPath(g,MARINA);g.fill();
 // the bike path along the sand
 g.strokeStyle='#d9cfbf';g.lineWidth=3*cs;const bp=[];for(let y=-200;y<=1400;y+=10){if(y>780&&y<860)continue;bp.push([coastX(y)+BEACH_W*.62,y]);}mapPath(g,bp,false);g.stroke();
 // the Marina's jetties
 g.strokeStyle='#9a9c9e';g.lineWidth=7*cs;mapPath(g,[[coastX(790)+10,790],[coastX(790)-70,770]],false);g.stroke();mapPath(g,[[coastX(826)+10,826],[coastX(826)-70,846]],false);g.stroke();
 mapPath(g,[[coastX(808)-110,790],[coastX(808)-110,826]],false);g.stroke();
 // surf rolling onto the sand
 g.save();const sea=[...Array.from({length:160},(_,i)=>{const y=-400+i*12.5;return [coastX(y),y];}),[-900,1600],[-900,-400]];mapPath(g,sea);g.clip();
 for(let k=0;k<6;k++){g.strokeStyle=`rgba(255,255,255,${[.9,.55,.38,.26,.18,.12][k]})`;g.lineWidth=[2.6,2,1.6,1.4,1.2,1.1][k]*cs;const line=[];for(let y=-400;y<=1500;y+=10)line.push([coastX(y)-2-k*10-3*Math.sin(y/(17+k*3)+k),y]);mapPath(g,line,false);g.stroke();}
 g.strokeStyle='rgba(170,245,235,.45)';g.lineWidth=26*cs;const sh=[];for(let y=-400;y<=1500;y+=10)sh.push([coastX(y)-10,y]);mapPath(g,sh,false);g.stroke();
 g.restore();
 // the LA River: a wide concrete channel with a thread of water down the middle
 const river=[[1990,-200],[1984,200],[1972,500],[1966,800],[1974,1100],[1990,1400]];
 g.lineCap='round';g.strokeStyle='#b8b4ac';g.lineWidth=40*cs;mapPath(g,river,false);g.stroke();
 g.strokeStyle='#cfccc4';g.lineWidth=30*cs;mapPath(g,river,false);g.stroke();
 g.strokeStyle='#6fa8a8';g.lineWidth=7*cs;mapPath(g,river,false);g.stroke();
}
function paintRoads(){
 const g=groundCanvas.getContext('2d');g.lineCap='round';g.lineJoin='round';
 const order=['dirt','st','art','exp'];
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;if(SIDE[k]){g.strokeStyle=k==='st'?'#ece4d6':'#f1ebdf';g.lineWidth=(r.w+SIDE[k]*2)*cs;worldPath(g,r.pts);g.stroke();}}
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;g.strokeStyle=k==='st'?'#6a6c72':k==='exp'?'#5f6066':'#56595f';g.lineWidth=r.w*cs;worldPath(g,r.pts);g.stroke();}
 for(const r of roads){if(r.bridge||r.kind==='st'||r.kind==='dirt')continue;
  if(r.kind==='exp'){g.strokeStyle='#cfd1cf';g.lineWidth=1.8*cs;worldPath(g,r.pts);g.stroke();g.strokeStyle='#f4f1ea';g.setLineDash([5*cs,7*cs]);for(const off of [-6,6]){g.lineWidth=.7*cs;worldPath(g,offsetLine(r.pts,off));g.stroke();}g.setLineDash([]);}
  else{g.strokeStyle='#f3d36b';g.lineWidth=.9*cs;g.setLineDash([7*cs,7*cs]);worldPath(g,r.pts);g.stroke();g.setLineDash([]);}
 }
}
function offsetLine(pts,off){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [p[0]-dz/L*off,p[1]+dx/L*off];});}
function paintPlots(){
 const g=groundCanvas.getContext('2d');
g.save();mapPath(g,MAINLAND);g.clip();
 for(const p of plots){g.fillStyle='#f1ebdf';g.fillRect(cx(p.x0-3),cz(p.z0-3),(p.x1-p.x0+6)*cs,(p.z1-p.z0+6)*cs);g.fillStyle=p.surface;g.fillRect(cx(p.x0),cz(p.z0),(p.x1-p.x0)*cs,(p.z1-p.z0)*cs);}
 g.restore();
 // LAX: two long runways along the map's width, with the grass between
 const quad=(x0,x1,y0,y1)=>mapPath(g,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);
 for(const y of [1018,1184]){const x0=coastX(y)+BEACH_W+30,x1=772;g.fillStyle='#b9bf98';quad(x0-10,x1+10,y-16,y+16);g.fill();g.fillStyle='#4b4e57';quad(x0,x1,y-8,y+8);g.fill();
  g.fillStyle='#f4f1ea';for(let x=x0+20;x<x1-20;x+=24){quad(x,x+13,y-.8,y+.8);g.fill();}for(let k=0;k<6;k++){quad(x0+2,x0+14,y-6+k*2.4,y-5+k*2.4);g.fill();quad(x1-14,x1-2,y-6+k*2.4,y-5+k*2.4);g.fill();}}
}

// ---------- the generic city ----------
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
let LRECTS=[];
function landmarkRects(){const rects=[];for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);rects.push(screenRect(b));}return rects;}
// would a building this tall here hide a landmark? returns the tallest height that doesn't
function maxHeight(x,z,r,h,y=0){
 for(let k=0;k<8&&h>6;k++){
  const top=w2m(x,y+h,z),foot=w2m(x,y,z);
  if(!LRECTS.some(L=>top.x+r>L.x0-8&&top.x-r<L.x1+8&&top.y<L.y1&&foot.y>L.foot.y+4&&foot.y-r>L.y0-40))return h;
  h*=.62;
 }
 return Math.min(h,8);
}
const PAL={
 stucco:['#f4ead8','#efe2cc','#f6efe3','#ead9c0','#f2e6d6','#f8dcc8','#e8e4d8','#fde8d0','#e0ece6','#f4d8d0'],
 beach:['#ffd8c0','#c8ecf0','#fff0b8','#f6efe3','#d8e8ff','#ffc8d8','#d0f0d8','#ffffff'],
 tile:['#c8643c','#b9573a','#d27a4a','#a84f34','#cf6d43'],
 flat:['#e6e1d8','#ddd8cf','#efeae1','#d4d8db','#e9e2d6'],
 tower:['#cfe0ea','#d6e4ec','#c8d8e2','#dce8ee','#bcd2de','#e2ecf0'],
 mid:['#fbf6ee','#f2ebe0','#e9eef2','#f6efe4','#fde6da','#e8e0d4','#efe6f4','#e0d8cc'],
 brick:['#9a4a32','#8a4434','#a8583a','#7a3e30','#b0623e'],
 board:['#ff5fa8','#ffd23f','#3fe6ff','#9146ff','#ff7a2f','#2ed47a','#f4f1ea','#14213d','#e8304a'],
};
// a rooftop billboard, the kind that line Sunset and the freeways
function billboard(x,y,z,ang,w=10){const c=Math.cos(ang),s=Math.sin(ang);addGeo(flatMat('#5a5a5a'),GEO.cyl8,M4(x,y+3,z,0,.4,6,.4));obox(flatMat(pick(PAL.board)),flatMat('#3a3a3a'),x,y+5,z,w,5,.6,ang);if(NIGHT)obox(glow('#fff2d0',1.2),null,x+.5*s,y+5,z+.5*c,w,5,.1,ang);}
// a Spanish-style bungalow: stucco under clay tile, a palm or a jacaranda out front
function lowHouse(x,z,w,d,ang,zone){
 let h=rr(5,8);if(zone==='venice'&&rnd()<.25)h=rr(8,12);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);
 obox(wallMat('plain',pick(zone==='venice'?PAL.beach:PAL.stucco)),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const mat=rustMat(pick(PAL.tile)),along=w>d,rh=rr(2.2,3.4);
 if(rnd()<(zone==='venice'?.4:.75)){if(rnd()<.5)addGeo(mat,GEO.gable,M4(x,h,z,ang+(along?Math.PI/2:0),(along?d:w)+1.2,rh,(along?w:d)+1.2));else addGeo(mat,GEO.hip,M4(x,h,z,ang,w+1.2,rh,d+1.2));}
 else obox(flatMat('#f1ece2'),flatMat('#e6e0d4'),x,h,z,w,1,d,ang);
 const c=Math.cos(ang),s=Math.sin(ang);
 if(rnd()<.35)palm(x+(d/2+3)*s+rr(-w,w)*.3*c,z+(d/2+3)*c-rr(-w,w)*.3*s,rr(1,1.3));
 else if(rnd()<.3)tree(x+rr(-w,w)*.6,z+rr(-d,d)*.6,rr(.6,.9));
}
// an Arts District warehouse: brick, low and wide, a sawtooth roof now and then
function warehouse(x,z,w,d,ang){
 let h=rr(7,12);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 obox(flatMat(pick(PAL.brick)),flatMat(pick(['#8a8f94','#a8a8a2','#6a6560'])),x,0,z,w,h,d,ang);
 if(rnd()<.45){const c=Math.cos(ang),s=Math.sin(ang);obox(flatMat(pick(PAL.board)),null,x+(d/2+.1)*s,0,z+(d/2+.1)*c,w*rr(.3,.8),h*rr(.4,.9),.3,ang);}
}
// a walled villa with a pool: Beverly Hills, Bel Air, Brentwood
function villa(x,z,w,d,ang,zone,y=0){
 let h=rr(7.5,11.5);h=maxHeight(x,z,Math.max(w,d)*.6,h,y);
 const col=pick(['#fbf8f2','#f6efe4','#f2ece0','#fde6da','#e9f2ee','#f8f5ee','#f0e4d0']);
 const c=Math.cos(ang),s=Math.sin(ang);
 const hw=w*.72,hd=d*.6,ox=0,oz=-d*.14;const X=x+ox*c+oz*s,Z=z-ox*s+oz*c;
 obox(flatMat('#d8d0c0'),flatMat('#e6dfd0'),x,y-6,z,w,6,d,ang);
 obox(wallMat(rnd()<.5?'glass':'plain',col),flatMat('#e8e2d6'),X,y,Z,hw,h,hd,ang);
 if(rnd()<.55)addGeo(rustMat(pick(PAL.tile)),GEO.hip,M4(X,y+h,Z,ang,hw+1.6,rr(3,4.5),hd+1.6));
 else obox(flatMat('#efeae1'),flatMat('#f6f2ea'),X,y+h,Z,hw+1.6,.8,hd+1.6,ang);
 if(rnd()<.75){const u=-w*.15,v=d*.3;obox(new THREE.MeshStandardMaterial({color:'#3fd0e6',roughness:.08,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1:.1}),null,x+u*c+v*s,y+.1,z-u*s+v*c,w*.4,.5,d*.2,ang);}
 for(let i=0;i<2;i++)if(rnd()<.6)(zone==='hills'?tree:palm)(x+rr(-.45,.45)*w*c+(d*.4)*s,z-rr(-.45,.45)*w*s+(d*.4)*c,rr(.8,1.2),y);
}
function midBlock(x,z,w,d,ang,zone){
 let h=zone==='downtown'?rr(20,50):zone==='ktown'?rr(18,40):zone==='hollywood'?rr(12,30):zone==='santamonica'?rr(10,24):rr(8,18);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<6)return;
 const glass=rnd()<(zone==='downtown'?.5:.2),col=glass?pick(PAL.tower):pick(PAL.mid);
 obox(wallMat(glass?'glass':'plain',col),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const c=Math.cos(ang),s=Math.sin(ang);
 for(let i=0;i<2;i++){const u=rr(-.3,.3)*w,v=rr(-.3,.3)*d;obox(flatMat('#d9dcdf'),flatMat('#c9cdd1'),x+u*c+v*s,h,z-u*s+v*c,rr(3,6),rr(2,4),rr(3,6),ang);}
 if((zone==='weho'||zone==='hollywood')&&rnd()<.3)billboard(x,h,z,ang+YAW*.3,rr(9,14));
 if(rnd()<.2){const u=rr(-.2,.2)*w;obox(new THREE.MeshStandardMaterial({color:'#3fd0e6',roughness:.08}),null,x+u*c,h,z-u*s,w*.4,.6,d*.3,ang);}
}
// a Downtown tower: glass, setbacks, a helipad on top (LA's old fire code gave every tall roof one)
function tower(x,z,w,d,ang,zone,o={}){
 let h=o.h||(zone==='downtown'?rr(70,170):zone==='ktown'?rr(40,80):rr(40,70));
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<10)return midBlock(x,z,w,d,ang,zone);
 const glass=rnd()<.85,col=glass?pick(PAL.tower):pick(PAL.mid);const wm=wallMat(glass?'glass':'plain',col),roof=flatMat(pick(PAL.flat));
 const c=Math.cos(ang),s=Math.sin(ang);
 obox(wallMat('glass','#e4ecf0'),roof,x,0,z,w+4,8,d+4,ang);
 let top=8,tw=w,td=d;obox(wm,roof,x,top,z,tw,h-top,td,ang);top=h;
 if(h>90&&rnd()<.5){tw*=.76;td*=.76;const hh=rr(10,24);obox(wm,roof,x,top,z,tw,hh,td,ang);top+=hh;}
 if(top>70){const pad=canvasTex(64,64,(g2,W2)=>{g2.fillStyle='#4a4e57';g2.fillRect(0,0,W2,W2);g2.strokeStyle='#f4d34a';g2.lineWidth=4;g2.beginPath();g2.arc(32,32,24,0,7);g2.stroke();},false);if(!MATS.pad)MATS.pad=new THREE.MeshStandardMaterial({map:pad,roughness:.8});obox(MATS.pad,MATS.pad,x,top,z,tw*.7,.4,td*.7,ang);}
 if(NIGHT&&rnd()<.4)obox(glow(pick(['#ffffff','#9fd8ff','#ffd8a0']),2),null,x,top-2,z,tw+.4,1.2,td+.4,ang);
 if(NIGHT&&top>90)addGeo(glow('#ff3b3b',3),GEO.sphere,M4(x,top+1,z,0,1.2,1.2,1.2));
 if(o.crane)crane(x+(w/2+6)*c,z-(w/2+6)*s,top+20,ang);
}
function crane(x,z,h,ang){
 const y=flatMat('#f2b705');addGeo(y,GEO.boxg,M4(x,h/2,z,ang,2.4,h,2.4));
 const c=Math.cos(ang+.7),s=Math.sin(ang+.7);addGeo(y,GEO.boxg,M4(x+c*14,h,z-s*14,ang+.7,46,1.6,1.6));
 addGeo(flatMat('#3a3a3a'),GEO.boxg,M4(x-c*8,h-1.5,z+s*8,ang+.7,6,3,3));
}
// a house up in the Hills, stepped into the slope on its stilts and retaining wall
function hillHouse(x,z,w,d,ang){
 const m=gm(x,z);if(Math.hypot(m.x-PLACES['la-hollywoodsign'][0],(m.y-PLACES['la-hollywoodsign'][1])*1.6)<130)return;
 const y=Math.min(hAt(x-w/2,z),hAt(x+w/2,z),hAt(x,z-d/2),hAt(x,z+d/2));if(y<2||y>66)return;
 const slope=Math.max(hAt(x-w/2,z),hAt(x+w/2,z),hAt(x,z-d/2),hAt(x,z+d/2))-y;if(slope>9)return;
 villa(x,z,w*.85,d*.85,ang,'hills',y);
}
// lots along every road, then fill what's left between them
const ZONE_LOT={
 santamonica:{w:[14,22],d:[14,22],set:1.6,gap:[.8,2],kind:'mid'},
 venice:{w:[9,14],d:[10,15],set:1.2,gap:[.6,1.6],kind:'low'},
 beverly:{w:[22,30],d:[22,30],set:3,gap:[3,6],kind:'villa'},
 weho:{w:[14,22],d:[14,20],set:1.4,gap:[.6,1.6],kind:'mid'},
 hollywood:{w:[16,24],d:[16,24],set:1.4,gap:[.6,1.6],kind:'mid'},
 ktown:{w:[18,26],d:[18,26],set:2,gap:[1,3],kind:'ktown'},
 downtown:{w:[22,32],d:[20,30],set:2,gap:[1.5,4],kind:'tower'},
 arts:{w:[20,32],d:[18,28],set:1.2,gap:[.6,2],kind:'warehouse'},
 south:{w:[9,14],d:[10,15],set:1.2,gap:[.6,1.8],kind:'low'},
 hills:{w:[18,24],d:[16,22],set:3,gap:[10,30],kind:'hill'},
};
function placeBuilding(x,z,w,d,ang,zone){
 const L=ZONE_LOT[zone];if(!L)return;
 switch(L.kind){
  case 'low':return lowHouse(x,z,w,d,ang,zone);
  case 'warehouse':return rnd()<.12?midBlock(x,z,w,d,ang,zone):warehouse(x,z,w,d,ang);
  case 'mid':return rnd()<.3?lowHouse(x,z,w*.8,d*.8,ang,zone):midBlock(x,z,w,d,ang,zone);
  case 'villa':return villa(x,z,w,d,ang,zone);
  case 'hill':return hillHouse(x,z,w,d,ang);
  case 'ktown':return rnd()<.25?tower(x,z,w,d,ang,zone):midBlock(x,z,w,d,ang,zone);
  case 'tower':return rnd()<.6?tower(x,z,w,d,ang,zone,{crane:rnd()<.08}):midBlock(x,z,w,d,ang,zone);
 }
}
function buildCity(){
 LRECTS=landmarkRects();
 const zoneAt=(x,z)=>zoneOf(gm(x,z));
 for(const r of roads){
  if(r.bridge||r.kind==='dirt')continue;
  for(let i=0;i<r.pts.length-1;i++){
   const [ax,az]=r.pts[i],[bx2,bz]=r.pts[i+1],dx=bx2-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.5)continue;
   const ux=dx/len,uz=dz/len,ang=Math.atan2(-uz,ux);
   for(const side of [-1,1]){
    let t=rr(0,4);
    while(t<len){
     const px=ax+ux*t,pz=az+uz*t,zone=zoneAt(px,pz),L=ZONE_LOT[zone];
     if(!L||zone==='hills'){t+=6;continue;}
     const w=rr(...L.w),d=rr(...L.d),off=r.w/2+SIDE[r.kind]+L.set+d/2;
     const nx=-uz*side,nz=ux*side,bxx=px+ux*w/2+nx*off,bzz=pz+uz*w/2+nz*off;
     if(zoneAt(bxx,bzz)===zone&&inFrame(gm(bxx,bzz),90)&&rectFree(bxx,bzz,w+.8,d+.8,ang)){rectTake(bxx,bzz,w+.4,d+.4,ang);placeBuilding(bxx,bzz,w,d,side>0?ang+Math.PI:ang,zone);}
     t+=w+rr(...L.gap);
    }
   }
  }
 }
 for(let k=0;k<260000;k++){
  const mx=rr(-90,2090),my=rr(-260,1180);const zone=zoneOf({x:mx,y:my}),L=ZONE_LOT[zone];if(!L)continue;
  if(zone==='hills'&&(rnd()<.8||hillY(mx)-my>200))continue;
  const D=DIST[zone],ang=(D?D.ang:rr(-40,40))*Math.PI/180+(rnd()<.15?rr(-.12,.12):0);
  const p=W([mx,my]);
  for(const f of [1,.75,.55]){const w=rr(...L.w)*f,d=rr(...L.d)*f;if(w<5||d<5)break;
   if(rectFree(p[0],p[1],w+1.2,d+1.2,ang)){rectTake(p[0],p[1],w+.6,d+.6,ang);placeBuilding(p[0],p[1],w,d,ang,zone);break;}}
 }
}
// ---------- the mountains ----------
// One displaced mesh for the Santa Monica Mountains and the Hollywood Hills, coloured like dry chaparral with darker
// scrub in the canyons, sitting just under the flat ground everywhere else.
let TERRAIN=null;
function buildTerrain(){
 const x0=WB.x0,x1=WB.x1,z0=WB.z0,z1=WB.z1,step=4,nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step);
 const geo=new THREE.PlaneGeometry(x1-x0,z1-z0,nx,nz).rotateX(-Math.PI/2).translate((x0+x1)/2,0,(z0+z1)/2);
 const pos=geo.attributes.position,cols=new Float32Array(pos.count*3),c=new THREE.Color();
 const scrub=['#7f8f55','#8d9a5c','#97a064','#a6a46c','#6f8250'],dry=['#c9b47e','#bfa977','#d2bf8c','#b8a272'];
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),h=hAt(x,z);pos.setY(i,h>0.05?h:-.8);
  const m=gm(x,z),n=fbm(m.x/40,m.y/40),wet=fbm(m.x/70+40,m.y/70);
  c.set(wet>.55?pick(scrub):n>.5?pick(dry):pick(scrub)).lerp(new THREE.Color('#d8c8a0'),Math.max(0,.3-h/60));
  c.offsetHSL(0,0,(n-.5)*.08);cols[i*3]=c.r;cols[i*3+1]=c.g;cols[i*3+2]=c.b;}
 geo.setAttribute('color',new THREE.BufferAttribute(cols,3));geo.computeVertexNormals();
 TERRAIN=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));TERRAIN.receiveShadow=TERRAIN.castShadow=true;scene.add(TERRAIN);
}
// a road draped over the hills: Mulholland along the ridge, the fire roads to the Sign and the Observatory
function hillRoad(mpts,w,col){
 const pts=chaikin(mpts,3,false).map(W);const P=[],N=[],I=[];
 for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
  for(const s of [-1,1]){const x=pts[i][0]-dz*s*w/2,z=pts[i][1]+dx*s*w/2;P.push(x,hAt(x,z)+.5,z);N.push(0,1,0);}
  if(i)I.push((i-1)*2,(i-1)*2+1,i*2,(i-1)*2+1,i*2+1,i*2);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);
 const m=new THREE.Mesh(g,flatMat(col,{side:THREE.DoubleSide}));m.receiveShadow=true;scene.add(m);
}
function hillScrub(){
 for(let i=0;i<6000;i++){const mx=rr(-200,2200),my=rr(-420,300),m={x:mx,y:my};const d=hillY(mx)-my;if(d<8||!landAt(m))continue;if(Math.hypot(mx-PLACES['la-hollywoodsign'][0],(my-PLACES['la-hollywoodsign'][1])*1.8)<70)continue;if(fbm(mx/70+40,my/70)<.45&&rnd()<.7)continue;
  const p=W([mx,my]),h=hAt(p[0],p[1]);if(h<2)continue;if(occ(p[0],p[1])&&rnd()<.7)continue;tree(p[0],p[1],rr(.45,.8),h-1,pick(['#6f7f45','#7a8a4c','#5f7040','#8a8f52','#4f6a3a']));}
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
// ---------- the city's other landmarks ----------
// the buildings that make the skyline read as LA without being places you can go
function buildIcons(){
 const place=(mp,fn,fw=30,fd=30,ang=0)=>{const p=W(mp);rectTake(p[0],p[1],fw,fd,ang);fn(p[0],p[1]);};
 // Downtown: the Wilshire Grand's sail, the round US Bank Tower with its glass crown, City Hall's stepped white tower,
 // and the steel petals of Disney Hall
 place([1770,640],(x,z)=>{obox(wallMat('glass','#cfe2ee'),flatMat('#dfe6ea'),x,0,z,26,236,22,-.3);
  const s=new THREE.Shape();s.moveTo(-13,0);s.quadraticCurveTo(0,4,13,0);s.lineTo(13,30);s.quadraticCurveTo(4,22,-13,8);addGeo(wallMat('glass','#e8f2f6'),new THREE.ExtrudeGeometry(s,{depth:20,bevelEnabled:false}).translate(0,0,-10),M4(x,236,z,-.3));
  addGeo(flatMat('#d8dde4',{metalness:.6}),GEO.cyl8,M4(x+6,276,z,0,.7,26,.7));if(NIGHT)addGeo(glow('#3fe6ff',2.4),GEO.boxg,M4(x,250,z,-.3,26.4,1.6,22.4));},32,28,-.3);
 place([1812,590],(x,z)=>{addGeo(wallMat('glass','#d8dde0'),new THREE.CylinderGeometry(15,16,220,24),M4(x,110,z));addGeo(wallMat('glass','#e2e6e8'),new THREE.CylinderGeometry(12,15,12,24),M4(x,226,z));addGeo(NIGHT?glow('#9fe0ff',2.2):flatMat('#eef4f6'),new THREE.CylinderGeometry(9,12,8,24),M4(x,236,z));},34,34);
 place([1872,616],(x,z)=>{obox(wallMat('plain','#f4f0e6'),flatMat('#e6dfd2'),x,0,z,46,22,30,-.3);obox(wallMat('plain','#f4f0e6'),flatMat('#e6dfd2'),x,22,z,20,70,20,-.3);for(let i=0;i<4;i++)obox(flatMat('#f4f0e6'),flatMat('#ece6da'),x,92+i*5,z,18-i*3.6,5,18-i*3.6,-.3);addGeo(flatMat('#e6dfd2'),GEO.hip,M4(x,112,z,-.3,8,10,8));},50,34,-.3);
 place([1840,548],(x,z)=>{const mat=flatMat('#e4e6ea',{metalness:.3,roughness:.35});for(let i=0;i<6;i++){const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(rr(6,12),rr(12,20),rr(-4,4),rr(24,34));s.lineTo(-6,rr(16,26));s.quadraticCurveTo(-4,8,0,0);
  addGeo(mat,new THREE.ExtrudeGeometry(s,{depth:rr(10,18),bevelEnabled:true,bevelSize:2,bevelThickness:2,curveSegments:10}),M4(x+rr(-16,16),0,z+rr(-10,10),rr(0,6)));}},44,34);
 // the downtown towers round them
 for(const [mx,my,h] of [[1700,600,150],[1730,700,120],[1800,700,170],[1690,660,96],[1860,680,110],[1750,560,130],[1700,760,88]])place([mx,my],(x,z)=>tower(x,z,24,22,-.63,'downtown',{h}),28,26,-.63);
 // Capitol Records by the 101: the stack of records with its needle on top
 place([1452,298],(x,z)=>{for(let i=0;i<13;i++){addGeo(wallMat('glass','#e6ecef'),new THREE.CylinderGeometry(11,11,4.4,32),M4(x,2.2+i*5,z));addGeo(flatMat('#f4f4f2'),new THREE.CylinderGeometry(13,13,.6,32),M4(x,4.6+i*5,z));}
  addGeo(flatMat('#d8d8d8'),GEO.cyl8,M4(x,78,z,0,.5,24,.5));if(NIGHT)addGeo(glow('#ff3b3b',3),GEO.sphere,M4(x,90,z,0,1.4,1.4,1.4));},28,28);
 // the Beverly Hills Hotel: pink, green-striped, in its own gardens off Sunset
 place([720,300],(x,z)=>{obox(wallMat('plain','#f6b8c0'),flatMat('#e6dccb'),x,0,z,54,14,18,0);obox(wallMat('plain','#f6b8c0'),flatMat('#e6dccb'),x,14,z,20,10,14,0);
  obox(flatMat('#2f7a4a'),null,x,6,z+9.2,54,1.4,.4,0);for(const u of [-30,30,-20,20])palm(x+u,z+16,1.5);},66,40);
 // the Getty on its hilltop above Brentwood: white travertine pavilions and a round hall
 {const p=W([500,96]),y=hAt(p[0],p[1]);for(const [u,v,w,d,h] of [[0,0,40,26,10],[-34,10,26,20,8],[30,14,24,22,9],[8,-22,30,16,7]])obox(wallMat('plain','#f2eee4'),flatMat('#ece8de'),p[0]+u,y-4,p[1]+v,w,h+4,d,0);addGeo(wallMat('plain','#f2eee4'),new THREE.CylinderGeometry(12,12,14,32),M4(p[0]-10,y+3,p[1]+18));}
 // the Hollywood Bowl's white shell in its canyon
 {const p=W([1296,206]),y=hAt(p[0],p[1]);for(let i=0;i<5;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(16-i*2.4,1.4,6,32,Math.PI),flatMat('#fbfbf8'));r.position.set(p[0],y,p[1]-i*2);scene.add(r);}
  for(let i=0;i<6;i++)addGeo(flatMat('#d8cfbc'),new THREE.CylinderGeometry(22+i*7,22+i*7,1,32,1,false,-.9,1.8),M4(p[0],y-1+i*1.6,p[1]+4));}
 // the Forum in Inglewood: a round colonnade, now a concert hall
 place([1010,930],(x,z)=>{addGeo(wallMat('plain','#f2e8e0'),new THREE.CylinderGeometry(30,30,12,40),M4(x,6,z));for(let i=0;i<32;i++){const a=i/32*Math.PI*2;addGeo(WHITE,GEO.cyl8,M4(x+Math.cos(a)*32,7,z+Math.sin(a)*32,0,1,14,1));}addGeo(flatMat('#e8e4dc'),new THREE.CylinderGeometry(33,33,1.4,40),M4(x,14,z));},70,70);
 // little white footbridges over the Venice canals
 for(let i=0;i<4;i++){const c=CANALS[i%3];const p=W([c[0][0]+30+i*20,c[0][1]+3]);const a=new THREE.Mesh(new THREE.TorusGeometry(4,.5,6,16,Math.PI),WHITE);a.position.set(p[0],.2,p[1]);a.rotation.y=YAW+Math.PI/2;scene.add(a);}
 // LA's lifeguard towers on the sand: pale blue huts on stilts, each with its ramp
 for(let i=0,y=-80;y<1300;y+=86,i++){if(y>770&&y<870)continue;const mx=coastX(y)+BEACH_W*.32,p=W([mx,y]);
  for(const [u,v] of [[-2,-2],[2,-2],[-2,2],[2,2]])addGeo(WHITE,GEO.cyl8,M4(p[0]+u,2.5,p[1]+v,0,.25,5,.25));
  obox(flatMat('#9fd0e8'),flatMat('#f4f4f2'),p[0],5,p[1],6.4,4,6.4,YAW);addGeo(flatMat('#f4f4f2'),GEO.boxg,M4(p[0]+6*Math.sin(YAW),2.6,p[1]+6*Math.cos(YAW),YAW,1.6,.3,8));}
 // the oil derricks still nodding in the Baldwin Hills
 for(let i=0;i<8;i++){const p=W([rr(1220,1340),rr(830,880)]);if(occ(p[0],p[1]))continue;rectTake(p[0],p[1],8,8,0);addGeo(flatMat('#3a3a3a'),GEO.boxg,M4(p[0],3,p[1],rr(0,3),1,6,1));addGeo(flatMat('#d8a23a'),GEO.boxg,M4(p[0],6.4,p[1],rr(0,3),9,1,1));}
}
function buildBeach(){
 // umbrellas and towels on the sand, thicker by the pier and Venice
 for(let i=0;i<520;i++){const my=rr(-120,1300),mx=coastX(my)+rr(5,BEACH_W-6),m={x:mx,y:my};if(!landAt(m)||my>770&&my<870)continue;const w=W([mx,my]);if(occ(w[0],w[1])&&rnd()<.6)continue;
  if(Math.abs(my-400)>200&&Math.abs(my-620)>160&&rnd()<.5)continue;
  addGeo(flatMat(pick(['#ff5fa8','#ffd56b','#1fb8b0','#ffffff','#3fe6ff','#ff7a2f','#e8304a'])),new THREE.ConeGeometry(3.2,1.2,8),M4(w[0],4.2,w[1]));addGeo(WHITE,GEO.cyl8,M4(w[0],2.1,w[1],0,.2,4.2,.2));
  if(rnd()<.5)addGeo(flatMat(pick(['#ff5fa8','#ffd56b','#3a6ad8','#f4f4f4'])),GEO.boxg,M4(w[0]+2,.2,w[1]+2,YAW,2.2,.2,4.6));}
 // volleyball nets on the sand at Santa Monica
 for(let y=200;y<540;y+=26){const p=W([coastX(y)+BEACH_W*.55,y]);addGeo(flatMat('#f4f4f2'),GEO.boxg,M4(p[0],2.2,p[1],YAW+Math.PI/2,.2,1.6,9));for(const s of [-4.5,4.5])addGeo(flatMat('#d8d8d8'),GEO.cyl8,M4(p[0]+s*Math.cos(YAW),1.6,p[1]-s*Math.sin(YAW),0,.2,3.2,.2));}
 // the tall skinny palms: along the PCH, Ocean Avenue, Sunset through Beverly Hills, Santa Monica Boulevard
 for(const name of ['pch','sunset','santamonica','wilshire','venice','hollywood']){const r=roads.find(q=>q.name===name);if(!r)continue;
  for(let i=0;i<r.pts.length-1;i++){const [x,z]=r.pts[i],[x2,z2]=r.pts[i+1],dx=x2-x,dz=z2-z,L=Math.hypot(dx,dz)||1;
   for(let t=0;t<L;t+=name==='pch'||name==='sunset'?14:22){if(rnd()<.4)continue;const px=x+dx/L*t,pz=z+dz/L*t;const zz=zoneOf(gm(px,pz));if(zz==='downtown'||zz==='hills')continue;
    for(const s of [-1,1]){const qx=px-dz/L*s*(r.w/2+3.5),qz=pz+dx/L*s*(r.w/2+3.5);if(!occ(qx,qz)||rnd()<.4)palm(qx,qz,rr(1.35,1.65));}}}}
 // the palm line along the top of the sand
 for(let i=0;i<300;i++){const my=rr(-120,1300),mx=coastX(my)+BEACH_W+rr(2,6),w=W([mx,my]);if(my>760&&my<880)continue;if(rnd()<.5)palm(w[0],w[1],rr(1.3,1.6));}
 // jacarandas and shade trees in the residential grids
 for(const s of streetPieces){if(!['beverly','venice','south','santamonica'].includes(s.d))continue;for(let i=0;i<s.pts.length;i+=5){if(rnd()<.55)continue;const [x,z]=s.pts[i];const px=x+rr(-8,8),pz=z+rr(-8,8);if(!occ(px,pz))tree(px,pz,rr(.7,1));}}
}
function buildWaterLife(){
 const g=groundCanvas.getContext('2d');
 const canoe=(x,z,ry,s=1)=>addGeo(WHITE,new THREE.CapsuleGeometry(1.4,7,3,6).rotateX(Math.PI/2).scale(1,.45,1),M4(x,.4,z,ry,s,s,s));
 const wake=(x,z,ry,len)=>{g.save();g.translate(cx(x),cz(z));g.rotate(-ry);g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1.1*cs;g.beginPath();g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,-len*.25*cs);g.moveTo(-len*.1*cs,0);g.lineTo(-len*cs,len*.25*cs);g.stroke();g.restore();};
 // sailboats out on the bay and a few motorboats
 for(let i=0;i<34;i++){const my=rr(-100,1300),mx=coastX(my)-rr(40,420),m={x:mx,y:my};if(!isWater(m,30)||!inFrame(m,40))continue;const p=W([mx,my]),ry=rnd()*6;
  if(rnd()<.6){canoe(p[0],p[1],ry,1.2);const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(7,0);sail.lineTo(0,16);addGeo(flatMat('#fdfcf7',{side:THREE.DoubleSide}),new THREE.ShapeGeometry(sail),M4(p[0],1.2,p[1],ry));}
  else if(rnd()<.4){addGeo(flatMat(pick(['#ffffff','#f4f4f2','#2f6fb0'])),new THREE.CapsuleGeometry(1.8,8,4,8).rotateX(Math.PI/2).scale(1,.5,1),M4(p[0],.6,p[1],ry+Math.PI/2));wake(p[0],p[1],ry,40);}}
 // the marina: rows of boats tied up along the docks
 for(let i=0;i<500;i++){const mx=rr(coastX(800)-20,coastX(800)+200),my=rr(720,870),m={x:mx,y:my};if(!inPoly(m,MARINA))continue;if(!isWater(m,3)||isWater(m,14)&&rnd()<.8)continue;const p=W([mx,my]);canoe(p[0],p[1],YAW+Math.PI/2+rr(-.1,.1),rr(.8,1.2));}
 // surfers sitting out past the break
 for(let i=0;i<60;i++){const my=rr(-100,1300),mx=coastX(my)-rr(14,40);if(my>760&&my<880)continue;const p=W([mx,my]);addGeo(flatMat(pick(['#f4f4f2','#ffd56b','#ff7a5c','#3fe6ff'])),GEO.boxg,M4(p[0],.3,p[1],rnd()*3,1.2,.3,5));addGeo(flatMat('#1b1b22'),GEO.sphere,M4(p[0],1.2,p[1],0,.6,.9,.6));}
 // a container ship heading for San Pedro, far out
 {const p=W([-40,1120]),a=YAW+.3;addGeo(flatMat('#2b3a55'),GEO.boxg,M4(p[0],1,p[1],a,110,6,20));for(let i=0;i<9;i++)addGeo(flatMat(pick(['#c8402f','#2f6fb0','#e8a02f','#3f8f6a','#e8e4dc'])),GEO.boxg,M4(p[0]+Math.cos(a)*(-40+i*10),6,p[1]-Math.sin(a)*(-40+i*10),a,9,5,18));addGeo(WHITE,GEO.boxg,M4(p[0]+Math.cos(a)*48,10,p[1]-Math.sin(a)*48,a,10,12,18));}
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


// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){window.META=carSheet();window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 paintGround();
 landmark('la-smpier',1,1,buildPier,{noPlot:true,s:1.1,ry:YAW*.2});
 landmark('la-venice',70,90,buildVenice,{surface:'#efe2c0',s:1.0,ry:-.32});
 landmark('la-erewhon',40,46,buildErewhon,{surface:'#d8d2c6',s:1.0});
 landmark('la-creatorhouse',50,40,buildCreatorHouse,{s:1.05,hill:true});
 landmark('la-runyon',14,20,buildRunyon,{s:1.5,hill:'centre',noPlot:true});
 landmark('la-hollywoodsign',50,8,buildSign,{s:1.9,hill:'centre',noPlot:true});
 landmark('la-griffith',58,34,buildGriffith,{s:1.5,hill:true});
 landmark('la-comedystore',30,24,buildComedyStore,{surface:'#d8d2c8',s:1.2});
 landmark('la-rodeo',36,66,buildRodeo,{surface:'#e8e0d0',s:1.0,ry:-.18});
 landmark('la-walkoffame',72,24,buildWalk,{surface:'#d6ccbc',s:1.1});
 landmark('la-pinks',22,22,buildPinks,{surface:'#e0d8cc',s:1.2});
 landmark('la-melrose',70,20,buildMelrose,{surface:'#e0d8cc',s:1.05});
 landmark('la-paramount',78,62,buildParamount,{surface:'#d8d2c4',s:1.0});
 landmark('la-thegrove',68,48,buildGrove,{surface:'#e6dccb',s:1.0});
 landmark('la-koreatown',64,22,buildKtown,{surface:'#d8d2c8',s:1.05});
 landmark('la-cryptoarena',90,94,buildCryptoArena,{surface:'#d8d2c8',s:.9});
 landmark('la-artsdistrict',40,40,buildArts,{surface:'#cfc8bc',s:1.1,ry:-.63});
 landmark('la-sofi',150,110,buildSofi,{surface:'#d8d4cc',s:.85});
 landmark('la-lax',100,64,buildLAX,{surface:'#c9c6be',s:1.0});
 landmark('club',30,26,buildAvalon,{surface:'#d8d2c8',s:1.15});
 landmark('events',50,40,buildYTTheater,{surface:'#d0cbc0',s:.95});
 landmark('home',30,24,buildApartment,{surface:'#d8d2c6',s:1.2});
 mainRoads();districtStreets();finishStreets();
 initOcc();
 buildTerrain();
 paintRoads();paintCoast();paintPlots();
 // Mulholland along the ridge, the fire road up to the Sign, the road to the Observatory and the Runyon trail
 hillRoad([[300,-40],[480,-20],[620,40],[760,70],[900,60],[1040,70],[1180,10],[1300,40],[1440,60],[1560,40],[1700,30]],7,'#8a8880');
 hillRoad([[1150,190],[1170,150],[1140,120],[1180,96],[1200,60]],4,'#b8a07a');
 hillRoad([[1640,240],[1620,200],[1600,170],[1580,150]],7,'#8a8880');
 hillRoad([[1040,236],[1060,200],[1030,170],[1070,140],[1050,110]],4,'#c8ad86');
 hillRoad([[860,220],[870,180],[880,140]],6,'#8a8880');
 buildBridges();buildIcons();buildCity();hillScrub();buildBeach();buildWaterLife();streetLights();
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
 // planes take off west over the sea from LAX's north runway
 meta.runway=[[760,1018],[Math.round(coastX(1018)+BEACH_W+40),1018]];
 // water routes for boats: across the bay, and out of the Marina
 meta.boats=[[[60,300],[180,700]],[[120,900],[360,1100]],[[-40,500],[140,180]],[[coastX(808)-40,808],[180,860]]];
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
