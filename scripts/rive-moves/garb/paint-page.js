// Canvas painters for Fantasy World's medieval garb (run in headless Chromium by paint.cjs).
// Garments are painted onto the character's own pictures: limb pieces on each limb's outline, so they bend with
// the rig; the torso, pelvis and skirt as props in the torso and pelvis pictures' pixels.
// Limb shading follows the limb: each picture's long axis is measured from its outline, and every row across the
// limb is lit from its own left edge to its own right edge, so folds and sheen run along the arm, not across it.
/* eslint-disable */
const S=2;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';return [c,g];};
const load=async src=>{const i=new Image();i.src=src;await i.decode();return i;};
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16);const f=c=>Math.max(0,Math.min(255,Math.round(k>0?c+(255-c)*k:c*(1+k))));
 return '#'+[n>>16,(n>>8)&255,n&255].map(f).map(v=>v.toString(16).padStart(2,'0')).join('');};
const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const gold=(g,x0,y0,x1,y1)=>{const gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,'#fff3b0');gr.addColorStop(.25,'#e8b931');gr.addColorStop(.5,'#9a6a0c');gr.addColorStop(.7,'#f7d564');gr.addColorStop(1,'#a8740f');return gr;};
const silver=(g,x0,y0,x1,y1)=>{const gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,'#ffffff');gr.addColorStop(.3,'#c9ced6');gr.addColorStop(.55,'#7b828d');gr.addColorStop(.8,'#e7ebf0');gr.addColorStop(1,'#9aa1ab');return gr;};
function shadowOn(g,blur=3,y=1.5,a=.35){g.shadowColor=`rgba(0,0,0,${a})`;g.shadowBlur=blur*S;g.shadowOffsetY=y*S;}
const shadowOff=g=>{g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;};
// Cloth lit as a cylinder from x0 to x1: dark edges, a soft highlight just in front of the middle.
function cloth(g,x0,x1,base,{hi=.14,lo=-.42,at=.58}={}){const gr=g.createLinearGradient(x0,0,x1,0);
 gr.addColorStop(0,shade(base,lo));gr.addColorStop(.18,shade(base,lo*.35));gr.addColorStop(at,shade(base,hi));gr.addColorStop(.86,shade(base,lo*.3));gr.addColorStop(1,shade(base,lo*.95));return gr;}

// ---------- Weaves (drawn in the garment's own frame: y runs down the cloth) ----------
function weave(g,x0,y0,w,h,G){const tex=G.tex;const L=G.light,D=G.dark;
 if(tex==='linen'){g.lineWidth=.5;for(let y=y0;y<y0+h;y+=1.6){g.strokeStyle=rnd()>.5?L:D;g.globalAlpha=.05+rnd()*.05;g.beginPath();g.moveTo(x0,y);g.lineTo(x0+w,y+rnd()*.6);g.stroke();}
  for(let x=x0;x<x0+w;x+=1.6){g.strokeStyle=rnd()>.5?L:D;g.globalAlpha=.04+rnd()*.05;g.beginPath();g.moveTo(x,y0);g.lineTo(x+rnd()*.6,y0+h);g.stroke();}
  g.globalAlpha=.14;for(let i=0;i<w*h/420;i++){g.fillStyle=rnd()>.5?L:D;g.fillRect(x0+rnd()*w,y0+rnd()*h,.8,2+rnd()*5);}}
 else if(tex==='wool'){for(let i=0;i<w*h/9;i++){g.fillStyle=rnd()>.5?L:D;g.globalAlpha=.05+rnd()*.09;g.fillRect(x0+rnd()*w,y0+rnd()*h,1.3,1.3);}
  g.lineWidth=.7;for(let i=0;i<w*h/160;i++){g.strokeStyle=rnd()>.5?L:D;g.globalAlpha=.08;const x=x0+rnd()*w,y=y0+rnd()*h;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rnd()*3-1.5,y+2,x+rnd()*4-2,y+4);g.stroke();}}
 else if(tex==='mail'){// Riveted mail: staggered rows of rings, each dark below and lit above.
  const z=G.z||1,sx=3.4*z,sy=2.3*z;g.globalAlpha=1;g.lineWidth=.75*z;for(let j=0,y=y0;y<y0+h;j++,y+=sy)for(let x=x0+(j%2)*sx/2;x<x0+w;x+=sx){g.strokeStyle='rgba(0,0,0,.6)';g.beginPath();g.arc(x,y,sx*.42,.1*Math.PI,.9*Math.PI);g.stroke();g.strokeStyle='rgba(255,255,255,.3)';g.beginPath();g.arc(x,y-.4*z,sx*.42,1.1*Math.PI,1.9*Math.PI);g.stroke();}}
 else if(tex==='velvet'){for(let i=0;i<w*h/10;i++){g.fillStyle=rnd()>.5?L:D;g.globalAlpha=.04+rnd()*.05;g.fillRect(x0+rnd()*w,y0+rnd()*h,1,1);}}
 else if(tex==='leather'){for(let i=0;i<w*h/30;i++){g.fillStyle=rnd()>.6?L:D;g.globalAlpha=.06+rnd()*.08;g.beginPath();g.arc(x0+rnd()*w,y0+rnd()*h,.6+rnd()*1.4,0,7);g.fill();}
  g.globalAlpha=.12;g.strokeStyle=D;g.lineWidth=.6;for(let i=0;i<w*h/900;i++){const x=x0+rnd()*w,y=y0+rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd()*10-5,y+rnd()*6);g.stroke();}}
 else if(tex==='brocade'){// Woven damask: a faint repeating flower in a lighter tone.
  for(let i=0;i<w*h/12;i++){g.fillStyle=rnd()>.5?L:D;g.globalAlpha=.04;g.fillRect(x0+rnd()*w,y0+rnd()*h,1,1);}
  g.globalAlpha=.16;g.fillStyle=L;const s=26;for(let y=y0,r=0;y<y0+h+s;y+=s,r++)for(let x=x0+(r%2)*s/2;x<x0+w+s;x+=s){g.beginPath();for(let k=0;k<4;k++){const a=k*Math.PI/2;g.ellipse(x+Math.cos(a)*4,y+Math.sin(a)*4,4,2,a,0,7);}g.fill();}}
 g.globalAlpha=1;
 if(G.tex==='metal'||G.grit)grit(g,x0,y0,w,h,G.z||1,G.rust||0);
 if(G.pattern==='diamond')diamondStuds(g,x0,y0,w,h,G.step||44);else if(G.pattern==='tassets')tassets(g,x0,y0,w,h);else if(G.pattern==='lames')lames(g,x0,y0,w,h,G);
 // Heavy felted wool (nap): coarse flecks lighter and darker than the cloth, so the surface never reads smooth.
 if(G.nap){const z=G.napSize||1;for(let i=0;i<w*h/(5*z*z);i++){g.fillStyle=rnd()>.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.22)';g.globalAlpha=1;const r=(.5+rnd()*1.1)*z;g.fillRect(x0+rnd()*w,y0+rnd()*h,r,r);}}
 g.globalAlpha=1;}
// Vertical folds hanging down the cloth, placed across the width at the given fractions.
function folds(g,x0,y0,w,h,G,at=[.3,.7]){for(const f of at){const x=x0+w*f,fw=w*.12;const gr=g.createLinearGradient(x-fw,0,x+fw,0);
 gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.45,G.fold);gr.addColorStop(.62,rgba(shade(G.base,.4),.18));gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-fw,y0,2*fw,h);}}

// ---------- Armour ----------
// Wear on steel and hard leather: grime in blotches (with the odd patch of rust), pitting and scratches, so nothing
// reads polished. z scales the marks to the frame (1 in prop units, S in a limb's pixels).
function grit(g,x0,y0,w,h,z=1,rust=0){g.save();
 g.filter=`blur(${3*z}px)`;for(let i=0;i<w*h/(2600*z*z);i++){g.fillStyle=`rgba(${rnd()<rust?'80,40,16':'0,0,0'},${.16+rnd()*.2})`;g.beginPath();g.arc(x0+rnd()*w,y0+rnd()*h,(5+rnd()*10)*z,0,7);g.fill();}
 g.filter='none';
 for(let i=0;i<w*h/(40*z*z);i++){g.fillStyle=rnd()>.3?'rgba(0,0,0,.3)':'rgba(255,255,255,.12)';const r=(.4+rnd()*.9)*z;g.fillRect(x0+rnd()*w,y0+rnd()*h,r,r);}
 g.lineWidth=.5*z;for(let i=0;i<w*h/(500*z*z);i++){const x=x0+rnd()*w,y=y0+rnd()*h,a=rnd()*6.28,l=(3+rnd()*12)*z;g.strokeStyle=rnd()>.4?'rgba(255,255,255,.2)':'rgba(0,0,0,.35)';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
 g.restore();}
// A pyramid stud (the blackened armour's spikes): four facets, lit top-left.
function stud(g,x,y,r,base){const f=[[x-r,y],[x,y-r],[x+r,y],[x,y+r]];const c=[x-r*.1,y-r*.1];g.save();g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.arc(x+r*.3,y+r*.45,r*1.05,0,7);g.fill();
 const tone=[.55,.25,-.6,-.35];for(let i=0;i<4;i++){g.fillStyle=shade(base,tone[i]);g.beginPath();g.moveTo(...f[i]);g.lineTo(...f[(i+1)%4]);g.lineTo(...c);g.closePath();g.fill();}g.restore();}
// A domed rivet with its shadow.
function rivet(g,x,y,r=1.6){g.save();g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.arc(x+r*.25,y+r*.35,r*1.2,0,7);g.fill();
 const gr=g.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);gr.addColorStop(0,'#bdb9b1');gr.addColorStop(.5,'#5f5c57');gr.addColorStop(1,'#242220');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.restore();}
// A raised seam: a dark groove with a lit ridge beside it.
function seam(g,pts,w=1.6){g.save();g.lineCap='round';g.lineJoin='round';const line=(dx,dy)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x+dx,y+dy):g.moveTo(x+dx,y+dy));g.stroke();};
 g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=w;line(.6,.8);g.strokeStyle='rgba(255,255,255,.15)';g.lineWidth=w*.7;line(-.7,-.7);g.restore();}
// Brigandine: hard leather quilted in a diamond lattice, a rivet at every crossing and halfway along each seam.
function diamondStuds(g,x0,y0,w,h,step=44){for(let k=-h;k<w+h;k+=step){seam(g,[[x0+k,y0],[x0+k+h,y0+h]],2.6);seam(g,[[x0+k,y0],[x0+k-h,y0+h]],2.6);}
 for(let j=0,y=y0;y<y0+h;j++,y+=step/2)for(let x=x0+(j%2)*step/2;x<x0+w;x+=step){rivet(g,x,y,1.9);rivet(g,x+step/4,y+step/4,1.5);rivet(g,x-step/4,y+step/4,1.5);}}
// Tassets: hanging panels of riveted hard leather, each band overlapping the one below.
function tassets(g,x0,y0,w,h,pw=30,band=24){for(let x=x0;x<x0+w;x+=pw){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-1,y0,2.4,h);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(x+1.4,y0,1,h);}
 for(let y=y0+band;y<y0+h;y+=band){seam(g,[[x0,y],[x0+w,y]],2.4);for(let x=x0+4;x<x0+w;x+=7)rivet(g,x,y-4,1.1);}}
// A fauld and tassets: horizontal steel lames below the waist, each rolled edge lit (or gilt) with a rivet at each
// side.
function lames(g,x0,y0,w,h,G,band=22){
 for(let y=300+band;y<y0+h;y+=band){g.save();g.filter=`blur(${1.6*S}px)`;g.fillStyle='rgba(0,0,0,.7)';g.fillRect(x0,y+1,w,3.4);g.restore();
  g.fillStyle=G.gilt?'rgba(232,185,49,.85)':'rgba(255,255,255,.32)';g.fillRect(x0,y-1.6,w,G.gilt?2.2:1.4);for(const x of [44,206])rivet(g,x,y-6,1.6);}}
// Relief: the shape cast dark below and lit above, then filled a shade lighter than the plate.
function emboss(g,path,base){g.save();g.translate(.9,1.3);path();g.fillStyle='rgba(0,0,0,.65)';g.fill();g.translate(-1.8,-2.3);path();g.fillStyle='rgba(255,255,255,.28)';g.fill();g.restore();path();g.fillStyle=base;g.fill();}
// A wolf's head in profile, facing right (flip -1 faces left), s units across.
function wolfHead(g,x,y,s,flip=1){const P=[[0,14],[2,7],[4.5,0],[7.5,5],[10,.5],[12,6],[15,7.5],[20,9.5],[19.5,11.5],[14,12],[12.5,13.5],[11,16],[7,20],[0,20]];
 g.beginPath();P.forEach(([px,py],i)=>{const X=x+flip*(px-10)*s/20,Y=y+(py-10)*s/20;i?g.lineTo(X,Y):g.moveTo(X,Y);});g.closePath();}
// A dragon rampant, facing left, in a box s across.
function dragon(g,x,y,s){const P=[[3,10],[9,5],[12,8],[14,11],[15,3],[21,0],[25,6],[29,1],[31,9],[36,7],[32,15],[29,20],[31,27],[27,30],[25,26],[21,30],[15,34],[8,32],[10,28],[16,28],[19,23],[15,21],[11,23],[11,18],[8,14],[3,13]];
 g.beginPath();P.forEach(([px,py],i)=>{const X=x+(px-19)*s/38,Y=y+(py-17)*s/38;i?g.lineTo(X,Y):g.moveTo(X,Y);});g.closePath();}
function emblem(q,kind,cx,cy,base){const hi=shade(base,.1);
 if(kind==='dragon'){for(const r of [34,28]){q.save();q.lineWidth=3;q.translate(.9,1.3);q.strokeStyle='rgba(0,0,0,.65)';q.beginPath();q.arc(cx,cy,r,0,7);q.stroke();q.translate(-1.8,-2.3);q.strokeStyle='rgba(255,255,255,.25)';q.stroke();q.restore();q.strokeStyle=hi;q.lineWidth=2.4;q.beginPath();q.arc(cx,cy,r,0,7);q.stroke();}
  emboss(q,()=>dragon(q,cx,cy,46),hi);}
 if(kind==='wolfheads')for(const f of [-1,1])emboss(q,()=>wolfHead(q,cx-f*11,cy,20,f),hi);
 if(kind==='wolves')for(const f of [-1,1]){emboss(q,()=>wolfHead(q,cx-f*26,cy-30,44,f),hi);
  // The wolves' manes and bodies: engraved strokes down from each head.
  q.save();q.strokeStyle='rgba(0,0,0,.5)';q.lineWidth=1.2;for(let k=0;k<9;k++){const x=cx-f*(14+k*4),y=cy-10+k*2;q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x-f*6,y+18,x-f*2,y+40);q.stroke();}
  q.strokeStyle='rgba(255,255,255,.18)';for(let k=0;k<9;k++){const x=cx-f*(15+k*4),y=cy-11+k*2;q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x-f*6,y+18,x-f*2,y+40);q.stroke();}q.restore();}}
// Plate on the torso over the garment: a breastplate to the waist (keel down the 3/4 front line, rolled edges, rivets,
// an embossed emblem) and/or a steel gorget plate ending in a V over the chest, and a collar at the neck.
function armourTorso(g,box,refs,G,female){const A=G.armour,W=box[2]*S,H=box[3]*S;
 const plate=(clip,M,detail)=>{const [c,q]=mk(W,H);q.drawImage(bodyMask(refs,box,2,female),0,0);inRef(q,box);
  q.globalCompositeOperation='destination-in';clip(q);q.fillStyle='#000';q.fill();
  q.globalCompositeOperation='source-in';q.fillStyle=M.base;q.fillRect(-40,-40,320,520);
  q.globalCompositeOperation='source-atop';seed=71;weave(q,-30,-10,270,430,{tex:'metal',...M});detail(q);
  // Rolled edge: a lit rim along the plate's cut edge.
  q.save();clip(q);q.clip();q.strokeStyle=M.gilt?'rgba(232,185,49,.85)':'rgba(255,255,255,.3)';q.lineWidth=M.gilt?4:2.6;clip(q);q.stroke();q.strokeStyle='rgba(0,0,0,.55)';q.lineWidth=1.2;q.translate(0,2.4);clip(q);q.stroke();q.restore();
  q.globalCompositeOperation='source-over';
  wrapShade(c,{center:frontAt(box),warp:0,relief:reliefOf(refs,box,female),amt:female?.15:.45,hi:M.hi??.22,lo:-.62});
  g.setTransform(1,0,0,1,0,0);g.save();shadowOn(g,4,3,.55);g.drawImage(c,0,0);g.restore();inRef(g,box);};
 if(A.breast){const M=A.breast,yb=M.to||300;
  const clip=q=>{q.beginPath();q.moveTo(-40,74);q.lineTo(70,58);q.bezierCurveTo(90,72,104,80,FRONT(70),80);q.bezierCurveTo(140,80,156,72,176,56);q.lineTo(290,74);q.lineTo(290,yb-8);q.lineTo(FRONT(300),yb+8);q.lineTo(-40,yb-8);q.closePath();};
  plate(clip,M,q=>{seam(q,[[FRONT(84),86],[FRONT(150),150],[FRONT(220),220],[FRONT(296),yb]],2.2);
   if(M.emblem)emblem(q,M.emblem,FRONT(160),M.emblem==='wolves'?190:150,M.base);
   // Fluting: ridges fanning up from the waist (Maximilian); etched gilt bands down the front and sides (Greenwich);
   // a plackart, the lower plate riveted over the breast.
   if(M.fluted)for(let k=-6;k<=6;k++)if(k)seam(q,[[FRONT(300)+k*5,yb-6],[FRONT(190)+k*12,190],[FRONT(90)+k*19,86]],1.8);
   if(M.etched)for(const off of [0,-58,58]){const band=q2=>{q2.beginPath();for(let y=84;y<=yb;y+=6)q2.lineTo(FRONT(y)+off*(.6+.4*(y-84)/(yb-84))-5,y);for(let y=yb;y>=84;y-=6)q2.lineTo(FRONT(y)+off*(.6+.4*(y-84)/(yb-84))+5,y);q2.closePath();};
    band(q);q.fillStyle=gold(q,FRONT(150)+off-6,0,FRONT(150)+off+6,0);q.fill();q.save();band(q);q.clip();q.strokeStyle='rgba(40,25,5,.7)';q.lineWidth=.9;q.beginPath();for(let y=84;y<=yb;y+=2){const x=FRONT(y)+off*(.6+.4*(y-84)/(yb-84))+Math.sin(y*.35)*3.2;q.lineTo(x,y);}q.stroke();q.restore();}
   if(M.plackart){seam(q,[[-30,262],[FRONT(214),206],[280,262]],2.6);for(let k=-4;k<=4;k++){const x=FRONT(214)+k*26;rivet(q,x,206+Math.abs(k)*13.5+5,1.5);}}
   grit(q,40,100,170,150,1,M.rust||0);
   for(let x=-20;x<280;x+=12)rivet(q,x,yb-14+Math.abs(x-FRONT(300))*-.05,1.5);});}
 if(A.gorget){const M=A.gorget,v=M.v||190;
  const clip=q=>{q.beginPath();q.moveTo(-40,34);q.lineTo(290,34);q.lineTo(290,100);q.lineTo(FRONT(v),v);q.lineTo(-40,100);q.closePath();};
  plate(clip,M,q=>{for(const [x0,y0] of [[-40,100],[290,100]])for(let k=1;k<12;k++){const f=k/12;rivet(q,x0+(FRONT(v)-x0)*f,y0+(v-y0)*f-6,1.5);}
   if(M.emblem)emblem(q,M.emblem,FRONT(120),124,M.base);});}
 if(A.collar){const M=A.collar;// A collar standing round the neck; spiked scales spill from it over the chest.
  const [c,q]=mk(W,H);inRef(q,box);seed=73;
  const band=()=>{q.beginPath();q.moveTo(86,70);q.bezierCurveTo(86,42,98,28,121,28);q.bezierCurveTo(144,28,156,42,158,70);q.bezierCurveTo(140,80,104,80,86,70);q.closePath();};
  if(M.spikes){const bib=()=>{q.beginPath();q.moveTo(62,60);q.bezierCurveTo(70,40,170,40,182,60);for(let x=182;x>62;x-=10){const d=Math.abs(x-5-FRONT(90));q.lineTo(x-5,112-d*.35);q.lineTo(x-10,100-d*.35);}q.closePath();};
   q.save();shadowOn(q,4,3,.5);bib();q.fillStyle=M.base;q.fill();q.restore();q.save();bib();q.clip();
   for(let y=104;y>40;y-=7)for(let x=58+(y%14?0:3);x<188;x+=6){q.fillStyle=shade(M.base,.35);q.beginPath();q.moveTo(x,y);q.lineTo(x+6,y);q.lineTo(x+3,y+9);q.closePath();q.fill();q.fillStyle='rgba(0,0,0,.6)';q.beginPath();q.moveTo(x+3,y);q.lineTo(x+6,y);q.lineTo(x+3,y+9);q.closePath();q.fill();}
   grit(q,50,40,150,80);q.restore();}
  q.save();shadowOn(q,3,2,.5);band();q.fillStyle=M.base;q.fill();q.restore();q.save();band();q.clip();weave(q,80,24,84,60,{tex:'metal',...M});
  for(let y=36;y<70;y+=8)seam(q,[[84,y+8],[121,y+2],[160,y+8]],1.6);q.restore();
  wrapShade(c,{center:(STERNUM-box[0])*S,warp:0,hi:.2,lo:-.55});g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,0);inRef(g,box);}}

// ---------- Trim bands ----------
function trim(g,x0,y0,x1,y1,G,kind=G.trimKind){const h=y1-y0;
 if(kind==='brocade'){g.fillStyle=gold(g,x0,y0,x0,y1);g.fillRect(x0,y0,x1-x0,h);const st=Math.max(6,h*.9);g.fillStyle=G.trim;
  for(let x=x0;x<x1;x+=st){g.beginPath();g.moveTo(x+st/2,y0+h*.2);g.lineTo(x+st*.85,y0+h/2);g.lineTo(x+st/2,y0+h*.8);g.lineTo(x+st*.15,y0+h/2);g.closePath();g.fill();}return;}
 if(kind==='embroidery'){g.fillStyle=G.trim;g.fillRect(x0,y0,x1-x0,h);g.strokeStyle=G.thread==='gold'?gold(g,x0,y0,x0,y1):silver(g,x0,y0,x0,y1);g.lineWidth=Math.max(.7,h*.08);
  g.beginPath();g.moveTo(x0,y0+h*.14);g.lineTo(x1,y0+h*.14);g.moveTo(x0,y1-h*.14);g.lineTo(x1,y1-h*.14);g.stroke();
  g.beginPath();for(let x=x0;x<x1;x+=h*1.1){g.moveTo(x,y0+h/2);g.quadraticCurveTo(x+h*.27,y0+h*.28,x+h*.55,y0+h/2);g.quadraticCurveTo(x+h*.82,y0+h*.72,x+h*1.1,y0+h/2);}g.stroke();return;}
 if(kind==='fur'){g.fillStyle=G.fur||'#efe9dc';g.fillRect(x0,y0,x1-x0,h);for(let i=0;i<(x1-x0)*h/2.5;i++){g.strokeStyle=rnd()>.5?'rgba(255,255,255,.55)':'rgba(60,50,40,.3)';g.lineWidth=.6;const x=x0+rnd()*(x1-x0),y=y0+rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*2.4,y+2+rnd()*2.5);g.stroke();}
  if(G.ermine){g.fillStyle='#15120f';const e=Math.min(h,26);for(let y=y0+e*.5,r=0;y<y1;y+=e*.9,r++)for(let x=x0+e*(.4+(r%2)*.45);x<x1;x+=e*.9){g.beginPath();g.moveTo(x,y-e*.16);g.quadraticCurveTo(x+e*.1,y,x,y+e*.18);g.quadraticCurveTo(x-e*.1,y,x,y-e*.16);g.fill();}}return;}
 if(kind==='leather'){g.fillStyle=G.trim;g.fillRect(x0,y0,x1-x0,h);g.setLineDash([1.6,1.6]);g.strokeStyle='rgba(255,230,190,.4)';g.lineWidth=.7;g.beginPath();g.moveTo(x0,y0+h*.25);g.lineTo(x1,y0+h*.25);g.moveTo(x0,y1-h*.25);g.lineTo(x1,y1-h*.25);g.stroke();g.setLineDash([]);return;}
 g.fillStyle=G.trim;g.fillRect(x0,y0,x1-x0,h);}

// ---------- Limb frame ----------
// The limb's axis and, for every row across it, its left and right edge (in the axis frame).
function limbFrame(b,W,H){const [c,g]=mk(W,H);g.drawImage(b,0,0,W,H);const d=g.getImageData(0,0,W,H).data;const A=(x,y)=>{x|=0;y|=0;return x<0||y<0||x>=W||y>=H?0:d[(y*W+x)*4+3];};
 let n=0,mx=0,my=0;for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(A(x,y)>128){n++;mx+=x;my+=y;}mx/=n;my/=n;
 let sxx=0,syy=0,sxy=0;for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(A(x,y)>128){const dx=x-mx,dy=y-my;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy;}
 const ang=.5*Math.atan2(2*sxy,sxx-syy);let ex=Math.cos(ang),ey=Math.sin(ang);if(Math.abs(ey)<Math.abs(ex)){[ex,ey]=[-ey,ex];}if(ey<0){ex=-ex;ey=-ey;}
 const nx=ey,ny=-ex;// across the limb, pointing to the picture's right (the front of the limb)
 const P=(h,t)=>[mx+h*nx+t*ex,my+h*ny+t*ey];let t0=1e9,t1=-1e9;
 for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(A(x,y)>128){const t=(x-mx)*ex+(y-my)*ey;t0=Math.min(t0,t);t1=Math.max(t1,t);}
 const rows=[];const R=Math.max(W,H);for(let t=t0-2;t<=t1+2;t+=1.5){let l=null,r=null;for(let h=-R;h<=R;h+=1){const [x,y]=P(h,t);if(A(x,y)>40){if(l===null)l=h;r=h;}}if(l!==null)rows.push([t,l,r]);}
 return {mx,my,ex,ey,nx,ny,t0,t1,rows,local:g2=>g2.setTransform(nx,ny,ex,ey,mx,my)};}
const vt=(F,v)=>F.t0+v*(F.t1-F.t0);
const edgeAt=(F,t)=>{let best=F.rows[0];for(const r of F.rows)if(Math.abs(r[0]-t)<Math.abs(best[0]-t))best=r;return best;};


// Lights the limb pixel by pixel: u runs 0 to 1 across each row of the limb (its own edges at that height), so the
// cylinder light and the folds follow the limb's contour. kfn(u) returns a shade amount (-1 dark .. 1 light).
function shadeLimb(g,F,W,H,base,t0,t1,kfn){const img=g.getImageData(0,0,W,H),d=img.data;const n=parseInt(base.slice(1),16),B=[n>>16,(n>>8)&255,n&255];
 const rows=F.rows;const edges=t=>{let i=0;while(i<rows.length-2&&rows[i+1][0]<t)i++;const a=rows[i],b=rows[Math.min(i+1,rows.length-1)];const f=b[0]===a[0]?0:Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x-F.mx,dy=y-F.my,t=dx*F.ex+dy*F.ey;if(t<t0||t>t1)continue;const h=dx*F.nx+dy*F.ny;const [l,r]=edges(t);const u=Math.max(0,Math.min(1,(h-l)/Math.max(1,r-l)));
  const k=kfn(u,t);const i=(y*W+x)*4;for(let c=0;c<3;c++)d[i+c]=Math.max(0,Math.min(255,Math.round(k>0?B[c]+(255-B[c])*k:B[c]*(1+k))));d[i+3]=255;}
 g.putImageData(img,0,0);}
const cyl=(u,{hi=.14,lo=-.42,at=.58}={})=>hi*Math.exp(-(((u-at)/.24)**2))+lo*(Math.abs(2*u-1)**3);
const foldK=(u,at,w=.09,amt=.22)=>at.reduce((k,f)=>k-amt*Math.exp(-(((u-f)/w)**2)),0);
// A garment sleeve or leg: cloth from v0 to v1 lit row by row, the weave and folds along the limb, a cuff band, and
// (shoulders) the hood's capelet over the top.
function drawSleeve(g,b,W,H,part,G){if(G.arms&&/Arm|Shoulder/.test(part))G={...G,...G.arms};if(G.legs&&/Thigh|Shin/.test(part))G={...G,...G.legs};G={...G,z:S};const F=limbFrame(b,W,H);const arm=/Arm/.test(part),sh=/Shoulder/.test(part),thigh=/Thigh/.test(part),shin=/Shin/.test(part);
 const v1=arm?G.cuff??.86:1;const ta=vt(F,0)-4,tb=vt(F,v1);
 shadeLimb(g,F,W,H,G.base,ta,tb+1,u=>cyl(u,G.nap?{hi:.05,lo:-.45}:G.tex==='metal'?{hi:.3,lo:-.55}:undefined)+foldK(u,sh?[.36]:[.3,.68],.09,G.nap?.12:G.tex==='metal'?.04:.22));
 F.local(g);g.save();g.beginPath();g.rect(-400,ta,800,tb-ta+1);g.clip();
 const L=Math.max(W,H)*1.5;g.globalCompositeOperation='source-atop';weave(g,-L/2,ta,L,tb-ta+2,G);g.restore();
 // Cuisses: a ridge down the thigh plate and the poleyn, a cup over the knee with a wing at its side.
 if(thigh&&G.legs){g.save();g.globalCompositeOperation='source-atop';
  if(G.tex==='metal'){const [,l,r]=edgeAt(F,F.t0+(F.t1-F.t0)*.5);seam(g,[[(l+r)/2,ta+20],[(l+r)/2,F.t1-(F.t1-F.t0)*.2]],2.4);}
  if(G.poleyn){const tk=F.t1-(F.t1-F.t0)*.08;const [,l,r]=edgeAt(F,tk);const cc=(l+r)/2,rx=(r-l)*.62,ry=(F.t1-F.t0)*.11;
   g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=6;g.shadowOffsetY=3;g.beginPath();g.ellipse(cc,tk,rx,ry,0,0,7);g.fillStyle=shade(G.base,.05);g.fill();g.restore();
   g.save();g.beginPath();g.ellipse(cc,tk,rx,ry,0,0,7);g.clip();weave(g,cc-rx,tk-ry,2*rx,2*ry,G);const gr=g.createRadialGradient(cc-rx*.3,tk-ry*.3,1,cc,tk,rx);gr.addColorStop(0,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=gr;g.fillRect(cc-rx,tk-ry,2*rx,2*ry);g.restore();
   g.strokeStyle=G.gilt?'rgba(232,185,49,.85)':'rgba(255,255,255,.35)';g.lineWidth=2.6;g.beginPath();g.ellipse(cc,tk,rx*.8,ry*.78,0,0,7);g.stroke();rivet(g,cc,tk,3.2);
   for(const d of [-1,1]){const t=tk+d*ry*1.25;seam(g,[[l-6,t],[(l+r)/2,t+4],[r+6,t]],3);}}
  g.restore();}
 // Greaves: a ridge down the shin and two lames at the ankle.
 if(shin&&G.legs&&G.tex==='metal'){g.save();g.globalCompositeOperation='source-atop';const Lt=F.t1-F.t0;const [,l,r]=edgeAt(F,F.t0+Lt*.5);
  seam(g,[[(l+r)/2+2,F.t0+Lt*.08],[(l+r)/2+2,F.t1-Lt*.16]],2.6);for(const f of [.88,.95]){const t=F.t0+Lt*f;seam(g,[[-400,t],[400,t]],2.8);}g.restore();}
 // Cuff at the wrist and hem of a long robe's legs.
 if(arm&&G.cuffKind!=='none'){const t=tb,ch=(F.t1-F.t0)*.1;const [,l,r]=edgeAt(F,t-ch/2);g.save();g.beginPath();g.moveTo(l-3,t-ch);g.quadraticCurveTo((l+r)/2,t-ch+3,r+3,t-ch);g.lineTo(r+3,t+2);g.lineTo(l-3,t+2);g.closePath();g.clip();
  g.globalCompositeOperation='source-atop';trim(g,l-4,t-ch,r+4,t+3,G,G.cuffKind||G.trimKind);g.restore();
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.beginPath();g.moveTo(l,t-ch);g.quadraticCurveTo((l+r)/2,t-ch+3,r,t-ch);g.globalCompositeOperation='source-atop';g.stroke();}
 // The hood's capelet lies over the top of the shoulder and ends in a soft edge (dagged on the ranger's gugel).
 if(sh&&G.capelet){const C=G.capelet;const te=vt(F,C.v||.42);g.save();g.globalCompositeOperation='source-atop';
  const path=()=>{g.beginPath();g.moveTo(-400,ta-10);g.lineTo(400,ta-10);const [,l,r]=edgeAt(F,te);g.lineTo(r+6,te-2);
   if(C.dag){const n=4,w=(r-l+12)/n;for(let i=n;i>0;i--){const x=l-6+i*w;g.quadraticCurveTo(x-w/2,te+w*.9,x-w,te);}}else g.quadraticCurveTo((l+r)/2,te+8,l-6,te-4);g.closePath();};
  // Shadow it casts on the sleeve, then the capelet cloth.
  g.save();g.translate(0,3);path();g.fillStyle='rgba(0,0,0,.28)';g.fill();g.restore();
  path();g.clip();{const [cc,cg]=mk(W,H);shadeLimb(cg,F,W,H,C.base||G.base,F.t0-20,te+30,u=>cyl(u,{hi:.2,lo:-.4})+foldK(u,[.5],.12,.15));g.setTransform(1,0,0,1,0,0);g.drawImage(cc,0,0);F.local(g);}
  weave(g,-200,ta-10,400,te-ta+30,{...G,...C});if(C.trimKind){const [,l,r]=edgeAt(F,te);g.restore();g.save();g.globalCompositeOperation='source-atop';path();g.lineWidth=5;g.strokeStyle=C.trim||G.trim;g.stroke();}
  g.restore();}
 g.setTransform(1,0,0,1,0,0);
 // Keep a little of the limb's own shading (muscle and elbow) so the cloth hugs it, then cut to its outline.
 g.globalCompositeOperation='multiply';g.globalAlpha=.18;g.drawImage(b,0,0,W,H);g.globalAlpha=1;
 g.globalCompositeOperation='destination-in';g.drawImage(b,0,0,W,H);g.globalCompositeOperation='source-over';}

// ---------- Contour shading for the torso, waist and skirt ----------
// Every row of a garment layer is treated as a slice of a cylinder from its own left edge to its right edge, with the
// front of the body (the sternum line) as its middle. wrapShade remaps the flat painting onto that cylinder, so folds,
// laces, panels and emblems bunch up as they turn away round the sides and horizontal bands curve, then lights it
// row by row and adds the body's own relief (chest, ribs, waist) measured from the rig's torso picture.
function rowEdges(d,W,H){const L=new Float32Array(H).fill(-1),R=new Float32Array(H).fill(-1);
 for(let y=0;y<H;y++){const o=y*W;for(let x=0;x<W;x++)if(d[(o+x)*4+3]>60){if(L[y]<0)L[y]=x;R[y]=x;}}
 // Smoothed over a few rows so a notch (the neck, an armhole) doesn't kink the light.
 const sm=A=>{const B=new Float32Array(H);for(let y=0;y<H;y++){if(A[y]<0){B[y]=-1;continue;}let t=0,n=0;for(let k=-9;k<=9;k++){const v=A[y+k];if(v!==undefined&&v>=0){t+=v;n++;}}B[y]=t/n;}return B;};
 return [sm(L),sm(R)];}
function wrapShade(c,{edges=null,center=null,warp=1,bow=0,hi=.16,lo=-.55,at=.12,relief=null,amt=0}={}){
 const W=c.width,H=c.height,g=c.getContext('2d');const img=g.getImageData(0,0,W,H),d=img.data,src=warp?new Uint8ClampedArray(d):null;
 const [L,R]=rowEdges(edges?edges.getContext('2d').getImageData(0,0,W,H).data:d,W,H);
 for(let y=0;y<H;y++){const l=L[y],r=R[y];if(l<0||r-l<4)continue;let cx=center==null?(l+r)/2:typeof center==='function'?center(y):center;cx=Math.max(l+(r-l)*.2,Math.min(r-(r-l)*.2,cx));const hl=cx-l,hr=r-cx;
  for(let x=0;x<W;x++){const i=(y*W+x)*4;if(!d[i+3])continue;const s=Math.max(-1,Math.min(1,x<cx?(x-cx)/hl:(x-cx)/hr));
   if(warp){const a=Math.asin(s)*2/Math.PI;const tx=Math.round(x+warp*(cx+a*(a<0?hl:hr)-x)),ty=Math.round(y-bow*Math.sqrt(1-s*s));
    if(tx>=0&&ty>=0&&tx<W&&ty<H){const j=(ty*W+tx)*4;if(src[j+3]>0){d[i]=src[j];d[i+1]=src[j+1];d[i+2]=src[j+2];}}}
   let k=hi*Math.exp(-(((s-at)/.55)**2))+lo*(Math.abs(s)**2.4);if(relief)k+=amt*relief[y*W+x];k=Math.max(-.85,Math.min(.6,k));
   for(let q=0;q<3;q++){const v=d[i+q];d[i+q]=k>0?v+(255-v)*k:v*(1+k);}}}
 g.putImageData(img,0,0);}
// The body's relief from the torso picture's own shading: fine detail (pecs, ribs, the bust) minus the broad shape,
// so the cloth lifts over the chest and sinks under it.
function reliefOf(refs,box,female){const W=box[2]*S,H=box[3]*S;const lum=blur=>{const [c,g]=mk(W,H);g.filter=`blur(${blur}px)`;inRef(g,box);
  g.drawImage(female?refs.torsoF:refs.torso,0,0);
  const d=g.getImageData(0,0,W,H).data;const o=new Float32Array(W*H);for(let i=0;i<W*H;i++)o[i]=d[i*4+3]>20?(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11):NaN;return o;};
 const a=lum(3),b=lum(30),o=new Float32Array(W*H);for(let i=0;i<W*H;i++){const v=(a[i]-b[i])/30;o[i]=isNaN(v)?0:Math.max(-1,Math.min(1,v));}return o;}
// Folds that hang from the body: pulls from the armpits to the waist and the cloth blousing over the belt.
function drape(g,G){g.save();g.filter=`blur(${2.2*S}px)`;g.lineCap='round';const dk=rgba(shade(G.base,-.75),.42),lt=rgba(shade(G.base,.5),.26);
 const st=(p,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(...p[0]);g.bezierCurveTo(...p[1],...p[2],...p[3]);g.stroke();};
 const pulls=[[[34,120],[50,170],[66,220],[88,280]],[[198,114],[190,168],[178,222],[160,280]],[[52,206],[70,236],[86,262],[104,288]],[[186,206],[172,236],[160,262],[146,288]]];
 for(const p of pulls){st(p,dk,5);st(p.map(([x,y])=>[x+(x<124?7:-7),y]),lt,3.5);}
 for(const x of [84,106,128,150,170]){const p=[[x,252],[x+3,268],[x-2,282],[x+1,300]];st(p,dk,3.5);st(p.map(([a,b2])=>[a+5,b2]),lt,2.5);}
 g.restore();}
function bodyMask(refs,box,grow=0,female=false){const [c,g]=mk(box[2]*S,box[3]*S);inRef(g,box);
 if(female){g.drawImage(refs.torsoF,0,0);g.beginPath();g.ellipse(BUST.far[0],BUST.far[1],BUST.far[2],BUST.far[3],0,0,7);g.fill();}else{g.drawImage(refs.torso,0,0);g.globalCompositeOperation='destination-in';g.drawImage(refs.buff,0,0);}
 if(grow){const [c2,g2]=mk(c.width,c.height);for(let a=0;a<16;a++)g2.drawImage(c,Math.cos(a/16*6.283)*grow*S,Math.sin(a/16*6.283)*grow*S);g2.drawImage(c,0,0);return c2;}return c;}
function inRef(g,box){g.setTransform(S,0,0,S,-box[0]*S,-box[1]*S);}
let PELVIS_AT=[0,0];
const STERNUM=124;
// The bust in this 3/4 view: the near breast left of the front line, the far one at the far edge, where it shows as a
// bulge in the silhouette (as the rig's feminine shirts are cut). [x, y, rx, ry] in torso pixels.
const BUST={near:[116,170,30,23],far:[186,166,17,25]};
// Shading for the bust, after the wrap: only the lower half has form. A soft shadow under each, the cloth darkening as
// it turns under, and a little light on the lower front; nothing at the top, so it rises out of the chest.
function bustShade(c,box){const [l,q]=mk(c.width,c.height);inRef(q,box);
 for(const [k,[x,y,rx,ry]] of Object.entries(BUST)){const far=k==='far';
  q.save();q.filter=`blur(${2.6*S}px)`;q.beginPath();q.ellipse(x,y+6,rx*1.04,ry,0,far?-.2:.05,far?Math.PI*.62:Math.PI*.95);q.ellipse(x,y,rx,ry,0,far?Math.PI*.62:Math.PI*.95,far?-.2:.05,true);q.closePath();q.fillStyle='rgba(20,8,4,.42)';q.fill();q.restore();
  q.save();q.beginPath();q.ellipse(x,y,rx,ry,0,0,7);q.clip();q.filter=`blur(${3*S}px)`;const gr=q.createLinearGradient(0,y-ry*.1,0,y+ry);gr.addColorStop(0,'rgba(20,8,4,0)');gr.addColorStop(1,'rgba(20,8,4,.22)');q.fillStyle=gr;q.fillRect(x-rx-8,y-ry*.1,2*rx+16,ry*1.4);
   const hl=q.createRadialGradient(x+rx*.15,y+ry*.15,1,x+rx*.15,y+ry*.15,rx*.8);hl.addColorStop(0,'rgba(255,255,255,.13)');hl.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=hl;q.fillRect(x-rx,y-ry*.2,2*rx,ry*1.3);q.restore();}
 const g=c.getContext('2d');g.save();g.globalCompositeOperation='source-atop';g.drawImage(l,0,0);g.restore();}
// The front of the body in this 3/4 view: where the rig's own button-down shirt carries its buttons. It leaves the
// neck at x 121 and swings out to x 150 over the chest, so plackets, laces, buttons, emblems and the V-neck follow it
// instead of sitting in the middle of the picture. Details are drawn on a straight line at STERNUM, then each row is
// slid across to this line before the wrap.
const FRONT=y=>y<=90?121:y>=175?150+(y-175)*.02:121+29*(1-Math.cos(Math.PI*(y-90)/85))/2;
function shiftRows(c,box,dx,alphaToo=false){const W=c.width,H=c.height,g=c.getContext('2d');const img=g.getImageData(0,0,W,H),d=img.data,src=new Uint8ClampedArray(d);
 for(let y=0;y<H;y++){const k=Math.round(dx(box[1]+y/S)*S);if(!k)continue;for(let x=0;x<W;x++){const i=(y*W+x)*4,sx=x-k;
  if(sx<0||sx>=W){if(alphaToo)d[i+3]=0;continue;}const j=(y*W+sx)*4;if(alphaToo){for(let q=0;q<4;q++)d[i+q]=src[j+q];}else if(src[j+3]){d[i]=src[j];d[i+1]=src[j+1];d[i+2]=src[j+2];}}}
 g.putImageData(img,0,0);}
const frontAt=box=>y=>(FRONT(box[1]+y/S)-box[0])*S;
function belt(g,x0,x1,y0,G){const k=G.belt;if(!k)return;const SAG=5;
 // Height of the belt line at x: it sags towards the front, so studs, knots and the buckle sit on the curve.
 const Y=x=>{const t=(x-x0)/(x1-x0);return y0+4*SAG*t*(1-t);};let y=y0;
 if(k==='rope'){g.save();g.lineWidth=6;g.strokeStyle='#b89a66';g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo((x0+x1)/2,y+SAG*2,x1,y);g.stroke();
  g.lineWidth=1.1;g.strokeStyle='rgba(90,66,30,.7)';for(let x=x0;x<x1;x+=4){const y=Y(x);g.beginPath();g.moveTo(x,y-3);g.lineTo(x+3,y+3);g.stroke();}
  const kx=x0+(x1-x0)*.6;y=Y(kx);g.fillStyle='#a8874f';g.beginPath();g.arc(kx,y+2,4.5,0,7);g.fill();g.lineWidth=3.6;g.strokeStyle='#b89a66';g.beginPath();g.moveTo(kx,y+4);g.quadraticCurveTo(kx-3,y+30,kx+1,y+50);g.moveTo(kx+2,y+4);g.quadraticCurveTo(kx+7,y+26,kx+6,y+42);g.stroke();
  g.fillStyle='#8a6c3a';for(const [x,yy] of [[kx+1,y+52],[kx+6,y+44]]){g.beginPath();g.ellipse(x,yy,2.4,3.4,0,0,7);g.fill();}g.restore();return;}
 if(k==='sash'){g.save();g.lineWidth=12;g.strokeStyle=G.sash;g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo((x0+x1)/2,y+SAG*2,x1,y);g.stroke();
  g.lineWidth=1;g.strokeStyle='rgba(0,0,0,.25)';for(const d of [-3,1,4]){g.beginPath();g.moveTo(x0,y+d);g.quadraticCurveTo((x0+x1)/2,y+SAG*2+d,x1,y+d);g.stroke();}
  const kx=x0+(x1-x0)*.3;y=Y(kx);g.fillStyle=G.sash;shadowOn(g,2,1);g.beginPath();g.moveTo(kx-5,y);g.lineTo(kx+5,y);g.lineTo(kx+9,y+58);g.lineTo(kx-1,y+56);g.closePath();g.fill();g.beginPath();g.moveTo(kx-3,y);g.lineTo(kx+6,y);g.lineTo(kx-2,y+48);g.lineTo(kx-10,y+46);g.closePath();g.fill();shadowOff(g);g.restore();return;}
 const col=G.beltColor||(k==='gold'?'#5a1f14':'#4a2e1a'),w=9;g.save();shadowOn(g,2,1);g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo((x0+x1)/2,y+SAG*2,x1,y);g.stroke();shadowOff(g);
 g.lineWidth=.7;g.setLineDash([1.6,1.4]);g.strokeStyle='rgba(255,230,190,.35)';for(const d of [-w*.32,w*.32]){g.beginPath();g.moveTo(x0,y+d);g.quadraticCurveTo((x0+x1)/2,y+SAG*2+d,x1,y+d);g.stroke();}g.setLineDash([]);
 if(k==='gold')for(let x=x0+8;x<x1;x+=15){const y=Y(x);g.fillStyle=gold(g,x-4,y-4,x+4,y+4);g.beginPath();g.roundRect(x-3.5,y-3.5,7,7,1.5);g.fill();}
 const bx=x0+(x1-x0)*.6;y=Y(bx);g.fillStyle=k==='gold'?gold(g,bx-8,y-8,bx+8,y+8):silver(g,bx-8,y-8,bx+8,y+8);g.beginPath();g.roundRect(bx-7,y-7,14,14,3);g.fill();g.fillStyle=col;g.fillRect(bx-3.5,y-3.5,7,7);
 // The belt's long tail, hanging from the buckle (a 14th-century fashion).
 if(G.tail){g.fillStyle=col;g.beginPath();g.moveTo(bx+2,y+3);g.lineTo(bx+9,y+3);g.lineTo(bx+8,y+62);g.lineTo(bx+3,y+62);g.closePath();g.fill();g.fillStyle=k==='gold'?gold(g,bx,y+56,bx+10,y+66):silver(g,bx,y+56,bx+10,y+66);g.fillRect(bx+2,y+58,8,8);}
 for(const p of G.hang||[]){const x=x0+(x1-x0)*p.at;y=Y(x);shadowOn(g,2,1.5);
  if(p.kind==='pouch'){g.fillStyle='#5b3a22';g.beginPath();g.moveTo(x-10,y+4);g.lineTo(x+10,y+4);g.quadraticCurveTo(x+13,y+30,x,y+32);g.quadraticCurveTo(x-13,y+30,x-10,y+4);g.fill();shadowOff(g);
   g.fillStyle='#46291a';g.beginPath();g.moveTo(x-11,y+3);g.lineTo(x+11,y+3);g.quadraticCurveTo(x+8,y+16,x,y+18);g.quadraticCurveTo(x-8,y+16,x-11,y+3);g.fill();g.fillStyle=silver(g,x-2,y+13,x+2,y+17);g.beginPath();g.arc(x,y+15,2,0,7);g.fill();}
  if(p.kind==='scroll'){g.fillStyle='#e8dcc0';g.save();g.translate(x,y+20);g.rotate(.25);g.fillRect(-4,-16,8,32);g.fillStyle='#b39c74';g.fillRect(-5,-17,10,3);g.fillRect(-5,14,10,3);g.fillStyle='#8c1d1d';g.fillRect(-4.5,-2,9,3);g.restore();}
  if(p.kind==='knife'){g.save();g.translate(x,y+4);g.rotate(.18);g.fillStyle='#3b2414';g.fillRect(-4,0,8,30);g.fillStyle=silver(g,-4,30,4,30);g.beginPath();g.moveTo(-3,30);g.lineTo(3,30);g.lineTo(0,46);g.closePath();g.fill();g.fillStyle=gold(g,-6,-2,6,2);g.fillRect(-6,-2,12,4);g.restore();}
  if(p.kind==='keys'){g.strokeStyle=silver(g,x-6,y,x+6,y+30);g.lineWidth=1.6;g.beginPath();g.arc(x,y+10,5,0,7);g.stroke();for(const [dx,len] of [[-4,20],[1,24],[5,17]]){g.beginPath();g.moveTo(x+dx,y+14);g.lineTo(x+dx,y+14+len);g.lineTo(x+dx+3,y+14+len);g.stroke();}}
  shadowOff(g);}
 g.restore();}
// Everything below the belt is one layer in torso pixels (pelvis outline plus the skirt), wrapped and lit once; the
// pelvis and skirt pictures each show their part of it, so no seam shows between them.
const LOWBOX=[-70,230,390,560];
// The waist in torso pixels: between the masculine (57-198) and feminine (66-185) torsos' edges at the belt, so the
// skirt and belt start at the body's width and curve out over the hips instead of jutting out at the sides.
const WAIST=[63,190];
function skirtPath(g,G){const hem=G.hem||560,flare=G.flare??0,hc=Math.max(hem-90,380+(hem-380)*.4);g.beginPath();g.moveTo(WAIST[0],296);g.bezierCurveTo(100,290,160,290,WAIST[1],296);g.bezierCurveTo(WAIST[1]+18,314,220,346,220,380);g.bezierCurveTo(226,Math.min(430,hc),232+flare,hc,236+flare,hem);
 if(G.points){const n=G.points,x0=236+flare,x1=20-flare;for(let i=0;i<n;i++){const xa=x0+(x1-x0)*i/n,xm=x0+(x1-x0)*(i+.5)/n,xb=x0+(x1-x0)*(i+1)/n,y=x=>hem+48*((x-x1)/(x0-x1))*(1-(x-x1)/(x0-x1));g.lineTo(xm,y(xm)+10);g.lineTo(xb,y(xb)-1);}}
 else g.quadraticCurveTo(130,hem+24,20-flare,hem);g.bezierCurveTo(24-flare,hc,32,Math.min(430,hc),38,380);g.bezierCurveTo(38,346,WAIST[0]-18,314,WAIST[0],296);g.closePath();}
function lowerLayer(refs,G0){if(G0.coat){const inner=lowerLayer(refs,{...G0,...G0.inner,coat:null});const coat=coatSkirt(G0);const g=inner.getContext('2d');
  // The coat's shadow falls only on the garment under it, never on the empty space below that garment's hem.
  g.save();g.globalCompositeOperation='source-atop';g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=4*S;g.drawImage(coat,0,0);g.restore();g.drawImage(coat,0,0);return inner;}
 const G=G0;const box=LOWBOX,hem=G.hem||560,flare=G.flare??0;const [c,g]=mk(box[2]*S,box[3]*S);inRef(g,box);seed=7;
 g.save();g.translate(...PELVIS_AT);for(let a=0;a<12;a++)g.drawImage(refs.pelvis,Math.cos(a/12*6.283)*3,Math.sin(a/12*6.283)*3);g.restore();
 skirtPath(g,G);g.fillStyle='#000';g.fill();
 g.globalCompositeOperation='source-in';g.fillStyle=G.base;g.fillRect(box[0],box[1],box[2],box[3]);g.globalCompositeOperation='source-atop';
 weave(g,box[0],box[1],box[2],box[3],G);if(G.quilt)quilt(g,box[0],box[1],box[2],box[3],G);
 if(G.panel){g.fillStyle=G.panel;g.fillRect(96,240,58,440);}
 // Folds fan out from the belt to the hem, wider and deeper towards the hem.
 if(G.tex!=='metal'){g.save();g.filter=`blur(${2.5*S}px)`;}else g.save();for(const f of (G.tex==='metal'?[]:[.08,.22,.36,.5,.64,.78,.92])){const xt=50+f*150,xb=20-flare+f*(216+2*flare),w=5+8*Math.abs(f-.5)+flare*.3;
  g.fillStyle=rgba(shade(G.base,-.8),.4);g.beginPath();g.moveTo(xt-1,312);g.lineTo(xt+1,312);g.lineTo(xb+w*.3,hem+24);g.lineTo(xb-w,hem+24);g.closePath();g.fill();
  g.fillStyle=rgba(shade(G.base,.5),.24);g.beginPath();g.moveTo(xt+2,312);g.lineTo(xt+3,312);g.lineTo(xb+w*1.3,hem+24);g.lineTo(xb+w*.5,hem+24);g.closePath();g.fill();}g.restore();
 if(G.split){g.fillStyle=shade(G.base,-.7);g.beginPath();g.moveTo(130,hem-120);g.lineTo(137,hem+24);g.lineTo(123,hem+24);g.closePath();g.fill();}
 g.globalCompositeOperation='source-over';
 shiftRows(c,box,()=>FRONT(300)-STERNUM-2);
 wrapShade(c,{center:(FRONT(300)-box[0])*S,bow:3*S,hi:G.hi??.16,lo:-.6});
 // The hem band, drawn on the curved hem after the wrap and lit with the same rows.
 const [t,tg]=mk(c.width,c.height);inRef(tg,box);tg.save();skirtPath(tg,G);tg.clip();tg.beginPath();tg.moveTo(-60,hem-15);tg.quadraticCurveTo(130,hem+10,320,hem-15);tg.lineTo(320,hem+40);tg.lineTo(-60,hem+40);tg.closePath();tg.clip();
 if(!G.points&&G.tex!=='metal')trim(tg,-60,hem-20,320,hem+30,G,G.hemKind||G.trimKind);tg.restore();wrapShade(t,{edges:c,warp:0,hi:.22,lo:-.6});g.setTransform(1,0,0,1,0,0);g.drawImage(t,0,0);
 return c;}
// Heavy shaggy fur (a bearskin or sheepskin mantle): a dark under-layer, then thousands of strands in clumps, each one
// dark at the root and lit at the tip, laid from the bottom row up so the upper fur lies over the lower, and the
// clumps at the edge hang past the outline so the silhouette is ragged and thick. flow(x, y) gives the strands'
// direction in the current frame. path draws the outline in the current frame.
function shaggyFur(q,path,F){const {root='#1a1612',mid='#4a4239',tip='#9a9080',len=16,flow,density=1}=F;
 q.save();path();q.fillStyle=root;q.shadowColor='rgba(0,0,0,.55)';q.shadowBlur=6*S;q.shadowOffsetY=4*S;q.fill();q.restore();
 const m=q.getTransform();const inv=m.inverse();path();const bb=F.bbox;const pts=[];
 const n=Math.round((bb[2]-bb[0])*(bb[3]-bb[1])/(9*(F.w||1)**2)*density);
 for(let i=0;i<n;i++){const x=bb[0]+rnd()*(bb[2]-bb[0]),y=bb[1]+rnd()*(bb[3]-bb[1]);const P=m.transformPoint({x,y});if(q.isPointInPath(P.x,P.y))pts.push([x,y]);}
 pts.sort((a,b)=>b[1]-a[1]);q.save();q.lineCap='round';
 const R2=hex=>{const v=parseInt(hex.slice(1),16);return [v>>16,(v>>8)&255,v&255];};const [r0,r1,r2]=[R2(root),R2(mid),R2(tip)];
 const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
 for(const [x,y] of pts){const [dx,dy]=flow(x,y);const L=len*(.55+rnd()*.7);const lit=Math.max(0,Math.min(1,.35+.5*rnd()-.25*Math.abs(dx)));
  for(let k=0;k<5;k++){const sc=F.w||1,ox=x+(rnd()-.5)*4*sc,oy=y+(rnd()-.5)*3*sc,ll=L*(.7+rnd()*.5),bend=(rnd()-.5)*.6;
   const ex=ox+(dx+bend*dy)*ll,ey=oy+(dy-bend*dx)*ll;const g2=q.createLinearGradient(ox,oy,ex,ey);
   const c1=mix(r0,r1,.6),c2=mix(r1,r2,lit);g2.addColorStop(0,`rgb(${c1})`);g2.addColorStop(1,`rgb(${c2})`);
   q.strokeStyle=g2;q.lineWidth=(.8+rnd()*1.4)*sc;q.beginPath();q.moveTo(ox,oy);q.quadraticCurveTo(ox+dx*ll*.5+bend*4,oy+dy*ll*.5,ex,ey);q.stroke();}}
 q.restore();}
// Gambeson quilting: stitched channels running down the garment, each one puffed between its seams.
function quilt(g,x0,y0,w,h,G,step=15){g.save();for(let x=x0;x<x0+w;x+=step){g.filter=`blur(${1.4*S}px)`;g.fillStyle=rgba(shade(G.base,.45),.22);g.fillRect(x+step*.25,y0,step*.45,h);
  g.filter='none';g.strokeStyle=rgba(shade(G.base,-.75),.55);g.lineWidth=1.2;g.setLineDash([2.2,1.6]);g.beginPath();g.moveTo(x,y0);g.lineTo(x,y0+h);g.stroke();}g.setLineDash([]);g.restore();}
// The open coat's front opening: its half-width at torso row y (narrow at the neck, wider at the waist and hem).
function openW(y,O){const [a,b,c]=O.open;return y<300?a+(b-a)*Math.max(0,y-60)/240:b+(c-b)*Math.min(1,(y-300)/((O.hem||600)-300));}
function openPath(q,O,y0,y1){const fx=y=>FRONT(Math.min(y,300));q.beginPath();q.moveTo(fx(y0)-openW(y0,O),y0);for(let y=y0;y<=y1;y+=6)q.lineTo(fx(y)-openW(y,O),y);for(let y=y1;y>=y0;y-=6)q.lineTo(fx(y)+openW(y,O),y);q.closePath();}
// A band along each edge of the opening (fur, braid or a facing), inside the coat.
function openEdges(q,O,G,y0,y1){const k=O.edge||12,fx=y=>FRONT(Math.min(y,300));for(const sd of [-1,1]){q.save();q.beginPath();
  for(let y=y0;y<=y1;y+=6)q.lineTo(fx(y)+sd*openW(y,O),y);for(let y=y1;y>=y0;y-=6)q.lineTo(fx(y)+sd*(openW(y,O)+k),y);q.closePath();q.clip();
  const kind=O.trimKind||G.trimKind;
  if(kind==='fur'||kind==='leather'||kind==='plain')trim(q,fx(y0)-200,y0,fx(y0)+200,y1+20,{...G,fur:O.fur,ermine:false},kind);
  else{// Brocade or embroidery down the edge: a facing in the trim colour with a line of gold or silver along it.
   q.fillStyle=kind==='brocade'?gold(q,fx(y0)-200,0,fx(y0)+200,0):G.trim;q.fillRect(fx(y0)-200,y0,400,y1-y0+20);
   q.strokeStyle=G.thread==='silver'?'#d9dde4':'#e8b931';q.lineWidth=1.4;q.setLineDash([3,2]);q.beginPath();for(let y=y0;y<=y1;y+=6)q.lineTo(fx(y)+sd*(openW(y,O)+k/2),y);q.stroke();q.setLineDash([]);}
  q.restore();}}
// Shaggy fur along the opening's edges (a bearskin coat's lapels): strands hang down and a little outward, and the
// clumps spill past the edge so the line is ragged.
function furEdges(q,O,G,y0,y1){const k=O.edge||12,fx=y=>FRONT(Math.min(y,300));seed=53+y0;
 for(const sd of [-1,1]){const path=()=>{q.beginPath();for(let y=y0;y<=y1;y+=6)q.lineTo(fx(y)+sd*openW(y,O),y);for(let y=y1;y>=y0;y-=6)q.lineTo(fx(y)+sd*(openW(y,O)+k),y);q.closePath();};
  const xs=[fx(y0)-openW(y1,O)-k-10,fx(y0)+openW(y1,O)+k+10];
  shaggyFur(q,path,{root:G.furRoot||'#15110d',mid:G.furMid||'#3e352b',tip:G.furTip||'#8d8274',len:11,w:.8,density:1.2,bbox:[xs[0],y0,xs[1],y1],
   flow:()=>{const a=Math.PI/2-sd*.35;return [Math.cos(a),Math.sin(a)];}});}}
// A deep band of shaggy fur round the coat's hem, hanging past it.
function furHem(g,O,G,hem,fl){seed=61;const path=()=>{g.beginPath();hemTrace(g,O,hem,fl,-1,22);hemTrace(g,O,hem,fl,1);g.closePath();};
 shaggyFur(g,path,{root:G.furRoot||'#15110d',mid:G.furMid||'#3e352b',tip:G.furTip||'#8d8274',len:13,w:.85,density:1.2,bbox:[6-fl,hem-26,250+fl,hem+24],
  flow:x=>{const a=Math.PI/2+(x-130)/900;return [Math.cos(a),Math.sin(a)];}});}
// The coat over the torso: the garment's outline a little larger than the body, minus the opening, lit as the body.
function coatTorso(refs,box,G,female){const O=G.coat,W=box[2]*S,H=box[3]*S;const [c,q]=mk(W,H);q.drawImage(bodyMask(refs,box,5,female),0,0);inRef(q,box);
 q.globalCompositeOperation='destination-out';openPath(q,O,40,460);q.fill();q.globalCompositeOperation='source-in';q.fillStyle=G.base;q.fillRect(-40,-40,320,520);
 q.globalCompositeOperation='source-atop';seed=23;weave(q,-30,-10,270,430,G);drape(q,G);if(G.quilt)quilt(q,-30,-10,270,430,G);if(!O.shaggy)openEdges(q,O,G,40,460);
 q.globalCompositeOperation='source-over';if(O.shaggy)furEdges(q,O,G,40,440);wrapShade(c,{center:frontAt(box),warp:0,relief:reliefOf(refs,box,female),amt:female?.18:.6,hi:.18,lo:-.6});return c;}
// The coat's skirts: longer and fuller than the garment under it, open down the front, with the edge band and hem.
// The coat's hem line: a shallow curve, and on heavy cloth a row of rounded lobes where each deep fold comes forward
// and rests on the ground.
const LOBES=7;
function hemY(x,O,hem,fl){const t=Math.max(0,Math.min(1,(x-(10-fl))/(236+2*fl)));let y=hem+52*t*(1-t)-13;
 if(O.heavy){const f=t*LOBES%1;y+=9*Math.sin(Math.PI*f)-3;}return y;}
// Traces the hem from right to left (dir 1) or left to right (dir -1), dy above it.
function hemTrace(g,O,hem,fl,dir,dy=0){const x0=246+fl,x1=10-fl;for(let k=0;k<=96;k++){const t=k/96,x=dir>0?x0+(x1-x0)*t:x1+(x0-x1)*t;g.lineTo(x,hemY(x,O,hem,fl)+13-dy);}}
function coatPath(g,O){const hem=O.hem||600,fl=O.flare??14;g.beginPath();g.moveTo(WAIST[0]-2,294);g.bezierCurveTo(100,288,160,288,WAIST[1]+2,294);g.bezierCurveTo(WAIST[1]+22,314,226,346,228,380);g.bezierCurveTo(234,440,240+fl,hem-90,246+fl,hem);
 if(O.heavy)hemTrace(g,O,hem,fl,1);else g.quadraticCurveTo(130,hem+26,10-fl,hem);g.bezierCurveTo(16-fl,hem-90,26,440,32,380);g.bezierCurveTo(34,346,WAIST[0]-22,314,WAIST[0]-2,294);g.closePath();}
// Heavy wool: a few deep, rounded folds, each a tube lit on its crest and dark in the valleys either side, gathered
// narrow at the belt and opening out to the lobes of the hem; at the ground the cloth piles up in soft horizontal
// breaks. The light stays broad and matte, with no sheen.
function heavyFolds(g,G,hem,fl,O){const xl=10-fl,xr=246+fl,top=300,n=LOBES;const at=t=>xl+(xr-xl)*t,tx=t=>WAIST[0]+6+(WAIST[1]-WAIST[0]-12)*t;
 const dark=rgba(shade(G.base,-.9),.7),lit=rgba(shade(G.base,.9),.1);
 g.save();g.lineCap='round';
 // Valleys between the folds, from the belt to the joins between the hem's lobes.
 for(let k=0;k<=n;k++){const t=k/n,xb=at(t),xt=tx(t);g.filter=`blur(${3.2*S}px)`;g.strokeStyle=dark;g.lineWidth=7+5*Math.abs(t-.5);
  g.beginPath();g.moveTo(xt,top);g.bezierCurveTo(xt,top+120,xb+(xt-xb)*.3,hem-160,xb,hem+6);g.stroke();}
 // Crests: a soft lit band down the middle of each fold.
 for(let k=0;k<n;k++){const t=(k+.5)/n,xb=at(t),xt=tx(t);g.filter=`blur(${7*S}px)`;g.strokeStyle=lit;g.lineWidth=14+6*(1-Math.abs(t-.5));
  g.beginPath();g.moveTo(xt,top+30);g.bezierCurveTo(xt,top+140,xb+(xt-xb)*.3,hem-170,xb,hem-6);g.stroke();}
 // Breaks where the hem rests on the ground: shallow arcs across each lobe, dark under, lit above.
 for(const [dy,al] of [[44,.55],[24,.65]])for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n,x0=at(t0)+3,x1=at(t1)-3,xm=(x0+x1)/2;const y=hemY(xm,O,hem,fl)+13-dy;
  g.filter=`blur(${2.4*S}px)`;g.strokeStyle=rgba(shade(G.base,-.9),al);g.lineWidth=4;g.beginPath();g.moveTo(x0,y-4);g.quadraticCurveTo(xm,y+7,x1,y-4);g.stroke();
  g.strokeStyle=rgba(shade(G.base,.9),.1);g.lineWidth=5;g.beginPath();g.moveTo(x0+2,y-9);g.quadraticCurveTo(xm,y+1,x1-2,y-9);g.stroke();}
 g.restore();
 // The felted nap again over the folds, so the light on them stays matte.
 if(G.nap)weave(g,xl-20,280,xr-xl+40,hem-250,{tex:'none',nap:true});}
function coatSkirt(G){const O=G.coat,box=LOWBOX,hem=O.hem||600,fl=O.flare??14;const [c,g]=mk(box[2]*S,box[3]*S);inRef(g,box);seed=29;
 coatPath(g,O);g.fillStyle=G.base;g.fill();g.globalCompositeOperation='source-atop';weave(g,box[0],box[1],box[2],box[3],G);if(G.quilt)quilt(g,box[0],box[1],box[2],box[3],G);
 if(O.heavy){heavyFolds(g,G,hem,fl,O);g.globalCompositeOperation='source-over';wrapShade(c,{center:(FRONT(300)-box[0])*S,bow:3*S,warp:0,hi:.06,lo:-.5,at:.25});}else{
 g.save();g.filter=`blur(${2.5*S}px)`;for(const f of [.06,.2,.34,.66,.8,.94]){const xt=56+f*150,xb=10-fl+f*(236+2*fl),w=6+8*Math.abs(f-.5);
  g.fillStyle=rgba(shade(G.base,-.8),.42);g.beginPath();g.moveTo(xt-1,310);g.lineTo(xt+1,310);g.lineTo(xb+w*.3,hem+26);g.lineTo(xb-w,hem+26);g.closePath();g.fill();}g.restore();
 g.globalCompositeOperation='source-over';wrapShade(c,{center:(FRONT(300)-box[0])*S,bow:3*S,warp:0,hi:.18,lo:-.62});}
 inRef(g,box);if(O.shaggy)furHem(g,O,G,hem,fl);g.globalCompositeOperation='destination-out';g.fillStyle='#000';openPath(g,O,290,hem+40);g.fill();
 if(O.shaggy===true){g.globalCompositeOperation='source-over';furEdges(g,O,G,290,hem-4);return c;}
 g.globalCompositeOperation='source-atop';openEdges(g,O,G,290,hem+40);if(O.shaggy){g.globalCompositeOperation='source-over';return c;}g.save();g.beginPath();g.moveTo(-80,hem-16);g.quadraticCurveTo(130,hem+12,340,hem-16);g.lineTo(340,hem+50);g.lineTo(-80,hem+50);g.closePath();g.clip();
 trim(g,-80,hem-22,340,hem+40,{...G,fur:O.fur,ermine:false},O.trimKind||G.trimKind);g.restore();g.globalCompositeOperation='source-over';return c;}
// A cloak hanging from the shoulders behind the body: seen past the back and behind the arms, lined in a second colour.
const CLOAKBOX=[-110,40,420,780];
function cloakPicture(g,box,G){const C={...G,...G.cloak};const hem=C.hem||640;inRef(g,box);seed=31;
 // A heavy cloak hangs nearly straight under its own weight, in a few deep folds.
 const heavy=!!C.heavy;
 const xr=heavy?272:296,xl=heavy?-44:-70;
 const path=()=>{g.beginPath();g.moveTo(0,80);g.bezierCurveTo(60,60,180,60,226,82);g.bezierCurveTo(250,240,xr-6,420,xr,hem-10);g.quadraticCurveTo(130,hem+20,xl,hem-14);g.bezierCurveTo(xl+8,420,-24,240,0,80);g.closePath();};
 path();g.fillStyle=C.base;g.fill();g.save();path();g.clip();weave(g,box[0],box[1],box[2],box[3],C);g.filter=`blur(${3*S}px)`;
 for(const f of (heavy?[.1,.3,.52,.74,.92]:[.08,.2,.32,.45,.58,.7,.82,.94])){const xt=10+f*210,xb=heavy?-40+f*310:-66+f*360;g.fillStyle=rgba(shade(C.base,-.85),heavy?.75:.5);const fw=heavy?2.2:1;g.beginPath();g.moveTo(xt-2*fw,90);g.lineTo(xt+2*fw,90);g.lineTo(xb+8*fw,hem+20);g.lineTo(xb-10*fw,hem+20);g.closePath();g.fill();
  g.fillStyle=rgba(shade(C.base,.45),heavy?.08:.22);g.beginPath();g.moveTo(xt+4,90);g.lineTo(xt+(heavy?14:6),90);g.lineTo(xb+(heavy?40:20),hem+20);g.lineTo(xb+12,hem+20);g.closePath();g.fill();}
 g.filter='none';
 // The lining turns out along the front edge, past the front arm.
 if(C.lining){g.fillStyle=C.lining;g.beginPath();g.moveTo(226,82);g.bezierCurveTo(250,240,xr-6,420,xr,hem-10);g.lineTo(xr-16,hem-6);g.bezierCurveTo(xr-22,420,238,240,214,90);g.closePath();g.fill();}
 // Weight: the hem is thick and dark where the heavy wool folds back on itself.
 if(heavy){const gr=g.createLinearGradient(0,hem-60,0,hem+20);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=gr;g.fillRect(-120,hem-60,440,90);}
 if(C.fur){g.beginPath();g.moveTo(-80,hem-20);g.quadraticCurveTo(130,hem+14,320,hem-20);g.lineTo(320,hem+40);g.lineTo(-80,hem+40);g.closePath();g.clip();trim(g,-80,hem-26,320,hem+30,{...C,ermine:false},'fur');}
 g.restore();
 // Below the waist the cloak hangs open behind the legs: only its two sides show, beside the body, so it never
 // covers a leg whatever the legs' draw order.
 if(!C.full){g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.beginPath();g.moveTo(60,330);g.lineTo(204,330);g.bezierCurveTo(226,420,240,520,246,hem+60);g.lineTo(28,hem+60);g.bezierCurveTo(32,520,40,420,60,330);g.closePath();
 g.filter=`blur(${1.5*S}px)`;g.fill();g.restore();}
 const c=g.canvas;wrapShade(c,{warp:0,hi:.2,lo:-.55,at:.1});}
const PROP={
 torso:(g,box,refs,G0,female=false)=>{inRef(g,box);const W=box[2]*S,H=box[3]*S;
  // An open coat: the garment under it (the inner tunic) is painted first, with its own neck and details.
  let G=G0.coat?{...G0,...G0.inner}:G0;
  const body=bodyMask(refs,box,3,female);const [c,gc]=mk(W,H);gc.drawImage(body,0,0);gc.globalCompositeOperation='source-in';inRef(gc,box);
  gc.fillStyle=G.base;gc.fillRect(-40,-40,300,500);gc.globalCompositeOperation='source-atop';
  weave(gc,-30,-10,270,430,G);drape(gc,G);if(G.quilt)quilt(gc,-30,-10,270,430,G);
  if(G.panel){gc.fillStyle=G.panel;gc.fillRect(96,60,58,400);gc.fillStyle='rgba(0,0,0,.25)';gc.fillRect(94,60,2,400);gc.fillRect(154,60,2,400);}
  if(G.neck==='v'){gc.globalCompositeOperation='destination-out';gc.beginPath();gc.moveTo(98,58);gc.lineTo(146,58);gc.lineTo(124,170);gc.closePath();gc.fill();gc.globalCompositeOperation='source-atop';
   for(const side of [[[98,58],[124,170],[116,174],[88,62]],[[146,58],[124,170],[132,174],[156,62]]]){gc.beginPath();gc.moveTo(...side[0]);for(const q of side.slice(1))gc.lineTo(...q);gc.closePath();gc.save();gc.clip();trim(gc,80,50,170,180,G,G.trimKind==='embroidery'?'embroidery':'plain');gc.restore();}
   // The undershirt showing in the V.
   gc.globalCompositeOperation='destination-over';gc.fillStyle=G.under||'#e9e1cf';gc.beginPath();gc.moveTo(98,58);gc.lineTo(146,58);gc.lineTo(124,170);gc.closePath();gc.fill();gc.globalCompositeOperation='source-atop';}
  else if(G.neck==='laced'||G.neck==='buttoned'){gc.save();gc.beginPath();gc.moveTo(86,60);gc.bezierCurveTo(104,80,140,80,156,58);gc.lineTo(158,50);gc.bezierCurveTo(140,70,104,70,84,50);gc.closePath();gc.clip();trim(gc,70,40,170,90,G);gc.restore();
   if(G.neck==='laced'){gc.fillStyle=shade(G.base,-.6);gc.beginPath();gc.moveTo(118,74);gc.lineTo(124,74);gc.lineTo(121,126);gc.closePath();gc.fill();
    gc.strokeStyle=G.lace||'#3b2615';gc.lineWidth=1.3;for(let y=82;y<122;y+=8){gc.beginPath();gc.moveTo(114,y);gc.lineTo(128,y+6);gc.moveTo(128,y);gc.lineTo(114,y+6);gc.stroke();}}
   else{gc.fillStyle='rgba(0,0,0,.3)';gc.fillRect(120,72,2,330);for(let y=84;y<300;y+=16){gc.fillStyle=G.trimKind==='brocade'?gold(gc,117,y-3,125,y+3):'#3a2a1a';gc.beginPath();gc.arc(124,y,3.2,0,7);gc.fill();}}}
  if(G.chest==='lacedbodice'){gc.fillStyle=shade(G.base,-.45);gc.beginPath();gc.moveTo(112,120);gc.lineTo(132,120);gc.lineTo(128,290);gc.lineTo(116,290);gc.closePath();gc.fill();gc.strokeStyle=G.lace||'#e8d9b0';gc.lineWidth=1.4;for(let y=128;y<284;y+=11){gc.beginPath();gc.moveTo(112,y);gc.lineTo(132,y+7);gc.moveTo(132,y);gc.lineTo(112,y+7);gc.stroke();}}
  if(G.baldric){gc.save();gc.fillStyle=G.baldric;gc.beginPath();gc.moveTo(170,70);gc.lineTo(190,78);gc.lineTo(80,300);gc.lineTo(60,292);gc.closePath();gc.fill();gc.strokeStyle='rgba(0,0,0,.5)';gc.lineWidth=1;gc.stroke();
   gc.setLineDash([1.6,1.6]);gc.strokeStyle='rgba(220,200,170,.35)';gc.beginPath();gc.moveTo(174,76);gc.lineTo(66,294);gc.moveTo(186,80);gc.lineTo(78,302);gc.stroke();gc.setLineDash([]);
   gc.fillStyle=silver(gc,120,170,134,184);gc.fillRect(118,170,16,14);gc.fillStyle=G.baldric;gc.fillRect(122,174,8,6);gc.restore();}
  if(G.emblem==='cross'){gc.fillStyle=G.emblemColor;const [x,y]=[124,190];gc.fillRect(x-7,y-34,14,68);gc.fillRect(x-30,y-7,60,14);}
  if(G.emblem==='wolf'){gc.fillStyle=G.emblemColor;gc.save();gc.translate(124,190);gc.beginPath();gc.moveTo(-18,-26);gc.lineTo(-8,-12);gc.lineTo(8,-12);gc.lineTo(18,-26);gc.lineTo(16,0);gc.quadraticCurveTo(10,20,0,30);gc.quadraticCurveTo(-10,20,-16,0);gc.closePath();gc.fill();gc.fillStyle=G.base;for(const s2 of [-1,1]){gc.beginPath();gc.ellipse(s2*7,-2,3,1.6,s2*.4,0,7);gc.fill();}gc.restore();}
  gc.globalCompositeOperation='source-over';
  shiftRows(c,box,y=>FRONT(y)-STERNUM);
  wrapShade(c,{center:frontAt(box),bow:2*S,relief:reliefOf(refs,box,female),amt:female?.18:.85,hi:G.hi??.16,lo:-.58});
  if(female)bustShade(c,box);
  g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,0);inRef(g,box);
  G=G0;
  if(G.coat){const cc=coatTorso(refs,box,G,female);g.setTransform(1,0,0,1,0,0);g.save();g.globalCompositeOperation='source-atop';shadowOn(g,4,0,.5);g.drawImage(cc,0,0);g.restore();g.drawImage(cc,0,0);inRef(g,box);}
  if(G.armour)armourTorso(g,box,refs,G,female);
  const layer=(draw,opt,shift)=>{const [lc,lg]=mk(W,H);inRef(lg,box);draw(lg);if(shift)shiftRows(lc,box,y=>FRONT(y)-STERNUM,true);wrapShade(lc,opt);g.setTransform(1,0,0,1,0,0);g.drawImage(lc,0,0);inRef(g,box);};
  if(G.capelet){const C={...G,...G.capelet};
   // The capelet: a short cape from the neck over the shoulders, longest at the chest, with the hood lying in folds
   // round the back of the neck. Its edges run out to the torso's sides, where the shoulder pieces carry it on.
   const hem=C.hem||150,pt=C.point||176;const path=q=>{q.beginPath();q.moveTo(-6,96);q.bezierCurveTo(10,62,60,46,96,40);q.lineTo(150,40);q.bezierCurveTo(182,46,220,62,226,100);
    if(C.dag){const xs=[226,200,174,148,122,96,70,44,18,-6];for(let i=1;i<xs.length;i++){const x=xs[i],px=xs[i-1];const yb=hem+(pt-hem)*Math.max(0,1-Math.abs((x+px)/2-122)/110);q.quadraticCurveTo((x+px)/2,yb+16,x,yb-4);}}
    else{q.bezierCurveTo(214,hem-10,170,pt-6,122,pt);q.bezierCurveTo(76,pt-6,22,hem-10,-6,96);}q.closePath();};
   {const [sc,sg]=mk(W,H);inRef(sg,box);shadowOn(sg,5,4,.45);path(sg);sg.fillStyle='rgba(0,0,0,.6)';sg.fill();shiftRows(sc,box,y=>FRONT(y)-STERNUM,true);g.setTransform(1,0,0,1,0,0);g.drawImage(sc,0,0);inRef(g,box);}
   layer(q=>{path(q);q.save();q.clip();q.fillStyle=C.base;q.fillRect(-40,0,300,220);weave(q,-30,20,270,200,C);
    // Folds radiate from the neck over the shoulders.
    q.filter=`blur(${2*S}px)`;for(const f of [-.9,-.6,-.3,0,.3,.6,.9]){const x=122+f*112;q.strokeStyle=rgba(shade(C.base,-.8),.4);q.lineWidth=5;q.beginPath();q.moveTo(122+f*30,56);q.quadraticCurveTo(122+f*80,90,x,hem+(pt-hem)*(1-Math.abs(f))+6);q.stroke();}q.filter='none';
    if(C.trimKind){q.lineWidth=7;q.strokeStyle=C.trim;path(q);q.stroke();}q.restore();},{center:frontAt(box),bow:4*S,hi:.2,lo:-.55},true);
   // The hood, down: a soft heap of cloth round the back of the neck that rests on the capelet.
   const hood=q=>{q.beginPath();q.moveTo(52,74);q.bezierCurveTo(50,30,90,6,122,6);q.bezierCurveTo(156,6,194,30,192,74);q.bezierCurveTo(184,92,160,92,150,72);q.bezierCurveTo(144,58,100,58,94,72);q.bezierCurveTo(84,92,60,92,52,74);q.closePath();};
   g.save();shadowOn(g,4,3,.4);hood(g);g.fillStyle='rgba(0,0,0,.5)';g.fill();shadowOff(g);g.restore();
   layer(q=>{hood(q);q.save();q.clip();q.fillStyle=C.base;q.fillRect(40,0,170,100);weave(q,40,0,170,100,C);
    q.strokeStyle=rgba(shade(C.base,-.6),.6);q.lineWidth=2;for(const [a,b2] of [[[70,40],[86,78]],[[96,24],[104,60]],[[150,24],[142,60]],[[176,40],[160,78]]]){q.beginPath();q.moveTo(...a);q.quadraticCurveTo((a[0]+b2[0])/2+4,(a[1]+b2[1])/2,...b2);q.stroke();}
    q.beginPath();q.moveTo(92,70);q.bezierCurveTo(100,52,144,52,152,70);q.lineWidth=5;q.strokeStyle=shade(C.lining||C.base,-.35);q.stroke();q.restore();},{center:(STERNUM-box[0])*S,warp:0,hi:.24,lo:-.5});}
  if(G.cloak&&!G.mantle){// The cloak's cloth over the shoulders, pinned at the front with a brooch.
   const m=q=>{q.beginPath();q.moveTo(14,100);q.bezierCurveTo(30,56,80,44,122,44);q.bezierCurveTo(164,44,210,56,222,100);q.bezierCurveTo(210,112,186,104,170,90);q.bezierCurveTo(150,70,104,68,90,86);q.bezierCurveTo(70,104,36,112,14,100);q.closePath();};
   const C={...G,...G.cloak};g.save();shadowOn(g,3,2);m(g);g.fillStyle='rgba(0,0,0,.5)';g.fill();shadowOff(g);g.restore();
   layer(q=>{m(q);q.save();q.clip();q.fillStyle=C.base;q.fillRect(0,30,240,90);weave(q,0,30,240,90,C);q.filter=`blur(${1.6*S}px)`;for(const x of [40,70,170,200]){q.strokeStyle=rgba(shade(C.base,-.8),.45);q.lineWidth=4;q.beginPath();q.moveTo(x+(x<122?20:-20),58);q.lineTo(x,104);q.stroke();}q.restore();},{center:frontAt(box),warp:0,hi:.22,lo:-.5});
   const bx=FRONT(84),by=84;g.save();shadowOn(g,2,1.5);g.fillStyle=C.brooch==='silver'?silver(g,bx-7,by-7,bx+7,by+7):gold(g,bx-7,by-7,bx+7,by+7);g.beginPath();g.arc(bx,by,6.5,0,7);g.fill();shadowOff(g);g.fillStyle=C.gem||'#8c1d1d';g.beginPath();g.arc(bx,by,2.6,0,7);g.fill();g.restore();}
  if(G.mantle==='bearskin'){// A heavy bearskin mantle: wide past the shoulders, thick round the neck, falling to the chest.
   const m=q=>{q.beginPath();q.moveTo(-26,118);q.bezierCurveTo(-20,58,50,26,122,24);q.bezierCurveTo(194,26,256,58,262,118);q.bezierCurveTo(240,150,200,150,184,134);
    q.bezierCurveTo(170,170,150,182,FRONT(150),186);q.bezierCurveTo(100,182,80,166,66,136);q.bezierCurveTo(40,152,0,150,-26,118);q.closePath();};
   // Split down the front: two halves of the pelt meet at the throat and part over the chest, along the 3/4 front line.
   const X=FRONT(150),gap=G.mantleSplit||0;
   const halves=gap?[q=>{q.beginPath();q.moveTo(122,24);q.bezierCurveTo(50,26,-20,58,-26,118);q.bezierCurveTo(0,150,40,152,66,136);q.bezierCurveTo(80,166,100,182,X-gap,186);q.lineTo(FRONT(80)-gap*.4,80);q.lineTo(FRONT(40)-1,34);q.closePath();},
    q=>{q.beginPath();q.moveTo(122,24);q.bezierCurveTo(194,26,256,58,262,118);q.bezierCurveTo(240,150,200,150,184,134);q.bezierCurveTo(170,170,150,182,X+gap,186);q.lineTo(FRONT(80)+gap*.4,80);q.lineTo(FRONT(40)+1,34);q.closePath();}]:[m];
   const [fc,fq]=mk(W,H);inRef(fq,box);seed=41;
   for(const h of halves)shaggyFur(fq,()=>h(fq),{root:G.furRoot||'#15110d',mid:G.furMid||'#3e352b',tip:G.furTip||'#8d8274',len:18,bbox:[-34,16,270,196],density:1,
    flow:(x,y)=>{const a=Math.atan2(y-10,(x-122)*.8);return [Math.cos(a),Math.sin(a)];}});
   wrapShade(fc,{center:frontAt(box),warp:0,hi:.18,lo:-.45});g.setTransform(1,0,0,1,0,0);g.drawImage(fc,0,0);inRef(g,box);}
  else if(G.mantle){// A fur collar or mantle over the shoulders.
   const m=q=>{q.beginPath();q.moveTo(30,92);q.bezierCurveTo(40,48,84,40,122,40);q.bezierCurveTo(160,40,204,48,214,92);q.bezierCurveTo(196,110,162,100,150,84);q.bezierCurveTo(140,66,104,66,94,84);q.bezierCurveTo(82,100,48,110,30,92);q.closePath();};
   g.save();shadowOn(g,3,2);m(g);g.fillStyle='rgba(0,0,0,.5)';g.fill();shadowOff(g);g.restore();
   layer(q=>{m(q);q.save();q.clip();trim(q,20,30,230,120,{...G,fur:G.mantleFur},'fur');q.restore();},{center:(STERNUM-box[0])*S,warp:0,hi:.2,lo:-.5});}},
 torsoF:(g,box,refs,G)=>PROP.torso(g,box,refs,G,true),
 skirt:(g,box,refs,G)=>{inRef(g,box);g.translate(-PELVIS_AT[0],-PELVIS_AT[1]);const L=lowerLayer(refs,G);
  g.save();g.beginPath();g.rect(-200,294,700,600);g.clip();g.drawImage(L,LOWBOX[0],LOWBOX[1],LOWBOX[2],LOWBOX[3]);g.restore();},
 cloak:(g,box,refs,G)=>cloakPicture(g,box,G),
 pelvis:(g,box,refs,G)=>{inRef(g,box);
  g.drawImage(refs.pelvis,0,0);for(let a=0;a<12;a++)g.drawImage(refs.pelvis,Math.cos(a/12*6.283)*3,Math.sin(a/12*6.283)*3);
  g.globalCompositeOperation='source-atop';g.save();g.translate(-PELVIS_AT[0],-PELVIS_AT[1]);g.drawImage(lowerLayer(refs,G),LOWBOX[0],LOWBOX[1],LOWBOX[2],LOWBOX[3]);g.restore();
  // Nothing above the belt: the torso piece covers the waist, so the pelvis piece's top edge never shows.
  if(!G.belt){const by=G.beltY??14;g.globalCompositeOperation='destination-out';const gr=g.createLinearGradient(0,by-12,0,by+10);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(-20,-20,210,by+30);}
  else{const by=G.beltY??14,x0=WAIST[0]-PELVIS_AT[0],x1=WAIST[1]-PELVIS_AT[0];g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(-20,-20);g.lineTo(190,-20);g.lineTo(190,by-3);g.quadraticCurveTo((x0+x1)/2,by+10-3,-20,by-3);g.closePath();g.fill();}
  g.globalCompositeOperation='source-over';
  // The belt goes round the waist: it sags in front and is lit with the waist's rows, darker as it turns away.
  const [bc,bg]=mk(g.canvas.width,g.canvas.height);inRef(bg,box);belt(bg,WAIST[0]-PELVIS_AT[0],WAIST[1]-PELVIS_AT[0],G.beltY??14,G);wrapShade(bc,{edges:g.canvas,warp:0,hi:.26,lo:-.6,center:(FRONT(300)-PELVIS_AT[0]-box[0])*S});
  g.setTransform(1,0,0,1,0,0);g.drawImage(bc,0,0);},
};
// Boots: soft leather riding boots on the shin and foot pictures, with a turned-down cuff and no laces.
// A whole foot from the formal shoe's outline: the dip at its collar is filled up to the outline's upper hull, so the
// top of the foot runs in one rounded line from the toe to the ankle.
function wholeFoot(b,W,H){const [,g]=mk(W,H);g.drawImage(b,0,0,W,H);const d=g.getImageData(0,0,W,H).data;const top=[];
 for(let x=0;x<W;x++){let y=0;while(y<H&&d[(y*W+x)*4+3]<128)y++;if(y<H)top.push([x,y]);}
 const hull=[];for(const p of top){while(hull.length>1){const [a,b2]=hull.slice(-2);if((b2[0]-a[0])*(p[1]-a[1])-(b2[1]-a[1])*(p[0]-a[0])<=0)hull.pop();else break;}hull.push(p);}
 // Only fill above the shoe's own pixels in each column (between hull and outline), never below the sole.
 const [f,fg]=mk(W,H);fg.fillStyle='#000';fg.beginPath();fg.moveTo(hull[0][0],hull[0][1]);for(const p of hull)fg.lineTo(p[0],p[1]);for(let i=top.length-1;i>=0;i--)fg.lineTo(top[i][0],top[i][1]+2);fg.closePath();fg.fill();
 fg.drawImage(b,0,0,W,H);return f;}
function drawBoot(g,b,W,H,part,B){if(/Boot$/.test(part))b=wholeFoot(b,W,H);const F=limbFrame(b,W,H);const foot=/Foot|Boot/.test(part);F.local(g);
 const ta=foot?vt(F,0)-6:vt(F,B.top??.12);g.setTransform(1,0,0,1,0,0);shadeLimb(g,F,W,H,B.base,foot?-1e9:ta,1e9,u=>cyl(u,B.metal?{hi:.42,lo:-.6,at:.5}:{hi:.34,lo:-.5,at:.55}));F.local(g);
 const L=Math.max(W,H)*1.5;g.save();g.globalCompositeOperation='source-atop';weave(g,-L/2,ta,L,F.t1-ta+4,B.metal?{tex:'metal',z:S,rust:B.rust||0}:{tex:'leather',light:'rgba(255,240,220,.6)',dark:'rgba(20,10,0,.7)'});g.restore();
 // Greaves and sabatons: a ridge down the shin, lames at the ankle; the foot made of overlapping lames.
 if(B.metal){g.save();g.globalCompositeOperation='source-atop';const Lt=F.t1-F.t0;
  if(foot){const [,l,r]=edgeAt(F,F.t0+Lt*.5);for(const f of [.3,.42,.54,.66]){const x=l+(r-l)*f;g.save();g.filter='blur(1.5px)';g.strokeStyle='rgba(0,0,0,.7)';g.lineWidth=3.2;g.beginPath();g.moveTo(x+2,-400);g.lineTo(x+2,400);g.stroke();g.restore();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.4;g.beginPath();g.moveTo(x,-400);g.lineTo(x,400);g.stroke();}}
  else{const [,l,r]=edgeAt(F,F.t0+Lt*.5);seam(g,[[(l+r)/2+2,ta+8],[(l+r)/2+2,F.t1-Lt*.14]],2.6);for(const f of [.9,.96]){const t=F.t0+Lt*f;seam(g,[[-400,t],[400,t]],2.8);}}
  g.restore();}
 if(foot){// A dark sole along the bottom edge: the outline minus itself moved up.
  g.setTransform(1,0,0,1,0,0);const [c2,g2]=mk(W,H);g2.drawImage(b,0,0,W,H);g2.globalCompositeOperation='source-in';g2.fillStyle='#1d140d';g2.fillRect(0,0,W,H);
  g2.globalCompositeOperation='destination-out';g2.drawImage(b,0,-H*.09,W,H);g.globalCompositeOperation='source-atop';g.drawImage(c2,0,0);g.globalCompositeOperation='source-over';F.local(g);}
 else{const tc=ta,ch=(F.t1-F.t0)*(B.cuff??.12);if(B.cuff!==0){g.save();g.globalCompositeOperation='source-atop';g.beginPath();g.rect(-400,tc,800,ch);g.clip();
   {const [cc,cg]=mk(W,H);shadeLimb(cg,F,W,H,shade(B.base,B.cuffShade??.12),tc,tc+ch,u=>cyl(u,{hi:.36,lo:-.45}));g.setTransform(1,0,0,1,0,0);g.drawImage(cc,0,0);F.local(g);}g.restore();
   g.save();g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1.6;const [,l,r]=edgeAt(F,tc+ch);g.beginPath();g.moveTo(l-4,tc+ch);g.quadraticCurveTo((l+r)/2,tc+ch+3,r+4,tc+ch);g.stroke();g.restore();}
  if(B.strap){g.save();g.globalCompositeOperation='source-atop';const ts=vt(F,.78);const [,l,r]=edgeAt(F,ts);g.fillStyle=shade(B.base,-.45);g.fillRect(l-4,ts,r-l+8,5);g.fillStyle=silver(g,r-12,ts-1,r-4,ts+6);g.fillRect(r-12,ts-1.5,7,8);g.restore();}}
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';g.drawImage(b,0,0,W,H);
 if(!foot){// Cut the shaft to start below the knee.
  g.globalCompositeOperation='destination-out';F.local(g);g.fillRect(-400,F.t0-50,800,ta-F.t0+50);g.setTransform(1,0,0,1,0,0);}
 g.globalCompositeOperation='source-over';}
// ---------- Sleeve styles beyond the arm's own outline ----------
// Fitted sleeves are the limb pieces above. These are separate pictures fixed to the forearm (sleeve) or upper arm
// (upper) and drawn past the outline: trumpet and wide bell sleeves, the long hanging angel sleeve, the houppelande's
// bagpipe sleeve, full sleeves gathered into a cuff, quilted gambeson arms, and on the upper arm the bishop sleeve's
// billow, the doublet's slashed puff and padded rolls.
// Shapes are laid out in the limb's own frame (h across, t along, from its measured outline), so they suit both arms.
function drawStyledSleeve(g,box,refImg,part,G){if(G.arms)G={...G,...G.arms};G={...G,z:S};const W=box[2]*S,H=box[3]*S;const [rc,rg]=mk(W,H);inRef(rg,box);rg.drawImage(refImg,0,0);
 const F=limbFrame(rc,W,H);const L=F.t1-F.t0;const upper=/Upper/.test(part),kind=upper?G.upper:G.sleeve;
 // Armour pieces take their own material: steel (or blackened steel) for plates, leather for bracers.
 if(kind==='pauldron'||kind==='vambrace')G={...G,tex:'metal',pattern:null,...G.metal};if(kind==='bracer')G={...G,tex:'leather',grit:true,pattern:null,...G.bracer};
 const row=t=>{const [,l,r]=edgeAt(F,t);return [l,r,(l+r)/2,(r-l)/2];};
 const lining=G.lining||shade(G.base,-.45);
 const [c,q]=mk(W,H);F.local(q);seed=17;
 let outline,folds=[],after=()=>{};
 if(!upper){const [,,cw,w]=row(F.t1-L*.08);const [le,re]=row(F.t0+L*.3);const ts=F.t0+L*.26,tw=F.t1;
  const cuff=(t0,t1,k=1.08)=>{q.save();q.beginPath();q.rect(cw-w*k,t0,2*w*k,t1-t0);q.clip();trim(q,cw-w*k-2,t0,cw+w*k+2,t1,G,G.cuffKind||G.trimKind);q.restore();
   q.strokeStyle='rgba(0,0,0,.35)';q.lineWidth=S;q.beginPath();q.moveTo(cw-w*k,t0);q.lineTo(cw+w*k,t0);q.stroke();};
  if(kind==='trumpet'||kind==='wide'){const wide=kind==='wide',fw=wide?2.7:1.9,tb=tw+L*(wide?.12:.05),sl=wide?L*.12:L*.04,tm=wide?F.t0+L*.3:F.t0+L*.55,t1=tm-L*.14;
   const [lm,rm]=row(tm);const [le,re]=row(t1);
   // Fitted down to tm, then the bell opens to the wrist; its rim dips lower at the back.
   const rim=(d=0)=>q.bezierCurveTo(cw-w*fw*.4,tb+sl+w*.7-d,cw+w*fw*.4,tb-sl+w*.7-d,cw+w*fw,tb-sl-d);
   outline=()=>{q.beginPath();q.moveTo(le-S,t1);q.lineTo(lm-S,tm);q.bezierCurveTo(lm-w*.4,tm+L*.2,cw-w*fw*.85,tb-L*.18,cw-w*fw,tb+sl);rim();
    q.bezierCurveTo(cw+w*fw*.85,tb-L*.18,rm+w*.4,tm+L*.2,rm+S,tm);q.lineTo(re+S,t1);q.closePath();};
   for(const f of [-.6,-.15,.3,.7])folds.push([[cw+f*(rm-lm)/2,tm],[cw+f*w*fw*.9,tb+w*.3]]);
   // The opening: the lining shows inside the rim where the bell turns in.
   after=()=>{q.save();outline();q.clip();q.lineWidth=(wide?7:4)*S;q.strokeStyle=lining;q.beginPath();q.moveTo(cw-w*fw,tb+sl);rim();q.stroke();
    const d=(wide?3.4:2)*S;q.lineWidth=1.6*S;q.strokeStyle=G.trim;q.beginPath();q.moveTo(cw-w*fw,tb+sl-d);rim(d);q.stroke();q.restore();};}
  else if(kind==='angel'){const tp=tw+L*.95;
   outline=()=>{q.beginPath();q.moveTo(re+S,ts);q.bezierCurveTo(re+w*.3,ts+L*.4,cw+w*1.4,tw-L*.1,cw+w*1.35,tw+L*.04);q.bezierCurveTo(cw+w*.6,tw+L*.4,cw-w*.2,tp-L*.05,cw-w*1.3,tp);
    q.bezierCurveTo(cw-w*2.6,tp+L*.04,cw-w*3.1,tp-L*.25,cw-w*2.9,tp-L*.5);q.bezierCurveTo(cw-w*2.6,tw,le-w*.9,ts+L*.4,le-S,ts);q.closePath();};
   for(const f of [.2,.45,.7])folds.push([[le+(re-le)*f,ts+L*.1],[cw+w*1.2-f*w*3.4,tp-L*.35*f]]);
   // The sleeve's lining turns out along its long front edge.
   after=()=>{q.save();outline();q.clip();q.lineWidth=4*S;q.strokeStyle=lining;q.beginPath();q.moveTo(cw+w*1.35,tw+L*.04);q.bezierCurveTo(cw+w*.6,tw+L*.4,cw-w*.2,tp-L*.05,cw-w*1.3,tp);q.stroke();
    q.lineWidth=1.6*S;q.strokeStyle=G.trim;q.beginPath();q.moveTo(cw+w*1.35-3*S,tw+L*.04);q.bezierCurveTo(cw+w*.6-3*S,tw+L*.4,cw-w*.2-3*S,tp-L*.05,cw-w*1.3-2*S,tp-3*S);q.stroke();q.restore();};}
  else if(kind==='bag'){const tc=tw-L*.12;
   outline=()=>{q.beginPath();q.moveTo(re+S,ts);q.bezierCurveTo(re+w*.5,ts+L*.3,cw+w*1.5,tc-L*.2,cw+w*1.08,tc+S);q.lineTo(cw-w*1.08,tc+S);
    q.bezierCurveTo(cw-w*1.2,tc+L*.3,cw-w*3.2,tc+L*.5,cw-w*3.3,tc+L*.05);q.bezierCurveTo(cw-w*3.4,ts+L*.2,le-w*.6,ts,le-S,ts);q.closePath();};
   for(const f of [.15,.4,.65])folds.push([[le+(re-le)*f,ts+L*.05],[cw-w*(.6+f*3),tc+L*(.15+f*.2)]]);
   after=()=>cuff(tc,tw+L*.02,1.12);}
  else if(kind==='quilted'){const tc=tw-L*.1,n=4;
   outline=()=>{q.beginPath();for(let t=ts;t<=tc;t+=L/40){const [l]=row(t);q.lineTo(l-3*S,t);}for(let t=tc;t>=ts;t-=L/40){const [,r]=row(t);q.lineTo(r+3*S,t);}q.closePath();};
   after=()=>{q.save();outline();q.clip();for(let i=1;i<=n;i++){const t=ts+(tc-ts)*i/(n+.4);const [l,r,cc]=row(t);q.filter=`blur(${1.2*S}px)`;q.strokeStyle=rgba(shade(G.base,-.8),.6);q.lineWidth=3*S;q.beginPath();q.moveTo(l-6*S,t);q.quadraticCurveTo(cc,t+4*S,r+6*S,t);q.stroke();
     q.strokeStyle=rgba(shade(G.base,.5),.3);q.beginPath();q.moveTo(l-6*S,t-5*S);q.quadraticCurveTo(cc,t-S,r+6*S,t-5*S);q.stroke();}q.restore();cuff(tc,tw+L*.03,1.12);};}
  else if(kind==='vambrace'||kind==='bracer'){const vb=kind==='vambrace',t0=F.t0+L*(vb?G.vambraceTop??.3:.44),tc=tw+L*.03,gw=(vb?3.5:2.5)*S;
   // A vambrace (steel, lames at the top and a flared wrist) or a leather bracer strapped on with two buckles.
   outline=()=>{q.beginPath();for(let t=t0;t<=tc;t+=L/40){const [l]=row(t);q.lineTo(l-gw-(vb?(t-t0)/(tc-t0)*2*S:0),t);}for(let t=tc;t>=t0;t-=L/40){const [,r]=row(t);q.lineTo(r+gw+(vb?(t-t0)/(tc-t0)*2*S:0),t);}q.closePath();};
   const band=(t,dk,lt,w)=>{const [l,r,cc]=row(t);q.strokeStyle=dk;q.lineWidth=w*S;q.beginPath();q.moveTo(l-9*S,t+1.4*S);q.quadraticCurveTo(cc,t+5*S,r+9*S,t+1.4*S);q.stroke();
    if(lt){q.strokeStyle=lt;q.lineWidth=1.1*S;q.beginPath();q.moveTo(l-9*S,t-.6*S);q.quadraticCurveTo(cc,t+3*S,r+9*S,t-.6*S);q.stroke();}};
   after=()=>{q.save();outline();q.clip();
    if(vb){for(const f of [.1,.2,.88])band(t0+(tc-t0)*f,'rgba(0,0,0,.65)',G.gilt?'rgba(232,185,49,.85)':'rgba(255,255,255,.3)',2.4);
     if(G.fluted)for(const f of [.25,.4,.6,.75]){const [l,r]=row(t0+(tc-t0)*.5);const x=l+(r-l)*f;seam(q,[[x,t0+(tc-t0)*.24],[x,t0+(tc-t0)*.84]],1.4*S);}
     for(const f of [.06,.16]){const t=t0+(tc-t0)*f;const [l,r]=row(t);for(const x of [l+2*S,(l+r)/2,r-2*S])rivet(q,x,t+2*S,1.3*S);}
     const [l,r]=row(t0+(tc-t0)*.5);seam(q,[[ (l+r)/2+1*S,t0+(tc-t0)*.22],[(l+r)/2+1*S,t0+(tc-t0)*.86]],1.8*S);
     if(G.spikes)for(let f=.32;f<.84;f+=.13){const t=t0+(tc-t0)*f;const [l2,r2]=row(t);for(const x of [l2+3*S,(l2+r2)/2,r2-3*S])stud(q,x,t,3*S,G.base);}}
    else{for(const f of [.28,.7]){const t=t0+(tc-t0)*f;band(t,'rgba(10,6,3,.85)',null,4.6);const [,r]=row(t);q.strokeStyle=silver(q,r-6*S,t-4*S,r,t+4*S);q.lineWidth=1.3*S;q.strokeRect(r-7*S,t-1.4*S,5*S,5.6*S);}
     q.setLineDash([1.6*S,1.4*S]);q.strokeStyle='rgba(255,230,190,.35)';q.lineWidth=.6*S;for(const t of [t0+2.5*S,tc-2.5*S]){const [l,r,cc]=row(t);q.beginPath();q.moveTo(l-9*S,t);q.quadraticCurveTo(cc,t+3*S,r+9*S,t);q.stroke();}q.setLineDash([]);}
    q.restore();
    // The couter: a cup over the elbow with a rivet at its centre.
    if(vb&&G.couter){const tcu=F.t0+L*.05;const [l,r,cc]=row(F.t0+L*.1);const rx=(r-l)*.78,ry=L*.1;q.save();q.shadowColor='rgba(0,0,0,.5)';q.shadowBlur=3*S;q.shadowOffsetY=1.5*S;
     q.beginPath();q.ellipse(cc,tcu,rx,ry,0,0,7);q.fillStyle=shade(G.base,.08);q.fill();q.restore();q.save();q.beginPath();q.ellipse(cc,tcu,rx,ry,0,0,7);q.clip();
     weave(q,cc-rx,tcu-ry,2*rx,2*ry,G);const gr=q.createRadialGradient(cc-rx*.3,tcu-ry*.3,1,cc,tcu,rx);gr.addColorStop(0,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(0,0,0,.45)');q.fillStyle=gr;q.fillRect(cc-rx,tcu-ry,2*rx,2*ry);q.restore();
     q.strokeStyle=G.gilt?'rgba(232,185,49,.85)':'rgba(255,255,255,.35)';q.lineWidth=1.4*S;q.beginPath();q.ellipse(cc,tcu,rx*.82,ry*.8,0,0,7);q.stroke();rivet(q,cc,tcu,1.8*S);}};}
  else if(kind==='full'){const tc=tw-L*.12;
   outline=()=>{q.beginPath();q.moveTo(re+S,ts);q.bezierCurveTo(re+w*.7,ts+L*.25,cw+w*1.75,tc-L*.15,cw+w*1.1,tc+2*S);q.lineTo(cw-w*1.1,tc+2*S);q.bezierCurveTo(cw-w*1.8,tc-L*.15,le-w*.7,ts+L*.25,le-S,ts);q.closePath();};
   for(const f of [-.5,.05,.55])folds.push([[cw+f*(re-le)/2,ts+L*.12],[cw+f*w*1.05,tc-L*.02]]);
   after=()=>cuff(tc,tw+L*.03,1.05);}}
 else{const [,,cm,wm]=row(F.t0+L*.3);const [lt,rt]=row(F.t0+L*.08);
  if(kind==='billow'){const [,,ce,we]=row(F.t1-L*.08);const tb=F.t1-L*.06;
   // A bishop sleeve on the upper arm: full from the shoulder, ballooning out and gathered into a band at the elbow.
   outline=()=>{q.beginPath();q.moveTo(lt-S,F.t0);q.bezierCurveTo(cm-wm*1.9,F.t0+L*.25,cm-wm*1.9,tb-L*.25,ce-we*1.05,tb);q.lineTo(ce+we*1.05,tb);q.bezierCurveTo(cm+wm*1.9,tb-L*.25,cm+wm*1.9,F.t0+L*.25,rt+S,F.t0);q.closePath();};
   for(const f of [-.8,-.4,0,.4,.8])folds.push([[cm+f*wm*.9,F.t0+L*.12],[ce+f*we*.9,tb-2*S]]);
   after=()=>{q.save();q.beginPath();q.rect(ce-we*1.2,tb-L*.02,we*2.4,L*.09);q.clip();trim(q,ce-we*1.3,tb-L*.02,ce+we*1.3,tb+L*.07,G,G.cuffKind||G.trimKind);q.restore();};}
  else if(kind==='pauldron'){const n=G.lames||3,top=F.t0-L*.1,tb=F.t0+L*(G.pauldronLen||.62),wd=G.pauldronW||1.5,cv=L*.07;
   // A pauldron: a domed plate over the shoulder and overlapping lames below it, riveted, with studs or spikes on the
   // blackened kind.
   outline=()=>{q.beginPath();q.moveTo(lt-wm*.5,top);q.bezierCurveTo(cm-wm*wd*1.15,F.t0+L*.04,cm-wm*wd,tb-L*.12,cm-wm*wd*.9,tb);q.quadraticCurveTo(cm,tb+cv,cm+wm*wd*.9,tb);q.bezierCurveTo(cm+wm*wd,tb-L*.12,cm+wm*wd*1.15,F.t0+L*.04,rt+wm*.5,top);q.closePath();};
   after=()=>{q.save();outline();q.clip();const l=cm-wm*wd*1.25,r=cm+wm*wd*1.25,yq=(x,t)=>{const u=(x-l)/(r-l);return t+2*u*(1-u)*cv*2;};
    for(let i=n;i>=1;i--){const t=top+(tb-top)*(.36+.64*i/(n+.5));
     q.save();q.filter=`blur(${1.4*S}px)`;q.strokeStyle='rgba(0,0,0,.75)';q.lineWidth=4*S;q.beginPath();q.moveTo(l,t+2*S);q.quadraticCurveTo(cm,t+2*cv+2*S,r,t+2*S);q.stroke();q.restore();
     q.strokeStyle=G.gilt?'rgba(232,185,49,.85)':'rgba(255,255,255,.32)';q.lineWidth=(G.gilt?2.4:1.4)*S;q.beginPath();q.moveTo(l,t);q.quadraticCurveTo(cm,t+2*cv,r,t);q.stroke();
     for(let k=-2;k<=2;k++){const x=cm+k*wm*.6;rivet(q,x,yq(x,t)-3.5*S,1.3*S);}
     if(G.spikes)for(let k=-3;k<=3;k++){const x=cm+(k+.5)*wm*.45;stud(q,x,yq(x,t)-11*S,3.6*S,G.base);}}
    if(G.spikes)for(let k=-2;k<=2;k++){const x=cm+k*wm*.55;stud(q,x,top+(tb-top)*.22+Math.abs(k)*3*S,4.4*S,G.base);}
    if(G.fluted)for(let k=-3;k<=3;k++)seam(q,[[cm+k*wm*.25,top+L*.06],[cm+k*wm*.5,top+(tb-top)*.42]],1.6*S);
    q.restore();};}
  else if(kind==='fur'){const tb=F.t0+L*.62;
   // The bearskin carried down over the upper arm: wider than the arm, ragged at its lower edge.
   outline=()=>{q.beginPath();q.moveTo(lt-wm*.9,F.t0-L*.06);q.bezierCurveTo(cm-wm*2,F.t0+L*.2,cm-wm*1.9,tb-L*.1,cm-wm*1.2,tb);q.quadraticCurveTo(cm,tb+L*.08,cm+wm*1.3,tb-L*.04);q.bezierCurveTo(cm+wm*1.9,tb-L*.2,cm+wm*1.8,F.t0+L*.15,rt+wm*.6,F.t0-L*.06);q.closePath();};
   after=()=>{seed=43;shaggyFur(q,outline,{root:G.furRoot||'#15110d',mid:G.furMid||'#3e352b',tip:G.furTip||'#8d8274',len:16*S,w:S,bbox:[cm-wm*2.4,F.t0-L*.1,cm+wm*2.4,tb+L*.12],flow:(x,y)=>{const a=Math.PI/2+(x-cm)/(wm*6);return [Math.cos(a),Math.sin(a)];}});};}
  else if(kind==='padded'){const n=5;
   // Gambeson arm: quilted rolls round the arm, each one stitched and puffed.
   outline=()=>{q.beginPath();for(let t=F.t0-L*.02;t<=F.t1+L*.02;t+=L/40){const [l]=row(t);q.lineTo(l-3*S,t);}for(let t=F.t1+L*.02;t>=F.t0-L*.02;t-=L/40){const [,r]=row(t);q.lineTo(r+3*S,t);}q.closePath();};
   after=()=>{q.save();outline();q.clip();for(let i=1;i<n;i++){const t=F.t0+L*i/n;const [l,r,cc]=row(t);q.filter=`blur(${1.2*S}px)`;q.strokeStyle=rgba(shade(G.base,-.8),.6);q.lineWidth=3*S;q.beginPath();q.moveTo(l-6*S,t);q.quadraticCurveTo(cc,t+4*S,r+6*S,t);q.stroke();
     q.strokeStyle=rgba(shade(G.base,.5),.3);q.lineWidth=3*S;q.beginPath();q.moveTo(l-6*S,t-5*S);q.quadraticCurveTo(cc,t-1*S,r+6*S,t-5*S);q.stroke();}q.restore();};}
  else if(kind==='puff'){const tb=F.t0+L*.5;
   outline=()=>{q.beginPath();q.moveTo(lt,F.t0-L*.02);q.bezierCurveTo(cm-wm*1.6,F.t0+L*.05,cm-wm*1.55,tb-L*.12,cm-wm*1.05,tb);q.lineTo(cm+wm*1.05,tb);q.bezierCurveTo(cm+wm*1.55,tb-L*.12,cm+wm*1.6,F.t0+L*.05,rt,F.t0-L*.02);q.closePath();};
   // Slashes: the lining puffs out through cuts in the outer cloth, edged in gold.
   after=()=>{q.save();outline();q.clip();for(const f of [-.95,-.45,.05,.55,1.0]){const x=cm+f*wm*.95,wd=wm*.2;q.fillStyle=G.slash||'#e8c56a';q.beginPath();q.moveTo(x,F.t0+L*.04);q.quadraticCurveTo(x+wd,F.t0+L*.25,x,tb-L*.04);q.quadraticCurveTo(x-wd,F.t0+L*.25,x,F.t0+L*.04);q.fill();
     q.strokeStyle='rgba(0,0,0,.35)';q.lineWidth=.8*S;q.stroke();}
    q.beginPath();q.rect(cm-wm*1.2,tb-L*.05,wm*2.4,L*.05);q.clip();trim(q,cm-wm*1.3,tb-L*.05,cm+wm*1.3,tb,G,G.trimKind);q.restore();};
   for(const f of [-.7,-.2,.3,.8])folds.push([[cm+f*wm*.6,F.t0],[cm+f*wm*1.2,tb]]);}}
 if(!outline)return c;
 // Cloth, weave and folds in the limb's frame, then the trims, then light it row by row.
 q.save();q.shadowColor='rgba(0,0,0,.35)';q.shadowBlur=3*S;q.shadowOffsetY=1.5*S;outline();q.fillStyle=G.base;q.fill();q.restore();
 q.save();outline();q.clip();weave(q,-W,-H,2*W,2*H,G);q.filter=`blur(${1.6*S}px)`;q.lineCap='round';
 for(const [a,b] of folds){q.strokeStyle=rgba(shade(G.base,-.8),.3);q.lineWidth=3.5*S;q.beginPath();q.moveTo(...a);q.lineTo(...b);q.stroke();q.strokeStyle=rgba(shade(G.base,.5),.25);q.lineWidth=2*S;q.beginPath();q.moveTo(a[0]+3*S,a[1]);q.lineTo(b[0]+3*S,b[1]);q.stroke();}
 q.restore();after();F.local(q);
 // Fade the top of a forearm sleeve into the fitted sleeve under it, so no seam shows at the elbow.
 // The bearskin on the arm melts into the mantle on the torso: its top fades out where the two meet.
 if(upper&&kind==='fur'){q.globalCompositeOperation='destination-out';const t0=F.t0-L*.08,t1=F.t0+L*.16;const gr=q.createLinearGradient(0,t0,0,t1);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=gr;q.fillRect(-W,-H,2*W,t1+H);q.globalCompositeOperation='source-over';}
 if(!upper&&!['angel','bag','vambrace','bracer'].includes(kind)){q.globalCompositeOperation='destination-out';const t0=kind==='trumpet'||kind==='wide'?F.t0+L*(kind==='wide'?.16:.41):F.t0+L*.08,t1=kind==='trumpet'||kind==='wide'?t0+L*.12:F.t0+L*.34;const gr=q.createLinearGradient(0,t0,0,t1);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=gr;q.fillRect(-W,-H,2*W,t1+H);q.globalCompositeOperation='source-over';}
 q.setTransform(1,0,0,1,0,0);
 wrapShade(c,{warp:0,hi:.2,lo:-.55,at:.15});return c;}
window.paintSleeve=async(part,G,refSrc)=>{const r=await load(refSrc);const box=[-80,-40,r.width+160,r.height+300];const c=drawStyledSleeve(null,box,r,part,G);return [c.toDataURL('image/png'),box];};
window.setup=async pelvisAt=>{PELVIS_AT=pelvisAt;};
window.paintLimb=async(baseSrc,part,G)=>{const b=await load(baseSrc);const W=b.width*S,H=b.height*S;const [c,g]=mk(W,H);seed=7;drawSleeve(g,b,W,H,part,G);return c.toDataURL('image/png');};
window.paintBoot=async(baseSrc,part,B)=>{const b=await load(baseSrc);const W=b.width*S,H=b.height*S;const [c,g]=mk(W,H);seed=11;drawBoot(g,b,W,H,part,B);return c.toDataURL('image/png');};
window.paintProp=async(box,kind,G,refSrcs)=>{const refs={};for(const [k,v] of Object.entries(refSrcs))refs[k]=await load(v);
 const [c,g]=mk(Math.round(box[2]*S),Math.round(box[3]*S));seed=7;PROP[kind](g,box,refs,G);return c.toDataURL('image/png');};
