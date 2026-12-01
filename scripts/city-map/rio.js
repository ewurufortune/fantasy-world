// Rio de Janeiro city map renderer. Builds the city in three.js, renders it from the same fixed 3/4 camera as
// Poppywood and writes the image plus metadata (pin boxes, road paths) the app overlays animations on.
// Copacabana's crescent and Ipanema on the Atlantic, Sugarloaf and the cable car at the bay mouth, Corcovado with
// Christ the Redeemer over the forest, favelas climbing the hills, the Lagoa, Centro, Lapa's arches and the bay.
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
// Where each of the 2.5 places stands in Rio, in map units.
export const PLACES={arena:[985,175],court:[1235,205],label:[1440,215],events:[1290,410],club:[1100,520],studio:[1375,655],
 jet:[1735,232],yacht:[1035,1085],police:[775,600],backlot:[575,565],home:[150,515]};

// ---------- random ----------
let seed=20261115;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const wpick=(a)=>{let t=0;for(const [,w] of a)t+=w;let r=rnd()*t;for(const [v,w] of a){if((r-=w)<=0)return v;}return a[0][0];};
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
// tall peaks south of the frame never happen here, but the hills north of it poke in: generous north margin
const WB={x0:Math.min(...corners.map(c=>c.x))-260,x1:Math.max(...corners.map(c=>c.x))+260,z0:Math.min(...corners.map(c=>c.z))-420,z1:Math.max(...corners.map(c=>c.z))+300};
const inFrame=(m,pad=0)=>m.x>-pad&&m.x<MW+pad&&m.y>-pad&&m.y<MH+pad;
// map-space angle -> world rotation.y for a box whose local x runs along that map direction
function mapDirToRy(mx,my,dx,dy){const a=m2w(mx,my),b=m2w(mx+dx,my+dy);return -Math.atan2(b.z-a.z,b.x-a.x);}

// ---------- geometry helpers in map space ----------
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function lineDist(m,pts){let d=1e9;for(let i=0;i<pts.length-1;i++)d=Math.min(d,segDist(m.x,m.y,...pts[i],...pts[i+1]));return d;}
function polyEdgeDist(m,pts){let d=1e9;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];d=Math.min(d,segDist(m.x,m.y,...a,...b));}return d;}
function inPoly(m,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>m.y)!==(yj>m.y))&&(m.x<(xj-xi)*(m.y-yi)/(yj-yi)+xi))c=!c;}return c;}
// Catmull-Rom resample of a polyline, so coasts and roads curve
function spline(pts,step=8,closed=false){const out=[];const n=pts.length;const P=i=>closed?pts[(i+n)%n]:pts[clamp(i,0,n-1)];
 for(let i=0;i<(closed?n:n-1);i++){const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);const k=Math.max(1,Math.ceil(L/step));
  for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
 if(!closed)out.push(pts[n-1]);return out;}
function polyLen(pts){let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return L;}
// point and unit tangent at arc length s
function along(pts,s){for(let i=1;i<pts.length;i++){const dx=pts[i][0]-pts[i-1][0],dy=pts[i][1]-pts[i-1][1],l=Math.hypot(dx,dy);if(s<=l||i===pts.length-1){const t=l?Math.min(1,s/l):0;return {x:pts[i-1][0]+dx*t,y:pts[i-1][1]+dy*t,tx:dx/(l||1),ty:dy/(l||1)};}s-=l;}return {x:pts[0][0],y:pts[0][1],tx:1,ty:0};}
// offset a polyline sideways (positive = to the left of travel, i.e. (ty,-tx)... we pass the sign explicitly)
function offset(pts,d){return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1;return [p[0]+ty/l*d,p[1]-tx/l*d];});}

// ---------- the coast ----------
// Mainland outline, clockwise from the north-west. The bay is east, the Atlantic south.
const MAIN=spline([[-400,-500],[1585,-500],[1588,-80],[1640,-40],[1648,10],[1596,30],[1600,120],
 [1612,170],[1800,178],[1808,300],[1640,316],[1604,372],[1618,450],[1632,520],[1615,580],[1570,615],[1520,650],[1498,712],[1508,770],[1552,798],[1612,796],
 [1660,770],[1735,772],[1785,800],[1806,858],[1872,866],[1910,918],[1894,978],[1834,1000],[1784,976],[1765,934],[1726,905],[1684,902],[1644,925],
 [1612,962],[1588,992],[1520,976],[1420,952],[1300,938],[1180,935],[1065,942],[968,960],[905,984],[884,1012],[862,1042],[832,1036],[818,1004],
 [782,978],[650,964],[500,960],[380,961],[262,966],[175,976],[112,1000],[40,1022],[-400,1022]],7,true);
const NITEROI=spline([[1975,-500],[2500,-500],[2500,420],[2230,372],[2120,300],[2050,210],[2005,110],[1985,-60]],10,true);
const LAGOA={x:470,y:765,rx:138,ry:72};
const inLagoa=(m,pad=0)=>{const a=(m.x-LAGOA.x)/(LAGOA.rx+pad),b=(m.y-LAGOA.y)/(LAGOA.ry+pad);return a*a+b*b<1+(Math.sin(Math.atan2(b,a)*5)*.03);};
const CANAL=[[392,826],[388,900],[390,970]];// Jardim de Alah, Lagoa to the sea
const ISLANDS=[{x:1724,y:398,r:13},{x:470,y:1140,r:20},{x:578,y:1168,r:15},{x:640,y:1150,r:9}];// Ilha Fiscal, the Cagarras
// the coast rasterised once (1 map unit per pixel) so land tests are lookups
const LM={x0:-400,y0:-600,w:3000,h:2000};let LMASK=null;
function landMask(){const c=document.createElement('canvas');c.width=LM.w;c.height=LM.h;const g=c.getContext('2d');g.fillStyle='#fff';
 for(const P of [MAIN,NITEROI]){g.beginPath();P.forEach(([x,y],i)=>i?g.lineTo(x-LM.x0,y-LM.y0):g.moveTo(x-LM.x0,y-LM.y0));g.closePath();g.fill();}
 const d=g.getImageData(0,0,LM.w,LM.h).data;LMASK=new Uint8Array(LM.w*LM.h);for(let i=0;i<LMASK.length;i++)LMASK[i]=d[i*4]>127?1:0;}
const isMainland=m=>{if(!LMASK)landMask();const x=Math.round(m.x-LM.x0),y=Math.round(m.y-LM.y0);if(x<0||y<0||x>=LM.w||y>=LM.h)return y<0?true:inPoly(m,MAIN)||inPoly(m,NITEROI);return LMASK[y*LM.w+x]===1;};
const isLand=m=>(isMainland(m)&&!inLagoa(m)&&lineDist(m,CANAL)>5)||ISLANDS.some(i=>Math.hypot(m.x-i.x,m.y-i.y)<i.r);
const isWater=(m,pad=0)=>pad?!(isLand(m)&&isLand({x:m.x+pad,y:m.y})&&isLand({x:m.x-pad,y:m.y})&&isLand({x:m.x,y:m.y+pad})&&isLand({x:m.x,y:m.y-pad})):!isLand(m);
// shores with beaches (map coords, travelling along them with the land on the left)
const COPA_SHORE=spline([[1585,990],[1520,976],[1420,952],[1300,938],[1180,935],[1065,942],[968,960],[905,984]],6);
const IPA_SHORE=spline([[812,1000],[782,978],[650,964],[500,960],[380,961],[262,966],[175,976]],6);
const BOTA_SHORE=spline([[1600,592],[1570,615],[1520,650],[1498,712],[1508,770],[1552,798],[1600,797]],5);
const inland=(pts,d)=>offset(pts,-d);// land is to the right of the shore's travel direction for these lists

// ---------- the hills ----------
// Heights in world units over map coords. Granite domes rise straight out of the city, the way Rio's do.
const RIDGE=[[-160,70],[60,120],[260,190],[440,250],[620,300],[770,330],[870,405],[940,460],[1000,492]];
const SPUR=[[250,200],[200,330],[150,450],[100,560],[50,660]];// down to Gávea and São Conrado
const COPA_RIDGE=[[860,820],[960,800],[1100,786],[1250,778],[1400,776],[1520,782],[1600,792]];
function rawHeight(m){
 let h=0;
 // the Tijuca massif and its spur
 const dr=lineDist(m,RIDGE),ds=lineDist(m,SPUR);
 const along=clamp((m.x+160)/1150,0,1);
 const rh=105*(1-smooth(.6,1,along))+30+22*Math.sin(m.x/53)*Math.cos(m.y/41);
 h=Math.max(h,rh*Math.exp(-(((dr/78))**2)));
 h=Math.max(h,(95-0.12*Math.max(0,m.y-300))*Math.exp(-(((ds/58))**2)));
 // Corcovado: a sharp horn
 {const r=Math.hypot((m.x-770)/1,(m.y-330)/1.1);h=Math.max(h,230*Math.exp(-((r/62)**1.4)));}
 // Dois Irmãos
 for(const [x,y,H,R] of [[42,872,190,62],[128,848,165,55]]){const r=Math.hypot(m.x-x,(m.y-y)*1.15)/R;h=Math.max(h,H*Math.exp(-(r**1.6)));}
 // the hills behind Copacabana, Cantagalo by the Lagoa
 {const d=lineDist(m,COPA_RIDGE);const H=66+18*Math.sin(m.x/60)+10*Math.sin(m.x/23);h=Math.max(h,H*Math.exp(-(((d/34))**2)));}
 {const r=Math.hypot(m.x-806,(m.y-862)*1.2)/50;h=Math.max(h,92*Math.exp(-(r**1.8)));}
 // Urca and Sugarloaf: bald bullets
 {const r=Math.hypot(m.x-1716,(m.y-820)*1.1)/78;if(r<1)h=Math.max(h,92*Math.pow(1-r*r,1.1)*(1+.08*Math.sin(m.x/9)));}
 {const r=Math.hypot((m.x-1852)/1,(m.y-930)*1.15)/60;if(r<1)h=Math.max(h,190*Math.pow(1-r*r,.62));if(r<1.5)h=Math.max(h,34*(1-r/1.5)**1.2);}
 // Niterói's low hills across the bay
 if(inPoly(m,NITEROI)){const r=Math.max(0,m.x-2060)/1;h=Math.max(h,Math.min(90,r*.5)*(.6+.4*Math.sin(m.y/40)));}
 // the islands
 for(const i of ISLANDS){const r=Math.hypot(m.x-i.x,m.y-i.y)/i.r;if(r<1)h=Math.max(h,(i.y>1000?i.r*1.6:3)*Math.pow(1-r*r,.6));}
 if(!isLand(m))return Math.min(h,0)||0;
 // pads where landmarks sit on slopes
 for(const p of PADS){const d=Math.hypot(m.x-p.x,m.y-p.y);if(d<p.r+30){const t=smooth(p.r,p.r+30,d);h=p.h*(1-t)+h*t;}}
 return h;
}
const PADS=[];// filled before the terrain is built
// heights cached on a 2-unit grid (built once the pads are known), bilinear in between
const HG={x0:-300,y0:-560,step:2,nx:1400,ny:1000};let HGRID=null;
function hillHeight(m){
 if(!HGRID){HGRID=new Float32Array(HG.nx*HG.ny);for(let j=0;j<HG.ny;j++)for(let i=0;i<HG.nx;i++)HGRID[j*HG.nx+i]=rawHeight({x:HG.x0+i*HG.step,y:HG.y0+j*HG.step});}
 const fx=(m.x-HG.x0)/HG.step,fy=(m.y-HG.y0)/HG.step;if(fx<0||fy<0||fx>=HG.nx-1||fy>=HG.ny-1)return rawHeight(m);
 const i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,k=j*HG.nx+i;
 return (HGRID[k]*(1-u)+HGRID[k+1]*u)*(1-v)+(HGRID[k+HG.nx]*(1-u)+HGRID[k+HG.nx+1]*u)*v;
}
const isHill=(m,th=3)=>hillHeight(m)>th;
const GRANITE=m=>Math.hypot(m.x-1852,(m.y-930)*1.15)<58;

// ---------- three setup ----------
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setPixelRatio(1);renderer.setSize(MW*SCALE,MH*SCALE);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=NIGHT?1.0:1.04;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(NIGHT?'#0a1430':'#9ad4ea');
const pmrem=new THREE.PMREMGenerator(renderer);
const ENV=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const hemi=new THREE.HemisphereLight(NIGHT?'#4a5f9e':'#c8e0ff',NIGHT?'#1a1630':'#d6b894',NIGHT?0.55:0.66);scene.add(hemi);
const sun=new THREE.DirectionalLight(NIGHT?'#9fb6ff':'#fff1d8',NIGHT?0.5:3.0);
sun.position.set(-1300,2100,900);
sun.castShadow=true;sun.shadow.mapSize.set(+(Q.get('sm')||4096),+(Q.get('sm')||4096));
{const s=sun.shadow.camera;const half=Math.max(WB.x1-WB.x0,WB.z1-WB.z0)*0.6;s.left=-half;s.right=half;s.top=half;s.bottom=-half;s.near=10;s.far=8000;}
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
   if(lit){g.fillStyle='#000';g.fillRect(x,y,s,s);const on=rnd()<(kind==='favela'?.55:.42);if(on){g.fillStyle=pick(kind==='favela'?['#ffcf7a','#ffe0a0','#ffb85c','#fff0c8']:['#ffd88a','#ffe9b5','#fff1cf','#ffc670','#cfe4ff']);if(kind==='glass')g.fillRect(x+2,y+6,s-4,s-12);else if(kind==='balcony')g.fillRect(x+s*.12,y+s*.18,s*.76,s*.5);else g.fillRect(x+s*.25,y+s*.25,s*.5,s*.5);}continue;}
   if(kind==='glass'){
    const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#c4e6f3');gr.addColorStop(.55,'#5f9bc2');gr.addColorStop(1,'#3d6f99');
    g.fillStyle=gr;g.fillRect(x,y,s,s);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x,y,s,3);g.fillRect(x,y,2,s);g.fillStyle='rgba(20,40,60,.25)';g.fillRect(x,y+s-6,s,6);
   }else if(kind==='balcony'){// Copacabana's apartment slabs: deep balconies and dark glass
    g.fillStyle='#f6f2ea';g.fillRect(x,y,s,s);
    g.fillStyle='#5a7488';g.fillRect(x+s*.1,y+s*.16,s*.8,s*.56);
    g.fillStyle='rgba(255,255,255,.85)';g.fillRect(x,y+s*.72,s,s*.12);// balcony slab
    g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x,y+s*.84,s,s*.05);
    g.fillStyle='rgba(255,255,255,.6)';g.fillRect(x+s*.1,y+s*.62,s*.8,s*.04);// railing
   }else if(kind==='favela'){
    g.fillStyle='#f2ece4';g.fillRect(x,y,s,s);
    g.fillStyle='rgba(0,0,0,.08)';g.fillRect(x,y+s*.9,s,s*.1);
    if(rnd()<.75){g.fillStyle=pick(['#3e4c5c','#4a3a32','#2e3f4f']);g.fillRect(x+s*.28,y+s*.25,s*.44,s*.42);}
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
const KINDS=['plain','glass','balcony','favela'];
const TEX={},TEXLIT={};for(const k of KINDS){TEX[k]=windowTex(k);if(NIGHT)TEXLIT[k]=windowTex(k,true);}
const MATS={};
function wallMat(kind,color){
 const k=kind+color;if(MATS[k])return MATS[k];
 const glass=kind==='glass';
 const m=new THREE.MeshStandardMaterial({map:TEX[kind],color:new THREE.Color(color),roughness:glass?.25:.85,metalness:glass?.35:0});if(glass){m.envMap=ENV;m.envMapIntensity=NIGHT?.05:.25;}
 if(NIGHT){m.emissive=new THREE.Color('#ffffff');m.emissiveMap=TEXLIT[kind];m.emissiveIntensity=glass?.75:kind==='favela'?1.1:.9;}
 return MATS[k]=m;
}
function flatMat(color,o={}){const k='f'+color+JSON.stringify(o);if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.85,...o});}
function glow(color,i=2){const k='g'+color+i;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?i*1.6:i*.45,roughness:.5});}
const lamp=(color,day=.15,night=3)=>{const k='l'+color+day+night;if(MATS[k])return MATS[k];return MATS[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(color),emissive:new THREE.Color(color),emissiveIntensity:NIGHT?night:day,roughness:.5});};

// ---------- geometry buckets (merged at the end) ----------
const buckets=new Map();
function bucket(mat){let b=buckets.get(mat);if(!b){b={mat,pos:[],nor:[],uv:[]};buckets.set(mat,b);}return b;}
function quad(b,p0,p1,p2,p3,n,u,v){b.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++)b.nor.push(...n);b.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);}
// oriented box: local x along (cos ry, -sin ry), walls get window modules, the top gets the roof material
function obox(wall,roof,cx,y0,cz,w,h,d,ry=0,mw=5,mh=4.4){
 const c=Math.cos(ry),s=Math.sin(ry),W=bucket(wall),R=bucket(roof||wall),y1=y0+h;
 const P=(lx,lz,y)=>[cx+lx*c+lz*s,y,cz-lx*s+lz*c];const N=(nx,nz)=>[nx*c+nz*s,0,-nx*s+nz*c];
 const U=a=>a/mw/TILE,V=a=>a/mh/TILE,hw=w/2,hd=d/2;
 quad(W,P(-hw,hd,y0),P(hw,hd,y0),P(hw,hd,y1),P(-hw,hd,y1),N(0,1),U(w),V(h));
 quad(W,P(hw,hd,y0),P(hw,-hd,y0),P(hw,-hd,y1),P(hw,hd,y1),N(1,0),U(d),V(h));
 quad(W,P(hw,-hd,y0),P(-hw,-hd,y0),P(-hw,-hd,y1),P(hw,-hd,y1),N(0,-1),U(w),V(h));
 quad(W,P(-hw,-hd,y0),P(-hw,hd,y0),P(-hw,hd,y1),P(-hw,-hd,y1),N(-1,0),U(d),V(h));
 quad(R,P(-hw,hd,y1),P(hw,hd,y1),P(hw,-hd,y1),P(-hw,-hd,y1),[0,1,0],1,1);
}
const box=(wall,roof,cx,y0,cz,w,h,d,mw,mh)=>obox(wall,roof,cx,y0,cz,w,h,d,0,mw,mh);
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
 boxg:new THREE.BoxGeometry(1,1,1),
};
// a thin rod between two world points (cables, masts)
function rod(mat,a,b,r=.3){const d=new THREE.Vector3().subVectors(b,a),L=d.length();const g=new THREE.CylinderGeometry(r,r,L,5);const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());addGeo(mat,g,new THREE.Matrix4().compose(a.clone().addScaledVector(d,.5),q,new THREE.Vector3(1,1,1)));}

// ---------- landmarks ----------
const LANDMARKS={};const plots=[];
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;};
const bx=(g,mat,x,y,z,w,h,d,ry=0)=>{g.add(mesh(GEO.boxg,mat,x,y+h/2,z,w,h,d,ry));};
let FONT=null;
function text(g,str,size,mat,x,y,z,ry=0,depth=1.5,maxW=0){const geo=new TextGeometry(str,{font:FONT,size,depth,curveSegments:4,bevelEnabled:false});geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.max.x+bb.min.x)/2,0,0);if(maxW&&bb.max.x-bb.min.x>maxW){const k=maxW/(bb.max.x-bb.min.x);geo.scale(k,k,1);geo.translate(0,size*(1-k)/2,0);}const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;}
function columns(g,mat,x0,x1,z,y,h,n,r=1.6){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);g.add(mesh(GEO.cyl,mat,x,y+h/2,z,r,h,r));}}
function boxWin(g,kind,color,roofCol,x,y,z,w,h,d){const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.attributes.uv;
 const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/5/TILE,uv.getY(i)*dims[f][1]/4.4/TILE);}
 const wm=wallMat(kind,color),rm=flatMat(roofCol);const o=new THREE.Mesh(geo,[wm,wm,rm,rm,wm,wm]);o.position.set(x,y+h/2,z);g.add(o);return o;}
// opts: s scale, ry rotation, surface paint, y base height (on a hill pad), hx/hz plot half-sizes in local units
function landmark(id,hx,hz,build,opts={}){
 const m=PLACES[id],w=m2w(m[0],m[1]);
 const S=opts.s||1.5;const grp=new THREE.Group();build(grp);grp.scale.setScalar(S);grp.position.set(w.x,opts.y||0,w.z);if(opts.ry)grp.rotation.y=opts.ry;
 grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 scene.add(grp);
 const c=Math.cos(opts.ry||0),s=Math.sin(opts.ry||0),ex=Math.abs(hx*S*c)+Math.abs(hz*S*s),ez=Math.abs(hx*S*s)+Math.abs(hz*S*c);
 const plot={x0:w.x-ex,x1:w.x+ex,z0:w.z-ez,z1:w.z+ez,id,surface:opts.surface,ry:opts.ry||0,hx:hx*S,hz:hz*S,cx:w.x,cz:w.z,hill:!!opts.y};
 plots.push(plot);LANDMARKS[id]={grp,plot,w};
}
const WHITE=flatMat('#f6f2ea'),STONE=flatMat('#e9e0cf'),GOLD=flatMat('#f0c04e',{metalness:.25,roughness:.35}),DARK=flatMat('#3a3446'),GLASSD=flatMat('#4b7396',{roughness:.2,metalness:.4}),CONCRETE=flatMat('#cfc9bf');
const crowd=(g,n,fn,y=2,r=1)=>{const im=new THREE.InstancedMesh(new THREE.SphereGeometry(r,6,4),new THREE.MeshStandardMaterial({roughness:.8}),n),mm=new THREE.Matrix4(),c=new THREE.Color();
 for(let i=0;i<n;i++){const [x,yy,z]=fn(i);mm.makeTranslation(x,yy??y,z);im.setMatrixAt(i,mm);im.setColorAt(i,c.set(pick(['#ffffff','#ff7ab6','#ffd56b','#7fd4e8','#3fbf6a','#f4f4f4','#ffe14d','#2f8ce0'])));}g.add(im);};

// The stadium: a concrete oval ringed by ramps, under a floating white roof ring. Concert set up on the pitch.
function buildStadium(g){
 const SX=1.32;
 const bowl=new THREE.LatheGeometry([new THREE.Vector2(58,0),new THREE.Vector2(58,3),new THREE.Vector2(70,9),new THREE.Vector2(92,24),new THREE.Vector2(98,27),new THREE.Vector2(98,0)],72);
 g.add(mesh(bowl,flatMat('#dcd6cc'),0,0,0,SX,1,1));
 const seats=new THREE.LatheGeometry([new THREE.Vector2(61,3.2),new THREE.Vector2(70,9.4),new THREE.Vector2(91,23.6)],72);
 // seat rings in blue, yellow and white sections
 const seatTex=canvasTex(512,64,(c,w,h)=>{const cols=['#2a62c9','#2a62c9','#f2c230','#f6f6f6','#2a62c9','#f2c230'];for(let i=0;i<24;i++){c.fillStyle=cols[i%cols.length];c.fillRect(i*w/24,0,w/24+1,h);}c.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<h;y+=6)c.fillRect(0,y,w,1.5);},true);
 g.add(mesh(seats,new THREE.MeshStandardMaterial({map:seatTex,roughness:.8,side:THREE.DoubleSide}),0,.4,0,SX,1,1));
 // outer ribbed wall with ramps
 const outer=new THREE.CylinderGeometry(104,106,22,72,1,true);g.add(mesh(outer,flatMat('#cdc6ba',{side:THREE.DoubleSide}),0,11,0,SX,1,1));
 for(let i=0;i<60;i++){const a=i/60*Math.PI*2;g.add(mesh(GEO.boxg,flatMat('#e8e3da'),Math.cos(a)*107*SX,13,Math.sin(a)*107,2.4,26,5,-a+Math.PI/2));}
 for(const a of [.6,2.1,3.7,5.2]){bx(g,CONCRETE,Math.cos(a)*118*SX,0,Math.sin(a)*118,16,12,16,-a);}
 // the floating roof ring
 const roof=new THREE.RingGeometry(78,106,72,1);roof.rotateX(-Math.PI/2);
 const rp=roof.attributes.position;for(let i=0;i<rp.count;i++){const r=Math.hypot(rp.getX(i),rp.getZ(i));rp.setY(i,27+(r-78)*.22);}roof.computeVertexNormals();
 g.add(mesh(roof,new THREE.MeshStandardMaterial({color:'#fbfbf8',roughness:.5,side:THREE.DoubleSide,transparent:true,opacity:.96}),0,6,0,SX,1,1));
 const lip=new THREE.Mesh(new THREE.TorusGeometry(78,1.3,6,72),glow('#ffffff',.6));lip.rotation.x=Math.PI/2;lip.scale.set(SX,1,1);lip.position.y=33;g.add(lip);
 // pitch with stage and crowd
 const pitchTex=canvasTex(256,256,(c,w,h)=>{for(let i=0;i<10;i++){c.fillStyle=i%2?'#3f9a46':'#47a84f';c.fillRect(i*w/10,0,w/10+1,h);}},false);
 g.add(mesh(new THREE.CylinderGeometry(58,58,1,72),new THREE.MeshStandardMaterial({map:pitchTex,roughness:.9}),0,.6,0,SX,1,1));
 crowd(g,1100,()=>{let x,z;do{x=rr(-62,52);z=rr(-50,50);}while((x/68)**2+(z/54)**2>1);return [x,2,z];});
 bx(g,DARK,-58,0,0,20,5,54);bx(g,flatMat('#2a2433'),-70,5,0,4,24,58);
 bx(g,glow('#ff4fb0',2.2),-67.8,9,-17,.6,14,19);bx(g,glow('#3fbf6a',2.2),-67.8,9,17,.6,14,19);bx(g,glow('#ffd23f',2),-67.8,12,0,.6,10,12);
 bx(g,flatMat('#cfd3da',{metalness:.5,roughness:.4}),-56,28,0,22,1.4,58);
}
// The Sambadrome: the parade runway between long grandstands, Niemeyer's arch at the end, a school's floats mid-parade.
function buildSambadrome(g){
 const L=300;
 // runway with confetti
 const run=canvasTex(1024,128,(c,w,h)=>{c.fillStyle='#bdb4a6';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(0,4,w,2);c.fillRect(0,h-6,w,2);for(let i=0;i<2600;i++){c.fillStyle=pick(['#ff4fb0','#ffd23f','#3fbf6a','#2f8ce0','#ffffff','#ff7a2f']);c.fillRect(rnd()*w,8+rnd()*(h-16),2,2);}},false);
 g.add(mesh(new THREE.PlaneGeometry(L,26).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:run,roughness:.9}),0,.25,0));
 // grandstands, stepped, split into sectors
 const standCol=['#e9e3d8','#e2dacb'];
 for(const side of [-1,1]){
  for(let k=0;k<6;k++){const x=-L/2+18+k*(L-36)/6+((L-36)/12);const w=(L-36)/6-6;
   for(let t=0;t<6;t++)bx(g,flatMat(standCol[t%2]),x,0,side*(16+t*4.6),w,4+t*3.6,4.6);
   bx(g,flatMat('#f2eee6'),x,25.6,side*42,w,1.6,10);// canopy
   for(const dx of [-w/2+2,w/2-2])bx(g,CONCRETE,x+dx,0,side*44,1.6,26,1.6);
   crowd(g,140,()=>{const t=Math.floor(rnd()*6);return [x+rr(-w/2+1,w/2-1),4+t*3.6+1,side*(16+t*4.6)+rr(-1.6,1.6)];},0,.75);
  }
 }
 // the arch at the far end (an M, white concrete)
 const arch=new THREE.Shape();arch.moveTo(-34,0);arch.lineTo(-30,0);arch.quadraticCurveTo(-15,34,0,10);arch.quadraticCurveTo(15,34,30,0);arch.lineTo(34,0);arch.quadraticCurveTo(15,46,0,18);arch.quadraticCurveTo(-15,46,-34,0);
 const ag=new THREE.ExtrudeGeometry(arch,{depth:4,bevelEnabled:false});ag.rotateY(Math.PI/2);g.add(mesh(ag,WHITE,L/2+14,0,0,1,1.2,1.2));
 // floats: big sculptures in carnival colors, the pageant along the runway
 const floatAt=(x,draw)=>{const f=new THREE.Group();f.position.set(x,0,0);bx(f,flatMat('#7a2fd6'),0,0,0,30,4,16);bx(f,GOLD,0,4,0,31,1,17);draw(f);g.add(f);};
 floatAt(-90,f=>{// a crown
  f.add(mesh(new THREE.CylinderGeometry(9,7,8,16,1,true),new THREE.MeshStandardMaterial({color:'#f0c04e',metalness:.4,roughness:.3,side:THREE.DoubleSide}),0,9,0));for(let i=0;i<8;i++){const a=i/8*Math.PI*2;f.add(mesh(GEO.sphere,glow('#ff4fb0',1.2),Math.cos(a)*9,14.5,Math.sin(a)*9,1.2,1.2,1.2));}
  f.add(mesh(GEO.sphere,glow('#ff3b6b',1),0,8,0,4,4,4));});
 floatAt(-20,f=>{// a peacock fan of feathers
  for(let i=0;i<13;i++){const a=-1.2+i*.2;const fe=mesh(new THREE.CylinderGeometry(2.6,.4,22,6),glow(['#3fbf6a','#2f8ce0','#ffd23f','#ff4fb0'][i%4],.9),Math.sin(a)*10,16,0);fe.rotation.z=-a;f.add(fe);}
  f.add(mesh(GEO.sphere,flatMat('#2f6ad6'),0,9,0,4,6,4));});
 floatAt(50,f=>{// a giant mask
  f.add(mesh(GEO.sphere,flatMat('#f6f2ea'),0,13,0,8,10,3));f.add(mesh(GEO.sphere,DARK,-3.2,15,2.4,1.6,1,.6));f.add(mesh(GEO.sphere,DARK,3.2,15,2.4,1.6,1,.6));
  for(let i=0;i<7;i++){const a=-.9+i*.3;const fe=mesh(new THREE.CylinderGeometry(1.8,.3,14,5),glow(['#ff7a2f','#ffd23f','#ff4fb0'][i%3],1),Math.sin(a)*9,24,-1);fe.rotation.z=-a;f.add(fe);}});
 floatAt(115,f=>{f.add(mesh(new THREE.TorusKnotGeometry(6,1.6,64,8),glow('#ffd23f',.9),0,14,0));});
 // dancers between the floats
 crowd(g,220,()=>[rr(-L/2+10,L/2-10),1.6,rr(-11,11)],1.6,.9);
 // floodlight masts
 for(let i=0;i<7;i++){const x=-L/2+10+i*(L-20)/6;for(const s of [-1,1]){g.add(mesh(GEO.cyl8,CONCRETE,x,22,s*50,.8,44,.8));bx(g,lamp('#fffbe8',.3,4),x,42,s*48,8,3,2);}}
}
// Peach Records: the label's tower, the same brand as in Poppywood (the peach is its logo).
function buildPeach(g){
 const s=new THREE.Shape();const R=8,W=24;s.moveTo(-W+R,-W);s.lineTo(W-R,-W);s.quadraticCurveTo(W,-W,W,-W+R);s.lineTo(W,W-R);s.quadraticCurveTo(W,W,W-R,W);s.lineTo(-W+R,W);s.quadraticCurveTo(-W,W,-W,W-R);s.lineTo(-W,-W+R);s.quadraticCurveTo(-W,-W,-W+R,-W);
 boxWin(g,'glass','#ffd9c9','#e9d6cc',0,0,0,86,16,74);
 bx(g,flatMat('#e2558f'),0,16,0,88,1.5,76);
 const body=new THREE.ExtrudeGeometry(s,{depth:140,bevelEnabled:false,curveSegments:6});body.rotateX(-Math.PI/2);
 const uv=body.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5/TILE,uv.getY(i)/4.4/TILE);
 const t=new THREE.Mesh(body,[flatMat('#f1d6ca'),wallMat('glass','#ffe0d2')]);t.position.y=17.5;g.add(t);
 for(let i=1;i<=5;i++)bx(g,flatMat('#fbe9df'),0,17.5+i*23,0,50,1.4,50);
 bx(g,flatMat('#f1d6ca'),0,157,0,40,6,40);
 const peach=new THREE.Mesh(GEO.sphere,new THREE.MeshStandardMaterial({color:'#ff9a6b',roughness:.45,emissive:new THREE.Color('#ff7a4a'),emissiveIntensity:NIGHT?.8:.12}));peach.position.set(0,176,0);peach.scale.set(14,13,14);g.add(peach);
 const leaf=new THREE.Mesh(GEO.sphere,flatMat('#4f9a3c'));leaf.position.set(6,190,0);leaf.scale.set(8,2,4);leaf.rotation.z=.5;g.add(leaf);
 g.add(mesh(GEO.cyl8,flatMat('#6b4a2a'),1,188,0,.9,5,.9));
 text(g,'UNIVERSAL RECORDS',6,glow('#ff5f9e',2),0,6,37.5,0,.8,71);
}
// The courthouse: an old palace of the imperial capital, columns and a green copper dome.
function buildCourt(g){
 bx(g,STONE,0,0,0,96,5,72);
 for(let i=0;i<3;i++)bx(g,STONE,0,0,38+i*3,50-i*3,5-i*1.6,3);
 boxWin(g,'plain','#efe0c4','#d7cbb3',0,5,-6,90,24,52);
 for(const x of [-40,40])boxWin(g,'plain','#efe0c4','#d7cbb3',x,5,-6,16,30,56);
 columns(g,WHITE,-24,24,24,5,20,8,1.6);
 bx(g,STONE,0,25,23,58,3,8);g.add(mesh(GEO.gable,STONE,0,28,23,58,12,8));
 g.add(mesh(new THREE.CylinderGeometry(15,15,10,32),STONE,0,34,-8));
 g.add(mesh(GEO.dome,flatMat('#6fa592',{roughness:.5,metalness:.2}),0,39,-8,16,14,16));
 g.add(mesh(new THREE.CylinderGeometry(3,3,6,12),STONE,0,55,-8));g.add(mesh(GEO.dome,flatMat('#6fa592'),0,58,-8,3,3,3));
 for(const x of [-40,40])g.add(mesh(GEO.dome,flatMat('#6fa592'),x,35,-6,7,6,7));
 g.add(mesh(GEO.cyl8,WHITE,-30,20,34,.5,40,.5));bx(g,flatMat('#1f8a4c'),-26,34,34,8,5,.4);bx(g,flatMat('#f2c230'),-26,35.5,34.3,4,2,.2);
}
function buildPolice(g){
 boxWin(g,'plain','#f7f8fb','#c9cfd8',0,0,-6,80,24,50);
 bx(g,flatMat('#3557a8'),0,10,19.5,81,4,1);bx(g,flatMat('#3557a8'),40.2,10,-6,1,4,50);
 boxWin(g,'glass','#cfe0f2','#c9cfd8',-26,0,22,26,12,10);
 const pad=canvasTex(256,256,(c,w)=>{c.fillStyle='#3c4250';c.fillRect(0,0,w,w);c.strokeStyle='#f4d34a';c.lineWidth=10;c.beginPath();c.arc(w/2,w/2,w*.4,0,7);c.stroke();c.fillStyle='#fff';c.font='bold 150px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('H',w/2,w/2+8);},false);
 g.add(mesh(new THREE.CylinderGeometry(16,16,1,32),new THREE.MeshStandardMaterial({map:pad,roughness:.8}),10,24.6,-8));
 text(g,'POLICE',6,flatMat('#3557a8'),18,13.5,19.6,0,.6);
 for(let i=0;i<5;i++){const x=-34+i*13,z=40;bx(g,flatMat('#f8f8fb'),x,0,z,6,3.4,11);bx(g,flatMat('#1d2333'),x,3.4,z+1,5.4,2.2,6);bx(g,glow(i%2?'#ff3b3b':'#3b7bff',3),x,5.6,z+1,4.6,.8,1.4);}
}
// Velour in Lapa: a colonial townhouse in neon, under the white arches with the yellow tram on top.
function buildClub(g){
 boxWin(g,'plain','#4f2f6e','#3a234f',0,0,0,70,20,50);
 bx(g,flatMat('#2a1d38'),0,20,0,72,2,52);
 for(let i=0;i<7;i++)bx(g,flatMat('#f6f2ea'),-30+i*10,6,25.4,6,10,.6);// tall colonial shutters
 const neon=glow('#ff3fd0',3),neon2=glow('#4fe3ff',3);
 bx(g,neon,0,19,25.6,70,1,.6);bx(g,neon,35.6,19,0,.6,1,50);bx(g,neon2,0,2.5,25.6,70,.6,.6);
 text(g,'ARCOS',8,neon,0,9.5,26,0,1.2);
 bx(g,flatMat('#b3123f'),0,0,38,12,.4,24);
 for(let i=0;i<6;i++){g.add(mesh(GEO.cyl8,GOLD,-8,1.8,28+i*4,.4,3.6,.4));g.add(mesh(GEO.cyl8,GOLD,8,1.8,28+i*4,.4,3.6,.4));}
 bx(g,flatMat('#7fd4e8',{roughness:.1}),-16,22,-8,20,.8,14);
 for(let i=0;i<4;i++)g.add(mesh(GEO.cyl8,lamp('#ffd56b',.2,2),12+i*5,23,-12,1.2,1.2,1.2));
 // the arches: two tiers, white, running behind the club
 const ag=new THREE.Group();ag.position.set(-6,0,-52);
 const arches=(n,w,h,y,d)=>{const sh=new THREE.Shape();const L=n*w;sh.moveTo(-L/2,0);sh.lineTo(L/2,0);sh.lineTo(L/2,h);sh.lineTo(-L/2,h);sh.lineTo(-L/2,0);
  for(let i=0;i<n;i++){const cx=-L/2+w*(i+.5),hw=w*.34,top=h*.62;const p=new THREE.Path();p.moveTo(cx-hw,0);p.lineTo(cx-hw,top);p.absarc(cx,top,hw,Math.PI,0,true);p.lineTo(cx+hw,0);p.lineTo(cx-hw,0);sh.holes.push(p);}
  const geo=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:8});geo.translate(0,y,-d/2);ag.add(new THREE.Mesh(geo,flatMat('#f8f5ee')));};
 arches(9,13,20,0,7);arches(18,6.5,13,20,6);
 bx(ag,flatMat('#efe9de'),0,33,0,117,1.4,7.4);
 // the tram
 bx(ag,flatMat('#f2c230'),30,34.4,0,16,5,4.4);bx(ag,flatMat('#c8462e'),30,39.4,0,16.4,.8,4.8);for(let i=0;i<4;i++)bx(ag,GLASSD,24+i*4,36.4,2.25,2.4,2.2,.2);
 g.add(ag);
}
function buildStudio(g){
 boxWin(g,'glass','#d7e6f7','#cfd6e2',0,0,0,84,28,56);
 boxWin(g,'plain','#22304a','#2b3346',22,0,10,40,18,40);
 bx(g,flatMat('#f6f2ea'),-14,28,0,40,10,30);
 const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?7.5:18,a=i*Math.PI/5-Math.PI/2;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:4,bevelEnabled:true,bevelSize:1,bevelThickness:1}),new THREE.MeshStandardMaterial({color:'#ffd24a',metalness:.6,roughness:.25,emissive:new THREE.Color('#ffb81a'),emissiveIntensity:NIGHT?1.4:.2}));
 star.position.set(-14,58,0);g.add(star);g.add(mesh(GEO.cyl8,DARK,-14,43,-1,1,10,1));
 text(g,'ESTUDIO MARE',6,flatMat('#22304a'),-16,30,15.6,0,.8,54.2);
 g.add(mesh(new THREE.SphereGeometry(7,16,8,0,Math.PI*2,0,1.1),WHITE,26,22,8).rotateX(-.9));
}
// The film lot below the forest: sound stages, a scenic town street and the water tower.
function buildBacklot(g){
 const cream=flatMat('#f1e7d2'),roof=flatMat('#cfc4ad');
 [[-48,-30],[0,-30],[48,-30],[-48,26]].forEach(([x,z],i)=>{bx(g,cream,x,0,z,40,22,44);const r=new THREE.Mesh(new THREE.CylinderGeometry(20,20,44,24,1,false,0,Math.PI),roof);r.rotation.z=Math.PI/2;r.rotation.y=Math.PI/2;r.position.set(x,22,z);r.scale.set(1,1,.45);g.add(r);
  text(g,String(i+1),11,flatMat('#1f8a4c'),x,4,z+22.2,0,.5);});
 // a colourful colonial street set
 for(let i=0;i<5;i++){const c=['#f2b8a2','#ffe1a8','#9fd3c7','#f7d9c4','#b8c9f2'][i];bx(g,flatMat(c),8+i*11,0,30,10,12,10);g.add(mesh(GEO.gable,flatMat('#c8664a'),8+i*11,12,30,10.5,5,10.5));}
 for(const [dx,dz] of [[-6,-6],[6,-6],[-6,6],[6,6]])g.add(mesh(GEO.cyl8,flatMat('#8a8f99'),62+dx,18,40+dz,.8,36,.8));
 g.add(mesh(new THREE.CylinderGeometry(12,12,18,24),flatMat('#e8e2d4'),62,44,40));
 g.add(mesh(new THREE.ConeGeometry(13,8,24),flatMat('#1f8a4c'),62,57,40));
 bx(g,cream,-30,0,66,6,16,6);bx(g,cream,30,0,66,6,16,6);bx(g,flatMat('#1f8a4c'),0,16,66,70,6,6);
 text(g,'ESTUDIOS DO RIO',4.2,WHITE,0,16.8,69.2,0,.4,58);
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
// The downtown airport on the bay: a low modernist terminal with a long canopy, and the tower.
function buildAirport(g){
 boxWin(g,'glass','#d2e6f5','#d5d9e0',-36,0,-46,86,12,22);
 bx(g,WHITE,-36,12,-46,94,1.6,30);for(let i=0;i<10;i++)g.add(mesh(GEO.cyl8,WHITE,-78+i*9.4,6,-31.5,.5,12,.5));
 g.add(mesh(GEO.cyl,WHITE,-92,15,-40,3.6,30,3.6));g.add(mesh(new THREE.CylinderGeometry(7,5.4,6,12),GLASSD,-92,33,-40));g.add(mesh(new THREE.CylinderGeometry(8,8,1.4,12),WHITE,-92,36.6,-40));
 for(let i=0;i<2;i++){bx(g,flatMat('#c9ced8'),26+i*24,0,-48,20,8,18);}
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
 // wake
 g.add(mesh(new THREE.PlaneGeometry(40,10).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.25,depthWrite:false}),-54,.2,0));
}
// Home: a modernist house cut into the hillside, a cantilevered pool over the view of the Lagoa and the sea.
function buildHome(g){
 bx(g,flatMat('#cdbfa6'),0,-12,0,104,12,78);// retaining terrace
 bx(g,flatMat('#d9cdb7'),0,0,0,106,1,80);
 boxWin(g,'glass','#e7f1f7','#ece8e0',-8,1,-16,60,12,28);
 boxWin(g,'plain','#fbfaf7','#ece8e0',8,13,-12,66,11,34);
 bx(g,flatMat('#8a6a4a'),8,24,-12,70,1.6,38);
 bx(g,flatMat('#b8a58a'),-6,-10,24,70,11,24);// the pool's cantilever
 bx(g,new THREE.MeshStandardMaterial({color:'#3fc3e6',roughness:.08,metalness:.1,emissive:new THREE.Color('#1aa6d8'),emissiveIntensity:NIGHT?1.2:.12}),-6,1,24,64,.6,18);
 for(let i=0;i<4;i++)bx(g,WHITE,-30+i*8,1,40,3,1,6);
 bx(g,flatMat('#cfc6b4'),46,0,6,12,.8,72);
}

// ---------- trees ----------
const trees=[],palms=[];
function tree(x,z,s=1,y=0,kind='city'){trees.push({x,z,s,y,kind});}
function palm(x,z,s=1,y=0){palms.push({x,z,s,y});}
function addTrees(){
 const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(.3,.4,1,6);
 const cols={city:['#5d9e45','#6fae4c','#4f8f3d','#7cb850','#5a9a52'],forest:['#3f7a37','#4a8a3c','#356e33','#55913f','#2f6630','#5f9a45'],almond:['#7aa84a','#8bb552','#9c7a3a','#b48a42']};
 const crown=new THREE.InstancedMesh(crownG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),trees.length),trunk=new THREE.InstancedMesh(trunkG,flatMat('#6f533a'),trees.length);
 const m=new THREE.Matrix4(),c=new THREE.Color();
 trees.forEach((t,i)=>{const s=t.s*rr(5,7.5);m.compose(new THREE.Vector3(t.x,t.y+s*1.1+2,t.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(s,s*rr(.8,1.05),s));crown.setMatrixAt(i,m);crown.setColorAt(i,c.set(pick(cols[t.kind]||cols.city)).offsetHSL(0,0,rr(-.04,.03)));m.compose(new THREE.Vector3(t.x,t.y+s*.55,t.z),new THREE.Quaternion(),new THREE.Vector3(s*.6,s*1.3,s*.6));trunk.setMatrixAt(i,m);});
 const fronds=[];for(let i=0;i<8;i++){const f=new THREE.ConeGeometry(.9,7.5,4);f.translate(0,3.75,0);f.rotateZ(-1.95);f.rotateY(i*Math.PI*2/8);f.scale(1,.5,1);fronds.push(f.toNonIndexed());}
 const frondG=mergeGeometries(fronds);
 const pc=new THREE.InstancedMesh(frondG,new THREE.MeshStandardMaterial({color:'#4f9a3c',roughness:.8,flatShading:true}),palms.length),pt=new THREE.InstancedMesh(new THREE.CylinderGeometry(.32,.5,1,6),flatMat('#a08360'),palms.length);
 palms.forEach((p,i)=>{const h=p.s*rr(15,21);m.compose(new THREE.Vector3(p.x,p.y+h,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(p.s*1.3,p.s*1.3,p.s*1.3));pc.setMatrixAt(i,m);pc.setColorAt(i,c.set(pick(['#4f9a3c','#5aa844','#468a36'])));m.compose(new THREE.Vector3(p.x,p.y+h/2,p.z),new THREE.Quaternion(),new THREE.Vector3(p.s,h,p.s));pt.setMatrixAt(i,m);});
 for(const o of [crown,trunk,pc,pt]){o.castShadow=o.receiveShadow=true;scene.add(o);}
}

// ---------- the ground painting ----------
const CW=+(Q.get("cw")||6144),cs=CW/Math.max(WB.x1-WB.x0,WB.z1-WB.z0);
const cx=x=>(x-WB.x0)*cs,cz=z=>(z-WB.z0)*cs;
const CH=Math.ceil((WB.z1-WB.z0)*cs);
let groundCanvas,G;
function mapPath(g,pts,close=true){g.beginPath();pts.forEach(([mx,my],i)=>{const w=m2w(mx,my);i?g.lineTo(cx(w.x),cz(w.z)):g.moveTo(cx(w.x),cz(w.z));});if(close)g.closePath();}
function strokeMap(pts,width,color,dash){G.strokeStyle=color;G.lineWidth=width*cs;G.lineCap=dash?'butt':'round';G.lineJoin='round';G.setLineDash(dash?dash.map(d=>d*cs):[]);mapPath(G,pts,false);G.stroke();G.setLineDash([]);}
function fillMap(pts,color){G.fillStyle=color;mapPath(G,pts);G.fill();}
function mapEllipse(p,pad=0,n=64){const pts=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;pts.push([p.x+Math.cos(a)*(p.rx+pad),p.y+Math.sin(a)*(p.ry+pad)]);}return pts;}
function worldPoly(pts,color){G.fillStyle=color;G.beginPath();pts.forEach(([x,z],i)=>i?G.lineTo(cx(x),cz(z)):G.moveTo(cx(x),cz(z)));G.closePath();G.fill();}
function plotPoly(p,pad=0){const c=Math.cos(p.ry),s=Math.sin(p.ry),hx=p.hx+pad,hz=p.hz+pad;return [[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([lx,lz])=>[p.cx+lx*c+lz*s,p.cz-lx*s+lz*c]);}
const PAVE='#ddd6c8',SIDEWALK='#ece6da',ASPHALT='#5b5e68',MARK='#f3d36b',SAND='#f1dcaa';

// ---------- streets ----------
// Every district is a patch: a curved front (a beach or an avenue) swept inland, or a warped grid tilted its own way.
// Streets are its u and v lines; blocks are the cells between them, built up with perimeter buildings along the streets.
const ROADS=[];// painted: {pts,w,kind}
const CARPATHS=[];// for the app's traffic: map-space centrelines of the main roads, both directions
function curvePatch(shore,front,vs,step,opt={}){
 const L=polyLen(shore);
 const us=[0];for(let u=step*.5;u<L-step*.3;u+=step*rr(.85,1.15))us.push(u);us.push(L);
 return {L,us,vs,P:(u,v)=>{const a=along(shore,u);const nx=a.ty,ny=-a.tx;// left normal of travel = inland for our shores
  return [a.x-nx*(front+v),a.y-ny*(front+v)];},...opt};
}
function warpPatch(o,ang,su,sv,nu,nv,poly,amp,opt={}){
 const c=Math.cos(ang),s=Math.sin(ang);
 // centre the grid on the district and size it to cover it, whatever the tilt
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of poly){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 const R=Math.hypot(x1-x0,y1-y0)/2+40;o=[(x0+x1)/2,(y0+y1)/2];nu=Math.ceil(2*R/su);nv=Math.ceil(2*R/sv);
 const us=[],vs=[];for(let i=0;i<=nu;i++)us.push(-R+i*su+(i&&i<nu?rr(-su*.12,su*.12):0));for(let j=0;j<=nv;j++)vs.push(-R+j*sv+(j&&j<nv?rr(-sv*.12,sv*.12):0));
 return {us,vs,poly,P:(u,v)=>{const wx=amp*Math.sin(v/210+o[0]*.01)+amp*.5*Math.sin(u/90+1.3),wy=amp*Math.sin(u/230+o[1]*.01)+amp*.4*Math.cos(v/110);return [o[0]+u*c-v*s+wx,o[1]+u*s+v*c+wy];},...opt};
}
const okGround=(m,pad=3)=>!isWater(m,pad)&&!isHill(m,2.5)&&!inPlot(m,4);
function inPlot(m,pad=0){const w=m2w(m.x,m.y);return plots.some(p=>{const c=Math.cos(p.ry),s=Math.sin(p.ry),dx=w.x-p.cx,dz=w.z-p.cz;const lx=dx*c-dz*s,lz=dx*s+dz*c;return Math.abs(lx)<p.hx+pad&&Math.abs(lz)<p.hz+pad;});}
// split a polyline wherever a test fails; keep runs of at least minLen points
function runs(pts,ok,min=3){const out=[];let cur=[];for(const p of pts){if(ok({x:p[0],y:p[1]}))cur.push(p);else{if(cur.length>=min)out.push(cur);cur=[];}}if(cur.length>=min)out.push(cur);return out;}
function patchStreets(pt,name){
 const inside=m=>!pt.poly||inPoly(m,pt.poly);
 const ok=m=>inside(m)&&okGround(m,2);
 const lines=[];
 pt.vs.forEach((v,j)=>{const pts=[];const u0=pt.us[0],u1=pt.us.at(-1);for(let u=u0;u<=u1;u+=6)pts.push(pt.P(u,v));for(const r of runs(pts,ok))lines.push({pts:r,w:(pt.wideV&&pt.wideV.includes(j))?20:12,kind:'v',j});});
 pt.us.forEach((u,i)=>{const pts=[];const v0=pt.vs[0],v1=pt.vs.at(-1);for(let v=v0;v<=v1;v+=6)pts.push(pt.P(u,v));for(const r of runs(pts,ok))lines.push({pts:r,w:(pt.wideU&&pt.wideU.includes(i))?18:11,kind:'u',i});});
 for(const l of lines)ROADS.push(l);
 pt.lines=lines;
}
function paintRoads(){
 for(const r of ROADS)strokeMap(r.pts,r.w+10,SIDEWALK);
 for(const r of ROADS)strokeMap(r.pts,r.w,r.color||ASPHALT);
 for(const r of ROADS){if(r.w>=17){strokeMap(r.pts,r.median?3:1.2,r.median?'#9cbf74':MARK,r.median?null:null);}else strokeMap(r.pts,.7,'rgba(255,255,255,.55)',[6,8]);}
 // zebra crossings where streets meet: short white bars across each street end
 G.fillStyle='rgba(248,246,240,.9)';
}
// Lots along each block's edges, buildings facing the street.
const placedRects=[];
function landmarkRects(){const rects=[];for(const id in LANDMARKS){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);rects.push(screenRect(b));}return rects;}
function screenRect(b){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const m=w2m(x,y,z);x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);y0=Math.min(y0,m.y);y1=Math.max(y1,m.y);}return {x0,y0,x1,y1,foot:gm((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)};}
let LRECTS=[];
function blocksView(cxw,czw,r,h){const a=w2m(cxw,h,czw),f=gm(cxw,czw);const x0=a.x-r*.9,x1=a.x+r*.9,y0=a.y-4,y1=f.y;
 return LRECTS.some(L=>x1>L.x0-4&&x0<L.x1+4&&y1>L.y0-20&&y0<L.y1&&f.y>L.foot.y);}
function patchBuildings(pt,style){
 const inside=m=>!pt.poly||inPoly(m,pt.poly);
 for(let i=0;i<pt.us.length-1;i++)for(let j=0;j<pt.vs.length-1;j++){
  const u0=pt.us[i],u1=pt.us[i+1],v0=pt.vs[j],v1=pt.vs[j+1];
  const ru=(pt.wideU&&pt.wideU.includes(i)?9:5.5)+5+1.5,ru1=(pt.wideU&&pt.wideU.includes(i+1)?9:5.5)+5+1.5,rv=(pt.wideV&&pt.wideV.includes(j)?10:6)+5+1.5,rv1=(pt.wideV&&pt.wideV.includes(j+1)?10:6)+5+1.5;
  const a0=u0+ru,a1=u1-ru1,b0=v0+rv,b1=v1-rv1;if(a1-a0<8||b1-b0<8)continue;
  const depth=Math.min((b1-b0)/2,style.depth||22);
  // front row along v0 and back row along v1 (facing the other street); corners shared
  for(const [vv0,vv1,face] of [[b0,b0+depth,0],[b1-depth,b1,1]]){
   let u=a0;
   while(u<a1-4){const w=Math.min(a1-u,rr(style.lot[0],style.lot[1]));const uc=u+w/2,vc=(vv0+vv1)/2;
    const p=pt.P(uc,vc),pa=pt.P(uc-w/2,vc),pb=pt.P(uc+w/2,vc),pf=pt.P(uc,vv0),pk=pt.P(uc,vv1);u+=w;
    const m={x:p[0],y:p[1]};if(!inside(m))continue;
    if(!okGround(m,3)||!okGround({x:pa[0],y:pa[1]},2)||!okGround({x:pb[0],y:pb[1]},2)||!okGround({x:pf[0],y:pf[1]},2)||!okGround({x:pk[0],y:pk[1]},2))continue;
    if(!inFrame(m,140))continue;
    const wa=m2w(...pa),wb=m2w(...pb),wf=m2w(...pf),wk=m2w(...pk),wc=m2w(...p);
    const ww=Math.hypot(wb.x-wa.x,wb.z-wa.z),dd=Math.hypot(wk.x-wf.x,wk.z-wf.z),ry=-Math.atan2(wb.z-wa.z,wb.x-wa.x);
    style.build({x:wc.x,z:wc.z,w:Math.max(5,ww-1.2),d:Math.max(5,dd-1.2),ry,row:j,face,m,pt});
   }
  }
  // inner courtyard paving
 }
}
// ---------- building styles ----------
const PALETTE={
 copa:['#f6f1e7','#efe7d6','#f3eadc','#e6e1d8','#f8f4ec','#ede0cc','#e9eef0'],
 ipa:['#f4ede2','#efe5d4','#e8e1d4','#f1e3d3','#e3e6e8'],
 colonial:['#f2b8a2','#ffe1a8','#9fd3c7','#f7d9c4','#b8c9f2','#f4c7d6','#c9e3b0','#f6efe2','#e9a07a'],
 mid:['#efe4d4','#e9d2c2','#d8dde6','#f2e8da','#e3d3e8','#f6dcc8','#d6e6e2'],
 tower:['#cfe4f2','#d9e8f0','#e9e3dc','#e8e2f2','#dde9e3','#c9d6e0'],
 roofFlat:['#d4cfc6','#c9c4bb','#dcd6cc','#bfc6c9','#d9cfc2'],
 tile:['#c8664a','#b8573f','#d07a52','#a85a40'],
};
function roofClutter(c,top,w,d,ry){const n=Math.floor(rr(1,3));for(let i=0;i<n;i++){const s=rr(2.5,5);obox(flatMat('#b9bcc2'),flatMat('#a9adb3'),c.x+rr(-.3,.3)*w*Math.cos(ry),top,c.z+rr(-.3,.3)*d,s,rr(1.5,3.5),s,ry);}
 if(rnd()<.35)addGeo(flatMat('#3f8fd2'),GEO.cyl8,M4(c.x,top+1.4,c.z,0,1.4,2.8,1.4));}
function slab(o,h,kind,col,roofc){let hh=h;let tries=0;while(blocksView(o.x,o.z,Math.max(o.w,o.d),hh)&&tries<5){hh*=.6;tries++;}if(blocksView(o.x,o.z,Math.max(o.w,o.d),hh))hh=Math.min(hh,9);
 obox(wallMat(kind,col),flatMat(roofc||pick(PALETTE.roofFlat)),o.x,0,o.z,o.w,hh,o.d,o.ry);return hh;}
const STYLES={
 // Copacabana: a wall of white apartment slabs along the beach, a little lower inland
 copa:{lot:[16,26],depth:24,build:o=>{const front=o.row===0&&o.face===0;const h=front?rr(44,64):rr(26,46);const col=pick(PALETTE.copa);
  const hh=slab(o,h,rnd()<.8?'balcony':'plain',col);roofClutter(o,hh,o.w,o.d,o.ry);
  if(front&&rnd()<.4)obox(flatMat(pick(['#e2558f','#2f8ce0','#f2c230','#3fa36b','#ff7a2f'])),null,o.x+Math.sin(o.ry)*o.d*.5,4,o.z+Math.cos(o.ry)*o.d*.5,o.w*.8,.7,2.6,o.ry);}},
 ipa:{lot:[14,24],depth:22,build:o=>{const front=o.row===0&&o.face===0;const h=front?rr(30,46):rr(16,34);const hh=slab(o,h,rnd()<.6?'balcony':'plain',pick(PALETTE.ipa));roofClutter(o,hh,o.w,o.d,o.ry);
  if(rnd()<.12)tree(o.x+rr(-4,4),o.z+rr(-4,4),rr(.6,.8));}},
 // Centro: glass and stone towers, old low palaces between them
 centro:{lot:[20,34],depth:26,build:o=>{const r=rnd();if(r<.22){// colonial two-storey
   const hh=slab(o,rr(9,14),'plain',pick(PALETTE.colonial));addGeo(flatMat(pick(PALETTE.tile)),GEO.hip,M4(o.x,hh,o.z,o.ry,o.w*.95,rr(3,5),o.d*.95));return;}
  const tall=rnd()<.6;let h=tall?rr(70,170):rr(30,60);const kind=tall&&rnd()<.75?'glass':'plain';const col=pick(kind==='glass'?PALETTE.tower:PALETTE.mid);
  const bw=o.w*.92,bd=o.d*.92;const hh=slab({...o,w:bw,d:bd},h,kind,col);
  if(hh>60&&rnd()<.6){const hh2=rr(14,30);obox(wallMat(kind,col),flatMat(pick(PALETTE.roofFlat)),o.x,hh,o.z,bw*.7,hh2,bd*.7,o.ry);if(rnd()<.4)addGeo(flatMat('#d8dde4',{metalness:.6,roughness:.3}),GEO.cyl8,M4(o.x,hh+hh2+10,o.z,0,.7,20,.7));}
  else roofClutter(o,hh,bw,bd,o.ry);}},
 // Lapa, Glória and Santa Teresa: colourful colonial rows with tile roofs, some mid-rise
 lapa:{lot:[10,16],depth:18,build:o=>{if(rnd()<.25){const hh=slab(o,rr(18,34),'plain',pick(PALETTE.mid));roofClutter(o,hh,o.w,o.d,o.ry);return;}
  const hh=slab(o,rr(8,13),'plain',pick(PALETTE.colonial));addGeo(flatMat(pick(PALETTE.tile)),GEO.hip,M4(o.x,hh,o.z,o.ry,o.w*.98,rr(3,5),o.d*.98));}},
 // Botafogo, Humaitá, Tijuca, Gávea: mid-rise apartment blocks and the odd old house
 mid:{lot:[14,24],depth:22,build:o=>{if(rnd()<.18){const hh=slab(o,rr(8,12),'plain',pick(PALETTE.colonial));addGeo(flatMat(pick(PALETTE.tile)),GEO.hip,M4(o.x,hh,o.z,o.ry,o.w*.95,rr(3,5),o.d*.95));if(rnd()<.3)tree(o.x,o.z,rr(.7,.9));return;}
  const hh=slab(o,rr(18,44),rnd()<.5?'balcony':'plain',pick(PALETTE.mid));roofClutter(o,hh,o.w,o.d,o.ry);}},
 far:{lot:[16,28],depth:22,build:o=>{const hh=slab(o,rr(10,40),'plain',pick(PALETTE.mid));}},
};

// ---------- favelas ----------
// Houses packed up the slopes: brick and bare concrete, a few painted bright, blue water tanks on the roofs.
const FAVELAS=[
 {poly:[[-40,430],[150,410],[230,470],[200,640],[90,700],[-40,690]],dens:1},// Rocinha
 {poly:[[95,860],[200,880],[215,935],[150,950],[100,920]],dens:1},// Vidigal
 {poly:[[740,810],[880,800],[900,880],[820,930],[740,900]],dens:1},// Cantagalo
 {poly:[[900,790],[1050,775],[1040,840],[930,850]],dens:.9},// Pavão
 {poly:[[1350,770],[1500,770],[1490,830],[1360,830]],dens:.85},// Babilônia
 {poly:[[860,380],[990,430],[1000,500],[900,500],[840,440]],dens:.9},// Santa Marta and Santa Teresa
];
function inFavela(m){return FAVELAS.some(f=>inPoly(m,f.poly));}
const FAVELA_COLS=[['#c27a52',30],['#b86e4a',14],['#d8c6b0',16],['#e9e0d2',12],['#f2c94c',5],['#7fb8d8',5],['#efa3b8',4],['#9fcf8f',3],['#f0a066',4],['#a7d3cf',3]];
function buildFavelas(){
 const tank=flatMat('#2f6ad6',{roughness:.5});let n=0;
 for(const f of FAVELAS){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of f.poly){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  for(let my=y0;my<y1;my+=7.4)for(let mx=x0;mx<x1;mx+=7.8){
   const m={x:mx+rr(-1.5,1.5),y:my+rr(-1.5,1.5)};if(!inPoly(m,f.poly)||rnd()>f.dens*.92)continue;
   const h0=hillHeight(m);if(h0<4||h0>130||isWater(m,2)||inPlot(m,6)||GRANITE(m))continue;
   const w=m2w(m.x,m.y);const fw=rr(6.5,9.5),fd=rr(6.5,9.5),hh=wpick([[3.8,3],[7.4,4],[11,2],[14.6,.6]]);
   // sit on the downhill side so the house steps with the slope
   const lo=Math.min(h0,hillHeight({x:m.x+2.5,y:m.y+2.5}),hillHeight({x:m.x-2.5,y:m.y+2.5}));
   const col=wpick(FAVELA_COLS),ry=rr(-.15,.15)+YAW*.0;
   obox(wallMat('favela',col),flatMat(pick(['#9a9a96','#b0aca4','#8f8a84','#c06a46'])),w.x,lo-2,w.z,fw,hh+(h0-lo)+2,fd,ry,4,3.6);
   if(rnd()<.32)addGeo(tank,GEO.cyl8,M4(w.x+rr(-1.2,1.2),h0+hh+.9,w.z+rr(-1.2,1.2),0,1.1,1.8,1.1));
   if(rnd()<.06)obox(flatMat('#dcd4c4'),null,w.x,h0+hh,w.z,fw*.6,1.2,fd*.6,ry);
   if(NIGHT&&rnd()<.22)LIGHTS.push([w.x+rr(-2,2),h0+hh*.7,w.z+fd/2+.2,'#ffc46a',4]);
   n++;
  }
 }
 return n;
}
const LIGHTS=[];// night glows [x,y,z,color,radius]

// ---------- terrain ----------
let terrainMesh;
function buildTerrain(tex){
 const x0=WB.x0,x1=WB.x1,z0=WB.z0,z1=WB.z1;
 const NX=560,NZ=Math.round(NX*(z1-z0)/(x1-x0));
 const geo=new THREE.PlaneGeometry(x1-x0,z1-z0,NX,NZ);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2);
 const p=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),m=gm(x,z);p.setY(i,hillHeight(m));uv.setXY(i,(x-x0)*cs/CW,1-(z-z0)*cs/CH);}
 geo.computeVertexNormals();
 terrainMesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,roughness:.93}));terrainMesh.receiveShadow=terrainMesh.castShadow=true;scene.add(terrainMesh);
}
// the hills' colours, painted per cell from height and slope, then laid over the city ground
function paintHills(){
 const cell=1.5;// world units per sample
 const NX=Math.ceil((WB.x1-WB.x0)/cell),NZ=Math.ceil((WB.z1-WB.z0)/cell);
 const c=document.createElement('canvas');c.width=NX;c.height=NZ;const g=c.getContext('2d');const img=g.createImageData(NX,NZ);const d=img.data;
 const col=new THREE.Color(),tmp=new THREE.Color();
 const H=new Float32Array(NX*NZ);
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=WB.x0+(i+.5)*cell,z=WB.z0+(j+.5)*cell;H[j*NX+i]=hillHeight(gm(x,z));}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  const h=H[j*NX+i];const k=(j*NX+i)*4;if(h<=.6){d[k+3]=0;continue;}
  const x=WB.x0+(i+.5)*cell,z=WB.z0+(j+.5)*cell,m=gm(x,z);
  const hx=(H[j*NX+Math.min(NX-1,i+1)]-H[j*NX+Math.max(0,i-1)])/(2*cell),hz=(H[Math.min(NZ-1,j+1)*NX+i]-H[Math.max(0,j-1)*NX+i])/(2*cell);
  const slope=Math.hypot(hx,hz);
  const n=Math.sin(x*.21)*Math.cos(z*.17)+Math.sin(x*.067+z*.051)*.8+Math.sin(x*.9+z*1.3)*.25;
  // forest: deep but not neon; granite: warm grey with dark streaks where it's steep
  col.set(n>.5?'#5f8f45':n>-.3?'#6b9a4c':'#7da557').offsetHSL(0,0,(rnd()-.5)*.03);
  const lowland=Math.max(0,1-h/24);col.lerp(tmp.set('#8fa86a'),lowland*.45);
  let rock=smooth(1.1,1.9,slope)*(.6+.4*Math.sin(x*.05+z*.03));
  if(GRANITE(m))rock=Math.max(rock,smooth(.35,.9,slope));
  if(h>120)rock=Math.max(rock,smooth(120,220,h)*.6);
  if(rock>0){tmp.set('#cfc6ba').lerp(new THREE.Color('#aaa197'),.5+.5*Math.sin(x*.03-z*.02));col.lerp(tmp,clamp(rock,0,1));}
  if(inFavela(m)&&h>4)col.lerp(tmp.set('#a98a6c'),.6);
  const edge=smooth(.5,1.4,h);
  d[k]=col.r*255;d[k+1]=col.g*255;d[k+2]=col.b*255;d[k+3]=255*edge;
 }
 g.putImageData(img,0,0);
 G.imageSmoothingEnabled=true;G.drawImage(c,0,0,NX*cell*cs,NZ*cell*cs);
}
function paintWater(){
 // water everywhere that isn't land: ocean deep blue to the south, the bay greener, the Lagoa still
 const g=G;g.save();g.beginPath();g.rect(0,0,CW,CH);for(const P of [MAIN,NITEROI]){P.forEach(([mx,my],i)=>{const w=m2w(mx,my);i?g.lineTo(cx(w.x),cz(w.z)):g.moveTo(cx(w.x),cz(w.z));});g.closePath();}g.clip('evenodd');
 const top=m2w(0,0),bot=m2w(0,1250);
 const gr=g.createLinearGradient(0,cz(top.z),0,cz(bot.z+300));gr.addColorStop(0,'#2e9fbd');gr.addColorStop(.6,'#2386b9');gr.addColorStop(1,'#145a92');
 g.fillStyle=gr;g.fillRect(0,0,CW,CH);
 const bay=m2w(1900,300);const rg=g.createRadialGradient(cx(bay.x),cz(bay.z),0,cx(bay.x),cz(bay.z),900*cs);rg.addColorStop(0,'rgba(60,170,170,.55)');rg.addColorStop(1,'rgba(60,170,170,0)');g.fillStyle=rg;g.fillRect(0,0,CW,CH);
 for(let i=0;i<2600;i++){const mx=rr(-200,2400),my=rr(-200,1500);const w=m2w(mx,my);g.fillStyle=`rgba(255,255,255,${rr(.08,.28)})`;g.fillRect(cx(w.x),cz(w.z),rr(5,16)*cs,1.1*cs);}
 g.restore();
 g.fillStyle='#3a9bb5';mapPath(g,mapEllipse(LAGOA));g.fill();
 g.strokeStyle='#3a9bb5';g.lineWidth=10*cs;g.lineCap='round';mapPath(g,CANAL,false);g.stroke();
 // shallows and surf along the open beaches
 G.save();G.beginPath();// clip to the water
 G.rect(0,0,CW,CH);mapPath(G,MAIN);G.clip('evenodd');
 for(const shore of [COPA_SHORE,IPA_SHORE]){strokeMap(shore,30,'rgba(140,225,230,.45)');strokeMap(shore,10,'rgba(200,245,240,.55)');strokeMap(shore,2.4,'rgba(255,255,255,.95)');
  strokeMap(offset(shore,9).map(([x,y],i)=>[x,y+1.5*Math.sin(i*.7)]),1.6,'rgba(255,255,255,.6)');strokeMap(offset(shore,20).map(([x,y],i)=>[x,y+2*Math.sin(i*.4)]),1.4,'rgba(255,255,255,.35)');}
 strokeMap(MAIN,6,'rgba(150,220,220,.35)');
 G.restore();
}
function paintBeaches(){
 const sandStrip=(shore,w)=>{const inl=inland(shore,w);fillMap([...shore,...inl.slice().reverse()],SAND);
  // wet sand edge
  strokeMap(inland(shore,2),4,'#e2c992');return inl;};
 sandStrip(COPA_SHORE,26);sandStrip(IPA_SHORE,24);sandStrip(BOTA_SHORE,10);
 // Praia Vermelha, between Urca and Sugarloaf
 fillMap(spline([[1690,902],[1726,905],[1752,920],[1730,890],[1700,888]],4,true),SAND);
 // the promenades: Copacabana's black and white waves, Ipanema's too
 for(const [shore,a,b] of [[COPA_SHORE,26,38],[IPA_SHORE,24,34]]){
  const o1=inland(shore,a),o2=inland(shore,b);fillMap([...o1,...o2.slice().reverse()],'#f4f1ea');
  G.save();mapPath(G,[...o1,...o2.slice().reverse()]);G.clip();
  const mid=inland(shore,(a+b)/2),L=polyLen(mid);
  for(const ph of [0,Math.PI]){const pts=[];for(let s=0;s<L;s+=1.2){const p=along(mid,s);const off=Math.sin(s/4.2+ph)*(b-a)*.32;pts.push([p.x+p.ty*off,p.y-p.tx*off]);}strokeMap(pts,1.8,'#2b2b30');}
  G.restore();
 }
}
// ---------- street furniture, beach life ----------
function buildBeachLife(){
 // umbrellas, towels and volleyball nets on the sand
 for(const [shore,w,n] of [[COPA_SHORE,24,260],[IPA_SHORE,22,190]]){
  const L=polyLen(shore);
  for(let i=0;i<n;i++){const s=rr(10,L-10),p=along(shore,s),d=rr(5,w-3);const mx=p.x+p.ty*d,my=p.y-p.tx*d;const wp=m2w(mx,my);if(inPlot({x:mx,y:my},2))continue;
   const col=pick(['#e2558f','#f2c230','#2f8ce0','#ffffff','#3fa36b','#ff7a2f','#ffde4a','#ff4f4f']);
   addGeo(flatMat(col),new THREE.ConeGeometry(3.4,1.4,8),M4(wp.x,4.4,wp.z));addGeo(WHITE,GEO.cyl8,M4(wp.x,2.2,wp.z,0,.18,4.4,.18));
   if(rnd()<.6)addGeo(flatMat(pick(['#ffffff','#7fd4e8','#ffd56b','#ff9ac0'])),GEO.boxg,M4(wp.x+2.4,.15,wp.z+1.6,rnd()*3,1.6,.3,3.8));}
  for(let s=60;s<L-40;s+=rr(140,220)){const p=along(shore,s),d=w*.55;const a=m2w(p.x-p.ty*d,p.y+p.tx*d),b=m2w(p.x-p.ty*d+p.tx*10,p.y+p.tx*d+p.ty*10);for(const q of [a,b])addGeo(WHITE,GEO.cyl8,M4(q.x,2.6,q.z,0,.25,5.2,.25));rod(flatMat('#2b2b30'),new THREE.Vector3(a.x,4.6,a.z),new THREE.Vector3(b.x,4.6,b.z),.12);}
  // lifeguard posts, every so often
  for(let s=50,k=1;s<L-30;s+=rr(170,210),k++){const p=along(shore,s),d=8;const w0=m2w(p.x-p.ty*d,p.y+p.tx*d);const ry=mapDirToRy(p.x,p.y,p.tx,p.ty);
   obox(flatMat('#ff6a2f'),flatMat('#f6f2ea'),w0.x,4.6,w0.z,6,3.4,6,ry);for(const [dx,dz] of [[-2.4,-2.4],[2.4,-2.4],[-2.4,2.4],[2.4,2.4]])addGeo(WHITE,GEO.cyl8,M4(w0.x+dx,2.3,w0.z+dz,0,.25,4.6,.25));}
  // kiosks on the promenade
  for(let s=30;s<L-20;s+=rr(70,100)){const p=along(shore,s),d=w+6;const w0=m2w(p.x-p.ty*d,p.y+p.tx*d);const ry=mapDirToRy(p.x,p.y,p.tx,p.ty);
   obox(flatMat('#2f8a5a'),flatMat('#f6f2ea'),w0.x,0,w0.z,5,3.6,5,ry);addGeo(flatMat('#fbfaf6'),GEO.hip,M4(w0.x,3.6,w0.z,ry,7.5,1.8,7.5));if(NIGHT)LIGHTS.push([w0.x,3,w0.z,'#ffd99a',9]);}
 }
 // palms along the beach avenues
 for(const [shore,d] of [[COPA_SHORE,40],[IPA_SHORE,36]]){const pts=inland(shore,d),L=polyLen(pts);for(let s=8;s<L;s+=rr(20,30)){const p=along(pts,s);const m={x:p.x,y:p.y};if(inPlot(m,2))continue;const w=m2w(p.x,p.y);palm(w.x,w.z,rr(.85,1.05));}}
}

// ---------- the pieces of Rio around the pins ----------
let REDEEMER_TOP=null,CABLE=null;
function buildRedeemer(){
 const mx=770,my=330;const h=hillHeight({x:mx,y:my});const w=m2w(mx,my);
 const g=new THREE.Group();g.position.set(w.x,h-3,w.z);g.rotation.y=YAW;
 const SOAP=new THREE.MeshStandardMaterial({color:'#fbf8f0',roughness:.7,emissive:new THREE.Color('#eef2ff'),emissiveIntensity:NIGHT?.9:0});
 // terrace and chapel base
 g.add(mesh(new THREE.CylinderGeometry(9,12,6,20),flatMat('#b9b1a4'),0,0,0));
 g.add(mesh(new THREE.CylinderGeometry(8,8,1.2,20),flatMat('#ece6da'),0,5.6,0));
 bx(g,STONE,0,6,0,7,10.6,7);
 // the robe: a tapering column with folds, slightly flared at the hem
 const robe=new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(3.6,0),new THREE.Vector2(3.4,4),new THREE.Vector2(2.9,14),new THREE.Vector2(2.8,22),new THREE.Vector2(3.2,25),new THREE.Vector2(2.2,27),new THREE.Vector2(0,27.2)],16);
 g.add(mesh(robe,SOAP,0,16.6,0));
 // arms outstretched, along the camera's right so the cross reads on screen
 const arm=new THREE.CylinderGeometry(1.15,1.5,15,10);arm.rotateZ(Math.PI/2);
 g.add(mesh(arm,SOAP,-8.2,41.2,0));g.add(mesh(arm,SOAP,8.2,41.2,0));
 // sleeves hang a little below the arms
 for(const s of [-1,1]){const sl=new THREE.Mesh(GEO.boxg,SOAP);sl.scale.set(11,2.2,1.2);sl.position.set(s*8.5,39.4,0);g.add(sl);g.add(mesh(GEO.sphere,SOAP,s*16,41.2,0,1.2,1.3,1.1));}
 g.add(mesh(GEO.sphere,SOAP,0,46,0,2,2.3,2));
 g.scale.setScalar(2.8);g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);
 REDEEMER_TOP=[w.x,h-3+47*2.8,w.z];
 if(NIGHT){// floodlit from the terrace
  for(const [dx,dz] of [[14,14],[-14,14],[14,-14],[-14,-14]])LIGHTS.push([w.x+dx,h+4,w.z+dz,'#e8eeff',4]);}
}
// the cable car: valley station by Praia Vermelha, up to Urca, then across to the top of Sugarloaf
function buildCableCar(){
 const st=(mx,my,dy=0)=>{const h=hillHeight({x:mx,y:my});const w=m2w(mx,my);return new THREE.Vector3(w.x,h+dy,w.z);};
 const A=st(1700,884,0),B=st(1712,818,0),C=st(1852,930,0);
 const stat=(p,w,h)=>{box(flatMat('#efe9de'),flatMat('#c8664a'),p.x,p.y-1,p.z,w,h,w*.8);box(GLASSD,flatMat('#d9d2c4'),p.x,p.y+h-1,p.z,w*.8,3,w*.6);};
 stat(A,14,8);stat(B,16,9);stat(C,18,10);
 CABLE=[A,B,C].map(p=>{const m=w2m(p.x,p.y+3,p.z);return [Math.round(m.x),Math.round(m.y)];});
 const cable=flatMat('#2b2b30');
 for(const [a,b] of [[A,B],[B,C]]){for(const off of [-2,2]){const a1=a.clone().add(new THREE.Vector3(off,8,0)),b1=b.clone().add(new THREE.Vector3(off,8,0));rod(cable,a1,b1,.45);}
  // a glass bubble car partway along each span
  for(const t of [.38,.72]){const p=a.clone().lerp(b,t);p.y+=8-Math.sin(t*Math.PI)*4;addGeo(cable,GEO.cyl8,M4(p.x,p.y-1.6,p.z,0,.15,3.2,.15));addGeo(lamp('#f2c230',.1,1.2),new THREE.CapsuleGeometry(3.4,5,4,8).rotateZ(Math.PI/2),M4(p.x,p.y-6.5,p.z,0,1,.9,1));addGeo(GLASSD,GEO.boxg,M4(p.x,p.y-6.2,p.z,0,10,2.2,7));}}
 if(NIGHT){for(const p of [A,B,C])LIGHTS.push([p.x,p.y+6,p.z,'#fff0c4',16]);}
}
function buildCathedral(){// the cone with stained-glass stripes
 const w=m2w(1215,605);const g=new THREE.Group();g.position.set(w.x,0,w.z);
 const cone=new THREE.CylinderGeometry(20,32,52,4,1,false,Math.PI/4);g.add(mesh(cone,flatMat('#bdb4a6'),0,26,0));
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;const st=mesh(GEO.boxg,lamp(['#3f6fd6','#f2c230','#3fbf6a','#e2558f'][i],.25,1.6),Math.cos(a)*18,26,Math.sin(a)*18,4,50,2,-a+Math.PI/2);st.rotation.order='YXZ';g.add(st);}
 g.add(mesh(new THREE.CylinderGeometry(14,14,1.5,4,1,false,Math.PI/4),WHITE,0,52.6,0));
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);
 plots.push({x0:w.x-34,x1:w.x+34,z0:w.z-34,z1:w.z+34,id:'cathedral',surface:'#d9d2c4',ry:0,hx:34,hz:34,cx:w.x,cz:w.z});
}
function buildMuseum(){// the museum on the pier: a long white hall under a spiny cantilevered roof
 const w=m2w(1615,5);const g=new THREE.Group();g.position.set(w.x,0,w.z);g.rotation.y=mapDirToRy(1615,5,0,1)+0;
 bx(g,WHITE,0,0,0,26,6,90);
 const roof=new THREE.Shape();roof.moveTo(-18,0);roof.lineTo(18,0);roof.lineTo(4,4);roof.lineTo(-4,4);
 for(let i=0;i<14;i++){const f=new THREE.Mesh(new THREE.ExtrudeGeometry(roof,{depth:5,bevelEnabled:false}),WHITE);f.position.set(0,7+Math.sin(i/13*Math.PI)*3,-56+i*8);f.rotation.z=(i%2?.18:-.18);g.add(f);}
 bx(g,flatMat('#4aa6c6',{roughness:.1}),0,0,0,40,.4,110);
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);
}
function buildFort(){// Copacabana's fort on the rocks at the end of the beach
 const w=m2w(858,1022);box(flatMat('#cbbfa8'),flatMat('#b8ab92'),w.x,0,w.z,44,6,30);box(flatMat('#d8cdb6'),flatMat('#b8ab92'),w.x-4,6,w.z-3,22,5,16);
 addGeo(flatMat('#5a5650'),GEO.dome,M4(w.x+10,6,w.z+6,0,5,3,5));
 // the fishermen's jetty at Posto 6, and their boats
 const j=m2w(895,1000);box(flatMat('#b98d5e'),null,j.x+4,.2,j.z+16,4,1,30);
 for(let i=0;i<6;i++){const b=m2w(910+i*9,1010+rr(-3,6));addGeo(flatMat(pick(['#f6f2ea','#2f8ce0','#f2c230','#e2558f'])),new THREE.CapsuleGeometry(1.6,6,4,8).rotateX(Math.PI/2).scale(1,.55,1),M4(b.x,.4,b.z,rr(-.5,.5)));}
}
function buildCopaPalace(){// the white palace hotel on the beachfront
 const p=along(inland(COPA_SHORE,72),380);const w=m2w(p.x,p.y);const ry=mapDirToRy(p.x,p.y,p.tx,p.ty)+Math.PI;
 const g=new THREE.Group();g.position.set(w.x,0,w.z);g.rotation.y=ry;
 boxWin(g,'plain','#fbf8f0','#e6ded0',0,0,0,70,30,20);for(const x of [-30,30])boxWin(g,'plain','#fbf8f0','#e6ded0',x,0,-12,14,24,26);
 bx(g,flatMat('#e6ded0'),0,30,0,72,2,22);bx(g,flatMat('#7fd4e8',{roughness:.1}),0,0,-24,36,.6,14);
 for(let i=0;i<9;i++)g.add(mesh(GEO.cyl8,WHITE,-28+i*7,4,10.5,.6,8,.6));
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);
 plots.push({x0:w.x-42,x1:w.x+42,z0:w.z-42,z1:w.z+42,id:'palace',ry,hx:40,hz:20,cx:w.x,cz:w.z});
}
function buildJockey(){// the racecourse west of the Lagoa
 const J={x:236,y:735,rx:84,ry:46};
 fillMap(mapEllipse(J,6),'#d9cfb5');fillMap(mapEllipse(J),'#c9a978');fillMap(mapEllipse(J,-9),'#93b56a');
 strokeMap(mapEllipse({...J,rx:J.rx-4.5,ry:J.ry-4.5}),.6,'#ffffff');
 const w=m2w(J.x,J.y-J.ry-12);const ry=mapDirToRy(J.x,J.y,1,0);
 obox(flatMat('#f1ebdf'),flatMat('#2f6a4a'),w.x,0,w.z,60,10,10,ry);obox(flatMat('#2f6a4a'),null,w.x,10,w.z+3,64,1.2,16,ry);
 for(let i=0;i<10;i++){const a=rnd()*Math.PI*2;const m={x:J.x+Math.cos(a)*(J.rx-4.5),y:J.y+Math.sin(a)*(J.ry-4.5)};const p=m2w(m.x,m.y);addGeo(flatMat(pick(['#6b4a2a','#3a2a1e','#9a6a3a'])),GEO.boxg,M4(p.x,1.6,p.z,-a,4,2.4,1.4));}
 return J;
}
function buildLagoa(){
 // paddle boats and a rowing course on the Lagoa; a cycle path and a few trees around it
 for(let i=0;i<16;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*.8;const m={x:LAGOA.x+Math.cos(a)*r*LAGOA.rx,y:LAGOA.y+Math.sin(a)*r*LAGOA.ry};const p=m2w(m.x,m.y);addGeo(flatMat(pick(['#ffffff','#f2c230','#e2558f'])),new THREE.CapsuleGeometry(1.3,2.6,4,8).rotateX(Math.PI/2).scale(1,.7,1),M4(p.x,.5,p.z,rnd()*3));}
 for(let i=0;i<4;i++){const y=LAGOA.y-26+i*14;strokeMap([[LAGOA.x-80,y],[LAGOA.x+60,y]],.5,'rgba(255,255,255,.55)',[2,3]);}
 const ring=mapEllipse(LAGOA,7,96);strokeMap([...ring,ring[0]],5,'#c9a37a');
 for(let i=0;i<70;i++){const a=rnd()*Math.PI*2;const m={x:LAGOA.x+Math.cos(a)*(LAGOA.rx+13),y:LAGOA.y+Math.sin(a)*(LAGOA.ry+13)};if(inPlot(m,2)||isHill(m,2))continue;const p=m2w(m.x,m.y);tree(p.x,p.z,rr(.7,.95));}
}
function buildIlhaFiscal(){// a little green gothic castle on its island
 const i=ISLANDS[0];const w=m2w(i.x,i.y);const g=new THREE.Group();g.position.set(w.x,3,w.z);
 bx(g,flatMat('#7fbf9a'),0,0,0,16,8,10);g.add(mesh(GEO.hip,flatMat('#5a9a7a'),0,8,0,17,6,11));
 g.add(mesh(new THREE.CylinderGeometry(2.4,2.4,16,8),flatMat('#7fbf9a'),6,8,0));g.add(mesh(new THREE.ConeGeometry(3,6,8),flatMat('#3f7a5a'),6,19,0));
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(g);
 const a=m2w(1690,384);box(flatMat('#cfc9bf'),null,(a.x+w.x)/2,0,(a.z+w.z)/2,Math.hypot(a.x-w.x,a.z-w.z),1.6,3.4);
}
// the bridge to Niterói across the top of the bay: low on concrete piers, rising over the shipping span
const BRIDGE=[[1598,92],[1700,70],[1800,52],[1890,40],[1985,30]];
function bridgeY(t){return 7+16*Math.exp(-(((t-.45)/.16)**2));}
function buildBridge(){
 const pts=spline(BRIDGE,6),L=polyLen(pts);const deck=flatMat('#d7d2c8'),pier=flatMat('#bdb6aa');
 for(let s=0;s<L;s+=6){const a=along(pts,s),t=s/L;const w=m2w(a.x,a.y);const y=bridgeY(t),ry=mapDirToRy(a.x,a.y,a.tx,a.ty);
  obox(deck,flatMat('#55585f'),w.x,y,w.z,6.4,1.6,22,ry);
  if(Math.round(s/6)%5===0&&isWater({x:a.x,y:a.y}))addGeo(pier,GEO.boxg,M4(w.x,y/2,w.z,ry,4,y,8));
  if(NIGHT&&Math.round(s/6)%3===0)LIGHTS.push([w.x,y+5,w.z,'#ffd99a',6]);}
}
function buildBoats(){
 const hull=(x,z,ry,s=1,col='#ffffff')=>addGeo(flatMat(col),new THREE.CapsuleGeometry(2.6*s,10*s,4,8).rotateX(Math.PI/2).scale(1,.6,1),M4(x,.6,z,ry));
 const sail=(x,z,ry)=>{const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(7,0);s.lineTo(0,18);addGeo(flatMat('#fbfaf6',{side:THREE.DoubleSide}),new THREE.ShapeGeometry(s),M4(x,2,z,ry+Math.PI/2));};
 for(let i=0;i<26;i++){const mx=rr(1640,2100),my=rr(-60,1150);const m={x:mx,y:my};if(!isWater(m,30))continue;const w=m2w(mx,my),ry=rnd()*Math.PI;hull(w.x,w.z,ry);if(rnd()<.6)sail(w.x,w.z,ry);}
 for(let i=0;i<10;i++){const mx=rr(100,1700),my=rr(1040,1260);const m={x:mx,y:my};if(!isWater(m,40))continue;const w=m2w(mx,my),ry=rnd()*Math.PI;hull(w.x,w.z,ry);if(rnd()<.5)sail(w.x,w.z,ry);}
 // the Niterói ferry
 {const w=m2w(1790,130);obox(flatMat('#f6f2ea'),flatMat('#2f6ad6'),w.x,0,w.z,34,5,12,mapDirToRy(1790,130,1,-.2));obox(flatMat('#2f6ad6'),flatMat('#f6f2ea'),w.x,5,w.z,20,4,9,mapDirToRy(1790,130,1,-.2));}
 // Marina da Glória: pontoons with sailboats, by the park
 for(let k=0;k<5;k++){const a=m2w(1630,470+k*20),b=m2w(1690,470+k*20);box(flatMat('#b98d5e'),null,(a.x+b.x)/2,.2,(a.z+b.z)/2,Math.hypot(a.x-b.x,a.z-b.z),1,3);
  for(let i=0;i<5;i++){const p=m2w(1640+i*11,478+k*20);hull(p.x,p.z,mapDirToRy(1640,478,0,1),.7);const s=new THREE.Shape();addGeo(WHITE,GEO.cyl8,M4(p.x,7,p.z,0,.18,13,.18));}}
}
// ---------- Niterói across the water: a skyline at the edge of the frame ----------
function buildNiteroi(){
 for(let i=0;i<220;i++){const mx=rr(1990,2300),my=rr(-100,380);const m={x:mx,y:my};if(!inPoly(m,NITEROI)||isWater(m,6))continue;const h0=hillHeight(m);if(h0>20)continue;const w=m2w(mx,my);
  obox(wallMat(rnd()<.3?'glass':'plain',pick(PALETTE.mid)),flatMat(pick(PALETTE.roofFlat)),w.x,0,w.z,rr(10,18),rr(12,48),rr(10,18),YAW*.3);}
 // Niemeyer's saucer on its cliff
 const w=m2w(2040,240);addGeo(flatMat('#f6f2ea'),new THREE.CylinderGeometry(14,6,8,24),M4(w.x,10,w.z));addGeo(flatMat('#f6f2ea'),GEO.cyl,M4(w.x,4,w.z,0,4,8,4));
}


// ---------- traffic: closed loops for the app's moving cars ----------
// Loops wander the district street grids without U-turns, plus the beach avenues, the Aterro, the Lagoa ring and the bridge.
// Headings come in 16 steps (h*π/8 from +x toward +z), the columns of the car sprite sheet below.
const HEADINGS=16;
const headingOf=(tx,tz)=>((Math.round(Math.atan2(tz,tx)/(Math.PI*2/HEADINGS))%HEADINGS)+HEADINGS)%HEADINGS;
// world points (x,y,z) -> a route in the app's format
function routeFrom(W,visible,hideExtra=[]){
 const cum=[0];for(let n=1;n<W.length;n++)cum.push(cum[n-1]+Math.hypot(W[n][0]-W[n-1][0],W[n][2]-W[n-1][2]));
 const L=cum.at(-1);if(L<120)return null;const T=c=>+(c/L).toFixed(5);
 const dir=[];let last=-1;for(let n=1;n<W.length;n++){const tx=W[n][0]-W[n-1][0],tz=W[n][2]-W[n-1][2];if(Math.hypot(tx,tz)<.5)continue;const h=headingOf(tx,tz);if(h!==last){dir.push([dir.length?T(cum[n-1]):0,h]);last=h;}}
 const at=f=>{let n=1;while(n<W.length-1&&cum[n]<f)n++;const u=(f-cum[n-1])/((cum[n]-cum[n-1])||1);return [0,1,2].map(i=>W[n-1][i]+(W[n][i]-W[n-1][i])*u);};
 const hide=[];let from=null;for(let c=0;c<=L;c+=2){const [x,y,z]=at(c);const v=visible(x,y,z)&&!hideExtra.some(([a,b])=>c>=a&&c<=b);if(!v&&from===null)from=c;if(v&&from!==null){if(c-from>3)hide.push([T(Math.max(0,from-4)),T(Math.min(L,c+4))]);from=null;}}
 if(from!==null)hide.push([T(Math.max(0,from-4)),1]);
 for(let n=hide.length-1;n>0;n--)if(hide[n][0]<=hide[n-1][1]){hide[n-1][1]=hide[n][1];hide.splice(n,1);}
 const hidden=hide.reduce((a,[x,y])=>a+(y-x),0);if(hidden>.45)return null;
 const onScreen=W.filter(p=>inFrame(w2m(...p),-40)).length;if(onScreen<3)return null;
 return {len:Math.round(L),pts:W.map((p,n)=>{const m=w2m(...p);return [T(cum[n]),+m.x.toFixed(1),+m.y.toFixed(1)];}),dir,hide};
}
// a map polyline -> world points in its right-hand lane, lane metres from the middle
function laneWorld(pts,lane,y=0){const out=[];for(let i=0;i<pts.length;i++){const a=m2w(...pts[Math.max(0,i-1)]),b=m2w(...pts[Math.min(pts.length-1,i+1)]),p=m2w(...pts[i]);const tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz)||1;out.push([p.x-tz/l*lane,y,p.z+tx/l*lane]);}return out;}
function patchLoops(pt,visible,want){
 const ok=m=>(!pt.poly||inPoly(m,pt.poly))&&okGround(m,3)&&inFrame(m,80);
 const NI=pt.us.length,NJ=pt.vs.length;const key=(i,j)=>i*1000+j;const adj=new Map();
 const edgeOk=(i0,j0,i1,j1)=>{for(let s=0;s<=8;s++){const f=s/8;const p=pt.P(pt.us[i0]+(pt.us[i1]-pt.us[i0])*f,pt.vs[j0]+(pt.vs[j1]-pt.vs[j0])*f);if(!ok({x:p[0],y:p[1]}))return false;}return true;};
 const link=(a,b,d)=>{if(!adj.has(a))adj.set(a,[]);adj.get(a)[d]=b;};
 for(let i=0;i<NI;i++)for(let j=0;j<NJ;j++){
  if(i+1<NI&&edgeOk(i,j,i+1,j)){link(key(i,j),key(i+1,j),0);link(key(i+1,j),key(i,j),2);}
  if(j+1<NJ&&edgeOk(i,j,i,j+1)){link(key(i,j),key(i,j+1),1);link(key(i,j+1),key(i,j),3);}}
 const nodes=[...adj.keys()].filter(k=>adj.get(k).filter(v=>v!==undefined).length>=2);if(!nodes.length)return [];
 const step=(k,d)=>adj.get(k)?.[d];
 function loop(){
  const start=pick(nodes);let d=pick([0,1,2,3].filter(x=>step(start,x)!==undefined));if(d===undefined)return null;
  const path=[[start,d]];let at=step(start,d);const len=5+Math.floor(rnd()*7);
  for(let n=0;n<len;n++){const opts=[0,1,2,3].filter(x=>x!==(d+2)%4&&step(at,x)!==undefined);if(!opts.length)return null;d=opts.includes(d)&&rnd()<.55?d:pick(opts);path.push([at,d]);at=step(at,d);}
  const first=path[0][1],prev=new Map(),q=[[at,d]];prev.set(at+'|'+d,null);let goal=null;
  while(q.length){const [k,dd]=q.shift();if(k===start&&dd!==(first+2)%4){goal=k+'|'+dd;break;}
   for(let x=0;x<4;x++){if(x===(dd+2)%4)continue;const nk=step(k,x);if(nk===undefined)continue;const id=nk+'|'+x;if(prev.has(id))continue;prev.set(id,k+'|'+dd);q.push([nk,x]);}}
  if(!goal)return null;
  const back=[];for(let id=goal;prev.get(id);id=prev.get(id)){const [,x]=id.split('|');back.unshift([+prev.get(id).split('|')[0],+x]);}
  const all=path.concat(back);if(all.length>26)return null;
  const seen=new Set();for(const [k,x] of all){if(seen.has(k*10+x))return null;seen.add(k*10+x);}
  return all;
 }
 const routes=[];
 for(let tries=0;routes.length<want&&tries<3000;tries++){
  const r=loop();if(!r)continue;const W=[];
  for(const [k,d] of r){const i=Math.floor(k/1000),j=k%1000,nk=step(k,d),i1=Math.floor(nk/1000),j1=nk%1000;const pts=[];for(let s=0;s<=6;s++){const f=s/6;pts.push(pt.P(pt.us[i]+(pt.us[i1]-pt.us[i])*f,pt.vs[j]+(pt.vs[j1]-pt.vs[j])*f));}
   const wide=(d%2===0&&pt.wideV&&pt.wideV.includes(j))||(d%2===1&&pt.wideU&&pt.wideU.includes(i));
   const lw=laneWorld(pts,wide?5:3.2);W.push(...lw.slice(s0(W),lw.length-1));}
  W.push(W[0]);const route=routeFrom(W,visible);if(route)routes.push(route);
 }
 return routes;
}
const s0=W=>W.length?1:0;
// out along one side of an avenue and back along the other, turning where the turn can't be seen
function outAndBack(pts,lane,visible,y=0){
 const go=laneWorld(pts,lane,y),ret=laneWorld(pts.slice().reverse(),lane,y);
 const W=[...go,...ret,go[0]];let L=0;const cum=[0];for(let n=1;n<W.length;n++){L+=Math.hypot(W[n][0]-W[n-1][0],W[n][2]-W[n-1][2]);cum.push(L);}
 const turn1=cum[go.length-1],turn2=cum[go.length+ret.length-1];
 return routeFrom(W,visible,[[turn1-14,turn1+14],[turn2-14,L],[0,12]]);
}
// Which ground points the camera actually sees: everything standing on the terrain white, the terrain black.
function groundMask(){
 const W=MW,H=MH,rt=new THREE.WebGLRenderTarget(W,H),black=new THREE.MeshBasicMaterial({color:'#000'}),white=new THREE.MeshBasicMaterial({color:'#fff'});
 const saved=[];scene.traverse(o=>{if(o.isMesh||o.isInstancedMesh){saved.push([o,o.material]);o.material=o===terrainMesh?black:white;}});
 const bg=scene.background;scene.background=new THREE.Color('#000');
 renderer.setRenderTarget(rt);renderer.render(scene,cam);const px=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,px);renderer.setRenderTarget(null);
 for(const [o,m] of saved)o.material=m;scene.background=bg;
 return (x,y,z)=>{if(y>1)return true;const m=w2m(x,0,z),u=Math.round(m.x),v=Math.round(H-1-m.y);if(u<0||v<0||u>=W||v>=H)return true;return px[(v*W+u)*4]<40;};
}
const carGeo=()=>{const body=new THREE.BoxGeometry(5.2,2.4,10).translate(0,1.4,0),cab=new THREE.BoxGeometry(4.6,1.8,5).translate(0,3.4,-.6);return mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()]);};
const CAR_COLORS=['#f4f4f4','#222831','#c43252','#3b6fd1','#f2c14e','#9aa3ad','#e2558f','#2f9e8f'];
// The car sprite sheet: one row per paint colour, one column per heading, drawn from the map's own camera.
function carSheet(){
 const F=44,CELL=+(Q.get('cell')||128);
 renderer.setSize(CELL*HEADINGS,CELL*CAR_COLORS.length);renderer.setScissorTest(true);scene.background=null;
 sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sunTarget.position.set(0,0,0);sun.position.set(-1300,2100,900).normalize().multiplyScalar(400);
 const c=cam.clone();c.left=-F/2;c.right=F/2;c.top=F/2;c.bottom=-F/2;c.position.copy(cam.position).normalize().multiplyScalar(2000);c.lookAt(0,0,0);c.near=10;c.far=5000;c.updateProjectionMatrix();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:NIGHT?.18:.28}));floor.receiveShadow=true;scene.add(floor);
 const car=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({roughness:.35,metalness:.3});
 const body=new THREE.Mesh(carGeo(),bodyMat);body.castShadow=true;car.add(body);
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.7,1.2,5.1).translate(0,3.3,-.6),new THREE.MeshStandardMaterial({color:NIGHT?'#2a3550':'#3b4d63',roughness:.2,metalness:.5})));
 car.add(new THREE.Mesh(new THREE.BoxGeometry(4.6,.3,4.4).translate(0,4.35,-.8),bodyMat));
 if(NIGHT){
  const lampM=new THREE.MeshBasicMaterial({color:'#fff7d6'}),tail=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  for(const sx of [-1.7,1.7]){car.add(mesh(GEO.boxg,lampM,sx,1.9,5.05,1.4,.8,.3));car.add(mesh(GEO.boxg,tail,sx,1.9,-5.05,1.2,.7,.3));}
  const tex=canvasTex(128,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,0,4,w/2,0,h);gr.addColorStop(0,'rgba(255,238,180,.75)');gr.addColorStop(.5,'rgba(255,228,160,.3)');gr.addColorStop(1,'rgba(255,220,140,0)');g.fillStyle=gr;g.beginPath();g.moveTo(w*.3,0);g.lineTo(0,h);g.lineTo(w,h);g.lineTo(w*.7,0);g.closePath();g.fill();},false);
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,13).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));beam.position.set(0,.05,11.5);car.add(beam);
  const halo=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,90,80,.7)');gr.addColorStop(1,'rgba(255,90,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);
  const gt=new THREE.Mesh(new THREE.PlaneGeometry(7,3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}));gt.position.set(0,.05,-6);car.add(gt);
  hemi.intensity=1.1;
 }
 scene.add(car);
 CAR_COLORS.forEach((col,row)=>{bodyMat.color.set(col);for(let d=0;d<HEADINGS;d++){const a=d*Math.PI*2/HEADINGS;car.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
  const y=(CAR_COLORS.length-1-row)*CELL;renderer.setViewport(d*CELL,y,CELL,CELL);renderer.setScissor(d*CELL,y,CELL,CELL);renderer.render(scene,c);}});
 renderer.setScissorTest(false);
}

// ---------- assemble ----------
async function main(){
 if(Q.get('cars')){carSheet();window.META={cell:+(Q.get('cell')||128),span:44,colors:CAR_COLORS.length,headings:HEADINGS};window.DONE=true;return;}
 if(Q.get('sprite')){renderer.setSize(256,256);scene.background=null;scene.remove(sun);const l=new THREE.DirectionalLight('#ffffff',2.4);l.position.set(-30,100,40);scene.add(l);
  const g=new THREE.Group();buildJet(g);g.children.filter(o=>o.scale.y<.5&&o.position.y<1).forEach(o=>o.visible=false);scene.add(g);
  const c=new THREE.OrthographicCamera(-30,30,30,-30,1,500);c.position.set(0,200,0);c.up.set(0,0,-1);c.lookAt(0,0,0);renderer.render(scene,c);window.META={};window.DONE=true;return;}
 FONT=await new Promise(res=>new FontLoader().load('./three/examples/fonts/helvetiker_bold.typeface.json',res));
 groundCanvas=document.createElement('canvas');groundCanvas.width=CW;groundCanvas.height=CH;G=groundCanvas.getContext('2d');
 G.fillStyle=PAVE;G.fillRect(0,0,CW,CH);
 for(let i=0;i<70000;i++){G.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?250:110},${rnd()<.5?240:100},.05)`;G.fillRect(rnd()*CW,rnd()*CH,3,3);}
 // the home sits on a pad cut into the slope
 const homeH=Math.round(rawHeight({x:PLACES.home[0],y:PLACES.home[1]})*.9);PADS.push({x:PLACES.home[0],y:PLACES.home[1],r:44,h:homeH});
 // landmarks
 const Rdir=(a)=>mapDirToRy(0,0,Math.cos(a),Math.sin(a));
 landmark('arena',160,112,buildStadium,{s:1.15,surface:'#d4cdc0'});
 landmark('events',178,60,buildSambadrome,{s:1.0,ry:Rdir(.32),surface:'#d6cfc0'});
 landmark('label',48,44,buildPeach,{s:1.4,surface:'#efd9cf'});
 landmark('court',56,50,buildCourt,{s:1.35,surface:'#e6dcc8'});
 landmark('club',38,30,buildClub,{s:1.4,ry:Rdir(.08),surface:'#6b5a7a'});
 landmark('studio',50,42,buildStudio,{s:1.35,ry:Rdir(-.25),surface:'#d6dbe4'});
 landmark('police',50,52,buildPolice,{s:1.3,ry:Rdir(.2),surface:'#cfd3da'});
 landmark('backlot',84,76,buildBacklot,{s:1.25,ry:Rdir(.25),surface:'#d9cfbd'});
 landmark('jet',110,60,g=>{buildJet(g);buildAirport(g);},{s:1.35,surface:'#c9cdbf'});
 landmark('yacht',1,1,buildYacht,{s:1.3,ry:Rdir(-.1)});
 landmark('home',56,42,buildHome,{s:1.2,y:homeH,ry:Rdir(.1)});
 // the districts
 const COPA=curvePatch(COPA_SHORE,62,[0,48,94,140],64,{wideV:[0]});
 const IPA=curvePatch(IPA_SHORE,58,[0,44,88,130],60,{wideV:[0]});
 const PATCHES=[
  [COPA,'copa'],[IPA,'ipa'],
  [warpPatch(0,-.2,52,48,0,0,[[1130,-200],[1600,-200],[1600,330],[1135,345]],10),'centro'],
  [warpPatch(0,.12,58,52,0,0,[[-160,-250],[1140,-250],[1140,345],[930,440],[-160,330]],14),'mid'],
  [warpPatch(0,.42,46,44,0,0,[[1000,335],[1140,340],[1600,330],[1615,560],[1270,568],[1060,600],[1000,520]],8),'lapa'],
  [warpPatch(0,-.08,60,52,0,0,[[880,560],[1050,600],[1270,568],[1530,592],[1500,760],[880,790]],14),'mid'],
  [warpPatch(0,.22,58,52,0,0,[[40,330],[880,450],[880,800],[620,850],[40,850]],16),'mid'],
 ];
 for(const [p] of PATCHES)patchStreets(p);
 // main roads: the beach avenues (with a planted median), the Aterro along the bay, the Lagoa ring, Centro's boulevard
 const atl=inland(COPA_SHORE,49),vs=inland(IPA_SHORE,45);
 ROADS.push({pts:atl,w:22,median:true},{pts:vs,w:18});
 const ATERRO=spline([[1590,-40],[1588,120],[1592,340],[1596,450],[1602,560],[1560,600],[1515,650],[1490,712],[1500,770]],6);
 const aterro=offset(ATERRO,-8);ROADS.push({pts:aterro,w:22,median:true});
 const lagoaRing=mapEllipse(LAGOA,22,96);ROADS.push({pts:[...lagoaRing,lagoaRing[0]],w:16});
 // the tunnel road from Botafogo under the hill into Copacabana
 const TUN=spline([[1300,700],[1300,760],[1310,800]],6);ROADS.push({pts:TUN,w:14});
 // greens: the Aterro park strip by the bay, small squares
 const park=[...spline([[1600,330],[1606,450],[1612,560],[1590,592]],6),...offset(spline([[1600,330],[1606,450],[1612,560],[1590,592]],6),-30).reverse()];
 fillMap(park,'#a9c784');
 paintRoads();
 // the tunnel mouth
 {const a=along(TUN,polyLen(TUN)-2);const w=m2w(a.x,a.y);const h=hillHeight({x:a.x,y:a.y});obox(flatMat('#8a857c'),flatMat('#6f6a64'),w.x,0,w.z,22,10,6,mapDirToRy(a.x,a.y,1,0));obox(flatMat('#1d1d22'),null,w.x,0,w.z+.5,14,7,6.4,mapDirToRy(a.x,a.y,1,0));}
 // the Urca and Sugarloaf peninsula is all hillside and rock down to the water
 G.save();mapPath(G,MAIN);G.clip();fillMap(spline([[1630,790],[1700,750],[1800,790],[1940,880],[1930,1010],[1800,1030],[1700,960],[1640,940]],8,true),'#86a463');G.restore();
 paintHills();
 paintWater();paintBeaches();
 // plots (landmark lots): paving under each, drawn over the streets
 for(const p of plots){if(p.surface===undefined||p.hill)continue;worldPoly(plotPoly(p,4),SIDEWALK);worldPoly(plotPoly(p),p.surface);}
 // the runway on its landfill, across the airport
 const j=LANDMARKS.jet.w;const rwy=[m2w(1632,270),m2w(1796,274)];
 {const a=rwy[0],b=rwy[1];const ang=Math.atan2(b.z-a.z,b.x-a.x),L=Math.hypot(b.x-a.x,b.z-a.z);G.save();G.translate(cx(a.x),cz(a.z));G.rotate(ang);G.fillStyle='#b4c48c';G.fillRect(-10*cs,-30*cs,(L+20)*cs,60*cs);G.fillStyle='#a6b97e';for(let x=-10;x<L+10;x+=16)G.fillRect(x*cs,-30*cs,8*cs,60*cs);G.fillStyle='#4b4e57';G.fillRect(0,-14*cs,L*cs,28*cs);G.fillStyle='#f4f1ea';for(let x=16;x<L-24;x+=24)G.fillRect(x*cs,-.8*cs,12*cs,1.6*cs);for(let k=0;k<7;k++){G.fillRect(2*cs,(-11+k*3.4)*cs,12*cs,1.6*cs);G.fillRect((L-14)*cs,(-11+k*3.4)*cs,12*cs,1.6*cs);}G.restore();}
 const landPlots=plots.slice();
 LRECTS=landmarkRects();
 for(const [p,st] of PATCHES)patchBuildings(p,STYLES[st]);
 buildCathedral();buildCopaPalace();
 const nf=buildFavelas();
 buildRedeemer();buildCableCar();buildMuseum();buildFort();buildIlhaFiscal();buildBridge();buildBoats();buildNiteroi();
 buildJockey();buildLagoa();buildBeachLife();
 // a few street trees, park trees along the Aterro, and the forest over the massif (kept sparse: the rock shows)
 for(const r of ROADS){if(r.w<11||r.median)continue;const L=polyLen(r.pts);for(let s=10;s<L;s+=rr(60,110)){const a=along(r.pts,s);const off=(r.w/2+3.5)*(rnd()<.5?1:-1);const m={x:a.x+a.ty*off,y:a.y-a.tx*off};if(!okGround(m,2)||inFavela(m))continue;const w=m2w(m.x,m.y);tree(w.x,w.z,rr(.6,.8),0,rnd()<.4?'almond':'city');}}
 {const pts=spline([[1600,330],[1606,450],[1612,560]],6),L=polyLen(pts);for(let s=0;s<L;s+=rr(9,16)){const a=along(pts,s),d=rr(-26,-4);const m={x:a.x+a.ty*d,y:a.y-a.tx*d};if(inPlot(m,2))continue;const w=m2w(m.x,m.y);(rnd()<.35?palm:tree)(w.x,w.z,rr(.8,1.05));}}
 for(let i=0;i<5200;i++){const m={x:rr(-60,2060),y:rr(-120,1050)};const h=hillHeight(m);if(h<6||isWater(m)||inFavela(m)||GRANITE(m)||inPlot(m,6))continue;
  const slope=Math.abs(hillHeight({x:m.x+3,y:m.y})-h)+Math.abs(hillHeight({x:m.x,y:m.y+3})-h);if(slope>4.6)continue;if(rnd()<.62)continue;const w=m2w(m.x,m.y);tree(w.x,w.z,rr(.75,1.15),h-1.5,'forest');}
 // the Copacabana and Ipanema pavements under the palms are already painted; street lights at night
 if(NIGHT){
  for(const r of ROADS){const L=polyLen(r.pts);for(let s=0;s<L;s+=r.w>=17?18:30){const a=along(r.pts,s);const off=r.w/2+2;const m={x:a.x+a.ty*off,y:a.y-a.tx*off};if(isHill(m,3)||!inFrame(m,30))continue;const w=m2w(m.x,m.y);LIGHTS.push([w.x,7,w.z,'#ffd99a',r.w>=17?15:12]);}}
  // the beaches are floodlit at night
  for(const shore of [COPA_SHORE,IPA_SHORE]){const L=polyLen(shore);for(let s=20;s<L;s+=40){const a=along(shore,s),d=16;const w=m2w(a.x-a.ty*d,a.y+a.tx*d);LIGHTS.push([w.x,10,w.z,'#fff2d6',30]);}}
 }
 addTrees();flush();
 // night lights: tiny bulbs plus warm pools painted on the ground
 if(NIGHT&&LIGHTS.length){
  const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.9,6,4),new THREE.MeshBasicMaterial({color:'#ffd99a'}),LIGHTS.length);const mm=new THREE.Matrix4(),c=new THREE.Color();
  LIGHTS.forEach(([x,y,z,col],i)=>{mm.makeTranslation(x,y,z);im.setMatrixAt(i,mm);im.setColorAt(i,c.set(col));});scene.add(im);
  G.globalCompositeOperation='lighter';
  for(const [x,y,z,col,r] of LIGHTS){if(y>12)continue;const R=r*cs,gr=G.createRadialGradient(cx(x),cz(z),0,cx(x),cz(z),R);const cc=new THREE.Color(col);const rgb=`${cc.r*255|0},${cc.g*255|0},${cc.b*255|0}`;gr.addColorStop(0,`rgba(${rgb},.5)`);gr.addColorStop(1,`rgba(${rgb},0)`);G.fillStyle=gr;G.fillRect(cx(x)-R,cz(z)-R,R*2,R*2);}
  G.globalCompositeOperation='source-over';
 }
 const tex=new THREE.CanvasTexture(groundCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=16;
 buildTerrain(tex);
 // render
 const composer=new EffectComposer(renderer);composer.setPixelRatio(1);composer.setSize(MW*SCALE,MH*SCALE);
 composer.addPass(new RenderPass(scene,cam));
 if(AO){const ao=new GTAOPass(scene,cam,MW*SCALE,MH*SCALE);ao.output=GTAOPass.OUTPUT.Default;ao.blendIntensity=NIGHT?.6:.85;ao.updateGtaoMaterial({radius:6,distanceExponent:1.5,thickness:4,scale:1.2,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});composer.addPass(ao);}
 if(NIGHT){composer.addPass(new UnrealBloomPass(new THREE.Vector2(MW*SCALE,MH*SCALE),.6,.45,.85));}
 composer.addPass(new OutputPass());
 composer.render();
 // metadata: landmark boxes for the pins, and the roads cars drive along
 const meta={pins:{},traffic:[],runway:null,redeemer:null};
 for(const id of Object.keys(PLACES)){const b=new THREE.Box3().setFromObject(LANDMARKS[id].grp);const r=screenRect(b);meta.pins[id]={top:Math.round(r.y0),x0:Math.round(r.x0),x1:Math.round(r.x1),y1:Math.round(r.y1)};}
 const visible=groundMask();
 const traffic=[];
 for(const [p,st] of PATCHES)traffic.push(...patchLoops(p,visible,st==='copa'||st==='ipa'?3:st==='centro'?5:4));
 for(const [pts,lane] of [[atl,6],[vs,5],[aterro,6],[TUN,3.2]]){const r=outAndBack(pts,lane,visible);if(r)traffic.push(r);}
 for(const dir of [1,-1]){const ring=mapEllipse(LAGOA,22,96);const pts=dir>0?[...ring,ring[0]]:[ring[0],...ring.slice().reverse()];const W=laneWorld(pts,4);W[W.length-1]=W[0];const r=routeFrom(W,visible);if(r)traffic.push(r);}
 {const pts=spline(BRIDGE,6),L=polyLen(pts);const mp=[];for(let s=0;s<=L;s+=8)mp.push([along(pts,s).x,along(pts,s).y]);
  const ys=mp.map((_,i)=>bridgeY(i/(mp.length-1))+1.6);const go=laneWorld(mp,3.4).map((p,i)=>[p[0],ys[i],p[2]]),back=laneWorld(mp.slice().reverse(),3.4).map((p,i)=>[p[0],ys[ys.length-1-i],p[2]]);
  const r=routeFrom([...go,...back,go[0]],()=>true,[[0,1e9]].slice(1));if(r){r.hide=[[0,.03],[.47,.53],[.97,1]];traffic.push(r);}}
 meta.traffic=traffic;
 const rw=[w2m(rwy[1].x,0,rwy[1].z),w2m(rwy[0].x,0,rwy[0].z)];meta.runway=rw.map(p=>[Math.round(p.x),Math.round(p.y)]);
 const rt=w2m(...REDEEMER_TOP);meta.redeemer=[Math.round(rt.x),Math.round(rt.y)];meta.cable=CABLE;
 meta.stats={favelaHouses:nf,trees:trees.length,palms:palms.length,traffic:traffic.length};
 window.META=meta;window.DONE=true;
}
main().catch(e=>{window.ERR=String(e.stack||e);});
