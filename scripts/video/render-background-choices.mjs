import fs from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
process.chdir(new URL('../..',import.meta.url).pathname);
const make=await characterFactory(),roster=JSON.parse(fs.readFileSync('strategy/assets/circle-appearances.json'));
const cast=Object.values(roster),out='assets/ui/backgrounds';fs.mkdirSync(out,{recursive:true});
const jobs=[['scratch',4,'#34556b',1,0],['influencer',16,'#6d3864',24,0],['alumni',26,'#414b86',14,0],['pop',38,'#75455d',32,1],['rap',51,'#465947',7,1],['indie',62,'#4c4764',1,6],['theatre',74,'#703b46',16,0],['country',83,'#786043',1,7],['custom',95,'#56396a',1,0]];
// Pass ids to render only those cards, e.g. `node scripts/video/render-background-choices.mjs custom`.
const only=process.argv.slice(2);
const cv=createCanvas(600,600),c=cv.getContext('2d');
function rect(x,y,w,h,color,r=12){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function line(x,y,x2,y2,color,width=5){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
for(const [id,index,bg,action,musicMode] of jobs.filter(([id])=>!only.length||only.includes(id))){
 const person=make(cast[index%cast.length]);
 for(let f=0;f<18;f++){
  c.fillStyle=bg;c.fillRect(0,0,600,600);
  c.fillStyle='#ffffff0d';c.beginPath();c.arc(320,280,240,0,Math.PI*2);c.fill();
  if(id==='scratch'){for(let i=0;i<7;i++)rect(i*95,340-(i%3)*35,70,260,'#162e4144',2);}
  if(id==='alumni'){rect(28,38,544,480,'#b7b8e4',28);rect(43,54,514,447,bg,19);line(250,518,200,558,'#b7b8e4',12);line(350,518,400,558,'#b7b8e4',12);}
  if(id==='theatre'){rect(0,0,115,600,'#b35667',0);rect(485,0,115,600,'#b35667',0);for(let i=0;i<3;i++){line(20+i*35,0,20+i*35,600,'#8c3f52',8);line(500+i*35,0,500+i*35,600,'#8c3f52',8);}}
  if(id==='custom'){
   // Connected circles drawn as shapes: the canvas font lacks most symbol glyphs.
   const hubs=[[85,105,'note'],[235,60,'star'],[545,85,'heart'],[75,300,'crown'],[95,505,'sparkle'],[230,560,'star']];
   for(const [x,y] of hubs)line(330,330,x,y,'#d6b16770',4);
   for(const [x,y,icon] of hubs){c.fillStyle='#d6b167';c.beginPath();c.arc(x,y,44,0,Math.PI*2);c.fill();c.fillStyle='#fff2d7';c.beginPath();c.arc(x,y,36,0,Math.PI*2);c.fill();c.fillStyle='#7a4f1f';c.beginPath();
    if(icon==='star'||icon==='sparkle'){const points=icon==='star'?5:4,outer=20,inner=icon==='star'?9:6;for(let i=0;i<points*2;i++){const r=i%2?inner:outer,t=Math.PI*i/points-Math.PI/2;c.lineTo(x+r*Math.cos(t),y+r*Math.sin(t));}}
    if(icon==='heart'){c.moveTo(x,y+18);c.bezierCurveTo(x-30,y-2,x-14,y-26,x,y-10);c.bezierCurveTo(x+14,y-26,x+30,y-2,x,y+18);}
    if(icon==='crown'){c.moveTo(x-20,y+14);c.lineTo(x-22,y-12);c.lineTo(x-10,y);c.lineTo(x,y-18);c.lineTo(x+10,y);c.lineTo(x+22,y-12);c.lineTo(x+20,y+14);}
    if(icon==='note'){c.arc(x-6,y+12,8,0,Math.PI*2);c.rect(x,y-20,5,32);c.rect(x,y-20,16,6);}
    c.fill();}
  }
  if(id==='rap'){for(let i=0;i<4;i++)line(30,350+i*54,570,350+i*54,'#a5bc8422',3);}
  if(id==='influencer'){rect(145,20,310,565,'#dfc3df',35);rect(157,35,286,535,bg,25);rect(238,42,125,15,'#352b43',8);}
  person.draw(c,{x:-110,y:-180,size:1.03,action,musicMode,eyebrows:1});
  if(id==='influencer'){rect(393,185,147,75,'#ead4ed',20);c.fillStyle='#874c7d';c.font='bold 32px sans-serif';c.fillText('♥ +1',414,234);}
  if(id==='scratch'){rect(34,442,107,116,'#dcad81',10);line(64,442,64,424,'#f1d2af',7);line(64,424,113,424,'#f1d2af',7);line(113,424,113,442,'#f1d2af',7);}
  if(id==='pop'){c.fillStyle='#eebcdd';c.font='78px serif';c.fillText('♪',450,130);c.fillText('♫',50,230);}
 }
 fs.writeFileSync(`${out}/${id}.png`,cv.toBuffer('image/png'));console.log(id);
 person.sm.delete();person.vm.delete();person.art.delete();
}
process.exit(0);
