// Streamer Life's Tokyo map renderer (city id sl_tokyo), forked from Popstar's Tokyo renderer with a new layout and new places.
// Tokyo city map renderer. Builds the city in three.js, renders it from the same fixed 3/4 camera as Poppywood
// and writes the image plus metadata (pin boxes, road paths for live traffic, runway) the app overlays animations on.
// Districts each have their own street grid at their own angle, curved arterials and elevated expressways cut
// across them, and the Yamanote line loops round on its viaduct, so the city reads as Tokyo rather than a grid.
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
// where each of the 11 places sits on the 2000x1200 map
const PLACES={'tk-scramble':[482,702],'tk-shibuyasky':[690,735],'tk-donki':[425,852],'tk-konbini':[718,872],home:[285,975],'tk-takeshita':[548,515],'tk-yoyogi':[340,590],'tk-goldengai':[525,232],'tk-akiba':[1120,192],'tk-arcade':[1305,252],'tk-sensoji':[1395,140],'tk-tsukiji':[1330,745],'tk-seaside':[1508,1062],'tk-bigsight':[1790,1060]};

// ---------- random ----------
let seed=20261129;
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
const WB={x0:Math.floor(Math.min(...corners.map(c=>c.x))-260),x1:Math.ceil(Math.max(...corners.map(c=>c.x))+260),z0:Math.floor(Math.min(...corners.map(c=>c.z))-200),z1:Math.ceil(Math.max(...corners.map(c=>c.z))+380)};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;
const mw=(p)=>{const w=m2w(p[0],p[1]);return [w.x,w.z];};

// ---------- geography, in map space ----------
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function polyDist(m,pts,closed=false){let d=1e9;const n=pts.length;for(let i=0;i<n-(closed?0:1);i++){const a=pts[i],b=pts[(i+1)%n];d=Math.min(d,segDist(m.x,m.y,a[0],a[1],b[0],b[1]));}return d;}
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
function catmull(pts,step=8){// smooth a map-space polyline
 const out=[];const P=[pts[0],...pts,pts.at(-1)];
 for(let i=1;i<P.length-2;i++){const [p0,p1,p2,p3]=[P[i-1],P[i],P[i+1],P[i+2]];const n=Math.max(2,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/step));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
 out.push(pts.at(-1));return out;}
function catmullClosed(pts,step=8){const n=pts.length;const ext=[pts[n-1],...pts,pts[0],pts[1]];const out=[];
 for(let i=1;i<=n;i++){const [p0,p1,p2,p3]=[ext[i-1],ext[i],ext[i+1],ext[i+2]];const k=Math.max(2,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/step));
  for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
 out.push(out[0]);return out;}
// ---------- Streamer Life's Tokyo, in map space ----------
// The city is framed on the walk a streamer actually does: Shinjuku's towers top left, Yoyogi Park and Harajuku below
// them, the Shibuya crossing in the lower middle-left, the Nakameguro canal along the bottom; Akihabara and Asakusa up
// the right with the Sumida coming down past them into Tokyo Bay, which fills the bottom right with Odaiba out in it.
// Tokyo Bay: the coast comes in from the bottom middle and runs out to the right
const COAST=catmull([[960,1290],[1040,1180],[1130,1100],[1230,1035],[1330,985],[1420,935],[1520,890],[1650,850],[1800,815],[1960,790],[2140,775]],10);
function coastY(x){for(let i=0;i<COAST.length-1;i++){const [ax,ay]=COAST[i],[bx,by]=COAST[i+1];if(x>=ax&&x<=bx)return ay+(by-ay)*(x-ax)/(bx-ax||1);}return x<COAST[0][0]?1e9:COAST.at(-1)[1];}
const ODAIBA=catmullClosed([[1470,1000],[1560,955],[1700,945],[1830,968],[1895,1030],[1865,1110],[1730,1150],[1570,1145],[1475,1085]],10);
const AIRPORT=[[1905,1150],[2160,1105],[2160,1300],[1885,1300]];
const SUMIDA=catmull([[1565,-60],[1545,110],[1585,280],[1535,450],[1505,620],[1478,780],[1452,925]],8);
const SUMIDA_W=30;
// the Meguro river through Nakameguro: a narrow stone canal under cherry trees
const MEGURO=catmull([[-90,950],[110,985],[280,1030],[430,1072],[570,1112],[700,1170],[800,1265]],8);const MEGURO_W=13;
const UENO={x:1205,y:28,rx:42,ry:22};// Shinobazu pond at the top edge
const PALACE={x:965,y:385,rx:118,ry:72};// the Imperial Palace grounds, inside the moat
const palaceShape=(pad=0)=>{const pts=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2;const c=Math.cos(a),s=Math.sin(a);const k=1/Math.pow(Math.pow(Math.abs(c),4)+Math.pow(Math.abs(s),4),.25);pts.push([PALACE.x+c*k*(PALACE.rx+pad)+6*Math.sin(a*3),PALACE.y+s*k*(PALACE.ry+pad)+4*Math.cos(a*5)]);}return pts;};
const PALACE_IN=palaceShape(0),PALACE_MOAT=palaceShape(20);
const MEIJI={x:285,y:540,rx:135,ry:88};// Yoyogi Park and the Meiji Shrine forest
const inEll=(m,e,pad=0)=>((m.x-e.x)/(e.rx+pad))**2+((m.y-e.y)/(e.ry+pad))**2<1;
const isBay=(m,pad=0)=>m.y>coastY(m.x)-pad&&!(inPoly(m,ODAIBA)&&pad<=0)&&!(inPoly(m,AIRPORT)&&pad<=0);
const isSumida=(m,pad=0)=>polyDist(m,SUMIDA)<SUMIDA_W/2+pad||polyDist(m,MEGURO)<MEGURO_W/2+pad||inEll(m,UENO,pad);
const isMoat=(m,pad=0)=>inPoly(m,PALACE_MOAT)&&!inPoly(m,PALACE_IN)||(pad>0&&polyDist(m,PALACE_MOAT,true)<pad);
const isWater=(m,pad=0)=>isBay(m,pad)||isSumida(m,pad)||isMoat(m,pad)||(pad>0&&(polyDist(m,ODAIBA,true)<pad||polyDist(m,AIRPORT,true)<pad)&&isBay(m));
const isIsland=m=>inPoly(m,ODAIBA)||inPoly(m,AIRPORT);
const HILLS=[[-900,-900],[-890,-900],[-890,-890]];
const isHills=()=>false;


// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.0:1.04;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0a1230':'#a9d4ea');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const hemi=new THREE.HemisphereLight(NIGHT?'#4a5aa0':'#cfe2ff',NIGHT?'#1c1430':'#cdbba4',NIGHT?0.5:0.66);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#8ea6ff':'#fff1dc',NIGHT?0.45:2.9);
sun.position.set(-1300,2000,800);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.62;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=7000;}
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.6;sun.shadow.radius=2;
const sunTarget=new THREE.Object3D();sunTarget.position.set((WB.x0+WB.x1)/2,0,(WB.z0+WB.z1)/2);scene.add(sunTarget);sun.target=sunTarget;
sun.position.add(sunTarget.position);scene.add(sun);

// ---------- textures ----------
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=8;return t;}
const TILE=8;// window modules per texture
function windowTex(kind,lit){
 return canvasTex(512,512,(g,w)=>{
  const s=w/TILE;
  for(let j=0;j<TILE;j++)for(let i=0;i<TILE;i++){
   const x=i*s,y=j*s;
   if(lit){g.fillStyle='#000';g.fillRect(x,y,s,s);const on=rnd()<(kind==='apt'?.5:.45);if(on){g.fillStyle=pick(['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#d8ecff','#f4f8ff']);if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else if(kind==='apt')g.fillRect(x+s*.12,y+s*.12,s*.76,s*.5);else g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);}continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#c9e6f4');gr.addColorStop(.55,'#6c9fc0');gr.addColorStop(1,'#46729a');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);
    g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else if(kind==='apt'){// balconies: a white rail band in front of dark sliding doors
    g.fillStyle='#f3f1ec';g.fillRect(x,y,s,s);
    g.fillStyle='#55697d';g.fillRect(x+s*.1,y+s*.1,s*.8,s*.55);
    g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x+s*.1,y+s*.1,s*.38,s*.55);
    g.fillStyle='#ffffff';g.fillRect(x,y+s*.58,s,s*.34);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x,y+s*.9,s,s*.1);
    if(rnd()<.3){g.fillStyle=pick(['#f2b8c6','#bcd9f2','#fff2b0','#d9f2c4']);g.fillRect(x+s*.2,y+s*.48,s*.5,s*.12);}// laundry
   }else{
    g.fillStyle='#f4f1ea';g.fillRect(x,y,s,s);
    const gr=g.createLinearGradient(x,y+s*.2,x+s*.6,y+s*.75);gr.addColorStop(0,'#a9cde2');gr.addColorStop(1,'#46698a');
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x+s*.18,y+s*.2,s*.64,s*.58);
    g.fillStyle=gr;g.fillRect(x+s*.2,y+s*.22,s*.6,s*.52);
    g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+s*.2,y+s*.72,s*.6,s*.06);
   }
  }
 });
}
const TEX={plain:windowTex('plain'),glass:windowTex('glass'),apt:windowTex('apt')};
if(NIGHT){TEX.plainLit=windowTex('plain',true);TEX.glassLit=windowTex('glass',true);TEX.aptLit=windowTex('apt',true);}
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.85,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEX[kind+'Lit'];m.emissiveIntensity=glass?.75:.85;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){const k='g'+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.4,roughness:.5});}
// Signs: vertical shop boards and rooftop billboards, in one atlas so thousands of them merge into one mesh
const SIGN_V=['カラオケ','ラーメン','居酒屋','焼肉','寿司','ホテル','カフェ','ゲーム','漫画','書店','中華','ビール','そば','花屋','薬局','洋服'];
const SIGN_H=['ライブ配信','TOKYO','ゲーム','アニメ','ラーメン','カメラ','POP!','SALE'];
const SIGN_COL=[['#e8344e','#fff'],['#ffd43b','#c2185b'],['#2f6fdc','#fff'],['#ffffff','#d6282e'],['#16a37a','#fff'],['#ff7a1a','#fff'],['#7a3fd6','#ffe36b'],['#111','#ffde3b'],['#ff4fa3','#fff'],['#00a6c8','#fff']];
const SIGNS=canvasTex(1024,512,(g)=>{
 for(let i=0;i<16;i++){const [bg,fg]=SIGN_COL[i%SIGN_COL.length],x=i*64;g.fillStyle=bg;g.fillRect(x,0,64,256);g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(x+5,5,54,246);
  g.fillStyle=fg;const t=SIGN_V[i];const fs=Math.min(46,224/t.length);g.font=`bold ${fs}px "IPAGothic","WenQuanYi Zen Hei",sans-serif`;g.textAlign='center';g.textBaseline='middle';
  [...t].forEach((ch,k)=>g.fillText(ch,x+32,128+(k-(t.length-1)/2)*fs*1.02));}
 for(let i=0;i<8;i++){const [bg,fg]=SIGN_COL[(i*3+1)%SIGN_COL.length],x=i*128;const gr=g.createLinearGradient(x,256,x+128,512);gr.addColorStop(0,bg);gr.addColorStop(1,SIGN_COL[(i*3+4)%SIGN_COL.length][0]);g.fillStyle=gr;g.fillRect(x,256,128,256);
  g.fillStyle=fg;const t=SIGN_H[i];g.font=`bold ${Math.min(40,190/t.length)}px "IPAGothic","WenQuanYi Zen Hei",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+64,384);
  g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=6;g.strokeRect(x+4,260,120,248);}
},false);
const signMat=new THREE.MeshStandardMaterial({map:SIGNS,roughness:.5,emissive:new THREE.Color('#ffffff'),emissiveMap:SIGNS,emissiveIntensity:NIGHT?2.4:.12});

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
function quad(b,p0,p1,p2,p3,n,u,v,u0=0,v0=0){
 b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);
 b.uv.push(u0,v0,u0+u,v0,u0+u,v0+v,u0,v0,u0+u,v0+v,u0,v0+v);
}
// an oriented box: walls get window modules, the top gets the roof material
function obox(wall,roof,cx,y0,cz,w,h,d,ang=0,mw=5,mh=4.4){
 const c=Math.cos(ang),s=Math.sin(ang);const P=(lx,y,lz)=>[cx+lx*c+lz*s,y,cz-lx*s+lz*c];const N=(nx,nz)=>[nx*c+nz*s,0,-nx*s+nz*c];
 const x0=-w/2,x1=w/2,z0=-d/2,z1=d/2,y1=y0+h,W=bucket(wall),R=bucket(roof||wall);
 const U=a=>a/mw/TILE,V=a=>a/mh/TILE,vo=(y0/mh/TILE)%1;
 quad(W,P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1),N(0,1),U(w),V(h),0,vo);
 quad(W,P(x1,y0,z1),P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),N(1,0),U(d),V(h),0,vo);
 quad(W,P(x1,y0,z0),P(x0,y0,z0),P(x0,y1,z0),P(x1,y1,z0),N(0,-1),U(w),V(h),0,vo);
 quad(W,P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0),N(-1,0),U(d),V(h),0,vo);
 quad(R,P(x0,y1,z1),P(x1,y1,z1),P(x1,y1,z0),P(x0,y1,z0),[0,1,0],1,1);
}
const box=(wall,roof,cx,y0,cz,w,h,d)=>obox(wall,roof,cx,y0,cz,w,h,d,0);
function addGeo(mat,geo,matrix){
 const g=geo.index?geo.toNonIndexed():geo.clone();if(matrix)g.applyMatrix4(matrix);
 const b=bucket(mat),p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;
 for(let i=0;i<p.length;i++){b.pos.push(p[i]);b.nor.push(n[i]);}
 for(let i=0;i<p.length/3;i++){b.uv.push(uv?uv[i*2]:0,uv?uv[i*2+1]:0);}
}
const M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
function flush(){for(const b of buckets.values()){if(!b.pos.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));const m=new THREE.Mesh(g,b.mat);m.castShadow=!b.mat.noShadow;m.receiveShadow=true;scene.add(m);}}
// a sign board from the atlas: vertical (cell 0..15) or horizontal (0..7); the board's face looks along angle `face`
function sign(cx,y0,cz,face,vertical,cell,scale=1){
 const w=(vertical?3.2:13)*scale,h=(vertical?13:6.5)*scale;const c=Math.cos(face),s=Math.sin(face);
 const u0=vertical?cell/16:cell/8,u1=vertical?(cell+1)/16:(cell+1)/8,v0=vertical?.5:0,v1=vertical?1:.5;
 const b=bucket(signMat);const R=(lx,y)=>[cx+lx*c,y,cz-lx*s];// the board spans along (cos,−sin), facing (sin,cos)
 const n=[s,0,c],nb=[-s,0,-c],p0=R(-w/2,y0),p1=R(w/2,y0),p2=R(w/2,y0+h),p3=R(-w/2,y0+h);
 const off=(p,k)=>[p[0]+s*k,p[1],p[2]+c*k];
 b.pos.push(...off(p0,.3),...off(p1,.3),...off(p2,.3),...off(p0,.3),...off(p2,.3),...off(p3,.3));for(let i=0;i<6;i++)b.nor.push(...n);
 b.uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
 b.pos.push(...off(p1,-.3),...off(p0,-.3),...off(p3,-.3),...off(p1,-.3),...off(p3,-.3),...off(p2,-.3));for(let i=0;i<6;i++)b.nor.push(...nb);
 b.uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
}

const GEO={
 cyl:new THREE.CylinderGeometry(1,1,1,16),cyl8:new THREE.CylinderGeometry(1,1,1,8),
 gable:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,.5);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;})(),
 hip:new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0),
 sphere:new THREE.SphereGeometry(1,24,16),dome:new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),
 boxg:new THREE.BoxGeometry(1,1,1),
};
// a beam between two points (for lattices)
const _up=new THREE.Vector3(0,1,0);
function beam(g,a,b,t,mat){const d=new THREE.Vector3().subVectors(b,a);const L=d.length();const o=new THREE.Mesh(GEO.boxg,mat);o.scale.set(t,L,t);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(_up,d.normalize());g.add(o);return o;}

// ---------- landmarks ----------
const LANDMARKS={};const plots=[];
const extraPlots=[];// world rects that decor (towers, temples) keeps clear
function landmark(id,hx,hz,build,opts={}){
 const m=PLACES[id],w=m2w(m[0],m[1]+(opts.dy||0));
 const S=opts.s||1.5;hx*=S;hz*=S;const grp=new THREE.Group();build(grp);grp.scale.setScalar(S);grp.position.set(w.x,0,w.z);if(opts.ry)grp.rotation.y=opts.ry;
 grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 scene.add(grp);
 const plot={x0:w.x-hx,x1:w.x+hx,z0:w.z-hz,z1:w.z+hz,id,surface:opts.surface||'#d9d6cf',pin:true};
 plots.push(plot);LANDMARKS[id]={grp,plot,w};
}
function decor(mx,my,hx,hz,build,opts={}){// a non-pin landmark
 const w=m2w(mx,my);const grp=new THREE.Group();build(grp);grp.scale.setScalar(opts.s||1);grp.position.set(w.x,opts.y||0,w.z);if(opts.ry)grp.rotation.y=opts.ry;
 grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});scene.add(grp);
 const plot={x0:w.x-hx,x1:w.x+hx,z0:w.z-hz,z1:w.z+hz,surface:opts.surface||null};plots.push(plot);return {grp,w,plot};
}
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d)=>{const o=mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d);g.add(o);return o;};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
// a sign board inside a landmark group
function gsign(g,x,y,z,ry,vertical,cell,sc=1){const w=(vertical?3.2:13)*sc,h=(vertical?13:6.5)*sc;const geo=new THREE.PlaneGeometry(w,h);const uv=geo.attributes.uv;
 const u0=vertical?cell/16:cell/8,u1=vertical?(cell+1)/16:(cell+1)/8,v0=vertical?.5:0,v1=vertical?1:.5;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)?u1:u0,uv.getY(i)?v1:v0);
 const o=new THREE.Mesh(geo,signMat);o.position.set(x,y+h/2,z);o.rotation.y=ry;g.add(o);return o;}
function screenTex(seedc){return canvasTex(256,144,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,seedc[0]);gr.addColorStop(.5,seedc[1]);gr.addColorStop(1,seedc[2]);g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle='rgba(255,255,255,.9)';g.font='bold 40px "IPAGothic",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(seedc[3],w/2,h/2);g.strokeStyle='#111';g.lineWidth=8;g.strokeRect(0,0,w,h);},false);}
function bigScreen(g,x,y,z,w,h,ry,cols){const t=screenTex(cols);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,emissive:new THREE.Color('#fff'),emissiveMap:t,emissiveIntensity:NIGHT?1.6:.55,roughness:.4}));o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}

const WHITE=flatMat('#f6f3ec'),STONE=flatMat('#e4ded2'),GOLD=flatMat('#f0c04e',{metalness:.25,roughness:.35}),DARK=flatMat('#34303c'),GLASSD=flatMat('#4b7396',{roughness:.2,metalness:.4}),CONC=flatMat('#c9c6bf'),STEEL=flatMat('#cfd4da',{metalness:.5,roughness:.4});
const TOWER_RED=NIGHT?new THREE.MeshStandardMaterial({color:'#ff6a2a',emissive:new THREE.Color('#ff7a2a'),emissiveIntensity:1.6,roughness:.5}):flatMat('#e8452c',{roughness:.6});
const TOWER_WHITE=NIGHT?new THREE.MeshStandardMaterial({color:'#ffd8a8',emissive:new THREE.Color('#ffc078'),emissiveIntensity:1.1,roughness:.5}):flatMat('#f7f4ee',{roughness:.6});

// ---------- Tokyo's places (each one's pin floats over its building) ----------
const RED=flatMat('#d8343a'),YEL=flatMat('#f7d23a'),NAVY=flatMat('#21304f'),WOOD=flatMat('#9a6a42'),LANTERN=glow('#ff7a3a',NIGHT?1.4:.35);
// Shibuya Scramble Crossing: the glass corner building with the giant screen over the crossing, the screen-covered
// block beside it, the station's green train carriage and the dog statue in the square
function buildScramble(g){
 bx(g,flatMat('#d9d5cc'),0,0,0,84,.6,70);
 // the corner building: a curved glass front, the whole face one screen
 const curve=new THREE.CylinderGeometry(26,26,52,32,1,false,-Math.PI*.5,Math.PI);const uv=curve.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*82/5/TILE,uv.getY(i)*52/4.4/TILE);
 g.add(mesh(curve,[wallMat('glass','#cfe2ee'),flatMat('#c9cdd2'),flatMat('#c9cdd2')],-6,26,4));
 boxWin(g,'glass','#cfe2ee','#c9cdd2',-28,0,4,22,52,52);
 bigScreen(g,-6,30,30.4,34,24,0,['#ff3f8f','#ffcf3a','#3fd0ff','SHIBUYA']);
 bigScreen(g,20.6,28,4,30,22,Math.PI/2,['#7a3fff','#ff3fd0','#ffd84a','LIVE']);
 bx(g,flatMat('#c9cdd2'),-17,52,4,48,1.6,50);
 for(const [x,z] of [[-30,-8],[-10,10],[-24,16]])bx(g,flatMat('#b9bcc2'),x,53.6,z,5,3,5);
 // the block behind, wrapped in screens and billboards
 boxWin(g,'plain','#e3ded4','#bdbab3',22,0,-22,30,40,26);
 bigScreen(g,22,24,-8.6,26,14,0,['#00d0ff','#ffffff','#ff4fa0','TOKYO']);
 gsign(g,37.4,26,-22,Math.PI/2,true,2,1.1);gsign(g,37.4,8,-28,Math.PI/2,true,9,1);
 // Hachiko square: the old green carriage, the dog on its plinth
 const car=new THREE.Group();car.position.set(30,0,30);car.rotation.y=-.5;bx(car,flatMat('#4f9a52'),0,0,0,8,6,22);bx(car,flatMat('#f2efe6'),0,3.6,0,8.2,1.4,22.2);bx(car,flatMat('#2c3a4a'),0,3,0,8.3,1.2,18);g.add(car);
 bx(g,flatMat('#a59e92'),14,0,36,4,3,4);g.add(mesh(GEO.sphere,flatMat('#7a6a52',{metalness:.4,roughness:.4}),14,4.4,36,1.6,1.8,2.6));
}
// Shibuya Sky: the Scramble Square tower, its glass crown and the open roof deck at the top
function buildShibuyaSky(g){
 bx(g,flatMat('#d6d2c9'),0,0,0,74,.6,64);
 boxWin(g,'glass','#d5e4ee','#c9cdd2',0,0,0,60,30,50);
 const body=new THREE.BoxGeometry(40,170,34);const uv=body.attributes.uv;const dims=[[34,170],[34,170],[40,34],[40,34],[40,170],[40,170]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const t=new THREE.Mesh(body,wallMat('glass','#c6dbe9'));t.position.set(0,30+85,0);g.add(t);
 // the vertical white fins and the stepped crown
 for(let i=-4;i<=4;i++)bx(g,WHITE,i*4.4,30,17.2,.8,170,.6);
 boxWin(g,'glass','#a9c4d9','#c9cdd2',0,200,0,36,10,30);
 bx(g,flatMat('#f2f0ea'),0,210,0,38,1.2,32);
 // the roof deck: a glass rail round the edge, a helipad mark, people at the rail
 const rail=new THREE.MeshStandardMaterial({color:'#e8f4fb',transparent:true,opacity:.45,roughness:.05});
 for(const [x,z,w,d] of [[0,16,38,.4],[0,-16,38,.4],[19,0,.4,32],[-19,0,.4,32]])bx(g,rail,x,211.2,z,w,2.4,d);
 bx(g,flatMat('#9aa0a6'),0,211.3,0,14,.2,14);
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;g.add(mesh(GEO.cyl8,flatMat(pick(['#1d1f26','#f4f2ee','#c43252','#3b6fd1'])),Math.cos(a)*15,212.6,Math.sin(a)*12,.5,2.4,.5));}
 text(g,'SHIBUYA SKY',3.6,glow('#ffffff',.8),0,190,17.6,0,.5,34);
}
// Don Quijote: the discount store, every face a billboard, the yellow sign, the entrance stacked with goods
function buildDonki(g){
 bx(g,flatMat('#d3cfc6'),0,0,0,64,.6,56);
 boxWin(g,'plain','#f2c94a','#bdbab3',0,0,-4,52,46,40);
 bx(g,flatMat('#e8402e'),0,38,16.2,52,8,.6);
 text(g,'DON QUIJOTE',4.2,flatMat('#ffe14a'),0,39.6,16.6,0,.6,48);
 for(let k=0;k<4;k++)gsign(g,-24+k*16,8,16.4,0,k%2===0,[0,3,6,9][k],1.15);
 gsign(g,26.4,6,-4,Math.PI/2,true,11,1.3);gsign(g,26.4,22,6,Math.PI/2,true,1,1.3);
 // goods piled out front under a striped awning
 bx(g,flatMat('#2f6fdc'),0,7,21,46,.4,8);
 for(let i=0;i<12;i++)bx(g,flatMat(pick(['#ff5f8f','#ffd43b','#4fc3f7','#7cf08a','#ffffff','#ff7a1a'])),-21+i*3.8,0,22,3,rr(2,4.5),4);
 bigScreen(g,0,26,16.4,26,10,0,['#ffcf3a','#ff3f6c','#ff9a1a','SALE']);
}
// Lawson Dogenzaka: a corner convenience store under an apartment block, blue band, bright window, bikes outside
function buildKonbini(g){
 bx(g,flatMat('#cfccc4'),0,0,0,44,.6,40);
 boxWin(g,'apt','#efe9e0','#c9c6bf',0,9,-4,34,26,28);
 bx(g,glow('#f4f8ff',NIGHT?1.4:.25),0,0,10.2,30,8,.4);
 boxWin(g,'plain','#ffffff','#c9c6bf',0,0,-4,34,9,28);
 bx(g,flatMat('#2b6cc4'),0,7.4,10.3,34.4,2,.6);bx(g,flatMat('#2b6cc4'),17.3,7.4,-4,.6,2,28.4);
 text(g,'LAWSON',1.5,WHITE,0,7.6,10.7,0,.3,14);
 for(let i=0;i<5;i++){const b=new THREE.Group();b.position.set(-14+i*3,0,16);bx(b,flatMat(pick(['#3b6fd1','#c43252','#f4f2ee','#2c3340'])),0,1,0,.4,1.4,4);b.add(mesh(new THREE.TorusGeometry(1,.15,4,12),DARK,0,1,-1.4).rotateY(Math.PI/2));b.add(mesh(new THREE.TorusGeometry(1,.15,4,12),DARK,0,1,1.4).rotateY(Math.PI/2));g.add(b);}
 bx(g,flatMat('#e8402e'),14,0,14,2,4,2);bx(g,flatMat('#2f6fdc'),11,0,14,2,4,2);// vending machines
}
// Your apartment in Nakameguro (the city's `home`): a white five-storey block by the canal, balconies, a rooftop and bikes
function buildApartment(g){
 bx(g,flatMat('#d6d1c6'),0,0,0,60,.6,46);
 boxWin(g,'apt','#f4f1ea','#d9d4ca',0,0,-6,40,30,26);
 bx(g,flatMat('#a8774c'),0,0,7.6,40,3.6,.6);// wood entrance screen
 bx(g,glow('#ffd88a',NIGHT?1.2:.15),0,0,7.8,6,3.2,.2);
 bx(g,flatMat('#e9e5dd'),0,30,-6,41,1.2,27);
 // the roof: a few plants, a bench, the antenna
 for(const [x,z] of [[-14,-14],[-8,-14],[12,2]])g.add(mesh(GEO.sphere,flatMat('#5a8f48'),x,32.4,z,2,1.8,2));
 g.add(mesh(GEO.cyl8,DARK,16,36,-14,.3,10,.3));
 // bikes and a cherry tree by the door
 for(let i=0;i<4;i++)bx(g,flatMat(pick(['#3b6fd1','#c43252','#f4f2ee'])),-16+i*2.6,0,14,.4,1.4,4);
}
// Takeshita Street: the arched gate at the top of the lane and the packed shopfronts going down it
function buildTakeshita(g){
 bx(g,flatMat('#d7cfc4'),0,0,0,40,.6,110);
 bx(g,flatMat('#e8e2d6'),0,.6,0,10,.2,110);// the lane
 for(let i=0;i<9;i++)for(const s of [-1,1]){const z=-48+i*12,h=rr(10,22);boxWin(g,'plain',pick(['#f4d6e2','#fff2b0','#d8ecff','#f2e8ff','#ffe3cc','#e2f5e0']),'#c9c6bf',s*12,0,z,12,h,11);
  gsign(g,s*6.2,rr(3,Math.max(4,h-12)),z,s>0?-Math.PI/2:Math.PI/2,true,Math.floor(rnd()*16),.7);
  bx(g,flatMat(pick(['#ff5f9e','#ffd43b','#7a5cff','#3fc6c6','#ff7a1a'])),s*6.4,4,z,1.4,.4,10);}
 // the gate: two posts, a deep arch board with the name, balloons on top
 for(const x of [-6,6])bx(g,flatMat('#e8e6e2'),x,0,56,1.2,13,1.2);
 bx(g,flatMat('#7a5cff'),0,12,56,14,4,1.6);bx(g,flatMat('#ff5f9e'),0,11,56.9,14,1,.2);
 text(g,'TAKESHITA ST',1.5,WHITE,0,12.8,56.9,0,.25,12.4);
 for(let i=0;i<7;i++)g.add(mesh(GEO.sphere,flatMat(['#ff5f9e','#ffd43b','#3fb6ff','#7cf08a','#b38cff','#ff7a1a','#ffffff'][i]),-6+i*2,17.6+Math.sin(i)*.6,56,1,1.1,1));
}
// Yoyogi Park: the open lawn by the event plaza, a fountain, dancers' stage and the swooping national gymnasium
function buildYoyogi(g){
 bx(g,flatMat('#94b46a'),0,0,0,150,.4,110);
 g.add(mesh(new THREE.CylinderGeometry(12,12,.6,32),new THREE.MeshStandardMaterial({color:'#5fb0d8',roughness:.1}),-30,.5,10));
 g.add(mesh(GEO.cyl8,flatMat('#eef4f8'),-30,3,10,.8,6,.8));
 bx(g,flatMat('#e8e2d4'),-30,.45,-30,30,.3,6);bx(g,flatMat('#e8e2d4'),20,.45,10,6,.3,80);
 // the event plaza stage
 bx(g,flatMat('#cfc9bc'),-52,0,-42,26,1.6,14);bx(g,flatMat('#2c3340'),-52,1.6,-48,26,10,1);
 // the gymnasium: two concrete curves with a sagging roof between them
 const gym=new THREE.Group();gym.position.set(30,0,-20);
 const roof=new THREE.Mesh(new THREE.SphereGeometry(40,48,16,0,Math.PI*2,0,.55),flatMat('#cfd3d6',{metalness:.4,roughness:.35}));roof.scale.set(1.2,.5,.8);roof.position.y=0;gym.add(roof);
 boxWin(gym,'plain','#e3ded4','#bdbab3',0,0,0,60,8,40);
 for(const s of [-1,1]){const tw=new THREE.Mesh(GEO.cyl8,flatMat('#dad6cc'),);tw.position.set(s*38,13,0);tw.scale.set(2.2,26,2.2);gym.add(tw);}
 rod3(gym,[-38,26,0],[38,26,0],.8,flatMat('#9aa0a6'));
 g.add(gym);
 text(g,'YOYOGI PARK',4,flatMat('#2f5a34'),-20,.6,54,0,.6,52);
}
function rod3(g,a,b,t,mat){beam(g,new THREE.Vector3(...a),new THREE.Vector3(...b),t,mat);}
// Golden Gai: rows of tiny two-storey bars along narrow alleys, paper lanterns, the red Kabukicho gate beside it
function buildGoldenGai(g){
 bx(g,flatMat('#bdb4a6'),0,0,0,90,.6,70);
 for(let r=0;r<4;r++)for(let i=0;i<10;i++){const x=-38+i*7.8,z=-26+r*16+(r%2?2:0),h=rr(7,10);boxWin(g,'plain',pick(['#7a5a48','#5a4a52','#8a6a50','#6a5a4a','#4f4a5a','#9a7a58']),'#4a4448',x,0,z,6.8,h,6.2);
  if(rnd()<.7)g.add(mesh(GEO.cyl8,LANTERN,x+rr(-2,2),h*.55,z+3.4,.7,1.4,.7));
  if(rnd()<.35)gsign(g,x,1,z+3.3,0,true,Math.floor(rnd()*16),.45);}
 // the gate: red frame, lit name board
 for(const x of [-12,12])bx(g,RED,x,0,40,1.4,16,1.4);
 bx(g,RED,0,15,40,26,4,1.6);
 text(g,'GOLDEN GAI',2.2,glow('#fff1b8',1.2),0,15.8,40.9,0,.3,22);
}
// Akihabara Electric Town: the station-side block wrapped in giant anime and game billboards, the yellow name sign
function buildAkiba(g){
 bx(g,flatMat('#d0ccc4'),0,0,0,80,.6,60);
 boxWin(g,'plain','#e6e1d8','#bdbab3',-18,0,-6,34,44,36);
 boxWin(g,'plain','#d8d2c8','#bdbab3',18,0,-10,30,58,30);
 bigScreen(g,-18,26,12.2,30,22,0,['#ff4fa0','#ffd43b','#4fc3f7','アニメ']);
 bigScreen(g,18,34,5.2,26,26,0,['#3fd0ff','#7a3fff','#ff3fd0','GAME']);
 bigScreen(g,33.2,30,-10,26,20,Math.PI/2,['#ffcf3a','#ff6a3a','#ff2f7a','NEW']);
 for(let k=0;k<5;k++)gsign(g,-34+k*7,2,12.6,0,true,[4,6,7,8,12][k],.9);
 bx(g,YEL,-18,44,-6,30,6,1.2);text(g,'ELECTRIC TOWN',2.6,flatMat('#d8343a'),-18,45,-5,0,.4,28);
}
// GiGO Akihabara: the arcade tower, red sign down the corner, every floor lit by crane games
function buildArcade(g){
 bx(g,flatMat('#d0ccc4'),0,0,0,48,.6,44);
 boxWin(g,'plain','#ece6dc','#bdbab3',0,0,-4,32,50,30);
 for(let f=0;f<6;f++)bx(g,glow(pick(['#ff5fb0','#3fd0ff','#ffd84a','#7cf08a']),NIGHT?1.4:.5),0,2+f*8,11.3,28,4.6,.2);
 bx(g,RED,16.6,8,11,3,40,3);
 for(const [i,ch] of ['G','I','G','O'].entries())text(g,ch,4,WHITE,16.6,40-i*8,12.6,0,.4);
 // crane machines on the pavement and a gacha wall
 for(let i=0;i<4;i++){const c=new THREE.Group();c.position.set(-12+i*6,0,16);bx(c,flatMat('#f4f2ee'),0,0,0,4,7,4);bx(c,glow(pick(['#ff9ad0','#9ae0ff','#fff09a']),.8),0,2.4,0,3.4,3.4,3.4);g.add(c);}
}
// Senso-ji: Kaminarimon with its giant lantern, the stalls of Nakamise, the main hall and the five-storey pagoda
function hroof(g,x,y,z,w,d,h,col){g.add(mesh(GEO.hip,flatMat(col),x,y,z,w,h,d));}
function buildSensoji(g){
 const red=flatMat('#c8352a'),roof='#3d4048';
 bx(g,flatMat('#d9d2c2'),0,0,-10,90,.6,130);
 bx(g,red,0,0,60,22,12,8);hroof(g,0,12,60,30,14,7,roof);
 g.add(mesh(GEO.cyl,glow('#e2382c',NIGHT?1.2:.15),0,5,64.5,3,6,3));
 for(let i=0;i<7;i++)for(const s of [-1,1]){bx(g,flatMat('#efe6d6'),s*10,0,48-i*9,7,5,8);hroof(g,s*10,5,48-i*9,9,9,2.6,'#a83228');}
 bx(g,flatMat('#b5c0c4'),0,0,-36,44,3,34);bx(g,red,0,3,-36,36,12,26);hroof(g,0,15,-36,50,40,18,roof);hroof(g,0,24,-36,30,22,10,roof);
 const px=-32,pz=-6;for(let i=0;i<5;i++){const w=16-i*1.8;bx(g,red,px,i*9,pz,w*.7,6,w*.7);hroof(g,px,i*9+5,pz,w+6,w+6,3.5,roof);}
 g.add(mesh(GEO.cyl8,GOLD,px,52,pz,.6,14,.6));
 g.add(mesh(GEO.sphere,flatMat('#9a9a8a'),28,1,-4,6,1,4));// the incense burner yard
 bx(g,flatMat('#7a6a5a'),28,0,-4,4,3,4);
}
// Tsukiji Outer Market: rows of stalls under blue and white awnings, a lane of people, the shrine at the corner
function buildTsukiji(g){
 bx(g,flatMat('#cfc9bd'),0,0,0,96,.6,80);
 for(let r=0;r<4;r++){const z=-30+r*18;for(let i=0;i<9;i++){const x=-40+i*10;boxWin(g,'plain',pick(['#e8e2d6','#d9d2c4','#efe9dc']),'#9aa0a6',x,0,z,9,rr(5,9),8);
  bx(g,flatMat(pick(['#2f6fdc','#f4f2ee','#2f6fdc','#c8343e','#3fa36b'])),x,4.2,z+5,9.2,.3,3.4);
  if(rnd()<.5)gsign(g,x,5,z+4.3,0,true,Math.floor(rnd()*16),.4);}}
 // the shrine at the corner
 bx(g,flatMat('#b98a5a'),38,0,34,10,6,8);hroof(g,38,6,34,14,12,4,'#454a52');for(const x of [33,43])bx(g,RED,x,0,40,.8,8,.8);bx(g,RED,38,8,40,12,1,1);
 text(g,'TSUKIJI',4,flatMat('#21304f'),-20,.6,42,0,.6,30);
}
// Odaiba Seaside Park: the beach and the boardwalk facing the bridge, the little Statue of Liberty and palms
function buildSeaside(g){
 bx(g,flatMat('#efdcae'),0,0,-6,96,.5,34);
 bx(g,flatMat('#e6cf9c'),0,0,-26,100,.3,8);
 bx(g,flatMat('#b98d5e'),0,0,16,96,1.2,10);
 for(let i=0;i<9;i++){const x=-44+i*11;g.add(mesh(GEO.cyl8,flatMat('#8a6a48'),x,6,24,.4,12,.4));g.add(mesh(GEO.sphere,flatMat('#4f8a3d'),x,12,24,4,1.4,4));}
 // the little Statue of Liberty on its plinth at the end of the deck
 bx(g,flatMat('#d9d4ca'),40,0,10,6,8,6);g.add(mesh(GEO.cyl8,flatMat('#7fbfa8',{metalness:.3}),40,12,10,1.4,8,1.4));g.add(mesh(GEO.cyl8,flatMat('#7fbfa8'),41.4,17,10,.4,4,.4));g.add(mesh(GEO.sphere,glow('#ffd88a',.6),41.4,19.4,10,.9,1.2,.9));
 for(let i=0;i<6;i++){g.add(mesh(new THREE.ConeGeometry(4,1.4,12),flatMat(pick(['#ff5f8f','#ffd43b','#3fb6ff','#f4f2ee'])),-34+i*10,4,-6));g.add(mesh(GEO.cyl8,WHITE,-34+i*10,2,-6,.2,4,.2));}
 for(let i=0;i<10;i++)g.add(mesh(GEO.cyl8,flatMat(pick(['#1d1f26','#f4f2ee','#c43252','#3b6fd1','#e8c35a'])),rr(-40,30),1.2,rr(-20,4),.5,2.4,.5));
 text(g,'ODAIBA SEASIDE PARK',3.4,flatMat('#21304f'),-6,1.2,21.4,0,.6,60);
}
// Tokyo Big Sight: four inverted pyramids on legs over the glass entrance hall, the long exhibition halls behind
function buildBigSight(g){
 bx(g,flatMat('#d6d3cc'),0,0,0,130,.6,100);
 boxWin(g,'glass','#cfe2ee','#c9cdd2',0,0,10,60,14,30);
 for(let i=0;i<4;i++){const x=(i%2?1:-1)*15,z=(i<2?-1:1)*12;const pyr=new THREE.Mesh(new THREE.ConeGeometry(14,22,4,1).rotateY(Math.PI/4).rotateX(Math.PI),wallMat('glass','#b9cfe0'));pyr.position.set(x,40,z-4);g.add(pyr);}
 for(const [x,z] of [[-15,-16],[15,-16],[-15,8],[15,8]])g.add(mesh(GEO.cyl8,flatMat('#e8e6e2'),x,14,z,1.4,28,1.4));
 bx(g,WHITE,0,28,-4,56,1.4,40);
 for(const s of [-1,1])boxWin(g,'plain','#e8e6e2','#c9cdd2',s*48,0,-10,30,18,70);
 text(g,'TOKYO BIG SIGHT',4,flatMat('#21304f'),0,15,25.4,0,.6,58);
}

// ---------- decor landmarks ----------
// Tokyo Tower: a red and white lattice with two decks, lit orange at night
function buildTokyoTower(g){
 const H=150,base=30,top=3;const lvl=y=>base+(top-base)*Math.pow(y/H,.62);
 const mat=y=>Math.floor(y/H*7)%2?TOWER_WHITE:TOWER_RED;
 const steps=18;
 for(let k=0;k<steps;k++){const y0=k/steps*H,y1=(k+1)/steps*H,r0=lvl(y0),r1=lvl(y1),m=mat((y0+y1)/2),t=Math.max(.6,2.2-k*.1);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,b=a+Math.PI/2;const c0=new THREE.Vector3(Math.cos(a)*r0,y0,Math.sin(a)*r0),c1=new THREE.Vector3(Math.cos(a)*r1,y1,Math.sin(a)*r1),d0=new THREE.Vector3(Math.cos(b)*r0,y0,Math.sin(b)*r0),d1=new THREE.Vector3(Math.cos(b)*r1,y1,Math.sin(b)*r1);
   beam(g,c0,c1,t,m);beam(g,c0,d1,t*.45,m);beam(g,d0,c1,t*.45,m);beam(g,c1,d1,t*.5,m);}}
 // arch legs at the base
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;g.add(mesh(GEO.boxg,TOWER_RED,Math.cos(a)*base,6,Math.sin(a)*base,5,12,5));}
 bx(g,flatMat('#eef0f2'),0,H*.42,0,lvl(H*.42)*1.6,7,lvl(H*.42)*1.6);bx(g,GLASSD,0,H*.42+7,0,lvl(H*.42)*1.4,4,lvl(H*.42)*1.4);
 bx(g,flatMat('#eef0f2'),0,H*.72,0,9,4,9);
 g.add(mesh(GEO.cyl8,TOWER_WHITE,0,H+14,0,1,28,1));g.add(mesh(GEO.cyl8,TOWER_RED,0,H+6,0,1.6,10,1.6));
 boxWin(g,'plain','#ebe6dc','#c9c6bf',0,0,46,70,14,30);
}
// Skytree: the tallest thing in the city, a pale lattice taper with two glass decks
function buildSkytree(g){
 const H=330;
 const lat=canvasTex(128,512,(c,w,h)=>{c.fillStyle=NIGHT?'#0c1630':'#e7eef3';c.fillRect(0,0,w,h);c.strokeStyle=NIGHT?'#7fb0ff':'#a9b8c4';c.lineWidth=3;for(let i=-h;i<h*2;i+=24){c.beginPath();c.moveTo(0,i);c.lineTo(w,i+w);c.stroke();c.beginPath();c.moveTo(w,i);c.lineTo(0,i+w);c.stroke();}},true);lat.repeat.set(6,10);
 const prof=[];for(let i=0;i<=20;i++){const y=i/20*H*.8;const r=34-26*Math.pow(i/20,.8);prof.push(new THREE.Vector2(r,y));}
 const body=new THREE.Mesh(new THREE.LatheGeometry(prof,24),new THREE.MeshStandardMaterial({map:lat,roughness:.6,emissive:new THREE.Color(NIGHT?'#6fa0ff':'#000'),emissiveMap:NIGHT?lat:null,emissiveIntensity:NIGHT?1.4:0}));g.add(body);
 g.add(mesh(new THREE.CylinderGeometry(19,17,14,24),wallMat('glass','#c6dcec'),0,H*.47,0));
 g.add(mesh(new THREE.CylinderGeometry(20,20,2,24),WHITE,0,H*.47+7.5,0));
 g.add(mesh(new THREE.CylinderGeometry(13,12,8,24),wallMat('glass','#c6dcec'),0,H*.67,0));
 g.add(mesh(new THREE.CylinderGeometry(4,7,H*.22,12),flatMat('#dfe5ea'),0,H*.8+H*.11,0));
 g.add(mesh(GEO.cyl8,glow('#ff3b3b',2),0,H*1.02,0,1.2,4,1.2));
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3;g.add(mesh(GEO.boxg,flatMat('#dfe5ea'),Math.cos(a)*30,10,Math.sin(a)*30,10,20,10));}
 boxWin(g,'glass','#d2e4f0','#cfd6dd',50,0,30,80,16,40);
}
// Meiji Shrine: a huge wooden torii and a copper-roofed hall inside the forest
function buildShrine(g){
 const wood=flatMat('#8a6a48');
 bx(g,flatMat('#e3dccb'),0,0,0,70,.5,50);
 bx(g,flatMat('#efe9dc'),0,.5,-6,50,8,26);hroof(g,0,8.5,-6,64,40,14,'#5f9a86');
 // torii, out front on the path
 const T=new THREE.Group();T.position.set(0,0,46);
 for(const x of [-10,10])T.add(mesh(GEO.cyl,wood,x,11,0,1.6,22,1.6));
 bx(T,wood,0,18,0,24,1.6,2);bx(T,wood,0,21.6,0,30,2,2.6);g.add(T);
 bx(g,flatMat('#e3dccb'),0,0,30,8,.4,40);
}
// Tokyo Metropolitan towers: twin granite towers that split at the top
function buildTwinTowers(g){
 boxWin(g,'plain','#bfc3c6','#9da2a6',0,0,0,90,40,50);
 for(const x of [-24,24]){boxWin(g,'plain','#c8ccce','#9da2a6',x,40,0,32,150,40);boxWin(g,'plain','#c8ccce','#9da2a6',x+(x<0?-3:3),190,0,20,30,30);g.add(mesh(new THREE.CylinderGeometry(10,10,8,16,1,false,0,Math.PI),flatMat('#9da2a6'),x+(x<0?-3:3),224,0).rotateZ(0));}
}
function buildCocoon(g){
 const prof=[];for(let i=0;i<=24;i++){const t=i/24;prof.push(new THREE.Vector2(14+12*Math.sin(t*Math.PI)-6*t,t*190));}
 const net=canvasTex(128,256,(c,w,h)=>{c.fillStyle='#bcd7ea';c.fillRect(0,0,w,h);c.strokeStyle='#f4f8fb';c.lineWidth=6;for(let i=-h;i<h*2;i+=32){c.beginPath();c.moveTo(0,i);c.bezierCurveTo(w*.3,i+20,w*.7,i+50,w,i+70);c.stroke();c.beginPath();c.moveTo(w,i);c.bezierCurveTo(w*.7,i+20,w*.3,i+50,0,i+70);c.stroke();}},true);net.repeat.set(4,6);
 g.add(new THREE.Mesh(new THREE.LatheGeometry(prof,32),new THREE.MeshStandardMaterial({map:net,roughness:.3,metalness:.3,emissive:new THREE.Color(NIGHT?'#9cc8ff':'#000'),emissiveIntensity:NIGHT?.5:0})));
}
// Odaiba: the TV studios with the silver sphere, a palette-coloured Ferris wheel and a beach
function buildOdaiba(g){
 const frame=flatMat('#e7e9ec',{metalness:.3,roughness:.4});
 for(const [x,w] of [[-30,30],[30,30]])boxWin(g,'plain','#dfe3e8','#c7ccd2',x,0,0,w,70,40);
 for(let y=20;y<=70;y+=25)bx(g,frame,0,y,0,96,4,42);
 g.add(mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#e9edf2',metalness:.85,roughness:.2,envMap:ENV,envMapIntensity:.9}),0,58,0,17,17,17));
}
function buildWheel(g,R=44,cols=['#ff5fb0','#3fb6ff','#ffd24a','#7cf08a','#b38cff']){
 const fw=new THREE.Group();fw.rotation.y=YAW;g.add(fw);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(R,1.4,8,72),WHITE);ring.position.y=R+12;fw.add(ring);
 for(let i=0;i<36;i++){const a=i/36*Math.PI*2;const sp=new THREE.Mesh(GEO.boxg,WHITE);sp.scale.set(.4,R,.4);sp.position.set(Math.cos(a)*R/2,R+12+Math.sin(a)*R/2,0);sp.rotation.z=a-Math.PI/2;fw.add(sp);
  const cab=new THREE.Mesh(GEO.boxg,glow(cols[i%cols.length],1.2));cab.scale.set(3.4,3.4,3.4);cab.position.set(Math.cos(a)*R,R+12+Math.sin(a)*R-2,0);fw.add(cab);}
 for(const sx of [-1,1]){const leg=new THREE.Mesh(GEO.boxg,WHITE);leg.scale.set(2,R+14,2);leg.position.set(sx*12,(R+12)/2,0);leg.rotation.z=sx*.26;fw.add(leg);}
}
// The Imperial Palace: stone walls inside the moat, the double bridge, a white corner turret and gravel lawns
function buildPalace(){
 const stone=flatMat('#a7a29a');
 for(let i=0;i<PALACE_IN.length;i++){const a=mw(PALACE_IN[i]),b=mw(PALACE_IN[(i+1)%PALACE_IN.length]);const cx_=(a[0]+b[0])/2,cz_=(a[1]+b[1])/2,L=Math.hypot(b[0]-a[0],b[1]-a[1]);obox(stone,flatMat('#8f9a7e'),cx_,-2,cz_,L+2,7,4,Math.atan2(-(b[1]-a[1]),b[0]-a[0]));}
 // the turret on the south-east corner
 const tw=m2w(PALACE.x+PALACE.rx*.78,PALACE.y+PALACE.ry*.72);obox(flatMat('#f4f1ea'),flatMat('#f4f1ea'),tw.x,5,tw.z,22,12,16,0);addGeo(flatMat('#5a6068'),GEO.hip,M4(tw.x,17,tw.z,0,28,10,22));obox(flatMat('#f4f1ea'),null,tw.x,21,tw.z,12,6,10,0);addGeo(flatMat('#5a6068'),GEO.hip,M4(tw.x,27,tw.z,0,17,7,14));
 // palace halls in the middle, low with green-grey roofs
 const ph=m2w(PALACE.x-20,PALACE.y-10);obox(flatMat('#e9e4d8'),null,ph.x,0,ph.z,90,8,40,.2);addGeo(flatMat('#6f7b78'),GEO.hip,M4(ph.x,8,ph.z,.2,100,10,48));
 const ph2=m2w(PALACE.x+50,PALACE.y-40);obox(flatMat('#e9e4d8'),null,ph2.x,0,ph2.z,50,7,30,.2);addGeo(flatMat('#6f7b78'),GEO.hip,M4(ph2.x,7,ph2.z,.2,58,8,36));
 // the double bridge across the south moat
 const br=m2w(PALACE.x+30,PALACE.y+PALACE.ry+10);for(const off of [0]){obox(flatMat('#c9c4ba'),flatMat('#bdb7ab'),br.x,0,br.z+off,14,2.4,50,0);for(const s of [-1,1])obox(flatMat('#e8e3d8'),null,br.x+s*7,2.4,br.z,1,1.6,50,0);}
 // pines across the gravel and the inner gardens
 for(let i=0;i<260;i++){const m={x:PALACE.x+rr(-1,1)*PALACE.rx,y:PALACE.y+rr(-1,1)*PALACE.ry};if(!inPoly(m,palaceShape(-10)))continue;if(Math.hypot((m.x-PALACE.x+20)/70,(m.y-PALACE.y+10)/36)<1)continue;const w=m2w(m.x,m.y);(rnd()<.55?pine:tree)(w.x,w.z,rr(.8,1.2));}
}

// ---------- trees ----------
const trees=[],pines=[];
function tree(x,z,s=1,y=0,kind='green'){trees.push({x,z,s,y,kind});}
function pine(x,z,s=1,y=0){pines.push({x,z,s,y});}
const TREE_COLS={green:['#5d9441','#6aa448','#4f8a3d','#78ad4e','#5a9452'],forest:['#3f7a35','#4a8a3a','#376e30','#538f40','#2f6a2c'],ginkgo:['#e3b83a','#d9a92c','#e8c452','#cfa030','#c9b048'],maple:['#d8402a','#e25a2a','#c8341f','#e8782e'],cherry:['#c97a5a','#d98c5f','#b8704f','#a8884f'],hill:['#4c7a3a','#5b8742','#46703a','#6a8f48']};
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),trees.length),trunk=new THREE.InstancedMesh(trunkG,flatMat('#6e5236'),trees.length);
 const m=new THREE.Matrix4(),c=new THREE.Color();
 trees.forEach((t,i)=>{const s=t.s*rr(5,7.5);m.compose(new THREE.Vector3(t.x,t.y+s*1.2+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.85,1.1),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(TREE_COLS[t.kind])).offsetHSL(0,0,rr(-.04,.04)));m.compose(new THREE.Vector3(t.x,t.y+s*.6,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.4,s*.6));trunk.setMatrixAt(i,m);});
 // black pines: flat layered crowns
 const layers=[];for(let i=0;i<3;i++){const l=new THREE.CylinderGeometry(1-i*.25,1.1-i*.25,.45,7);l.translate(rr(-.2,.2),i*.55,rr(-.2,.2));layers.push(l.toNonIndexed());}
 const pg=mergeGeometries(layers);
 const pc=new THREE.InstancedMesh(pg,new THREE.MeshStandardMaterial({color:'#2f5a34',roughness:.9,flatShading:true}),pines.length),pt=new THREE.InstancedMesh(trunkG,flatMat('#5a4632'),pines.length);
 pines.forEach((p,i)=>{const s=p.s*rr(5,7);m.compose(new THREE.Vector3(p.x,p.y+s*1.1,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*1.2,s));pc.setMatrixAt(i,m);pc.setColorAt(i,c.set(pick(['#2f5a34','#355f38','#2a5230'])));m.compose(new THREE.Vector3(p.x,p.y+s*.55,p.z),new THREE.Quaternion(),new THREE.Vector3(s*.4,s*1.1,s*.4));pt.setMatrixAt(i,m);});
 for(const o of [crown,trunk,pc,pt]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}

// ---------- the ground painting (world space) and an occupancy mask ----------
const CW=8192,cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0);
const cx=x=>(x-WB.x0)*cs,cz=z=>(z-WB.z0)*cs;
let groundCanvas,G;// G: ground 2d context
let LC,LG;const lcs=()=>LC.width/(WB.x1-WB.x0);// night light on the ground, emitted rather than lit
function lightDot(x,z,r,rgb,a){const k=lcs(),X=(x-WB.x0)*k,Z=(z-WB.z0)*k,R=r*k;const gr=LG.createRadialGradient(X,Z,0,X,Z,R);gr.addColorStop(0,`rgba(${rgb},${a})`);gr.addColorStop(1,`rgba(${rgb},0)`);LG.fillStyle=gr;LG.fillRect(X-R,Z-R,R*2,R*2);}
const MK=1;// mask pixels per world unit
const mask=document.createElement('canvas');mask.width=Math.ceil((WB.x1-WB.x0)*MK);mask.height=Math.ceil((WB.z1-WB.z0)*MK);
const MG=mask.getContext('2d');MG.fillStyle='#000';MG.fillRect(0,0,mask.width,mask.height);MG.fillStyle=MG.strokeStyle='#fff';MG.lineCap='round';MG.lineJoin='round';
let MASK=null;
const free=(x,z)=>{const i=Math.floor((z-WB.z0)*MK)*mask.width+Math.floor((x-WB.x0)*MK);return MASK[i*4]<128;};
// draw a world-space polyline on both the ground and the mask
function wpath(g,pts,k,ox,oz,close){g.beginPath();pts.forEach(([x,z],i)=>{const X=(x-ox)*k,Z=(z-oz)*k;i?g.lineTo(X,Z):g.moveTo(X,Z);});if(close)g.closePath();}
function strokeW(pts,width,color,{maskPad=null,dash=null,cap='round'}={}){
 G.save();G.lineCap=cap;G.lineJoin='round';G.strokeStyle=color;G.lineWidth=width*cs;if(dash)G.setLineDash(dash.map(d=>d*cs));wpath(G,pts,cs,WB.x0,WB.z0);G.stroke();G.restore();
 if(maskPad!=null){MG.lineWidth=(width+maskPad)*MK;wpath(MG,pts,MK,WB.x0,WB.z0);MG.stroke();}
}
function fillW(pts,color,toMask=false){G.fillStyle=color;wpath(G,pts,cs,WB.x0,WB.z0,true);G.fill();if(toMask){wpath(MG,pts,MK,WB.x0,WB.z0,true);MG.fill();}}
const mapToW=pts=>pts.map(mw);
function worldRect(g,x0,z0,x1,z1){g.fillRect(cx(x0),cz(z0),(x1-x0)*cs,(z1-z0)*cs);}
function maskRect(x0,z0,x1,z1){MG.fillRect((x0-WB.x0)*MK,(z0-WB.z0)*MK,(x1-x0)*MK,(z1-z0)*MK);}
function mapEllipse(e,pad=0,n=56){const pts=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;pts.push([e.x+Math.cos(a)*(e.rx+pad)+3*Math.sin(a*5),e.y+Math.sin(a)*(e.ry+pad)+3*Math.cos(a*4)]);}return pts;}
function resample(pts,step){const out=[pts[0]];let carry=0;for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx2,bz]=pts[i+1];const L=Math.hypot(bx2-ax,bz-az);let t=step-carry;while(t<=L){out.push([ax+(bx2-ax)*t/L,az+(bz-az)*t/L]);t+=step;}carry=L-(t-step);}if(Math.hypot(out.at(-1)[0]-pts.at(-1)[0],out.at(-1)[1]-pts.at(-1)[1])>step*.3)out.push(pts.at(-1));return out;}

// ---------- the road network ----------
// Arterials: curved avenues, in map space (smoothed in world space)
// ---------- the road network ----------
// Arterials: the real avenues between the places, in map space (smoothed in world space)
const ARTERIALS=[
 {pts:[[470,-60],[472,120],[482,300],[505,440],[545,600],[566,720],[574,800],[605,950],[640,1100],[680,1260]],w:22},// Meiji-dori: Shinjuku, Harajuku, Shibuya, Ebisu
 {pts:[[-80,322],[200,302],[400,286],[600,282],[800,262],[1000,244],[1150,242],[1350,258],[1500,268],[1700,282],[2120,300]],w:22},// Yasukuni-dori, east to the river
 {pts:[[574,800],[680,720],[780,620],[868,505]],w:24,ginkgo:true},// Aoyama-dori, Shibuya to the palace
 {pts:[[-80,862],[200,834],[400,812],[574,800]],w:22},// Route 246 out of Shibuya
 {pts:[[1180,-60],[1180,120],[1172,300],[1190,480],[1212,640],[1250,760],[1280,900],[1262,1010]],w:22,ginkgo:true},// Chuo-dori: Akihabara, Ginza, down to Tsukiji
 {pts:[[700,955],[900,962],[1100,940],[1262,1010]],w:20},
 {pts:[[1352,-60],[1362,120],[1385,300],[1402,500],[1422,700],[1438,860]],w:18},// Kokusai-dori and the river road
 {pts:[[868,505],[902,640],[922,780],[962,960],[1002,1260]],w:20},// Sakurada-dori south
 {pts:[[1190,480],[1400,472],[1600,462],[1900,470],[2120,480]],w:22},// east over the Sumida
 {pts:[[1212,640],[1420,652],[1700,640],[2120,640]],w:20},
 {pts:[[-80,640],[150,660],[300,690],[430,730],[574,800]],w:18},// Inokashira-dori under the park
 {pts:[[700,400],[722,560],[762,720],[802,900],[822,1260]],w:18},// Gaien-nishi-dori through Roppongi
 {pts:[[1560,1100],[1680,1040],[1800,1020],[1872,1060]],w:18},// Odaiba's boulevard
 {pts:[[1600,-60],[1640,120],[1700,300],[1720,470]],w:18},
 {pts:[[200,302],[180,500],[150,660],[160,820],[200,834]],w:16},
];
// Elevated expressways: the Shuto loop round the palace, out to Shinjuku and Shibuya, and the Rainbow Bridge to Odaiba
const EXPRESS=[
 {pts:[[822,425],[860,305],[960,265],[1080,285],[1122,385],[1102,482],[1002,522],[882,512],[822,425]],closed:true,y:17},
 {pts:[[822,425],[700,385],[560,342],[400,332],[240,352],[-80,382]],y:17},// Route 4 to Shinjuku
 {pts:[[882,512],[800,640],[700,742],[600,832],[450,902],[250,940],[-80,962]],y:17},// Route 3 past Shibuya
 {pts:[[1102,482],[1150,620],[1180,800],[1200,940],[1250,1025],[1340,1012],[1450,988],[1560,962],[1650,968]],y:17,bridge:[.62,.9]},// Route 1 and the Rainbow Bridge
];
const ARTS=[],EXPS=[];
function wPoly(mpts,closed=false){return resample((closed?catmullClosed(mpts,6):catmull(mpts,6)).map(mw),5);}

// Districts: each has its own street grid, angle and building character; the nearest district owns each spot
const DISTRICTS=[
 {c:[210,210],ang:2,px:112,pz:100,type:'towers'},// Nishi-Shinjuku
 {c:[500,215],ang:14,px:44,pz:40,type:'neon'},// Kabukicho
 {c:[560,560],ang:24,px:50,pz:44,type:'shops'},// Harajuku and Omotesando
 {c:[600,840],ang:32,px:46,pz:42,type:'neon'},// Shibuya
 {c:[250,960],ang:-10,px:42,pz:38,type:'res'},// Nakameguro
 {c:[480,1070],ang:-24,px:48,pz:42,type:'mid'},// Ebisu and Daikanyama
 {c:[810,720],ang:-14,px:72,pz:62,type:'office'},// Roppongi
 {c:[730,520],ang:0,px:56,pz:48,type:'mid'},// Akasaka
 {c:[1150,460],ang:0,px:84,pz:72,type:'office'},// Marunouchi
 {c:[1190,215],ang:16,px:42,pz:38,type:'neon'},// Akihabara
 {c:[1240,70],ang:-10,px:44,pz:40,type:'res'},// Ueno
 {c:[1400,250],ang:30,px:40,pz:36,type:'old'},// Asakusa
 {c:[1780,300],ang:-20,px:44,pz:40,type:'res'},// Sumida
 {c:[1760,600],ang:10,px:50,pz:44,type:'mid'},// Koto
 {c:[1220,640],ang:8,px:54,pz:46,type:'neon'},// Ginza
 {c:[1080,820],ang:0,px:80,pz:70,type:'office'},// Shiodome
 {c:[1170,980],ang:28,px:72,pz:64,type:'docks'},// Shibaura
 {c:[1680,1050],ang:0,px:58,pz:50,type:'island'},// Odaiba
 {c:[900,1000],ang:-6,px:56,pz:48,type:'mid'},// Mita
 {c:[660,300],ang:-6,px:52,pz:46,type:'mid'},// Yotsuya
 {c:[50,470],ang:-16,px:44,pz:40,type:'res'},// Sasazuka
 {c:[160,1170],ang:-8,px:42,pz:38,type:'res'},// Meguro
 {c:[780,1160],ang:20,px:52,pz:46,type:'mid'},// Shirokane
 {c:[1500,560],ang:12,px:46,pz:40,type:'res'},// Nihonbashi riverside
];

DISTRICTS.forEach((d,i)=>{d.i=i;const w=m2w(...d.c);d.wx=w.x;d.wz=w.z;d.a=d.ang*Math.PI/180;d.ca=Math.cos(d.a);d.sa=Math.sin(d.a);d.ph=rr(0,100);d.ph2=rr(0,100);});
function owner(x,z){const m=gm(x,z);const wx=m.x+28*Math.sin(m.y/83+1.3)+14*Math.sin(m.x/37),wy=m.y+22*Math.sin(m.x/97+.4)+10*Math.cos(m.y/29);
 if(isIsland(m))return DISTRICTS.find(d=>d.type==='island');let best=null,bd=1e9;for(const d of DISTRICTS){if(d.type==='island')continue;const dd=Math.hypot(wx-d.c[0],(wy-d.c[1])*1.15);if(dd<bd){bd=dd;best=d;}}return best;}
// district-local (u,v) <-> world, with a gentle warp so streets curve
const WARP=18;
function d2w(d,u,v){const uu=u+WARP*Math.sin(v/210+d.ph),vv=v+WARP*Math.sin(u/240+d.ph2);return [d.wx+uu*d.ca+vv*d.sa,d.wz-uu*d.sa+vv*d.ca];}
function dAngle(d,u,v){// building rotation that follows the warped grid
 const du=WARP/210*Math.cos(v/210+d.ph);return d.a-Math.atan(du);}
const STREET_W=8;
const isLand=m=>!isWater(m)&&!inPoly(m,PALACE_MOAT)&&(!isBay(m)||isIsland(m));

function paintBase(){
 const c=document.createElement('canvas');c.width=CW;c.height=Math.ceil((WB.z1-WB.z0)*cs);groundCanvas=c;G=c.getContext('2d');
 LC=document.createElement('canvas');LC.width=2048;LC.height=Math.ceil(c.height*2048/CW);LG=LC.getContext('2d');LG.fillStyle='#000';LG.fillRect(0,0,LC.width,LC.height);LG.globalCompositeOperation='lighter';
 G.fillStyle='#d3d0c9';G.fillRect(0,0,c.width,c.height);
 for(let i=0;i<70000;i++){G.fillStyle=`rgba(${rnd()<.5?255:110},${rnd()<.5?250:108},${rnd()<.5?245:104},.05)`;G.fillRect(rnd()*c.width,rnd()*c.height,3,3);}
}
function paintWater(){
 // Sumida river: embankment walls, water, a lighter channel
 const sw=SUMIDA.map(mw);
 strokeW(sw,SUMIDA_W*1.45+8,'#a8a399',{maskPad:6});strokeW(sw,SUMIDA_W*1.45,'#3b98c0');strokeW(sw,SUMIDA_W*.6,'#4aa8cf');
 const mg=MEGURO.map(mw);strokeW(mg,MEGURO_W*1.45+6,'#a8a399',{maskPad:6});strokeW(mg,MEGURO_W*1.45,'#3f94b8');
 fillW(mapToW(mapEllipse(UENO,10)),'#b9b4a6',true);fillW(mapToW(mapEllipse(UENO)),'#3f8fa8');fillW(mapToW(mapEllipse({x:UENO.x-14,y:UENO.y-6,rx:20,ry:11})),'#5f8a4a');
 // the bay
 const bay=[...COAST.map(([x,y])=>[x,y]),[2200,2400],[-400,2400]];
 const top=m2w(0,900),bot=m2w(0,1400);const gr=G.createLinearGradient(0,cz(top.z),0,cz(bot.z+500));gr.addColorStop(0,'#3aa6c8');gr.addColorStop(.25,'#2b86b4');gr.addColorStop(1,'#1a5486');
 G.fillStyle='#bcb6a8';fillW(mapToW(bay.map(([x,y],i)=>i<COAST.length?[x,y-6]:[x,y])),'#bcb6a8',false);
 fillW(mapToW(bay),gr,true);
 // islands: seawalls then land
 for(const poly of [ODAIBA,AIRPORT]){const w=mapToW(poly);G.fillStyle='#bdb7a9';G.save();G.lineWidth=8*cs;G.strokeStyle='#b1ab9d';wpath(G,w,cs,WB.x0,WB.z0,true);G.stroke();G.restore();fillW(w,'#d3d0c9');MG.fillStyle='#000';wpath(MG,w,MK,WB.x0,WB.z0,true);MG.fill();MG.fillStyle='#fff';}
 // shoreline glints and foam
 G.save();wpath(G,mapToW(bay),cs,WB.x0,WB.z0,true);G.clip();
 G.strokeStyle='rgba(150,225,235,.4)';G.lineWidth=18*cs;wpath(G,mapToW(COAST),cs,WB.x0,WB.z0);G.stroke();
 for(const poly of [ODAIBA,AIRPORT]){G.strokeStyle='rgba(150,225,235,.4)';G.lineWidth=16*cs;wpath(G,mapToW(poly),cs,WB.x0,WB.z0,true);G.stroke();}
 for(let i=0;i<1000;i++){const mx=rr(-200,2300),my=rr(850,1500);if(!isBay({x:mx,y:my},-12)||isIsland({x:mx,y:my}))continue;const w=m2w(mx,my);G.fillStyle=`rgba(255,255,255,${rr(.1,.3)})`;G.fillRect(cx(w.x),cz(w.z),rr(6,18)*cs,1.2*cs);}
 G.restore();
 // the palace moat
 fillW(mapToW(PALACE_MOAT),'#a8a399',true);fillW(mapToW(palaceShape(17)),'#3e8fae');
 fillW(mapToW(PALACE_IN),'#cfc8b4',false);
 // gravel and lawns inside
 G.fillStyle='#9fb07a';fillW(mapToW(palaceShape(-14)),'#a2b27c');
 const gp=[];for(let i=0;i<40;i++){const a=i/40*Math.PI*2;gp.push([PALACE.x+70+Math.cos(a)*55,PALACE.y+45+Math.sin(a)*30]);}fillW(mapToW(gp),'#e3dccb');
 // Meiji forest floor
 fillW(mapToW(mapEllipse(MEIJI,6)),'#8aa86a',true);fillW(mapToW(mapEllipse(MEIJI)),'#7c9e5c');
}
function paintHills(){
 fillW(mapToW(HILLS),'#8f9a6a',true);
}
function crosswalk(x,z,ang,w){// zebra stripes across a road at a point, road running along `ang`
 const c=Math.cos(ang),s=Math.sin(ang);G.save();G.translate(cx(x),cz(z));G.rotate(-ang);G.fillStyle='rgba(246,244,238,.95)';
 for(let k=-w/2+1;k<w/2-1;k+=2.6)G.fillRect(-3*cs,k*cs,6*cs,1.4*cs);G.restore();
}
function paintStreets(){
 // minor streets per district, clipped to the district's own territory
 const streets=[];
 for(const d of DISTRICTS){
  const R=900;
  for(let k=-Math.ceil(R/d.px);k<=Math.ceil(R/d.px);k++){const u=k*d.px;let cur=[];for(let v=-R;v<=R;v+=6){const [x,z]=d2w(d,u,v);const m=gm(x,z);const ok=owner(x,z)===d&&isLand(m)&&!isHills(m)&&inFrame(m,120);if(ok)cur.push([x,z]);else{if(cur.length>3)streets.push(cur);cur=[];}}if(cur.length>3)streets.push(cur);}
  for(let k=-Math.ceil(R/d.pz);k<=Math.ceil(R/d.pz);k++){const v=k*d.pz;let cur=[];for(let u=-R;u<=R;u+=6){const [x,z]=d2w(d,u,v);const m=gm(x,z);const ok=owner(x,z)===d&&isLand(m)&&!isHills(m)&&inFrame(m,120);if(ok)cur.push([x,z]);else{if(cur.length>3)streets.push(cur);cur=[];}}if(cur.length>3)streets.push(cur);}
 }
 for(const s of streets)strokeW(s,STREET_W+3,'#c4c1ba',{maskPad:1,cap:'butt'});
 for(const s of streets)strokeW(s,STREET_W,'#66686e',{cap:'butt'});
 for(const s of streets)strokeW(s,.35,'rgba(240,238,232,.7)',{cap:'butt'});
}
function paintArterials(){
 // avenues stop at the landmarks' grounds rather than running through them
 const inPlot=([x,z],pad)=>plots.some(p=>p.pin&&x>p.x0-pad&&x<p.x1+pad&&z>p.z0-pad&&z<p.z1+pad);
 for(const a of ARTERIALS){const all=wPoly(a.pts);let cur=[];const flushRun=()=>{if(cur.length>8)ARTS.push({...a,w_:cur});cur=[];};for(const q of all){if(inPlot(q,a.w/2+4))flushRun();else cur.push(q);}flushRun();}
 // roads under the expressways
 for(const e of EXPRESS){e.w_=wPoly(e.pts,e.closed);EXPS.push(e);}
 const under=EXPS.map(e=>({w_:e.w_.filter(([x,z])=>{const m=gm(x,z);return isLand(m)&&!isIsland(m);}),w:22,under:true}));
 const all=[...ARTS,...under.filter(u=>u.w_.length>2)];
 // split road lines where they leave land (bridges get their own deck)
 const landRuns=pts=>{const out=[];let cur=[];for(const p of pts){const m=gm(...p);if(isLand(m)||isSumida(m)){cur.push(p);}else{if(cur.length>1)out.push(cur);cur=[];}}if(cur.length>1)out.push(cur);return out;};
 for(const a of all)for(const r of landRuns(a.w_))strokeW(r,a.w+10,'#cbc8c1',{maskPad:2});
 for(const a of all)for(const r of landRuns(a.w_))strokeW(r,a.w,'#55575e');
 for(const a of all)for(const r of landRuns(a.w_)){strokeW(r,.7,'#f2d14a');for(const off of [-a.w/4,a.w/4]){const o=offsetLine(r,off);strokeW(o,.5,'rgba(245,243,236,.85)',{dash:[6,6]});}for(const off of [-a.w/2+1.2,a.w/2-1.2])strokeW(offsetLine(r,off),.5,'rgba(245,243,236,.8)');}
 // crosswalks where avenues cross
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)for(const p of intersections(all[i].w_,all[j].w_)){
  const [x,z,ai,aj]=p;const m=gm(x,z);if(!isLand(m))continue;
  for(const [ang,wid,oth] of [[ai,all[i].w,all[j].w],[aj,all[j].w,all[i].w]])for(const s of [-1,1]){const dx=Math.cos(ang)*(oth/2+5)*s,dz=-Math.sin(ang)*(oth/2+5)*s;crosswalk(x+dx,z+dz,ang,wid);}
 }
}
function offsetLine(pts,off){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [p[0]-dz/L*off,p[1]+dx/L*off];});}
function intersections(A_,B_){const out=[];for(let i=0;i<A_.length-1;i++)for(let j=0;j<B_.length-1;j++){const [ax,az]=A_[i],[bx2,bz]=A_[i+1],[cx2,cz2]=B_[j],[dx,dz]=B_[j+1];const den=(bx2-ax)*(dz-cz2)-(bz-az)*(dx-cx2);if(Math.abs(den)<1e-9)continue;const t=((cx2-ax)*(dz-cz2)-(cz2-az)*(dx-cx2))/den,u=((cx2-ax)*(bz-az)-(cz2-az)*(bx2-ax))/den;if(t>=0&&t<=1&&u>=0&&u<=1){const x=ax+(bx2-ax)*t,z=az+(bz-az)*t;if(out.some(o=>Math.hypot(o[0]-x,o[1]-z)<30))continue;out.push([x,z,Math.atan2(-(bz-az),bx2-ax),Math.atan2(-(dz-cz2),dx-cx2)]);}}return out;}
// The Shibuya scramble: diagonal crossings over the junction, crowds on the stripes
function paintScramble(){
 const c=m2w(574,800);G.save();G.translate(cx(c.x),cz(c.z));G.fillStyle='rgba(246,244,238,.95)';
 for(const ang of [Math.PI/4+.3,-Math.PI/4+.3])  {G.save();G.rotate(ang);for(let k=-10;k<10;k+=2.6)G.fillRect(-36*cs,k*cs,72*cs,1.4*cs);G.restore();}
 G.restore();
 for(let i=0;i<420;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*40;const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;people.push([x,z]);}
}
const people=[];
function addPeople(){
 const im=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.5,1,2,6),new THREE.MeshStandardMaterial({roughness:.7}),people.length);const m=new THREE.Matrix4(),c=new THREE.Color();
 people.forEach(([x,z],i)=>{m.makeTranslation(x,1.1,z);im.setMatrixAt(i,m);im.setColorAt(i,c.set(pick(['#1d1f26','#2b2f3a','#f4f2ee','#8a8f99','#c43252','#3b6fd1','#e8c35a','#5a4636'])));});im.castShadow=true;scene.add(im);
}

// ---------- elevated structures ----------
const asphaltTex=canvasTex(64,256,(c,w,h)=>{c.fillStyle='#6a6c72';c.fillRect(0,0,w,h);c.fillStyle='rgba(245,243,236,.85)';for(let y=0;y<h;y+=48){c.fillRect(w*.33-1,y,2,24);c.fillRect(w*.66-1,y,2,24);}c.fillRect(2,0,2,h);c.fillRect(w-4,0,2,h);},true);
const deckMat=new THREE.MeshStandardMaterial({map:asphaltTex,roughness:.9,side:THREE.DoubleSide});
const trackTex=canvasTex(64,128,(c,w,h)=>{c.fillStyle='#8c877d';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){c.fillStyle='#6d665c';c.fillRect(4,y,w/2-8,3);c.fillRect(w/2+4,y,w/2-8,3);}c.fillStyle='#c9ccd1';for(const x of [10,22,42,54])c.fillRect(x,0,2,h);},true);
const trackMat=new THREE.MeshStandardMaterial({map:trackTex,roughness:.9,side:THREE.DoubleSide});
// a ribbon deck along a world polyline at height y
function ribbon(pts,width,y,topMat,sideMat,{wall=1.8,thick=2.6,pillars=36,pillarMat=CONC,skipPillar=null,barrierMat=null}={}){
 const T=bucket(topMat),S=bucket(sideMat),B=bucket(barrierMat||sideMat);let along=0;
 const L=i=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [-dz/l,dx/l];};
 const Y=typeof y==='function'?y:()=>y;
 for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1],[nx,nz]=L(i),[mx,mz]=L(i+1),seg=Math.hypot(q[0]-p[0],q[1]-p[1]);const h=width/2;const y0=Y(i),y1=Y(i+1);
  const pl=[p[0]+nx*h,y0,p[1]+nz*h],pr=[p[0]-nx*h,y0,p[1]-nz*h],ql=[q[0]+mx*h,y1,q[1]+mz*h],qr=[q[0]-mx*h,y1,q[1]-mz*h];
  const v0=along/256*4,v1=(along+seg)/256*4;
  T.pos.push(...pr,...ql,...qr,...pr,...pl,...ql);for(let k=0;k<6;k++)T.nor.push(0,1,0);T.uv.push(0,v0,1,v1,0,v1,0,v0,1,v0,1,v1);
  // fascia (outer faces) and parapets
  for(const [a,b,n] of [[pl,ql,[nx,0,nz]],[qr,pr,[-nx,0,-nz]]]){const a0=[a[0],a[1]-thick,a[2]],b0=[b[0],b[1]-thick,b[2]];quad(S,a0,b0,b,a,n,1,1);
   const a1=[a[0],a[1]+wall,a[2]],b1=[b[0],b[1]+wall,b[2]];quad(B,a,b,b1,a1,n,1,1);quad(B,b,a,a1,b1,[-n[0],0,-n[2]],1,1);}
  const pu=[pl[0],y0-thick,pl[2]],pv=[pr[0],y0-thick,pr[2]],qu=[ql[0],y1-thick,ql[2]],qv=[qr[0],y1-thick,qr[2]];quad(S,pv,qv,qu,pu,[0,-1,0],1,1);
  along+=seg;
  if(pillars&&Math.floor((along-seg)/pillars)!==Math.floor(along/pillars)&&!(skipPillar&&skipPillar(p))){addGeo(pillarMat,GEO.boxg,M4(p[0],(y0-thick)/2,p[1],Math.atan2(nx,nz),width*.25,y0-thick,width*.25));addGeo(pillarMat,GEO.boxg,M4(p[0],y0-thick-1.4,p[1],Math.atan2(nx,nz),3.5,2.8,width*.9));}
 }
}
// Traffic: every avenue and expressway is a loop for the app's cars, out along the left-hand lane (Tokyo drives on the
// left) and back along the other. Lanes are world points [x,y,z]; y is the deck height on the expressways.
const LOOPS=[];
function addLoops(pts,w,yAt,closed){
 const n=pts.length,Y=typeof yAt==='function'?yAt:()=>yAt;const off=w/4;
 const A=offsetLine(pts,-off).map(([x,z],i)=>[x,Y(i)+.3,z]),B=offsetLine(pts,off).map(([x,z],i)=>[x,Y(i)+.3,z]).reverse();
 if(closed){LOOPS.push({pts:A,joins:[]});LOOPS.push({pts:B,joins:[]});}
 else LOOPS.push({pts:[...A,...B,A[0]],joins:[A.length-1,A.length+B.length-1]});
}
function buildExpressways(){
 const side=flatMat('#dcd9d2',{side:THREE.DoubleSide}),barrier=flatMat('#eeebe4',{side:THREE.DoubleSide});
 for(const e of EXPS){
  const pts=e.w_;const n=pts.length;
  let yfn=e.y;
  if(e.bridge){const [b0,b1]=e.bridge;yfn=i=>{const t=i/(n-1);return e.y+24*smooth(b0-.1,b0+.02,t)*(1-smooth(b1-.02,b1+.1,t));};}
  ribbon(pts,18,yfn,deckMat,side,{barrierMat:barrier,pillars:34});
  if(e.bridge){// suspension towers and cables
   const [b0,b1]=e.bridge;const tw=[b0+.08,b1-.08].map(t=>Math.round(t*(n-1)));const H=72;const deckY=e.y+24;
   const cable=flatMat('#f4f4f2');
   tw.forEach(i=>{const p=pts[i],q=pts[Math.min(n-1,i+1)];const ang=Math.atan2(q[0]-p[0],q[1]-p[1]);const nx=Math.cos(ang),nz=-Math.sin(ang);
    for(const s of [-1,1])addGeo(WHITE,GEO.boxg,M4(p[0]+nx*11*s,H/2,p[1]+nz*11*s,ang,4,H,6));
    for(const yy of [deckY+14,H-6])addGeo(WHITE,GEO.boxg,M4(p[0],yy,p[1],ang+Math.PI/2,26,3,4));
    if(NIGHT)for(const s of [-1,1])addGeo(glow('#ff5a5a',2),GEO.boxg,M4(p[0]+nx*11*s,H+1,p[1]+nz*11*s,0,2,2,2));});
   // main cables, sagging between the towers, plus back spans
   for(const s of [-1,1]){const P=[];const i0=Math.round(b0*(n-1)),i1=Math.round(b1*(n-1));
    for(let i=i0;i<=i1;i++){const p=pts[i],q=pts[Math.min(n-1,i+1)];const ang=Math.atan2(q[0]-p[0],q[1]-p[1]);const nx=Math.cos(ang),nz=-Math.sin(ang);let y;
     if(i<=tw[0])y=deckY+3+(H-deckY-3)*Math.pow((i-i0)/(tw[0]-i0||1),1.4);else if(i>=tw[1])y=deckY+3+(H-deckY-3)*Math.pow((i1-i)/(i1-tw[1]||1),1.4);else{const t=(i-tw[0])/(tw[1]-tw[0]);y=H-(H-deckY-6)*4*t*(1-t);}
     P.push(new THREE.Vector3(p[0]+nx*11*s,y,p[1]+nz*11*s));if(i%3===0&&y>deckY+4){addGeo(cable,GEO.cyl8,M4(p[0]+nx*11*s,(deckY+y)/2,p[1]+nz*11*s,0,.25,y-deckY,.25));}}
    addGeo(cable,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),P.length*2,.7,5,false));
    if(NIGHT){for(let k=0;k<P.length;k+=2)addGeo(new THREE.MeshBasicMaterial({color:'#fff2d0'}),GEO.boxg,M4(P[k].x,P[k].y+.6,P[k].z,0,1.2,1.2,1.2));}}
  }
  addLoops(e.closed?pts.slice(0,-1):pts,18,yfn,!!e.closed);
  if(NIGHT){// lamps along the deck
   for(let i=0;i<n;i+=8){const p=pts[i];const y=typeof yfn==='function'?yfn(i):yfn;lamps.push([p[0],y+6,p[1],'#ffc77a']);}}
 }
 for(const a of ARTS)addLoops(a.w_,a.w,0,false);
}
const lamps=[];
// The Yamanote line: a viaduct loop with green-striped trains, and stations under canopies
const YAMANOTE=[[425,330],[432,180],[520,60],[700,12],[950,2],[1150,40],[1242,140],[1250,300],[1242,460],[1202,620],[1132,780],[1002,920],[862,1000],[745,962],[672,882],[634,790],[552,676],[478,560],[448,440]];
let RAIL=null;
function buildRail(){
 RAIL=resample(catmullClosed(YAMANOTE,6).map(mw),5);
 const wallTex=canvasTex(128,64,(c,w,h)=>{c.fillStyle='#bdb8ae';c.fillRect(0,0,w,h);c.fillStyle='#8f897e';for(let x=8;x<w;x+=32){c.beginPath();c.moveTo(x,h);c.lineTo(x,h*.45);c.quadraticCurveTo(x+12,h*.15,x+24,h*.45);c.lineTo(x+24,h);c.fill();}},true);
 const side=new THREE.MeshStandardMaterial({map:wallTex,roughness:.9,side:THREE.DoubleSide});
 ribbon(RAIL,14,9,trackMat,side,{wall:1.2,thick:9,pillars:0,barrierMat:flatMat('#cfcac0',{side:THREE.DoubleSide})});
 strokeW(RAIL,16,'#a9a49a',{maskPad:2});
 // overhead line poles
 for(let i=0;i<RAIL.length;i+=6){const p=RAIL[i],q=RAIL[(i+1)%RAIL.length];const ang=Math.atan2(q[0]-p[0],q[1]-p[1]);const nx=Math.cos(ang),nz=-Math.sin(ang);for(const s of [-1,1])addGeo(flatMat('#8c9099'),GEO.boxg,M4(p[0]+nx*6.6*s,13,p[1]+nz*6.6*s,ang,.6,8,.6));addGeo(flatMat('#8c9099'),GEO.boxg,M4(p[0],16.6,p[1],ang+Math.PI/2,14,.5,.5));}
 // stations: a canopy over wider platforms
 for(const [mx,my] of [[427,330],[480,560],[634,792],[1243,170],[1243,460]]){const w=m2w(mx,my);let bi=0,bd=1e9;RAIL.forEach((p,i)=>{const d=Math.hypot(p[0]-w.x,p[1]-w.z);if(d<bd){bd=d;bi=i;}});
  const p=RAIL[bi],q=RAIL[(bi+2)%RAIL.length];const ang=Math.atan2(q[0]-p[0],q[1]-p[1]);
  addGeo(flatMat('#e9ecef',{metalness:.3}),GEO.boxg,M4(p[0],16,p[1],ang,18,1,70));addGeo(flatMat('#d2cec5'),GEO.boxg,M4(p[0],4.5,p[1],ang,26,9,70));
  for(let k=0;k<3;k++)sign(p[0]+Math.cos(ang)*14,9.5,p[1]-Math.sin(ang)*14-20+k*20,ang+Math.PI/2,false,(k+bi)%8,.7);}
 // trains
 const car=canvasTex(128,32,(c,w,h)=>{c.fillStyle='#e8ebee';c.fillRect(0,0,w,h);c.fillStyle='#32a852';c.fillRect(0,h*.55,w,h*.2);c.fillStyle='#3d4a58';for(let x=6;x<w;x+=16)c.fillRect(x,h*.18,10,h*.3);},false);
 const carMat=new THREE.MeshStandardMaterial({map:car,roughness:.4,metalness:.2});
 const carGeo=new THREE.BoxGeometry(4.2,4,17);// uv: use the texture across the long sides
 const tops=[];
 if(Q.get('trains')==='1')for(const start of [.04,.24,.47,.66,.86])for(const lane of [-2.6,2.6]){// trains run live in the app (cities/tokyo.tsx); ?trains=1 bakes some in
if(rnd()<.35)continue;const i0=Math.floor(((start+(lane>0?.08:0))%1)*RAIL.length);
  for(let k=0;k<7;k++){const i=(i0+k*4)%RAIL.length,p=RAIL[i],q=RAIL[(i+1)%RAIL.length];const ang=Math.atan2(q[0]-p[0],q[1]-p[1]);const nx=Math.cos(ang),nz=-Math.sin(ang);
   const mtx=M4(p[0]+nx*lane,9+2.2,p[1]+nz*lane,ang);addGeo(carMat,carGeo,mtx);if(NIGHT)addGeo(new THREE.MeshBasicMaterial({color:'#fff4d8'}),new THREE.BoxGeometry(4.4,1,15),M4(p[0]+nx*lane,9+3,p[1]+nz*lane,ang));}}
 // rail meta for animated trains: the loop's centreline, both directions
 const loop=RAIL.map(([x,z])=>{const m=w2m(x,13,z);return [Math.round(m.x),Math.round(m.y)];});
 const thin=[loop[0]];for(const p of loop.slice(1)){const q=thin.at(-1);if(Math.hypot(p[0]-q[0],p[1]-q[1])>=14)thin.push(p);}
 return thin;
}

// ---------- generic buildings ----------
const PAL={
 house:['#f1eee7','#e6e1d7','#d9d4ca','#ece4d4','#d8cfc1','#f4f1ea','#c9b8a6','#b9a490','#e9dfcf','#f0e2d0','#dfe6e2','#e8d6cf','#a99b8c'],
 houseRoof:['#5d6670','#4b525b','#6e7680','#8a6a54','#58606a','#465a70','#7a6656','#9aa0a6'],
 apt:['#f3f1ec','#ebe6dc','#e4ddd2','#efe9e0','#d9cbbb','#c9b29a','#e6d9cc','#dfe3e6'],
 office:['#c7ccd1','#d3d6d8','#bfc4c9','#cdd2d6','#d8d4cc'],
 glass:['#b9d1e2','#c6dbe8','#a9c4d9','#cfdfe9','#b2c9d6'],
 neon:['#e9e4dc','#d9d2c8','#e2dbd0','#bfb8ae','#efe9e0','#6a6672','#7a6e7e','#c9b49c','#e8d2c4','#d6dde3'],
 roof:['#c9c6bf','#bdbab3','#d1cec7','#b5b2ab','#c4c9cc'],
};
const placed=[];
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
let LRECTS=[];
function blocksView(x,z,r,h){// would a building here hide a landmark?
 const rect=screenRect({min:{x:x-r,y:0,z:z-r},max:{x:x+r,y:h,z:z+r}});const footY=gm(x,z+r).y;
 return LRECTS.some(L=>rect.x1>L.x0-6&&rect.x0<L.x1+6&&rect.y1>L.y0-30&&rect.y0<L.y1&&footY>L.foot.y);
}
// rooftop clutter: AC units, water tanks, the odd billboard
function roofStuff(x,z,w,d,ang,top,kind){
 const c=Math.cos(ang),s=Math.sin(ang);const at=(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c];
 const n=Math.floor(rr(1,4));for(let i=0;i<n;i++){const [px,pz]=at(rr(-.35,.35)*w,rr(-.35,.35)*d);const sz=rr(2,4.5);obox(flatMat('#b9bcc2'),flatMat('#a9adb3'),px,top,pz,sz,rr(1.5,3),sz,ang);}
 if(kind!=='house'&&rnd()<.25){const [px,pz]=at(w*.2,-d*.2);addGeo(flatMat('#d9dcdf'),GEO.cyl,M4(px,top+3,pz,0,2.6,6,2.6));}
}
function house(x,z,w,d,ang){
 const h=rr(6.5,10.5),col=pick(PAL.house),roofc=pick(PAL.houseRoof);const hw=w-rr(1.5,3),hd=d-rr(1.5,3);
 obox(wallMat('plain',col),flatMat(rnd()<.55?pick(PAL.roof):roofc),x,0,z,hw,h,hd,ang);
 const r=rnd();if(r<.45)addGeo(flatMat(roofc),GEO.gable,M4(x,h,z,ang+(hw>hd?Math.PI/2:0),hw>hd?hd+1:hw+1,rr(3,5),hw>hd?hw+1:hd+1));
 else if(r<.62)addGeo(flatMat(roofc),GEO.hip,M4(x,h,z,ang,hw+1,rr(2.5,4),hd+1));
 else roofStuff(x,z,hw,hd,ang,h,'house');
 placed.push([x,z]);
}
let ART_GRID=null;
function nearArterial(x,z){// distance to the nearest avenue, from a coarse hash
 if(!ART_GRID){ART_GRID=new Map();for(const a of ARTS)for(const [px,pz] of a.w_){const k=Math.floor(px/40)+','+Math.floor(pz/40);if(!ART_GRID.has(k))ART_GRID.set(k,[]);ART_GRID.get(k).push([px,pz,a.w]);}}
 let d=1e9;const gx=Math.floor(x/40),gz=Math.floor(z/40);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const L=ART_GRID.get((gx+i)+','+(gz+j));if(L)for(const [px,pz,w] of L)d=Math.min(d,Math.hypot(px-x,pz-z)-w/2);}return d;}
function building(x,z,w,d,ang,type){
 let h,kind,col;const onAve=nearArterial(x,z)<26;
 if(type==='towers'){h=rnd()<.35?rr(150,230):rr(80,150);kind=rnd()<.6?'glass':'plain';col=pick(kind==='glass'?PAL.glass:PAL.office);}
 else if(type==='office'){h=rr(30,95);if(rnd()<.12)h=rr(110,160);kind=rnd()<.5?'glass':'plain';col=pick(kind==='glass'?PAL.glass:PAL.office);}
 else if(type==='neon'){h=rr(16,48);kind='plain';col=pick(PAL.neon);}
 else if(type==='shops'){h=rr(10,30);kind=rnd()<.25?'glass':'plain';col=pick(kind==='glass'?PAL.glass:PAL.neon);}
 else if(type==='island'){h=rr(18,46);kind=rnd()<.5?'glass':'plain';col=pick(kind==='glass'?PAL.glass:PAL.office);}
 else{h=rr(14,36);kind=rnd()<.55?'apt':'plain';col=pick(kind==='apt'?PAL.apt:PAL.neon);}
 if((type==='res'||type==='mid')&&polyDist(gm(x,z),SUMIDA)<120&&rnd()<.12){h=rr(70,130);kind='apt';col=pick(PAL.apt);}
 if(onAve&&(type==='mid'||type==='res'||type==='neon'||type==='shops'))h*=rr(1.4,2.1);
 if(type!=='towers'&&type!=='office')h=Math.min(h,Math.max(26,4.2*Math.min(w,d)));
 let tries=0;while(blocksView(x,z,Math.max(w,d)/2,h)&&tries<6){h*=.6;tries++;}
 if(blocksView(x,z,Math.max(w,d)/2,h)){if(h<8)return;h=Math.min(h,10);}
 const wm=wallMat(kind,col),roof=flatMat(pick(PAL.roof));
 obox(wm,roof,x,0,z,w,h,d,ang);let top=h,tw=w,td=d;
 if(h>60&&rnd()<.7){const nst=1+Math.floor(rnd()*2);for(let i=0;i<nst;i++){tw*=rr(.68,.86);td*=rr(.68,.86);const hh=rr(12,36);obox(wm,roof,x,top,z,tw,hh,td,ang);top+=hh;}}
 if(top>130&&rnd()<.5){addGeo(flatMat('#d8dde4',{metalness:.6,roughness:.3}),GEO.cyl8,M4(x,top+10,z,0,.8,20,.8));if(NIGHT)lamps.push([x,top+21,z,'#ff4040']);}
 if(top>120&&rnd()<.5)obox(flatMat('#9aa0a6'),flatMat('#d9534f'),x,top,z,tw*.5,1,td*.5,ang);// helipad mark
 roofStuff(x,z,tw,td,ang,top,'b');
 // signs: projecting vertical boards on shopping streets, rooftop billboards
 const c=Math.cos(ang),s=Math.sin(ang);
 if(type==='neon'||type==='shops'||(type==='mid'&&rnd()<.25)){
  const nb=type==='neon'?1+Math.floor(rnd()*3):(rnd()<.6?1:0);
  for(let k=0;k<nb;k++){// on the south (+z local) face, sticking out, facing ±x local
   const lx=rr(-.4,.4)*w,lz=d/2+1.6;const px=x+lx*c+lz*s,pz=z-lx*s+lz*c;const y0=rr(4,Math.max(5,h-16));if(y0+13>h+4)continue;sign(px,y0,pz,ang+Math.PI/2,true,Math.floor(rnd()*16),type==='neon'?rr(1.1,1.5):rr(.8,1.1));}
  if(rnd()<(type==='neon'?.45:.15)){const lx=0,lz=-d*.1;sign(x+lx*c+lz*s,top,z-lx*s+lz*c,ang,false,Math.floor(rnd()*8),Math.min(1.1,w/14));}
  if(type==='neon'&&rnd()<.5){// a lit shopfront band
   const lz=d/2+.25;addGeo(glow(pick(['#ff3fa0','#ffd84a','#4fe3ff','#ff7a2a','#a46bff']),1.6),GEO.boxg,M4(x+lz*s,4.2,z+lz*c,ang,w*.9,.7,.4));}
 }
 if((type==='mid'||type==='res')&&rnd()<.3){const lz=d/2+.6;addGeo(flatMat(pick(['#2f8ce0','#d8a028','#3fa36b','#c23f3f','#e2558f'])),GEO.boxg,M4(x+lz*s,3.6,z+lz*c,ang,w*.75,.6,1.6));}
 placed.push([x,z]);
}
// a school: a long white block and a dirt sports ground with a running track
function school(x,z,w,d,ang){const c=Math.cos(ang),s=Math.sin(ang);const at=(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c];
 G.save();G.translate(cx(x),cz(z));G.rotate(-ang);G.fillStyle='#c9ad86';G.fillRect(-w/2*cs,-d/2*cs,w*cs,d*.62*cs);G.strokeStyle='rgba(250,248,240,.85)';G.lineWidth=.7*cs;
 G.beginPath();const rw=w*.36,rd=d*.2;G.ellipse(0,-d*.19*cs,rw*cs,rd*cs,0,0,Math.PI*2);G.stroke();G.restore();
 const [bxp,bzp]=at(0,d*.3);obox(wallMat('plain','#f2efe8'),flatMat('#c9c6bf'),bxp,0,bzp,w*.9,14,d*.3,ang);
 const [gx2,gz2]=at(w*.38,-d*.42);addGeo(flatMat('#3fa0d8',{roughness:.2}),GEO.boxg,M4(gx2,.4,gz2,ang,w*.18,.6,d*.12));placed.push([x,z]);}
// a neighbourhood temple: a tiled roof in a gravel yard with a few trees
function temple(x,z,w,d,ang){G.save();G.translate(cx(x),cz(z));G.rotate(-ang);G.fillStyle='#ddd5c3';G.fillRect(-w/2*cs,-d/2*cs,w*cs,d*cs);G.restore();
 obox(flatMat('#b98a5a'),null,x,0,z,w*.45,6,d*.4,ang);addGeo(flatMat('#454a52'),GEO.hip,M4(x,6,z,ang,w*.7,8,d*.62));
 const c=Math.cos(ang),s=Math.sin(ang);for(let i=0;i<4;i++){const lx=rr(-.4,.4)*w,lz=(i%2?-1:1)*d*.38;tree(x+lx*c+lz*s,z-lx*s+lz*c,rr(.7,.9),0,rnd()<.4?'maple':'green');}
 const lz=d/2-2;addGeo(flatMat('#c8352a'),GEO.boxg,M4(x+lz*s,4,z+lz*c,ang,7,1,1));placed.push([x,z]);}
function warehouse(x,z,w,d,ang){const h=rr(9,16);obox(flatMat(pick(['#d9d2c4','#cfd3d6','#e4dccd','#c7cdd2','#b8c4cc'])),flatMat(pick(['#a7acb2','#9fb0bd','#b9b2a5'])),x,0,z,w-2,h,d-2,ang);roofStuff(x,z,w-2,d-2,ang,h,'b');}
function containers(x,z,w,d,ang){const c=Math.cos(ang),s=Math.sin(ang);for(let i=0;i<Math.floor(w/7);i++)for(let j=0;j<Math.floor(d/16);j++){const lx=-w/2+3.5+i*7,lz=-d/2+8+j*16;const n=1+Math.floor(rnd()*3);for(let k=0;k<n;k++)obox(flatMat(pick(['#c8343e','#2f6fdc','#e8a33a','#3fa36b','#8a8f99','#d8d2c4','#5a6f8a'])),null,x+lx*c+lz*s,k*3,z-lx*s+lz*c,5.6,3,14,ang);}}
function lotFree(x,z,w,d,ang,pad=1){const c=Math.cos(ang),s=Math.sin(ang);for(const [a,b] of [[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5],[0,0],[0,-.5],[0,.5],[-.5,0],[.5,0]]){const lx=a*(w+pad*2),lz=b*(d+pad*2);const px=x+lx*c+lz*s,pz=z-lx*s+lz*c;if(px<WB.x0+2||px>WB.x1-2||pz<WB.z0+2||pz>WB.z1-2)return false;if(!free(px,pz))return false;}
 for(const p of plots)if(x+w/2>p.x0&&x-w/2<p.x1&&z+d/2>p.z0&&z-d/2<p.z1)return false;return true;}
function buildCity(){
 const rects=[];for(const id in LANDMARKS){rects.push(screenRect(new THREE.Box3().setFromObject(LANDMARKS[id].grp)));}
 rects.push({x0:PALACE.x-PALACE.rx-20,x1:PALACE.x+PALACE.rx+20,y0:PALACE.y-PALACE.ry,y1:PALACE.y+PALACE.ry+20,foot:{x:PALACE.x,y:PALACE.y+PALACE.ry*.4}});
 rects.push({x0:830,x1:910,y0:660,y1:860,foot:{x:870,y:860}});// Tokyo Tower
 rects.push({x0:1660,x1:1780,y0:-60,y1:200,foot:{x:1720,y:200}});// Skytree
 LRECTS=rects;
 for(const d of DISTRICTS){
  const R=900;
  for(let i=-Math.ceil(R/d.px);i<Math.ceil(R/d.px);i++)for(let j=-Math.ceil(R/d.pz);j<Math.ceil(R/d.pz);j++){
   const u0=i*d.px+STREET_W/2+2,u1=(i+1)*d.px-STREET_W/2-2,v0=j*d.pz+STREET_W/2+2,v1=(j+1)*d.pz-STREET_W/2-2;
   const [mxw,mzw]=d2w(d,(u0+u1)/2,(v0+v1)/2);const mc=gm(mxw,mzw);
   if(!inFrame(mc,150))continue;if(owner(mxw,mzw)!==d)continue;if(!isLand(mc)||isHills(mc))continue;
   const type=d.type;
   // split the block into lots
   let nu,nv;
   if(type==='res'||type==='old'){nu=Math.max(2,Math.round((u1-u0)/rr(10,14)));nv=2;}
   else if(type==='towers'){nu=Math.round(rr(1,2.4));nv=Math.round(rr(1,2.4));}
   else if(type==='office'||type==='island'){nu=Math.round(rr(1,3));nv=Math.round(rr(1,2.4));}
   else if(type==='docks'){nu=Math.round(rr(1,2.4));nv=Math.round(rr(1,2.4));}
   else{nu=Math.max(1,Math.round((u1-u0)/rr(12,18)));nv=Math.round(rr(1,2.4));}
   const us=[u0];for(let k=1;k<nu;k++)us.push(u0+(u1-u0)*k/nu+rr(-1.5,1.5));us.push(u1);
   const vs=[v0];for(let k=1;k<nv;k++)vs.push(v0+(v1-v0)*k/nv+rr(-2,2));vs.push(v1);
   // a small block can be a pocket park or a coin parking lot
   const roll=rnd();
   if((type==='res'||type==='mid')&&roll>.965){const [px,pz]=d2w(d,(u0+u1)/2,(v0+v1)/2);const ang=dAngle(d,(u0+u1)/2,(v0+v1)/2);const w=u1-u0,dd=v1-v0;if(lotFree(px,pz,w,dd,ang,0)){school(px,pz,w,dd,ang);continue;}}
   if((type==='res'||type==='old')&&roll>.94&&roll<=.965){const [px,pz]=d2w(d,(u0+u1)/2,(v0+v1)/2);const ang=dAngle(d,(u0+u1)/2,(v0+v1)/2);const w=u1-u0,dd=v1-v0;if(lotFree(px,pz,w,dd,ang,0)){temple(px,pz,w,dd,ang);continue;}}
   if((type==='res'||type==='mid'||type==='old')&&roll<.05){const [px,pz]=d2w(d,(u0+u1)/2,(v0+v1)/2);const ang=dAngle(d,(u0+u1)/2,(v0+v1)/2);const w=u1-u0,dd=v1-v0;if(lotFree(px,pz,w,dd,ang,0)){
    G.save();G.translate(cx(px),cz(pz));G.rotate(-ang);G.fillStyle='#5d6066';G.fillRect(-w/2*cs,-dd/2*cs,w*cs,dd*cs);G.fillStyle='rgba(245,243,236,.8)';for(let k=-w/2+4;k<w/2-2;k+=5.5)G.fillRect(k*cs,-dd/2*cs,.5*cs,dd*.4*cs);G.restore();
    const cc=Math.cos(ang),ss=Math.sin(ang);for(let k=-w/2+6.5;k<w/2-2;k+=5.5)if(rnd()<.6){const lz=-dd/2+5;addGeo(new THREE.MeshStandardMaterial({color:pick(['#f4f4f4','#222831','#c43252','#3b6fd1','#9aa3ad','#e8c35a']),roughness:.35,metalness:.3}),GEO.boxg,M4(px+k*cc+lz*ss,1.4,pz-k*ss+lz*cc,ang,3.4,2.4,7));}
    continue;}}
   for(let a=0;a<nu;a++)for(let b=0;b<nv;b++){
    const uu=(us[a]+us[a+1])/2,vv=(vs[b]+vs[b+1])/2,w=us[a+1]-us[a]-1.2,dd=vs[b+1]-vs[b]-1.2;if(w<5||dd<5)continue;
    const [px,pz]=d2w(d,uu,vv);const ang=dAngle(d,uu,vv);
    if(!lotFree(px,pz,w,dd,ang)){// try a smaller footprint
     if(!lotFree(px,pz,w*.6,dd*.6,ang))continue;
     if(type==='res'||type==='old')house(px,pz,w*.6,dd*.6,ang);else building(px,pz,w*.6,dd*.6,ang,type==='docks'?'mid':type);continue;}
    G.save();G.translate(cx(px),cz(pz));G.rotate(-ang);G.fillStyle=pick(['#cfccc4','#d6d2ca','#c9c6be','#d1cdc3']);G.fillRect(-(w/2+.6)*cs,-(dd/2+.6)*cs,(w+1.2)*cs,(dd+1.2)*cs);G.restore();
    if(type==='res'){if(rnd()<(nearArterial(px,pz)<24?.25:.82))house(px,pz,w,dd,ang);else building(px,pz,w,dd,ang,'res');}
    else if(type==='old'){house(px,pz,w,dd,ang);if(rnd()<.3){const c=Math.cos(ang),s=Math.sin(ang),lz=dd/2+.8;addGeo(flatMat(pick(['#a83228','#3d5a8a','#4f6b3a'])),GEO.boxg,M4(px+lz*s,3.4,pz+lz*c,ang,w*.8,.5,1.6));}if(rnd()<.2)sign(px+Math.sin(ang)*(dd/2+1.2),3,pz+Math.cos(ang)*(dd/2+1.2),ang+Math.PI/2,true,Math.floor(rnd()*16),.6);}
    else if(type==='docks'){if(rnd()<.35)containers(px,pz,w,dd,ang);else warehouse(px,pz,w,dd,ang);}
    else building(px,pz,w,dd,ang,type);
   }
  }
 }
}
// sparse street trees: ginkgo gold along the big avenues, a few elsewhere
function streetTrees(){
 for(const a of ARTS){if(!a.ginkgo)continue;for(const off of [-a.w/2-3.5,a.w/2+3.5]){const line=resample(offsetLine(a.w_,off),17);for(const [x,z] of line){if(rnd()<.3)continue;const m=gm(x,z);if(!inFrame(m,30)||!isLand(m))continue;if(Math.hypot(m.x-574,m.y-800)<75)continue;if(plots.some(p=>x>p.x0-4&&x<p.x1+4&&z>p.z0-4&&z<p.z1+4))continue;tree(x+rr(-1.5,1.5),z+rr(-1.5,1.5),rr(.65,.85),0,rnd()<.7?'ginkgo':'green');}}}
 for(const off of [-MEGURO_W*.75-5,MEGURO_W*.75+5])for(const [x,z] of resample(offsetLine(MEGURO.map(mw),off),12)){const m=gm(x,z);if(!inFrame(m,20)||isWater(m,2)||!free(x,z)&&rnd()<.6)continue;if(rnd()<.75)tree(x,z,rr(.55,.7),0,rnd()<.5?'cherry':'green');}
 for(let i=0;i<40;i++){const a=rnd()*Math.PI*2;const w=m2w(UENO.x+Math.cos(a)*(UENO.rx+16),UENO.y+Math.sin(a)*(UENO.ry+12));if(free(w.x,w.z)||rnd()<.3)tree(w.x,w.z,rr(.7,.95),0,rnd()<.3?'ginkgo':'green');}
 // the Sumida embankment: cherry trees, bare for autumn they read as a soft line, so keep them green-gold and sparse
 const sw=SUMIDA.map(mw);for(const off of [-SUMIDA_W*.75-6,SUMIDA_W*.75+6]){for(const [x,z] of resample(offsetLine(sw,off),16)){const m=gm(x,z);if(!inFrame(m,20)||isWater(m,2))continue;if(!free(x,z))continue;if(rnd()<.5)tree(x,z,rr(.55,.7),0,rnd()<.5?'ginkgo':'green');}}
}
function forests(){
 // Yoyogi's forest round the Meiji Shrine: dense, with the park's open lawn (the pin) left clear
 const lawn=LANDMARKS['tk-yoyogi'].plot;
 for(let i=0;i<560;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());const m={x:MEIJI.x+Math.cos(a)*r*MEIJI.rx*.95,y:MEIJI.y+Math.sin(a)*r*MEIJI.ry*.95};if(Math.abs(m.x-MEIJI.x+40)<26&&Math.abs(m.y-MEIJI.y+10)<18)continue;const w=m2w(m.x,m.y);if(w.x>lawn.x0-6&&w.x<lawn.x1+6&&w.z>lawn.z0-6&&w.z<lawn.z1+6)continue;tree(w.x,w.z,rr(.75,1.1),0,rnd()<.12?'ginkgo':'forest');}
 // the palace's east gardens and Hibiya Park beside it
 for(let i=0;i<60;i++){const w=m2w(1090+rr(-20,20),470+rr(-20,20));if(free(w.x,w.z))tree(w.x,w.z,rr(.7,.9),0,rnd()<.3?'ginkgo':'green');}
}
// Waterfront: the Shibaura docks, boats on the bay and the river, the Haneda corner
function buildWaterfront(){
 for(const [mx,my] of [[1100,1080],[1150,1060],[1205,1045]]){const w=m2w(mx,my-12),g=new THREE.Group();g.position.set(w.x,0,w.z);g.rotation.y=YAW-.6;
  const red=flatMat('#d8433a'),wh=WHITE;for(const [x,z] of [[-8,-6],[8,-6],[-8,6],[8,6]])bx(g,(x>0?red:wh),x,0,z,1.6,30,1.6);bx(g,red,0,30,0,18,3,14);bx(g,wh,0,33,-10,4,3,56);bx(g,red,0,36,0,6,6,8);
  g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);}
 // river buses on the Sumida: the silver spaceship-shaped ones that run down to Odaiba
 for(const t of [.3,.66]){const i=Math.floor(t*(SUMIDA.length-1));const a=mw(SUMIDA[i]),b=mw(SUMIDA[i+1]);const ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
  addGeo(new THREE.MeshStandardMaterial({color:'#dfe8ee',metalness:.6,roughness:.25}),new THREE.CapsuleGeometry(3,16,4,10).rotateX(Math.PI/2).scale(1,.55,1),M4(a[0],1.2,a[1],ang));addGeo(flatMat('#5fa8d8',{roughness:.2,metalness:.3}),new THREE.SphereGeometry(1,12,8),M4(a[0],2.6,a[1],ang,2.4,1.4,7));}
 for(let i=0;i<14;i++){const mx=rr(1100,2100),my=rr(coastY(mx)+40,1280);const m={x:mx,y:my};if(!isBay(m,30)||isIsland(m)||polyDist(m,ODAIBA,true)<30||polyDist(m,AIRPORT,true)<30)continue;const w=m2w(mx,my);const ry=rnd()*Math.PI;addGeo(WHITE,new THREE.CapsuleGeometry(2.6,10,4,8).rotateX(Math.PI/2).scale(1,.5,1),M4(w.x,.8,w.z,ry));addGeo(flatMat('#3d5a8a'),GEO.boxg,M4(w.x,2.2,w.z,ry,3,1.6,5));}
 // Odaiba's west shore: sand in front of the park and trees behind it
 for(let i=0;i<260;i++){const m={x:rr(1480,1880),y:rr(960,1140)};if(!inPoly(m,ODAIBA)||polyDist(m,ODAIBA,true)<14)continue;const w=m2w(m.x,m.y);if(!free(w.x,w.z))continue;tree(w.x,w.z,rr(.7,.95));}
 // Haneda's terminal and tower on the airport corner
 const t=m2w(1990,1250),g=new THREE.Group();g.position.set(t.x,0,t.z);g.rotation.y=-.2;boxWin(g,'glass','#d2e6f5','#d5d9e0',0,0,0,90,12,26);g.add(mesh(new THREE.CylinderGeometry(3,5,40,12),WHITE,-56,20,-6));g.add(mesh(new THREE.CylinderGeometry(8,6,7,12),GLASSD,-56,43,-6));scene.add(g);
}
function streetLights(){
 if(!NIGHT)return;
 for(const a of [...ARTS,...EXPS.map(e=>({w_:e.w_,w:22}))])for(const off of [-a.w/2-2,a.w/2+2]){for(const [x,z] of resample(offsetLine(a.w_,off),26)){const m=gm(x,z);if(!inFrame(m,30)||!isLand(m)||isIsland(m))continue;lamps.push([x,7,z,'#ffd69a']);}}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:'#ffffff'}),lamps.length);const m=new THREE.Matrix4(),c=new THREE.Color();
 lamps.forEach(([x,y,z,col],i)=>{m.makeTranslation(x,y,z);im.setMatrixAt(i,m);im.setColorAt(i,c.set(col));});scene.add(im);
 for(const [x,y,z,col] of lamps){if(y>9)continue;lightDot(x,z,20,'255,180,100',.32);}
 for(const a of ARTS){const k=lcs();LG.save();LG.strokeStyle='rgba(255,170,90,.16)';LG.lineWidth=a.w*k;LG.lineCap='round';LG.beginPath();a.w_.forEach(([x,z],i)=>{const X=(x-WB.x0)*k,Z=(z-WB.z0)*k;i?LG.lineTo(X,Z):LG.moveTo(X,Z);});LG.stroke();LG.restore();}
 // neon spill on the shopping streets
 for(const [x,z] of placed){const d=owner(x,z);if(d.type!=='neon'&&d.type!=='shops')continue;if(rnd()<.25)continue;lightDot(x,z,30,pick(['255,70,170','70,190,255','255,190,70','170,100,255']),.38);}
 // windows spill a little light round the towers
 for(const [x,z] of placed){if(rnd()<.85)continue;lightDot(x,z,16,'255,220,170',.12);}

}
function paintPlots(){
 for(const p of plots){if(!p.surface)continue;G.fillStyle='#c4c1ba';worldRect(G,p.x0-3,p.z0-3,p.x1+3,p.z1+3);G.fillStyle=p.surface;worldRect(G,p.x0,p.z0,p.x1,p.z1);}
 MG.fillStyle='#fff';for(const p of plots)maskRect(p.x0-2,p.z0-2,p.x1+2,p.z1+2);
 // the airport: runways on the island
 const a=RUNWAY;G.save();G.lineCap='butt';
 strokeW(a,46,'#b9bfae',{maskPad:4,cap:'butt'});strokeW(a,30,'#4b4e57',{cap:'butt'});strokeW(a,1.6,'#f4f1ea',{dash:[14,12],cap:'butt'});
 for(const off of [-13.5,13.5])strokeW(offsetLine(a,off),.8,'#f4f1ea',{cap:'butt'});
 
 G.restore();
}
let RUNWAY;

// ---------- traffic for the app ----------
// Which points the camera actually sees: render with `black` meshes black and everything else white.
function viewMask(isBlack){
 const W=MW,H=MH,rt=new THREE.WebGLRenderTarget(W,H),black=new THREE.MeshBasicMaterial({color:'#000',side:THREE.DoubleSide}),white=new THREE.MeshBasicMaterial({color:'#fff',side:THREE.DoubleSide});
 const saved=[];scene.traverse(o=>{if(o.isMesh||o.isInstancedMesh){saved.push([o,o.material]);o.material=isBlack(o)?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#fff');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,px);renderer.setRenderTarget(null);
 for(const [o,m] of saved)o.material=m;scene.background=bg;
 return (mx,my)=>{const u=Math.round(mx),v=Math.round(H-1-my);if(u<0||v<0||u>=W||v>=H)return true;return px[(v*W+u)*4]<40;};
}
const HEADINGS=16;
function trafficRoutes(ground){
 const visG=viewMask(o=>o===ground),visD=viewMask(o=>o===ground||o.material===deckMat);
 const routes=[];
 for(const L of LOOPS){
  const P=L.pts;const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));
  const len=cum.at(-1);if(len<200)continue;const T=c=>+(c/len).toFixed(5);
  const proj=P.map(([x,y,z])=>w2m(x,y,z));
  const onScreen=proj.filter(m=>inFrame(m,-20)).length/P.length;if(onScreen<.12)continue;
  // points, thinned to about every 10 map units
  const pts=[];let last=null;for(let i=0;i<P.length;i++){const m=proj[i];if(!last||i===P.length-1||Math.hypot(m.x-last.x,m.y-last.y)>=10||L.joins.includes(i)||L.joins.includes(i+1)){pts.push([T(cum[i]),+m.x.toFixed(1),+m.y.toFixed(1)]);last=m;}}
  // headings: 16 directions, h/16 of a turn from +x toward +z
  const dir=[];for(let i=0;i<P.length-1;i++){const dx=P[i+1][0]-P[i][0],dz=P[i+1][2]-P[i][2];if(Math.hypot(dx,dz)<.01)continue;const h=((Math.round(Math.atan2(dz,dx)/(2*Math.PI/HEADINGS))%HEADINGS)+HEADINGS)%HEADINGS;if(!dir.length||dir.at(-1)[1]!==h)dir.push([dir.length?T(cum[i]):0,h]);}
  // stretches where buildings or decks stand in front, and the turn-rounds at the ends
  const hide=[];let from=null;
  const at=c=>{let i=1;while(i<P.length-1&&cum[i]<c)i++;const u=(c-cum[i-1])/((cum[i]-cum[i-1])||1);return [0,1,2].map(k=>P[i-1][k]+(P[i][k]-P[i-1][k])*u);};
  for(let c=0;c<=len;c+=2){const [x,y,z]=at(c),m=w2m(x,y,z);const v=(y>2?visD:visG)(m.x,m.y);if(!v&&from===null)from=c;if(v&&from!==null){if(c-from>3)hide.push([T(Math.max(0,from-4)),T(Math.min(len,c+4))]);from=null;}}
  if(from!==null)hide.push([T(Math.max(0,from-4)),1]);
  for(const j of L.joins){const c=cum[j];if(inFrame(proj[j],20))hide.push([T(Math.max(0,c-10)),T(Math.min(len,c+30))]);}
  hide.sort((a,b)=>a[0]-b[0]);for(let n=hide.length-1;n>0;n--)if(hide[n][0]<=hide[n-1][1]){hide[n-1][1]=Math.max(hide[n-1][1],hide[n][1]);hide.splice(n,1);}
  const hidden=hide.reduce((a,[x,y])=>a+(y-x),0);if(hidden>.6)continue;
  routes.push({len:Math.round(len),pts,dir,hide});
 }
 return routes;
}
// The car sprite sheet: one row per paint colour, one column per heading, drawn from the map's own camera.
const CAR_COLORS=['#f4f4f4','#222831','#c43252','#3b6fd1','#f2c14e','#9aa3ad','#2f6b4f','#e2558f'];
function carGeo(){const body=new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0),cab=new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6);return mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()]);}
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||128);
 renderer.setSize(CELL*HEADINGS,CELL*CAR_COLORS.length);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1300,2000,800).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.28}));floor.receiveShadow=true;scene.add(floor);
 const car=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3});
 const body=new THREE.Mesh(carGeo(),bodyMat);body.castShadow=true;car.add(body);
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.7,1.2,5.1).translate(0,3.3,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5})));
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.6,.3,4.4).translate(0,4.35,-.8),bodyMat));
 if(NIGHT){
  const lamp=new THREE.MeshBasicMaterial({color:'#fff7d6'}),tail=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  for(const sx of [-1.7,1.7]){car.add(mesh(GEO.boxg,lamp,sx,1.9,5.05,1.4,.8,.3));car.add(mesh(GEO.boxg,tail,sx,1.9,-5.05,1.2,.7,.3));}
  const tex=canvasTex(128,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,0,4,w/2,0,h);gr.addColorStop(0,'rgba(255,238,180,.75)');gr.addColorStop(.5,'rgba(255,228,160,.3)');gr.addColorStop(1,'rgba(255,220,140,0)');
   g.fillStyle=gr;g.beginPath();g.moveTo(w*.3,0);g.lineTo(0,h);g.lineTo(w,h);g.lineTo(w*.7,0);g.closePath();g.fill();},false);
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,13).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));beam.position.set(0,.05,5+6.5);car.add(beam);
  const halo=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,90,80,.7)');gr.addColorStop(1,'rgba(255,90,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);
  const glowT=new THREE.Mesh(new THREE.PlaneGeometry(7,3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}));glowT.position.set(0,.05,-6);car.add(glowT);
  hemi.intensity=1.1;
 }
 scene.add(car);
 CAR_COLORS.forEach((col,row)=>{bodyMat.color.set(col);for(let d=0;d<HEADINGS;d++){const a=d*2*Math.PI/HEADINGS;car.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
  const y=(CAR_COLORS.length-1-row)*CELL;renderer.setViewport(d*CELL,y,CELL,CELL);renderer.setScissor(d*CELL,y,CELL,CELL);renderer.render(scene,c);}});
 renderer.setScissorTest(false);
 window.META={cell:CELL,span:F,colors:CAR_COLORS.length,headings:HEADINGS};
}

// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){carSheet();window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 paintBase();paintWater();
 RUNWAY=[mw([1925,1205]),mw([2140,1160])];
 landmark('tk-scramble',38,30,buildScramble,{surface:'#d9d5cc',s:1.4});
 landmark('tk-shibuyasky',38,34,buildShibuyaSky,{surface:'#d6d2c9',s:1.3});
 landmark('tk-donki',34,30,buildDonki,{surface:'#d3cfc6',s:1.45});
 landmark('tk-konbini',24,22,buildKonbini,{surface:'#cfccc4',s:1.5});
 landmark('home',32,25,buildApartment,{surface:'#d6d1c6',s:1.5});
 landmark('tk-takeshita',22,58,buildTakeshita,{surface:'#d7cfc4',s:1.3,ry:-.42});
 landmark('tk-yoyogi',78,58,buildYoyogi,{surface:'#94b46a',s:1});
 landmark('tk-goldengai',47,37,buildGoldenGai,{surface:'#bdb4a6',s:1.25});
 landmark('tk-akiba',42,32,buildAkiba,{surface:'#d0ccc4',s:1.5});
 landmark('tk-arcade',26,24,buildArcade,{surface:'#d0ccc4',s:1.55});
 landmark('tk-sensoji',48,68,buildSensoji,{surface:'#d9d2c2',s:1.2,ry:-.25});
 landmark('tk-tsukiji',50,42,buildTsukiji,{surface:'#cfc9bd',s:1.25});
 landmark('tk-seaside',26,50,buildSeaside,{surface:null,s:1.2,ry:Math.PI/2});
 landmark('tk-bigsight',68,52,buildBigSight,{surface:'#d6d3cc',s:1.25});
 decor(870,862,52,58,buildTokyoTower,{s:1.2,surface:'#d6d1c6'});
 decor(1722,175,62,56,buildSkytree,{s:1,surface:'#d9dde0'});
 {decor(MEIJI.x-40,MEIJI.y-10,1,1,buildShrine,{s:1.05});plots.pop();}
 decor(180,175,60,40,buildTwinTowers,{s:1,surface:'#cfccc5'});
 decor(330,300,18,18,buildCocoon,{s:1,surface:'#cfccc5'});
 decor(1660,1030,40,36,buildOdaiba,{s:1,surface:'#d6d3cc'});
 // Shibuya: the silver cylinder on the fork by the crossing
 decor(470,800,14,14,g=>{const t=new THREE.CylinderGeometry(13,13,52,24);const uv=t.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*82/5/TILE,uv.getY(i)*52/4.4/TILE);g.add(mesh(t,[wallMat('plain','#e9ebee'),flatMat('#c9cdd2'),flatMat('#c9cdd2')],0,26,0));bx(g,flatMat('#c9cdd2'),0,52,0,22,4,22);},{surface:'#cfccc4'});
 paintStreets();paintArterials();
 const railMeta=buildRail();
 paintPlots();paintScramble();
 // freeze the mask
 MASK=MG.getImageData(0,0,mask.width,mask.height).data;
 buildCity();buildPalace();buildWaterfront();buildExpressways();
 streetTrees();forests();streetLights();
 addTrees();addPeople();flush();
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 const gw=WB.x1-WB.x0,gd=groundCanvas.height/cs;
 const gmat=new THREE.MeshStandardMaterial({map:tex,roughness:.92});
 if(NIGHT){const lt=new THREE.CanvasTexture(LC);lt.colorSpace=THREE.SRGBColorSpace;gmat.emissive=new THREE.Color('#ffffff');gmat.emissiveMap=lt;gmat.emissiveIntensity=1.2;}
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(gw,gd),gmat);
 ground.rotation.x=-Math.PI/2;ground.position.set(WB.x0+gw/2,0,WB.z0+gd/2);ground.receiveShadow=true;scene.add(ground);
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,cam));
 if(AO){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT){composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.6,.45,.84));}
 composer.addPass(new OutputPass());
 composer.render();
 const meta={pins:{},traffic:trafficRoutes(ground),rail:railMeta,runway:null,ownCars:true};
 for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 meta.runway=RUNWAY.map(([x,z])=>{const m=gm(x,z);return [Math.round(m.x),Math.round(m.y)];});
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});