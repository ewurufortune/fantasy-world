// Streamer Life's São Paulo map. Builds the city in three.js, renders it from its own 3/4 camera and writes the image
// plus metadata (pin boxes, traffic loops, the runway) the app overlays its animations on.
// São Paulo has no coast: the Tietê river and its Marginal expressways run across the top, with the Anhembi sambadrome,
// Expo Center Norte and, far out, Guarulhos airport beyond it. The Pinheiros river and its Marginal come down the left
// past the Ponte Estaiada. In between is the concrete sea: Centro's old towers round the cathedral, the Edifício Itália
// and Copan; Avenida Paulista on its ridge with MASP's red frame and its antennas; Barra Funda and Pompeia with D-Edge
// and Allianz Parque; Pacaembu; Vila Madalena and Pinheiros; the glass of Faria Lima; Parque Ibirapuera; Interlagos down
// south by the Guarapiranga; and the brick roofs and blue water tanks of the Zona Leste filling the east.
// ?debug=1 renders straight down, to check the layout.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {TTFLoader} from 'three/addons/loaders/TTFLoader.js';
import {Font} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const Q=new URLSearchParams(location.search);
const SCALE=+(Q.get('scale')||1), AO=Q.get('ao')!=='0';
const NIGHT=false;// Streamer Life's maps are day only
const MW=2000,MH=1200;
// Where each place's building stands, in map units (strategy/stream-cities/sl_saopaulo.js uses the same ids).
export const PLACES={
 'sp-anhembi':[860,92],'sp-expo':[1170,84],'sp-gru':[1840,74],
 'sp-dedge':[800,272],'sp-allianz':[590,300],'sp-pacaembu':[955,392],'sp-25marco':[1300,262],'sp-mercadao':[1418,338],
 'sp-italia':[1170,380],'sp-estadao':[1060,500],'sp-liberdade':[1330,500],'sp-masp':[1150,646],'sp-paulista':[1360,712],
 'sp-batman':[700,540],'sp-studio':[560,680],'sp-farialima':[740,830],'sp-ibirapuera':[1090,890],'sp-interlagos':[860,1080],
 home:[1262,800],
};
// Landmarks that make the skyline read as São Paulo but aren't places you go.
const DECOR={banespa:[1268,330],copan:[1080,330],se:[1250,440],arena:[1880,560],ponte:[600,985]};

// ---------- random ----------
let seed=20261129;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---------- camera and the map<->ground mapping ----------
const YAW=-30*Math.PI/180, ELEV=46*Math.PI/180;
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
// map-space angle -> world rotation.y for something whose local x runs along that map direction
function mapRy(mx,my,dx,dy){const a=m2w(mx,my),b=m2w(mx+dx,my+dy);return -Math.atan2(b.z-a.z,b.x-a.x);}

// ---------- geography, in map space ----------
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function lineDist(m,pts){let d=1e9;for(let i=0;i<pts.length-1;i++)d=Math.min(d,segDist(m.x,m.y,...pts[i],...pts[i+1]));return d;}
function chaikin(pts,n=3,closed=true){let p=pts;for(let k=0;k<n;k++){const o=[];const L=p.length;for(let i=0;i<(closed?L:L-1);i++){const a=p[i],b=p[(i+1)%L];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}if(!closed){o.unshift(p[0]);o.push(p[L-1]);}p=o;}return p;}
const wob=(pts,amp=5)=>pts.map(([x,y],i)=>[x+amp*Math.sin(i*1.7+x/37),y+amp*Math.cos(i*1.3+y/29)]);
const ell=(x,y,rx,ry,n=40,rot=0)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;const u=Math.cos(a)*rx*(1+.06*Math.sin(a*3)),v=Math.sin(a)*ry*(1+.05*Math.cos(a*2));return [x+u*Math.cos(rot)-v*Math.sin(rot),y+u*Math.sin(rot)+v*Math.cos(rot)];});
// the rivers: the Tietê across the top, the Pinheiros down the left, the narrow Tamanduateí past the Mercadão
const TIETE=chaikin([[-300,150],[100,156],[360,170],[620,184],[880,178],[1120,166],[1380,152],[1640,160],[1900,184],[2300,206]],3,false);
const TIETE_W=18;
const PINHEIROS=chaikin([[150,158],[205,290],[262,420],[330,560],[410,700],[490,840],[566,980],[640,1110],[700,1300]],3,false);
const PINH_W=14;
const TAMANDUATEI=chaikin([[1520,168],[1484,262],[1470,380],[1488,520],[1530,700],[1580,880],[1640,1060],[1700,1300]],3,false);
const TAMA_W=7;
// the Guarapiranga reservoir down in the south-west corner, west of the Pinheiros
const GUARA=chaikin(wob([[-200,1010],[40,990],[200,1012],[330,1060],[420,1130],[440,1220],[400,1320],[-200,1320]],8),3);
// Ibirapuera: the park's outline (its lake is part of the landmark)
const IBIRA=chaikin([[960,800],[1080,780],[1210,812],[1260,880],[1230,960],[1110,990],[990,968],[930,900]],2);
function riverAt(m){return lineDist(m,TIETE)<TIETE_W/2||lineDist(m,PINHEIROS)<PINH_W/2||lineDist(m,TAMANDUATEI)<TAMA_W/2;}
function landAt(m){
 if(riverAt(m)||inPoly(m,GUARA))return null;
 return 'main';
}
const isWater=(m,pad=0)=>!landAt(m)||(pad>0&&[[pad,0],[-pad,0],[0,pad],[0,-pad]].some(([dx,dy])=>!landAt({x:m.x+dx,y:m.y+dy})));
// the y of a river polyline at map x (for "which side am I on")
function riverY(pts,x){let best=pts[0][1],bd=1e9;for(const p of pts){const d=Math.abs(p[0]-x);if(d<bd){bd=d;best=p[1];}}return best;}
function riverX(pts,y){let best=pts[0][0],bd=1e9;for(const p of pts){const d=Math.abs(p[1]-y);if(d<bd){bd=d;best=p[0];}}return best;}
// Avenida Paulista's line along the ridge
const PAULISTA=[[960,548],[1080,590],[1200,626],[1330,668],[1460,712],[1560,748]];
const FARIALIMA=[[470,560],[560,690],[640,790],[740,900],[860,980]];
// Districts
function zoneOf(m){
 if(!landAt(m))return 'water';
 const north=m.y<riverY(TIETE,m.x)-TIETE_W/2;
 if(north){if(m.x>1640&&m.y<150)return 'airport';return m.x>1300?'santana':'northind';}
 if(m.x<riverX(PINHEIROS,m.y))return m.y>900?'south':'morumbi';
 if(inPoly(m,IBIRA))return 'park';
 if(m.y>1000&&m.x<1100&&m.x>720)return 'interlagos';
 const dc=Math.hypot(m.x-1220,(m.y-390)*1.2);
 if(dc<170)return 'centro';
 const dp=lineDist(m,PAULISTA);
 if(dp<46&&m.x<1580)return 'paulista';
 if(lineDist(m,FARIALIMA)<70)return 'farialima';
 if(m.x>riverX(TAMANDUATEI,m.y)+20)return m.y<600?'mooca':'zonaleste';
 if(m.y<380&&m.x<1080)return 'barrafunda';
 if(m.y>m.x*.36+260&&m.x<1060&&m.y<1000&&m.x>600)return 'vilamariana';
 if(m.x<900)return 'pinheiros';
 if(m.y<620)return 'bela';
 if(m.y<840)return 'jardins';
 return 'southmid';
}
// the streets each district gets: angle (deg), pitch along and across, how much the streets wander, how many stretches drop out
const DIST={
 northind:{ang:2,sp:[70,56],warp:3,gaps:.18,c:[800,100]},
 santana:{ang:-4,sp:[54,46],warp:4,gaps:.14,c:[1500,90]},
 morumbi:{ang:-14,sp:[74,64],warp:20,gaps:.28,c:[150,600]},
 south:{ang:8,sp:[66,56],warp:10,gaps:.22,c:[300,980]},
 centro:{ang:-12,sp:[44,40],warp:6,gaps:.08,c:[1220,390]},
 paulista:{ang:18,sp:[56,46],warp:0,gaps:.1,c:[1250,650]},
 farialima:{ang:-34,sp:[62,54],warp:0,gaps:.12,c:[640,780]},
 barrafunda:{ang:4,sp:[60,50],warp:2,gaps:.12,c:[800,300]},
 pinheiros:{ang:-30,sp:[52,44],warp:5,gaps:.12,c:[650,600]},
 bela:{ang:-10,sp:[48,42],warp:4,gaps:.1,c:[1100,500]},
 jardins:{ang:18,sp:[58,48],warp:0,gaps:.1,c:[1300,780]},
 vilamariana:{ang:24,sp:[56,48],warp:3,gaps:.12,c:[900,820]},
 southmid:{ang:10,sp:[60,52],warp:6,gaps:.16,c:[1400,960]},
 interlagos:{ang:-6,sp:[66,56],warp:12,gaps:.24,c:[900,1080]},
 mooca:{ang:0,sp:[48,40],warp:3,gaps:.1,c:[1700,400]},
 zonaleste:{ang:6,sp:[44,36],warp:8,gaps:.1,c:[1780,840]},
};
const STREET_GROUP={airport:'santana'};
// ---------- three setup ----------
const DEBUG=Q.get('debug')==='1';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color('#b9d7e6');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
// a clear highland morning: soft blue sky light, warm sun from the north-east (it's the southern hemisphere)
const hemi=new THREE.HemisphereLight('#dcecff','#e6d8bf',0.7);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff1d8',3.0);
sun.position.set(1000,2000,900);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);
scene.add(sun);

// ---------- textures and materials ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;
function windowTex(kind){
 return canvasTex(512,512,(g,w,h)=>{
  const s=w/TILE;
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#cfe6f0');gr.addColorStop(.55,'#6f9db8');gr.addColorStop(1,'#46708c');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);
    g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else if(kind==='strip'){// modernist slab: continuous ribbon windows between concrete bands
    g.fillStyle='#f6f3ee';g.fillRect(x,y,s,s);
    const gr=g.createLinearGradient(x,y+s*.28,x,y+s*.74);gr.addColorStop(0,'#a9c6d6');gr.addColorStop(1,'#4f6f86');
    g.fillStyle=gr;g.fillRect(x,y+s*.3,s,s*.42);
    g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x+s*.48,y+s*.3,s*.03,s*.42);
    g.fillStyle='rgba(0,0,0,.14)';g.fillRect(x,y+s*.72,s,s*.04);
   }else if(kind==='brick'){// Zona Leste: bare brick, a small window with a white frame, a grey slab line
    g.fillStyle='#ffffff';g.fillRect(x,y,s,s);
    g.fillStyle='rgba(0,0,0,.18)';for(let r=0;r<8;r++)for(let c=0;c<4;c++)g.fillRect(x+((r%2)*s/8)+c*s/4,y+r*s/8,s/4-2,s/8-2);
    g.fillStyle='#eae6de';g.fillRect(x+s*.28,y+s*.26,s*.44,s*.4);
    g.fillStyle='#5d7a90';g.fillRect(x+s*.32,y+s*.3,s*.36,s*.32);
    g.fillStyle='rgba(120,120,120,.55)';g.fillRect(x,y+s*.9,s,s*.08);
   }else if(kind==='louvre'){// Centro's older towers: tall windows in stone, a cornice line every floor
    g.fillStyle='#fbf8f2';g.fillRect(x,y,s,s);
    g.fillStyle='rgba(0,0,0,.14)';g.fillRect(x+s*.16,y+s*.18,s*.68,s*.6);
    const gr=g.createLinearGradient(x,y+s*.2,x,y+s*.78);gr.addColorStop(0,'#a8c4d2');gr.addColorStop(1,'#4c6a80');
    g.fillStyle=gr;g.fillRect(x+s*.2,y+s*.2,s*.6,s*.56);
    g.fillStyle='rgba(255,255,255,.8)';g.fillRect(x+s*.49,y+s*.2,s*.02,s*.56);
    g.fillStyle='rgba(0,0,0,.08)';g.fillRect(x,y+s*.9,s,s*.06);
   }else{
    g.fillStyle='#f4efe8';g.fillRect(x,y,s,s);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.6,y+s*.75);gr.addColorStop(0,'#b3cddc');gr.addColorStop(1,'#4e6b84');
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x+s*.18,y+s*.2,s*.64,s*.58);
    g.fillStyle=gr;g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);
    g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+s*.2,y+s*.72,s*.6,s*.06);
   }
  }
 });
}
const TEX={plain:windowTex('plain'),glass:windowTex('glass'),louvre:windowTex('louvre'),strip:windowTex('strip'),brick:windowTex('brick')};
// clay tile for the old houses' roofs
const CORR=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=10){const gr=g.createLinearGradient(x,0,x+10,0);gr.addColorStop(0,'rgba(0,0,0,.22)');gr.addColorStop(.5,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=gr;g.fillRect(x,0,10,h);}
 for(let y=0;y<h;y+=12){g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,y,w,2);}});
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.9,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=.25;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function rustMat(color){const k='r'+color;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),map:CORR,roughness:.8,metalness:.12});}
function glow(color,i=2){return new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:i*.45,roughness:.5});}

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
 const m=PLACES[id]||DECOR[id],w=m2w(m[0],m[1]+(opts.dy||0));
 const S=opts.s||1.5;hx*=S;hz*=S;const grp=new THREE.Group();build(grp);grp.scale.setScalar(S);grp.position.set(w.x,opts.y||0,w.z);if(opts.ry)grp.rotation.y=opts.ry;
 grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 scene.add(grp);
 const plot={x0:w.x-hx,x1:w.x+hx,z0:w.z-hz,z1:w.z+hz,id,surface:opts.surface||'#d9d3c7'};
 if(!opts.noPlot)plots.push(plot);LANDMARKS[id]={grp,plot,w,decor:!PLACES[id]};
}
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:5,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
// a name board: a dark plinth with the name in lettering on its face
function nameBoard(g,str,x,z,w,col='#ffffff',y=0,h=5.4,size=3.4,bg='#2a2730'){bx(g,flatMat(bg),x,y,z,w,h,1.4);text(g,str,size,flatMat(col),x,y+(h-size)/2,z+.75,0,.5,w-4);}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
const WHITE=flatMat('#f6f3ec'),CONCRETE=flatMat('#c9c6be'),RAWC=flatMat('#b9b6ae'),STONE=flatMat('#e6dcc8'),DARK=flatMat('#34313b'),GLASSD=flatMat('#4b6f8c',{roughness:.2,metalness:.4});
const MASP_RED='#d2232a',SP_YELLOW='#ffcc29',SP_GREEN='#1f9a57',KICK='#53fc18',PURPLE='#9146ff',CORAL='#ff6b5e',MINT='#2fd0c4';
const grass=()=>flatMat('#8cbf66');
const pool=()=>new THREE.MeshStandardMaterial({color:'#5cb8d6',roughness:.08,metalness:.1,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:.08});
// an LED screen
function screenMat(draw,w=256,h=128){const t=canvasTex(w,h,draw,false);return new THREE.MeshStandardMaterial({map:t,emissive:new THREE.Color('#ffffff'),emissiveMap:t,emissiveIntensity:.5,roughness:.4});}
function tree3(g,x,z,s=1,col){g.add(mesh(GEO.cyl8,flatMat('#7a5a3a'),x,3*s,z,.5*s,6*s,.5*s));g.add(mesh(new THREE.IcosahedronGeometry(1,1),flatMat(col||pick(['#4f8f3d','#5d9e45','#467f38']),{flatShading:true}),x,8*s,z,5*s,4.4*s,5*s));}
// ipê trees: the city's pink and yellow flowering trees
function ipe(g,x,z,s=1){tree3(g,x,z,s,pick(['#e86aa8','#f2c230','#e889b8','#f5d04a']));}
function antenna(g,x,z,h,y=0){const red=flatMat('#d23a2a'),wh=flatMat('#f4f2ee');const n=6;for(let i=0;i<n;i++)g.add(mesh(new THREE.CylinderGeometry(1.4-i*.18,1.6-i*.18,h/n,6),i%2?wh:red,x,y+h/n*(i+.5),z));g.add(mesh(GEO.sphere,glow('#ff4040',2),x,y+h+1,z,.8,.8,.8));}
function waterTank(g,x,y,z,s=1){g.add(mesh(GEO.cyl8,flatMat('#2c7fb8',{roughness:.5}),x,y+1.2*s,z,1.6*s,2.4*s,1.6*s));}

// Avenida Paulista: the FIESP pyramid with its LED face, the Conjunto Nacional slab, an antenna mast, the red bike lane
// and the street sign on the corner.
function buildPaulista(g){
 bx(g,flatMat('#d8d3c9'),0,0,0,150,.6,96);
 // the boulevard itself running through the plot: wide pavement, the red ciclovia in the middle
 bx(g,flatMat('#6a6c72'),0,.6,24,150,.3,22);bx(g,flatMat('#c43a33'),0,.9,24,150,.2,3.2);
 for(let i=-7;i<=7;i++)bx(g,flatMat('#f4f1ea'),i*10,.92,18,4,.1,.5);
 // FIESP: a dark glass trapezoid, wider at the base, its whole front a lit screen
 const tz=new THREE.Shape();tz.moveTo(-22,0);tz.lineTo(22,0);tz.lineTo(14,110);tz.lineTo(-14,110);tz.lineTo(-22,0);
 const fiesp=new THREE.ExtrudeGeometry(tz,{depth:26,bevelEnabled:false});fiesp.translate(0,0,-13);
 g.add(mesh(fiesp,flatMat('#2c3440',{roughness:.3,metalness:.4}),-34,.6,-14));
 const led=screenMat((c,w,h)=>{const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1f9a57');gr.addColorStop(.5,SP_YELLOW);gr.addColorStop(1,'#2b6fd8');c.fillStyle=gr;c.fillRect(0,0,w,h);c.fillStyle='rgba(0,0,0,.25)';for(let y=0;y<h;y+=6)c.fillRect(0,y,w,2);c.fillStyle='#fff';c.font='bold 46px sans-serif';c.textAlign='center';c.fillText('AO VIVO',w/2,h*.55);},128,512);
 const front=new THREE.Shape();front.moveTo(-21,1);front.lineTo(21,1);front.lineTo(13.3,108);front.lineTo(-13.3,108);front.lineTo(-21,1);
 const fg=new THREE.ShapeGeometry(front);{const uv=fg.attributes.uv,p=fg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(p.getX(i)+21)/42,p.getY(i)/110);}
 g.add(mesh(fg,led,-34,.6,-.8));
 // Conjunto Nacional: a long modernist slab on a podium, with its tower behind
 boxWin(g,'strip','#f2efe8','#e3ded4',30,.6,-4,62,14,30);
 boxWin(g,'strip','#eeebe4','#dcd7cc',36,14.6,-14,40,64,16);
 bx(g,flatMat('#ffffff'),36,78.6,-14,42,1.4,18);text(g,'CONJUNTO NACIONAL',2.8,flatMat('#1f3f8a'),36,79.4,-4.6,0,.5,38);
 antenna(g,50,-30,40,79);
 // trees in the pavement, the bus shelter, the corner sign
 for(const x of [-64,-48,6,64])tree3(g,x,38,.8);
 bx(g,flatMat('#1f6f9a'),-2,.6,36,10,4.6,3);bx(g,flatMat('#e8eef2'),-2,5.2,36,12,.4,4);
 g.add(mesh(GEO.cyl8,flatMat('#4a4d52'),62,6,40,.3,12,.3));bx(g,flatMat('#1f5ea8'),55,9.4,40,14,3,.3);
 nameBoard(g,'AVENIDA PAULISTA',0,46,62,'#ffffff',0,5.4,3.6,'#1f3f6a');
}
// MASP: the glass box held up off the ground by two enormous red frames, the open plaza underneath.
function buildMasp(g){
 bx(g,flatMat('#cfcac0'),0,0,0,120,.6,84);
 // the free span: polished concrete with a grid
 bx(g,flatMat('#bdb8ae'),0,.6,4,104,.2,56);
 for(let i=-5;i<=5;i++)bx(g,flatMat('#a9a59c'),i*10,.82,4,.3,.05,56);
 // the box: two floors of dark glass in a concrete frame, lifted 8 storeys off the plaza
 boxWin(g,'glass','#56708a','#c9c6be',0,22,0,90,16,40);
 bx(g,CONCRETE,0,21,0,92,1.4,42);bx(g,CONCRETE,0,38,0,92,1.6,42);
 // the red frames: two portal frames, pillars at each end, beams over the roof and under the floor
 const red=flatMat(MASP_RED,{roughness:.55});
 for(const z of [-22,22]){for(const x of [-47,47])bx(g,red,x,.6,z,5,40,5);bx(g,red,0,36.6,z,99,4.8,4.4);bx(g,red,0,18,z,99,3.6,4.4);}
 // the belvedere stairs down to the halls below the plaza, and the Sunday fair's stalls
 bx(g,flatMat('#9e9a92'),-30,.6,-34,30,1.2,10);
 for(let i=0;i<6;i++){const x=-38+i*14;bx(g,flatMat(pick(['#ffffff','#f2c230','#2f6fd8','#e04e2f'])),x,.8,12,6,3,5);bx(g,flatMat('#f6f3ec'),x,3.8,12,7,.3,6);}
 for(const x of [-56,56])tree3(g,x,36,.8);
 nameBoard(g,'MASP',0,40,26,'#ffffff',0,5.4,3.8,MASP_RED);
}
// Beco do Batman: the graffiti alley in Vila Madalena, every wall painted, little houses climbing the slope round it.
function buildBatman(g){
 bx(g,flatMat('#d9d1c2'),0,0,0,100,.6,80);
 const mural=(seedN,base)=>canvasTex(256,128,(c,w,h)=>{let s=seedN;const R=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);c.fillStyle=base;c.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){c.fillStyle=['#ff5fa8','#ffd23f','#3fe6ff','#7a5cff','#2ed47a','#ff7a2f','#14213d','#ffffff','#e63946'][Math.floor(R()*9)];c.beginPath();c.ellipse(R()*w,R()*h,10+R()*50,8+R()*34,R()*3,0,7);c.fill();}
  c.lineWidth=5;for(let i=0;i<6;i++){c.strokeStyle=['#14213d','#ffffff','#ff2e63'][i%3];c.beginPath();c.moveTo(R()*w,R()*h);c.bezierCurveTo(R()*w,R()*h,R()*w,R()*h,R()*w,R()*h);c.stroke();}
  c.fillStyle='rgba(0,0,0,.08)';c.fillRect(0,h-10,w,10);},false);
 // the alley runs diagonally across the plot, walls both sides
 const ang=.5;
 bx(g,flatMat('#8b8a86'),0,.6,0,16,.2,90);g.children.at(-1).rotation.y=ang;
 for(const side of [-1,1])for(let k=0;k<5;k++){const t=-36+k*18,h=rr(7,12);const px=Math.cos(ang)*side*11+Math.sin(ang)*t,pz=-Math.sin(ang)*side*11+Math.cos(ang)*t;
  const mats=new THREE.MeshStandardMaterial({map:mural(31+k*7+side*3,pick(['#f2efe6','#2b2d42','#ffd23f','#3fa7d6'])),roughness:.85});
  const wall=new THREE.Mesh(new THREE.BoxGeometry(2,h,17),[mats,mats,flatMat('#bdb6a8'),flatMat('#bdb6a8'),mats,mats]);wall.position.set(px,.6+h/2,pz);wall.rotation.y=ang;g.add(wall);
  // the house behind the wall
  const hx=Math.cos(ang)*side*22+Math.sin(ang)*t,hz=-Math.sin(ang)*side*22+Math.cos(ang)*t,hh=h+rr(2,8);
  const hm=new THREE.Mesh(new THREE.BoxGeometry(16,hh,15),wallMat('plain',pick(['#f6d7a7','#f2b8a0','#bfe3d0','#f8e9b0','#e7d3f0'])));hm.position.set(hx,.6+hh/2,hz);hm.rotation.y=ang;g.add(hm);
  const roof=new THREE.Mesh(GEO.hip,rustMat(pick(['#c8643c','#b9573a','#d27a4a'])));roof.position.set(hx,.6+hh,hz);roof.scale.set(17,4,16);roof.rotation.y=ang;g.add(roof);}
 for(const [x,z] of [[-40,-30],[40,30],[38,-34]])ipe(g,x,z,.8);
 nameBoard(g,'BECO DO BATMAN',-10,38,48,'#ffd23f');
}
// Parque Ibirapuera: Niemeyer's Oca dome, the long Marquise canopy, the Bienal pavilion, the auditorium's red tongue
// and the obelisk, all in the trees by the lake (the lake itself is painted on the ground).
function buildIbirapuera(g){
 bx(g,grass(),0,0,0,170,.4,120);
 const white=flatMat('#fbfaf6',{roughness:.6});
 // the Oca
 const oca=new THREE.Mesh(GEO.dome,white);oca.scale.set(16,10,16);oca.position.set(-52,.4,-30);g.add(oca);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.add(mesh(new THREE.CircleGeometry(1.6,12),flatMat('#3a3d44'),-52+Math.cos(a)*14.4,4.6,-30+Math.sin(a)*14.4,1,1,1,-a+Math.PI/2));}
 // the Marquise: a long thin flat canopy that wanders between the buildings on slim columns
 const mq=new THREE.Shape();mq.moveTo(-40,-6);mq.bezierCurveTo(-20,-14,0,-4,20,-10);mq.lineTo(48,-12);mq.lineTo(48,-2);mq.lineTo(22,0);mq.bezierCurveTo(4,6,-18,-4,-38,4);mq.lineTo(-40,-6);
 const mg=new THREE.ExtrudeGeometry(mq,{depth:1.4,bevelEnabled:false});mg.rotateX(-Math.PI/2);g.add(mesh(mg,white,0,7,-10));
 for(let i=0;i<14;i++){const x=-36+i*6.4,z=-10+Math.sin(i*.7)*3.2;g.add(mesh(GEO.cyl8,white,x,3.7,z+(-4),.35,6.6,.35));}
 // the Bienal: a long white box with its glass ribbon
 boxWin(g,'strip','#fbfaf6','#f1efe9',30,.4,-38,60,14,24);
 // the auditorium: a white wedge with the red canopy curling out of its side
 const wedge=new THREE.Shape();wedge.moveTo(0,0);wedge.lineTo(26,0);wedge.lineTo(0,18);wedge.lineTo(0,0);
 const wg=new THREE.ExtrudeGeometry(wedge,{depth:18,bevelEnabled:false});wg.translate(-13,0,-9);g.add(mesh(wg,white,60,.4,6));
 const tongue=new THREE.Mesh(new THREE.TorusGeometry(8,1.2,6,24,Math.PI*1.1),flatMat(MASP_RED));tongue.position.set(60,8,16);tongue.rotation.set(0,0,-.2);g.add(tongue);
 // the obelisk at the corner
 const ob=new THREE.Mesh(new THREE.CylinderGeometry(1.2,3.6,62,4),flatMat('#efe9dc'));ob.rotation.y=Math.PI/4;ob.position.set(76,31.4,-52);g.add(ob);
 g.add(mesh(new THREE.ConeGeometry(1.7,4,4),flatMat('#efe9dc'),76,64.4,-52,1,1,1,Math.PI/4));
 // trees: ipês among the green
 for(let i=0;i<40;i++){const x=rr(-80,80),z=rr(-55,55);if(Math.hypot(x+52,z+30)<20||(z>16&&z<52&&x>-46&&x<50)||(z<-24&&x>0&&x<62)||(Math.abs(z+10)<10&&Math.abs(x)<48)||(x>44&&z>-6&&z<24))continue;rnd()<.25?ipe(g,x,z,rr(.7,1)):tree3(g,x,z,rr(.7,1.05));}
 // the lake in front, with its fountain and the pedal boats
 const ls=new THREE.Shape();ls.moveTo(-40,0);ls.bezierCurveTo(-36,-14,-6,-16,10,-10);ls.bezierCurveTo(26,-16,46,-8,44,4);ls.bezierCurveTo(42,16,10,18,-6,12);ls.bezierCurveTo(-24,18,-44,12,-40,0);
 const lake=new THREE.Mesh(new THREE.ShapeGeometry(ls,24),pool());lake.rotation.x=-Math.PI/2;lake.position.set(0,.5,34);g.add(lake);
 const rim=new THREE.Mesh(new THREE.ShapeGeometry(ls,24),flatMat('#d9cfb4'));rim.rotation.x=-Math.PI/2;rim.scale.set(1.06,1.12,1);rim.position.set(0,.45,34);g.add(rim);
 g.add(mesh(GEO.cyl8,new THREE.MeshStandardMaterial({color:'#e8f8ff',transparent:true,opacity:.75}),4,3,34,.6,5,.6));
 for(const [x,z,c] of [[-22,30,'#ffffff'],[-16,38,'#ffcc29'],[22,32,'#ff6b5e']])bx(g,flatMat(c),x,.5,z,3,1.2,2.2);
 nameBoard(g,'PARQUE IBIRAPUERA',-20,60,64,'#ffffff',0,5.4,3.6,'#2e6b4f');
}
// The Mercadão: the 1930s market hall, its long arched roofs and stained-glass ends, the corner towers with their
// little domes.
function buildMercadao(g){
 bx(g,flatMat('#d5cdbd'),0,0,0,110,.6,80);
 const wall=wallMat('louvre','#e9d9b8');
 boxWin(g,'louvre','#e9d9b8','#d8c8a8',0,.6,0,84,14,54);
 // three barrel-vault roofs end to end
 for(let i=0;i<3;i++){const v=new THREE.Mesh(new THREE.CylinderGeometry(9,9,52,24,1,false,0,Math.PI),flatMat(i===1?'#7a9aa8':'#8ea6ae',{metalness:.3,roughness:.4}));v.rotation.x=Math.PI/2;v.rotation.z=Math.PI/2;v.rotation.y=Math.PI/2;v.position.set(-26+i*26,14.6,0);v.scale.set(1,1,.7);g.add(v);
  // the stained glass in the gable
  g.add(mesh(new THREE.CircleGeometry(8,24,0,Math.PI),screenMat((c,w,h)=>{const cols=['#d94f3d','#f2b705','#2f8ce0','#3fa36b','#7a5cff'];for(let y=0;y<h;y+=16)for(let x=0;x<w;x+=16){c.fillStyle=cols[(x/16+y/16+i)%5|0];c.fillRect(x,y,15,15);}},128,64),-26+i*26,14.6,27.1));}
 // corner towers
 for(const [x,z] of [[-44,-28],[44,-28],[-44,28],[44,28]]){boxWin(g,'louvre','#efe1c2','#d8c8a8',x,.6,z,9,24,9);g.add(mesh(GEO.dome,flatMat('#7a9aa8',{metalness:.3}),x,24.6,z,5,5,5));}
 // the fruit stalls out front
 for(let i=0;i<5;i++){const x=-28+i*14;bx(g,flatMat(pick(['#f2b705','#e04e2f','#3fa36b','#ff8a3d'])),x,.6,36,8,2.4,5);bx(g,flatMat('#f6f3ec'),x,4,36,9,.3,6);}
 nameBoard(g,'MERCADO MUNICIPAL',0,30.2,46,'#f2c230',8,4.6,3.2,'#5a3a24');
}
// Liberdade: the red torii over Rua Galvão Bueno, the suzuran lanterns on their red posts, the weekend fair.
function buildLiberdade(g){
 bx(g,flatMat('#cfc7ba'),0,0,0,110,.6,80);
 bx(g,flatMat('#6a6c72'),0,.6,0,110,.3,16);
 const red=flatMat('#c8102e',{roughness:.5});
 // the torii
 for(const x of [-14,14])g.add(mesh(GEO.cyl8,red,x,13,0,1.6,25,1.6));
 bx(g,red,0,22,0,40,2.4,3);bx(g,flatMat('#1b1a20'),0,25,0,46,2,3.6);bx(g,red,0,17,0,32,1.4,2);
 // lantern posts down the street: a red pole with three white globes
 for(let i=-4;i<=4;i++){if(i===0)continue;for(const z of [-10,10]){const x=i*12;g.add(mesh(GEO.cyl8,red,x,5,z,.4,10,.4));for(let k=0;k<3;k++){const a=k/3*Math.PI*2;g.add(mesh(GEO.sphere,flatMat('#fbf7ea',{emissive:new THREE.Color('#fff2cc'),emissiveIntensity:.2}),x+Math.cos(a)*1.4,9.6,z+Math.sin(a)*1.4,.9,1.1,.9));}}}
 // shops both sides, with signs
 for(const z of [-28,28])for(let i=0;i<5;i++){const x=-44+i*22,h=rr(9,18);boxWin(g,'plain',pick(['#f4efe6','#e9e2d6','#f2e4d0','#e2e8ea']),'#dcd6cc',x,.6,z,20,h,18);bx(g,flatMat(pick(['#c8102e','#1b1a20','#f2b705','#ffffff'])),x,4,z-Math.sign(z)*9.4,16,2.4,.4);}
 // the fair's white tents
 for(let i=0;i<4;i++){const x=-30+i*20;g.add(mesh(new THREE.ConeGeometry(5.4,2.6,4),flatMat('#fbfaf6'),x,5.6,-15,1,1,1,Math.PI/4));for(const sx of [-3.4,3.4])g.add(mesh(GEO.cyl8,flatMat('#cfd4d8'),x+sx,2.4,-15,.2,4.4,.2));}
 nameBoard(g,'LIBERDADE',0,40,34,'#ffffff',0,5.4,3.6,'#c8102e');
}
// Rua 25 de Março: the bargain street, shopfronts hung with banners, a canopy of stalls and umbrellas down the middle.
function build25(g){
 bx(g,flatMat('#cdc6b8'),0,0,0,110,.6,76);
 bx(g,flatMat('#7a7c80'),0,.6,0,110,.3,18);
 for(const z of [-24,24])for(let i=0;i<6;i++){const x=-46+i*18.4,h=rr(14,30);boxWin(g,'plain',pick(['#efe4cf','#e6e1d8','#f3d8c4','#dfe6e4','#f4ebd8']),'#d9d3c8',x,.6,z,17,h,24);
  for(let k=0;k<3;k++)bx(g,flatMat(pick(['#e63946','#2a9d8f','#f4a261','#e9c46a','#264653','#ff5fa8','#3a86ff'])),x,4+k*4.2,z-Math.sign(z)*12.4,15,3.4,.3);}
 // the stall canopy down the street
 for(let i=0;i<14;i++){const x=-50+i*7.6;const col=pick(['#e63946','#2a9d8f','#f4a261','#3a86ff','#ffbe0b','#ffffff']);g.add(mesh(new THREE.ConeGeometry(3.6,1.4,6),flatMat(col),x,5.2,rr(-3,3)));g.add(mesh(GEO.cyl8,flatMat('#ddd'),x,2.4,0,.15,4.6,.15));bx(g,flatMat(pick(['#f2e9d8','#e9e2d6'])),x,.9,0,4,1.6,3);}
 nameBoard(g,'RUA 25 DE MARÇO',0,38,46,'#ffcc29',0,5.4,3.4,'#1d3557');
}
// Allianz Parque: the stadium's wavy white skin, the green pitch, the canopy roof and the Palmeiras green on the stands.
function buildAllianz(g){
 bx(g,flatMat('#d6d0c4'),0,0,0,150,.6,120);
 const R=52;
 // the skin: a ring of white louvres that ripple in height
 const skinPts=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI*2;skinPts.push(a);}
 for(let i=0;i<48;i++){const a=skinPts[i],a2=skinPts[i+1],am=(a+a2)/2,h=24+3*Math.sin(am*6);const x=Math.cos(am)*R*1.25,z=Math.sin(am)*R;
  const seg=Math.hypot(Math.cos(a2)*R*1.25-Math.cos(a)*R*1.25,Math.sin(a2)*R-Math.sin(a)*R);
  const o=mesh(GEO.boxg,flatMat(i%2?'#f6f6f2':'#e9ebea',{roughness:.5}),x,.6+h/2,z,seg+.4,h,1.6);o.rotation.y=-Math.atan2(Math.sin(a2)*R-Math.sin(a)*R,Math.cos(a2)*R*1.25-Math.cos(a)*R*1.25);g.add(o);}
 // the bowl inside and the pitch
 const pitch=new THREE.Mesh(new THREE.BoxGeometry(68,.6,44),new THREE.MeshStandardMaterial({map:canvasTex(256,160,(c,w,h)=>{for(let x=0;x<w;x+=20){c.fillStyle=(x/20)%2?'#3e9a48':'#46a650';c.fillRect(x,0,20,h);}c.strokeStyle='#f4f4ee';c.lineWidth=2;c.strokeRect(6,6,w-12,h-12);c.beginPath();c.moveTo(w/2,6);c.lineTo(w/2,h-6);c.stroke();c.beginPath();c.arc(w/2,h/2,18,0,7);c.stroke();c.strokeRect(6,h/2-30,30,60);c.strokeRect(w-36,h/2-30,30,60);},false),roughness:.9}));pitch.position.set(0,1.2,0);g.add(pitch);
 for(let r=0;r<4;r++){const t=new THREE.Mesh(new THREE.CylinderGeometry(R*1.25-6-r*3.4,R*1.25-4-r*3.4,3,48,1,true),flatMat(r%2?'#1f7a43':'#26904f',{side:THREE.DoubleSide}));t.scale.set(1,1,R/(R*1.25));t.position.y=4+r*4;g.add(t);}
 // the roof canopy over the stands
 const ring=new THREE.Mesh(new THREE.RingGeometry(R*1.25-20,R*1.25+1,64),flatMat('#f1f2f0',{side:THREE.DoubleSide,roughness:.4}));ring.rotation.x=-Math.PI/2;ring.scale.set(1,R/(R*1.25),1);ring.position.y=26;g.add(ring);
 nameBoard(g,'ALLIANZ PARQUE',0,58,50,'#ffffff',0,5.4,3.6,'#0f5a32');
}
// Praça Charles Miller: the art-deco front of the Pacaembu stadium (the football museum is under its stands), and the
// square in front where anyone can get a game.
function buildPacaembu(g){
 bx(g,flatMat('#d8cfbd'),0,0,0,130,.6,100);
 // the horseshoe of stands behind
 const st=new THREE.Mesh(new THREE.CylinderGeometry(46,50,16,40,1,true,Math.PI*.15,Math.PI*1.7),flatMat('#e3d8c2',{side:THREE.DoubleSide}));st.position.set(0,8.6,-18);st.scale.set(1.2,1,.7);g.add(st);
 g.add(mesh(new THREE.BoxGeometry(70,.6,36),flatMat('#46a650'),0,1.2,-18));
 // the facade: a long stone front with tall fluted pilasters and the clock tower in the middle
 boxWin(g,'louvre','#efe4cc','#ded2b8',0,.6,12,96,12,8);
 for(let i=0;i<13;i++)bx(g,flatMat('#f7efdc'),-45+i*7.5,.6,16.4,1.8,13,1.2);
 boxWin(g,'louvre','#efe4cc','#ded2b8',0,.6,12,14,26,10);bx(g,flatMat('#f7efdc'),0,26.6,12,16,2,12);
 g.add(mesh(new THREE.CircleGeometry(3,24),flatMat('#fbf6ea'),0,20,17.2));
 // the square: a painted futsal court with goals and the kids' game
 bx(g,flatMat('#c9a27a'),0,.6,36,90,.2,22);
 bx(g,flatMat('#2f8a5a'),0,.8,36,40,.15,18);
 for(const x of [-19,19])bx(g,WHITE,x,.95,36,.6,3,6);
 for(let i=0;i<8;i++){const x=rr(-16,16),z=rr(30,42);g.add(mesh(GEO.cyl8,flatMat(i%2?SP_YELLOW:'#ffffff'),x,1.8,z,.7,2.4,.7));g.add(mesh(GEO.sphere,flatMat('#c68e6a'),x,3.4,z,.6,.6,.6));}
 for(const x of [-54,54])tree3(g,x,30,.9);
 nameBoard(g,'PRAÇA CHARLES MILLER',0,49,62,'#ffffff',0,5.4,3.4,'#3a3446');
}
// Interlagos: the Grand Prix circuit in the hills by the reservoir, the Senna S, the main straight's grandstand and
// the pit building.
function buildInterlagos(g){
 bx(g,flatMat('#9fc27a'),0,0,0,180,.4,124);
 const track=new THREE.CatmullRomCurve3([[-70,0,30],[-30,0,40],[30,0,40],[70,0,26],[76,0,-6],[50,0,-30],[20,0,-14],[-6,0,-36],[-40,0,-44],[-66,0,-24],[-50,0,-4],[-20,0,0],[-50,0,12]].map(p=>new THREE.Vector3(...p)),true);
 const pts=track.getSpacedPoints(240);
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=a.distanceTo(b),ang=Math.atan2(-(b.z-a.z),b.x-a.x);
  g.add(mesh(GEO.boxg,flatMat('#4b4e57'),(a.x+b.x)/2,.9,(a.z+b.z)/2,L+.6,.6,9,ang));
  if(i%6<3)g.add(mesh(GEO.boxg,flatMat(i%12<6?'#d7263d':'#ffffff'),(a.x+b.x)/2,.95,(a.z+b.z)/2,L+.3,.6,10.4,ang));}
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=a.distanceTo(b),ang=Math.atan2(-(b.z-a.z),b.x-a.x);g.add(mesh(GEO.boxg,flatMat('#4b4e57'),(a.x+b.x)/2,1,(a.z+b.z)/2,L+.6,.6,8.6,ang));}
 // the grandstand along the main straight and the pit building opposite
 for(let r=0;r<5;r++)bx(g,flatMat(r%2?'#d6dbe2':'#2b5fb3'),0,.4+r*2.4,52+r*2.6,110,2.4,2.6);
 bx(g,flatMat('#eef1f3'),0,12.8,59,112,1.4,9);
 boxWin(g,'glass','#dfe9f0','#e9ecee',0,.4,24,80,8,8);
 for(let i=0;i<6;i++)bx(g,flatMat(pick(['#d7263d','#2f6fd8','#ffcc29','#1b1b1f','#ffffff'])),-40+i*16,1.4,34,3,1.4,6);
 bx(g,flatMat('#2f8fb8'),-80,.4,-50,30,.3,30);
 nameBoard(g,'INTERLAGOS',0,65,40,'#ffffff',0,5.4,3.8,'#c8102e');
}
// The Sambódromo do Anhembi: the long parade avenue between its concrete grandstands, the samba schools' floats lined
// up at the head of it.
function buildAnhembi(g){
 bx(g,flatMat('#d3cdc2'),0,0,0,190,.5,70);
 bx(g,flatMat('#bdb7ab'),0,.5,0,170,.3,14);
 for(let i=-8;i<=8;i++)bx(g,flatMat('#f2efe6'),i*10,.85,0,4,.05,.6);
 for(const side of [-1,1]){for(let r=0;r<5;r++)bx(g,flatMat(r%2?'#e9e4da':'#d8d2c6'),-6,.5+r*2.4,side*(10+r*2.8),150,2.4,2.8);
  for(let i=0;i<7;i++)bx(g,flatMat(pick(['#1f9a57','#ffcc29','#2b6fd8','#e63946','#ffffff'])),-66+i*20,12.5,side*24,14,1.6,2);}
 // the floats waiting at the head of the avenue: tall, gold and coloured
 for(let i=0;i<3;i++){const x=78+i*0,z=-18+i*18;bx(g,flatMat('#e9b949',{metalness:.4,roughness:.35}),x,.5,z,16,6,10);g.add(mesh(GEO.sphere,flatMat(pick(['#ff5fa8','#3fe6ff','#2ed47a'])),x,10,z,5,5,5));g.add(mesh(new THREE.ConeGeometry(3,8,6),flatMat('#ffd23f',{metalness:.5,roughness:.3}),x,16,z));}
 // the Anhembi convention halls' white roof behind
 bx(g,flatMat('#eceae4'),-20,.5,-30,90,8,10);
 nameBoard(g,'SAMBÓDROMO DO ANHEMBI',-10,32,74,'#ffcc29',0,5.4,3.6,'#3a2a6a');
}
// Expo Center Norte: the big exhibition halls by the Marginal, Brasil Game Show banners down the entrance.
function buildExpo(g){
 bx(g,flatMat('#d6d2ca'),0,0,0,170,.5,90);
 for(let i=0;i<3;i++){boxWin(g,'plain','#f2f0ea','#e4e2dc',-50+i*50,.5,-14,44,14,46);
  const roof=new THREE.Mesh(new THREE.CylinderGeometry(24,24,46,24,1,false,0,Math.PI),flatMat('#eef0f1',{metalness:.3,roughness:.4}));roof.rotation.x=Math.PI/2;roof.rotation.z=Math.PI/2;roof.rotation.y=Math.PI/2;roof.position.set(-50+i*50,14.5,-14);roof.scale.set(1,1,.22);g.add(roof);}
 boxWin(g,'glass','#cfe2ec','#e4e2dc',0,.5,16,60,10,12);
 // the gaming fair's banners and LED arch
 for(let i=0;i<6;i++)bx(g,flatMat(i%2?'#1b1340':KICK),-40+i*16,1,26,6,12,.5);
 bx(g,flatMat('#1b1a20'),40,.5,30,24,12,2);bx(g,screenMat((c,w,h)=>{const gr=c.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#1b1340');gr.addColorStop(1,'#3a1c78');c.fillStyle=gr;c.fillRect(0,0,w,h);c.fillStyle=KICK;c.font='bold 34px sans-serif';c.textAlign='center';c.fillText('GAME SHOW',w/2,h*.62);}),40,1.2,31.1,22,10,.3);
 nameBoard(g,'EXPO CENTER NORTE',-24,36,56,'#ffffff',0,5.4,3.4,'#1b1340');
}
// Guarulhos: the terminal, the control tower and a jet at the gate.
function buildGRU(g){
 bx(g,flatMat('#c9cdbf'),0,0,0,150,.5,80);
 boxWin(g,'glass','#d2e6f5','#d5d9e0',0,.5,-18,120,12,24);
 bx(g,flatMat('#eef1f3',{metalness:.3}),0,12.5,-18,126,2,30);
 g.add(mesh(GEO.cyl,WHITE,56,20,-34,3.2,40,3.2));g.add(mesh(new THREE.CylinderGeometry(7.6,5.6,6.4,12),GLASSD,56,43,-34));g.add(mesh(new THREE.CylinderGeometry(8.4,8.4,1.4,12),WHITE,56,46.8,-34));
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(4.2,42,8,16),WHITE);body.rotation.z=Math.PI/2;body.position.set(-12,5.6,14);g.add(body);
 const wing=new THREE.Shape();wing.moveTo(-6,0);wing.lineTo(8,0);wing.lineTo(-6,22);wing.lineTo(-11,22);wing.lineTo(-6,0);
 for(const sgn of [1,-1]){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(wing,{depth:1,bevelEnabled:false}),WHITE);m.rotation.x=sgn*Math.PI/2;m.position.set(-12,4.6,14);g.add(m);}
 const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(9,0);fin.lineTo(5.4,13);fin.lineTo(1,13);const f=new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{depth:1,bevelEnabled:false}),flatMat(SP_GREEN));f.position.set(4,7.4,13.5);g.add(f);
 nameBoard(g,'GUARULHOS',-20,-4.6,40,'#ffffff',.5,5.4,3.6,'#2a2730');
}
// D-Edge: the black box in Barra Funda whose walls are a grid of coloured light, the queue out the door.
function buildDEdge(g){
 bx(g,flatMat('#cbc6bc'),0,0,0,80,.6,62);
 boxWin(g,'plain','#202024','#2a2a30',0,.6,-4,58,14,40);
 const grid=screenMat((c,w,h)=>{c.fillStyle='#0c0c10';c.fillRect(0,0,w,h);const cols=['#ff2e88','#7a5cff','#20d0ff','#2ed47a','#ffd23f'];for(let y=4;y<h;y+=12)for(let x=4;x<w;x+=12){c.fillStyle=cols[((x*3+y*5)/12|0)%5];c.globalAlpha=.55+.45*Math.sin(x*.1+y*.07);c.fillRect(x,y,8,8);}c.globalAlpha=1;},256,96);
 bx(g,grid,0,1.8,16.2,56,11,.3);
 bx(g,flatMat('#0f0e12'),-18,.6,16.6,10,8,.6);
 text(g,'D-EDGE',4.6,flatMat('#ffffff'),14,14.8,16.6,0,.6,28);
 for(let i=0;i<10;i++){const x=-30+i*3.4;g.add(mesh(GEO.cyl8,flatMat(pick(['#1b1a20','#f6f3ec','#7a5cff','#ff5fa8'])),x,1.8,24,.7,2.4,.7));g.add(mesh(GEO.sphere,flatMat(pick(['#c68e6a','#8d5a3b','#e8b896'])),x,3.4,24,.6,.6,.6));}
 nameBoard(g,'D-EDGE',0,30,24,'#ffffff',0,5.4,3.6,'#0f0e12');
}
// The Edifício Italia: the tall slim tower in Centro with the Terraço Itália restaurant on its top floors.
function buildItalia(g){
 bx(g,flatMat('#d5d0c6'),0,0,0,70,.6,56);
 boxWin(g,'strip','#e8e1d2','#d6cfbf',0,.6,0,46,12,30);
 boxWin(g,'strip','#e6dfcf','#d6cfbf',0,12.6,-2,34,150,22);
 // the terrace on the roof: a glass band, a white parapet and the restaurant's sign
 boxWin(g,'glass','#cfe2ec','#efeae0',0,162.6,-2,32,6,20);bx(g,WHITE,0,168.6,-2,36,1.2,24);
 bx(g,flatMat('#c7a24a',{metalness:.3}),0,169.8,-2,10,4,6);
 text(g,'TERRAÇO ITÁLIA',2.4,flatMat('#1f3f6a'),0,163.6,8.8,0,.4,30);
 nameBoard(g,'TERRAÇO ITÁLIA',0,22,40,'#ffffff',0,5,3.2,'#1f3f6a');
}
// The Copan: Niemeyer's wave of a building, its horizontal sun breakers rippling round the S-curve.
function buildCopan(g){
 bx(g,flatMat('#d2ccc0'),0,0,0,100,.6,54);
 const curve=new THREE.CatmullRomCurve3([[-44,0,-6],[-24,0,6],[0,0,-2],[24,0,-12],[44,0,0]].map(p=>new THREE.Vector3(...p)));
 const pts=curve.getSpacedPoints(40),H=96;
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=a.distanceTo(b),ang=Math.atan2(-(b.z-a.z),b.x-a.x);
  g.add(mesh(GEO.boxg,flatMat('#9fb2bd',{roughness:.3,metalness:.3}),(a.x+b.x)/2,.6+H/2,(a.z+b.z)/2,L+.5,H,12,ang));
  for(let y=4;y<H;y+=3.2)g.add(mesh(GEO.boxg,flatMat('#f4f2ec'),(a.x+b.x)/2,.6+y,(a.z+b.z)/2,L+.6,1,13.6,ang));}
}
// The Banespa tower: the Altino Arantes, stepped like the Empire State, with its mast.
function buildBanespa(g){
 bx(g,flatMat('#d5d0c6'),0,0,0,44,.6,40);
 let y=.6;for(const [w,h] of [[30,70],[24,40],[18,22],[12,14],[7,8]]){boxWin(g,'louvre','#efe6d4','#dcd2bf',0,y,0,w,h,w*.86);y+=h;}
 g.add(mesh(GEO.cyl8,flatMat('#c9ccd0',{metalness:.6}),0,y+14,0,.7,28,.7));g.add(mesh(GEO.sphere,flatMat('#d23a2a'),0,y+28.6,0,.9,.9,.9));
}
// The Catedral da Sé: the neo-Gothic cathedral on the Praça da Sé, twin spires and its green dome.
function buildSe(g){
 bx(g,flatMat('#cfc6b4'),0,0,0,80,.6,90);
 const st=flatMat('#cfc5ae',{roughness:.8});
 bx(g,st,0,.6,-6,30,22,54);g.add(mesh(GEO.gable,rustMat('#7a8a88'),0,22.6,-6,30,10,54));
 for(const x of [-12,12]){bx(g,st,x,.6,20,10,52,10);g.add(mesh(new THREE.ConeGeometry(6.4,26,4),flatMat('#4f7f74'),x,65.6,20,1,1,1,Math.PI/4));}
 g.add(mesh(GEO.dome,flatMat('#4f7f74',{metalness:.3}),0,32,-14,10,12,10));bx(g,st,0,22.6,-14,16,9.4,16);
 g.add(mesh(new THREE.CylinderGeometry(.6,.6,8),flatMat('#d9b54a',{metalness:.6}),0,48,-14));
 for(let i=0;i<10;i++)tree3(g,rr(-34,34),rr(30,42),.7);
}
// The Neo Química Arena out in Itaquera: the stadium's long glass west stand and the white roof.
function buildArena(g){
 bx(g,flatMat('#d3cec4'),0,0,0,130,.6,100);
 const bowl=new THREE.Mesh(new THREE.CylinderGeometry(48,52,20,40,1,true),flatMat('#e6e8ea',{side:THREE.DoubleSide}));bowl.scale.set(1.25,1,.9);bowl.position.y=10.6;g.add(bowl);
 g.add(mesh(new THREE.BoxGeometry(80,.6,50),flatMat('#46a650'),0,1.2,0));
 boxWin(g,'glass','#cfe2ec','#eef0f1',0,.6,40,100,22,8);
 const ring=new THREE.Mesh(new THREE.RingGeometry(36,64,64),flatMat('#f4f4f2',{side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.scale.set(1,.72,1);ring.position.y=22;g.add(ring);
}
// Your loft in Pinheiros: an old brick warehouse turned studio, big steel windows, a purple light inside, a rooftop
// with a ring light and a deck.
function buildStudio(g){
 bx(g,flatMat('#d6d0c4'),0,0,0,70,.6,56);
 const brick=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#a5543c';c.fillRect(0,0,w,h);c.fillStyle='#8a4330';for(let y=0;y<h;y+=8)for(let x=(y/8)%2*8;x<w;x+=16)c.fillRect(x,y,15,7);});
 const bm=new THREE.MeshStandardMaterial({map:brick,roughness:.9});
 const b=new THREE.Mesh(new THREE.BoxGeometry(50,18,34),[bm,bm,flatMat('#5a5c62'),flatMat('#5a5c62'),bm,bm]);b.position.set(0,9.6,-4);g.add(b);
 for(let i=0;i<4;i++)for(let r=0;r<2;r++){bx(g,flatMat('#1d1f24'),-18+i*12,3+r*8,13.1,9,6,.4);bx(g,glow(r?'#c9b6ff':'#fff1d6',r?1.4:1),-18+i*12,3.4+r*8,13.4,8,5.2,.2);}
 // the rooftop: a deck, plants and a giant ring light
 bx(g,flatMat('#b88a5a'),0,18.6,-4,40,.6,24);
 g.add(mesh(new THREE.TorusGeometry(4,.5,8,32),glow('#ffffff',2.4),14,25,-6));g.add(mesh(GEO.cyl8,DARK,14,21,-6,.3,4.6,.3));
 for(const [x,z] of [[-14,-12],[-6,4],[6,-12]])g.add(mesh(new THREE.IcosahedronGeometry(2.4,1),flatMat('#4f8f3d',{flatShading:true}),x,21,z));
 bx(g,glow(PURPLE,1.6),0,19.2,9,40,.6,.6);
 nameBoard(g,'PINHEIROS LOFT',0,22,40,'#ffffff',0,5.4,3.4,PURPLE);
 tree3(g,-30,22,.8);ipe(g,30,22,.8);
}
// Your flat in Jardins: a 1950s modernist block on pilotis, the kind São Paulo's architects built along these streets:
// a cobogó screen, deep balconies with plants, a rooftop pool and a garden at its feet.
function buildHome(g){
 bx(g,flatMat('#d7d0c2'),0,0,0,60,.6,48);
 bx(g,flatMat('#6fae54'),-14,.6,14,26,.3,14);bx(g,flatMat('#6fae54'),18,.6,16,18,.3,10);
 // pilotis and the glass lobby
 for(const x of [-15,-5,5,15])for(const z of [-10,4])g.add(mesh(GEO.cyl8,WHITE,x,3.6,z,1.1,6,1.1));
 bx(g,GLASSD,0,.6,-3,22,5.4,10);
 // the block: white frame, balconies with planters, the warm pink of the side wall
 boxWin(g,'louvre','#f1ece2','#e4ddd0',0,6.6,-3,40,46,18);
 for(let f=0;f<9;f++){const y=8+f*5;bx(g,WHITE,0,y,6.6,40,.6,3);bx(g,flatMat('#4f8f3d'),-12+(f%2)*8,y+.6,7.6,8,1.4,1);
  bx(g,flatMat('#8a6a4a'),10,y+.6,7.8,5,.9,.6);}
 bx(g,flatMat('#d98a74'),-20.4,6.6,-3,.8,46,18);
 // the cobogó screen up the stair tower
 const cob=canvasTex(64,64,(c,w,h)=>{c.fillStyle='#ede6d8';c.fillRect(0,0,w,h);c.fillStyle='#8d877c';for(let y=0;y<h;y+=16)for(let x=0;x<w;x+=16){c.beginPath();c.arc(x+8,y+8,5,0,7);c.fill();}});
 cob.wrapS=cob.wrapT=THREE.RepeatWrapping;cob.repeat.set(2,10);
 g.add(mesh(GEO.boxg,new THREE.MeshStandardMaterial({map:cob,roughness:.9}),24,29.6,-3,8,46,10));
 // the roof: a pool with a deck, a pergola and loungers
 bx(g,flatMat('#cdb894'),0,52.6,-3,40,.6,18);
 bx(g,flatMat('#4fb7d4',{roughness:.15,metalness:.1}),-6,53.2,-3,20,.4,9);
 for(let i=0;i<3;i++)bx(g,WHITE,10+i*3.4,53.2,4,2,.6,4.4);
 bx(g,flatMat('#7a5a3a'),12,53.2,-8,14,.5,8);for(const [x,z] of [[6,-11],[18,-11],[6,-5],[18,-5]])g.add(mesh(GEO.cyl8,flatMat('#7a5a3a'),x,56,z,.3,5,.3));
 bx(g,flatMat('#7a5a3a'),12,58.4,-8,13,.4,7);
 g.add(mesh(new THREE.IcosahedronGeometry(2,1),flatMat('#4f8f3d',{flatShading:true}),-16,55,6));
 nameBoard(g,'HOME',0,20,22,'#ffffff',0,5.4,3.6,PURPLE);
 ipe(g,-24,18,.8);tree3(g,26,20,.8);tree3(g,-26,-16,.7);
}
// Faria Lima: the glass towers of the money district, one with the Kick office's green crown.
function buildFariaLima(g){
 bx(g,flatMat('#d9d6cf'),0,0,0,110,.6,84);
 boxWin(g,'glass','#c9dcea','#e2e6e8',-26,.6,-14,30,120,24);bx(g,flatMat('#eef1f3'),-26,120.6,-14,24,6,18);
 boxWin(g,'glass','#d6e6ee','#e2e6e8',14,.6,-22,26,90,22);bx(g,flatMat(KICK,{emissive:new THREE.Color(KICK),emissiveIntensity:.2}),14,90.6,-22,26,3,22);
 boxWin(g,'glass','#bcd2e2','#e2e6e8',36,.6,8,22,60,20);
 // the plaza: pavers, a sculpture, palm-like jerivá trees
 bx(g,flatMat('#cfcbc2'),0,.6,26,100,.2,26);
 g.add(mesh(new THREE.TorusKnotGeometry(4,1.2,48,8),flatMat('#d23a2a',{metalness:.4,roughness:.3}),-6,7,26));
 for(const x of [-44,-30,20,44])tree3(g,x,34,.8);
 nameBoard(g,'FARIA LIMA',0,40,40,'#ffffff',0,5.4,3.6,'#1f3f6a');
}
// Estadão: the 24-hour sandwich bar under the Viaduto Nove de Julho, its yellow sign, the arches of the viaduct over it.
function buildEstadao(g){
 bx(g,flatMat('#cfc8bb'),0,0,0,90,.6,60);
 // the viaduct: a concrete deck on arches running across the back of the plot
 for(let i=0;i<4;i++){const x=-33+i*22;bx(g,CONCRETE,x-10,.6,-14,3,18,10);bx(g,CONCRETE,x+10,.6,-14,3,18,10);
  const arch=new THREE.Mesh(new THREE.TorusGeometry(10,1.6,6,24,Math.PI),CONCRETE);arch.position.set(x,18.6,-14);g.add(arch);}
 bx(g,CONCRETE,0,26,-14,92,2.4,12);bx(g,flatMat('#5a5c62'),0,28.4,-14,92,.3,10);
 for(let i=0;i<8;i++)g.add(mesh(GEO.cyl8,flatMat('#7a7c80'),-42+i*12,31,-8.6,.2,5,.2));
 // the bar: a corner building with its open counter, yellow sign and stools
 boxWin(g,'plain','#f3ead6','#d9cfb8',4,.6,10,40,12,18);
 bx(g,flatMat('#2a2730'),4,.6,19.3,36,4.6,.6);bx(g,glow('#fff0c8',1.2),4,1.2,19.6,34,3.4,.2);
 bx(g,flatMat(SP_YELLOW),4,7.6,19.6,38,4,.8);text(g,'ESTADÃO',2.8,flatMat('#c8102e'),4,8.2,20.1,0,.4,30);
 for(let i=0;i<6;i++)g.add(mesh(GEO.cyl8,flatMat('#c8102e'),-10+i*5.6,1.4,24,.9,1.6,.9));
 nameBoard(g,'ESTADÃO',4,30,30,'#ffcc29',0,5.4,3.6,'#2a2730');
}

// ---------- trees ----------
const trees=[];
function tree(x,z,s=1,y=0,flower=false){trees.push({x,z,s,y,flower});}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const cols=['#4f8f3d','#5d9e45','#5a9a52','#6aa04a','#467f38','#3f7f3a'],flowers=['#e86aa8','#f2c230','#e889b8','#f5d04a','#c86bc8'];
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),Math.max(1,trees.length)),trunk=new THREE.InstancedMesh(trunkG,flatMat('#7a5a3a'),Math.max(1,trees.length));
 const m=new THREE.Matrix4(),c=new THREE.Color();crown.count=trunk.count=trees.length;
 trees.forEach((t,i)=>{const s=t.s*rr(5,7.5);m.compose(new THREE.Vector3(t.x,t.y+s*1.2+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.8,1),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(t.flower?pick(flowers):pick(cols)).offsetHSL(0,0,rr(-.04,.04)));m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(i,m);});
 for(const o of [crown,trunk]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}

// ---------- the road network ----------
// Each road is a world-space polyline. kind: exp (expressway), art (main road), st (street).
const roads=[];
const ROADW={exp:26,art:17,st:10,dirt:8};
const SIDE={exp:3,art:4,st:2.4,dirt:0};
function addRoad(pts,kind,o={}){roads.push({pts,kind,w:o.w||ROADW[kind],bridge:o.bridge||null,name:o.name||'',cars:o.cars??(kind!=='st'&&kind!=='dirt')});}
const mapRoad=(pts,kind,o={})=>addRoad(chaikin(pts,o.smooth??3,false).map(W),kind,o);
const offsetMap=(pts,d)=>pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1;return [p[0]+ty/l*d,p[1]-tx/l*d];});
function mainRoads(){
 // the Marginais: an expressway down each bank of both rivers
 const tiete=[[-300,150],[100,156],[360,170],[620,184],[880,178],[1120,166],[1380,152],[1640,160],[1900,184],[2300,206]];
 mapRoad(offsetMap(tiete,26),'exp',{name:'marg-tiete-n'});
 mapRoad(offsetMap(tiete,-26),'exp',{name:'marg-tiete-s'});
 const pinh=[[180,210],[205,290],[262,420],[330,560],[410,700],[490,840],[566,980],[640,1110],[700,1300]];
 mapRoad(offsetMap(pinh,-24),'exp',{name:'marg-pinh-e'});
 mapRoad(offsetMap(pinh,22),'exp',{name:'marg-pinh-w'});
 // Avenida Paulista along the ridge
 mapRoad(PAULISTA,'art',{name:'paulista'});
 // the Corredor Norte-Sul: down from the Ponte das Bandeiras past Centro, under Paulista, past Ibirapuera
 mapRoad([[1236,192],[1240,300],[1214,450],[1188,560],[1150,690],[1106,790],[1040,1000],[990,1130],[960,1320]],'exp',{name:'nortesul'});
 // the Radial Leste out to the east and the Avenida do Estado along the Tamanduateí
 mapRoad([[1290,452],[1480,460],[1700,476],[1960,498],[2300,520]],'exp',{name:'radial'});
 mapRoad(offsetMap([[1520,200],[1484,262],[1470,380],[1488,520],[1530,700],[1580,880],[1640,1060],[1700,1300]],-12),'art',{name:'estado'});
 // Rebouças and Consolação from Centro down to Pinheiros, Brigadeiro Faria Lima along the river
 mapRoad([[1150,430],[1040,520],[920,610],[790,700],[660,800],[560,860]],'art',{name:'reboucas'});
 mapRoad(FARIALIMA,'art',{name:'farialima'});
 // the Avenida dos Bandeirantes across the south, Washington Luís down to Interlagos, the Rodovia to Guarulhos
 mapRoad([[566,1000],[760,1000],[960,994],[1200,1000],[1500,1030],[1800,1060],[2300,1090]],'art',{name:'bandeirantes'});
 mapRoad([[1070,1000],[1180,1100],[1260,1200],[1320,1320]],'art',{name:'washington'});
 mapRoad([[1640,186],[1720,140],[1860,120],[2000,110],[2300,96]],'exp',{name:'dutra'});
 // Sumaré and Francisco Matarazzo through Pompeia and Barra Funda, Avenida Pacaembu
 mapRoad([[300,250],[500,240],[700,232],[900,236],[1080,250],[1236,262]],'art',{name:'matarazzo'});
 mapRoad([[880,236],[900,330],[930,460],[920,540]],'art',{name:'pacaembu'});
 // crossings: the Ponte das Bandeiras over the Tietê, the bridge to Anhembi, the Ponte Estaiada over the Pinheiros
 mapRoad([[1236,192],[1240,166],[1244,128],[1250,40]],'art',{bridge:{h:6},name:'bandeiras',smooth:1});
 mapRoad([[880,236],[880,190],[880,150],[882,60]],'art',{bridge:{h:6},name:'anhembibr',smooth:1});
 mapRoad([[470,1006],[540,996],[600,986],[680,980],[760,998]],'art',{bridge:{h:9,pylon:.48},name:'estaiada',smooth:2});
 mapRoad([[150,450],[230,436],[300,420],[380,404]],'art',{bridge:{h:6},name:'pinhbr1',smooth:1});
 mapRoad([[260,760],[360,736],[440,716],[520,700]],'art',{bridge:{h:6},name:'pinhbr2',smooth:1});
 // out west: Morumbi's winding avenue
 mapRoad([[-100,600],[120,560],[260,500],[300,420]],'art',{name:'morumbi'});
 mapRoad([[-100,820],[120,790],[300,760],[360,736]],'art',{name:'morumbi2'});
}
// streets: each district gets its own warped grid, clipped to the district
function districtStreets(){
 for(const [name,D] of Object.entries(DIST)){
  const o=W(D.c),a=D.ang*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const P=(u,v)=>[o[0]+u*c+v*s,o[1]-u*s+v*c];
  const ok=(p)=>{const m=gm(p[0],p[1]);if(!inFrame(m,140))return false;const z=zoneOf(m);return (STREET_GROUP[z]||z)===name&&!plots.some(q=>p[0]>q.x0-4&&p[0]<q.x1+4&&p[1]>q.z0-4&&p[1]<q.z1+4);};
  const R=1600,step=5;
  for(const dir of [0,1]){
   const sp=D.sp[dir],other=D.sp[1-dir];
   for(let i=-Math.ceil(R/sp);i<=Math.ceil(R/sp);i++){
    const ph=rnd()*9,amp=D.warp*rr(.4,1.2),L=rr(90,180);
    let run=[];const flushRun=()=>{if(run.length>2){
      let chunk=[];const n=Math.max(1,Math.round(other/step));
      for(let k=0;k<run.length;k++){chunk.push(run[k]);if(chunk.length>=n||k===run.length-1){if(rnd()>D.gaps&&chunk.length>1)addStreet(chunk,name);chunk=[run[k]];}}
     }run=[];};
    for(let v=-R;v<=R;v+=step){
     const u=i*sp+amp*Math.sin(v/L+ph)+(name==='morumbi'?16*Math.sin(v/240+i):0);
     const p=dir?P(v,u):P(u,v);
     if(ok(p))run.push(p);else flushRun();
    }
    flushRun();
   }
  }
 }
}
const streetPieces=[];
function addStreet(pts,district){
 const last=streetPieces[streetPieces.length-1];
 if(last&&last.d===district&&Math.hypot(last.pts.at(-1)[0]-pts[0][0],last.pts.at(-1)[1]-pts[0][1])<.01)last.pts.push(...pts.slice(1));
 else streetPieces.push({pts:[...pts],d:district});
}
function finishStreets(){
 for(const s of streetPieces){
  const w=s.d==='centro'||s.d==='paulista'||s.d==='farialima'?11:s.d==='zonaleste'||s.d==='mooca'?7.5:s.d==='morumbi'?8:9;
  addRoad(s.pts,'st',{w,cars:false});
 }
}

// ---------- occupancy ----------
const OC={res:2};
function initOcc(){
 OC.w=Math.ceil((WB.x1-WB.x0)/OC.res);OC.h=Math.ceil((WB.z1-WB.z0)/OC.res);OC.a=new Uint8Array(OC.w*OC.h);
 for(let j=0;j<OC.h;j++)for(let i=0;i<OC.w;i++){const x=WB.x0+(i+.5)*OC.res,z=WB.z0+(j+.5)*OC.res;const m=gm(x,z);if(!inFrame(m,220)){OC.a[j*OC.w+i]=1;continue;}if(isWater(m,3)||zoneOf(m)==='park')OC.a[j*OC.w+i]=1;}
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
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=c.getContext('2d');
 g.fillStyle='#e4dccb';g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<9000;i++){const mx=rr(-200,2300),my=rr(-200,1400);const w=m2w(mx,my);g.fillStyle=`rgba(${pick(['160,185,120','200,190,165','232,226,210','150,170,140','190,180,170'])},${rr(.03,.08)})`;g.beginPath();g.ellipse(cx(w.x),cz(w.z),rr(6,30)*cs,rr(4,18)*cs,rnd()*3,0,7);g.fill();}
 for(let i=0;i<50000;i++){g.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?250:130},${rnd()<.5?240:100},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
 // green: Morumbi's leafy hills, the Cantareira's edge beyond the Tietê, Ibirapuera, the USP campus
 g.fillStyle='rgba(120,170,90,.32)';mapPath(g,chaikin([[-300,180],[140,190],[330,560],[420,760],[560,1000],[300,1000],[-300,980]],2));g.fill();
 g.fillStyle='#93c26d';mapPath(g,IBIRA);g.fill();
 g.fillStyle='rgba(120,170,90,.35)';mapPath(g,chaikin([[600,960],[1100,1010],[1100,1300],[600,1300]],2));g.fill();
 // the reservoir
 g.fillStyle='#4f9fb8';mapPath(g,GUARA);g.fill();g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=3*cs;mapPath(g,GUARA);g.stroke();
 // the rivers in their concrete channels: grassy banks, then the water
 for(const [pts,w] of [[TIETE,TIETE_W],[PINHEIROS,PINH_W],[TAMANDUATEI,TAMA_W]]){g.strokeStyle='#a9c788';g.lineWidth=(w+10)*cs;mapPath(g,pts,false);g.stroke();g.strokeStyle='#d9d4c6';g.lineWidth=(w+3)*cs;mapPath(g,pts,false);g.stroke();g.strokeStyle='#5e8f8a';g.lineWidth=w*cs;mapPath(g,pts,false);g.stroke();g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1*cs;mapPath(g,pts.map(([x,y])=>[x,y-2]),false);g.stroke();}
}
function paintPlots(){
 const g=groundCanvas.getContext('2d');
 for(const p of plots){g.fillStyle='#efe9dc';g.fillRect(cx(p.x0-3),cz(p.z0-3),(p.x1-p.x0+6)*cs,(p.z1-p.z0+6)*cs);g.fillStyle=p.surface;g.fillRect(cx(p.x0),cz(p.z0),(p.x1-p.x0)*cs,(p.z1-p.z0)*cs);}
 // Guarulhos' runway, out past the terminal
 const j=LANDMARKS['sp-gru'].w;
 g.fillStyle='#bac49a';g.fillRect(cx(j.x-150),cz(j.z-170),360*cs,110*cs);
 g.fillStyle='#4b4e57';g.fillRect(cx(j.x-140),cz(j.z-130),340*cs,24*cs);g.fillStyle='#f4f1ea';for(let x=j.x-120;x<j.x+180;x+=24)g.fillRect(cx(x),cz(j.z-118.6),12*cs,1.4*cs);
 g.fillStyle='#5a5d64';g.fillRect(cx(j.x-60),cz(j.z-106),12*cs,46*cs);g.fillRect(cx(j.x+60),cz(j.z-106),12*cs,46*cs);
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
 apt:['#f1e9da','#e9dfcf','#efe7e0','#e6d8c8','#f3e3d3','#dcd8d2','#efe1cf','#e8cfc0','#d9dfe2','#f6efe2'],
 casa:['#f6d7a7','#f2c4a8','#e9e2c4','#f4ead6','#d9e6d4','#f2d3c4','#e7d9ec','#fdf3e1'],
 brick:['#b9634a','#c46f52','#a85a42','#c87a5a','#b5694f'],
 paint:['#f2c230','#5aa9d6','#e86a6a','#8fd18a','#f29ab8','#f4f1ea','#a98fd8'],
 tile:['#c8643c','#b9573a','#d27a4a','#a84f34','#cf6d43'],
 flat:['#d9d6cf','#cfccc4','#e1ddd5','#c8cbcd','#d6d2c8'],
 tower:['#c9dcea','#d6e6ee','#bcd2e2','#cfe0ea','#dfeaf0'],
 old:['#e9dcc0','#e3d6c2','#efe4cf','#d9cfbd','#e8dccb','#cdc6b8'],
};
// a residential tower: the classic São Paulo slab, tall and slim, a water tank house and machine room on the roof
function aptTower(x,z,w,d,ang,zone){
 let h=zone==='paulista'||zone==='jardins'?rr(55,120):zone==='bela'||zone==='vilamariana'?rr(45,100):rr(36,80);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<14)return midBlock(x,z,w,d,ang,zone);
 const c=Math.cos(ang),s=Math.sin(ang),col=pick(PAL.apt);
 obox(wallMat(rnd()<.3?'strip':'plain',col),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 if(rnd()<.55)for(let y=6;y<h-2;y+=4.4)obox(flatMat('#f8f6f1'),flatMat('#efede6'),x+(d/2+.6)*s,y,z+(d/2+.6)*c,w*.9,.45,1.2,ang);
 // the roof: the tank house, a little machine room, sometimes a pool or a helipad
 obox(flatMat(col),flatMat('#cfccc4'),x,h,z,w*.42,rr(3,5),d*.42,ang);
 if(rnd()<.12&&h>80){obox(flatMat('#5a5d64'),flatMat('#5a5d64'),x,h,z,w*.9,.4,d*.9,ang);}
 else if(rnd()<.18)obox(new THREE.MeshStandardMaterial({color:'#5cb8d6',roughness:.08}),null,x+w*.2*c,h,z-w*.2*s,w*.3,.5,d*.3,ang);
}
// a modernist slab: concrete with ribbon windows, the 1950s-70s city
function midBlock(x,z,w,d,ang,zone){
 let h=zone==='centro'?rr(22,60):zone==='paulista'?rr(26,60):rr(12,30);
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<6)return;
 const old=zone==='centro'||zone==='bela'||zone==='mooca';
 obox(wallMat(old?(rnd()<.5?'louvre':'strip'):(rnd()<.5?'strip':'plain'),old?pick(PAL.old):pick(PAL.apt)),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const c=Math.cos(ang),s=Math.sin(ang);
 for(let i=0;i<2;i++){const u=rr(-.3,.3)*w,v=rr(-.3,.3)*d;obox(flatMat('#d0d2d4'),flatMat('#c2c5c8'),x+u*c+v*s,h,z-u*s+v*c,rr(3,6),rr(2,4),rr(3,6),ang);}
}
// a glass office tower: Faria Lima, Paulista, Berrini
function tower(x,z,w,d,ang,zone,o={}){
 let h=o.h||(zone==='farialima'?rr(70,150):zone==='paulista'?rr(70,140):rr(50,100));
 h=maxHeight(x,z,Math.max(w,d)*.6,h);if(h<12)return midBlock(x,z,w,d,ang,zone);
 const wm=wallMat('glass',pick(PAL.tower)),roof=flatMat(pick(PAL.flat));
 obox(wallMat('glass','#dbe6ea'),roof,x,0,z,w+4,8,d+4,ang);
 let top=8,tw=w,td=d;obox(wm,roof,x,top,z,tw,h-top,td,ang);top=h;
 if(h>90&&rnd()<.5){tw*=.76;td*=.76;const hh=rr(10,22);obox(wm,roof,x,top,z,tw,hh,td,ang);top+=hh;}
 if(rnd()<.4)obox(flatMat('#eceeef'),flatMat('#dcdfe1'),x,top,z,tw*.5,rr(4,7),td*.5,ang);
 if(zone==='paulista'&&rnd()<.25)addGeo(flatMat('#d23a2a'),GEO.cyl8,M4(x,top+14,z,0,.8,28,.8));
}
// an old Centro or Mooca building: a stone or painted block with a cornice
function oldBlock(x,z,w,d,ang,zone){
 let h=rr(10,24);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const col=pick(PAL.old);obox(wallMat('louvre',col),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 obox(flatMat('#f4efe4'),flatMat('#e6e0d4'),x,h,z,w+.6,1,d+.6,ang);
}
// a Zona Leste house: bare brick or a coat of bright paint, a flat slab roof, the blue water tank on top
function brickHouse(x,z,w,d,ang){
 let h=rnd()<.4?rr(9,12):rr(5,8);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const painted=rnd()<.35,col=painted?pick(PAL.paint):pick(PAL.brick);
 obox(wallMat('brick',col),flatMat(pick(['#a9a59c','#b8b4ab','#9e9b94'])),x,0,z,w,h,d,ang);
 if(rnd()<.8){const c=Math.cos(ang),s=Math.sin(ang),u=rr(-.25,.25)*w,v=rr(-.25,.25)*d;addGeo(flatMat('#2c7fb8',{roughness:.5}),GEO.cyl8,M4(x+u*c+v*s,h+1.1,z-u*s+v*c,0,1.5,2.2,1.5));}
 if(rnd()<.3)obox(flatMat(pick(PAL.brick)),flatMat('#a9a59c'),x,h,z,w*.5,rr(2.4,3.2),d*.5,ang);
}
// a low house with a clay roof: Jardins, Pinheiros, Morumbi
function casa(x,z,w,d,ang,zone){
 let h=rr(5,8);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 obox(wallMat('plain',pick(PAL.casa)),flatMat(pick(PAL.flat)),x,0,z,w,h,d,ang);
 const mat=rustMat(pick(PAL.tile)),along=w>d,rh=rr(2.2,3.6);
 if(rnd()<.5)addGeo(mat,GEO.gable,M4(x,h,z,ang+(along?Math.PI/2:0),(along?d:w)+1.2,rh,(along?w:d)+1.2));else addGeo(mat,GEO.hip,M4(x,h,z,ang,w+1.2,rh,d+1.2));
 if((zone==='morumbi'||zone==='jardins')&&rnd()<.5)tree(x+rr(-w,w)*.7,z+rr(-d,d)*.7,rr(.7,1),0,rnd()<.15);
}
// a Morumbi house: walled, with a pool and trees
function villa(x,z,w,d,ang){
 let h=rr(7,10);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const c=Math.cos(ang),s=Math.sin(ang);const hw=w*.7,hd=d*.58,oz=-d*.14;const X=x+oz*s,Z=z+oz*c;
 obox(wallMat(rnd()<.4?'glass':'plain',pick(['#fbf8f2','#f2ece0','#e9f2ee','#f8f5ee'])),flatMat('#e8e2d6'),X,0,Z,hw,h,hd,ang);
 if(rnd()<.6)addGeo(rustMat(pick(PAL.tile)),GEO.hip,M4(X,h,Z,ang,hw+1.6,rr(3,4.5),hd+1.6));else obox(flatMat('#efeae1'),flatMat('#f6f2ea'),X,h,Z,hw+1.6,.8,hd+1.6,ang);
 const wc=flatMat('#e8e2d6');for(const [u,v,ww,dd] of [[0,-d/2,w,1],[-w/2,0,1,d],[w/2,0,1,d]])obox(wc,wc,x+u*c+v*s,0,z-u*s+v*c,ww,2.2,dd,ang);
 if(rnd()<.6){const u=-w*.15,v=d*.3;obox(new THREE.MeshStandardMaterial({color:'#5cc8e6',roughness:.08}),null,x+u*c+v*s,.1,z-u*s+v*c,w*.38,.5,d*.2,ang);}
 for(let i=0;i<2;i++)if(rnd()<.7)tree(x+rr(-.45,.45)*w*c+(d*.4)*s,z-rr(-.45,.45)*w*s+(d*.4)*c,rr(.75,1),0,rnd()<.2);
}
// a warehouse with a sawtooth roof: Barra Funda, the north bank, Mooca's old factories
function warehouse(x,z,w,d,ang){
 let h=rr(7,11);h=maxHeight(x,z,Math.max(w,d)*.6,h);
 const col=pick(['#d8d2c6','#c9c3b6','#b9634a','#e1ddd5','#cfd6dc']);obox(flatMat(col),flatMat('#b9b6ae'),x,0,z,w,h,d,ang);
 const n=Math.max(2,Math.round(w/8));for(let i=0;i<n;i++){const u=-w/2+(i+.5)*w/n;const c=Math.cos(ang),s=Math.sin(ang);addGeo(flatMat('#a8aeb2',{metalness:.3}),GEO.gable,M4(x+u*c,h,z-u*s,ang+Math.PI/2,d,2.6,w/n));}
}
const ZONE_LOT={
 northind:{w:[24,40],d:[20,32],set:3,gap:[3,7],kind:'ware'},
 santana:{w:[12,18],d:[12,18],set:1.6,gap:[1,3],kind:'mixlow'},
 morumbi:{w:[22,30],d:[22,30],set:3,gap:[4,8],kind:'villa'},
 south:{w:[12,18],d:[12,18],set:2,gap:[1,3],kind:'mixlow'},
 centro:{w:[16,26],d:[16,24],set:1.4,gap:[.8,2.4],kind:'centro'},
 paulista:{w:[20,30],d:[18,28],set:2,gap:[1.5,4],kind:'tall'},
 farialima:{w:[22,32],d:[20,28],set:3,gap:[3,6],kind:'glass'},
 barrafunda:{w:[18,30],d:[16,26],set:2,gap:[2,4],kind:'mixware'},
 pinheiros:{w:[14,22],d:[14,22],set:1.8,gap:[1.2,3],kind:'mixmid'},
 bela:{w:[16,24],d:[16,22],set:1.6,gap:[1,3],kind:'apt'},
 jardins:{w:[18,26],d:[18,26],set:2.4,gap:[2,4],kind:'aptcasa'},
 vilamariana:{w:[16,24],d:[16,22],set:2,gap:[1.5,3.5],kind:'apt'},
 southmid:{w:[14,22],d:[14,22],set:2,gap:[1.5,3],kind:'mixmid'},
 interlagos:{w:[12,18],d:[12,18],set:2,gap:[2,4],kind:'mixlow'},
 mooca:{w:[14,22],d:[14,22],set:1.6,gap:[1,3],kind:'mooca'},
 zonaleste:{w:[8,12],d:[8,12],set:1.2,gap:[.6,1.6],kind:'brick'},
 airport:{w:[24,40],d:[20,30],set:4,gap:[6,10],kind:'ware'},
};
function placeBuilding(x,z,w,d,ang,zone){
 const L=ZONE_LOT[zone];if(!L)return;
 switch(L.kind){
  case 'ware':return warehouse(x,z,w,d,ang);
  case 'mixlow':return rnd()<.55?brickHouse(x,z,w*.8,d*.8,ang):rnd()<.5?casa(x,z,w,d,ang,zone):midBlock(x,z,w,d,ang,zone);
  case 'villa':return rnd()<.12?aptTower(x,z,w*.8,d*.8,ang,zone):villa(x,z,w,d,ang);
  case 'centro':return rnd()<.45?midBlock(x,z,w,d,ang,zone):rnd()<.5?oldBlock(x,z,w,d,ang,zone):aptTower(x,z,w*.9,d*.9,ang,zone);
  case 'tall':return rnd()<.55?tower(x,z,w,d,ang,zone):aptTower(x,z,w,d,ang,zone);
  case 'glass':return rnd()<.75?tower(x,z,w,d,ang,zone):aptTower(x,z,w,d,ang,zone);
  case 'mixware':return rnd()<.45?warehouse(x,z,w,d,ang):rnd()<.6?aptTower(x,z,w*.8,d*.8,ang,zone):midBlock(x,z,w,d,ang,zone);
  case 'mixmid':return rnd()<.4?casa(x,z,w*.7,d*.7,ang,zone):rnd()<.55?aptTower(x,z,w,d,ang,zone):midBlock(x,z,w,d,ang,zone);
  case 'apt':return rnd()<.72?aptTower(x,z,w,d,ang,zone):midBlock(x,z,w,d,ang,zone);
  case 'aptcasa':return rnd()<.5?aptTower(x,z,w,d,ang,zone):casa(x,z,w*.8,d*.8,ang,zone);
  case 'mooca':return rnd()<.3?warehouse(x,z,w*1.4,d,ang):rnd()<.5?oldBlock(x,z,w,d,ang,zone):aptTower(x,z,w*.9,d*.9,ang,zone);
  case 'brick':return brickHouse(x,z,w,d,ang);
 }
}
function offsetLine(pts,off){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [p[0]-dz/L*off,p[1]+dx/L*off];});}
function paintRoads(){
 const g=groundCanvas.getContext('2d');g.lineCap='round';g.lineJoin='round';
 const order=['dirt','st','art','exp'];
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;if(SIDE[k]){g.strokeStyle=k==='st'?'#ebe5d8':'#f1ebdf';g.lineWidth=(r.w+SIDE[k]*2)*cs;worldPath(g,r.pts);g.stroke();}}
 for(const k of order)for(const r of roads){if(r.kind!==k||r.bridge)continue;g.strokeStyle=k==='st'?'#6c6e74':'#5a5d64';g.lineWidth=r.w*cs;worldPath(g,r.pts);g.stroke();}
 for(const r of roads){if(r.bridge||r.kind==='st'||r.kind==='dirt')continue;
  if(r.kind==='exp'){g.strokeStyle='#cfd1cf';g.lineWidth=1.8*cs;worldPath(g,r.pts);g.stroke();g.strokeStyle='#f4f1ea';g.setLineDash([5*cs,7*cs]);for(const off of [-6.5,6.5]){g.lineWidth=.7*cs;worldPath(g,offsetLine(r.pts,off));g.stroke();}g.setLineDash([]);}
  else{g.strokeStyle='#f3d36b';g.lineWidth=.9*cs;g.setLineDash([7*cs,7*cs]);worldPath(g,r.pts);g.stroke();g.setLineDash([]);}
 }
 // Paulista's red bike lane down the middle
 {const r=roads.find(q=>q.name==='paulista');g.strokeStyle='#c43a33';g.lineWidth=2.6*cs;worldPath(g,r.pts);g.stroke();}
 // Faria Lima's bike lane too
 {const r=roads.find(q=>q.name==='farialima');g.strokeStyle='#c43a33';g.lineWidth=2*cs;worldPath(g,r.pts);g.stroke();}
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
 for(let k=0;k<260000;k++){
  const mx=rr(-90,2090),my=rr(-90,1180);const zone=zoneOf({x:mx,y:my}),L=ZONE_LOT[zone];if(!L)continue;
  const D=DIST[STREET_GROUP[zone]||zone],ang=(D?D.ang:0)*Math.PI/180+(rnd()<.15?rr(-.12,.12):0);
  const p=W([mx,my]);
  for(const f of [1,.75,.55]){const w=rr(...L.w)*f,d=rr(...L.d)*f;if(w<5||d<5)break;
   if(rectFree(p[0],p[1],w+1.2,d+1.2,ang)){rectTake(p[0],p[1],w+.6,d+.6,ang);placeBuilding(p[0],p[1],w,d,ang,zone);break;}}
 }
}
function pointAt(pts,acc,t){t=Math.max(0,Math.min(acc.at(-1),t));let i=1;while(i<acc.length-1&&acc[i]<t)i++;const f=(t-acc[i-1])/((acc[i]-acc[i-1])||1);return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f];}
function buildBridges(){
 for(const r of roads){if(!r.bridge)continue;
  const B=r.bridge,pts=r.pts,n=pts.length;let total=0;const acc=[0];for(let i=1;i<n;i++){total+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc.push(total);}
  const ramp=Math.min(50,total*.25);const H=t=>B.h*smooth(0,ramp,t)*smooth(0,ramp,total-t);
  r.heightAt=H;r.acc=acc;
  const deck=flatMat('#5a5c62'),side=flatMat('#e4e0d8'),pier=flatMat('#cfcac0');const w=r.w;
  for(let i=0;i<n-1;i++){
   const [ax,az]=pts[i],[bx2,bz]=pts[i+1],dx=bx2-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.01)continue;const ang=Math.atan2(-dz,dx),mx=(ax+bx2)/2,mz=(az+bz)/2,h=H((acc[i]+acc[i+1])/2);
   const slope=Math.atan2(H(acc[i+1])-H(acc[i]),len);
   addGeo(deck,GEO.boxg,M4e(mx,h-.6,mz,0,ang,slope,len+.6,1.6,w));
   for(const sgn of [-1,1]){const nx=Math.sin(ang)*sgn*(w/2+.6),nz=Math.cos(ang)*sgn*(w/2+.6);addGeo(side,GEO.boxg,M4e(mx+nx,h+.6,mz+nz,0,ang,slope,len+.6,1.6,1));}
   for(const sgn of [-1,1]){const nx=Math.sin(ang)*sgn*(w/2-1.4),nz=Math.cos(ang)*sgn*(w/2-1.4);addGeo(flatMat('#f1eee6'),GEO.boxg,M4e(mx+nx,h+.22,mz+nz,0,ang,slope,len,.06,.5));}
  }
  for(let t=8;t<total-4;t+=12){const p=pointAt(pts,acc,t),h=H(t);if(h<2)continue;const m=gm(p[0],p[1]);if(isWater(m))addGeo(pier,GEO.cyl8,M4(p[0],(h-1)/2-1,p[1],0,2.2,h+1,2.2));}
  if(B.pylon){// the Ponte Estaiada: one tall X-shaped mast and a fan of white cables on each side
   const t0=total*B.pylon,p=pointAt(pts,acc,t0),q=pointAt(pts,acc,t0+1),ang=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),h=H(t0),PH=92,c=Math.cos(ang),s=Math.sin(ang);
   const pm=flatMat('#f1f2f0');
   for(const sgn of [-1,1]){addGeo(pm,GEO.boxg,M4e(p[0],h+PH/2,p[1],0,ang,sgn*.34,3.4,PH*1.06,3.4));}
   addGeo(pm,GEO.boxg,M4(p[0],h+PH*.12,p[1],ang,4,4,w+2));
   const cab=flatMat('#fafaf8');
   for(const dir of [-1,1])for(let k=1;k<=9;k++){const d=k*9*dir,a=pointAt(pts,acc,t0+d);const top=[p[0]+c*dir*(PH*.34*(PH-8-k*4)/PH),h+PH-8-k*4,p[1]-s*dir*(PH*.34*(PH-8-k*4)/PH)],bot=[a[0],H(t0+d)+1,a[1]];
    const v=new THREE.Vector3(bot[0]-top[0],bot[1]-top[1],bot[2]-top[2]),L=v.length();const mid=new THREE.Vector3((top[0]+bot[0])/2,(top[1]+bot[1])/2,(top[2]+bot[2])/2);
    const q4=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());addGeo(cab,GEO.cyl8,new THREE.Matrix4().compose(mid,q4,new THREE.Vector3(.2,L,.2)));}
  }
 }
}

// ---------- traffic: the app's cars drive these routes, out along a road in one lane and back in the other ----------
const HEADS=16,CAR_COLORS=['#f4f4f4','#222831','#9aa3ad','#c43a33','#2f5fa8','#e8e3d6','#ffcc29'];// the last row is the city bus
const headingOf=(dx,dz)=>((Math.round(Math.atan2(dz,dx)/(Math.PI*2/HEADS))%HEADS)+HEADS)%HEADS;
function trafficRoutes(visible){
 const routes=[];
 for(const r of roads){
  if(!(r.kind==='exp'||r.kind==='art'))continue;
  const acc=[0];for(let i=1;i<r.pts.length;i++)acc.push(acc[i-1]+Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));const total=acc.at(-1);
  const lane=r.kind==='exp'?6.5:3.6,H=t=>r.heightAt?r.heightAt(t):0;
  let t0=null,t1=null;for(let t=0;t<=total;t+=4){const p=pointAt(r.pts,acc,t);if(inFrame(gm(p[0],p[1]),30)&&(r.bridge||!isWater(gm(p[0],p[1]),-1))){if(t0===null)t0=t;t1=t;}}
  if(t0===null||t1-t0<120)continue;
  const n=Math.max(1,Math.round((t1-t0)/420)),piece=(t1-t0)/n;
  for(let k=0;k<n;k++){
   const a=t0+k*piece,b=a+piece,pts=[],dirs=[];
   const lanePt=(t,dir)=>{const p=pointAt(r.pts,acc,t),q=pointAt(r.pts,acc,t+dir*1.5);let dx=q[0]-p[0],dz=q[1]-p[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;return {x:p[0]-dz*lane,z:p[1]+dx*lane,h:headingOf(dx,dz),y:H(t)};};
   for(let t=a;t<=b+.01;t+=6)pts.push(lanePt(Math.min(t,b),1));
   for(let t=b;t>=a-.01;t-=6)pts.push(lanePt(Math.max(t,a),-1));
   pts.push(pts[0]);
   const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));const L=cum.at(-1);const T=c=>+(c/L).toFixed(5);
   let last=-1;pts.forEach((p,i)=>{if(i===pts.length-1)return;const q=pts[i+1],h=headingOf(q.x-p.x,q.z-p.z);if(h!==last){dirs.push([i?T(cum[i]):0,h]);last=h;}});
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
function groundMask(ground){
 const Wd=MW,Hd=MH,rt=new THREE.WebGLRenderTarget(Wd,Hd),black=new THREE.MeshBasicMaterial({color:'#000'}),white=new THREE.MeshBasicMaterial({color:'#fff'});
 const saved=[];scene.traverse(o=>{if(o.isMesh){saved.push([o,o.material]);o.material=o===ground?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#000');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(Wd*Hd*4);renderer.readRenderTargetPixels(rt,0,0,Wd,Hd,px);renderer.setRenderTarget(null);
 for(const [o,m] of saved)o.material=m;scene.background=bg;
 return (x,z)=>{const m=gm(x,z),u=Math.round(m.x),v=Math.round(Hd-1-m.y);if(u<0||v<0||u>=Wd||v>=Hd)return true;return px[(v*Wd+u)*4]<40;};
}
// The car sprite sheet: one row per paint colour (the last is a city bus), one column per heading, from the map's camera.
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||176),ROWS=CAR_COLORS.length+1;
 renderer.setSize(CELL*HEADS,CELL*ROWS);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(1000,2000,900).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.28}));floor.receiveShadow=true;scene.add(floor);
 const bodyMat=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3});
 const car=new THREE.Group();{const body=new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0).toNonIndexed(),new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6).toNonIndexed()]),bodyMat);body.castShadow=true;car.add(body);
  car.add(new THREE.Mesh(new THREE.BoxGeometry(4.7,1.2,5.1).translate(0,3.3,-.6),new THREE.MeshStandardMaterial({color:'#3b4d63',roughness:.2,metalness:.5})));car.add(new THREE.Mesh(new THREE.BoxGeometry(4.6,.3,4.4).translate(0,4.35,-.8),bodyMat));}
 // the city bus: SPTrans grey-white with a coloured band
 const bus=new THREE.Group();{const tex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#eef0f0';g.fillRect(0,0,w,h);g.fillStyle='#1f9a57';g.fillRect(0,h*.42,w,h*.1);g.fillStyle='#9aa3ad';g.fillRect(0,h*.82,w,h*.18);},false);
  const b=new THREE.Mesh(new THREE.BoxGeometry(5.4,4.6,12.6).translate(0,2.7,0),new THREE.MeshStandardMaterial({map:tex,roughness:.5}));b.castShadow=true;bus.add(b);
  bus.add(new THREE.Mesh(new THREE.BoxGeometry(5.5,1.3,9).translate(0,3.6,-.6),new THREE.MeshStandardMaterial({color:'#3b4d63',roughness:.2,metalness:.5})));
  bus.add(new THREE.Mesh(new THREE.BoxGeometry(4.4,.5,7).translate(0,5.25,-1),flatMat('#3a3a3a')));}
 scene.add(car,bus);
 for(let row=0;row<ROWS;row++){const isBus=row===ROWS-1;car.visible=!isBus;bus.visible=isBus;if(!isBus)bodyMat.color.set(CAR_COLORS[row]);
  for(let d=0;d<HEADS;d++){const a=d*Math.PI*2/HEADS,ry=Math.atan2(Math.cos(a),Math.sin(a));car.rotation.y=bus.rotation.y=ry;
   const y=(ROWS-1-row)*CELL;renderer.setViewport(d*CELL,y,CELL,CELL);renderer.setScissor(d*CELL,y,CELL,CELL);renderer.render(scene,c);}}
 renderer.setScissorTest(false);
 return {cell:CELL,span:F,colors:ROWS,headings:HEADS};
}

// ---------- greenery: tree-lined avenues, the leafy districts, ipês in flower ----------
function buildGreens(){
 for(const name of ['paulista','farialima','reboucas','bandeirantes','matarazzo','morumbi','morumbi2','pacaembu']){const r=roads.find(q=>q.name===name);if(!r)continue;
  for(let i=0;i<r.pts.length-1;i++){const [x,z]=r.pts[i],[x2,z2]=r.pts[i+1],dx=x2-x,dz=z2-z,L=Math.hypot(dx,dz)||1;
   for(let t=0;t<L;t+=14){if(rnd()<.35)continue;const px=x+dx/L*t,pz=z+dz/L*t;for(const s of [-1,1]){const qx=px-dz/L*s*(r.w/2+3.2),qz=pz+dx/L*s*(r.w/2+3.2);if(!occ(qx,qz)&&landAt(gm(qx,qz)))tree(qx,qz,rr(.8,1.05),0,rnd()<.18);}}}}
 // the canopy: dense in Morumbi and round Ibirapuera, scattered in Jardins and Pinheiros, sparse in the Zona Leste
 for(let k=0;k<30000;k++){const mx=rr(-100,2200),my=rr(-100,1300),m={x:mx,y:my},z=zoneOf(m);
  const p=z==='morumbi'?.5:z==='park'?.7:z==='south'||z==='interlagos'?.25:z==='jardins'?.2:z==='pinheiros'||z==='vilamariana'?.12:z==='zonaleste'||z==='mooca'?.03:z==='northind'?.05:.06;
  if(rnd()>p)continue;const w=W([mx,my]);if(z!=='park'&&occ(w[0],w[1]))continue;if(z==='park'&&(LANDMARKS['sp-ibirapuera']&&inPlot(w,LANDMARKS['sp-ibirapuera'].plot)))continue;
  tree(w[0],w[1],rr(.75,1.15),0,rnd()<(z==='park'||z==='jardins'?.16:.07));}
 // the riverbanks' trees along the Marginais
 for(const pts of [TIETE,PINHEIROS])for(let i=0;i<pts.length;i+=2){if(rnd()<.4)continue;const [x,y]=pts[i];for(const s of [-1,1]){const w=W([x+s*0,y+s*14]);if(!occ(w[0],w[1]))tree(w[0],w[1],rr(.7,.9));}}
}
const inPlot=(w,p)=>w[0]>p.x0-4&&w[0]<p.x1+4&&w[1]>p.z0-4&&w[1]<p.z1+4;
// ---------- the reservoir and the rivers: a few boats, the sailing club ----------
function canoe(x,z,ry,s=1){addGeo(WHITE,new THREE.CapsuleGeometry(1.4,7,3,6).rotateX(Math.PI/2).scale(1,.45,1),M4(x,.4,z,ry,s,s,s));}
function buildWaterLife(){
 for(let i=0;i<26;i++){const mx=rr(-100,420),my=rr(1020,1300),m={x:mx,y:my};if(!isWater(m,14)||!inPoly(m,GUARA))continue;const p=W([mx,my]),ry=rnd()*6;
  canoe(p[0],p[1],ry,1.2);const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(7,0);sail.lineTo(0,16);addGeo(flatMat('#fdfcf7',{side:THREE.DoubleSide}),new THREE.ShapeGeometry(sail),M4(p[0],1.2,p[1],ry));}
}
// ---------- the airport's apron: hangars and parked jets ----------
function buildAirport(){
 const j=LANDMARKS['sp-gru'].w;
 for(let i=0;i<3;i++)obox(flatMat('#d8dce0'),flatMat('#cfd4d8'),j.x+120+i*40,0,j.z-30,32,12,28,0);
 for(let i=0;i<4;i++){const x=j.x-60+i*36,z=j.z-48;const body=new THREE.CapsuleGeometry(2.6,24,6,10).rotateZ(Math.PI/2);addGeo(WHITE,body,M4(x,3.4,z,Math.PI/2));
  addGeo(WHITE,new THREE.BoxGeometry(30,.6,5),M4(x,3,z+1));addGeo(flatMat(pick([SP_GREEN,'#2f5fa8','#c43a33'])),new THREE.BoxGeometry(.6,7,5),M4(x,7,z+12));}
}

// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){window.META=carSheet();window.DONE=true;return;}
 FONT=await new Promise((res,rej)=>new TTFLoader().load('./fonts/DMSans-Bold.ttf',json=>res(new Font(json)),undefined,rej));
 paintGround();
 landmark('sp-paulista',78,50,buildPaulista,{surface:'#dcd6ca',s:1.15});
 landmark('sp-masp',62,44,buildMasp,{surface:'#d3cec4',s:1.2});
 landmark('sp-batman',52,42,buildBatman,{surface:'#ddd5c6',s:1.25});
 landmark('sp-ibirapuera',88,62,buildIbirapuera,{surface:'#93c26d',s:1.15});
 landmark('sp-mercadao',56,42,buildMercadao,{surface:'#d9d1c1',s:1.15});
 landmark('sp-liberdade',56,42,buildLiberdade,{surface:'#d3cbbe',s:1.15});
 landmark('sp-25marco',56,40,build25,{surface:'#d1cabc',s:1.1});
 landmark('sp-allianz',78,62,buildAllianz,{surface:'#dad4c8',s:1.1});
 landmark('sp-pacaembu',66,52,buildPacaembu,{surface:'#dcd3c1',s:1.15});
 landmark('sp-interlagos',92,64,buildInterlagos,{surface:'#a3c47e',s:1.15});
 landmark('sp-anhembi',96,36,buildAnhembi,{surface:'#d7d1c6',s:1.05});
 landmark('sp-expo',86,46,buildExpo,{surface:'#dad6ce',s:1.05});
 landmark('sp-gru',76,42,buildGRU,{surface:'#cdd1c4',s:1.1});
 landmark('sp-dedge',42,32,buildDEdge,{surface:'#cfcac0',s:1.35});
 landmark('sp-italia',36,30,buildItalia,{surface:'#d9d4ca',s:1.1});
 landmark('sp-studio',36,30,buildStudio,{surface:'#dad4c8',s:1.4});
 landmark('home',32,26,buildHome,{surface:'#d7d0c2',s:1.3});
 landmark('sp-farialima',56,44,buildFariaLima,{surface:'#ddd9d2',s:1.15});
 landmark('sp-estadao',46,32,buildEstadao,{surface:'#d3ccbf',s:1.3});
 landmark('copan',52,28,buildCopan,{surface:'#d6d0c4',s:1.0});
 landmark('banespa',24,22,buildBanespa,{surface:'#d9d4ca',s:1.0});
 landmark('se',42,46,buildSe,{surface:'#d3cab8',s:1.0});
 landmark('arena',66,52,buildArena,{surface:'#d7d2c8',s:1.1});
 mainRoads();districtStreets();finishStreets();
 initOcc();
 paintRoads();paintPlots();
 buildBridges();buildAirport();buildCity();buildGreens();buildWaterLife();
 addTrees();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 let view=cam;
 if(DEBUG){const c=WB;view=new THREE.OrthographicCamera(-(c.x1-c.x0)/2,(c.x1-c.x0)/2,(c.z1-c.z0)/2,-(c.z1-c.z0)/2,1,8000);view.position.set((c.x0+c.x1)/2,3000,(c.z0+c.z1)/2);view.up.set(0,0,-1);view.lookAt((c.x0+c.x1)/2,0,(c.z0+c.z1)/2);}
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,view));
 if(AO&&!DEBUG){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 composer.addPass(new OutputPass());
 composer.render();
 const meta={pins:{},traffic:[],runway:null};
 for(const id in LANDMARKS){if(LANDMARKS[id].decor)continue;const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 if(!DEBUG)meta.traffic=trafficRoutes(groundMask(ground));
 const j=LANDMARKS['sp-gru'].w;meta.runway=[gm(j.x-130,j.z-118),gm(j.x+190,j.z-118)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
