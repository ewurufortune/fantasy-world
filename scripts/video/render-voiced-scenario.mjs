import fs from 'node:fs';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import ts from 'typescript';
import {characterFactory} from './rive-offline.mjs';
import {stories} from './voiced-scenario.mjs';
const filmId=process.argv.find(a=>Object.hasOwn(stories,a))??'say-it-was-your-idea';
const story=stories[filmId];
process.chdir(path.resolve(import.meta.dirname,'../..'));
const OUT=path.resolve(process.env.SCENE_OUTPUT_ROOT||'output/essential-popstar-2/voiced-scenes',filmId);fs.mkdirSync(OUT,{recursive:true});
for(const [f,n] of [['Arial Bold.ttf','Bold'],['Arial.ttf','Body'],['Georgia Bold.ttf','Serif']])GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/'+f,n);
const source=fs.readFileSync('src/location-assets.ts','utf8').replace(/require\("\.\.\/(.*?)"\)/g,(_,p)=>JSON.stringify(p));
const {locationAssets}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
const rooms={};for(const name of ['rooftop','backstage','office','awards']){const cv=createCanvas(1920,1080),q=cv.getContext('2d');for(const a of [...locationAssets[name]].reverse()){if(name==='office'&&['GOLDROOM','NIGHTWAVE','Visitor chair 1','Visitor chair 2','Executive chair','Executive desk — right'].includes(a.name))continue;if(name==='rooftop'&&['Coffee table','Lounge sofa'].includes(a.name))continue;if(name==='awards'&&a.name==='Event title')continue;const im=await loadImage(a.source);q.drawImage(im,a.x,a.y,a.width,a.height);}rooms[name]=cv;}
const concertSource=fs.readFileSync('src/concert-assets.ts','utf8').replace(/require\('\.\.\/(.*?)'\)/g,(_,p)=>JSON.stringify(p));
const {concertAssets,concertSources}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(concertSource,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
// Seeded palette selection keeps each film distinct and re-renders reproducible.
const palettes=[{screen:'#296ac6',trim:'#42efd5',lights:['#52e6d2','#a693ff']},{screen:'#633b8e',trim:'#ffc16e',lights:['#ffd597','#82cbff']},{screen:'#a02e80',trim:'#e69dff',lights:['#ffa1db','#97d5ff']}];
let paletteSeed=[...filmId].reduce((n,ch)=>(Math.imul(n,31)+ch.charCodeAt(0))>>>0,7);
const paletteOrder=[...palettes];for(let i=paletteOrder.length-1;i>0;i--){paletteSeed=(Math.imul(paletteSeed,1664525)+1013904223)>>>0;const j=paletteSeed%(i+1);[paletteOrder[i],paletteOrder[j]]=[paletteOrder[j],paletteOrder[i]];}
const stagePalette=palettes[Object.keys(stories).indexOf(filmId)];
rooms.concert=createCanvas(1920,1080);const stageContext=rooms.concert.getContext('2d');
async function paintConcert(n){if(n.items){for(const child of n.items)await paintConcert(child);return;}const im=await loadImage(concertSources[n.asset]);if(n.tint){const tinted=createCanvas(n.width,n.height),tc=tinted.getContext('2d');tc.drawImage(im,0,0,n.width,n.height);tc.globalCompositeOperation='source-in';tc.fillStyle=n.tint==='trim'?stagePalette.trim:n.tint==='screen'?stagePalette.screen:paletteOrder[n.lamp%3].lights[n.lamp%2];tc.fillRect(0,0,n.width,n.height);stageContext.drawImage(tinted,n.x,n.y);}else stageContext.drawImage(im,n.x,n.y,n.width,n.height);}
for(const n of [concertAssets.platforms[0],concertAssets.sides[0],concertAssets.centers[2],concertAssets.rigs[0]])await paintConcert(n);
const make=await characterFactory();
const supplied=JSON.parse(fs.readFileSync('scripts/video/trailer-looks.json'));
const newLooks=JSON.parse(fs.readFileSync('scripts/video/drama-looks.json'));
const castLooks=[supplied.you,supplied.manager,...newLooks];
const actors=castLooks.map(make);
const outfit=JSON.parse(fs.readFileSync('scripts/video/dancer-outfit.json'));
// Only the costume is shared. Faces, skin, hair and identity come from each dancer.
const dancers=[supplied.you,newLooks[2],newLooks[4],newLooks[2]].map((look,i)=>make({...look,...outfit,headwear:0,necklace:0,pendant:0,glasses:0,earrings:0,wristAccessory:0,...(i===3?{femaleHairStyle:1,hairColor:2}:{})}));
const band=[make(newLooks[0]),make(newLooks[3])];
const music=filmId==='you-sold-my-breakdown'?'scripts/video/media/beautiful-you.mp3':'scripts/video/media/catch-it.mp3';
function ensemble(){
 if(filmId==='you-sold-my-breakdown'){
  band[0].draw(c,{x:90,y:775,size:.29,musicMode:5,action:1});
  band[1].draw(c,{x:375,y:775,size:.30,musicMode:6,action:1});
 }else{
  const spots=filmId==='the-replacement'?[95,225,480,610]:[155,550];
  spots.forEach((x,i)=>dancers[i].draw(c,{x:x-450*.31,y:775,size:.31,action:filmId==='the-replacement'?32:31,eyebrows:1}));
 }
}
const voiceTiming=JSON.parse(fs.readFileSync(path.join(OUT,'voice-timing.json')));
const beats=[];let runningTime=0;
for(const beat of story.beats){const duration=beat.stage?4:voiceTiming[beats.length].duration+0.8;beats.push({...beat,start:runningTime,duration});runningTime+=duration;}
const W=720,H=1280,FPS=24,T=runningTime+4,cv=createCanvas(W,H),c=cv.getContext('2d');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;
function text(s,x,y,size=32,color='#fff',font='Bold',align='left'){c.font=`${size}px ${font}`;c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y);}
function box(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function lines(s,x,y,w,size=32,color='#fff',font='Bold'){c.font=`${size}px ${font}`;let row='',dy=0;for(const word of s.split(' ')){if(c.measureText(row+word).width>w&&row){text(row.trim(),x,y+dy,size,color,font);row='';dy+=size*1.3;}row+=word+' ';}text(row.trim(),x,y+dy,size,color,font);}
function grad(top,bottom){const g=c.createLinearGradient(0,0,0,1280);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;}
function bg(name,t){const z=1.24+Math.sin(t*.2)*.02;c.save();c.translate(360,625);c.scale(z,z);c.drawImage(rooms[name],-960,-540);c.restore();c.fillStyle=grad('#190d2d33','#09061255');c.fillRect(0,0,720,1280);}
function particles(t,n=60){c.save();for(let i=0;i<n;i++){const x=(i*137.37+Math.sin(t+i)*20)%720,y=(i*83.19+t*(18+i%20))%1280,a=.22+.5*Math.abs(Math.sin(t+i));c.globalAlpha=a;c.fillStyle=i%3?'#ffe5a1':'#efb9ff';const r=1+i%3;c.fillRect(x,y,r,r*2);if(i%8===0){c.fillRect(x-5,y+2,12,1);c.fillRect(x,y-4,1,12);}}c.restore();}
function actor(i,x,y,size,opts={}){actors[i].draw(c,{x,y,size,eyebrows:castLooks[i].eyebrows,...opts});}
function top(label){box(32,40,656,46,23,'#130e25bd');text('ESSENTIAL POPSTAR 2',52,70,17,'#ffe7ab');text(label,664,70,14,'#fff','Body','right');}
function bubble(name,s,t,side='left'){const y=962,e=ease(t/.35);c.save();c.translate(0,(1-e)*35);c.globalAlpha=e;c.shadowColor='#10041d99';c.shadowBlur=24;box(30,y,660,222,25,'#fff6fa');c.shadowBlur=0;const xx=side==='left'?190:530;c.fillStyle='#fff6fa';c.beginPath();c.moveTo(xx-22,y+1);c.lineTo(xx+5,y-34);c.lineTo(xx+25,y+1);c.fill();text(name.toUpperCase(),58,y+40,19,'#91406c');lines(s,58,y+85,600,31,'#2d1934','Body');c.restore();}
function card(i,x,y,rot,label,sub,t){c.save();c.translate(x,y+Math.sin(t*2+i)*9);c.rotate(rot);c.shadowColor='#05020ea0';c.shadowBlur=30;c.shadowOffsetY=12;box(-137,-226,274,452,7,'#fff4e9');c.shadowBlur=0;c.shadowOffsetY=0;c.save();c.beginPath();c.rect(-125,-214,250,345);c.clip();c.fillStyle=['#5b426e','#5c7e87','#ac637d'][i%3];c.fillRect(-125,-214,250,345);actor(i,-410,-480,1.05,{action:14,eyebrows:1});c.restore();text(label,0,173,26,'#302038','Serif','center');text(sub,0,203,13,'#77586d','Body','center');c.restore();}
function stage(t){c.fillStyle='#100b20';c.fillRect(0,0,720,1280);c.save();c.translate(360,240);c.scale(.95,.95);c.drawImage(rooms.concert,-960,0);c.restore();c.save();c.globalCompositeOperation='screen';for(let i=0;i<4;i++){c.fillStyle=stagePalette.lights[i%2]+'24';c.beginPath();c.moveTo(100+i*175,0);c.lineTo(80+i*130+Math.sin(t+i)*170,1000);c.lineTo(370+i*120+Math.sin(t+i)*170,1000);c.fill();}c.restore();ensemble();actor(0,188.5,767.5,.35,{action:31,musicMode:3});for(let i=0;i<20;i++){const x=i*42-35,y=1170+Math.sin(i)*22;c.fillStyle='#170f28';c.beginPath();c.arc(x,y,24,0,7);c.fill();c.fillRect(x-24,y,48,120);c.save();c.translate(x,y+35);c.rotate(Math.sin(t*3+i)*.28-.5);c.fillRect(-7,-95,14,110);c.restore();}particles(t,95);}
function render(t){
 c.resetTransform();c.clearRect(0,0,W,H);c.scale(1,1);c.fillStyle='#170d26';c.fillRect(0,0,720,1280);
 const beat=beats.find(b=>t>=b.start&&t<b.start+b.duration);
 if(beat?.stage){stage(t);top('ON STAGE');text('THE CROWD IS WAITING.',360,175,36,'#ffe1a0','Bold','center');text('SO IS SHE.',360,224,36,'#ffe1a0','Bold','center');}
 else if(beat){const u=t-beat.start,speakingLeft=beat.speaker===0;
  bg(beat.room,t);
  actor(0,-288,32,1.02,{talking:speakingLeft&&u>.25&&u<beat.duration-.55,action:speakingLeft?beat.action:1,eyebrows:speakingLeft?beat.emotion:2});
  actor(beat.other,128,-13,1.08,{flip:true,talking:!speakingLeft&&u>.25&&u<beat.duration-.55,action:speakingLeft?1:beat.action,eyebrows:speakingLeft?castLooks[beat.other].eyebrows:beat.emotion});
  bubble(beat.name,beat.line,u,speakingLeft?'left':'right');top(story.title.toUpperCase());
 }else{
  bg('awards',t);c.fillStyle='#200b32a0';c.fillRect(0,0,720,1280);particles(t,110);
  card(story.cast[0],150,760,.13,'Trust','IS EXPENSIVE',t);
  card(story.cast[1],565,754,-.12,'Fame','HAS A PRICE',t);
  card(0,355,794,Math.sin(t)*.025,'Your story','WHAT WILL YOU DO?',t);
  text('ESSENTIAL',360,195,39,'#ffe6b6','Bold','center');text('POPSTAR',360,285,83,'#fff','Serif','center');text('2',360,382,102,'#ffe1a0','Serif','center');text('COMING SOON',360,1173,32,'#fff','Bold','center');
 }
 // Flash only on a location change: conversation cuts remain uninterrupted.
 for(let i=0;i<beats.length;i++){const b=beats[i];if(i&&b.room===beats[i-1].room&&!b.stage)continue;const a=1-Math.abs(t-b.start)/.12;if(a>0){c.fillStyle=`rgba(255,239,252,${a*.55})`;c.fillRect(0,0,720,1280);}}
}
const samples=[...beats.map(b=>b.start+2),runningTime+2];
if(process.argv.includes('--preview')){for(const t of samples){for(let i=0;i<18;i++)render(t);fs.writeFileSync(`${OUT}/frame-${t}.png`,cv.toBuffer('image/png'));}console.log('Preview frames:',OUT);process.exit(0);}
const stageOnly=process.argv.includes('--stage-only'),renderStart=stageOnly?beats.find(b=>b.stage).start:0,renderDuration=stageOnly?4:T;
const py='/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3',ff=execFileSync(py,['-c','import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim();
const proc=spawn(ff,['-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',`${FPS}`,'-i','pipe:0','-stream_loop','-1','-i',music,'-i',path.join(OUT,'dialogue.wav'),'-t',`${renderDuration}`,'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-filter_complex',`[1:a]volume=0.08,afade=t=in:d=0.4,afade=t=out:st=${T-2}:d=2[music];[2:a]volume=1.4[voice];[music][voice]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[a]`,'-map','0:v','-map','[a]','-movflags','+faststart',`${OUT}/${stageOnly?'stage':filmId}.mp4`],{stdio:['pipe','ignore','pipe']});let log='';proc.stderr.on('data',d=>log=(log+d).slice(-6000));const done=new Promise((r,j)=>proc.on('close',n=>n?j(Error(log)):r()));
for(let f=0;f<renderDuration*FPS;f++){render(renderStart+f/FPS);if(samples.some(t=>Math.round((t-renderStart)*FPS)===f))fs.writeFileSync(`${OUT}/frame-${renderStart+f/FPS}.png`,cv.toBuffer('image/png'));if(!proc.stdin.write(Buffer.from(c.getImageData(0,0,W,H).data)))await new Promise(r=>proc.stdin.once('drain',r));if(f%(FPS*2)===0)console.log('Rendered',f/FPS,'seconds');}proc.stdin.end();await done;console.log('DONE',OUT);
