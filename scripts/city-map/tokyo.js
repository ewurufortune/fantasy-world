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
const PLACES={arena:[1120,215],label:[700,690],studio:[640,400],club:[385,772],events:[1300,520],backlot:[850,1000],yacht:[1225,1155],jet:[1830,1085],police:[790,455],court:[1035,615],home:[150,1050]};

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
// Tokyo Bay: the mainland coast, then Odaiba and the airport island out in the water
const COAST=catmull([[-120,1215],[150,1205],[420,1180],[600,1130],[720,1085],[880,1075],[1040,1060],[1180,1020],[1310,975],[1440,935],[1560,905],[1700,885],[1860,868],[2140,858]],10);
function coastY(x){for(let i=0;i<COAST.length-1;i++){const [ax,ay]=COAST[i],[bx,by]=COAST[i+1];if(x>=ax&&x<=bx)return ay+(by-ay)*(x-ax)/(bx-ax||1);}return x<0?COAST[0][1]:COAST.at(-1)[1];}
const ODAIBA=catmullClosed([[1305,1095],[1400,1062],[1520,1045],[1615,1060],[1650,1120],[1630,1205],[1520,1250],[1330,1250],[1290,1170]],10);
const AIRPORT=[[1712,1010],[2160,950],[2160,1290],[1690,1290],[1700,1100]];
const SUMIDA=catmull([[1650,-60],[1625,110],[1660,270],[1615,430],[1640,600],[1570,760],[1540,890],[1534,935]],8);
const SUMIDA_W=30;
const MEGURO=catmull([[-90,915],[80,945],[230,985],[380,1030],[520,1055],[640,1088],[700,1110]],8);const MEGURO_W=13;
const UENO={x:815,y:215,rx:44,ry:26};
const PALACE={x:1060,y:395,rx:150,ry:92};// the Imperial Palace grounds, inside the moat
const palaceShape=(pad=0)=>{const pts=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2;const c=Math.cos(a),s=Math.sin(a);const k=1/Math.pow(Math.pow(Math.abs(c),4)+Math.pow(Math.abs(s),4),.25);pts.push([PALACE.x+c*k*(PALACE.rx+pad)+6*Math.sin(a*3),PALACE.y+s*k*(PALACE.ry+pad)+4*Math.cos(a*5)]);}return pts;};
const PALACE_IN=palaceShape(0),PALACE_MOAT=palaceShape(20);
const MEIJI={x:300,y:585,rx:92,ry:62};// the shrine forest
const inEll=(m,e,pad=0)=>((m.x-e.x)/(e.rx+pad))**2+((m.y-e.y)/(e.ry+pad))**2<1;
const isBay=(m,pad=0)=>m.y>coastY(m.x)-pad&&!(inPoly(m,ODAIBA)&&pad<=0)&&!(inPoly(m,AIRPORT)&&pad<=0);
const isSumida=(m,pad=0)=>polyDist(m,SUMIDA)<SUMIDA_W/2+pad||polyDist(m,MEGURO)<MEGURO_W/2+pad||inEll(m,UENO,pad);
const isMoat=(m,pad=0)=>inPoly(m,PALACE_MOAT)&&!inPoly(m,PALACE_IN)||(pad>0&&polyDist(m,PALACE_MOAT,true)<pad);
const isWater=(m,pad=0)=>isBay(m,pad)||isSumida(m,pad)||isMoat(m,pad)||(pad>0&&(polyDist(m,ODAIBA,true)<pad||polyDist(m,AIRPORT,true)<pad)&&isBay(m));
const isIsland=m=>inPoly(m,ODAIBA)||inPoly(m,AIRPORT);
// Mount Fuji, far off to the west, rises out of wooded hills in the top-left corner
const FUJI={x:10,y:185};
const HILLS=[[-80,-80],[430,-80],[400,-10],[330,50],[275,120],[255,215],[225,330],[150,410],[40,450],[-80,470]];
const isHills=m=>inPoly(m,HILLS);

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
const SIGN_H=['ポップスター','TOKYO','ライブ','NEW SINGLE','ミュージック','カメラ','POP!','SALE'];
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

// The arena: a quilted white air dome, with a hubless Ferris wheel and a roller coaster next door
function buildArena(g){
 const sq=new THREE.Shape();const R=20,W=78;sq.moveTo(-W+R,-W);sq.lineTo(W-R,-W);sq.quadraticCurveTo(W,-W,W,-W+R);sq.lineTo(W,W-R);sq.quadraticCurveTo(W,W,W-R,W);sq.lineTo(-W+R,W);sq.quadraticCurveTo(-W,W,-W,W-R);sq.lineTo(-W,-W+R);sq.quadraticCurveTo(-W,-W,-W+R,-W);
 const base=new THREE.ExtrudeGeometry(sq,{depth:12,bevelEnabled:false});base.rotateX(-Math.PI/2);g.add(mesh(base,flatMat('#dcd8d0')));
 g.add(mesh(new THREE.CylinderGeometry(72,74,10,64),flatMat('#e9e6df'),0,17,0));
 const quilt=canvasTex(512,256,(c,w,h)=>{c.fillStyle='#fbfbf8';c.fillRect(0,0,w,h);c.strokeStyle='#c9cbd0';c.lineWidth=3;for(let i=0;i<=24;i++){c.beginPath();c.moveTo(i*w/24,0);c.lineTo(i*w/24,h);c.stroke();}for(let j=0;j<=8;j++){c.beginPath();c.moveTo(0,j*h/8);c.lineTo(w,j*h/8);c.stroke();}},true);
 const th=.75,Rr=73/Math.sin(th);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(Rr,64,20,0,Math.PI*2,0,th),new THREE.MeshStandardMaterial({map:quilt,color:'#ffffff',roughness:.55,emissive:new THREE.Color(NIGHT?'#e9d6ff':'#000'),emissiveIntensity:NIGHT?.55:0}));
 dome.position.y=22-Rr*Math.cos(th);dome.scale.set(1,.62,1);dome.position.y=22-Rr*Math.cos(th)*.62;g.add(dome);
 // gates and the pink LED band
 g.add(mesh(new THREE.TorusGeometry(73.5,1,6,96),glow('#ff5fb0',2.4),0,21,0).rotateX(Math.PI/2));
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8;bx(g,glow('#ffffff',.8),Math.cos(a)*74,12,Math.sin(a)*74,8,6,8);}
 text(g,'TOKYO DOME',5,glow('#ff5fb0',2),0,13,78.5,0,.6);
 // hubless wheel
 const fw=new THREE.Group();fw.position.set(112,12,-40);fw.rotation.y=YAW;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(30,2.4,8,64),flatMat('#eef0f2',{metalness:.3,roughness:.4}));ring.position.y=34;fw.add(ring);
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;const cab=new THREE.Mesh(GEO.boxg,glow(['#ff5fb0','#3fb6ff','#ffd24a','#7cf08a'][i%4],1.1));cab.scale.set(3,3,3);cab.position.set(Math.cos(a)*30,34+Math.sin(a)*30,2.2);fw.add(cab);}
 for(const sx of [-1,1]){const leg=new THREE.Mesh(GEO.boxg,flatMat('#eef0f2'));leg.scale.set(2,30,2);leg.position.set(sx*16,4,0);leg.rotation.z=sx*.5;fw.add(leg);}
 g.add(fw);
 // coaster: a red rail loop with white supports
 const pts=[];for(let i=0;i<80;i++){const a=i/80*Math.PI*2;pts.push(new THREE.Vector3(120+Math.cos(a)*34+Math.sin(a*2)*8,26+14*Math.sin(a*3)+8*Math.cos(a),40+Math.sin(a)*22));}
 const curve=new THREE.CatmullRomCurve3(pts,true);g.add(new THREE.Mesh(new THREE.TubeGeometry(curve,240,1.2,6,true),flatMat('#e23b4a',{roughness:.4})));
 for(let i=0;i<80;i+=4){const p=pts[i];g.add(mesh(GEO.cyl8,WHITE,p.x,p.y/2+6,p.z,.5,p.y-12,.5));}
}
// Peach Records: a dark glass tower with a crown, the peach on top, on a pink podium
function buildPeach(g){
 boxWin(g,'glass','#ffd9cf','#e9d6cc',0,0,0,92,18,80);
 bx(g,flatMat('#e2558f'),0,18,0,94,1.6,82);
 const body=new THREE.CylinderGeometry(30,36,170,8,1);const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*8*36/5/TILE,uv.getY(i)*170/4.4/TILE);
 const t=new THREE.Mesh(body,[wallMat('glass','#9db6cf'),flatMat('#c9cfd8'),flatMat('#c9cfd8')]);t.position.y=19.6+85;t.rotation.y=Math.PI/8;g.add(t);
 for(let i=1;i<=7;i++)g.add(mesh(new THREE.CylinderGeometry(36-i*.75+1.2,36-i*.75+1.2,1.4,8),flatMat('#ffd0dc'),0,19.6+i*21,0,1,1,1,Math.PI/8));
 g.add(mesh(new THREE.CylinderGeometry(24,30,14,8),flatMat('#eef0f4',{metalness:.4,roughness:.3}),0,196,0,1,1,1,Math.PI/8));
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.9:.12}));peach.position.set(0,217,0);peach.scale.set(15,14,15);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(6,232,0);leaf.scale.set(8,2,4);leaf.rotation.z=.5;g.add(leaf);
 g.add(mesh(GEO.cyl8,flatMat('#6b4a2a'),1,230,0,.9,5,.9));
 text(g,'UNIVERSAL RECORDS',6,glow('#ff5f9e',2),0,6,40.6,0,.8,71);
 for(const x of [-40,40])gsign(g,x,2,40.8,0,true,(x>0?8:6),.9);
}
// Starlight Studios: glass and black studio blocks, an LED band and the gold star on the roof
function buildStudio(g){
 boxWin(g,'glass','#d7e6f7','#cfd6e2',0,0,0,84,30,56);
 boxWin(g,'plain','#22304a','#2b3346',24,0,12,38,20,36);
 bx(g,flatMat('#f6f2ea'),-14,30,0,40,10,30);
 bx(g,glow('#4fe3ff',2.2),0,26,28.2,84,1,.5);
 const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?7.5:18,a=i*Math.PI/5-Math.PI/2;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:4,bevelEnabled:true,bevelSize:1,bevelThickness:1}),new THREE.MeshStandardMaterial({color:'#ffd24a',metalness:.6,roughness:.25,emissive:new THREE.Color('#ffb81a'),emissiveIntensity:NIGHT?1.4:.2}));
 star.position.set(-14,60,0);star.rotation.y=YAW;g.add(star);g.add(mesh(GEO.cyl8,DARK,-14,45,-1,1,10,1));
 text(g,'STUDIO SAKURA',6,flatMat('#22304a'),-16,32,15.6,0,.8,54.2);
 g.add(mesh(new THREE.SphereGeometry(7,16,8,0,Math.PI*2,0,1.1),WHITE,28,24,8).rotateX(-.9));
}
// Velour: a black club tower on the scramble crossing, a wall-sized screen and a vertical neon name
function buildClub(g){
 boxWin(g,'plain','#3b2a4e','#2a1d38',0,0,0,52,46,44);
 boxWin(g,'glass','#7a5aa8','#2a1d38',-8,46,-4,34,12,30);
 bigScreen(g,2,30,22.2,40,22,0,['#ff3fd0','#5a2bff','#00e0ff','SONAR']);
 bigScreen(g,26.2,26,2,30,18,Math.PI/2,['#ffb03b','#ff3f6c','#7a2bff','LIVE']);
 const neon=glow('#ff3fd0',3),neon2=glow('#4fe3ff',3);
 bx(g,neon,0,45,22.3,52,1,.6);bx(g,neon2,26.3,45,0,.6,1,44);bx(g,neon2,0,4,22.3,52,.6,.6);
 text(g,'SONAR',7,neon,0,8,22.6,0,1);
 bx(g,flatMat('#b3123f'),0,0,30,10,.4,14);
 for(let i=0;i<4;i++){g.add(mesh(GEO.cyl8,GOLD,-7,1.8,25+i*4,.4,3.6,.4));g.add(mesh(GEO.cyl8,GOLD,7,1.8,25+i*4,.4,3.6,.4));}
}
// The Grand Hall: a ship-shaped glass atrium beside a stepped block of halls
function buildHall(g){
 bx(g,flatMat('#d9d3c6'),0,0,0,150,1.2,96);
 const lens=new THREE.Shape();lens.moveTo(-70,0);lens.quadraticCurveTo(0,-34,70,0);lens.quadraticCurveTo(0,10,-70,0);
 const lg=new THREE.ExtrudeGeometry(lens,{depth:50,bevelEnabled:false,curveSegments:24});lg.rotateX(-Math.PI/2);
 const uv=lg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 const atr=new THREE.Mesh(lg,[flatMat('#dfe6ec',{metalness:.3,roughness:.3}),wallMat('glass','#cfe7f5')]);atr.position.set(0,1.2,-14);g.add(atr);
 for(let i=-6;i<=6;i++)bx(g,STEEL,i*10,51,-14-Math.max(0,12-Math.abs(i)*1.7),1,1.4,Math.max(4,30-Math.abs(i)*3.4));
 for(let i=0;i<4;i++)boxWin(g,'plain','#e8e3da','#bdb8ae',-48+i*32,1.2,28,28,22+i*5,30);
 bx(g,flatMat('#c43252'),0,1.2,46,14,.4,10);
 text(g,'TOKYO INT\'L FORUM',5,glow('#ffd56b',1.6),0,3,44,0,.6,59.8);
 for(const x of [-60,-30,30,60])g.add(mesh(GEO.cyl8,DARK,x,5,46,.4,10,.4));
}
// Police: a fan-shaped headquarters with a lattice antenna on the roof
function buildPolice(g){
 const fan=new THREE.CylinderGeometry(52,52,62,32,1,false,Math.PI*.25,Math.PI*.5);const uv=fan.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*52*1.57/5/TILE,uv.getY(i)*62/4.4/TILE);
 const f=new THREE.Mesh(fan,[wallMat('plain','#ece9e2'),flatMat('#c9cfd8'),flatMat('#c9cfd8')]);f.position.set(-12,31,-26);g.add(f);
 boxWin(g,'plain','#ece9e2','#c9cfd8',-26,0,6,36,28,40);
 bx(g,flatMat('#2c4a9a'),-12,8,15,70,3,1);
 const lat=flatMat('#e2e5ea',{metalness:.4});const base=new THREE.Vector3(-4,62,-8);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;const p0=new THREE.Vector3(base.x+Math.cos(a)*7,62,base.z+Math.sin(a)*7),p1=new THREE.Vector3(base.x+Math.cos(a)*1.5,108,base.z+Math.sin(a)*1.5);beam(g,p0,p1,.8,lat);}
 for(let k=0;k<5;k++){const y=66+k*9,r=7-k*1.15;g.add(mesh(new THREE.TorusGeometry(r,.35,4,4),lat,base.x,y,base.z).rotateX(Math.PI/2));}
 g.add(mesh(GEO.cyl8,glow('#ff3b3b',2),base.x,110,base.z,.8,3,.8));
 text(g,'POLICE',5,flatMat('#2c4a9a'),10,16,15.4,0,.6);
 for(let i=0;i<5;i++){const x=-6+i*10,z=36;bx(g,flatMat('#f8f8fb'),x,0,z,5,2,10);bx(g,flatMat('#1d2333'),x,0,z-3.4,5.2,2.2,3.2);bx(g,flatMat('#1d2333'),x,0,z+3.4,5.2,2.2,3.2);bx(g,flatMat('#f8f8fb'),x,2,z+.5,4.6,1.8,5);bx(g,glow('#ff2b2b',3),x,3.8,z+.5,3.8,.7,1.2);}
}
// Courthouse: the red-brick hall with slate roofs, white bands and a central pavilion
function buildCourt(g){
 const brick='#b4583f';
 bx(g,flatMat('#cfc6b4'),0,0,0,120,1,80);
 boxWin(g,'plain',brick,'#56606b',0,1,-8,108,24,34);
 for(const y of [9,17])bx(g,flatMat('#f2ece0'),0,y,-8,108.6,1.2,34.6);
 g.add(mesh(GEO.gable,flatMat('#4a5560'),0,25,-8,108,16,36).rotateY(0));
 boxWin(g,'plain',brick,'#56606b',0,1,8,30,30,14);
 g.add(mesh(GEO.hip,flatMat('#4a5560'),0,31,8,32,16,16));
 g.add(mesh(GEO.cyl8,flatMat('#4a5560'),0,50,8,.6,8,.6));
 for(const x of [-48,48]){boxWin(g,'plain',brick,'#56606b',x,1,6,18,28,12);g.add(mesh(GEO.hip,flatMat('#4a5560'),x,29,6,19,12,13));}
 for(let i=-4;i<=4;i++)if(i)g.add(mesh(GEO.hip,flatMat('#4a5560'),i*11,26,9,4,4,3));
 for(let i=0;i<3;i++)bx(g,flatMat('#e4ddd0'),0,0,17+i*2.4,22-i*3,1.6-i*.5,2.4);
 g.add(mesh(GEO.cyl8,WHITE,-40,14,28,.4,28,.4));bx(g,flatMat('#2c4a9a'),-36,24,28,8,5,.4);
 text(g,'COURTHOUSE',3.2,flatMat('#f2ece0'),0,20,15.4,0,.4);
}
// Home: a white modern house behind a wall, with a raked gravel garden, a koi pond and a red maple
function buildHome(g){
 const gravel=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#e9e4d8';c.fillRect(0,0,w,h);c.strokeStyle='#d4cdbd';c.lineWidth=2;for(let y=4;y<h;y+=8){c.beginPath();for(let x=0;x<=w;x+=8)c.lineTo(x,y+Math.sin(x/20)*2);c.stroke();}},true);gravel.repeat.set(3,3);
 g.add(mesh(new THREE.BoxGeometry(112,.6,86),new THREE.MeshStandardMaterial({map:gravel,roughness:.95}),0,.3,0));
 bx(g,flatMat('#ece8e0'),0,0,-43,114,6,2);bx(g,flatMat('#ece8e0'),0,0,43,114,6,2);bx(g,flatMat('#ece8e0'),-56,0,0,2,6,86);bx(g,flatMat('#ece8e0'),56,0,0,2,6,86);
 boxWin(g,'glass','#e9f1f6','#efece6',-14,.6,-16,56,12,30);
 boxWin(g,'plain','#fbfaf7','#efece6',4,12.6,-12,60,12,34);
 bx(g,flatMat('#a8774c'),24,12.6,6,22,12,4);// wood slats
 bx(g,flatMat('#f8f6f0'),4,24.6,-12,64,1.4,38);
 bx(g,flatMat('#b48a5a'),-10,.6,10,60,1,12);// engawa deck
 const pond=new THREE.Mesh(new THREE.CylinderGeometry(14,14,.6,32),new THREE.MeshStandardMaterial({color:'#3a8fb0',roughness:.1,emissive:new THREE.Color('#1a6a90'),emissiveIntensity:NIGHT?.9:.08}));pond.position.set(26,.8,26);pond.scale.set(1.4,1,.8);g.add(pond);
 for(let i=0;i<5;i++)g.add(mesh(GEO.sphere,flatMat(i%2?'#ff7a2a':'#ffffff'),20+i*3,1.2,24+(i%3)*2,1.2,.4,.6));
 for(const [x,z,s] of [[-38,26,5],[-30,32,3.5],[10,30,3]])g.add(mesh(GEO.sphere,flatMat('#6a7a5a'),x,1,z,s,s*.5,s));// moss and stones
 const maple=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:'#d8402a',roughness:.85,flatShading:true}));maple.position.set(42,14,22);maple.scale.set(10,8,10);g.add(maple);g.add(mesh(GEO.cyl8,flatMat('#6b4a2a'),42,5,22,.8,10,.8));
 const lantern=new THREE.Group();lantern.position.set(8,0,22);bx(lantern,flatMat('#9a978e'),0,0,0,2,5,2);bx(lantern,glow('#ffd88a',NIGHT?1.2:.1),0,5,0,3,2.4,3);g.add(lantern);lantern.add(mesh(GEO.hip,flatMat('#9a978e'),0,7.4,0,5,2.4,5));
 bx(g,flatMat('#2c3340'),48,0,-30,10,4,14);// garage car
}
// The Backlot: sound stages by the docks with a gate arch
function buildBacklot(g){
 const cream=flatMat('#ece6da'),roof=flatMat('#c8cdd2');
 [[-50,-30],[0,-30],[50,-30],[-50,30],[0,30]].forEach(([x,z],i)=>{bx(g,cream,x,0,z,40,22,46);const r=new THREE.Mesh(new THREE.CylinderGeometry(20,20,46,24,1,false,0,Math.PI),roof);r.rotation.z=Math.PI/2;r.rotation.y=Math.PI/2;r.position.set(x,22,z);r.scale.set(1,1,.45);g.add(r);
  text(g,String(i+1),11,flatMat('#c8343e'),x,4,z+23.2,0,.5);});
 bx(g,cream,-30,0,72,6,18,6);bx(g,cream,30,0,72,6,18,6);bx(g,flatMat('#c8343e'),0,18,72,70,6,6);
 text(g,'ODAIBA TV LOT',4.2,WHITE,0,18.8,75.2,0,.4);
 for(let i=0;i<4;i++)bx(g,WHITE,96,0,-40+i*16,8,6,22);
 bx(g,flatMat('#e8e2d4'),58,0,30,26,8,30);gsign(g,58,8,45.2,0,false,3,1.2);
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
// the airport terminal with a wave roof, and the control tower
function buildAirfield(g){
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-40,0,-50,90,14,26);
 const roof=new THREE.Mesh(new THREE.CylinderGeometry(60,60,96,48,1,true,-.5,1),flatMat('#eef1f4',{side:THREE.DoubleSide,metalness:.3,roughness:.4}));roof.rotation.z=Math.PI/2;roof.position.set(-40,-38,-50);roof.scale.set(1,1,.5);g.add(roof);
 text(g,'HANEDA',5,flatMat('#5872a8'),-40,4,-36.6,0,.5);
 g.add(mesh(new THREE.CylinderGeometry(3,5,46,12),WHITE,-100,23,-44));g.add(mesh(new THREE.CylinderGeometry(9,6,8,12),GLASSD,-100,50,-44));g.add(mesh(new THREE.CylinderGeometry(10,10,1.5,12),WHITE,-100,54.5,-44));
 for(let i=0;i<3;i++)bx(g,CONC,36+i*1,0,-46+i*0,4,4,40);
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
 if(NIGHT)for(let i=0;i<10;i++)g.add(mesh(GEO.sphere,new THREE.MeshBasicMaterial({color:'#ffe6a8'}),-30+i*7,9,9.4,.6,.6,.6));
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
// Senso-ji: thunder gate with its lantern, a street of stalls, the main hall and the five-storey pagoda
function hroof(g,x,y,z,w,d,h,col){g.add(mesh(GEO.hip,flatMat(col),x,y,z,w,h,d));}
function buildSensoji(g){
 const red=flatMat('#c8352a'),roof='#3d4048';
 bx(g,flatMat('#d9d2c2'),0,0,-10,90,.6,130);
 // gate
 bx(g,red,0,0,60,22,12,8);hroof(g,0,12,60,30,14,7,roof);
 g.add(mesh(GEO.cyl,glow('#e2382c',NIGHT?1.2:.15),0,5,64.5,3,6,3));
 // stalls
 for(let i=0;i<7;i++)for(const s of [-1,1]){bx(g,flatMat('#efe6d6'),s*10,0,48-i*9,7,5,8);hroof(g,s*10,5,48-i*9,9,9,2.6,'#a83228');}
 // main hall
 bx(g,flatMat('#b5c0c4'),0,0,-36,44,3,34);bx(g,red,0,3,-36,36,12,26);hroof(g,0,15,-36,50,40,18,roof);hroof(g,0,24,-36,30,22,10,roof);
 // pagoda
 const px=-32,pz=-6;for(let i=0;i<5;i++){const w=16-i*1.8;bx(g,red,px,i*9,pz,w*.7,6,w*.7);hroof(g,px,i*9+5,pz,w+6,w+6,3.5,roof);}
 g.add(mesh(GEO.cyl8,GOLD,px,52,pz,.6,14,.6));
 // lanterns at night
 if(NIGHT)for(let i=0;i<14;i++)g.add(mesh(GEO.sphere,new THREE.MeshBasicMaterial({color:'#ffb35a'}),(i%2?-6:6),6,52-Math.floor(i/2)*9,.9,1.2,.9));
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
// Tokyo Station: a long red-brick front with two domes
function buildStation(g){
 const brick='#b5573e';
 boxWin(g,'plain',brick,'#4a5560',0,0,0,24,18,150);
 for(const z of [-72,72]){g.add(mesh(new THREE.CylinderGeometry(9,9,8,8),flatMat(brick),-2,22,z));g.add(mesh(GEO.dome,flatMat('#4a5560'),-2,26,z,9.5,8,9.5));}
 for(let i=-3;i<=3;i++)bx(g,flatMat('#f2ece0'),-12.3,0,i*20,.4,18,2);
 g.add(mesh(GEO.gable,flatMat('#4a5560'),0,18,0,26,6,150).rotateY(0));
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
const ARTERIALS=[
 {pts:[[300,1010],[372,905],[440,812],[520,735],[620,640],[740,560],[860,520],[930,500]],w:24,ginkgo:true},// Aoyama: Shibuya to the palace
 {pts:[[230,1200],[300,1010]],w:22},
 {pts:[[440,812],[470,700],[488,600],[505,480],[520,330],[540,180],[575,-60]],w:22},// Meiji-dori, through Harajuku to Shinjuku
 {pts:[[-80,1000],[120,960],[300,900],[440,812]],w:22},// the road west from Shibuya
 {pts:[[250,350],[420,345],[600,320],[800,300],[920,290]],w:22},// Yasukuni-dori
 {pts:[[360,40],[420,110],[700,120],[1000,110],[1400,130],[1700,150],[2120,170]],w:20},// the north road
 {pts:[[1500,-60],[1475,120],[1470,320],[1462,520],[1420,720],[1350,900],[1320,975]],w:22,ginkgo:true},// Chuo-dori through Ginza
 {pts:[[1212,395],[1300,400],[1462,420],[1600,430],[1800,440],[2120,450]],w:22},// east across the Sumida
 {pts:[[1240,640],[1420,665],[1640,680],[1900,690],[2120,700]],w:20},
 {pts:[[600,1060],[760,1010],[980,985],[1180,950],[1300,920],[1430,890],[1530,870]],w:22},// along the waterfront
 {pts:[[930,500],[960,600],[960,700],[930,800],[880,900],[860,940]],w:20},// Sakurada-dori south
 {pts:[[1660,250],[1800,250],[1950,260],[2120,262]],w:18},
 {pts:[[-80,600],[100,640],[200,700],[300,760],[372,905]],w:18},
 {pts:[[620,640],[640,800],[600,920],[600,1060]],w:18},
 {pts:[[1100,110],[1110,190],[1050,290],[960,300]],w:18},
];
// Elevated expressways: they run on columns over the avenues, round the palace and out over the bay
const EXPRESS=[
 {pts:[[888,560],[880,440],[930,300],[1060,268],[1200,280],[1300,330],[1330,450],[1290,610],[1180,700],[1040,712],[930,670],[888,560]],closed:true,y:17},// the inner loop
 {pts:[[930,670],[800,740],[680,805],[560,862],[470,900],[330,928],[180,955],[-80,990]],y:17},// out to Shibuya and the west
 {pts:[[888,470],[760,380],[640,300],[480,262],[330,262],[245,330],[185,450],[70,525],[-80,565]],y:17},// to Shinjuku and west
 {pts:[[1300,330],[1420,250],[1520,180],[1560,60],[1580,-60]],y:17},// north, along the river
 {pts:[[1290,610],[1300,760],[1310,860],[1360,940],[1405,1010],[1440,1080],[1470,1130]],y:17,bridge:[.46,.86]},// the suspension bridge to Odaiba
 {pts:[[-80,1110],[200,1100],[480,1075],[640,1010],[760,908],[900,896],[1090,893],[1310,860],[1500,830],[1700,820],[1900,815],[2120,810]],y:15},// along the bay
];
const ARTS=[],EXPS=[];
function wPoly(mpts,closed=false){return resample((closed?catmullClosed(mpts,6):catmull(mpts,6)).map(mw),5);}

// Districts: each has its own street grid, angle and building character; the nearest district owns each spot
const DISTRICTS=[
 {c:[350,320],ang:2,px:112,pz:100,type:'towers'},// Shinjuku
 {c:[600,250],ang:14,px:46,pz:40,type:'neon'},// Kabukicho
 {c:[150,600],ang:-16,px:44,pz:40,type:'res'},
 {c:[470,620],ang:24,px:52,pz:44,type:'shops'},// Harajuku and Omotesando
 {c:[400,860],ang:32,px:48,pz:42,type:'neon'},// Shibuya
 {c:[180,1060],ang:-8,px:42,pz:38,type:'res'},
 {c:[700,740],ang:-14,px:74,pz:62,type:'office'},// Roppongi
 {c:[880,600],ang:0,px:86,pz:74,type:'office'},// Kasumigaseki
 {c:[1220,500],ang:0,px:84,pz:72,type:'office'},// Marunouchi
 {c:[1360,770],ang:8,px:56,pz:48,type:'neon'},// Ginza
 {c:[800,170],ang:16,px:44,pz:40,type:'res'},
 {c:[1290,170],ang:-10,px:46,pz:42,type:'res'},
 {c:[1500,320],ang:30,px:40,pz:36,type:'old'},// Asakusa
 {c:[1830,480],ang:-20,px:44,pz:40,type:'res'},
 {c:[1760,720],ang:10,px:50,pz:44,type:'mid'},
 {c:[1080,960],ang:28,px:72,pz:64,type:'docks'},
 {c:[620,960],ang:-24,px:56,pz:48,type:'mid'},
 {c:[1480,1150],ang:0,px:96,pz:84,type:'island'},
 {c:[1850,180],ang:4,px:46,pz:42,type:'res'},
 {c:[980,820],ang:-6,px:60,pz:52,type:'mid'},
 {c:[360,470],ang:-6,px:56,pz:48,type:'mid'},
];
DISTRICTS.forEach((d,i)=>{d.i=i;const w=m2w(...d.c);d.wx=w.x;d.wz=w.z;d.a=d.ang*Math.PI/180;d.ca=Math.cos(d.a);d.sa=Math.sin(d.a);d.ph=rr(0,100);d.ph2=rr(0,100);});
function owner(x,z){const m=gm(x,z);const wx=m.x+28*Math.sin(m.y/83+1.3)+14*Math.sin(m.x/37),wy=m.y+22*Math.sin(m.x/97+.4)+10*Math.cos(m.y/29);
 if(isIsland(m))return DISTRICTS[17];let best=null,bd=1e9;for(const d of DISTRICTS){if(d.type==='island')continue;const dd=Math.hypot(wx-d.c[0],(wy-d.c[1])*1.15);if(dd<bd){bd=dd;best=d;}}return best;}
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
 const c=m2w(440,812);G.save();G.translate(cx(c.x),cz(c.z));G.fillStyle='rgba(246,244,238,.95)';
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
const YAMANOTE=[[490,290],[520,150],[640,60],[860,30],[1100,45],[1300,95],[1400,200],[1425,330],[1418,470],[1400,600],[1360,720],[1240,830],[1100,900],[960,925],[800,915],[650,880],[548,815],[520,700],[505,560],[492,420]];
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
 for(const [mx,my] of [[492,330],[540,790],[1418,520],[1350,140],[960,925]]){const w=m2w(mx,my);let bi=0,bd=1e9;RAIL.forEach((p,i)=>{const d=Math.hypot(p[0]-w.x,p[1]-w.z);if(d<bd){bd=d;bi=i;}});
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
 rects.push({x0:860,x1:940,y0:640,y1:830,foot:{x:900,y:830}});// Tokyo Tower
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
 for(const a of ARTS){if(!a.ginkgo)continue;for(const off of [-a.w/2-3.5,a.w/2+3.5]){const line=resample(offsetLine(a.w_,off),17);for(const [x,z] of line){if(rnd()<.3)continue;const m=gm(x,z);if(!inFrame(m,30)||!isLand(m))continue;if(plots.some(p=>x>p.x0-4&&x<p.x1+4&&z>p.z0-4&&z<p.z1+4))continue;tree(x+rr(-1.5,1.5),z+rr(-1.5,1.5),rr(.65,.85),0,rnd()<.7?'ginkgo':'green');}}}
 for(const off of [-MEGURO_W*.75-5,MEGURO_W*.75+5])for(const [x,z] of resample(offsetLine(MEGURO.map(mw),off),12)){const m=gm(x,z);if(!inFrame(m,20)||isWater(m,2)||!free(x,z)&&rnd()<.6)continue;if(rnd()<.75)tree(x,z,rr(.55,.7),0,rnd()<.5?'cherry':'green');}
 for(let i=0;i<40;i++){const a=rnd()*Math.PI*2;const w=m2w(UENO.x+Math.cos(a)*(UENO.rx+16),UENO.y+Math.sin(a)*(UENO.ry+12));if(free(w.x,w.z)||rnd()<.3)tree(w.x,w.z,rr(.7,.95),0,rnd()<.3?'ginkgo':'green');}
 // the Sumida embankment: cherry trees, bare for autumn they read as a soft line, so keep them green-gold and sparse
 const sw=SUMIDA.map(mw);for(const off of [-SUMIDA_W*.75-6,SUMIDA_W*.75+6]){for(const [x,z] of resample(offsetLine(sw,off),16)){const m=gm(x,z);if(!inFrame(m,20)||isWater(m,2))continue;if(!free(x,z))continue;if(rnd()<.5)tree(x,z,rr(.55,.7),0,rnd()<.5?'ginkgo':'green');}}
}
function forests(){
 // Meiji forest: dense but contained
 for(let i=0;i<420;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());const m={x:MEIJI.x+Math.cos(a)*r*MEIJI.rx*.95,y:MEIJI.y+Math.sin(a)*r*MEIJI.ry*.95};if(Math.abs(m.x-MEIJI.x)<8&&m.y>MEIJI.y)continue;if(Math.abs(m.x-MEIJI.x)<40&&Math.abs(m.y-MEIJI.y+4)<22)continue;const w=m2w(m.x,m.y);tree(w.x,w.z,rr(.9,1.3),0,'forest');}
 // wooded hills under Fuji
 for(let k=0;k<26;k++){const c0={x:rr(-40,420),y:rr(-40,460)};const kind=pick(['hill','hill','maple','ginkgo','hill']);for(let i=0;i<22;i++){const m={x:c0.x+rr(-30,30),y:c0.y+rr(-20,20)};if(!isHills(m))continue;const w=m2w(m.x,m.y);const h=terrainH(m);if(h>60)continue;tree(w.x,w.z,rr(.7,1),h-1,rnd()<.7?kind:'hill');}}
}
function fujiH(x,z){const fw=m2w(FUJI.x,FUJI.y);const r=Math.hypot(x-fw.x,z-fw.z);const t=1-r/270;return t>0?210*(1-Math.pow(t<1?1-t:0,.55))-4:0;}
function terrainH(m){const w=m2w(m.x,m.y);return Math.max(hillH(m),fujiH(w.x,w.z));}
function hillH(m){if(!isHills(m))return 0;const d=polyDist(m,HILLS,true);return Math.min(1,d/90)**1.2*(46+10*Math.sin(m.x/40)*Math.cos(m.y/30))+Math.min(d,20)*.2;}
function buildFuji(){
 const fw=m2w(FUJI.x,FUJI.y);const H=210,R=270;const prof=[];
 for(let i=0;i<=40;i++){const t=i/40;const r=R*(1-t);const y=H*(1-Math.pow(1-t,.55)*(1-t*.15)-(t>.97?(t-.97)*2:0));prof.push(new THREE.Vector2(Math.max(r,0),y));}
 prof.push(new THREE.Vector2(0,prof.at(-1).y));
 const geo=new THREE.LatheGeometry(prof,96);const p=geo.attributes.position,col=[];const c=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const a=Math.atan2(z,x);const ridge=Math.sin(a*11)*.5+Math.sin(a*23+1)*.3;
  const r=Math.hypot(x,z);if(r>4){const k=1+ridge*.03*(1-y/H);p.setX(i,x*k);p.setZ(i,z*k);}
  const snowLine=H*.6+ridge*14;
  if(y>snowLine)c.set('#f6f8fb').lerp(new THREE.Color('#dfe7f2'),.25*(ridge+.5));else if(y>snowLine-10)c.set('#c9d2df');else c.set('#5b6b86').lerp(new THREE.Color('#6f7f72'),Math.max(0,1-y/60)).lerp(new THREE.Color('#4c5b78'),y/H*.5);
  col.push(c.r,c.g,c.b);}
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));m.position.set(fw.x,-4,fw.z);m.castShadow=m.receiveShadow=true;scene.add(m);
}
function buildTerrain(){
 // the hills plus Fuji: one heightfield over the top-left
 const hw=HILLS.map(mw);const x0=Math.min(...hw.map(p=>p[0]))-300,x1=Math.max(...hw.map(p=>p[0]))+120,z0=Math.min(...hw.map(p=>p[1]))-300,z1=Math.max(...hw.map(p=>p[1]))+120;
 const geo=new THREE.PlaneGeometry(x1-x0,z1-z0,260,220);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2);
 const fw=m2w(FUJI.x,FUJI.y);const p=geo.attributes.position,col=[];const c=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),m=gm(x,z);let h=hillH(m);const fh=0;
  p.setY(i,h>0?h:-2);
  if(fh>=h&&fh>0){c.set('#5f6f86');c.lerp(new THREE.Color('#465672'),Math.min(1,fh/200)*.5);const snow=fh+Math.sin(Math.atan2(z-fw.z,x-fw.x)*13)*12;if(snow>128)c.set('#f4f7fb');else if(snow>116)c.lerp(new THREE.Color('#dfe6ef'),.6);if(fh<40)c.lerp(new THREE.Color('#6f8a55'),1-fh/40);}
  else c.set('#9a9a6c').lerp(new THREE.Color('#7d7a52'),Math.min(1,h/60)*.6).offsetHSL(0,0,(Math.sin(x*.3)*Math.cos(z*.27))*.03);
  col.push(c.r,c.g,c.b);}
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 const mm=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));mm.receiveShadow=mm.castShadow=true;scene.add(mm);
}
// Waterfront bits: cranes, ships, river boats, the Odaiba beach and park
function buildWaterfront(){
 // gantry cranes on the docks
 for(const [mx,my] of [[1000,1040],[1060,1030],[1125,1010]]){const w=m2w(mx,my-12),g=new THREE.Group();g.position.set(w.x,0,w.z);g.rotation.y=YAW-.3;
  const red=flatMat('#d8433a'),wh=WHITE;for(const [x,z] of [[-8,-6],[8,-6],[-8,6],[8,6]])bx(g,(x>0?red:wh),x,0,z,1.6,30,1.6);bx(g,red,0,30,0,18,3,14);bx(g,wh,0,33,-10,4,3,56);bx(g,red,0,36,0,6,6,8);
  g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);}
 // a container ship at the quay
 {const w=m2w(1060,1068);const ry=YAW-.3;addGeo(flatMat('#2c3a52'),GEO.boxg,M4(w.x,2,w.z,ry+Math.PI/2,14,6,96));addGeo(flatMat('#c8343e'),GEO.boxg,M4(w.x,.4,w.z,ry+Math.PI/2,14.4,1.4,96.4));
  const c=Math.cos(ry),s=Math.sin(ry);for(let i=0;i<10;i++)for(let k=0;k<2;k++){const lx=-38+i*7.6;addGeo(flatMat(pick(['#c8343e','#2f6fdc','#e8a33a','#3fa36b','#8a8f99','#d8d2c4'])),GEO.boxg,M4(w.x+lx*c,6.5+k*3,w.z-lx*s,ry+Math.PI/2,12,3,7));}
  addGeo(WHITE,GEO.boxg,M4(w.x+44*c,9,w.z-44*s,ry+Math.PI/2,12,10,8));}
 // river buses on the Sumida
 for(const t of [.35,.72]){const i=Math.floor(t*(SUMIDA.length-1));const a=mw(SUMIDA[i]),b=mw(SUMIDA[i+1]);const ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
  addGeo(new THREE.MeshStandardMaterial({color:'#dfe8ee',metalness:.6,roughness:.25}),new THREE.CapsuleGeometry(3,16,4,10).rotateX(Math.PI/2).scale(1,.55,1),M4(a[0],1.2,a[1],ang));addGeo(flatMat('#5fa8d8',{roughness:.2,metalness:.3}),new THREE.SphereGeometry(1,12,8),M4(a[0],2.6,a[1],ang,2.4,1.4,7));}
 // boats in the bay
 for(let i=0;i<12;i++){const mx=rr(-50,2100),my=rr(coastY(mx)+50,1290);const m={x:mx,y:my};if(!isBay(m,30)||isIsland(m)||polyDist(m,ODAIBA,true)<30||polyDist(m,AIRPORT,true)<30)continue;const w=m2w(mx,my);const ry=rnd()*Math.PI;addGeo(WHITE,new THREE.CapsuleGeometry(2.6,10,4,8).rotateX(Math.PI/2).scale(1,.6,1),M4(w.x,.6,w.z,ry));}
 // Odaiba seaside: sand along the north-west shore, a boardwalk and a few trees
 const sand=[];for(let i=0;i<=24;i++){const t=i/24;const a=1.05*Math.PI+t*.55*Math.PI;sand.push([1470+Math.cos(a)*175,1150+Math.sin(a)*95]);}
 for(let i=24;i>=0;i--){const t=i/24;const a=1.05*Math.PI+t*.55*Math.PI;sand.push([1470+Math.cos(a)*150,1150+Math.sin(a)*78]);}
 fillW(mapToW(sand),'#efdcae',true);
 for(let i=0;i<20;i++){const t=rnd();const a=1.05*Math.PI+t*.55*Math.PI;const w=m2w(1470+Math.cos(a)*140,1150+Math.sin(a)*70);tree(w.x,w.z,rr(.7,.9));}
 // marina pontoons by the yacht
 const y=LANDMARKS.yacht.w;const wood=flatMat('#b98d5e');
 obox(wood,wood,y.x+56,.2,y.z-20,4,1,90,YAW);for(let k=-2;k<=2;k++){obox(wood,wood,y.x+56+Math.cos(YAW)*0+k*14*Math.sin(YAW),.2,y.z-20+k*14*Math.cos(YAW),24,1,3,YAW);}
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
 const tx=[mw([1780,1130]),mw([1830,1085])];strokeW(tx,12,'#4b4e57',{maskPad:2});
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
 paintBase();paintHills();paintWater();
 RUNWAY=[mw([1735,1215]),mw([2120,1020])];
 landmark('arena',110,95,buildArena,{surface:'#d6d3cc',s:1.15});
 landmark('label',50,46,buildPeach,{surface:'#e9dcd6',s:1.3});
 landmark('studio',46,40,buildStudio,{surface:'#d6dbe4',s:1.3});
 landmark('club',30,28,buildClub,{surface:'#4a3a58',s:1.25});
 landmark('events',76,52,buildHall,{surface:'#ddd6c8',s:1.15});
 landmark('backlot',110,86,buildBacklot,{surface:'#d9d4c8',s:1.15});
 landmark('jet',70,40,g=>{buildJet(g);buildAirfield(g);},{surface:'#c9cdbf',s:1.3});
 landmark('yacht',1,1,buildYacht,{surface:null,ry:.4});
 landmark('police',44,44,buildPolice,{surface:'#cfd3da',s:1.25});
 landmark('court',60,42,buildCourt,{surface:'#d9d2c2',s:1.2});
 landmark('home',58,45,buildHome,{surface:'#cfc9bb',s:1.15});
 decor(900,830,52,58,buildTokyoTower,{s:1.25,surface:'#d6d1c6'});
 decor(1790,330,62,56,buildSkytree,{s:1,surface:'#d9dde0'});
 decor(1478,255,46,66,buildSensoji,{s:1.15,surface:'#ddd5c4',ry:-.25});
 {const s=decor(MEIJI.x,MEIJI.y,1,1,buildShrine,{s:1.1});plots.pop();}
 decor(1385,590,16,90,buildStation,{s:1,surface:'#cfcac0',ry:.12});
 decor(345,282,60,40,buildTwinTowers,{s:1,surface:'#cfccc5'});
 decor(425,385,18,18,buildCocoon,{s:1,surface:'#cfccc5'});
 decor(1445,1120,52,36,buildOdaiba,{s:1.1,surface:'#d6d3cc'});
 decor(1585,1140,40,30,g=>buildWheel(g),{s:1,surface:'#d6d3cc'});
 // Shibuya: a round silver tower on the fork, and screens round the crossing
 decor(362,852,14,14,g=>{const t=new THREE.CylinderGeometry(13,13,58,24);const uv=t.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*82/5/TILE,uv.getY(i)*58/4.4/TILE);g.add(mesh(t,[wallMat('plain','#e9ebee'),flatMat('#c9cdd2'),flatMat('#c9cdd2')],0,29,0));bx(g,glow('#ff3fa0',2),0,50,0,27,4,27).scale.set(1,1,1);gsign(g,0,30,13.4,0,true,7,1.6);},{surface:'#cfccc4'});
 decor(520,822,20,16,g=>{boxWin(g,'plain','#d8d4cc','#bdbab3',0,0,0,40,36,30);bigScreen(g,-20.2,26,0,26,16,-Math.PI/2,['#00d0ff','#ffffff','#ff4fa0','ポップスター']);bigScreen(g,0,24,15.2,30,14,0,['#ffcf3a','#ff6a3a','#ff2f7a','TOKYO']);},{surface:'#cfccc4',ry:.5});
 decor(470,742,16,14,g=>{boxWin(g,'glass','#b9d1e2','#bdbab3',0,0,0,30,44,26);bigScreen(g,0,30,13.2,26,15,0,['#7a3fff','#ff3fd0','#ffd84a','NEW SINGLE']);},{surface:'#cfccc4',ry:.5});
 paintStreets();paintArterials();paintScramble();
 const railMeta=buildRail();
 paintPlots();
 // freeze the mask
 MASK=MG.getImageData(0,0,mask.width,mask.height).data;
 buildCity();buildPalace();buildTerrain();buildFuji();buildWaterfront();buildExpressways();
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
