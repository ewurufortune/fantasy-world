// Reenacts the 2017 Oscars wrong-winner moment over its original audio.
// Usage: node scripts/video/render-oscars-reenactment.mjs <timing.json> <audio> [out.mp4] [--preview]
// timing.json: {"duration":29.8,"words":[{"text":"No,","start":0.4,"end":0.8,"speaker":"producer"},...]}
// speaker is "producer" (at the mic, holding the real card) or "host" (walks on at the end).
// Our star is the wrongly announced winner: she holds the trophy until the producer takes it back.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
process.chdir(path.resolve(import.meta.dirname,'../..'));
const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),preview=process.argv.includes('--preview');
const [timingPath,audioPath,outPath='output/reenactment/oscars.mp4']=args;
fs.mkdirSync(path.dirname(outPath),{recursive:true});
GlobalFonts.registerFromPath('assets/fonts/branding/BebasNeue-Regular.ttf','Bebas');
const timing=JSON.parse(fs.readFileSync(timingPath)),words=timing.words;
const W=1080,H=1920,FPS=30,END=3,CLIP=timing.duration,T=CLIP+END;
const cv=createCanvas(W,H),c=cv.getContext('2d');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x<.5?2*x*x:1-(-2*x+2)**2/2;};
const within=(t,a,b)=>t>=a&&t<b;

const spans={producer:[],host:[]};
for(const w of words){const s=spans[w.speaker],last=s.at(-1);if(last&&w.start-last.end<.45)last.end=w.end;else s.push({start:w.start,end:w.end});}
const talking=(who,t)=>spans[who].some(s=>t>=s.start&&t<=s.end);
const at=text=>words.find(w=>w.text.toLowerCase().startsWith(text))?.start;
const lastAt=text=>words.findLast(w=>w.text.toLowerCase().startsWith(text))?.start;
// Beats of the original, keyed to the words.
const mistake=at('mistake'),youWon=at('you'),noJoke=at('come')??at('this'),hasWon=at('has')-.5,lastCard=lastAt('moonlight');
const speechEnd=spans.producer.at(-1).end,take=[speechEnd+.95,speechEnd+1.45],hostLine=spans.host[0]?.start??CLIP-2;
const hostIn=[hostLine-2.4,hostLine-.3];
const cards=[[hasWon,hasWon+2.2],[lastCard-.2,speechEnd+.4]];

const rooms='assets/scene/locations/awards/';
const wall=await loadImage(rooms+'layer-5.png'),floor=await loadImage(rooms+'layer-4.png'),lectern=await loadImage(rooms+'layer-2.png'),sculptL=await loadImage(rooms+'layer-1.png'),sculptR=await loadImage(rooms+'layer-0.png');
const icon=await loadImage('assets/branding/essential-popstar-2-icon.png');
const make=await characterFactory();
const looks=JSON.parse(fs.readFileSync('scripts/video/drama-looks.json'));
const suit={...looks[1],headwear:0,necklace:0,pendant:0,skinTone:0,headStyle:2,frontShoe:1,backShoe:1,shoeColor:3,vestStyle:9,outerwearVariant:1,frontSleeveStyle:3,backSleeveStyle:3};
// Winner: long blonde hair, gown. Producer: glasses and a dark blazer. Host: dark blazer, short hair.
const star=make({...looks[4],headwear:0,femaleShirtStyle:11,hairColor:4,femaleHairStyle:6,lipColor:2,earrings:2,necklace:2,jewelryColor:0});
const producer=make({...suit,shirtStyle:10,shirtVariant:1,glasses:1,maleHairStyle:3,hairColor:2});
const host=make({...suit,shirtStyle:3,shirtVariant:1,glasses:0,maleHairStyle:5,hairColor:1});

const S=1.9,OX=-1300*S+520;
function zoomed(zoom,fn){c.save();c.translate(W/2,H*.5);c.scale(zoom,zoom);c.translate(-W/2,-H*.5);fn();c.restore();}
function room(){c.save();c.translate(OX,0);c.scale(S,S);c.drawImage(wall,0,0,1920,648);c.drawImage(floor,0,648,1920,432);c.drawImage(sculptL,180,385,115,285);c.drawImage(sculptR,1625,385,115,285);c.restore();}
function lecternLayer(){c.save();c.translate(OX,0);c.scale(S,S);c.drawImage(lectern,1260,585,350,415);c.restore();}
// Character box is 792x1238 at size 1; place by the feet.
const SIZE=1.62,BOX=792*SIZE,BOXH=1238*SIZE;
const top=feet=>feet-.70*BOXH;
// Where the hand holds an object in "Holding object" (25) and "Showing object" (26), as a share of the box.
const grip={25:[.541,.327],26:[.619,.324]};
const hand=(cx,feet,action,flip)=>{const [gx,gy]=grip[action];return [cx-BOX/2+(flip?1-gx:gx)*BOX,top(feet)+gy*BOXH];};
// Leaving a hold pose straight into another action keeps the phone prop in hand, so pass through Reset first.
const held=new Map();
function place(actor,cx,feet,opts){const prev=held.get(actor)??{action:1,frames:0};let action=opts.action;
 if(prev.action!==action&&[25,26].includes(prev.action)&&![25,26].includes(action)){held.set(actor,{action,frames:3});action=0;}
 else if(prev.frames>0&&prev.action===action){held.set(actor,{action,frames:prev.frames-1});action=0;}
 else held.set(actor,{action,frames:0});
 actor.draw(c,{x:cx-BOX/2,y:top(feet),size:SIZE,dt:1/FPS,...opts,action});}
const STARX=240,STARFEET=1760,PRODX=830,PRODFEET=1600,HOSTX=960,HOSTFEET=1800;

function trophy(x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);const g=c.createLinearGradient(-30,0,30,0);g.addColorStop(0,'#8a5a12');g.addColorStop(.45,'#ffe08a');g.addColorStop(1,'#a8731c');
 c.fillStyle='#1b1b1b';c.fillRect(-38,64,76,48);c.fillStyle=g;c.fillRect(-26,58,52,14);
 c.beginPath();c.moveTo(-14,58);c.lineTo(-18,-40);c.quadraticCurveTo(-30,-58,-16,-70);c.lineTo(16,-70);c.quadraticCurveTo(30,-58,18,-40);c.lineTo(14,58);c.closePath();c.fill();
 c.beginPath();c.arc(0,-90,18,0,7);c.fill();c.strokeStyle='#6b450c';c.lineWidth=3;c.beginPath();c.moveTo(-17,-20);c.lineTo(17,-20);c.moveTo(-14,20);c.lineTo(14,20);c.stroke();c.restore();}
function card(x,y,k){c.save();c.translate(x,y);c.scale(k,k);c.rotate(-.06);c.fillStyle='#b3122b';c.beginPath();c.roundRect(-120,-80,240,160,10);c.fill();c.fillStyle='#fffaf0';c.beginPath();c.roundRect(-104,-64,208,128,6);c.fill();
 c.textAlign='center';c.fillStyle='#8a6a1f';c.font='24px Bebas';c.fillText('BEST PICTURE',0,-30);c.fillStyle='#111';c.font='54px Bebas';c.fillText('MOONLIGHT',0,22);c.textAlign='left';c.restore();}
function crowd(t){const loud=within(t,mistake,mistake+2.5)||within(t,speechEnd,hostLine);for(let i=0;i<16;i++){const x=i*74-20,bob=Math.sin(t*(loud?7:3)+i*1.7)*(loud?14:5),y=1795+Math.sin(i*2.3)*24+bob;c.fillStyle=i%2?'#120a1c':'#1a1028';c.beginPath();c.arc(x,y,44,0,7);c.fill();c.fillRect(x-48,y+20,96,200);
 // Hands go to mouths on the reveal, then everyone stands and claps for the real winner.
 if(loud&&i%3===1){c.fillRect(x-40,y-30+Math.sin(t*12+i)*10,22,40);c.fillRect(x+18,y-30+Math.cos(t*12+i)*10,22,40);}}}
function caption(t){const shown=words.filter(w=>w.start<=t);if(!shown.length)return;const cur=shown.at(-1),who=cur.speaker;
 let i=words.indexOf(cur);while(i>0&&words[i-1].speaker===who&&words[i].start-words[i-1].end<.6)i--;
 const phrase=words.slice(i,words.indexOf(cur)+1);if(t-cur.end>1.2)return;
 const lines=[];let row=[];c.font='96px Bebas';for(const w of phrase.slice(-10)){if(c.measureText([...row,w].map(x=>x.text).join(' ')).width>W-140&&row.length){lines.push(row);row=[];}row.push(w);}lines.push(row);
 const y0=1560-Math.min(lines.length,3)*100;lines.slice(-3).forEach((r,li)=>{const s=r.map(x=>x.text).join(' ').toUpperCase(),w=c.measureText(s).width;let x=(W-w)/2;for(const word of r){const txt=word.text.toUpperCase()+' ';c.lineWidth=14;c.strokeStyle='#000';c.lineJoin='round';c.strokeText(txt,x,y0+li*100);c.fillStyle=word===cur?(who==='host'?'#7fd6ff':'#ffd84a'):'#fff';c.fillText(txt,x,y0+li*100);x+=c.measureText(txt).width;}});}
function banner(){c.fillStyle='#0d0716cc';c.beginPath();c.roundRect(60,90,W-120,92,46);c.fill();c.font='58px Bebas';c.textAlign='center';c.fillStyle='#ffe3a1';c.fillText('REENACTED IN ESSENTIAL POPSTAR 2',W/2,155);c.textAlign='left';}
function endCard(t){const u=t-CLIP;c.fillStyle=`rgba(14,6,22,${clamp(u/.4)*.92})`;c.fillRect(0,0,W,H);if(u<.3)return;const k=ease((u-.3)/.5),s=1+Math.sin(u*4)*.02;c.save();c.globalAlpha=k;c.translate(W/2,760);c.scale(s,s);c.save();c.beginPath();c.roundRect(-210,-210,420,420,90);c.clip();c.drawImage(icon,-210,-210,420,420);c.restore();c.restore();
 c.globalAlpha=k;c.textAlign='center';c.font='140px Bebas';c.fillStyle='#ffe3a1';c.fillText('ESSENTIAL POPSTAR 2',W/2,1150);c.font='84px Bebas';c.fillStyle='#fff';c.fillText('NO WIN IS SAFE',W/2,1270);c.fillStyle='#ff8fd0';c.font='76px Bebas';c.fillText('PLAY FREE NOW',W/2,1390);c.textAlign='left';c.globalAlpha=1;}
function render(t){
 c.resetTransform();c.fillStyle='#120a1e';c.fillRect(0,0,W,H);
 // Camera pushes in on each card reveal and settles back for the hand-over.
 const showing=cards.find(([a,b])=>within(t,a,b+.8));const zoom=1+.14*(showing?ease((t-showing[0])/.9)-ease((t-showing[1])/.8):0);
 zoomed(zoom,()=>{
  room();
  // Producer: gestures through the correction, shows the card, then takes the trophy back.
  const card_=cards.some(([a,b])=>within(t,a,b)),hasTrophy=t>=take[1];
  const pAction=card_?26:hasTrophy||within(t,take[0],take[1])?25:within(t,mistake,mistake+1.2)?3:within(t,youWon,youWon+1.6)?6:within(t,noJoke,noJoke+1.4)?11:talking('producer',t)?(Math.floor(t/1.6)%2?7:1):1;
  place(producer,PRODX,PRODFEET,{action:pAction,talking:talking('producer',t),musicMode:t<speechEnd+.4?1:0,eyebrows:t<speechEnd?3:1,flip:true});
  if(card_){const [x,y]=hand(PRODX,PRODFEET,26,true),k=ease((t-cards.find(([a,b])=>within(t,a,b))[0])/.35);card(x,y,.4+.6*k);}
  lecternLayer();
  // Star: beaming with the trophy, frozen once it lands, then it is taken from her hands.
  const sAction=t<take[0]?25:within(t,take[0],take[1]+1.6)?20:t<hostLine+1?(within(t,take[1]+1.6,hostIn[0]+.8)?12:13):5;
  const stunned=t>=youWon;
  place(star,STARX,STARFEET,{action:sAction,eyebrows:stunned?2:1,talking:!stunned&&t<mistake-.4});
  const from=hand(STARX,STARFEET,25,false),to=hand(PRODX,PRODFEET,25,true);
  if(t<take[1]){const k=ease((t-take[0])/(take[1]-take[0]));trophy(from[0]+(to[0]-from[0])*k,from[1]+(to[1]-from[1])*k,.95);}
  else trophy(to[0],to[1],.95);
  // Host walks on from the right for the punchline.
  if(t>=hostIn[0]){const walking=t<hostIn[1],hx=walking?W+500-(W+500-HOSTX)*ease((t-hostIn[0])/(hostIn[1]-hostIn[0])):HOSTX;
   place(host,hx,HOSTFEET,{action:walking?29:talking('host',t)?6:1,talking:talking('host',t),flip:true,eyebrows:1});}
  crowd(t);
 });
 if(t<CLIP){caption(t);banner();}
 if(t>=CLIP)endCard(t);
}
if(preview){const shots=[1,youWon+.6,noJoke+.8,hasWon+1.2,lastCard+.6,take[0]+.5,take[1]+1,hostIn[0]+1,hostLine+.8,CLIP+1.5];for(let f=0;f<=Math.ceil(Math.max(...shots)*FPS);f++){const t=f/FPS;render(t);const hit=shots.find(s=>Math.round(s*FPS)===f);if(hit!==undefined)fs.writeFileSync(path.join(path.dirname(outPath),`preview-${hit.toFixed(1)}.png`),cv.toBuffer('image/png'));}process.exit(0);}
const ff=process.env.FFMPEG||'ffmpeg';
const proc=spawn(ff,['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',`${FPS}`,'-i','pipe:0','-i',audioPath,'-t',`${T}`,'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-filter_complex',`[1:a]atrim=0:${CLIP},afade=t=out:st=${(CLIP-.4).toFixed(2)}:d=0.4,apad=whole_dur=${T}[a]`,'-map','0:v','-map','[a]','-movflags','+faststart',outPath],{stdio:['pipe','inherit','inherit']});
const done=new Promise((r,j)=>proc.on('close',n=>n?j(Error('ffmpeg '+n)):r()));
for(let f=0;f<T*FPS;f++){render(f/FPS);if(!proc.stdin.write(Buffer.from(c.getImageData(0,0,W,H).data)))await new Promise(r=>proc.stdin.once('drain',r));}
proc.stdin.end();await done;console.log('DONE',outPath);
