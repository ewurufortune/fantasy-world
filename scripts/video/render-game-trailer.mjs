import fs from 'node:fs';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import ts from 'typescript';
import {characterFactory} from './rive-offline.mjs';
process.chdir(path.resolve(import.meta.dirname,'../..'));
const OUT=path.resolve('output/essential-popstar-2/game-trailer-v3');fs.mkdirSync(OUT,{recursive:true});
for(const [f,n] of [['Arial Bold.ttf','Bold'],['Arial.ttf','Body'],['Georgia Bold.ttf','Serif']])GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/'+f,n);
const source=fs.readFileSync('src/location-assets.ts','utf8').replace(/require\("\.\.\/(.*?)"\)/g,(_,p)=>JSON.stringify(p));
const {locationAssets}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
const rooms={};for(const name of ['rooftop','backstage','office','awards']){const cv=createCanvas(1920,1080),q=cv.getContext('2d');for(const a of [...locationAssets[name]].reverse()){if(name==='office'&&['GOLDROOM','NIGHTWAVE','Visitor chair 1','Visitor chair 2','Executive chair','Executive desk — right'].includes(a.name))continue;if(name==='rooftop'&&['Coffee table','Lounge sofa'].includes(a.name))continue;if(name==='awards'&&a.name==='Event title')continue;const im=await loadImage(a.source);q.drawImage(im,a.x,a.y,a.width,a.height);}rooms[name]=cv;}
const concertSource=fs.readFileSync('src/concert-assets.ts','utf8').replace(/require\('\.\.\/(.*?)'\)/g,(_,p)=>JSON.stringify(p));
const {concertAssets,concertSources}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(concertSource,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
rooms.concert=createCanvas(1920,1080);const stageContext=rooms.concert.getContext('2d');
async function paintConcert(n){if(n.items){for(const child of n.items)await paintConcert(child);return;}const im=await loadImage(concertSources[n.asset]);if(n.tint){const tinted=createCanvas(n.width,n.height),tc=tinted.getContext('2d');tc.drawImage(im,0,0,n.width,n.height);tc.globalCompositeOperation='source-in';tc.fillStyle=n.tint==='trim'?'#eaabff':n.tint==='screen'?'#704fb6':(n.lamp%2?'#f5b4e9':'#83d9ff');tc.fillRect(0,0,n.width,n.height);stageContext.drawImage(tinted,n.x,n.y);}else stageContext.drawImage(im,n.x,n.y,n.width,n.height);}
for(const n of [concertAssets.platforms[0],concertAssets.sides[0],concertAssets.centers[2],concertAssets.rigs[0]])await paintConcert(n);
const make=await characterFactory(),looks=JSON.parse(fs.readFileSync('strategy/assets/circle-appearances.json'));
const keys=['circle_alumni_2','circle_social_benstiller','circle_social_penlopecruz','circle_social_johnboyega','circle_social_rosala','circle_social_blakelively'];
const overrides=[
 {hairColor:1,femaleHairStyle:1,femaleShirtStyle:15,femaleShirtVariant:8,frontShoe:2,backShoe:2},
 {bodyType:0,hairSet:1,maleHairStyle:3,hairColor:2,shirtStyle:10,femaleShirtStyle:0,shirtVariant:2,frontSleeveStyle:3,backSleeveStyle:3,frontFullSleeveVariant:2,backFullSleeveVariant:2,frontShoulderSleeveVariant:2,backShoulderSleeveVariant:2,frontShortSleeveVariant:2,backShortSleeveVariant:2,frontExtendedSleeveVariant:2,backExtendedSleeveVariant:2,waistClothingVariant:2,frontThighStyle:1,backThighStyle:1,frontShinStyle:1,backShinStyle:1,frontThighPantsVariant:2,backThighPantsVariant:2,frontShinPantsVariant:2,backShinPantsVariant:2,frontShoe:1,backShoe:1},
 {hairSet:2,femaleHairStyle:5,hairColor:2},
 {hairColor:1},
 {hairColor:4,femaleHairStyle:9},{}
];
const supplied=JSON.parse(fs.readFileSync('scripts/video/trailer-looks.json'));
const actors=keys.map((k,i)=>make(i===0?supplied.you:i===1?supplied.manager:{...looks[k],...overrides[i]}));
const W=1080,H=1920,FPS=24,T=34,cv=createCanvas(W,H),c=cv.getContext('2d');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;
function text(s,x,y,size=32,color='#fff',font='Bold',align='left'){c.font=`${size}px ${font}`;c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y);}
function box(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function lines(s,x,y,w,size=32,color='#fff',font='Bold'){c.font=`${size}px ${font}`;let row='',dy=0;for(const word of s.split(' ')){if(c.measureText(row+word).width>w&&row){text(row.trim(),x,y+dy,size,color,font);row='';dy+=size*1.3;}row+=word+' ';}text(row.trim(),x,y+dy,size,color,font);}
function grad(top,bottom){const g=c.createLinearGradient(0,0,0,1280);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;}
function bg(name,t){const z=1.24+Math.sin(t*.2)*.02;c.save();c.translate(360,625);c.scale(z,z);c.drawImage(rooms[name],-960,-540);c.restore();c.fillStyle=grad('#190d2d33','#09061255');c.fillRect(0,0,720,1280);}
function particles(t,n=60){c.save();for(let i=0;i<n;i++){const x=(i*137.37+Math.sin(t+i)*20)%720,y=(i*83.19+t*(18+i%20))%1280,a=.22+.5*Math.abs(Math.sin(t+i));c.globalAlpha=a;c.fillStyle=i%3?'#ffe5a1':'#efb9ff';const r=1+i%3;c.fillRect(x,y,r,r*2);if(i%8===0){c.fillRect(x-5,y+2,12,1);c.fillRect(x,y-4,1,12);}}c.restore();}
function actor(i,x,y,size,opts={}){actors[i].draw(c,{x,y,size,eyebrows:i===1?supplied.manager.eyebrows:1,...opts});}
function top(label){box(32,40,656,46,23,'#130e25bd');text('ESSENTIAL POPSTAR 2',52,70,17,'#ffe7ab');text(label,664,70,14,'#fff','Body','right');}
function bubble(name,s,t,side='left'){const y=962,e=ease(t/.35);c.save();c.translate(0,(1-e)*35);c.globalAlpha=e;c.shadowColor='#10041d99';c.shadowBlur=24;box(30,y,660,222,25,'#fff6fa');c.shadowBlur=0;const xx=side==='left'?190:530;c.fillStyle='#fff6fa';c.beginPath();c.moveTo(xx-22,y+1);c.lineTo(xx+5,y-34);c.lineTo(xx+25,y+1);c.fill();text(name.toUpperCase(),58,y+40,19,'#91406c');lines(s,58,y+85,600,31,'#2d1934','Body');c.restore();}
function card(i,x,y,rot,label,sub,t){c.save();c.translate(x,y+Math.sin(t*2+i)*9);c.rotate(rot);c.shadowColor='#05020ea0';c.shadowBlur=30;c.shadowOffsetY=12;box(-137,-226,274,452,7,'#fff4e9');c.shadowBlur=0;c.shadowOffsetY=0;c.save();c.beginPath();c.rect(-125,-214,250,345);c.clip();c.fillStyle=['#5b426e','#5c7e87','#ac637d'][i%3];c.fillRect(-125,-214,250,345);actor(i,-410,-480,1.05,{action:14,eyebrows:1});c.restore();text(label,0,173,26,'#302038','Serif','center');text(sub,0,203,13,'#77586d','Body','center');c.restore();}
function stage(t){c.fillStyle='#100b20';c.fillRect(0,0,720,1280);c.save();c.translate(360,240);c.scale(.95,.95);c.drawImage(rooms.concert,-960,0);c.restore();c.save();c.globalCompositeOperation='screen';for(let i=0;i<4;i++){c.fillStyle=i%2?'#e597ff20':'#a0cfff24';c.beginPath();c.moveTo(100+i*175,0);c.lineTo(80+i*130+Math.sin(t+i)*170,1000);c.lineTo(370+i*120+Math.sin(t+i)*170,1000);c.fill();}c.restore();actor(0,188.5,767.5,.35,{action:31,musicMode:3});for(let i=0;i<20;i++){const x=i*42-35,y=1170+Math.sin(i)*22;c.fillStyle='#170f28';c.beginPath();c.arc(x,y,24,0,7);c.fill();c.fillRect(x-24,y,48,120);c.save();c.translate(x,y+35);c.rotate(Math.sin(t*3+i)*.28-.5);c.fillRect(-7,-95,14,110);c.restore();}particles(t,95);}
function render(t){c.resetTransform();c.clearRect(0,0,W,H);c.scale(1.5,1.5);c.fillStyle='#170d26';c.fillRect(0,0,720,1280);
 if(t<4){stage(t);text('THIS COULD',360,180,50,'#fff','Bold','center');text('BE YOU.',360,250,74,'#ffe1a0','Bold','center');top('THE SPOTLIGHT');}
 else if(t<8.5){const u=t-4;bg('office',t);actor(0,-288,42,.99,{action:1});actor(1,138,-22,1.08,{flip:true,talking:true,action:7});bubble('Your manager','I can introduce you to the right people. Give them a reason to remember you.',u,'right');top('YOUR FIRST CONNECTION');}
 else if(t<12){const u=t-8.5;bg('rooftop',t);c.fillStyle='#1b0929b0';c.fillRect(0,0,720,1280);text('WHO’S IN',360,215,52,'#fff','Bold','center');text('YOUR CIRCLE?',360,279,57,'#ffe1a0','Bold','center');card(1,170,630+(1-ease(u/.7))*800,-.12,'The manager','KNOWS EVERYONE',t);card(2,542,646+(1-ease((u-.15)/.7))*800,.12,'The insider','OPENS DOORS',t);card(0,357,768+(1-ease((u-.35)/.7))*800,-.015,'You','THE NEXT BIG THING',t);particles(t);top('MAKE AN ENTRANCE');}
 else if(t<16.5){const u=t-12;bg('rooftop',t);actor(0,-278,28,1.02,{action:2});actor(2,120,-6,1.08,{flip:true,talking:true,action:22});bubble('An industry insider','I heard your song. Come to my party tonight. There’s someone you should meet.',u,'right');top('THE RIGHT INVITATION');}
 else if(t<20){stage(t);top('MAKE THEM REMEMBER');text('YOUR NAME.',360,170,56,'#fff','Bold','center');text('THEIR NEW OBSESSION.',360,229,32,'#ffe1a0','Bold','center');}
 else if(t<24.5){const u=t-20;bg('backstage',t);actor(0,-288,32,1.02,{action:20,eyebrows:3});actor(3,128,-13,1.08,{flip:true,talking:true,action:6,eyebrows:3});bubble('A rival','They gave you my slot? Enjoy it. I’m calling the producer.',u,'right');top('NOT EVERYONE IS HAPPY FOR YOU');}
 else if(t<28){const u=t-24.5;bg('backstage',t);actor(0,-343,-190,1.55,{talking:true,action:8,eyebrows:3});bubble('You','Go ahead. I’m still going on that stage.',u,'left');top('TAKE YOUR PLACE');particles(t,30);}
 else {const u=t-28;bg('awards',t);c.fillStyle='#200b32a0';c.fillRect(0,0,720,1280);particles(t,120);card(4,150,760,.13,'Fame','IS ONLY THE BEGINNING',t);card(2,565,754,-.12,'Power','WHO WILL YOU TRUST?',t);card(0,355,794,Math.sin(t)*.025,'Your story','STARTS HERE',t);c.fillStyle=grad('#21102a00','#180b2700');c.fillRect(0,0,720,1280);text('ESSENTIAL',360,195,39,'#ffe6b6','Bold','center');text('POPSTAR',360,285,83,'#fff','Serif','center');text('2',360,382,102,'#ffe1a0','Serif','center');text('COMING SOON',360,1173,32,'#fff','Bold','center');}
 for(const cut of [0,4,8.5,12,16.5,20,24.5,28]){const a=1-Math.abs(t-cut)/.13;if(a>0){c.fillStyle=`rgba(255,239,252,${a*.8})`;c.fillRect(0,0,720,1280);}}
}
const samples=[2,6,10.7,14,18,22,26,31];
if(process.argv.includes('--preview')){for(const t of samples){for(let i=0;i<18;i++)render(t);fs.writeFileSync(`${OUT}/frame-${t}.png`,cv.toBuffer('image/png'));}console.log('Preview frames:',OUT);process.exit(0);}
const py='/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3',ff=execFileSync(py,['-c','import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim();
const proc=spawn(ff,['-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',`${FPS}`,'-i','pipe:0','-stream_loop','-1','-i','scripts/video/media/quirky-and-fun.mp3','-t',`${T}`,'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-af','volume=0.65,afade=t=in:d=0.25,afade=t=out:st=32:d=2','-movflags','+faststart',`${OUT}/essential-popstar-2-official-preview.mp4`],{stdio:['pipe','ignore','pipe']});let log='';proc.stderr.on('data',d=>log=(log+d).slice(-6000));const done=new Promise((r,j)=>proc.on('close',n=>n?j(Error(log)):r()));
for(let f=0;f<T*FPS;f++){render(f/FPS);if(samples.some(t=>Math.round(t*FPS)===f))fs.writeFileSync(`${OUT}/frame-${f/FPS}.png`,cv.toBuffer('image/png'));if(!proc.stdin.write(Buffer.from(c.getImageData(0,0,W,H).data)))await new Promise(r=>proc.stdin.once('drain',r));if(f%(FPS*2)===0)console.log('Rendered',f/FPS,'seconds');}proc.stdin.end();await done;console.log('DONE',OUT);
