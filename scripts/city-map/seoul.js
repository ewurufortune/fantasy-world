// Seoul city map renderer. Builds the city in three.js from the same fixed 3/4 camera as Poppywood and writes the
// image plus metadata (pin boxes, traffic loops) the app overlays animations on.
// The Han River runs across the middle with its bridges; north of it the old city (the palace under the mountains,
// hanok roofs, Jongno, Namsan and its tower, Dongdaemun, neon Hongdae, brick Seongsu); south of it Gangnam's towers,
// the apartment blocks along the river and Jamsil's supertall. Streets are laid out as curving roads and alleys.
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
// where each place's landmark stands, in map units
export const PLACES={label:[1262,962],arena:[1640,936],studio:[1548,560],club:[452,470],events:[1300,452],backlot:[196,520],yacht:[742,724],jet:[300,1046],police:[884,486],court:[934,1084],home:[1186,618]};

// ---------- random ----------
let seed=20261111;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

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
const WB={x0:Math.min(...corners.map(c=>c.x))-260,x1:Math.max(...corners.map(c=>c.x))+260,z0:Math.min(...corners.map(c=>c.z))-260,z1:Math.max(...corners.map(c=>c.z))+420};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;

// ---------- geography, in map space ----------
// the Han: a north bank and a south bank, wider round Yeouido, which sits in it as an island
const riverN=x=>662+20*Math.sin(x/260+.5)+9*Math.sin(x/97+2)-14*Math.exp(-(((x-1500)/260)**2));
const yeoBulge=x=>62*Math.exp(-(((x-570)/170)**4));
const riverS=x=>riverN(x)+142+yeoBulge(x)+8*Math.sin(x/130);
function islandSpan(x){// Yeouido's top and bottom edge at x, or null
 const t=(x-575)/178;if(Math.abs(t)>=1)return null;const f=Math.sqrt(1-t*t)**.8;
 const top=riverN(x)+58,bot=riverS(x)-24,mid=(top+bot)/2+(t>0?-6*t:0),half=(bot-top)/2*f;return [mid-half,mid+half];
}
const isIsland=m=>{const s=islandSpan(m.x);return !!s&&m.y>s[0]&&m.y<s[1];};
const isRiver=(m,pad=0)=>m.y>riverN(m.x)-pad&&m.y<riverS(m.x)+pad&&!(isIsland(m)&&pad<=0);
const LAKE=[{x:1868,y:962,rx:48,ry:30},{x:1930,y:1004,rx:42,ry:26}];// Seokchon lake by the supertall
const inLake=(m,pad=0)=>LAKE.some(l=>((m.x-l.x)/(l.rx+pad))**2+((m.y-l.y)/(l.ry+pad))**2<1);
const isWater=(m,pad=0)=>isRiver(m,pad)||inLake(m,pad);

// mountains and hills: Bukhansan along the top, Inwangsan and Bugaksan behind the palace, Namsan in the middle,
// Achasan to the east, Gwanaksan and Daemosan along the bottom
const BUMPS=[
 {x:640,y:250,rx:92,ry:118,h:92},{x:800,y:128,rx:150,ry:90,h:110},{x:1062,y:528,rx:118,ry:78,h:92},
 {x:2010,y:500,rx:140,ry:160,h:86},{x:560,y:1268,rx:270,ry:120,h:118},{x:1500,y:1250,rx:160,ry:78,h:64},
 {x:-20,y:300,rx:120,ry:150,h:70},
];
function ridgeTop(x){return 150+34*Math.sin(x/150+1)+16*Math.sin(x/53)+(x>660&&x<940?-40:0)*smooth(600,700,x)*(1-smooth(900,980,x));}
function hillH(m){
 let h=0;
 const top=ridgeTop(m.x);if(m.y<top+40)h=Math.max(h,150*Math.pow(clamp((top-m.y+40)/230,0,1),1.25));
 for(const b of BUMPS){const a=Math.atan2(m.y-b.y,m.x-b.x);const d=Math.hypot((m.x-b.x)/b.rx,(m.y-b.y)/b.ry)*(1+.13*Math.sin(a*3+b.x)+.07*Math.sin(a*5+b.y));if(d<1)h=Math.max(h,b.h*Math.pow(1-d*d,1.4));}
 if(h<=0)return 0;
 const n=Math.sin(m.x/38+m.y/61)*Math.cos(m.y/27-m.x/90)*7+Math.sin(m.x/17)*Math.cos(m.y/13)*2.5;
 return Math.max(0,h+n*Math.min(1,h/30));
}
const isHill=(m,pad=0)=>hillH(m)>(pad?0:2.5)||(pad>0&&[[pad,0],[-pad,0],[0,pad],[0,-pad]].some(([dx,dy])=>hillH({x:m.x+dx,y:m.y+dy})>2.5));
// parks: palace grounds are their own; Seoul Forest, Olympic Park, Yeouido Park, Hyochang
const PARKS=[{x:1418,y:612,rx:58,ry:30},{x:1760,y:1040,rx:70,ry:38},{x:612,y:800,rx:30,ry:44},{x:1180,y:742+0,rx:0,ry:0}].filter(p=>p.rx);
const inPark=(m,pad=0)=>PARKS.some(p=>((m.x-p.x)/(p.rx+pad))**2+((m.y-p.y)/(p.ry+pad))**2<1);
// Cheonggyecheon, the stream through downtown
const STREAM=[[760,428],[850,426],[960,431],[1060,434],[1160,431],[1250,437],[1330,446]];

function zoneOf(m){
 if(isIsland(m))return 'yeouido';
 const n=riverN(m.x);
 if(m.y<n){
  if(m.x<300)return 'media';
  if(m.x<590&&m.y<640)return 'hongdae';
  if(m.y<340&&m.x>=660&&m.x<1010)return 'hanok';
  if(m.x>=690&&m.x<1250&&m.y<580)return 'downtown';
  if(m.x>=1250&&m.x<1420&&m.y<560)return 'dongdaemun';
  if(m.x>=1420)return 'seongsu';
  return 'villa';
 }
 if(m.x<560)return m.y>930?'airport':'villa';
 if(m.x<820)return 'villa';
 if(m.x<1720){const tl=teheranDist(m);if(tl<70)return 'teheran';return 'gangnam';}
 return 'jamsil';
}

// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.0:.97;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0a1230':'#9cc9de');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const hemi=new THREE.HemisphereLight(NIGHT?'#4f62a4':'#cfe0f6',NIGHT?'#1b1630':'#cdb69a',NIGHT?0.68:0.66);scene.add(hemi);
// a low autumn sun from the south-west
const sun=new THREE.DirectionalLight(NIGHT?'#9fb2ff':'#ffe9cf',NIGHT?0.5:2.9);
sun.position.set(-1400,1800,900);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);scene.add(sun);

// ---------- textures and materials ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;
function windowTex(kind,lit){
 return canvasTex(512,512,(g,w)=>{
  const s=w/TILE;
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(lit){g.fillStyle='#000';g.fillRect(x,y,s,s);const on=rnd()<(kind==='apt'?.5:.42);if(on){g.fillStyle=pick(kind==='apt'?['#ffd89a','#ffe7bd','#fff3d8','#ffcf85','#f6f1ff']:['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#cfe4ff','#e2f0ff']);if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else if(kind==='apt')g.fillRect(x+s*.1,y+s*.25,s*.8,s*.5);else g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);}continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#c6e2f0');gr.addColorStop(.55,'#6c9fc0');gr.addColorStop(1,'#456f94');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);
    g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else if(kind==='apt'){// balconies in long bands, the way Seoul's apartment slabs look
    g.fillStyle='#f6f2ea';g.fillRect(x,y,s,s);
    g.fillStyle='#8fa9bd';g.fillRect(x+s*.06,y+s*.26,s*.88,s*.46);
    g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x+s*.06,y+s*.26,s*.88,s*.06);
    g.fillStyle='rgba(0,0,0,.1)';g.fillRect(x,y+s*.72,s,s*.08);
    if(i%4===0){g.fillStyle='#ebe5da';g.fillRect(x,y,s*.12,s);}
   }else if(kind==='brick'){
    g.fillStyle='#a8553d';g.fillRect(x,y,s,s);
    for(let r=0;r<8;r++){g.fillStyle=r%2?'rgba(0,0,0,.08)':'rgba(255,255,255,.05)';g.fillRect(x,y+r*s/8,s,s/16);}
    g.fillStyle='#2e3b45';g.fillRect(x+s*.2,y+s*.2,s*.6,s*.55);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+s*.2,y+s*.2,s*.6,s*.06);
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
const KINDS=['plain','glass','apt','brick'];
const TEX={},TEXL={};for(const k of KINDS){TEX[k]=windowTex(k);if(NIGHT)TEXL[k]=windowTex(k,true);}
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.85,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEXL[kind];m.emissiveIntensity=glass?.75:kind==='apt'?.85:.9;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){const k='g'+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.45,roughness:.5});}
// lit only at night: neutral by day
function nightGlow(day,color,i=2){const k='n'+day+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(NIGHT?color:day),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:0,roughness:.5});}

// ---------- shop signs: an atlas of Korean signboards ----------
const SIGN_WORDS=['노래방','카페','치킨','편의점','약국','호프','PC방','고기','분식','맥주','떡볶이','국밥','안경','서점','꽃집','라이브','클럽','음악','댄스','포차','네일','미용실','빵','커피','갈비','소주','김밥','댄스학원','보컬','스튜디오','닭갈비','만두'];
const SIGN_COLS=[['#d6283f','#ffffff'],['#1d56b8','#ffffff'],['#f2c230','#2a2230'],['#ffffff','#d6283f'],['#13a36b','#ffffff'],['#ff6a1f','#ffffff'],['#7a2fd6','#ffffff'],['#202530','#ffd23a'],['#ffffff','#1d56b8'],['#e2417f','#ffffff'],['#11a0c8','#ffffff'],['#202530','#ff5fae']];
const SIGN_N=64,SIGN_COLS_N=4;// 4 columns x 16 rows of horizontal boards; vertical ones are drawn rotated in the same cells
let SIGN_MAT=null;
function makeSigns(){
 const tex=canvasTex(1024,2048,(g,w,h)=>{
  const cw=w/SIGN_COLS_N,ch=h/(SIGN_N/SIGN_COLS_N);
  for(let i=0;i<SIGN_N;i++){const x=(i%SIGN_COLS_N)*cw,y=Math.floor(i/SIGN_COLS_N)*ch;const [bg,fg]=SIGN_COLS[i%SIGN_COLS.length];
   g.fillStyle=bg;g.fillRect(x,y,cw,ch);g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=4;g.strokeRect(x+2,y+2,cw-4,ch-4);
   g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`${Math.round(ch*.62)}px BHS, sans-serif`;
   const word=SIGN_WORDS[(i*7)%SIGN_WORDS.length];let size=ch*.62;while(g.measureText(word).width>cw*.86&&size>10){size*=.9;g.font=`${Math.round(size)}px BHS, sans-serif`;}
   g.fillText(word,x+cw/2,y+ch/2+2);}
 },false);
 SIGN_MAT=new THREE.MeshStandardMaterial({map:tex,roughness:.5,emissive:new THREE.Color('#ffffff'),emissiveMap:tex,emissiveIntensity:NIGHT?2.1:.06});
}

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
function quad(b,p0,p1,p2,p3,n,u,v,u0=0,v0=0){
 b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);
 b.uv.push(u0,v0,u,v0,u,v,u0,v0,u,v,u0,v);
}
// a box turned by ry about its centre: walls get window modules, the top gets the roof material
function rbox(wall,roof,cx,y0,cz,w,h,d,ry=0,mw=5,mh=4.4){
 const c=Math.cos(ry),s=Math.sin(ry),P=(lx,y,lz)=>[cx+lx*c+lz*s,y,cz-lx*s+lz*c],N=(nx,nz)=>[nx*c+nz*s,0,-nx*s+nz*c];
 const x0=-w/2,x1=w/2,z0=-d/2,z1=d/2,y1=y0+h,W=bucket(wall),R=bucket(roof||wall);
 const U=a=>a/mw/TILE,V=a=>a/mh/TILE,vb=y0/mh/TILE;
 quad(W,P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1),N(0,1),U(w),V(y1),0,vb);
 quad(W,P(x1,y0,z1),P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),N(1,0),U(d),V(y1),0,vb);
 quad(W,P(x1,y0,z0),P(x0,y0,z0),P(x0,y1,z0),P(x1,y1,z0),N(0,-1),U(w),V(y1),0,vb);
 quad(W,P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0),N(-1,0),U(d),V(y1),0,vb);
 quad(R,P(x0,y1,z1),P(x1,y1,z1),P(x1,y1,z0),P(x0,y1,z0),[0,1,0],1,1);
}
const box=(wall,roof,cx,y0,cz,w,h,d,mw,mh)=>rbox(wall,roof,cx,y0,cz,w,h,d,0,mw,mh);
// a flat board on a wall: local frame of a building, uv cell from the sign atlas
function signBoard(cx,cz,ry,lx,y,lz,w,h,cell,face){
 const c=Math.cos(ry),s=Math.sin(ry),P=(a,yy,b)=>[cx+a*c+b*s,yy,cz-a*s+b*c];
 const cw=1/SIGN_COLS_N,ch=1/(SIGN_N/SIGN_COLS_N),u0=(cell%SIGN_COLS_N)*cw,v1=1-Math.floor(cell/SIGN_COLS_N)*ch,v0=v1-ch;
 const b=bucket(SIGN_MAT);let p0,p1,p2,p3,n;
 if(face==='front'){p0=P(lx-w/2,y,lz);p1=P(lx+w/2,y,lz);p2=P(lx+w/2,y+h,lz);p3=P(lx-w/2,y+h,lz);n=[s,0,c];}
 else{p0=P(lx,y,lz+w/2);p1=P(lx,y,lz-w/2);p2=P(lx,y+h,lz-w/2);p3=P(lx,y+h,lz+w/2);n=[c,0,-s];}
 b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);
 b.uv.push(u0,v0,u0+cw,v0,u0+cw,v1,u0,v0,u0+cw,v1,u0,v1);
}
// a blade sign sticking out from a wall corner, words running down
function bladeSign(cx,cz,ry,lx,y,lz,h,cell){
 const c=Math.cos(ry),s=Math.sin(ry),P=(a,yy,b)=>[cx+a*c+b*s,yy,cz-a*s+b*c];
 const cw=1/SIGN_COLS_N,ch=1/(SIGN_N/SIGN_COLS_N),u0=(cell%SIGN_COLS_N)*cw,v1=1-Math.floor(cell/SIGN_COLS_N)*ch,v0=v1-ch;
 const b=bucket(SIGN_MAT),wd=h*.26;
 for(const side of [1,-1]){// both faces, uv turned so the text runs down the board
  const p0=P(lx,y,lz),p1=P(lx,y+h,lz),p2=P(lx,y+h,lz+wd),p3=P(lx,y,lz+wd);const n=[side*c,0,-side*s];
  if(side>0)b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);else b.pos.push(...p0,...p2,...p1,...p0,...p3,...p2);
  for(let i=0;i<6;i++)b.nor.push(...n);
  if(side>0)b.uv.push(u0,v1,u0+cw,v1,u0+cw,v0,u0,v1,u0+cw,v0,u0,v0);else b.uv.push(u0,v1,u0+cw,v0,u0+cw,v1,u0,v1,u0,v0,u0+cw,v0);
 }
}
function addGeo(mat,geo,matrix){
 const g=geo.index?geo.toNonIndexed():geo.clone();if(matrix)g.applyMatrix4(matrix);
 const b=bucket(mat),p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;
 for(let i=0;i<p.length;i++){b.pos.push(p[i]);b.nor.push(n[i]);}
 for(let i=0;i<p.length/3;i++){b.uv.push(uv?uv[i*2]:0,uv?uv[i*2+1]:0);}
}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
function flush(){for(const b of buckets.values()){if(!b.pos.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));const m=new THREE.Mesh(g,b.mat);m.castShadow=m.receiveShadow=!b.mat.transparent;scene.add(m);}}

const GEO={
 cyl:new THREE.CylinderGeometry(1,1,1,16),cyl8:new THREE.CylinderGeometry(1,1,1,8),
 gable:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,.5);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;})(),
 hip:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0),
 sphere:new THREE.SphereGeometry(1,24,16),dome:new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),
 boxg:new THREE.BoxGeometry(1,1,1),
};
// a Korean tiled roof: hipped, the slopes sagging inward and the eave corners lifting
const ROOFS=new Map();
function hanokRoof(w,d,h,lift=.16){
 const key=[w,d,h,lift].map(v=>Math.round(v*2)).join(',');if(ROOFS.has(key))return ROOFS.get(key);
 const N=7,rings=[];
 for(let k=0;k<=N;k++){const t=k/N,ins=t*d/2*.94,y=h*(1-Math.pow(1-t,1.9));const hx=Math.max(w/2-ins,w/2-d/2*.94+.01),hz=Math.max(d/2-ins,.01);
  const L=k===0?lift*h:k===1?lift*h*.35:0;rings.push([[-hx,y,hz,L],[hx,y,hz,L],[hx,y,-hz,L],[-hx,y,-hz,L]]);}
 const pos=[];
 for(let k=0;k<N;k++)for(let e=0;e<4;e++){const a=rings[k][e],b=rings[k][(e+1)%4],c=rings[k+1][(e+1)%4],dd=rings[k+1][e];
  const P=v=>[v[0],v[1]+v[3],v[2]];pos.push(...P(a),...P(b),...P(c),...P(a),...P(c),...P(dd));}
 // the ridge
 const top=rings[N],rx=top[1][0],ry=top[0][1];const rw=Math.max(.6,d*.05);
 const g1=new THREE.BufferGeometry();g1.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g1.computeVertexNormals();
 const uv=[];for(let i=0;i<pos.length/3;i++)uv.push(0,0);g1.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 const ridge=new THREE.BoxGeometry(rx*2+rw*2,rw*1.4,rw).translate(0,ry+rw*.5,0).toNonIndexed();
 const g=mergeGeometries([g1,ridge]);ROOFS.set(key,g);return g;
}

// ---------- the road network ----------
// Every road is a polyline in world space with a width. Main roads are laid by hand along the real city's lines;
// Gangnam gets its gently bent grid; the rest fills in with alleys that wander off the roads until they meet another.
const SIDE={expwy:3,grand:6,major:5,street:3,alley:0,bridge:0,island:4};
const WIDTH={expwy:30,grand:44,major:22,street:13,alley:7,bridge:26,island:16};
const ROADS=[];// {pts:[[x,z]...] world, kind, w, tunnelEnds}
const wpt=(mx,my)=>{const w=m2w(mx,my);return [w.x,w.z];};
function catmull(pts,step=8){// smooth a map-space polyline into world points every `step` world units
 const W=pts.map(p=>wpt(p[0],p[1]));if(W.length<3)return resample(W,step);
 const out=[];for(let i=0;i<W.length-1;i++){const p0=W[Math.max(0,i-1)],p1=W[i],p2=W[i+1],p3=W[Math.min(W.length-1,i+2)];
  const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),n=Math.max(2,Math.ceil(L/step));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
 out.push(W.at(-1));return out;
}
function resample(W,step=8){const out=[W[0]];for(let i=0;i<W.length-1;i++){const [ax,az]=W[i],[bx,bz]=W[i+1],L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(L/step));for(let k=1;k<=n;k++)out.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n]);}return out;}
const mOf=p=>gm(p[0],p[1]);
// split a road wherever it would run over a hill (it goes into a tunnel), into water (unless a bridge) or a plot
function addRoad(W,kind,o={}){
 const w=o.w||WIDTH[kind];let cur=[],out=[];
 const bad=p=>{const m=mOf(p);if(kind!=='bridge'&&isWater(m,kind==='alley'?3:1))return 'w';if(hillH(m)>(kind==='expwy'?2:4))return 'h';if(!o.keepPlots&&plotAt(p[0],p[1],w/2))return 'p';return '';};
 let lastBad='';
 for(const p of W){const b=bad(p);if(!b){if(!cur.length)cur.start=lastBad;cur.push(p);}else{if(cur.length>3){cur.end=b;out.push(cur);}cur=[];lastBad=b;}}
 if(cur.length>3){cur.end='';out.push(cur);}
 for(const c of out){const len=c.length;let L=0;for(let i=1;i<len;i++)L+=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);if(L<(o.min||20))continue;
  const r={pts:c,kind,w,len:L,tunnel:[c.start==='h',c.end==='h'],y:o.y||0};ROADS.push(r);rasterRoad(r);}
}

// ---------- occupancy: what's on each 3x3 cell of ground ----------
const CELL=3,GX=Math.ceil((WB.x1-WB.x0)/CELL),GZ=Math.ceil((WB.z1-WB.z0)/CELL);
const occ=new Uint8Array(GX*GZ);// 0 free, 1 road, 2 building, 3 blocked (water, hill, park, plot)
const roadAng=new Float32Array(GX*GZ),roadId=new Int32Array(GX*GZ).fill(-1);
const ci=(x,z)=>{const i=Math.floor((x-WB.x0)/CELL),j=Math.floor((z-WB.z0)/CELL);return i<0||j<0||i>=GX||j>=GZ?-1:j*GX+i;};
function rasterRoad(r){
 const id=ROADS.indexOf(r),rad=r.w/2+SIDE[r.kind]+(r.kind==='alley'?.5:1);
 for(let i=0;i<r.pts.length-1;i++){const [ax,az]=r.pts[i],[bx,bz]=r.pts[i+1],ang=Math.atan2(bz-az,bx-ax);
  const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(L/2));
  for(let k=0;k<=n;k++){const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n;
   for(let dz=-rad;dz<=rad;dz+=CELL*.8)for(let dx=-rad;dx<=rad;dx+=CELL*.8){if(dx*dx+dz*dz>rad*rad)continue;const c=ci(x+dx,z+dz);if(c<0||occ[c]===3&&r.kind!=='bridge')continue;if(r.kind==='bridge'&&occ[c]===3)continue;if(occ[c]!==1){occ[c]=1;roadAng[c]=ang;roadId[c]=id;}}}}
}
function markRect(cx,cz,w,d,ry,val,pad=0){// mark a turned rectangle
 const c=Math.cos(ry),s=Math.sin(ry),R=Math.hypot(w,d)/2+pad;
 for(let z=cz-R;z<=cz+R;z+=CELL*.7)for(let x=cx-R;x<=cx+R;x+=CELL*.7){const dx=x-cx,dz=z-cz,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<=w/2+pad&&Math.abs(lz)<=d/2+pad){const k=ci(x,z);if(k>=0&&occ[k]!==1)occ[k]=val;}}
}
function rectFree(cx,cz,w,d,ry,pad=1){
 const c=Math.cos(ry),s=Math.sin(ry),R=Math.hypot(w,d)/2+pad;
 for(let z=cz-R;z<=cz+R;z+=CELL*.7)for(let x=cx-R;x<=cx+R;x+=CELL*.7){const dx=x-cx,dz=z-cz,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<=w/2+pad&&Math.abs(lz)<=d/2+pad){const k=ci(x,z);if(k<0||occ[k])return false;}}
 return true;
}
const plots=[];// landmark ground, world rects
const plotAt=(x,z,pad=0)=>plots.some(p=>{if(!(x>p.x0-pad&&x<p.x1+pad&&z>p.z0-pad&&z<p.z1+pad))return false;if(!p.ry)return true;
 const c=Math.cos(p.ry),s=Math.sin(p.ry),dx=x-p.cx,dz=z-p.cz,lx=dx*c-dz*s,lz=dx*s+dz*c;return Math.abs(lx)<p.hx+pad&&Math.abs(lz)<p.hz+pad;});
function blockStatic(){
 for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const x=WB.x0+(i+.5)*CELL,z=WB.z0+(j+.5)*CELL,m=gm(x,z);
  if(isWater(m,2)||hillH(m)>1.2||inPark(m,2)||plotAt(x,z,2))occ[j*GX+i]=3;}
}

// ---------- hand-laid main roads, map coords ----------
const along=(f,x0,x1,dx=20)=>{const o=[];for(let x=x0;x<=x1;x+=dx)o.push([x,f(x)]);return o;};
const NORTH_EXP=x=>riverN(x)-20,SOUTH_EXP=x=>riverS(x)+20;
const BRIDGES=[// north x, south x, style
 [244,226,'plain'],[398,392,'arch'],[548,550,'plain'],[700,694,'plain'],[904,910,'arches'],[1012,1022,'blue'],[1124,1132,'banpo'],[1302,1292,'plain'],[1404,1412,'blue'],[1504,1508,'truss'],[1700,1702,'plain'],[1804,1796,'plain'],[1934,1926,'olympic'],
];
function mainRoads(){
 addRoad(catmull(along(NORTH_EXP,-160,2160)),'expwy');
 addRoad(catmull(along(SOUTH_EXP,-160,2160)),'expwy');
 // Naebu Expressway along the foot of the mountains, then the ring road east
 addRoad(catmull(along(x=>ridgeTop(x)+86+(x>860&&x<1000?20:0),-140,520,30)),'major');
 addRoad(catmull(along(x=>ridgeTop(x)+84,880,2160,30)),'major');
 // Sejong-daero from the palace gate down past City Hall and Seoul Station to the Hangang Bridge
 addRoad(catmull([[790,330],[792,380],[796,430],[801,480],[812,530],[834,575],[868,615],[904,NORTH_EXP(904)]]),'grand',{w:40});
 // Jongno and Euljiro run east from Gwanghwamun
 addRoad(catmull([[560,392],[700,398],[820,402],[960,404],[1100,398],[1220,392],[1330,388],[1450,396],[1600,400],[1780,392],[2160,378]]),'major');
 addRoad(catmull([[798,456],[900,458],[1000,460],[1100,457],[1190,460]]),'major');
 // Mapo-daero to the Mapo Bridge, Yanghwa-ro through Hongdae, Sinchon-ro
 addRoad(catmull([[812,530],[740,560],[668,596],[606,628],[552,NORTH_EXP(552)]]),'major');
 addRoad(catmull([[200,596],[300,568],[400,540],[500,520],[600,516],[700,532],[812,530]]),'major');
 addRoad(catmull([[300,404],[420,388],[560,392]]),'major');
 addRoad(catmull([[330,300],[346,380],[372,470],[396,560],[398,NORTH_EXP(398)]]),'major');
 // east: Wangsan-ro, Cheonho-daero, Ttukseom-ro, Dongil-ro
 addRoad(catmull([[1330,388],[1420,360],[1540,340],[1680,322],[1850,312],[2160,296]]),'major');
 addRoad(catmull([[1450,396],[1500,440],[1620,452],[1760,440],[1900,432],[2160,428]]),'major');
 addRoad(catmull([[1330,604],[1420,588],[1520,592],[1640,594],[1780,592],[1934,NORTH_EXP(1934)-4],[2160,584]].filter(p=>p[1]<NORTH_EXP(p[0])-6)),'major');
 addRoad(catmull([[1700,320],[1716,420],[1712,520],[1704,NORTH_EXP(1704)]]),'major');
 addRoad(catmull([[1504,NORTH_EXP(1504)],[1494,560],[1476,470],[1450,396]]),'street');
 // south-west: the airport road and Yeongdeungpo
 addRoad(catmull([[-160,936],[100,930],[300,926],[480,912],[620,900],[760,896],[880,900]]),'major');
 addRoad(catmull([[392,SOUTH_EXP(392)],[400,900],[420,1000],[460,1100],[470,1260]]),'major');
 addRoad(catmull([[694,SOUTH_EXP(694)],[700,940],[690,1040],[700,1140],[720,1260]]),'major');
 addRoad(catmull([[550,SOUTH_EXP(550)],[560,920],[600,1000],[620,1080]]),'street');
 // Jamsil: Olympic-ro and Songpa-daero
 addRoad(catmull([[1796,SOUTH_EXP(1796)],[1800,880],[1830,1000],[1860,1100],[1880,1260]]),'major');
 addRoad(catmull([[1720,872],[1860,866],[1990,868],[2160,860]]),'major');
 addRoad(catmull([[1926,SOUTH_EXP(1926)],[1990,930],[2040,1040],[2080,1260]]),'major');
 // Yeouido: round the island and down the middle
 {const ring=[];for(let a=0;a<=Math.PI*2+.01;a+=.12){const x=575+Math.cos(a)*150,s=islandSpan(x);if(!s)continue;const mid=(s[0]+s[1])/2,half=(s[1]-s[0])/2-12;ring.push([x,mid+Math.sin(a)*Math.max(0,half)]);}addRoad(catmull(ring,8),'island');}
 {const pts=[];for(let x=440;x<=710;x+=30){const s=islandSpan(x);if(s)pts.push([x,(s[0]+s[1])/2]);}addRoad(catmull(pts),'island');}
}
// bridges: straight decks from expressway to expressway
function bridges(){
 for(const [xn,xs,style] of BRIDGES){
  const a=[xn,NORTH_EXP(xn)],b=[xs,SOUTH_EXP(xs)];
  const isl=islandSpan((xn+xs)/2);
  const W=resample([wpt(...a),wpt(...b)],6);
  ROADS.push({pts:W,kind:'bridge',w:WIDTH.bridge,len:Math.hypot(W.at(-1)[0]-W[0][0],W.at(-1)[1]-W[0][1]),tunnel:[false,false],style,island:!!isl});
 }
}
// Gangnam's grid, bent a little, turned to Teheran-ro
const TEH=[wpt(1140,1012),wpt(1720,876)];
const tehAng=Math.atan2(TEH[1][1]-TEH[0][1],TEH[1][0]-TEH[0][0]);
function teheranDist(m){const w=m2w(m.x,m.y);const ux=Math.cos(tehAng),uz=Math.sin(tehAng);const dx=w.x-TEH[0][0],dz=w.z-TEH[0][1];return Math.abs(-dx*uz+dz*ux)*.62;}
function gangnamGrid(){
 const ux=Math.cos(tehAng),uz=Math.sin(tehAng),vx=-uz,vz=ux;const [ox,oz]=TEH[0];
 const inG=m=>m.x>826&&m.x<1730&&m.y>riverS(m.x)+92&&m.y<1250;
 const lines=(dirx,dirz,offx,offz,step,n0,n1,majorEvery)=>{for(let k=n0;k<=n1;k++){const pts=[];const bx=ox+offx*k*step,bz=oz+offz*k*step;
  for(let t=-1600;t<=1600;t+=8){const bend=Math.sin(t/260+k)*7;const p=[bx+dirx*t+offx*bend,bz+dirz*t+offz*bend];if(inG(mOf(p)))pts.push(p);else if(pts.length){if(pts.length>4)addRoad(pts.slice(),k%majorEvery===0?'major':'street');pts.length=0;}}
  if(pts.length>4)addRoad(pts,k%majorEvery===0?'major':'street');}};
 lines(ux,uz,vx,vz,150,-8,6,2);// along Teheran-ro
 lines(vx,vz,ux,uz,170,-6,8,2);// across it
}
const SW_ANG=tehAng+.35;
function southwestGrid(){
 const ux=Math.cos(SW_ANG),uz=Math.sin(SW_ANG),vx=-uz,vz=ux;const [ox,oz]=wpt(620,1010);
 const inG=m=>m.x>480&&m.x<826&&m.y>riverS(m.x)+40&&m.y<1250&&!(m.y>890&&m.x<540);
 for(const [dx,dz,ex,ez,step] of [[ux,uz,vx,vz,150],[vx,vz,ux,uz,170]])for(let k=-5;k<=5;k++){const pts=[];const bx=ox+ex*k*step,bz=oz+ez*k*step;
  for(let t=-1200;t<=1200;t+=8){const bend=Math.sin(t/200+k*2)*10;const p=[bx+dx*t+ex*bend,bz+dz*t+ez*bend];if(inG(mOf(p)))pts.push(p);else if(pts.length){if(pts.length>4)addRoad(pts.slice(),'street');pts.length=0;}}
  if(pts.length>4)addRoad(pts,'street');}
}
// alleys wander off existing roads until they meet another road
const NO_ALLEY=new Set(['airport','teheran']);
function alleys(n){
 const starts=ROADS.filter(r=>r.kind!=='expwy'&&r.kind!=='bridge');
 let made=0;
 for(let tries=0;tries<n*6&&made<n;tries++){
  const r=pick(starts.length?starts:ROADS);if(r.kind==='expwy'||r.kind==='bridge')continue;
  const i=Math.floor(rr(1,r.pts.length-1)),[ax,az]=r.pts[i-1],[bx,bz]=r.pts[i];const ang=Math.atan2(bz-az,bx-ax);
  const side=rnd()<.5?1:-1;let h=ang+side*(Math.PI/2+rr(-.35,.35));
  const m0=mOf(r.pts[i]);const zone=zoneOf(m0);if(NO_ALLEY.has(zone))continue;
  const wig=zone==='gangnam'?.006:zone==='hanok'?.03:.018;let kk=rr(-wig,wig)*2;
  const start=r.pts[i],off=r.w/2+SIDE[r.kind];let x=start[0]+Math.cos(h)*off,z=start[1]+Math.sin(h)*off;
  const pts=[[start[0],start[1]],[x,z]];let ok=false,steps=0;const maxLen=rr(60,zone==='hanok'?150:260);
  while(steps*6<maxLen){
   kk=clamp(kk+rr(-wig,wig),-wig*4,wig*4);h+=kk;x+=Math.cos(h)*6;z+=Math.sin(h)*6;steps++;const c=ci(x,z);if(c<0)break;
   if(occ[c]===3||occ[c]===2)break;
   if(occ[c]===1&&steps>3&&roadId[c]!==ROADS.indexOf(r)){pts.push([x,z]);ok=true;break;}
   pts.push([x,z]);
  }
  if(!ok&&(steps<8||rnd()<.75))continue;// keep some dead ends, the way real alleys stop
  const before=ROADS.length;addRoad(pts,'alley',{min:24});if(ROADS.length>before)made++;
 }
}

// ---------- the ground painting ----------
const CW=+(Q.get("cw")||7168),cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0);
const cx=x=>(x-WB.x0)*cs,cz=z=>(z-WB.z0)*cs;
let groundCanvas,G,lightCanvas,LG;// LG: the night's light on the ground (street lamps, neon spill, reflections), half size, drawn as glow
function mapPath(g,pts,close=true){g.beginPath();pts.forEach(([mx,my],i)=>{const w=m2w(mx,my);i?g.lineTo(cx(w.x),cz(w.z)):g.moveTo(cx(w.x),cz(w.z));});if(close)g.closePath();}
function worldPath(g,pts,close=false){g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));if(close)g.closePath();}
function worldRect(g,x0,z0,x1,z1){g.fillRect(cx(x0),cz(z0),(x1-x0)*cs,(z1-z0)*cs);}
function turnedRect(g,x,z,w,d,ry){g.save();g.translate(cx(x),cz(z));g.rotate(-ry);g.fillRect(-w/2*cs,-d/2*cs,w*cs,d*cs);g.restore();}
function mapEllipse(g,p,pad=0){const pts=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2;pts.push([p.x+Math.cos(a)*(p.rx+pad),p.y+Math.sin(a)*(p.ry+pad)]);}mapPath(g,pts);}
const ZONE_TINT={villa:'#cfc8bd',hongdae:'#cdc5bf',downtown:'#cac6c0',hanok:'#d0c6b4',dongdaemun:'#cbc6bf',seongsu:'#cec4b8',media:'#cbc9c2',yeouido:'#cbcac4',gangnam:'#cccac4',teheran:'#c9c9c5',jamsil:'#ccc9c1',airport:'#b7bd99'};
function paintGround(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;const g=G=c.getContext('2d');
 if(NIGHT){lightCanvas=document.createElement('canvas');lightCanvas.width=c.width/2;lightCanvas.height=Math.ceil(c.height/2);LG=lightCanvas.getContext('2d');LG.fillStyle='#000';LG.fillRect(0,0,lightCanvas.width,lightCanvas.height);LG.setTransform(.5,0,0,.5,0,0);LG.globalCompositeOperation='lighter';}
 g.fillStyle='#cdc8be';g.fillRect(0,0,c.width,c.height);
 // a faint tint per district
 for(let z=WB.z0;z<WB.z1;z+=12)for(let x=WB.x0;x<WB.x1;x+=12){const m=gm(x+6,z+6);g.fillStyle=ZONE_TINT[zoneOf(m)]||'#d8d3ca';worldRect(g,x,z,x+12.5,z+12.5);}
 for(let i=0;i<70000;i++){g.fillStyle=`rgba(${rnd()<.5?255:110},${rnd()<.5?250:105},${rnd()<.5?240:100},.05)`;g.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
}
function riverPoly(){const pts=[];for(let x=-500;x<=2500;x+=8)pts.push([x,riverN(x)]);for(let x=2500;x>=-500;x-=8)pts.push([x,riverS(x)]);return pts;}
function islandPoly(pad=0){const top=[],bot=[];for(let x=380;x<=770;x+=4){const s=islandSpan(x);if(!s)continue;top.push([x,s[0]-pad]);bot.push([x,s[1]+pad]);}return [...top,...bot.reverse()];}
function paintWater(){
 const g=G;g.lineJoin='round';g.lineCap='round';
 // riverside parks: a strip of grass and a bike path between the expressway and the embankment
 const bank=(f,off)=>along(x=>f(x)+off,-500,2500,8);
 for(const [f,s] of [[riverN,-1],[riverS,1]]){
  g.strokeStyle='#b5c08f';g.lineWidth=34*cs;mapPath(g,bank(f,s*7),false);g.stroke();
  g.strokeStyle='#c98a74';g.lineWidth=3.2*cs;mapPath(g,bank(f,s*9),false);g.stroke();// bike path
  g.strokeStyle='#e9e2d2';g.lineWidth=2.4*cs;mapPath(g,bank(f,s*4),false);g.stroke();
 }
 g.fillStyle='#bfb6a2';mapPath(g,riverPoly());g.fill();// embankment stone
 const top=m2w(0,620),bot=m2w(0,900);
 const gr=g.createLinearGradient(0,cz(top.z),0,cz(bot.z));gr.addColorStop(0,'#3e8fac');gr.addColorStop(.5,'#3584a3');gr.addColorStop(1,'#2c7393');
 g.save();mapPath(g,riverPoly());g.clip();
 g.fillStyle=gr;const inset=[];for(let x=-500;x<=2500;x+=8)inset.push([x,riverN(x)+3]);for(let x=2500;x>=-500;x-=8)inset.push([x,riverS(x)-3]);mapPath(g,inset);g.fill();
 for(let i=0;i<2600;i++){const mx=rr(-200,2200),my=rr(600,920);if(!isRiver({x:mx,y:my},-6))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.05,.18)})`;g.fillRect(cx(w.x),cz(w.z),rr(8,26)*cs,1.1*cs);}
 g.restore();
 // Yeouido back on top as land, with its own green edge
 g.fillStyle='#bfb6a2';mapPath(g,islandPoly(3));g.fill();g.fillStyle='#b5c08f';mapPath(g,islandPoly(0));g.fill();g.fillStyle=ZONE_TINT.yeouido;mapPath(g,islandPoly(-8));g.fill();
 // Seokchon lake
 for(const l of LAKE){g.fillStyle='#bfb6a2';mapEllipse(g,l,4);g.fill();}
 for(const l of LAKE){g.fillStyle='#3d8fae';mapEllipse(g,l);g.fill();}
 // parks
 for(const p of PARKS){g.fillStyle='#b9c08c';mapEllipse(g,p,4);g.fill();g.fillStyle='#adbd83';mapEllipse(g,p);g.fill();
  g.strokeStyle='#ebe3d0';g.lineWidth=3*cs;mapPath(g,[[p.x-p.rx,p.y],[p.x-p.rx*.3,p.y-p.ry*.4],[p.x+p.rx*.2,p.y+p.ry*.3],[p.x+p.rx,p.y-p.ry*.1]],false);g.stroke();}
 // Cheonggyecheon: stone banks and a ribbon of water
 g.strokeStyle='#cfc8b8';g.lineWidth=16*cs;mapPath(g,STREAM,false);g.stroke();
 g.strokeStyle='#4f9fbd';g.lineWidth=6*cs;mapPath(g,STREAM,false);g.stroke();
}
function paintRoads(){
 const g=G;g.lineJoin='round';g.lineCap='round';
 const order=['alley','street','island','major','grand','expwy'];
 const land=ROADS.filter(r=>r.kind!=='bridge');
 // sidewalks
 for(const k of order)for(const r of land.filter(r=>r.kind===k)){if(!SIDE[k])continue;g.strokeStyle=k==='expwy'?'#c9c4b8':'#e6e0d4';g.lineWidth=(r.w+SIDE[k]*2)*cs;worldPath(g,r.pts);g.stroke();}
 // surfaces
 for(const k of order)for(const r of land.filter(r=>r.kind===k)){g.strokeStyle=k==='alley'?'#bdb7ad':'#5a5d65';g.lineWidth=r.w*cs;worldPath(g,r.pts);g.stroke();}
 // markings: yellow centre lines, white lane dashes
 for(const r of land){if(r.kind==='alley')continue;
  if(r.kind==='street'){g.setLineDash([6*cs,6*cs]);g.strokeStyle='#e9e4d6';g.lineWidth=.7*cs;worldPath(g,r.pts);g.stroke();g.setLineDash([]);continue;}
  if(r.kind==='grand'){// a stone plaza down the middle near the palace, a planted median further south
   continue;}
  const off=r.kind==='expwy'?1.2:.9;
  for(const s of [-1,1]){g.strokeStyle='#f0c548';g.lineWidth=.6*cs;worldPath(g,offsetLine(r.pts,s*off));g.stroke();}
  g.setLineDash([7*cs,7*cs]);g.strokeStyle='#efece4';g.lineWidth=.6*cs;
  const lanes=r.kind==='expwy'?[-9,-4.5,4.5,9]:[-5.5,5.5];for(const o of lanes){worldPath(g,offsetLine(r.pts,o));g.stroke();}
  g.setLineDash([]);
 }
 // Sejong-daero: Gwanghwamun Square down the middle, then a planted median
 for(const r of land.filter(r=>r.kind==='grand')){
  const sq=r.pts.filter(p=>mOf(p).y<440),rest=r.pts.filter(p=>mOf(p).y>=436);
  g.strokeStyle='#e7dfcf';g.lineWidth=24*cs;worldPath(g,sq);g.stroke();
  g.strokeStyle='#d9cfba';g.lineWidth=1*cs;g.setLineDash([3*cs,5*cs]);g.lineWidth=20*cs;worldPath(g,sq);g.stroke();g.setLineDash([]);
  g.strokeStyle='#e6e0d4';g.lineWidth=6*cs;worldPath(g,rest);g.stroke();g.strokeStyle='#a9b47e';g.lineWidth=4*cs;worldPath(g,rest);g.stroke();
  g.setLineDash([7*cs,7*cs]);g.strokeStyle='#efece4';g.lineWidth=.6*cs;for(const o of [-14,-8,8,14]){worldPath(g,offsetLine(r.pts,o));g.stroke();}g.setLineDash([]);
 }
 // zebra crossings on the bigger roads, every so often and where roads end at another
 g.fillStyle='#f3efe6';
 for(const r of land){if(r.kind==='alley'||r.kind==='expwy')continue;
  const every=r.kind==='street'?0:120;let acc=0;
  const zebra=(i)=>{const [ax,az]=r.pts[Math.max(0,i-1)],[bx,bz]=r.pts[Math.min(r.pts.length-1,i+1)];const ang=Math.atan2(bz-az,bx-ax);const [x,z]=r.pts[i];
   for(let k=-r.w/2+1;k<r.w/2-1;k+=2.6){const px=x-Math.sin(ang)*k,pz=z+Math.cos(ang)*k;turnedRect(g,px,pz,4,1.3,-ang);}};
  if(r.kind!=='island'){zebra(Math.min(3,r.pts.length-1));zebra(Math.max(0,r.pts.length-4));}
  if(every)for(let i=1;i<r.pts.length;i++){acc+=Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]);if(acc>every){acc=0;zebra(i);}}
 }
}
function offsetLine(pts,o){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [p[0]-(b[1]-a[1])/L*o,p[1]+(b[0]-a[0])/L*o];});}
function paintPlots(){
 const g=G;for(const p of plots){if(!p.surface)continue;if(p.ry){g.fillStyle='#e6e0d4';turnedRect(g,p.cx,p.cz,p.hx*2+6,p.hz*2+6,p.ry);g.fillStyle=p.surface;turnedRect(g,p.cx,p.cz,p.hx*2,p.hz*2,p.ry);continue;}g.fillStyle='#e6e0d4';worldRect(g,p.x0-3,p.z0-3,p.x1+3,p.z1+3);g.fillStyle=p.surface;worldRect(g,p.x0,p.z0,p.x1,p.z1);}
}

// ---------- terrain: the mountains in autumn ----------
function buildHills(){
 const x0=WB.x0,x1=WB.x1,z0=WB.z0,z1=WB.z1;
 const geo=new THREE.PlaneGeometry(x1-x0,z1-z0,420,300);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2);
 const p=geo.attributes.position,col=[];const c=new THREE.Color(),rock=new THREE.Color('#bdb6aa'),rust=new THREE.Color('#a8673a'),ochre=new THREE.Color('#b58f45'),olive=new THREE.Color('#7d7e48'),pine=new THREE.Color('#5d6b42');
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),m=gm(x,z);const h=hillH(m);p.setY(i,h>0?h:-3);
  const n1=Math.sin(x*.045+z*.02)*Math.cos(z*.05-x*.013),n2=Math.sin(x*.11)*Math.cos(z*.09);
  c.set('#9c8a5a');c.lerp(n1>.2?rust:n1<-.3?pine:ochre,.45+.25*Math.abs(n2));if(n2>.55)c.lerp(olive,.4);
  const rocky=smooth(70,120,h)*(m.y<ridgeTop(m.x)+60?1:.35);c.lerp(rock,rocky*(.6+.4*Math.max(0,n2)));
  c.offsetHSL(0,0,(Math.sin(x*.3)*Math.cos(z*.27))*.025);col.push(c.r,c.g,c.b);}
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 const mm=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,emissive:new THREE.Color(NIGHT?'#0e1428':'#000'),emissiveIntensity:1}));mm.receiveShadow=mm.castShadow=true;scene.add(mm);
 // autumn woods on the slopes, thinning near the granite tops; a few pines
 for(let i=0;i<13000;i++){const mx=rr(-60,2060),my=rr(-60,1300),m={x:mx,y:my};const h=hillH(m);if(h<4)continue;
  if(Math.hypot(mx-1062,my-500)<26)continue;// the tower's summit
  const rocky=smooth(75,125,h)*(my<ridgeTop(mx)+60?1:.3);if(rnd()<rocky*.9||rnd()<.1)continue;const w=m2w(mx,my);tree(w.x,w.z,rr(.7,1.15),h-1.2,rnd()<.16?'pine':'autumn');}
 // granite outcrops on Bukhansan
 for(let i=0;i<260;i++){const mx=rr(0,2000),my=rr(-40,200),m={x:mx,y:my};const h=hillH(m);if(h<85)continue;const w=m2w(mx,my);const s=rr(5,14);addGeo(flatMat(pick(['#c9c3b7','#bab3a6','#d2ccc0'])),new THREE.IcosahedronGeometry(1,0),new THREE.Matrix4().compose(new THREE.Vector3(w.x,h-1,w.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(),rnd()*6,rnd())),new THREE.Vector3(s,s*.6,s*.8)));}
}
const groundY=(x,z)=>hillH(gm(x,z));

// ---------- trees ----------
const trees=[];
function tree(x,z,s=1,y=0,kind='park'){trees.push({x,z,s,y,kind});}
const TREE_COLS={
 autumn:['#c9772f','#d89a3a','#b9582e','#a06c39','#7b8346','#e2b24a','#a84d2c','#c48a3e','#5f6f43'],
 ginkgo:['#f2c63a','#ebb92e','#f6d24c','#e6b432'],
 park:['#c98a3a','#7f9248','#d8a944','#9d6a37','#6f8a48','#b8603a'],
 pine:['#4e6a40','#56723f','#476239'],
 willow:['#9fae5c','#a8b562'],
};
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),coneG=new THREE.ConeGeometry(1,2.2,7).translate(0,.4,0),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const round=trees.filter(t=>t.kind!=='pine'),pines=trees.filter(t=>t.kind==='pine');
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),round.length),cone=new THREE.InstancedMesh(coneG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),Math.max(1,pines.length));
 const trunk=new THREE.InstancedMesh(trunkG,flatMat('#6e5236'),trees.length);
 const m=new THREE.Matrix4(),c=new THREE.Color();let ti=0;
 round.forEach((t,i)=>{const s=t.s*rr(5,7.2),tall=t.kind==='ginkgo'?1.35:1;m.compose(new THREE.Vector3(t.x,t.y+s*1.2*tall+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s*(t.kind==='ginkgo'?.8:1),s*rr(.85,1.1)*tall,s*(t.kind==='ginkgo'?.8:1)));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(TREE_COLS[t.kind]||TREE_COLS.park)).offsetHSL(0,0,rr(-.04,.04)));
  m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(ti++,m);});
 pines.forEach((t,i)=>{const s=t.s*rr(4.5,6);m.compose(new THREE.Vector3(t.x,t.y+s*1.3+2,t.z),new THREE.Quaternion(),new THREE.Vector3(s,s*1.2,s));cone.setMatrixAt(i,m);cone.setColorAt(i,c.set(pick(TREE_COLS.pine)));m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.5,s*1.4,s*.5));trunk.setMatrixAt(ti++,m);});
 for(const o of [crown,trunk,cone]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}

// ---------- landmarks ----------
const LANDMARKS={};// id -> {grp, plot, w}
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d,ry=0)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d,ry));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
// a turned group on the map; its ground is kept clear of the generic city
function place(mx,my,hx,hz,build,o={}){
 const w=m2w(mx,my),S=o.s||1.5,grp=new THREE.Group();build(grp);grp.scale.setScalar(S);grp.position.set(w.x,o.y||0,w.z);grp.rotation.y=o.ry||0;
 grp.traverse(q=>{if(q.isMesh&&!q.material.transparent){q.castShadow=q.receiveShadow=true;}});scene.add(grp);
 hx*=S;hz*=S;const ry=o.ry||0,c=Math.abs(Math.cos(ry)),s=Math.abs(Math.sin(ry)),ex=hx*c+hz*s,ez=hx*s+hz*c;
 const plot={x0:w.x-ex,x1:w.x+ex,z0:w.z-ez,z1:w.z+ez,cx:w.x,cz:w.z,hx,hz,ry,surface:o.surface===undefined?'#d9d3c7':o.surface};
 plots.push(plot);return {grp,plot,w};
}
function landmark(id,hx,hz,build,o={}){const m=PLACES[id];LANDMARKS[id]=place(m[0],m[1]+(o.dy||0),hx,hz,build,o);}
const WHITE=flatMat('#f6f2ea'),STONE=flatMat('#e3dccd'),GOLD=flatMat('#f0c04e',{metalness:.25,roughness:.35}),DARK=flatMat('#3a3446'),GLASSD=flatMat('#4b7396',{roughness:.2,metalness:.4});
const TILE_ROOF=flatMat('#4a4e55',{roughness:.7}),RED_COL=flatMat('#a8352c'),DANCHEONG=flatMat('#3f8a77'),PAPER=flatMat('#efe6d2');
// a hanok hall: stone base, red posts, green-painted bracket band, tiled roof (two tiers when grand)
function hall(g,x,z,w,d,h,o={}){
 const base=o.base||1.2,ry=o.ry||0;const grp=new THREE.Group();grp.position.set(x,o.y||0,z);grp.rotation.y=ry;g.add(grp);
 bx(grp,STONE,0,0,0,w+4,base,d+4);
 bx(grp,o.wall||PAPER,0,base,0,w-2,h,d-2);
 const nc=Math.max(2,Math.round(w/6));for(let i=0;i<nc;i++){const px=-w/2+1+i*(w-2)/(nc-1);for(const pz of [d/2-.6,-d/2+.6])grp.add(mesh(GEO.cyl8,RED_COL,px,base+h/2,pz,.7,h,.7));}
 bx(grp,DANCHEONG,0,base+h-1.2,0,w-.6,1.4,d-.6);
 if(o.tiers===2){grp.add(mesh(hanokRoof(w+7,d+7,h*.45,.14),TILE_ROOF,0,base+h,0));bx(grp,o.wall||PAPER,0,base+h+h*.3,0,w*.7,h*.6,d*.6);bx(grp,DANCHEONG,0,base+h+h*.8,0,w*.7+.4,1.2,d*.6+.4);grp.add(mesh(hanokRoof(w*.7+7,d*.6+7,h*.62,.18),TILE_ROOF,0,base+h+h*.9,0));}
 else grp.add(mesh(hanokRoof(w+6,d+6,h*.7,.17),TILE_ROOF,0,base+h,0));
 return grp;
}
function buildPalace(g){
 // Gyeongbokgung: the walled compound, Gwanghwamun at the front, the throne hall in its cloister, the pond pavilion
 const W=184,D=236;
 const wallM=flatMat('#d9cdb5');
 for(const [x,z,w,d] of [[0,-D/2,W,3],[-W/2,0,3,D],[W/2,0,3,D],[-W/4-14,D/2,W/2-28,3],[W/4+14,D/2,W/2-28,3]]){bx(g,wallM,x,0,z,w,6,d);bx(g,TILE_ROOF,x,6,z,w+1.6,1.4,d+1.6);}
 // Gwanghwamun: stone base with three arches and a double roof
 bx(g,flatMat('#cdc2ab'),0,0,D/2,46,12,12);for(const x of [-12,0,12])bx(g,flatMat('#2d2a2a'),x,0,D/2+6.05,x?6:7.4,x?7:8.4,.2);
 hall(g,0,D/2,30,9,6,{y:12,base:.6,tiers:2});
 // Heungnyemun and the inner court
 hall(g,0,D/2-56,32,10,7,{base:1});
 const court=[0,-14],cw=118,cd=100;
 for(const [x,z,w,d] of [[0,court[1]-cd/2,cw,6],[0,court[1]+cd/2,cw,6],[-cw/2,court[1],6,cd],[cw/2,court[1],6,cd]]){bx(g,PAPER,x,0,z,w,5,d);g.add(mesh(hanokRoof(w+3,d+3,3.4,.06),TILE_ROOF,x,5,z));}
 hall(g,0,court[1]+cd/2,22,8,6,{base:.8});
 // Geunjeongjeon on its two-tier platform
 bx(g,flatMat('#ddd4c1'),0,0,court[1]-8,66,2.2,48);bx(g,flatMat('#e4dccb'),0,2.2,court[1]-10,54,2.2,38);
 hall(g,0,court[1]-12,40,24,11,{y:4.4,base:.6,tiers:2});
 // halls behind
 for(const [x,z,w,d,h] of [[0,-86,30,16,7],[-26,-104,22,12,6],[26,-104,22,12,6],[0,-108,26,12,6.5],[56,-40,24,14,6],[60,18,18,12,5.5],[-56,62,22,12,6],[64,70,20,12,5.5]])hall(g,x,z,w,d,h);
 // Gyeonghoeru: the pavilion standing in its pond
 const pond=mesh(GEO.boxg,new THREE.MeshStandardMaterial({color:'#3f8fa8',roughness:.12,metalness:.1,envMap:ENV,envMapIntensity:.3}),-64,.25,-38,46,.5,52);g.add(pond);
 bx(g,STONE,-64,0,-38,48,.3,54);g.add(pond);
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)g.add(mesh(GEO.boxg,STONE,-76+i*4.8,3,-46+j*5.4,1.4,6,1.4));
 hall(g,-64,-38,28,20,5,{y:6,base:.6,wall:flatMat('#e9dfc8')});
}
function buildGwanghwamunSquare(g){
 // King Sejong seated in gold, Admiral Yi on his column further down
 bx(g,STONE,0,0,0,10,3,8);g.add(mesh(GEO.sphere,GOLD,0,6,0,3.2,3.6,2.6));g.add(mesh(GEO.sphere,GOLD,0,10.6,0,1.6,1.8,1.6));
 bx(g,STONE,0,0,44,5,12,5);g.add(mesh(GEO.cyl8,flatMat('#3d4a48',{metalness:.4,roughness:.5}),0,15,44,1.6,6,1.6));g.add(mesh(GEO.sphere,flatMat('#3d4a48'),0,19,44,1.3,1.3,1.3));
 for(const z of [14,24,34])for(const x of [-6,6])g.add(mesh(GEO.cyl8,flatMat('#5b7fb0',{transparent:true,opacity:.0}),x,0,z,.1,.1,.1));
}
function buildNamsanTower(g){
 // N Seoul Tower: the shaft, the observation pod, the striped mast
 const shaft=nightGlow('#e8e6e1','#8f7bff',.55),podGlass=nightGlow('#7a95b0','#ffd9a0',1.4);
 bx(g,WHITE,0,0,0,30,6,22);bx(g,GLASSD,0,6,0,24,4,16);
 g.add(mesh(new THREE.CylinderGeometry(3.6,5.2,64,20),shaft,0,38,0));
 g.add(mesh(new THREE.CylinderGeometry(9.5,7,3,24),WHITE,0,70,0));g.add(mesh(new THREE.CylinderGeometry(9.5,9.5,9,24),podGlass,0,76,0));
 g.add(mesh(new THREE.CylinderGeometry(10.5,9.5,2.5,24),WHITE,0,81.5,0));g.add(mesh(new THREE.CylinderGeometry(7,10.5,5,24),WHITE,0,85,0));
 for(let i=0;i<6;i++)g.add(mesh(GEO.cyl8,i%2?WHITE:flatMat('#d64a3a'),0,90+i*4.5,0,1.5-i*.12,4.5,1.5-i*.12));
 g.add(mesh(GEO.cyl8,WHITE,0,124,0,.5,10,.5));g.add(mesh(GEO.sphere,glow('#ff4040',3),0,129.5,0,.9,.9,.9));
}
function buildLotteTower(g){
 // the supertall in Jamsil: a rounded square that tapers into a lantern
 const N=46,H=330,ring=t=>{const s=19*(1-.66*Math.pow(t,1.55))+2.4;const pts=[];for(let k=0;k<24;k++){const a=k/24*Math.PI*2+Math.PI/4,c=Math.cos(a),sn=Math.sin(a);const r=s/Math.pow(Math.abs(c)**4+Math.abs(sn)**4,.25);pts.push([c*r,sn*r]);}return pts;};
 const pos=[],uv=[];
 for(let i=0;i<N;i++){const t0=i/N,t1=(i+1)/N,a=ring(t0),b=ring(t1),y0=t0*H,y1=t1*H;
  for(let k=0;k<24;k++){const k2=(k+1)%24;const p=[[a[k][0],y0,a[k][1]],[a[k2][0],y0,a[k2][1]],[b[k2][0],y1,b[k2][1]],[b[k][0],y1,b[k][1]]];pos.push(...p[0],...p[1],...p[2],...p[0],...p[2],...p[3]);
   const u0=k*3/TILE*.4,u1=(k+1)*3/TILE*.4,v0=y0/4.4/TILE,v1=y1/4.4/TILE;uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 g.add(new THREE.Mesh(geo,wallMat('glass','#e2ebf1')));
 // the seam down its faces
 const seam=nightGlow('#cdd6de','#f4f7ff',1.2);
 for(let i=0;i<N;i+=2){const t=i/N,s=19*(1-.66*Math.pow(t,1.55))+2.4;bx(g,seam,0,t*H,s*.98,1.1,H/N*2,.6);bx(g,seam,s*.98,t*H,0,.6,H/N*2,1.1);}
 // lantern: open frame at the top
 const top=ring(1)[0];const tr=Math.hypot(...top);for(let k=0;k<8;k++){const a=k/8*Math.PI*2;g.add(mesh(GEO.boxg,WHITE,Math.cos(a)*tr*.8,H+12,Math.sin(a)*tr*.8,.7,24,.7));}
 g.add(mesh(GEO.cyl8,glow('#e8f1ff',2.2),0,H+18,0,2.2,12,2.2));
 // the mall at its foot
 boxWin(g,'glass','#dde7ee','#cfd5db',-46,0,10,70,16,46);boxWin(g,'glass','#e6edf2','#cfd5db',-20,0,40,90,10,22);
}
function buildCastle(g){// the white castle on the lake island
 bx(g,STONE,0,0,0,24,2,20);
 for(const [x,z,r,h] of [[0,0,4,22],[-7,4,2.6,14],[7,4,2.6,14],[-5,-5,2.2,12],[6,-5,2.2,12]]){g.add(mesh(GEO.cyl,WHITE,x,2+h/2,z,r,h,r));g.add(mesh(new THREE.ConeGeometry(r*1.25,r*2.4,16),flatMat(r>3?'#4f78c8':'#e889b6'),x,2+h+r*1.2,z));}
}
function build63(g){
 // the gold tower at the river end of Yeouido, narrowing as it rises
 const s=new THREE.Shape();s.moveTo(-26,0);s.lineTo(26,0);s.lineTo(18,152);s.lineTo(-10,160);s.lineTo(-26,150);s.closePath();
 const geo=new THREE.ExtrudeGeometry(s,{depth:22,bevelEnabled:false});geo.translate(0,0,-11);
 const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 const gm_=new THREE.MeshStandardMaterial({map:TEX.glass,color:new THREE.Color('#f6b444'),roughness:.45,metalness:0,emissive:new THREE.Color('#5a3000'),emissiveIntensity:NIGHT?0:.35});
 if(NIGHT){gm_.emissive=new THREE.Color('#ffd28a');gm_.emissiveIntensity=.8;gm_.emissiveMap=TEXL.glass;gm_.emissiveIntensity=.8;}
 g.add(new THREE.Mesh(geo,gm_));bx(g,flatMat('#d9c6a0'),0,0,0,64,6,34);
}
function buildParliament(g){
 bx(g,STONE,0,0,0,96,4,84);bx(g,flatMat('#e9e3d6'),0,4,0,80,22,70);
 for(const z of [36,-36])columns(g,WHITE,-36,36,z,4,22,8,1.8);for(const x of [41,-41]){for(let i=0;i<7;i++)g.add(mesh(GEO.cyl,WHITE,x,15,-30+i*10,1.8,22,1.8));}
 bx(g,STONE,0,26,0,84,3,74);g.add(mesh(new THREE.CylinderGeometry(22,24,6,32),STONE,0,32,0));g.add(mesh(GEO.dome,flatMat('#7f9a8c',{metalness:.3,roughness:.5}),0,35,0,24,13,24));
}
function buildIFC(g){
 boxWin(g,'glass','#cfe1ee','#c9d2da',-24,0,-8,30,150,30);boxWin(g,'glass','#d8e6ef','#c9d2da',18,0,-14,28,110,26);boxWin(g,'glass','#d3e3ee','#c9d2da',0,0,24,30,96,24);
 bx(g,flatMat('#cfd8de'),-24,150,-8,22,6,22);
 // Parc1's two towers with their red edges
 for(const [x,z,h] of [[64,-20,172],[92,18,150]]){boxWin(g,'glass','#d8e3ea','#c0c9d0',x,0,z,24,h,22);for(const [dx,dz] of [[-12.4,11.4],[12.4,11.4],[12.4,-11.4],[-12.4,-11.4]])bx(g,nightGlow('#d0422e','#ff5a3a',1.2),x+dx,0,z+dz,1.6,h+8,1.6);}
}
function buildDDP(g){
 // The Grand Hall: Dongdaemun's silver curve, its LED rose garden and a red carpet to the doors
 const geo=new THREE.SphereGeometry(1,96,48);const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);y=Math.max(0,y);const bend=Math.sin(x*2.2)*.22;x*=78;z=(z*(36+10*Math.cos(x/30)))+bend*24;y*=24+6*Math.sin(x/26+1);p.setXYZ(i,x,y,z);}
 geo.computeVertexNormals();
 const skin=new THREE.MeshStandardMaterial({color:'#c9cdd3',metalness:.75,roughness:.32,envMap:ENV,envMapIntensity:NIGHT?.15:.9});
 const o=new THREE.Mesh(geo,skin);o.rotation.y=-.18;g.add(o);
 // panel seams
 for(let i=-6;i<=6;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(1,.012,4,64,Math.PI),flatMat('#9da3ab'));r.scale.set(30+8*Math.cos(i),24,36);r.position.set(i*11,0,0);r.rotation.y=Math.PI/2-.18;g.add(r);}
 // glowing seam at night
 if(NIGHT){const band=new THREE.Mesh(new THREE.TorusGeometry(1,.02,6,96),glow('#bfe6ff',1.4));band.rotation.x=Math.PI/2;band.scale.set(80,38,1);band.position.y=4;band.rotation.z=.18;g.add(band);}
 // the LED rose garden on the lawn beside it
 const n=700,im=new THREE.InstancedMesh(new THREE.SphereGeometry(.8,6,4),new THREE.MeshStandardMaterial({color:'#f4f1ea',emissive:new THREE.Color('#ffffff'),emissiveIntensity:NIGHT?2.6:.05,roughness:.6}),n),mm=new THREE.Matrix4();
 for(let i=0;i<n;i++){mm.makeTranslation(rr(-66,66),1,rr(42,58));im.setMatrixAt(i,mm);}g.add(im);
 bx(g,flatMat('#b8bd8e'),0,0,50,140,.4,22);
 bx(g,flatMat('#c43252'),40,0,38,12,.5,26);text(g,'DONGDAEMUN DESIGN PLAZA',3.6,flatMat('#3a3a44'),40,1,52,0,.4,49.5);
}
function buildGate(g){// Heunginjimun on its traffic island
 bx(g,flatMat('#b9b3a3'),0,0,0,30,1,22);bx(g,flatMat('#cfc4ad'),0,1,0,26,9,12);bx(g,flatMat('#2d2a2a'),0,1,6.05,6,6,.2);
 hall(g,0,0,20,8,4.6,{y:10,base:.4,tiers:2});
}
function buildStadium(g){
 // the Olympic stadium beside the arena: a bowl under a curving canopy
 g.add(mesh(new THREE.LatheGeometry([new THREE.Vector2(44,0),new THREE.Vector2(44,2),new THREE.Vector2(52,6),new THREE.Vector2(68,18),new THREE.Vector2(70,18),new THREE.Vector2(70,0)],64),flatMat('#e7e3da'),0,0,0,1.25,1,1));
 g.add(mesh(new THREE.CylinderGeometry(44,44,1,48),flatMat('#6f9a52'),0,.6,0,1.25,1,1));
 const can=new THREE.LatheGeometry([new THREE.Vector2(58,22),new THREE.Vector2(66,25),new THREE.Vector2(74,24),new THREE.Vector2(75,20)],64);g.add(mesh(can,WHITE,0,0,0,1.25,1,1));
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;g.add(mesh(GEO.cyl8,WHITE,Math.cos(a)*72*1.25,10,Math.sin(a)*72,.8,20,.8));}
}

// ---------- the eleven places ----------
function buildArena(g){
 // the concert arena in Jamsil: an open bowl, the floor packed, a stage with screens, a canopy ring lit pink
 g.add(mesh(new THREE.LatheGeometry([new THREE.Vector2(60,0),new THREE.Vector2(60,3),new THREE.Vector2(72,8),new THREE.Vector2(94,26),new THREE.Vector2(100,28),new THREE.Vector2(100,0)],64),flatMat('#ece8f2'),0,0,0,1.2,1,1));
 g.add(mesh(new THREE.LatheGeometry([new THREE.Vector2(63,3.2),new THREE.Vector2(72,8.4),new THREE.Vector2(93,25.6)],64),flatMat('#7a4fd6',{side:THREE.DoubleSide}),0,.4,0,1.2,1,1));
 g.add(mesh(new THREE.CylinderGeometry(60,60,1,64),flatMat('#3b3350'),0,.6,0,1.2,1,1));
 {const n=1000,im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshStandardMaterial({roughness:.8,emissive:new THREE.Color('#ffffff'),emissiveIntensity:NIGHT?.5:0}),n),mm=new THREE.Matrix4(),c=new THREE.Color();
  for(let i=0;i<n;i++){let x,z;do{x=rr(-66,56);z=rr(-56,56);}while((x/70)**2+(z/58)**2>1);mm.makeTranslation(x,2,z);im.setMatrixAt(i,mm);im.setColorAt(i,c.set(pick(['#ffffff','#ff7ab6','#ffd56b','#7fd4e8','#c9a0ff','#9ff0c8'])));}g.add(im);}
 bx(g,DARK,-60,0,0,22,5,58);bx(g,flatMat('#2a2433'),-72,5,0,4,24,62);
 bx(g,glow('#ff4fb0',2.2),-69.8,9,-18,.6,14,20);bx(g,glow('#7a4fd6',2.2),-69.8,9,18,.6,14,20);bx(g,glow('#4fe3ff',2),-69.8,12,0,.6,10,12);
 bx(g,flatMat('#cfd3da',{metalness:.5,roughness:.4}),-58,28,0,24,1.4,62);
 // a canopy that rises and dips round the bowl, like a porcelain rim
 const pts=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*104*1.2,30+5*Math.sin(a*2),Math.sin(a)*104));}
 g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),192,3.6,8,true),WHITE));
 const led=pts.map(p=>new THREE.Vector3(p.x*1.015,p.y-5,p.z*1.015));g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(led,true),192,1.1,6,true),glow('#ff4fb0',2.5)));
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;g.add(mesh(GEO.cyl8,WHITE,Math.cos(a)*102*1.2,14,Math.sin(a)*102,1.3,30+5*Math.sin(a*2),1.3));}
 // fans queueing on the plaza
 {const n=260,im=new THREE.InstancedMesh(new THREE.CylinderGeometry(.7,.7,2.4,5),new THREE.MeshStandardMaterial({roughness:.8}),n),mm=new THREE.Matrix4(),c=new THREE.Color();
  for(let i=0;i<n;i++){mm.makeTranslation(rr(-80,80),1.2,rr(112,126));im.setMatrixAt(i,mm);im.setColorAt(i,c.set(pick(['#f4f4f4','#ff7ab6','#2a2a33','#7fd4e8','#ffd56b'])));}g.add(im);}
}
function buildLabel(g){
 // Peach Records: a Gangnam agency tower, a media wall down its front, the peach in the plaza and fans at the door
 bx(g,flatMat('#e9e2d8'),0,0,0,96,1,84);
 boxWin(g,'glass','#f2dcd2','#e9d6cc',0,1,-6,78,18,56);
 const s=new THREE.Shape();s.moveTo(-24,0);s.lineTo(24,0);s.lineTo(24,128);s.lineTo(-24,150);s.closePath();
 const body=new THREE.ExtrudeGeometry(s,{depth:38,bevelEnabled:false});body.translate(0,0,-19);
 const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 g.add(mesh(body,[flatMat('#efe7e2'),wallMat('glass','#ffe3d6')],0,19,-10));
 // the media wall
 const scr=canvasTex(256,512,(c,w,h)=>{const gr=c.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ff6fae');gr.addColorStop(.5,'#ffb38a');gr.addColorStop(1,'#a66bff');c.fillStyle=gr;c.fillRect(0,0,w,h);
  c.fillStyle='rgba(255,255,255,.9)';c.font='bold 64px sans-serif';c.textAlign='center';c.save();c.translate(w/2,h/2);c.rotate(-Math.PI/2);c.fillText('UNIVERSAL',0,22,470);c.restore();
  c.fillStyle='rgba(255,255,255,.12)';for(let y=0;y<h;y+=6)c.fillRect(0,y,w,2);},false);
 const sm=new THREE.MeshStandardMaterial({map:scr,emissive:new THREE.Color('#ffffff'),emissiveMap:scr,emissiveIntensity:NIGHT?1.3:.55,roughness:.4});
 g.add(mesh(new THREE.PlaneGeometry(22,96),sm,8,74,9.2));
 bx(g,flatMat('#e2558f'),0,19,-10,50,1.6,40);
 // the peach
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.8:.12}));peach.position.set(-26,10,32);peach.scale.set(8,7.5,8);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(-22,18,32);leaf.scale.set(4.4,1.1,2.2);leaf.rotation.z=.5;g.add(leaf);
 text(g,'UNIVERSAL RECORDS',5,glow('#ff5f9e',2),12,4,22.6,0,.8,59.2);
 {const n=120,im=new THREE.InstancedMesh(new THREE.CylinderGeometry(.6,.6,2.2,5),new THREE.MeshStandardMaterial({roughness:.8}),n),mm=new THREE.Matrix4(),c=new THREE.Color();
  for(let i=0;i<n;i++){mm.makeTranslation(rr(-6,44),1.1,rr(28,40));im.setMatrixAt(i,mm);im.setColorAt(i,c.set(pick(['#ff7ab6','#ffffff','#ffd0e4','#2a2a33'])));}g.add(im);}
}
function buildStudio(g){
 // Starlight Studios in Seongsu: an old red-brick factory with a sawtooth roof, a glass studio wing and the gold star
 boxWin(g,'brick','#ffffff','#7c4a3a',-10,0,6,64,16,46);
 for(let i=0;i<5;i++){const t=new THREE.Mesh(new THREE.BoxGeometry(12.8,1,46),flatMat('#7c4a3a'));t.position.set(-36+i*12.8,22,6);t.rotation.z=-.5;g.add(t);bx(g,GLASSD,-30+i*12.8,16,6,.6,9,44);}
 boxWin(g,'glass','#d7e6f7','#cfd6e2',30,0,-10,30,26,30);
 bx(g,flatMat('#f6f2ea'),30,26,-10,24,6,22);
 const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?7.5:18,a=i*Math.PI/5-Math.PI/2;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:4,bevelEnabled:true,bevelSize:1,bevelThickness:1}),new THREE.MeshStandardMaterial({color:'#ffd24a',metalness:.6,roughness:.25,emissive:new THREE.Color('#ffb81a'),emissiveIntensity:NIGHT?1.4:.2}));
 star.position.set(30,52,-10);g.add(star);g.add(mesh(GEO.cyl8,DARK,30,37,-11,1,10,1));
 text(g,'SEONGSU SOUNDWORKS',5.4,flatMat('#f6f2ea'),-10,8,29.2,0,.6,48.8);
 for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,flatMat('#ffd56b',{emissive:new THREE.Color('#ffd56b'),emissiveIntensity:NIGHT?2:.15}),-30+i*14,3,34,.8,.8,.8));
}
function buildClub(g){
 // Velour, in Hongdae: dark walls trimmed in neon, a rooftop bar and the line round the block
 boxWin(g,'plain','#4a3360','#3f2a52',0,0,0,70,26,52);
 bx(g,flatMat('#2a1d38'),0,26,0,72,2,54);
 const neon=glow('#ff3fd0',3),neon2=glow('#4fe3ff',3);
 bx(g,neon,0,25,26.6,70,1,.6);bx(g,neon,35.6,25,0,.6,1,52);bx(g,neon2,0,2.5,26.6,70,.6,.6);bx(g,neon2,35.6,2.5,0,.6,.6,52);
 text(g,'CLUB OCTAVE',9,neon,0,10,26.8,0,1.2,64.9);
 bx(g,flatMat('#b3123f'),0,0,38,12,.4,22);
 for(let i=0;i<6;i++){g.add(mesh(GEO.cyl8,GOLD,-8,1.8,30+i*4,.4,3.6,.4));g.add(mesh(GEO.cyl8,GOLD,8,1.8,30+i*4,.4,3.6,.4));}
 bx(g,flatMat('#7fd4e8',{roughness:.1}),-18,28,-8,22,.8,16);
 for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,flatMat('#ffd56b',{emissive:new THREE.Color('#ffd56b'),emissiveIntensity:NIGHT?2:.2}),14+i*5,29,-12,1.2,1.2,1.2));
 {const n=70,im=new THREE.InstancedMesh(new THREE.CylinderGeometry(.6,.6,2.2,5),new THREE.MeshStandardMaterial({roughness:.8}),n),mm=new THREE.Matrix4(),c=new THREE.Color();
  for(let i=0;i<n;i++){mm.makeTranslation(16+i*.75,1.1,31+Math.sin(i)*.8);im.setMatrixAt(i,mm);im.setColorAt(i,c.set(pick(['#ff7ab6','#ffffff','#2a2a33','#7fd4e8','#ffd56b'])));}g.add(im);}
 const beamMat=new THREE.MeshBasicMaterial({color:'#e9d8ff',transparent:true,opacity:NIGHT?.2:0,depthWrite:false,blending:THREE.AdditiveBlending});
 if(NIGHT)for(const [x,ang] of [[-28,.35],[28,-.35]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(9,1,160,16,1,true),beamMat);b.position.set(x,28+70,10);b.rotation.z=ang;b.rotation.x=-.2;g.add(b);}
}
function buildBacklot(g){
 // the film lot out west, by the broadcasters
 const cream=flatMat('#eee6d6'),roof=flatMat('#c9c4b8');
 [[-50,-30],[0,-30],[50,-30],[-50,30],[0,30]].forEach(([x,z],i)=>{bx(g,cream,x,0,z,40,22,46);const r=new THREE.Mesh(new THREE.CylinderGeometry(20,20,46,24,1,false,0,Math.PI),roof);r.rotation.z=Math.PI/2;r.rotation.y=Math.PI/2;r.position.set(x,22,z);r.scale.set(1,1,.45);g.add(r);
  text(g,String(i+1),11,flatMat('#2f6fb5'),x,4,z+23.2,0,.5);});
 for(const [dx,dz] of [[-6,-6],[6,-6],[-6,6],[6,6]])g.add(mesh(GEO.cyl8,flatMat('#8a8f99'),52+dx,18,30+dz,.8,36,.8));
 g.add(mesh(new THREE.CylinderGeometry(12,12,18,24),flatMat('#e8e2d4'),52,44,30));g.add(mesh(new THREE.ConeGeometry(13,8,24),flatMat('#2f6fb5'),52,57,30));
 bx(g,cream,-30,0,72,6,18,6);bx(g,cream,30,0,72,6,18,6);bx(g,flatMat('#2f6fb5'),0,18,72,70,6,6);
 text(g,'SANGAM MEDIA LOT',4.2,WHITE,0,18.8,75.2,0,.4,58);
 for(let i=0;i<4;i++)bx(g,WHITE,96,0,-40+i*16,8,6,22);
 // a broadcast mast
 g.add(mesh(new THREE.CylinderGeometry(1.2,3,90,6),flatMat('#c9ced8'),-96,45,-40));for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,i%2?WHITE:flatMat('#d64a3a'),-96,60+i*8,-40,2.2-i*.3,8,2.2-i*.3));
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
 // Gimpo: a terminal under a long wave of roof, a hangar and the tower
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-34,0,-50,86,13,24);
 const pts=[];for(let i=0;i<=20;i++){const t=i/20;pts.push(new THREE.Vector3(-80+t*92,15+2.5*Math.sin(t*Math.PI*3),-50));}
 const roof=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,1,4),WHITE);roof.scale.set(1,1,1);g.add(roof);bx(g,WHITE,-34,13,-50,92,2.6,30);
 const h=new THREE.Mesh(new THREE.CylinderGeometry(22,22,44,24,1,false,0,Math.PI),flatMat('#c9ced8'));h.rotation.z=Math.PI/2;h.rotation.y=Math.PI/2;h.position.set(52,0,-46);g.add(h);
 text(g,'INCHEON AIRPORT',5,flatMat('#5872a8'),-34,5,-37.8,0,.5,64);
 g.add(mesh(GEO.cyl,WHITE,-92,18,-40,4,36,4));g.add(mesh(new THREE.CylinderGeometry(8,6,7,12),GLASSD,-92,39,-40));g.add(mesh(new THREE.CylinderGeometry(9,9,1.5,12),WHITE,-92,43,-40));
}
function buildYacht(g){
 const hull=new THREE.Shape();hull.moveTo(-34,-9);hull.lineTo(22,-9);hull.quadraticCurveTo(40,-6,46,0);hull.quadraticCurveTo(40,6,22,9);hull.lineTo(-34,9);hull.lineTo(-34,-9);
 const h=new THREE.ExtrudeGeometry(hull,{depth:7,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2});h.rotateX(-Math.PI/2);
 g.add(mesh(h,WHITE,0,-1,0));bx(g,flatMat('#1f3550'),5,4,0,74,1.6,18.6);
 const deck=(x,y,w,d,hh)=>{const s=new THREE.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2-6,-d/2);s.quadraticCurveTo(w/2,0,w/2-6,d/2);s.lineTo(-w/2,d/2);const e=new THREE.ExtrudeGeometry(s,{depth:hh,bevelEnabled:false});e.rotateX(-Math.PI/2);g.add(mesh(e,WHITE,x,y,0));bx(g,flatMat('#1f3550'),x+1,y+hh*.35,0,w-8,hh*.45,d+.4);};
 deck(-2,6,52,15,5);deck(-6,11,36,12,4.4);deck(-10,15.4,20,9,3.6);
 g.add(mesh(GEO.cyl8,WHITE,-8,22,0,.6,6,.6));bx(g,flatMat('#7fd4e8',{roughness:.1}),-24,6.1,0,8,.4,8);
 // the marina pontoon it ties up to
 bx(g,flatMat('#b9b2a4'),0,-.6,-16,110,1.4,5);for(let i=-2;i<=2;i++)bx(g,flatMat('#b9b2a4'),i*24,-.6,-24,3,1.4,14);
}
function buildPolice(g){
 boxWin(g,'plain','#f2f4f8','#c9cfd8',0,0,-6,80,26,50);
 bx(g,flatMat('#1f4aa0'),0,10,19.5,81,4,1);bx(g,flatMat('#1f4aa0'),40.2,10,-6,1,4,50);bx(g,flatMat('#f2c230'),0,8.4,19.6,81,1,1);
 boxWin(g,'glass','#cfe0f2','#c9cfd8',-26,0,22,26,12,10);
 const pad=canvasTex(256,256,(c,w)=>{c.fillStyle='#3c4250';c.fillRect(0,0,w,w);c.strokeStyle='#f4d34a';c.lineWidth=10;c.beginPath();c.arc(w/2,w/2,w*.4,0,7);c.stroke();c.fillStyle='#fff';c.font='bold 150px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('H',w/2,w/2+8);},false);
 g.add(mesh(new THREE.CylinderGeometry(16,16,1,32),new THREE.MeshStandardMaterial({map:pad,roughness:.8}),10,26.6,-8));
 text(g,'POLICE',6,flatMat('#1f4aa0'),18,14.5,19.6,0,.6);
 for(let i=0;i<5;i++){const x=-34+i*13,z=40;bx(g,flatMat('#f8f8fb'),x,0,z,6,3.4,11);bx(g,flatMat('#1d2333'),x,3.4,z+1,5.4,2.2,6);bx(g,flatMat('#1f4aa0'),x,1.2,z,6.1,.8,11.1);bx(g,glow(i%2?'#ff3b3b':'#3b7bff',3),x,5.6,z+1,4.6,.8,1.4);}
}
function buildCourt(g){
 // the courts in Seocho: white stone, a tall square tower over a colonnaded hall
 bx(g,STONE,0,0,0,100,4,74);for(let i=0;i<3;i++)bx(g,STONE,0,0,39+i*3,56-i*4,4-i*1.3,3);
 boxWin(g,'plain','#f1ece2','#d9d1c2',0,4,-4,92,22,54);columns(g,WHITE,-30,30,24,4,20,9,1.6);bx(g,STONE,0,24,23,66,3,6);
 boxWin(g,'plain','#f4f0e8','#d9d1c2',0,27,-10,30,52,28);bx(g,STONE,0,79,-10,34,3,32);
 bx(g,flatMat('#c8bfae'),0,82,-10,22,6,20);
 g.add(mesh(GEO.cyl8,WHITE,-40,20,30,.5,40,.5));bx(g,flatMat('#2f6fb5'),-36,34,30,8,5,.4);
}
function buildHome(g){
 // Hannam-dong: terraced glass and stone on the slope over the river, a pool on the top deck
 bx(g,flatMat('#d9d2c4'),0,0,0,112,.6,86);
 bx(g,flatMat('#b9ad98'),0,0,40,112,4,3);// stone wall to the lane
 boxWin(g,'plain','#f3efe7','#e6e0d4',-6,.6,-18,78,12,34);
 boxWin(g,'glass','#e1edf3','#ece8e0',-14,12.6,-22,60,11,28);
 boxWin(g,'plain','#fbfaf7','#ece8e0',-20,23.6,-24,40,10,22);bx(g,flatMat('#f8f6f0'),-20,33.6,-24,44,1.4,26);
 bx(g,flatMat('#cdbfa8'),-6,.6,10,90,1,22);
 bx(g,new THREE.MeshStandardMaterial({color:'#3fc3e6',roughness:.08,metalness:.1,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.2:.12}),-6,1.2,12,40,1,12);
 for(let i=0;i<4;i++)bx(g,WHITE,22+i*7,1.6,10,3,1,6);
 bx(g,flatMat('#c9bfae'),44,.6,4,16,.6,70);bx(g,flatMat('#2c3340'),44,.6,-26,13,5,8);
}

// ---------- bridges over the Han ----------
const ROAD_SURF=[];// meshes the app's cars drive on (for the visibility mask)
function buildBridges(){
 const deckTop=NIGHT?new THREE.MeshStandardMaterial({color:'#5a5d65',roughness:.85,emissive:new THREE.Color('#8a7050'),emissiveIntensity:.55}):flatMat('#5a5d65'),conc=flatMat('#cfc9bd'),pier=flatMat('#b9b2a3');
 const LIGHTS={plain:'#9fd0ff',arch:'#ff8fc8',arches:'#ffd27a',blue:'#7aa8ff',banpo:'#b98cff',truss:'#8fffd8',olympic:'#ffe08a'};
 for(const r of ROADS.filter(r=>r.kind==='bridge')){
  const [a,b]=[r.pts[0],r.pts.at(-1)],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),ry=-ang;
  const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,nx=-uz,nz=ux;
  const H=7,ramp=26,yAt=t=>H*Math.min(1,t*L/ramp,(1-t)*L/ramp);
  r.yAt=yAt;
  const grp=new THREE.Group();
  const n=Math.ceil(L/6);
  for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,y0=yAt(t0),y1=yAt(t1),xm=a[0]+ux*L*(t0+t1)/2,zm=a[1]+uz*L*(t0+t1)/2,seg=L/n+.2;
   const pitch=Math.atan2(y1-y0,L/n);
   const top=new THREE.Mesh(new THREE.BoxGeometry(seg,1.2,r.w),deckTop);top.position.set(xm,(y0+y1)/2-.6,zm);top.rotation.set(0,ry,pitch,'YZX');grp.add(top);ROAD_SURF.push(top);
   const side=new THREE.Mesh(new THREE.BoxGeometry(seg,2.4,r.w+3),conc);side.position.set(xm,(y0+y1)/2-2.4,zm);side.rotation.set(0,ry,pitch,'YZX');grp.add(side);
   for(const s of [1,-1]){const rail=new THREE.Mesh(new THREE.BoxGeometry(seg,1.3,.8),conc);rail.position.set(xm+nx*s*(r.w/2+1),(y0+y1)/2+.6,zm+nz*s*(r.w/2+1));rail.rotation.set(0,ry,pitch,'YZX');grp.add(rail);}
   const line=new THREE.Mesh(new THREE.BoxGeometry(seg*.95,.1,.7),flatMat('#f0c548'));line.position.set(xm,(y0+y1)/2+.05,zm);line.rotation.set(0,ry,pitch,'YZX');grp.add(line);
  }
  // piers in the water
  for(let t=.06;t<.96;t+=30/L){const x=a[0]+ux*L*t,z=a[1]+uz*L*t;if(!isRiver(gm(x,z)))continue;const p=new THREE.Mesh(GEO.boxg,pier);p.scale.set(4,H-2,r.w*.7);p.position.set(x,(H-2)/2-1,z);p.rotation.y=ry;grp.add(p);}
  // each bridge's own look
  const over=t=>[a[0]+ux*L*t,a[1]+uz*L*t];
  const arch=(t0,t1,hgt,mat,rad=.9,both=true)=>{for(const s of both?[1,-1]:[0]){const pts=[];for(let k=0;k<=24;k++){const t=t0+(t1-t0)*k/24,[x,z]=over(t),u=k/24;pts.push(new THREE.Vector3(x+nx*s*(r.w/2+.5),H+hgt*Math.sin(u*Math.PI),z+nz*s*(r.w/2+.5)));}
   grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,rad,6),mat));
   for(let k=2;k<24;k+=3){const u=k/24,[x,z]=over(t0+(t1-t0)*u),hh=hgt*Math.sin(u*Math.PI);const h=new THREE.Mesh(GEO.cyl8,mat);h.scale.set(.25,hh,.25);h.position.set(x+nx*s*(r.w/2+.5),H+hh/2,z+nz*s*(r.w/2+.5));grp.add(h);}}};
  if(r.style==='arches'){for(let k=0;k<5;k++)arch(.12+k*.15,.12+(k+1)*.15,14,flatMat('#7d8e9c',{metalness:.4,roughness:.5}));}
  if(r.style==='blue'){arch(.32,.68,30,flatMat('#3b6fc6',{metalness:.3,roughness:.4}),1.4);}
  if(r.style==='arch'){arch(.36,.64,22,flatMat('#c85a5a',{metalness:.3,roughness:.45}),1.2);}
  if(r.style==='truss'){const m=flatMat('#6f8a86',{metalness:.4,roughness:.5});for(const s of [1,-1]){const zz=[];for(let k=0;k<=30;k++){const t=.2+.6*k/30,[x,z]=over(t);zz.push(new THREE.Vector3(x+nx*s*(r.w/2+.5),H+(k%2?10:0),z+nz*s*(r.w/2+.5)));}
   for(let k=0;k<zz.length-1;k++){const p=zz[k],q=zz[k+1],d=q.clone().sub(p),c=new THREE.Mesh(GEO.boxg,m);c.scale.set(.6,d.length(),.6);c.position.copy(p).add(q).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());grp.add(c);}
   const tp=zz.filter((_,k)=>k%2);const top=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tp),30,.5,4),m);grp.add(top);}}
  if(r.style==='olympic'){// four masts meeting over the middle, a torch on top, cables fanned to the deck
   const [x,z]=over(.5),m=WHITE;
   for(const [s,f] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const base=new THREE.Vector3(x+nx*s*(r.w/2+1)+ux*f*16,H,z+nz*s*(r.w/2+1)+uz*f*16),tip=new THREE.Vector3(x,H+64,z),d=tip.clone().sub(base),c=new THREE.Mesh(GEO.cyl8,m);c.scale.set(1.3,d.length(),1.3);c.position.copy(base).add(tip).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());grp.add(c);
    for(let k=1;k<=6;k++){const [px,pz]=over(.5+f*k*.045),q=new THREE.Vector3(px+nx*s*(r.w/2+.3),H+.5,pz+nz*s*(r.w/2+.3)),at=base.clone().lerp(tip,.55+k*.06),dd=at.clone().sub(q),cb=new THREE.Mesh(GEO.cyl8,flatMat('#d9dde2'));cb.scale.set(.15,dd.length(),.15);cb.position.copy(q).add(at).multiplyScalar(.5);cb.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dd.normalize());grp.add(cb);}}
   grp.add(mesh(new THREE.ConeGeometry(2.2,7,8),glow('#ffb347',2.4),x,H+68,z));
  }
  if(r.style==='banpo'){// the rainbow fountain: arcs of water from both rails
   const cols=NIGHT?['#ff4f6a','#ffa94f','#ffe94f','#5fff8a','#4fc3ff','#9a6bff','#ff6bd6']:['#ffffff'];
   const mats=cols.map(c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:NIGHT?.6:.42,depthWrite:false,blending:NIGHT?THREE.AdditiveBlending:THREE.NormalBlending}));
   let k=0;for(let t=.14;t<.86;t+=5/L){const [x,z]=over(t);if(!isRiver(gm(x,z),-6))continue;for(const s of [1,-1]){const o=new THREE.Vector3(x+nx*s*(r.w/2+1.5),H-1.5,z+nz*s*(r.w/2+1.5));const pts=[];for(let q=0;q<=10;q++){const u=q/10;pts.push(new THREE.Vector3(o.x+nx*s*u*26,o.y+10*Math.sin(u*Math.PI*.95)-u*7,o.z+nz*s*u*26));}
    const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),14,.45,4),mats[k++%mats.length]);tube.castShadow=false;grp.add(tube);}}
  }
  // lamps along the rails, lit in each bridge's colour at night
  if(NIGHT){const pts=[];for(let t=0;t<=1;t+=9/L){const [x,z]=over(t);for(const s of [1,-1])pts.push([x+nx*s*(r.w/2+1),yAt(t)+2.2,z+nz*s*(r.w/2+1)]);}
   const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.8,6,4),new THREE.MeshBasicMaterial({color:LIGHTS[r.style]||'#ffd99a'}),pts.length),mm=new THREE.Matrix4();pts.forEach((p,i)=>{mm.makeTranslation(...p);im.setMatrixAt(i,mm);});grp.add(im);
   // their reflections on the water
   const g=LG;for(let t=.06;t<.94;t+=8/L){const [x,z]=over(t);if(!isRiver(gm(x,z),-4))continue;for(const s of [1,-1]){const px=x+nx*s*(r.w/2+3),pz=z+nz*s*(r.w/2+3);const col=new THREE.Color(LIGHTS[r.style]);g.fillStyle=`rgba(${col.r*255|0},${col.g*255|0},${col.b*255|0},.5)`;turnedRect(g,px,pz,2.6,18,ry+Math.PI/2);}}
   // an LED strip down each rail
   const led=glow(LIGHTS[r.style]||'#ffd99a',1.3);for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,xm=a[0]+ux*L*(t0+t1)/2,zm=a[1]+uz*L*(t0+t1)/2,y=(yAt(t0)+yAt(t1))/2;for(const s of [1,-1]){const st=new THREE.Mesh(new THREE.BoxGeometry(L/n+.2,.8,.8),led);st.position.set(xm+nx*s*(r.w/2+1.5),y+1.35,zm+nz*s*(r.w/2+1.5));st.rotation.y=ry;grp.add(st);}}}
  grp.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true;});scene.add(grp);
 }
 // the floating islands off the south bank by the fountain
 for(const [mx,dy,s,col] of [[1074,-26,1,'#7ec8ff'],[1094,-36,.8,'#9dffb5'],[1160,-28,.9,'#ffb3e0']]){const w=m2w(mx,riverS(mx)+dy);const g=new THREE.Group();g.position.set(w.x,0,w.z);
  const shell=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#e8eef3',roughness:.2,metalness:.4,envMap:ENV,envMapIntensity:.6,emissive:new THREE.Color(col),emissiveIntensity:NIGHT?.55:0}));shell.scale.set(16*s,7*s,11*s);shell.position.y=1;g.add(shell);
  bx(g,flatMat('#cfd5da'),0,-.5,0,30*s,1.2,22*s);scene.add(g);}
}

// a red neon cross on its steeple: churches all over Seoul light up the night
function church(cx,cz,ry){
 rbox(wallMat('plain','#ede6dc'),flatMat('#b8574a'),cx,0,cz,18,12,26,ry);addGeo(flatMat('#b8574a'),GEO.gable,M4(cx,12,cz,ry,18.5,9,26.5));
 const c=Math.cos(ry),s=Math.sin(ry),tx=cx+0*c+10*s,tz=cz-0*s+10*c;
 rbox(wallMat('plain','#f1ebe1'),flatMat('#9aa0a6'),tx,0,tz,6,26,6,ry);addGeo(flatMat('#9aa0a6'),GEO.hip,M4(tx,26,tz,ry,6,8,6));
 const red=nightGlow('#c43a3a','#ff2a3a',3.2);addGeo(red,GEO.boxg,M4(tx,40,tz,ry,1.1,11,1.1));addGeo(red,GEO.boxg,M4(tx,42.5,tz,ry,6,1.1,1.1));
}

// ---------- the generic city ----------
const PAL={
 villa:['#e9dccb','#d9c4ad','#efe6d8','#c99f86','#b7856b','#e4d6c6','#d4cfc6','#f2ebe0','#c4b4a2','#a97a62'],
 office:['#e6e2da','#d9dde3','#efe8dc','#e2d6c8','#d0d6dc'],
 tower:['#cfe2ef','#d7e6ee','#dfe7ee','#e9e2ee','#d6e3e1','#c9d8e6'],
 neon:['#f2d6e4','#d8e6f2','#f6e6c8','#e4d8f2','#d6f0e6','#f4d0c8','#f8f1e4','#3e3550','#2f3542'],
 roof:['#c9c4bb','#d2cdc4','#bfc3c6','#cfc6b8'],
};
const LIST=[];// building screen boxes
let LRECTS=[];
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
function blocksView(cx_,cz_,w,d,h){const R=Math.hypot(w,d)/2;const r=screenRect({min:{x:cx_-R,y:0,z:cz_-R},max:{x:cx_+R,y:h,z:cz_+R}});const footY=gm(cx_,cz_+R).y;
 return LRECTS.some(L=>r.x1>L.x0-4&&r.x0<L.x1+4&&r.y1>L.y0-36&&r.y0<L.y1&&footY>L.foot.y);}
const fitH=(cx_,cz_,w,d,h,min=6)=>{let t=0;while(blocksView(cx_,cz_,w,d,h)&&t<8){h*=.65;t++;}return blocksView(cx_,cz_,w,d,h)?min:h;};
// shop boards on the street-facing wall, a blade sign at the corner
function shopSigns(cx_,cz_,ry,w,d,floors,blade){
 for(let f=0;f<floors;f++){if(rnd()<.25)continue;const bw=w*rr(.5,.85);signBoard(cx_,cz_,ry,rr(-1,1)*(w-bw)/2*.6,1.2+f*4.4+2.2,d/2+.25,bw,1.7,Math.floor(rnd()*SIGN_N),'front');}
 if(blade)bladeSign(cx_,cz_,ry,w/2+.2,6,d/2-1-rnd()*3,rr(9,15),Math.floor(rnd()*SIGN_N));
}
function roofClutter(cx_,cz_,ry,w,d,top,green){
 const c=Math.cos(ry),s=Math.sin(ry),P=(lx,lz)=>[cx_+lx*c+lz*s,cz_-lx*s+lz*c];
 if(green){const [x,z]=P(0,0);rbox(flatMat('#86ad97'),flatMat('#86ad97'),x,top,z,w-1.5,.2,d-1.5,ry);}// the green-painted waterproof roofs
 if(rnd()<.55){const [x,z]=P(rr(-.3,.3)*w,rr(-.3,.3)*d);addGeo(flatMat(pick(['#e9e6df','#3d7fc1','#d9d4c8'])),GEO.cyl8,M4(x,top+2,z,0,1.6,3.4,1.6));}
 if(rnd()<.45){const [x,z]=P(-w*.25,-d*.2);rbox(wallMat('plain',pick(PAL.villa)),flatMat(pick(PAL.roof)),x,top,z,w*.35,4,d*.35,ry);}
}
function villa(cx_,cz_,w,d,ry,zone){// the four-to-six floor blocks that fill most of the city
 let h=rr(12,19);if(rnd()<.12)h=rr(24,36);h=fitH(cx_,cz_,w,d,h,8);if(!h)return;
 const brick=rnd()<.28;
 rbox(brick?wallMat('brick',pick(['#ffffff','#e8d0c0','#f1dccd'])):wallMat('plain',pick(PAL.villa)),flatMat(pick(PAL.roof)),cx_,0,cz_,w,h,d,ry);
 roofClutter(cx_,cz_,ry,w,d,h,rnd()<.32);
 if(zone!=='hanok'&&rnd()<.55)shopSigns(cx_,cz_,ry,w,d,Math.min(2,Math.floor(h/4.4)),rnd()<.2);
}
function neonBlock(cx_,cz_,w,d,ry){// Hongdae: colour, boards on every floor, blades on the corners
 let h=rr(10,24);if(rnd()<.2)h=rr(26,34);h=fitH(cx_,cz_,w,d,h,8);if(!h)return;
 rbox(wallMat('plain',pick(PAL.neon)),flatMat(pick(PAL.roof)),cx_,0,cz_,w,h,d,ry);
 roofClutter(cx_,cz_,ry,w,d,h,rnd()<.2);
 shopSigns(cx_,cz_,ry,w,d,Math.min(4,Math.floor(h/4.4)),rnd()<.7);
 if(rnd()<.25){const c=Math.cos(ry),s=Math.sin(ry);const lx=0,lz=0;signBoard(cx_,cz_,ry,lx,h+.2,lz+d/2-.6,w*.7,3.4,Math.floor(rnd()*SIGN_N),'front');}// rooftop billboard
}
function office(cx_,cz_,w,d,ry,tall){
 let h=tall?rr(70,150):rr(28,70);if(tall&&rnd()<.2)h=rr(150,200);h=fitH(cx_,cz_,w,d,h,10);if(!h)return;
 const kind=tall||rnd()<.5?'glass':'plain',col=pick(kind==='glass'?PAL.tower:PAL.office),roof=flatMat(pick(PAL.roof)),wm=wallMat(kind,col);
 rbox(wm,roof,cx_,0,cz_,w,h,d,ry);let top=h,tw=w,td=d;
 if(h>60&&rnd()<.6){const n=1+Math.floor(rnd()*2);for(let i=0;i<n;i++){tw*=rr(.7,.88);td*=rr(.7,.88);const hh=rr(10,30);rbox(wm,roof,cx_,top,cz_,tw,hh,td,ry);top+=hh;}}
 if(top>100&&rnd()<.5){// a lit crown
  rbox(nightGlow('#d8dde4',pick(['#9fd0ff','#ffffff','#c9a0ff','#8fffe0']),1.4),roof,cx_,top,cz_,tw*.9,3,td*.9,ry);top+=3;}
 if(top>120&&rnd()<.5)addGeo(flatMat('#d8dde4',{metalness:.6,roughness:.3}),GEO.cyl8,M4(cx_,top+10,cz_,0,.7,20,.7));
 const nb=Math.floor(rr(1,4));const c=Math.cos(ry),s=Math.sin(ry);for(let i=0;i<nb;i++){const lx=rr(-.3,.3)*tw,lz=rr(-.3,.3)*td,q=rr(3,6);rbox(flatMat('#b9bcc2'),flatMat('#a9adb3'),cx_+lx*c+lz*s,top,cz_-lx*s+lz*c,q,rr(2,3.5),q,ry);}
 if(!tall&&rnd()<.4)shopSigns(cx_,cz_,ry,w,d,1,false);
}
function hanok(cx_,cz_,w,d,ry){// Bukchon: tiled roofs round small courtyards
 const c=Math.cos(ry),s=Math.sin(ry),P=(lx,lz)=>[cx_+lx*c+lz*s,cz_-lx*s+lz*c];
 const wall=flatMat(pick(['#efe6d2','#e8dcc4','#f2eadb'])),base=flatMat('#c9bfaa');
 const wings=w>18&&d>16?pick([2,3,3,4]):1;
 const wing=(lx,lz,ww,dd,r2)=>{const [x,z]=P(lx,lz);rbox(base,base,x,0,z,ww+1,.8,dd+1,r2);rbox(wall,wall,x,.8,z,ww-1,3.6,dd-1,r2);addGeo(TILE_ROOF,hanokRoof(ww+3,dd+3,3.2,.2),M4(x,4.4,z,r2));};
 if(wings===1)wing(0,0,w-2,Math.min(d-2,9),ry);
 else{wing(0,-d/2+4.5,w-2,8,ry);if(wings>=2)wing(-w/2+4.5,2,d-10,7,ry+Math.PI/2);if(wings>=3)wing(w/2-4.5,2,d-10,7,ry+Math.PI/2);if(wings>=4)wing(0,d/2-3,w-10,5,ry);}
 // the courtyard wall
 const [x,z]=P(0,d/2-.6);rbox(flatMat('#d9cdb5'),TILE_ROOF,x,0,z,w,2.2,1,ry);
 if(rnd()<.25){const [tx,tz]=P(rr(-.2,.2)*w,rr(-.1,.2)*d);tree(tx,tz,rr(.5,.7),0,rnd()<.5?'pine':'park');}
}
function brickShed(cx_,cz_,w,d,ry){// Seongsu: old red-brick workshops turned cafes
 let h=rr(8,15);h=fitH(cx_,cz_,w,d,h,6);if(!h)return;
 rbox(wallMat('brick','#ffffff'),flatMat(pick(['#8a5a48','#6f6a66','#9a948c'])),cx_,0,cz_,w,h,d,ry);
 if(rnd()<.4){addGeo(flatMat('#8a5a48'),GEO.gable,M4(cx_,h,cz_,ry+Math.PI/2,d+1,rr(4,6),w+1));}
 if(rnd()<.35)shopSigns(cx_,cz_,ry,w,d,1,false);
}
function mall(cx_,cz_,w,d,ry){// Dongdaemun's fashion malls, wrapped in signs
 let h=rr(26,52);h=fitH(cx_,cz_,w,d,h,10);if(!h)return;
 rbox(wallMat(rnd()<.5?'glass':'plain',pick(PAL.office)),flatMat(pick(PAL.roof)),cx_,0,cz_,w,h,d,ry);
 for(let f=0;f<3;f++)signBoard(cx_,cz_,ry,0,6+f*9,d/2+.3,w*.8,5,Math.floor(rnd()*SIGN_N),'front');
 signBoard(cx_,cz_,ry,w/2+.3,8,0,d*.7,8,Math.floor(rnd()*SIGN_N),'side');
}
function building(cx_,cz_,w,d,ry,zone,front){
 if((zone==='villa'||zone==='hongdae'||zone==='seongsu'||zone==='jamsil'||zone==='gangnam')&&rnd()<.022){church(cx_,cz_,ry);return;}
 switch(zone){
  case 'hanok':return rnd()<.86?hanok(cx_,cz_,w,d,ry):villa(cx_,cz_,w*.8,d*.8,ry,zone);
  case 'hongdae':return rnd()<.82?neonBlock(cx_,cz_,w,d,ry):villa(cx_,cz_,w,d,ry,zone);
  case 'teheran':case 'yeouido':return office(cx_,cz_,w,d,ry,true);
  case 'gangnam':return front&&rnd()<.55?office(cx_,cz_,w,d,ry,rnd()<.3):rnd()<.5?neonBlock(cx_,cz_,w,d,ry):villa(cx_,cz_,w,d,ry,zone);
  case 'downtown':return front&&rnd()<.6?office(cx_,cz_,w,d,ry,rnd()<.4):rnd()<.4?neonBlock(cx_,cz_,w,d,ry):villa(cx_,cz_,w,d,ry,zone);
  case 'dongdaemun':return front&&rnd()<.5?mall(cx_,cz_,w,d,ry):villa(cx_,cz_,w,d,ry,zone);
  case 'seongsu':return rnd()<.45?brickShed(cx_,cz_,w,d,ry):front&&rnd()<.3?office(cx_,cz_,w,d,ry,false):villa(cx_,cz_,w,d,ry,zone);
  case 'media':return front&&rnd()<.4?office(cx_,cz_,w,d,ry,rnd()<.5):villa(cx_,cz_,w,d,ry,zone);
  case 'jamsil':return front&&rnd()<.4?office(cx_,cz_,w,d,ry,false):villa(cx_,cz_,w,d,ry,zone);
  case 'airport':return;
  default:return villa(cx_,cz_,w,d,ry,zone);
 }
}
const SIZES={// frontage, depth ranges per district
 hanok:[[14,22],[14,20]],hongdae:[[12,20],[12,20]],villa:[[13,22],[13,20]],downtown:[[22,40],[20,34]],teheran:[[34,52],[28,42]],yeouido:[[32,48],[28,40]],
 gangnam:[[18,34],[16,28]],dongdaemun:[[30,48],[24,36]],seongsu:[[16,30],[16,26]],media:[[20,40],[18,32]],jamsil:[[18,30],[16,26]],airport:[[10,12],[10,12]],
};
// buildings face the road: walk each road and fill both sides, then fill the leftover ground inside the blocks
function frontage(){
 for(const r of ROADS){if(r.kind==='expwy'||r.kind==='bridge')continue;
  for(const side of [1,-1]){let acc=rr(0,6);
   for(let i=1;i<r.pts.length;i++){const [ax,az]=r.pts[i-1],[bx,bz]=r.pts[i];const L=Math.hypot(bx-ax,bz-az);acc-=L;if(acc>0)continue;
    const tx=(bx-ax)/L,tz=(bz-az)/L,nx=-tz*side,nz=tx*side;const m=gm(bx,bz);const zone=zoneOf(m);const [fw,fd]=SIZES[zone]||SIZES.villa;
    const w=rr(...fw),d=rr(...fd),off=r.w/2+SIDE[r.kind]+3.2+d/2;const x=bx+nx*off,z=bz+nz*off;
    // front faces the road: the local +z axis points back at it
    const ry=Math.atan2(-nx,-nz);
    if(rectFree(x,z,w,d,ry,.5)&&inFrame(gm(x,z),120)&&hillH(gm(x,z))<1){markRect(x,z,w,d,ry,2,.6);building(x,z,w,d,ry,zone,r.kind!=='alley');acc=w+rr(.8,2);}else acc=2;
   }}}
}
function nearestRoadAng(x,z){for(let R=1;R<14;R++)for(let k=0;k<8;k++){const a=k/8*Math.PI*2;const c=ci(x+Math.cos(a)*R*CELL,z+Math.sin(a)*R*CELL);if(c>=0&&occ[c]===1){const ra=roadAng[c];return {ang:ra,dx:Math.cos(a),dz:Math.sin(a)};}}return null;}
function infill(n){
 for(let i=0;i<n;i++){const mx=rr(-80,2080),my=rr(-60,1300),m={x:mx,y:my};if(hillH(m)>.5||isWater(m,4))continue;const zone=zoneOf(m);if(zone==='airport')continue;
  const w0=m2w(mx,my),near=nearestRoadAng(w0.x,w0.z);let ry;if(near){// face the nearest road
   const nx=-Math.sin(near.ang),nz=Math.cos(near.ang),toward=near.dx*nx+near.dz*nz>0?1:-1;ry=Math.atan2(nx*toward,nz*toward);}else ry=rr(0,6);
  const [fw,fd]=SIZES[zone]||SIZES.villa;let w=rr(...fw)*.9,d=rr(...fd)*.9,ok=false;
  for(let k=0;k<4&&!ok;k++){if(rectFree(w0.x,w0.z,w,d,ry,.4))ok=true;else{w*=.8;d*=.8;if(w<7||d<7)break;}}
  if(!ok)continue;markRect(w0.x,w0.z,w,d,ry,2,.4);building(w0.x,w0.z,w,d,ry,zone,false);}
}
// apartment complexes: rows of tall slabs facing south, numbered on their ends
const COMPLEXES=[// map centre, map size (x,y), rows, slabs per row, angle offset
 {x:1000,y:0,w:150,h:60,south:true},{x:1220,y:0,w:150,h:58,south:true},{x:1420,y:0,w:150,h:58,south:true},{x:1610,y:0,w:120,h:52,south:true},
 {x:2040,y:960,w:120,h:120},{x:1720,y:1150,w:140,h:70},{x:470,y:0,w:150,h:56,north:true},{x:1800,y:0,w:150,h:50,north:true},
 {x:650,y:1040,w:110,h:80},{x:120,y:0,w:150,h:60,south:true},
];
function apartments(){
 const font=FONT;let no=101;
 for(const C of COMPLEXES){
  const y=C.south?riverS(C.x)+40+C.h/2:C.north?riverN(C.x)-36-C.h/2:C.y;const c=m2w(C.x,y);
  // the ground between the slabs: parking, paths and a playground
  const W=C.w*1.0,D=C.h*1.45;
  if(hillH(gm(c.x,c.z))>1)continue;
  G.fillStyle='#ddd8cc';worldRect(G,c.x-W/2,c.z-D/2,c.x+W/2,c.z+D/2);
  for(let z=c.z-D/2+20;z<c.z+D/2;z+=34){G.fillStyle='#bdb9b0';worldRect(G,c.x-W/2+4,z-6,c.x+W/2-4,z+2);}
  markRect(c.x,c.z,W,D,0,3,2);
  for(let z=c.z-D/2+14;z<c.z+D/2-10;z+=34)for(let x=c.x-W/2+8;x<c.x+W/2-30;){const L=rr(46,70);if(x+L>c.x+W/2-6)break;
   const mx=gm(x+L/2,z);let h=rr(64,92);h=fitH(x+L/2,z,L,13,h,30);if(!h){x+=L+14;continue;}
   const col=pick(['#f4efe6','#efe9dc','#f2ece4','#e9e4da']);
   box(wallMat('apt',col),flatMat('#cfcac0'),x+L/2,0,z,L,h,13);
   // brand stripe and roof frame
   box(flatMat(pick(['#3f78b8','#c84a3a','#3a8f6b','#6c5aa8','#d69a2e'])),flatMat('#cfcac0'),x+L/2,h-6,z+6.55,L*.3,4,.2);
   box(flatMat('#d9d4ca'),flatMat('#c4bfb5'),x+L*.8,h,z,L*.25,6,10);
   // the block number on the east end
   const geo=new TextGeometry(String(no++),{font,size:4.2,depth:.3,curveSegments:2,bevelEnabled:false});geo.computeBoundingBox();geo.translate(-(geo.boundingBox.max.x)/2,0,0);
   addGeo(flatMat('#5a6f86'),geo,M4(x+L+.1,h-10,z,Math.PI/2));
   if(rnd()<.6)tree(x+rr(4,L-4),z+11,rr(.7,.95),0,'park');
   x+=L+rr(12,18);
  }
 }
}

// ---------- trees along the city's roads and in its parks ----------
function cityTrees(){
 // yellow ginkgo down the big roads
 for(const r of ROADS){if(r.kind!=='grand'&&r.kind!=='major')continue;let acc=0;
  for(let i=1;i<r.pts.length;i++){const [ax,az]=r.pts[i-1],[bx,bz]=r.pts[i],L=Math.hypot(bx-ax,bz-az);acc+=L;if(acc<(r.kind==='grand'?18:30))continue;acc=0;
   const nx=-(bz-az)/L,nz=(bx-ax)/L;for(const s of [1,-1]){const off=r.w/2+SIDE[r.kind]*.55,x=bx+nx*s*off,z=bz+nz*s*off,m=gm(x,z);if(isWater(m,2)||hillH(m)>1||plotAt(x,z,2)||!inFrame(m,40)||zoneOf(m)==='teheran'&&rnd()<.5)continue;if(rnd()<(r.kind==='grand'?.2:.6))continue;tree(x,z,rr(.75,.95),0,'ginkgo');}}}
 for(const p of PARKS)for(let i=0;i<70;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());const m={x:p.x+Math.cos(a)*r*p.rx*.9,y:p.y+Math.sin(a)*r*p.ry*.9};const w=m2w(m.x,m.y);tree(w.x,w.z,rr(.75,1.1),0,rnd()<.2?'pine':'park');}
 // willows here and there along the riverside parks
 for(let x=-40;x<2040;x+=rr(30,70))for(const [f,s] of [[riverN,-1],[riverS,1]]){if(rnd()<.45)continue;const w=m2w(x,f(x)+s*8);if(hillH(gm(w.x,w.z))>1)continue;tree(w.x,w.z,rr(.7,.9),0,'willow');}
}
function streetLights(){
 if(!NIGHT)return;const pts=[];
 for(const r of ROADS){if(r.kind==='alley'||r.kind==='bridge')continue;const every=r.kind==='street'?34:24;let acc=0;
  for(let i=1;i<r.pts.length;i++){const [ax,az]=r.pts[i-1],[bx,bz]=r.pts[i],L=Math.hypot(bx-ax,bz-az);acc+=L;if(acc<every)continue;acc=0;const nx=-(bz-az)/L,nz=(bx-ax)/L;
   for(const s of (r.kind==='street'?[1]:[1,-1])){const x=bx+nx*s*(r.w/2+1.5),z=bz+nz*s*(r.w/2+1.5);if(!inFrame(gm(x,z),30))continue;pts.push([x,z,r.kind==='expwy'?'#ffc27a':'#ffe2b0']);}}}
 // the alleys get a dim lamp now and then
 for(const r of ROADS.filter(r=>r.kind==='alley'))for(let i=4;i<r.pts.length;i+=8){const [x,z]=r.pts[i];if(inFrame(gm(x,z),20))pts.push([x,z,'#ffd9a0']);}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.9,8,6),new THREE.MeshBasicMaterial({color:'#ffe2b0'}),pts.length);const m=new THREE.Matrix4();
 pts.forEach(([x,z],i)=>{m.makeTranslation(x,8,z);im.setMatrixAt(i,m);});scene.add(im);
 const g=LG;
 for(const [x,z,col] of pts){const r=20*cs,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),r);gr.addColorStop(0,col==='#ffc27a'?'rgba(255,170,90,.42)':'rgba(255,196,120,.34)');gr.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=gr;g.fillRect(cx(x)-r,cz(z)-r,r*2,r*2);}
 // neon spill on the pavements of Hongdae, Gangnam and Jongno
 for(let i=0;i<5000;i++){const mx=rr(0,2000),my=rr(200,1200),m={x:mx,y:my},zn=zoneOf(m);if(!['hongdae','gangnam','downtown','dongdaemun','teheran'].includes(zn)||isWater(m)||hillH(m)>0)continue;const w=m2w(mx,my),c=ci(w.x,w.z);if(c<0||occ[c]!==1)continue;
  const col=pick(['255,80,170','80,200,255','255,210,90','170,110,255','255,90,90']),r=rr(8,14)*cs,gr=g.createRadialGradient(cx(w.x),cz(w.z),0,cx(w.x),cz(w.z),r);gr.addColorStop(0,`rgba(${col},${zn==='hongdae'?.5:.34})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(cx(w.x)-r,cz(w.z)-r,r*2,r*2);}
 // floodlit palace halls and the gate
 {const P=deco.palace.plot,c=Math.cos(P.ry),sn=Math.sin(P.ry);for(const [lx,lz,r] of [[0,118,40],[0,62,26],[0,-26,46],[0,-86,26],[-64,-38,30]]){const x=P.cx+lx*c+lz*sn,z=P.cz-lx*sn+lz*c,gr=g.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),r*cs);gr.addColorStop(0,'rgba(255,200,120,.55)');gr.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=gr;g.fillRect(cx(x)-r*cs,cz(z)-r*cs,r*2*cs,r*2*cs);}}
 // the city's lights on the river near the banks
 for(let i=0;i<1400;i++){const mx=rr(-20,2020);const nb=rnd()<.5;const my=nb?riverN(mx)+rr(4,30):riverS(mx)-rr(4,30);if(!isRiver({x:mx,y:my},-2))continue;const w=m2w(mx,my);g.fillStyle=`rgba(255,${rr(170,220)|0},${rr(110,170)|0},${rr(.12,.3)})`;turnedRect(g,w.x,w.z,rr(1,2),rr(8,20),YAW-Math.PI/2+Math.PI/2);}
}

// ---------- traffic: closed loops the app's cars drive ----------
const HEADINGS=16;
const CAR_COLORS=['#f4f4f4','#222831','#c43252','#3b6fd1','#f2c14e','#9aa3ad','#e2558f','#2f9e8f'];
const carGeo=()=>{const body=new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0),cab=new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6);return mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()]);};
function trafficRoutes(visible){
 const routes=[];
 // a lane: a world polyline shifted to the right of travel, with a height for bridge decks
 const lane=(pts,o,ys)=>offsetLine(pts,o).map((p,i)=>[p[0],ys?ys[i]:0,p[1]]);
 function route(P){// P: [[x,y,z]...] closed
  if(P.length<4)return;
  const cum=[0];for(let n=1;n<P.length;n++)cum.push(cum[n-1]+Math.hypot(P[n][0]-P[n-1][0],P[n][2]-P[n-1][2]));
  const L=cum.at(-1);if(L<120)return;const T=c=>+(c/L).toFixed(5);
  // thin the points to about one every 14 world units, keeping the shape
  const keep=[0];for(let n=1;n<P.length-1;n++)if(cum[n]-cum[keep.at(-1)]>=14)keep.push(n);keep.push(P.length-1);
  const pts=keep.map(n=>{const m=w2m(P[n][0],P[n][1],P[n][2]);return [T(cum[n]),+m.x.toFixed(1),+m.y.toFixed(1)];});
  const dir=[];for(let k=0;k<keep.length-1;k++){const a=P[keep[k]],b=P[keep[k+1]];const h=((Math.round(Math.atan2(b[2]-a[2],b[0]-a[0])/(Math.PI*2/HEADINGS))%HEADINGS)+HEADINGS)%HEADINGS;if(!dir.length||dir.at(-1)[1]!==h)dir.push([dir.length?T(cum[keep[k]]):0,h]);}
  const at=f=>{let n=1;while(n<P.length-1&&cum[n]<f)n++;const u=(f-cum[n-1])/((cum[n]-cum[n-1])||1);return [P[n-1][0]+(P[n][0]-P[n-1][0])*u,P[n-1][1]+(P[n][1]-P[n-1][1])*u,P[n-1][2]+(P[n][2]-P[n-1][2])*u];};
  const hide=[];let from=null;for(let c=0;c<=L;c+=2){const [x,y,z]=at(c),v=visible(x,y,z);if(!v&&from===null)from=c;if(v&&from!==null){if(c-from>3)hide.push([T(Math.max(0,from-4)),T(Math.min(L,c+4))]);from=null;}}
  if(from!==null)hide.push([T(Math.max(0,from-4)),1]);
  for(let n=hide.length-1;n>0;n--)if(hide[n][0]<=hide[n-1][1]){hide[n-1][1]=hide[n][1];hide.splice(n,1);}
  const hidden=hide.reduce((a,[x,y])=>a+(y-x),0);if(hidden>.5)return;
  const onScreen=P.filter(p=>inFrame(w2m(...p),-30)).length;if(onScreen<P.length*.3)return;
  routes.push({len:Math.round(L),pts,dir,hide});
 }
 // round the river: along the north bank, over one bridge, back along the south bank and over another
 const br=ROADS.filter(r=>r.kind==='bridge'&&!r.island).sort((a,b)=>a.pts[0][0]-b.pts[0][0]);
 const exp=(f,x0,x1)=>catmull(along(f,Math.min(x0,x1),Math.max(x0,x1),16),6);
 for(let i=0;i+1<br.length;i++){const A=br[i],B=br[Math.min(br.length-1,i+1+(i%3===0?1:0))];if(A===B)continue;
  const xa=gm(...A.pts[0]).x,xb=gm(...B.pts[0]).x;
  const north=exp(NORTH_EXP,xa,xb),south=exp(SOUTH_EXP,gm(...A.pts.at(-1)).x,gm(...B.pts.at(-1)).x).reverse();
  const bB=B.pts,bA=A.pts.slice().reverse();
  const ysB=bB.map((_,k)=>B.yAt(k/(bB.length-1))),ysA=bA.map((_,k)=>A.yAt(1-k/(bA.length-1)));
  const P=[...lane(north,4.5),...lane(bB,4,ysB),...lane(south,4.5),...lane(bA,4,ysA)];P.push(P[0]);route(P);}
 // up and down the city's own roads, turning at the ends
 const roads=ROADS.filter(r=>['major','grand','island','street'].includes(r.kind)&&r.len>(r.kind==='street'?260:160));
 for(const r of roads){const o=r.kind==='grand'?11:r.kind==='street'?3.2:5.2;const rev=r.pts.slice().reverse();const P=[...lane(r.pts,o),...lane(rev,o)];P.push(P[0]);route(P);if(routes.length>70)break;}
 return routes;
}
// which ground the camera sees: the ground and bridge decks black, everything standing on them white
function groundMask(ground){
 const W=MW,H=MH,rt=new THREE.WebGLRenderTarget(W,H),black=new THREE.MeshBasicMaterial({color:'#000'}),white=new THREE.MeshBasicMaterial({color:'#fff'});
 const saved=[];scene.traverse(o=>{if(o.isMesh){saved.push([o,o.material,o.visible]);if(o.material.transparent)o.visible=false;o.material=o===ground||ROAD_SURF.includes(o)?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#000');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,px);renderer.setRenderTarget(null);
 for(const [o,m,v] of saved){o.material=m;o.visible=v;}scene.background=bg;
 return (x,y,z)=>{const m=w2m(x,y+.5,z),u=Math.round(m.x),v=Math.round(H-1-m.y);if(u<0||v<0||u>=W||v>=H)return true;return px[(v*W+u)*4]<40;};
}
// the car sprite sheet: 8 paint colours x 16 headings, drawn from the map camera
function carSheet(){
 const F=44,CELLPX=+(Q.get('cell')||176);
 renderer.setSize(CELLPX*HEADINGS,CELLPX*CAR_COLORS.length);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1400,1800,900).normalize().multiplyScalar(400);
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
  const y=(CAR_COLORS.length-1-row)*CELLPX;renderer.setViewport(d*CELLPX,y,CELLPX,CELLPX);renderer.setScissor(d*CELLPX,y,CELLPX,CELLPX);renderer.render(scene,c);}});
 renderer.setScissorTest(false);
}

// ---------- assemble ----------
const deco={};
async function main(){
 if(Q.get('cars')){carSheet();window.META={cell:+(Q.get('cell')||176),span:44,colors:CAR_COLORS.length,headings:HEADINGS};window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 try{const f=new FontFace('BHS','url(./fonts/black-han-sans-korean.woff2)');await f.load();document.fonts.add(f);}catch(e){console.log('sign font',e);}
 makeSigns();paintGround();
 // the palace and the square line up with Sejong-daero, which runs straight down the map
 const pa=m2w(790,250),pb=m2w(790,480),palRy=Math.atan2(pb.x-pa.x,pb.z-pa.z);
 deco.palace=place(790,250,94,120,buildPalace,{s:1,ry:palRy,surface:'#e2dac6'});
 deco.square=place(793,360,6,30,buildGwanghwamunSquare,{s:1,ry:palRy,surface:null});
 {const m={x:1062,y:516};deco.tower=place(m.x,m.y,1,1,buildNamsanTower,{s:1.45,y:hillH(m)-1,surface:null});}
 deco.lotte=place(1830,902,46,40,buildLotteTower,{s:1,surface:'#e3e0da'});
 deco.castle=place(1866,960,1,1,buildCastle,{s:.9,surface:null});
 deco.b63=place(702,764,34,18,build63,{s:1,ry:-.3,surface:'#e2ddd2'});
 deco.parl=place(452,786,50,44,buildParliament,{s:.8,surface:'#dcd6c8'});
 deco.ifc=place(604,770,40,30,g=>{const q=new THREE.Group();q.position.x=-34;buildIFC(q);g.add(q);},{s:1,surface:'#dedbd4'});
 deco.stadium=place(1478,906,96,78,buildStadium,{s:.95,surface:'#d9d4cc'});
 deco.gate=place(1222,392,1,1,buildGate,{s:1,surface:null});
 landmark('arena',128,110,buildArena,{surface:'#d4cdd8',s:1});
 landmark('events',84,62,buildDDP,{surface:'#d9d6d0',s:1.15});
 landmark('label',50,44,buildLabel,{surface:'#efe4dc',s:1.25});
 landmark('court',52,48,buildCourt,{surface:'#e6dfd2',s:1.2});
 landmark('police',46,50,buildPolice,{surface:'#cfd3da',s:1.2});
 landmark('club',38,40,buildClub,{surface:'#4a3a58',s:1.25});
 landmark('studio',48,38,buildStudio,{surface:'#d8cfc6',s:1.25});
 landmark('backlot',110,86,buildBacklot,{surface:'#d9d2c3',s:1.05});
 landmark('jet',100,60,g=>{buildJet(g);buildAirfield(g);},{surface:'#c9cdbf',s:1.4});
 landmark('yacht',1,1,buildYacht,{surface:null,s:1.15});
 landmark('home',58,44,buildHome,{surface:'#d9d2c4',s:1.1});
 // the airfield: grass, the runway and its taxiway
 const j=LANDMARKS.jet.w;
 G.fillStyle='#b8bf9c';worldRect(G,j.x-340,j.z+28,j.x+190,j.z+118);G.fillStyle='#4b4e57';worldRect(G,j.x-320,j.z+56,j.x+160,j.z+86);
 G.fillStyle='#f4f1ea';for(let x=j.x-300;x<j.x+140;x+=26)worldRect(G,x,j.z+70.2,x+14,j.z+71.8);
 for(let k=0;k<8;k++){worldRect(G,j.x-316,j.z+59+k*3.4,j.x-300,j.z+60.6+k*3.4);worldRect(G,j.x+140,j.z+59+k*3.4,j.x+156,j.z+60.6+k*3.4);}
 G.fillStyle='#4b4e57';worldRect(G,j.x-60,j.z+20,j.x-44,j.z+56);
 plots.push({x0:j.x-340,x1:j.x+190,z0:j.z+28,z1:j.z+118,surface:null});
 LRECTS=Object.values(LANDMARKS).map(L=>screenRect(new THREE.Box3().setFromObject(L.grp)));
 for(const k of ['palace','lotte','b63','ifc','parl','stadium'])LRECTS.push(screenRect(new THREE.Box3().setFromObject(deco[k].grp)));
 apartments();
 blockStatic();
 mainRoads();bridges();gangnamGrid();southwestGrid();
 alleys(+(Q.get('alleys')||600));
 paintWater();paintRoads();paintPlots();
 // the palace grounds: gravel courts, a few old pines
 {const P=deco.palace.plot;G.fillStyle='#e6dfcd';turnedRect(G,P.cx,P.cz,P.hx*2-6,P.hz*2-6,P.ry);for(let i=0;i<40;i++){const lx=rr(-80,80),lz=rr(-110,110);if(Math.abs(lx)<64&&lz>-70&&lz<40)continue;const c=Math.cos(P.ry),s=Math.sin(P.ry);tree(P.cx+lx*c+lz*s,P.cz-lx*s+lz*c,rr(.7,1),0,rnd()<.6?'pine':'autumn');}}
 frontage();infill(+(Q.get('infill')||90000));
 if(Q.get('debug')){const cols=['rgba(0,255,0,.5)','rgba(255,0,0,.5)','rgba(0,0,255,.5)','rgba(0,0,0,.4)'];for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){G.fillStyle=cols[occ[j*GX+i]];G.fillRect(i*CELL*cs,j*CELL*cs,CELL*cs+1,CELL*cs+1);}}
 cityTrees();buildHills();buildBridges();streetLights();
 addTrees();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=groundCanvas.width/cs,gd=groundCanvas.height/cs;
 const gmat=new THREE.MeshStandardMaterial({map:tex,roughness:.92});
 if(NIGHT){const lt=new THREE.CanvasTexture(lightCanvas);lt.colorSpace=THREE.SRGBColorSpace;gmat.emissive=new THREE.Color('#ffffff');gmat.emissiveMap=lt;gmat.emissiveIntensity=1;}
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),gmat);
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,cam));
 if(AO){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT){composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.6,.45,.84));}
 composer.addPass(new OutputPass());
 composer.render();
 const meta={pins:{},runway:null};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 meta.traffic=Q.get('traffic')==='0'?[]:trafficRoutes(groundMask(ground));
 meta.runway=[gm(j.x-300,j.z+71),gm(j.x+150,j.z+71)].map(p=>[Math.round(p.x),Math.round(p.y)]);
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
