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
 else if(tex==='velvet'){for(let i=0;i<w*h/10;i++){g.fillStyle=rnd()>.5?L:D;g.globalAlpha=.04+rnd()*.05;g.fillRect(x0+rnd()*w,y0+rnd()*h,1,1);}}
 else if(tex==='leather'){for(let i=0;i<w*h/30;i++){g.fillStyle=rnd()>.6?L:D;g.globalAlpha=.06+rnd()*.08;g.beginPath();g.arc(x0+rnd()*w,y0+rnd()*h,.6+rnd()*1.4,0,7);g.fill();}
  g.globalAlpha=.12;g.strokeStyle=D;g.lineWidth=.6;for(let i=0;i<w*h/900;i++){const x=x0+rnd()*w,y=y0+rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd()*10-5,y+rnd()*6);g.stroke();}}
 else if(tex==='brocade'){// Woven damask: a faint repeating flower in a lighter tone.
  for(let i=0;i<w*h/12;i++){g.fillStyle=rnd()>.5?L:D;g.globalAlpha=.04;g.fillRect(x0+rnd()*w,y0+rnd()*h,1,1);}
  g.globalAlpha=.16;g.fillStyle=L;const s=26;for(let y=y0,r=0;y<y0+h+s;y+=s,r++)for(let x=x0+(r%2)*s/2;x<x0+w+s;x+=s){g.beginPath();for(let k=0;k<4;k++){const a=k*Math.PI/2;g.ellipse(x+Math.cos(a)*4,y+Math.sin(a)*4,4,2,a,0,7);}g.fill();}}
 g.globalAlpha=1;}
// Vertical folds hanging down the cloth, placed across the width at the given fractions.
function folds(g,x0,y0,w,h,G,at=[.3,.7]){for(const f of at){const x=x0+w*f,fw=w*.12;const gr=g.createLinearGradient(x-fw,0,x+fw,0);
 gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.45,G.fold);gr.addColorStop(.62,rgba(shade(G.base,.4),.18));gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-fw,y0,2*fw,h);}}

// ---------- Trim bands ----------
function trim(g,x0,y0,x1,y1,G,kind=G.trimKind){const h=y1-y0;
 if(kind==='brocade'){g.fillStyle=gold(g,x0,y0,x0,y1);g.fillRect(x0,y0,x1-x0,h);const st=Math.max(6,h*.9);g.fillStyle=G.trim;
  for(let x=x0;x<x1;x+=st){g.beginPath();g.moveTo(x+st/2,y0+h*.2);g.lineTo(x+st*.85,y0+h/2);g.lineTo(x+st/2,y0+h*.8);g.lineTo(x+st*.15,y0+h/2);g.closePath();g.fill();}return;}
 if(kind==='embroidery'){g.fillStyle=G.trim;g.fillRect(x0,y0,x1-x0,h);g.strokeStyle=G.thread==='gold'?gold(g,x0,y0,x0,y1):silver(g,x0,y0,x0,y1);g.lineWidth=Math.max(.7,h*.08);
  g.beginPath();g.moveTo(x0,y0+h*.14);g.lineTo(x1,y0+h*.14);g.moveTo(x0,y1-h*.14);g.lineTo(x1,y1-h*.14);g.stroke();
  g.beginPath();for(let x=x0;x<x1;x+=h*1.1){g.moveTo(x,y0+h/2);g.quadraticCurveTo(x+h*.27,y0+h*.28,x+h*.55,y0+h/2);g.quadraticCurveTo(x+h*.82,y0+h*.72,x+h*1.1,y0+h/2);}g.stroke();return;}
 if(kind==='fur'){g.fillStyle=G.fur||'#efe9dc';g.fillRect(x0,y0,x1-x0,h);for(let i=0;i<(x1-x0)*h/2.5;i++){g.strokeStyle=rnd()>.5?'rgba(255,255,255,.55)':'rgba(60,50,40,.3)';g.lineWidth=.6;const x=x0+rnd()*(x1-x0),y=y0+rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*2.4,y+2+rnd()*2.5);g.stroke();}
  if(G.ermine){g.fillStyle='#15120f';for(let x=x0+h*.4,r=0;x<x1;x+=h*.9,r++){const y=y0+h*(r%2?.32:.66);g.beginPath();g.moveTo(x,y-h*.16);g.quadraticCurveTo(x+h*.1,y,x,y+h*.18);g.quadraticCurveTo(x-h*.1,y,x,y-h*.16);g.fill();}}return;}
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
function drawSleeve(g,b,W,H,part,G){const F=limbFrame(b,W,H);const arm=/Arm/.test(part),sh=/Shoulder/.test(part),thigh=/Thigh/.test(part),shin=/Shin/.test(part);
 const v1=arm?G.cuff??.86:1;const ta=vt(F,0)-4,tb=vt(F,v1);
 shadeLimb(g,F,W,H,G.base,ta,tb+1,u=>cyl(u)+foldK(u,sh?[.36]:[.3,.68]));
 F.local(g);g.save();g.beginPath();g.rect(-400,ta,800,tb-ta+1);g.clip();
 const L=Math.max(W,H)*1.5;g.globalCompositeOperation='source-atop';weave(g,-L/2,ta,L,tb-ta+2,G);g.restore();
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

// ---------- Torso, pelvis, skirt ----------
function inRef(g,box){g.setTransform(S,0,0,S,-box[0]*S,-box[1]*S);}
function bodyMask(refs,box,grow=0){const [c,g]=mk(box[2]*S,box[3]*S);inRef(g,box);
 g.drawImage(refs.torso,0,0);g.globalCompositeOperation='destination-in';g.drawImage(refs.buff,0,0);
 if(grow){const [c2,g2]=mk(c.width,c.height);for(let a=0;a<16;a++)g2.drawImage(c,Math.cos(a/16*6.283)*grow*S,Math.sin(a/16*6.283)*grow*S);g2.drawImage(c,0,0);return c2;}return c;}
let PELVIS_AT=[0,0];
function belt(g,x0,x1,y,G){const k=G.belt;if(!k)return;
 if(k==='rope'){g.save();g.lineWidth=6;g.strokeStyle='#b89a66';g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo((x0+x1)/2,y+4,x1,y);g.stroke();
  g.lineWidth=1.1;g.strokeStyle='rgba(90,66,30,.7)';for(let x=x0;x<x1;x+=4){g.beginPath();g.moveTo(x,y-3);g.lineTo(x+3,y+3);g.stroke();}
  const kx=x0+(x1-x0)*.6;g.fillStyle='#a8874f';g.beginPath();g.arc(kx,y+2,4.5,0,7);g.fill();g.lineWidth=3.6;g.strokeStyle='#b89a66';g.beginPath();g.moveTo(kx,y+4);g.quadraticCurveTo(kx-3,y+30,kx+1,y+50);g.moveTo(kx+2,y+4);g.quadraticCurveTo(kx+7,y+26,kx+6,y+42);g.stroke();
  g.fillStyle='#8a6c3a';for(const [x,yy] of [[kx+1,y+52],[kx+6,y+44]]){g.beginPath();g.ellipse(x,yy,2.4,3.4,0,0,7);g.fill();}g.restore();return;}
 if(k==='sash'){g.save();g.lineWidth=12;g.strokeStyle=G.sash;g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo((x0+x1)/2,y+4,x1,y);g.stroke();
  g.lineWidth=1;g.strokeStyle='rgba(0,0,0,.25)';for(const d of [-3,1,4]){g.beginPath();g.moveTo(x0,y+d);g.quadraticCurveTo((x0+x1)/2,y+4+d,x1,y+d);g.stroke();}
  const kx=x0+(x1-x0)*.3;g.fillStyle=G.sash;shadowOn(g,2,1);g.beginPath();g.moveTo(kx-5,y);g.lineTo(kx+5,y);g.lineTo(kx+9,y+58);g.lineTo(kx-1,y+56);g.closePath();g.fill();g.beginPath();g.moveTo(kx-3,y);g.lineTo(kx+6,y);g.lineTo(kx-2,y+48);g.lineTo(kx-10,y+46);g.closePath();g.fill();shadowOff(g);g.restore();return;}
 const col=G.beltColor||(k==='gold'?'#5a1f14':'#4a2e1a'),w=9;g.save();shadowOn(g,2,1);g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo((x0+x1)/2,y+4,x1,y);g.stroke();shadowOff(g);
 g.lineWidth=.7;g.setLineDash([1.6,1.4]);g.strokeStyle='rgba(255,230,190,.35)';for(const d of [-w*.32,w*.32]){g.beginPath();g.moveTo(x0,y+d);g.quadraticCurveTo((x0+x1)/2,y+4+d,x1,y+d);g.stroke();}g.setLineDash([]);
 if(k==='gold')for(let x=x0+8;x<x1;x+=15){g.fillStyle=gold(g,x-4,y-4,x+4,y+4);g.beginPath();g.roundRect(x-3.5,y-3.5,7,7,1.5);g.fill();}
 const bx=x0+(x1-x0)*.6;g.fillStyle=k==='gold'?gold(g,bx-8,y-8,bx+8,y+8):silver(g,bx-8,y-8,bx+8,y+8);g.beginPath();g.roundRect(bx-7,y-7,14,14,3);g.fill();g.fillStyle=col;g.fillRect(bx-3.5,y-3.5,7,7);
 // The belt's long tail, hanging from the buckle (a 14th-century fashion).
 if(G.tail){g.fillStyle=col;g.beginPath();g.moveTo(bx+2,y+3);g.lineTo(bx+9,y+3);g.lineTo(bx+8,y+62);g.lineTo(bx+3,y+62);g.closePath();g.fill();g.fillStyle=k==='gold'?gold(g,bx,y+56,bx+10,y+66):silver(g,bx,y+56,bx+10,y+66);g.fillRect(bx+2,y+58,8,8);}
 for(const p of G.hang||[]){const x=x0+(x1-x0)*p.at;shadowOn(g,2,1.5);
  if(p.kind==='pouch'){g.fillStyle='#5b3a22';g.beginPath();g.moveTo(x-10,y+4);g.lineTo(x+10,y+4);g.quadraticCurveTo(x+13,y+30,x,y+32);g.quadraticCurveTo(x-13,y+30,x-10,y+4);g.fill();shadowOff(g);
   g.fillStyle='#46291a';g.beginPath();g.moveTo(x-11,y+3);g.lineTo(x+11,y+3);g.quadraticCurveTo(x+8,y+16,x,y+18);g.quadraticCurveTo(x-8,y+16,x-11,y+3);g.fill();g.fillStyle=silver(g,x-2,y+13,x+2,y+17);g.beginPath();g.arc(x,y+15,2,0,7);g.fill();}
  if(p.kind==='scroll'){g.fillStyle='#e8dcc0';g.save();g.translate(x,y+20);g.rotate(.25);g.fillRect(-4,-16,8,32);g.fillStyle='#b39c74';g.fillRect(-5,-17,10,3);g.fillRect(-5,14,10,3);g.fillStyle='#8c1d1d';g.fillRect(-4.5,-2,9,3);g.restore();}
  if(p.kind==='knife'){g.save();g.translate(x,y+4);g.rotate(.18);g.fillStyle='#3b2414';g.fillRect(-4,0,8,30);g.fillStyle=silver(g,-4,30,4,30);g.beginPath();g.moveTo(-3,30);g.lineTo(3,30);g.lineTo(0,46);g.closePath();g.fill();g.fillStyle=gold(g,-6,-2,6,2);g.fillRect(-6,-2,12,4);g.restore();}
  if(p.kind==='keys'){g.strokeStyle=silver(g,x-6,y,x+6,y+30);g.lineWidth=1.6;g.beginPath();g.arc(x,y+10,5,0,7);g.stroke();for(const [dx,len] of [[-4,20],[1,24],[5,17]]){g.beginPath();g.moveTo(x+dx,y+14);g.lineTo(x+dx,y+14+len);g.lineTo(x+dx+3,y+14+len);g.stroke();}}
  shadowOff(g);}
 g.restore();}
function skirtCloth(g,G){const flare=G.flare??0;seed=7;g.fillStyle=cloth(g,16-flare,240+flare,G.base,{hi:.16,lo:-.55,at:.55});g.fillRect(-40,240,340,400);
 weave(g,-20,240,300,380,G);folds(g,0,240,260,380,G,[.22,.4,.6,.8]);if(G.panel){g.fillStyle=G.panel;g.fillRect(96,240,58,380);}}
const PROP={
 torso:(g,box,refs,G)=>{inRef(g,box);
  const body=bodyMask(refs,box,3);const [c,gc]=mk(body.width,body.height);gc.drawImage(body,0,0);gc.globalCompositeOperation='source-in';inRef(gc,box);
  gc.fillStyle=cloth(gc,-2,212,G.base,{hi:.16,lo:-.5,at:.55});gc.fillRect(-40,-40,300,500);gc.globalCompositeOperation='source-atop';
  weave(gc,-30,-10,270,430,G);folds(gc,-30,-10,270,430,G,[.38,.72]);
  if(G.panel){gc.fillStyle=G.panel;gc.fillRect(96,60,58,400);gc.fillStyle='rgba(0,0,0,.25)';gc.fillRect(94,60,2,400);gc.fillRect(154,60,2,400);}
  if(G.neck==='v'){gc.globalCompositeOperation='destination-out';gc.beginPath();gc.moveTo(98,58);gc.lineTo(146,58);gc.lineTo(124,170);gc.closePath();gc.fill();gc.globalCompositeOperation='source-atop';
   for(const side of [[[98,58],[124,170],[116,174],[88,62]],[[146,58],[124,170],[132,174],[156,62]]]){gc.beginPath();gc.moveTo(...side[0]);for(const q of side.slice(1))gc.lineTo(...q);gc.closePath();gc.save();gc.clip();trim(gc,80,50,170,180,G,G.trimKind==='embroidery'?'embroidery':'plain');gc.restore();}
   // The undershirt showing in the V.
   gc.globalCompositeOperation='destination-over';gc.fillStyle=G.under||'#e9e1cf';gc.beginPath();gc.moveTo(98,58);gc.lineTo(146,58);gc.lineTo(124,170);gc.closePath();gc.fill();}
  else if(G.neck==='laced'){gc.save();gc.beginPath();gc.moveTo(86,60);gc.bezierCurveTo(104,80,140,80,156,58);gc.lineTo(158,50);gc.bezierCurveTo(140,70,104,70,84,50);gc.closePath();gc.clip();trim(gc,70,40,170,90,G);gc.restore();
   gc.fillStyle=shade(G.base,-.6);gc.beginPath();gc.moveTo(118,74);gc.lineTo(124,74);gc.lineTo(121,126);gc.closePath();gc.fill();
   gc.strokeStyle=G.lace||'#3b2615';gc.lineWidth=1.3;for(let y=82;y<122;y+=8){gc.beginPath();gc.moveTo(114,y);gc.lineTo(128,y+6);gc.moveTo(128,y);gc.lineTo(114,y+6);gc.stroke();}}
  else if(G.neck==='buttoned'){gc.save();gc.beginPath();gc.moveTo(86,60);gc.bezierCurveTo(104,80,140,80,156,58);gc.lineTo(158,50);gc.bezierCurveTo(140,70,104,70,84,50);gc.closePath();gc.clip();trim(gc,70,40,170,90,G);gc.restore();
   gc.fillStyle='rgba(0,0,0,.3)';gc.fillRect(120,72,2,330);for(let y=84;y<300;y+=16){gc.fillStyle=G.trimKind==='brocade'?gold(gc,117,y-3,125,y+3):'#3a2a1a';gc.beginPath();gc.arc(124,y,3.2,0,7);gc.fill();}}
  if(G.chest==='lacedbodice'){gc.fillStyle=shade(G.base,-.45);gc.beginPath();gc.moveTo(112,120);gc.lineTo(132,120);gc.lineTo(128,290);gc.lineTo(116,290);gc.closePath();gc.fill();gc.strokeStyle=G.lace||'#e8d9b0';gc.lineWidth=1.4;for(let y=128;y<284;y+=11){gc.beginPath();gc.moveTo(112,y);gc.lineTo(132,y+7);gc.moveTo(132,y);gc.lineTo(112,y+7);gc.stroke();}}
  if(G.emblem==='cross'){gc.fillStyle=G.emblemColor;const [x,y]=[124,190];gc.fillRect(x-7,y-34,14,68);gc.fillRect(x-30,y-7,60,14);}
  if(G.emblem==='wolf'){gc.fillStyle=G.emblemColor;gc.save();gc.translate(124,190);gc.beginPath();gc.moveTo(-18,-26);gc.lineTo(-8,-12);gc.lineTo(8,-12);gc.lineTo(18,-26);gc.lineTo(16,0);gc.quadraticCurveTo(10,20,0,30);gc.quadraticCurveTo(-10,20,-16,0);gc.closePath();gc.fill();gc.fillStyle=G.base;for(const s of [-1,1]){gc.beginPath();gc.ellipse(s*7,-2,3,1.6,s*.4,0,7);gc.fill();}gc.restore();}
  gc.globalCompositeOperation='source-over';g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,0);inRef(g,box);
  if(G.capelet){const C={...G,...G.capelet};
   // The capelet: a short cape from the neck over the shoulders, longest at the chest, with the hood lying in folds
   // round the back of the neck. Its edges run out to the torso's sides, where the shoulder pieces carry it on.
   const hem=C.hem||150,pt=C.point||176;const path=()=>{g.beginPath();g.moveTo(-6,96);g.bezierCurveTo(10,62,60,46,96,40);g.lineTo(150,40);g.bezierCurveTo(182,46,220,62,226,100);
    if(C.dag){const xs=[226,200,174,148,122,96,70,44,18,-6];for(let i=1;i<xs.length;i++){const x=xs[i],px=xs[i-1];const yb=hem+(pt-hem)*Math.max(0,1-Math.abs((x+px)/2-122)/110);g.quadraticCurveTo((x+px)/2,yb+16,x,yb-4);}}
    else{g.bezierCurveTo(214,hem-10,170,pt-6,122,pt);g.bezierCurveTo(76,pt-6,22,hem-10,-6,96);}g.closePath();};
   g.save();shadowOn(g,5,4,.45);path();g.fillStyle=C.base;g.fill();shadowOff(g);path();g.clip();
   g.fillStyle=cloth(g,-6,226,C.base,{hi:.18,lo:-.48,at:.55});g.fillRect(-40,0,300,220);weave(g,-30,20,270,200,C);folds(g,-30,20,270,200,C,[.25,.5,.75]);
   if(C.trimKind){g.lineWidth=7;g.strokeStyle=C.trim;path();g.stroke();}g.restore();
   // The hood, down: a soft heap of cloth round the back of the neck that rests on the capelet.
   g.save();shadowOn(g,4,3,.4);g.beginPath();g.moveTo(52,74);g.bezierCurveTo(50,30,90,6,122,6);g.bezierCurveTo(156,6,194,30,192,74);g.bezierCurveTo(184,92,160,92,150,72);g.bezierCurveTo(144,58,100,58,94,72);g.bezierCurveTo(84,92,60,92,52,74);g.closePath();
   g.fillStyle=C.base;g.fill();shadowOff(g);g.clip();g.fillStyle=cloth(g,50,194,C.base,{hi:.22,lo:-.5});g.fillRect(40,0,170,100);weave(g,40,0,170,100,C);
   g.strokeStyle=rgba(shade(C.base,-.6),.6);g.lineWidth=2;for(const [a,b2] of [[[70,40],[86,78]],[[96,24],[104,60]],[[150,24],[142,60]],[[176,40],[160,78]]]){g.beginPath();g.moveTo(...a);g.quadraticCurveTo((a[0]+b2[0])/2+4,(a[1]+b2[1])/2,...b2);g.stroke();}
   g.beginPath();g.moveTo(92,70);g.bezierCurveTo(100,52,144,52,152,70);g.lineWidth=5;g.strokeStyle=shade(C.lining||C.base,-.35);g.stroke();g.restore();}
  if(G.mantle){// A fur collar or mantle over the shoulders.
   g.save();shadowOn(g,3,2);g.beginPath();g.moveTo(30,92);g.bezierCurveTo(40,48,84,40,122,40);g.bezierCurveTo(160,40,204,48,214,92);g.bezierCurveTo(196,110,162,100,150,84);g.bezierCurveTo(140,66,104,66,94,84);g.bezierCurveTo(82,100,48,110,30,92);g.closePath();
   g.fillStyle='#000';g.fill();shadowOff(g);g.clip();trim(g,20,30,230,120,{...G,fur:G.mantleFur},'fur');g.restore();}},
 // The skirt's cloth in torso pixels; the pelvis piece paints the very same pixels, so no seam shows between them.
 skirt:(g,box,refs,G)=>{inRef(g,box);g.translate(-PELVIS_AT[0],-PELVIS_AT[1]);
  const hem=G.hem||560,flare=G.flare??0;const path=()=>{g.beginPath();g.moveTo(44,300);g.bezierCurveTo(90,292,170,292,208,300);g.bezierCurveTo(222,380,232+flare,hem-90,236+flare,hem);g.quadraticCurveTo(130,hem+24,20-flare,hem);g.bezierCurveTo(24-flare,hem-90,32,380,44,300);g.closePath();};
  g.save();path();g.clip();skirtCloth(g,G);
  if(G.split){g.fillStyle=shade(G.base,-.7);g.beginPath();g.moveTo(130,hem-120);g.lineTo(137,hem+24);g.lineTo(123,hem+24);g.closePath();g.fill();}
  g.save();g.beginPath();g.moveTo(-40,hem-15);g.quadraticCurveTo(130,hem+10,300,hem-15);g.lineTo(300,hem+40);g.lineTo(-40,hem+40);g.closePath();g.clip();trim(g,-40,hem-20,300,hem+30,G,G.hemKind||G.trimKind);g.restore();
  g.restore();},
 pelvis:(g,box,refs,G)=>{inRef(g,box);
  g.drawImage(refs.pelvis,0,0);for(let a=0;a<12;a++)g.drawImage(refs.pelvis,Math.cos(a/12*6.283)*3,Math.sin(a/12*6.283)*3);
  g.globalCompositeOperation='source-atop';g.save();g.translate(-PELVIS_AT[0],-PELVIS_AT[1]);skirtCloth(g,G);g.restore();
  g.globalCompositeOperation='source-over';belt(g,-4,170,G.beltY??14,G);},
};
// Boots: soft leather riding boots on the shin and foot pictures, with a turned-down cuff and no laces.
function drawBoot(g,b,W,H,part,B){const F=limbFrame(b,W,H);const foot=/Foot|Boot/.test(part);F.local(g);
 const ta=foot?vt(F,0)-6:vt(F,B.top??.12);g.setTransform(1,0,0,1,0,0);shadeLimb(g,F,W,H,B.base,foot?-1e9:ta,1e9,u=>cyl(u,{hi:.34,lo:-.5,at:.55}));F.local(g);
 const L=Math.max(W,H)*1.5;g.save();g.globalCompositeOperation='source-atop';weave(g,-L/2,ta,L,F.t1-ta+4,{tex:'leather',light:'rgba(255,240,220,.6)',dark:'rgba(20,10,0,.7)'});g.restore();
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
window.setup=async pelvisAt=>{PELVIS_AT=pelvisAt;};
window.paintLimb=async(baseSrc,part,G)=>{const b=await load(baseSrc);const W=b.width*S,H=b.height*S;const [c,g]=mk(W,H);seed=7;drawSleeve(g,b,W,H,part,G);return c.toDataURL('image/png');};
window.paintBoot=async(baseSrc,part,B)=>{const b=await load(baseSrc);const W=b.width*S,H=b.height*S;const [c,g]=mk(W,H);seed=11;drawBoot(g,b,W,H,part,B);return c.toDataURL('image/png');};
window.paintProp=async(box,kind,G,refSrcs)=>{const refs={};for(const [k,v] of Object.entries(refSrcs))refs[k]=await load(v);
 const [c,g]=mk(Math.round(box[2]*S),Math.round(box[3]*S));seed=7;PROP[kind](g,box,refs,G);return c.toDataURL('image/png');};
