import fs from 'node:fs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
process.chdir(new URL('../..',import.meta.url).pathname);
const out='assets/ui/music-covers/catalog';fs.mkdirSync(out,{recursive:true});
const make=await characterFactory(),roster=Object.values(JSON.parse(fs.readFileSync('strategy/assets/circle-appearances.json'))),looks=JSON.parse(fs.readFileSync('scripts/video/kinetic-cast-looks.json'));
const cv=createCanvas(792,1238),ctx=cv.getContext('2d'),people=[];
for(let i=0;i<24;i++){
 const p=make(i<looks.length?looks[i].appearance:roster[(i*17+11)%roster.length]);
 for(let f=0;f<12;f++){ctx.clearRect(0,0,792,1238);p.draw(ctx,{action:1,eyebrows:i%3===0?2:1});}
 const data=ctx.getImageData(0,0,792,1238).data;let l=792,t=1238,r=0,b=0;
 for(let y=0;y<1238;y++)for(let x=0;x<792;x++)if(data[(y*792+x)*4+3]>30){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
 const cut=createCanvas(r-l+1,b-t+1);cut.getContext('2d').drawImage(cv,-l,-t);people.push(cut);
 p.sm.delete();p.vm.delete();p.art.delete();
}
const backgrounds=await Promise.all(Array.from({length:6},(_,i)=>loadImage(`scripts/video/cover-sources/${i}.jpg`)));
const palettes=[['#f0e7d4','#1a3931'],['#b8ccd9','#282d55'],['#932e38','#ffd6b4'],['#242126','#e8bd71'],['#c7c039','#253d30'],['#efd4dc','#8c304a'],['#557ab3','#ffded0'],['#bd6543','#efe0bc']];
const names=Array(8).fill('');
const sheet=createCanvas(1536,1536),sc=sheet.getContext('2d');
for(let i=0;i<96;i++){
 const v=Math.floor(i/12),family=i%12,[paper,ink]=palettes[v],p=people[(v*3+family)%24];
 const c=createCanvas(384,384),g=c.getContext('2d');g.fillStyle=paper;g.fillRect(0,0,384,384);
 const photo=(n,x=0,y=0,w=384,h=384)=>{const im=backgrounds[n],zoom=1+v*.045,sw=im.width/zoom,sh=im.height/zoom;g.drawImage(im,(im.width-sw)*.5,(im.height-sh)*.5,sw,sh,x,y,w,h);};
 const person=(x,y,h,portrait=false)=>{const sh=portrait?p.height*.43:p.height, w=h*p.width/sh;g.drawImage(p,0,0,p.width,sh,x-w/2,y,w,h);};
 const text=(s,x,y,size,color=ink)=>{g.fillStyle=color;g.font=`900 ${size}px sans-serif`;g.fillText(s,x,y);};
 if(family===0){person(192,15,420,true);g.fillStyle=ink;g.fillRect(0,320,384,64);text(names[v],18,358,28,paper);}
 if(family===1){g.fillStyle=ink;g.fillRect(25,25,334,334);person(192,36,335);text('VOL. '+(v+1),15,48,24,paper);}
 if(family===2){photo(0);person(255,91,320);text(names[v].split(' ')[0],16,46,36,'#fff4df');}
 if(family===3){photo(1);text(names[v],18,42,29,'#fff1d6');}
 if(family===4){photo(2,24,24,336,292);text(names[v],26,351,25);}
 if(family===5){photo(v%2?3:4);g.fillStyle='#00000028';g.fillRect(0,0,384,384);text(names[v],22,346,29,'#fff5df');}
 if(family===6){photo(5);person(192,129,237);text(names[v],23,45,28,'#f5d6a3');}
 if(family===7){for(let n=0;n<4;n++){g.save();g.beginPath();g.rect(12+n%2*186,12+Math.floor(n/2)*174,174,162);g.clip();g.fillStyle=n%2?ink:paper;g.fillRect(0,0,384,384);person(99+n%2*186+(n%2?15:-10),15+Math.floor(n/2)*174,185,true);g.restore();}text(names[v],12,379,20);}
 if(family===8){g.fillStyle=ink;g.fillRect(0,0,384,384);g.save();g.translate(192,184);g.rotate(-.10);g.fillStyle='#f4ecd9';g.fillRect(-137,-155,274,310);g.save();g.beginPath();g.rect(-123,-141,246,250);g.clip();g.fillStyle=paper;g.fillRect(-123,-141,246,250);person(0,-133,288,true);g.restore();text(names[v],-120,140,20);g.restore();}
 if(family===9){const words=['SIDE','A'];for(let n=0;n<5;n++)text(words[n%words.length],-10,65+n*73,70);g.fillStyle=paper;g.fillRect(241,214,128,157);person(306,219,156);}
 if(family===10){g.fillStyle=ink;g.fillRect(0,0,384,384);for(let n=0;n<10;n++){g.strokeStyle=paper;g.lineWidth=7;g.beginPath();g.ellipse(192,192,35+n*17,80+n*17,-.65,0,Math.PI*2);g.stroke();}g.fillStyle=ink;g.fillRect(35,156,314,68);text(names[v],45,199,27,paper);}
 if(family===11){photo(3);g.fillStyle=paper;g.fillRect(0,0,166,384);person(102,25,400,true);text(names[v].split(' ')[0],173,355,24,'#fff');}
 fs.writeFileSync(`${out}/${String(i).padStart(2,'0')}.jpg`,c.toBuffer('image/jpeg',88));
 if(i<36){
 const title=['AFTER MIDNIGHT','NOT YOUR GIRL','SILVER LINING','BACKSEAT','HOME AGAIN','OPEN ROAD','ONE NIGHT','SOMEBODY NEW','STILL HERE','LOUDER','ECHOES','BLUE'][family];
 const top=[2,3,6].includes(family),dark=[4,7,9].includes(family);
 text(title,25,top?39:family===10?201:361,26,dark?ink:family===0?paper:'#fff5df');
 sc.drawImage(c,i%6*256,Math.floor(i/6)*256,256,256);
 }
}
fs.mkdirSync('outputs/cover-art',{recursive:true});fs.writeFileSync('outputs/cover-art/catalog-preview.jpg',sheet.toBuffer('image/jpeg',90));
console.log('Rendered 96 covers across 12 compositions with 24 character cutouts.');process.exit(0);
